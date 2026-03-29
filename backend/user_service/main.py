"""
Microservice Utilisateurs - DIT Bibliothèque Numérique
"""
from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime, Enum as SAEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
import enum, os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://dituser:ditpassword@localhost:5432/bibliotheque")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ─── Enum ─────────────────────────────────────────────────────
class UserTypeEnum(str, enum.Enum):
    ETUDIANT = "ETUDIANT"
    PROFESSEUR = "PROFESSEUR"
    PERSONNEL_ADMINISTRATIF = "PERSONNEL_ADMINISTRATIF"

# ─── Modèle SQLAlchemy ────────────────────────────────────────
class UserModel(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(20))
    user_type = Column(SAEnum(UserTypeEnum, name="user_type"), nullable=False)
    student_id = Column(String(50))
    department = Column(String(100))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ─── Schémas Pydantic ─────────────────────────────────────────
class UserCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = None
    user_type: UserTypeEnum
    student_id: Optional[str] = None
    department: Optional[str] = None

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None

class UserResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: Optional[str]
    user_type: UserTypeEnum
    student_id: Optional[str]
    department: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ─── Application FastAPI ──────────────────────────────────────
app = FastAPI(
    title="DIT Bibliothèque - Service Utilisateurs",
    description="Microservice de gestion des utilisateurs",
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

# ─── Routes ───────────────────────────────────────────────────
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "user_service"}

@app.get("/users", response_model=List[UserResponse])
def list_users(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, le=100),
    user_type: Optional[UserTypeEnum] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Lister tous les utilisateurs"""
    query = db.query(UserModel)
    if user_type:
        query = query.filter(UserModel.user_type == user_type)
    if search:
        term = f"%{search}%"
        query = query.filter(
            UserModel.first_name.ilike(term) |
            UserModel.last_name.ilike(term) |
            UserModel.email.ilike(term)
        )
    return query.offset(skip).limit(limit).all()

@app.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db)):
    """Consulter le profil d'un utilisateur"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return user

@app.post("/users", response_model=UserResponse, status_code=201)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    """Créer un nouvel utilisateur"""
    existing = db.query(UserModel).filter(UserModel.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    
    db_user = UserModel(**user.dict())
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: int, user_update: UserUpdate, db: Session = Depends(get_db)):
    """Modifier un utilisateur"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    update_data = user_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    return user

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    """Désactiver un utilisateur"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    user.is_active = False
    user.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Utilisateur désactivé avec succès"}
