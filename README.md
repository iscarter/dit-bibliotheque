# 📚 DIT Bibliothèque Numérique — Microservices

> Projet DevOps — Master 1 Intelligence Artificielle  
> Dakar Institute of Technology | Mars 2026

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Nginx (port 80)                     │
│                    Reverse Proxy                        │
└────────┬──────────────┬──────────────┬─────────────────┘
         │              │              │
   ┌─────▼──────┐ ┌─────▼──────┐ ┌────▼───────┐
   │  Frontend  │ │book_service│ │user_service│
   │   React    │ │  FastAPI   │ │  FastAPI   │
   │  :3000/80  │ │   :8001    │ │   :8002    │
   └────────────┘ └─────┬──────┘ └─────┬──────┘
                        │              │
                  ┌─────▼──────┐       │
                  │loan_service│◄──────┘
                  │  FastAPI   │
                  │   :8003    │
                  └─────┬──────┘
                        │
                  ┌─────▼──────┐
                  │ PostgreSQL │
                  │   :5432    │
                  └────────────┘
```

## 🚀 Lancement avec Docker Compose

### Prérequis
- Docker ≥ 24.0
- Docker Compose ≥ 2.0

### Démarrage rapide

```bash
# 1. Cloner le projet
git clone https://github.com/iscarter/dit-bibliotheque.git
cd dit-bibliotheque

# 2. Lancer tous les services
docker compose up -d --build

# 3. Vérifier que tout fonctionne
docker compose ps
```

### Accès aux services

| Service           | URL                          |
|-------------------|------------------------------|
| Frontend          | http://localhost:3000        |
| API Livres        | http://localhost:8001/docs   |
| API Utilisateurs  | http://localhost:8002/docs   |
| API Emprunts      | http://localhost:8003/docs   |
| Application full  | http://localhost (via nginx) |

### Commandes utiles

```bash
# Voir les logs
docker compose logs -f

# Arrêter
docker compose down

# Réinitialiser (supprime les données)
docker compose down -v
docker compose up -d --build
```

---

## 📁 Structure du projet

```
dit-bibliotheque/
├── backend/
│   ├── book_service/        # Microservice Livres (FastAPI)
│   │   ├── main.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   ├── user_service/        # Microservice Utilisateurs (FastAPI)
│   │   ├── main.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   └── loan_service/        # Microservice Emprunts (FastAPI)
│       ├── main.py
│       ├── requirements.txt
│       └── Dockerfile
├── frontend/                # Interface React
│   ├── src/
│   │   ├── pages/
│   │   ├── services/api.js
│   │   ├── App.js
│   │   └── App.css
│   ├── public/
│   ├── package.json
│   └── Dockerfile
├── nginx/
│   └── nginx.conf           # Reverse proxy
├── docker-compose.yml       # Orchestration complète
├── init.sql                 # Initialisation BDD
├── Jenkinsfile              # Pipeline CI/CD
└── README.md
```

---

## 🔧 Pipeline Jenkins

### Prérequis Jenkins
1. Installer Jenkins avec les plugins : **Docker**, **Pipeline**, **Git**
2. Configurer les credentials dans Jenkins :
   - `dockerhub-username` → votre nom d'utilisateur Docker Hub
   - `dockerhub-token` → votre token d'accès Docker Hub

### Configurer le pipeline

1. **Nouveau Job** → Pipeline
2. **Pipeline script from SCM** → Git
3. Renseigner votre URL GitHub
4. Script Path : `Jenkinsfile`

### Étapes du pipeline

| Étape | Description |
|-------|-------------|
| 1 — Checkout | Récupération du code GitHub |
| 2 — Vérification | Check des outils (Docker, Python) |
| 3 — Tests | Validation syntaxe Python en parallèle |
| 4 — Build | Construction des 4 images Docker |
| 5 — Push | Publication sur Docker Hub |
| 6 — Deploy | Déploiement via Docker Compose |
| 7 — Health | Vérification santé des services |

---

## 🌐 API Reference

### Livres (port 8001)
```
GET    /books              Liste tous les livres
GET    /books?search=X     Recherche par titre/auteur/ISBN
POST   /books              Ajouter un livre
PUT    /books/{id}         Modifier un livre
DELETE /books/{id}         Supprimer un livre
```

### Utilisateurs (port 8002)
```
GET    /users              Liste les utilisateurs
POST   /users              Créer un utilisateur
GET    /users/{id}         Profil utilisateur
PUT    /users/{id}         Modifier un utilisateur
```

### Emprunts (port 8003)
```
GET    /loans              Liste les emprunts
POST   /loans              Créer un emprunt
PUT    /loans/{id}/return  Retourner un livre
GET    /loans/stats/overdue  Emprunts en retard
GET    /loans/stats/summary  Statistiques
```

---

## 👨‍💻 Équipe

Projet réalisé dans le cadre de l'Examen Pratique DevOps  
Master 1 Intelligence Artificielle — DIT Dakar 2026
```
Membre:
-BAMBA ISSOUF
-DIALLO MODY AMADOU
-BOUKARY Dahanny Mouktadirou
-DIBA Mouhamadou Moustapha
```
