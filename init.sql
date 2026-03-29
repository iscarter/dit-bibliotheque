-- ============================================================
-- Initialisation de la base de données Bibliothèque DIT
-- ============================================================

-- Table Livres
CREATE TABLE IF NOT EXISTS books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(20) UNIQUE NOT NULL,
    category VARCHAR(100),
    description TEXT,
    total_copies INTEGER DEFAULT 1,
    available_copies INTEGER DEFAULT 1,
    published_year INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Utilisateurs
CREATE TYPE user_type AS ENUM ('ETUDIANT', 'PROFESSEUR', 'PERSONNEL_ADMINISTRATIF');

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    user_type user_type NOT NULL,
    student_id VARCHAR(50),
    department VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Emprunts
CREATE TYPE loan_status AS ENUM ('ACTIF', 'RETOURNE', 'EN_RETARD');

CREATE TABLE IF NOT EXISTS loans (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    book_id INTEGER NOT NULL REFERENCES books(id),
    loan_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP NOT NULL,
    return_date TIMESTAMP,
    status loan_status DEFAULT 'ACTIF',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_books_isbn ON books(isbn);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_loans_user_id ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_loans_book_id ON loans(book_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);

-- Données de test
INSERT INTO books (title, author, isbn, category, description, total_copies, available_copies, published_year)
VALUES
    ('Introduction aux Algorithmes', 'Thomas H. Cormen', '978-0262046305', 'Informatique', 'La référence en algorithmique', 3, 3, 2022),
    ('Clean Code', 'Robert C. Martin', '978-0132350884', 'Génie Logiciel', 'Principes d écriture de code propre', 2, 2, 2008),
    ('DevOps Handbook', 'Gene Kim', '978-1942788003', 'DevOps', 'Guide pratique DevOps', 2, 2, 2016),
    ('Python Crash Course', 'Eric Matthes', '978-1593279288', 'Programmation', 'Apprendre Python rapidement', 4, 4, 2019),
    ('Designing Data-Intensive Applications', 'Martin Kleppmann', '978-1449373320', 'Architecture', 'Systèmes distribués modernes', 2, 2, 2017)
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO users (first_name, last_name, email, phone, user_type, student_id, department)
VALUES
    ('Moussa', 'Diallo', 'moussa.diallo@dit.sn', '+221771234567', 'ETUDIANT', 'DIT2024001', 'IA'),
    ('Fatou', 'Ndiaye', 'fatou.ndiaye@dit.sn', '+221772345678', 'ETUDIANT', 'DIT2024002', 'IA'),
    ('Ibrahima', 'Sow', 'ibrahima.sow@dit.sn', '+221773456789', 'PROFESSEUR', NULL, 'Informatique'),
    ('Aissatou', 'Ba', 'aissatou.ba@dit.sn', '+221774567890', 'PERSONNEL_ADMINISTRATIF', NULL, 'Administration')
ON CONFLICT (email) DO NOTHING;
