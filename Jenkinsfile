pipeline {
    agent any

    environment {
        DOCKERHUB_USER   = credentials('dockerhub-username')
        DOCKERHUB_TOKEN  = credentials('dockerhub-token')
        IMAGE_PREFIX     = "${DOCKERHUB_USER}/dit-bibliotheque"
        COMPOSE_FILE     = 'docker-compose.yml'
        DEPLOY_DIR       = '/opt/dit-bibliotheque'
    }

    stages {

        // ──────────────────────────────────────────────────────
        stage('1 — Checkout') {
            steps {
                echo '📥 Récupération du code depuis GitHub...'
                checkout scm
                sh 'git log --oneline -5'
            }
        }

        // ──────────────────────────────────────────────────────
        stage('2 — Vérification environnement') {
            steps {
                echo '🔍 Vérification des outils...'
                sh 'docker --version'
                sh 'docker compose version'
                sh 'python3 --version || python --version'
            }
        }

        // ──────────────────────────────────────────────────────
        stage('3 — Tests Backend') {
            parallel {
                stage('Test book_service') {
                    steps {
                        dir('backend/book_service') {
                            sh '''
                                pip install -r requirements.txt --quiet
                                python -m py_compile main.py
                                echo "✅ book_service : syntaxe OK"
                            '''
                        }
                    }
                }
                stage('Test user_service') {
                    steps {
                        dir('backend/user_service') {
                            sh '''
                                pip install -r requirements.txt --quiet
                                python -m py_compile main.py
                                echo "✅ user_service : syntaxe OK"
                            '''
                        }
                    }
                }
                stage('Test loan_service') {
                    steps {
                        dir('backend/loan_service') {
                            sh '''
                                pip install -r requirements.txt --quiet
                                python -m py_compile main.py
                                echo "✅ loan_service : syntaxe OK"
                            '''
                        }
                    }
                }
            }
        }

        // ──────────────────────────────────────────────────────
        stage('4 — Build Images Docker') {
            steps {
                echo '🐳 Construction des images Docker...'
                sh """
                    docker build -t ${IMAGE_PREFIX}-books:${BUILD_NUMBER} \
                                 -t ${IMAGE_PREFIX}-books:latest \
                                 ./backend/book_service

                    docker build -t ${IMAGE_PREFIX}-users:${BUILD_NUMBER} \
                                 -t ${IMAGE_PREFIX}-users:latest \
                                 ./backend/user_service

                    docker build -t ${IMAGE_PREFIX}-loans:${BUILD_NUMBER} \
                                 -t ${IMAGE_PREFIX}-loans:latest \
                                 ./backend/loan_service

                    docker build -t ${IMAGE_PREFIX}-frontend:${BUILD_NUMBER} \
                                 -t ${IMAGE_PREFIX}-frontend:latest \
                                 ./frontend
                """
                sh 'docker images | grep dit-bibliotheque'
            }
        }

        // ──────────────────────────────────────────────────────
        stage('5 — Push Docker Hub') {
            steps {
                echo '📤 Publication des images sur Docker Hub...'
                sh """
                    echo ${DOCKERHUB_TOKEN} | docker login -u ${DOCKERHUB_USER} --password-stdin

                    docker push ${IMAGE_PREFIX}-books:${BUILD_NUMBER}
                    docker push ${IMAGE_PREFIX}-books:latest

                    docker push ${IMAGE_PREFIX}-users:${BUILD_NUMBER}
                    docker push ${IMAGE_PREFIX}-users:latest

                    docker push ${IMAGE_PREFIX}-loans:${BUILD_NUMBER}
                    docker push ${IMAGE_PREFIX}-loans:latest

                    docker push ${IMAGE_PREFIX}-frontend:${BUILD_NUMBER}
                    docker push ${IMAGE_PREFIX}-frontend:latest
                """
            }
        }

        // ──────────────────────────────────────────────────────
        stage('6 — Déploiement') {
            steps {
                echo '🚀 Déploiement avec Docker Compose...'
                sh """
                    mkdir -p ${DEPLOY_DIR}
                    cp ${COMPOSE_FILE} ${DEPLOY_DIR}/
                    cp init.sql ${DEPLOY_DIR}/
                    cp -r nginx ${DEPLOY_DIR}/

                    cd ${DEPLOY_DIR}

                    # Arrêt propre des anciens conteneurs
                    docker compose down --remove-orphans || true

                    # Mise à jour + démarrage
                    docker compose pull
                    docker compose up -d --build

                    # Vérification santé
                    sleep 15
                    docker compose ps
                """
            }
        }

        // ──────────────────────────────────────────────────────
        stage('7 — Health Checks') {
            steps {
                echo '🏥 Vérification des services...'
                sh """
                    sleep 10
                    curl -f http://localhost:8001/health || exit 1
                    curl -f http://localhost:8002/health || exit 1
                    curl -f http://localhost:8003/health || exit 1
                    echo "✅ Tous les services répondent"
                """
            }
        }
    }

    // ──────────────────────────────────────────────────────────
    post {
        success {
            echo '''
            ╔══════════════════════════════════════╗
            ║  ✅ PIPELINE RÉUSSI                  ║
            ║  DIT Bibliothèque déployée avec succès ║
            ╚══════════════════════════════════════╝
            '''
        }
        failure {
            echo '''
            ╔══════════════════════════════════════╗
            ║  ❌ PIPELINE ÉCHOUÉ                  ║
            ║  Vérifiez les logs ci-dessus         ║
            ╚══════════════════════════════════════╝
            '''
            sh 'docker compose logs --tail=50 || true'
        }
        always {
            sh 'docker logout || true'
            cleanWs()
        }
    }
}
