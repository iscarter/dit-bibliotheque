"""
Microservice Emprunts - DIT Bibliothèque Numérique
"""
from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, Text, DateTime, Enum as SAEnum, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timedelta
import enum, os, httpx

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://dituser:ditpassword@localhost:5432/bibliotheque")
BOOK_SERVICE_URL = os.getenv("BOOK_SERVICE_URL", "http://localhost:8001")
USER_SERVICE_URL = os.getenv("USER_SERVICE_URL", "http://localhost:8002")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ─── Enum ─────────────────────────────────────────────────────
class LoanStatusEnum(str, enum.Enum):
    ACTIF = "ACTIF"
    RETOURNE = "RETOURNE"
    EN_RETARD = "EN_RETARD"

# ─── Modèle SQLAlchemy ────────────────────────────────────────
class LoanModel(Base):
    __tablename__ = "loans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    book_id = Column(Integer, nullable=False)
    loan_date = Column(DateTime, default=datetime.utcnow)
    due_date = Column(DateTime, nullable=False)
    return_date = Column(DateTime, nullable=True)
    status = Column(SAEnum(LoanStatusEnum, name="loan_status"), default=LoanStatusEnum.ACTIF)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ─── Schémas Pydantic ─────────────────────────────────────────
class LoanCreate(BaseModel):
    user_id: int
    book_id: int
    duration_days: int = Field(default=14, ge=1, le=60)
    notes: Optional[str] = None

class LoanResponse(BaseModel):
    id: int
    user_id: int
    book_id: int
    loan_date: datetime
    due_date: datetime
    return_date: Optional[datetime]
    status: LoanStatusEnum
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    is_overdue: bool = False

    class Config:
        from_attributes = True

# ─── Application FastAPI ──────────────────────────────────────
app = FastAPI(
    title="DIT Bibliothèque - Service Emprunts",
    description="Microservice de gestion des emprunts",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def enrich_loan(loan: LoanModel) -> dict:
    data = {
        "id": loan.id,
        "user_id": loan.user_id,
        "book_id": loan.book_id,
        "loan_date": loan.loan_date,
        "due_date": loan.due_date,
        "return_date": loan.return_date,
        "status": loan.status,
        "notes": loan.notes,
        "created_at": loan.created_at,
        "updated_at": loan.updated_at,
        "is_overdue": loan.status == LoanStatusEnum.ACTIF and datetime.utcnow() > loan.due_date
    }
    return data

# ─── Routes ───────────────────────────────────────────────────
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "loan_service"}

@app.get("/loans", response_model=List[LoanResponse])
def list_loans(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, le=100),
    user_id: Optional[int] = None,
    status: Optional[LoanStatusEnum] = None,
    db: Session = Depends(get_db)
):
    """Lister les emprunts"""
    # Mettre à jour les statuts EN_RETARD
    db.query(LoanModel).filter(
        LoanModel.status == LoanStatusEnum.ACTIF,
        LoanModel.due_date < datetime.utcnow()
    ).update({"status": LoanStatusEnum.EN_RETARD})
    db.commit()

    query = db.query(LoanModel)
    if user_id:
        query = query.filter(LoanModel.user_id == user_id)
    if status:
        query = query.filter(LoanModel.status == status)
    
    loans = query.order_by(LoanModel.created_at.desc()).offset(skip).limit(limit).all()
    return [enrich_loan(l) for l in loans]

@app.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(loan_id: int, db: Session = Depends(get_db)):
    """Récupérer un emprunt"""
    loan = db.query(LoanModel).filter(LoanModel.id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Emprunt non trouvé")
    return enrich_loan(loan)

@app.post("/loans", response_model=LoanResponse, status_code=201)
def create_loan(loan_data: LoanCreate, db: Session = Depends(get_db)):
    """Emprunter un livre"""
    # Vérifier disponibilité via book_service
    try:
        with httpx.Client() as client:
            book_resp = client.get(f"{BOOK_SERVICE_URL}/books/{loan_data.book_id}")
            if book_resp.status_code == 404:
                raise HTTPException(status_code=404, detail="Livre non trouvé")
            book = book_resp.json()
            if book["available_copies"] <= 0:
                raise HTTPException(status_code=400, detail="Aucune copie disponible")

            # Vérifier que l'utilisateur existe
            user_resp = client.get(f"{USER_SERVICE_URL}/users/{loan_data.user_id}")
            if user_resp.status_code == 404:
                raise HTTPException(status_code=404, detail="Utilisateur non trouvé")

            # Créer l'emprunt
            loan = LoanModel(
                user_id=loan_data.user_id,
                book_id=loan_data.book_id,
                due_date=datetime.utcnow() + timedelta(days=loan_data.duration_days),
                notes=loan_data.notes
            )
            db.add(loan)
            db.commit()
            db.refresh(loan)

            # Mettre à jour la disponibilité
            client.patch(f"{BOOK_SERVICE_URL}/books/{loan_data.book_id}/availability?delta=-1")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Erreur de communication inter-services: {str(e)}")

    return enrich_loan(loan)

@app.put("/loans/{loan_id}/return")
def return_book(loan_id: int, db: Session = Depends(get_db)):
    """Retourner un livre"""
    loan = db.query(LoanModel).filter(LoanModel.id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Emprunt non trouvé")
    if loan.status == LoanStatusEnum.RETOURNE:
        raise HTTPException(status_code=400, detail="Ce livre a déjà été retourné")

    loan.return_date = datetime.utcnow()
    loan.status = LoanStatusEnum.RETOURNE
    loan.updated_at = datetime.utcnow()
    db.commit()

    # Libérer la copie
    try:
        with httpx.Client() as client:
            client.patch(f"{BOOK_SERVICE_URL}/books/{loan.book_id}/availability?delta=1")
    except Exception:
        pass  # Non bloquant

    return {"message": "Livre retourné avec succès", "loan_id": loan_id}

@app.get("/loans/stats/overdue")
def get_overdue_loans(db: Session = Depends(get_db)):
    """Détecter les emprunts en retard"""
    # Mettre à jour les statuts
    db.query(LoanModel).filter(
        LoanModel.status == LoanStatusEnum.ACTIF,
        LoanModel.due_date < datetime.utcnow()
    ).update({"status": LoanStatusEnum.EN_RETARD})
    db.commit()

    overdue = db.query(LoanModel).filter(
        LoanModel.status == LoanStatusEnum.EN_RETARD
    ).all()
    
    return {
        "total_overdue": len(overdue),
        "loans": [enrich_loan(l) for l in overdue]
    }

@app.get("/loans/stats/summary")
def get_summary(db: Session = Depends(get_db)):
    """Statistiques globales des emprunts"""
    total = db.query(LoanModel).count()
    active = db.query(LoanModel).filter(LoanModel.status == LoanStatusEnum.ACTIF).count()
    returned = db.query(LoanModel).filter(LoanModel.status == LoanStatusEnum.RETOURNE).count()
    overdue = db.query(LoanModel).filter(LoanModel.status == LoanStatusEnum.EN_RETARD).count()
    return {
        "total": total,
        "active": active,
        "returned": returned,
        "overdue": overdue
    }
