# Chat en Temps Réel

## Objectif
Créer une application de chat en temps réel permettant à plusieurs utilisateurs de discuter simultanément.

## Fonctionnalités
- Communication en temps réel via WebSockets (Socket.io)
- Authentification simple par nom d'utilisateur
- Historique des messages dans la session du chat
- Notifications sonores pour les nouveaux messages
- Liste des utilisateurs actuellement en ligne
- Interface personnalisée avec avatars colorés générés automatiquement
- Édition et suppression de messages
- Création et gestion de salons de discussion
- Indicateur de frappe
- Thème clair/sombre
- Support pour les emojis
- Interface responsive (mobile et desktop)

## Captures d'écran

### Interface de connexion
![Interface de connexion](screenshots/login.png)

### Interface du chat
![Interface du chat](screenshots/chat.png)

## Technologies utilisées
- WebSocket (Socket.io) pour la communication en temps réel
- Node.js et Express pour le serveur
- MySQL pour le stockage des données
- HTML5, CSS3 et JavaScript pour l'interface utilisateur

## Installation

### Prérequis
- Node.js (v14+)
- MySQL Server

### Étapes d'installation
1. Cloner le dépôt
2. Installer les dépendances : `npm install`
3. Créer la base de données MySQL en exécutant le script `database.sql`
4. Configurer la connexion à la base de données dans `server.js`
5. Démarrer le serveur : `node server.js`
   - Le serveur démarrera sur le port 3000
   - Vous verrez un message "Server running on port 3000" dans la console
6. Accéder à l'application via http://localhost:3000

## Structure du projet

```
├── public/                 # Dossier contenant les fichiers statiques
│   ├── index.html         # Page principale de l'application
│   ├── script.js          # Code JavaScript côté client
│   └── style.css          # Styles CSS de l'application
│
├── routes/                # Dossier contenant les routes de l'API
│   └── auth.js           # Routes d'authentification (login, signup, logout)
│
├── middleware/            # Dossier contenant les middlewares
│   └── auth.js           # Middleware d'authentification et validation
│
├── models/               # Dossier contenant les modèles de données
│   ├── User.js          # Modèle utilisateur avec méthodes CRUD
│   └── Message.js       # Modèle message avec méthodes CRUD
│
├── screenshots/         # Dossier contenant les captures d'écran
│   ├── login.png       # Capture d'écran de l'interface de connexion
│   └── chat.png        # Capture d'écran de l'interface du chat
│
├── server.js            # Point d'entrée de l'application
├── database.sql         # Script de création de la base de données
└── package.json         # Configuration du projet et dépendances
```

### Description des dossiers et fichiers

- **public/**: Contient tous les fichiers statiques de l'application web.
  - `index.html`: La page principale de l'application avec les formulaires de connexion et l'interface du chat
  - `script.js`: Contient toute la logique côté client, y compris la gestion des WebSockets, les événements utilisateur, et la manipulation du DOM
  - `style.css`: Styles CSS pour l'interface utilisateur, incluant les thèmes clair/sombre et le design responsive

- **routes/**: Contient les définitions des routes de l'API REST.
  - `auth.js`: Gère les routes d'authentification :
    - POST /api/login : Connexion utilisateur
    - POST /api/signup : Inscription nouvel utilisateur
    - POST /api/logout : Déconnexion utilisateur

- **middleware/**: Contient les middlewares Express.
  - `auth.js`: Middleware d'authentification qui :
    - Vérifie les tokens JWT
    - Valide les données de requête
    - Gère les erreurs d'authentification

- **models/**: Contient les modèles de données.
  - `User.js`: Modèle utilisateur avec :
    - Schéma de données utilisateur
    - Méthodes de création/modification/suppression
    - Gestion des avatars et statuts en ligne
  - `Message.js`: Modèle message avec :
    - Schéma de données message
    - Méthodes CRUD pour les messages
    - Gestion de l'historique des messages

- **screenshots/**: Contient les captures d'écran de l'application.
  - `login.png`: Capture d'écran de l'interface de connexion
  - `chat.png`: Capture d'écran de l'interface du chat

- **server.js**: Le point d'entrée de l'application qui :
  - Configure le serveur Express
  - Initialise la connexion à la base de données MySQL
  - Configure Socket.IO pour la communication en temps réel
  - Définit les routes principales
  - Gère les événements WebSocket (messages, connexions, etc.)

- **database.sql**: Script SQL pour initialiser la base de données qui :
  - Crée les tables users, messages, et rooms
  - Définit les relations entre les tables
  - Configure les contraintes et index
  - Insère les données initiales (salon général)

## Utilisation
1. Assurez-vous que le serveur est en cours d'exécution (`node server.js`)
2. Sur la page de connexion, inscrivez-vous avec un nom d'utilisateur et un mot de passe si vous n'avez pas de compte, ou connectez-vous avec vos identifiants existants.
3. Une fois connecté, naviguez entre les différents salons de discussion.
4. Créez de nouveaux salons (si la fonctionnalité est activée).
5. Envoyez, éditez et supprimez vos messages.
6. Activez/désactivez les notifications sonores.
7. Basculez entre le thème clair et sombre.


 