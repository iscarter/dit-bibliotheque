"""
Microservice Livres - DIT Bibliothèque Numérique
"""
from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import os

# ─── Configuration ────────────────────────────────────────────
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://dituser:ditpassword@localhost:5432/bibliotheque")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ─── Modèle SQLAlchemy ────────────────────────────────────────
class BookModel(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    author = Column(String(255), nullable=False)
    isbn = Column(String(20), unique=True, nullable=False)
    category = Column(String(100))
    description = Column(Text)
    total_copies = Column(Integer, default=1)
    available_copies = Column(Integer, default=1)
    published_year = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ─── Schémas Pydantic ─────────────────────────────────────────
class BookCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    author: str = Field(..., min_length=1, max_length=255)
    isbn: str = Field(..., min_length=10, max_length=20)
    category: Optional[str] = None
    description: Optional[str] = None
    total_copies: int = Field(default=1, ge=1)
    published_year: Optional[int] = None

class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    total_copies: Optional[int] = None
    published_year: Optional[int] = None

class BookResponse(BaseModel):
    id: int
    title: str
    author: str
    isbn: str
    category: Optional[str]
    description: Optional[str]
    total_copies: int
    available_copies: int
    published_year: Optional[int]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ─── Application FastAPI ──────────────────────────────────────
app = FastAPI(
    title="DIT Bibliothèque - Service Livres",
    description="Microservice de gestion des livres",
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
    return {"status": "healthy", "service": "book_service"}

@app.get("/books", response_model=List[BookResponse])
def list_books(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, le=100),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db)
):
    """Lister tous les livres avec recherche optionnelle"""
    query = db.query(BookModel)
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            BookModel.title.ilike(search_term) |
            BookModel.author.ilike(search_term) |
            BookModel.isbn.ilike(search_term)
        )
    return query.offset(skip).limit(limit).all()

@app.get("/books/{book_id}", response_model=BookResponse)
def get_book(book_id: int, db: Session = Depends(get_db)):
    """Récupérer un livre par son ID"""
    book = db.query(BookModel).filter(BookModel.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livre non trouvé")
    return book

@app.post("/books", response_model=BookResponse, status_code=201)
def create_book(book: BookCreate, db: Session = Depends(get_db)):
    """Ajouter un nouveau livre"""
    existing = db.query(BookModel).filter(BookModel.isbn == book.isbn).first()
    if existing:
        raise HTTPException(status_code=400, detail="Un livre avec cet ISBN existe déjà")
    
    db_book = BookModel(
        **book.dict(),
        available_copies=book.total_copies
    )
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    return db_book

@app.put("/books/{book_id}", response_model=BookResponse)
def update_book(book_id: int, book_update: BookUpdate, db: Session = Depends(get_db)):
    """Modifier un livre"""
    book = db.query(BookModel).filter(BookModel.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livre non trouvé")
    
    update_data = book_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(book, key, value)
    book.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(book)
    return book

@app.delete("/books/{book_id}")
def delete_book(book_id: int, db: Session = Depends(get_db)):
    """Supprimer un livre"""
    book = db.query(BookModel).filter(BookModel.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livre non trouvé")
    db.delete(book)
    db.commit()
    return {"message": "Livre supprimé avec succès"}

@app.patch("/books/{book_id}/availability")
def update_availability(book_id: int, delta: int, db: Session = Depends(get_db)):
    """Mettre à jour la disponibilité (usage interne par loan_service)"""
    book = db.query(BookModel).filter(BookModel.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Livre non trouvé")
    
    new_available = book.available_copies + delta
    if new_available < 0:
        raise HTTPException(status_code=400, detail="Aucune copie disponible")
    if new_available > book.total_copies:
        raise HTTPException(status_code=400, detail="Nombre invalide de copies")
    
    book.available_copies = new_available
    book.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(book)
    return {"book_id": book_id, "available_copies": book.available_copies}
