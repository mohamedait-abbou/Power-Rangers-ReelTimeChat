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
5. Démarrer l'application : `node server.js`
6. Accéder à l'application via http://localhost:3000

## Structure du projet

```
├── public/                 # Dossier contenant les fichiers statiques
│   ├── index.html         # Page principale de l'application
│   ├── script.js          # Code JavaScript côté client
│   └── style.css          # Styles CSS de l'application
│
├── routes/                # Dossier contenant les routes de l'API
│   └── api.js            # Définition des endpoints de l'API
│
├── middleware/            # Dossier contenant les middlewares
│   └── auth.js           # Middleware d'authentification
│
├── models/               # Dossier contenant les modèles de données
│   └── user.js          # Modèle utilisateur
│
├── notifications/        # Dossier contenant les fichiers de notification
│   └── public/          # Fichiers statiques pour les notifications
│
├── server.js            # Point d'entrée de l'application
├── database.sql         # Script de création de la base de données
└── package.json         # Configuration du projet et dépendances
```

### Description des dossiers

- **public/**: Contient tous les fichiers statiques de l'application web (HTML, CSS, JavaScript). Ces fichiers sont servis directement au navigateur.
  - `index.html`: La page principale de l'application
  - `script.js`: Contient toute la logique côté client, y compris la gestion des WebSockets
  - `style.css`: Styles CSS pour l'interface utilisateur

- **routes/**: Contient les définitions des routes de l'API REST.
  - Gère les endpoints pour l'authentification, la gestion des messages, etc.

- **middleware/**: Contient les middlewares Express qui interceptent et traitent les requêtes.
  - Inclut l'authentification, la validation des données, etc.

- **models/**: Contient les modèles de données qui définissent la structure des données.
  - Définit les schémas et les méthodes pour interagir avec la base de données

- **notifications/**: Contient les fichiers liés aux notifications.
  - Gère les sons de notification et les alertes visuelles

- **server.js**: Le point d'entrée de l'application.
  - Configure le serveur Express
  - Initialise la connexion à la base de données
  - Configure Socket.IO pour la communication en temps réel
  - Définit les routes principales

- **database.sql**: Script SQL pour initialiser la base de données.
  - Crée les tables nécessaires
  - Définit les relations entre les tables
  - Insère les données initiales

## Utilisation
1. Sur la page de connexion, inscrivez-vous avec un nom d'utilisateur et un mot de passe si vous n'avez pas de compte, ou connectez-vous avec vos identifiants existants.
2. Une fois connecté, naviguez entre les différents salons de discussion.
3. Créez de nouveaux salons (si la fonctionnalité est activée).
4. Envoyez, éditez et supprimez vos messages.
5. Activez/désactivez les notifications sonores.
6. Basculez entre le thème clair et sombre.


 