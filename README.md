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
3. Créer la base de données MySQL en exécutant le script `database.sql`. Ce script créera la base de données `chat_app` et les tables nécessaires, y compris une colonne pour les mots de passe hachés dans la table `users`.
4. Configurer la connexion à la base de données dans `server.js` (assurez-vous que l'utilisateur et le nom de la base de données correspondent à votre configuration MySQL).
5. Définir la variable d'environnement `DB_PASSWORD` avec le mot de passe de votre utilisateur MySQL (par exemple, `export DB_PASSWORD='votre_mot_de_passe_mysql'` dans votre terminal avant de démarrer l'application).
6. Démarrer l'application : `npm start`
7. Accéder à l'application via http://localhost:3000

## Utilisation
1. Sur la page de connexion, inscrivez-vous avec un nom d'utilisateur et un mot de passe si vous n'avez pas de compte, ou connectez-vous avec vos identifiants existants.
2. Une fois connecté, naviguez entre les différents salons de discussion.
3. Créez de nouveaux salons (si la fonctionnalité est activée).
4. Envoyez, éditez et supprimez vos messages.
5. Activez/désactivez les notifications sonores.
6. Basculez entre le thème clair et sombre.

## Structure du projet
