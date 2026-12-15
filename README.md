# ReelTimeChat

A small real-time chat application built with Node.js, Socket.IO, Express, and
MySQL. Users create an account, join rooms, and see messages, typing indicators,
and online users without refreshing the page.

![Chat interface](screenshots/chat.png)

## Features

- Username/password signup and login
- Password hashing with bcrypt
- Rooms: general room, custom rooms, and private-room flag
- Real-time messages, editing, and soft deletion
- Typing indicators
- Online-user list and join/leave events
- Light and dark theme
- Message history stored in MySQL
- Responsive interface

## Stack

- Node.js 18+
- Express
- Socket.IO
- MySQL 8
- Vanilla JavaScript, HTML, CSS

## Run locally

Prerequisites: Node.js and MySQL.

1. Create the database:

```bash
mysql -u root -p < database.sql
```

2. Copy the environment file and set your MySQL password:

```bash
cp .env.example .env
```

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=chat_app
PORT=3000
```

3. Install dependencies and start:

```bash
npm install
npm start
```

Open <http://localhost:3000>. For development with nodemon:

```bash
npm run dev
```

## Database

`database.sql` creates the `chat_app` database, the `users`, `rooms`, and
`messages` tables, and a `general` room. The server creates the general room again
only if it is missing.

## What this project is not

This was a student project, not a production chat service. In particular:

- The Socket.IO handshake trusts the user ID supplied by the client. A real deployment needs a server-issued session or token.
- There is no automated test suite.
- There is no rate limiting or message-size limit beyond the text check.
- Private rooms are a database flag; there is no invitation model.
- There is no deployed demo.

The repository is kept as a record of the first full-stack/socket project. I would
rebuild the auth and room-access layers before using it for anything real.

## Project layout

```text
server.js          Express + Socket.IO server
public/            HTML, CSS, and browser JavaScript
database.sql       schema and seed room
screenshots/       interface screenshots
```

## Licence

MIT. See [`LICENSE`](LICENSE).
