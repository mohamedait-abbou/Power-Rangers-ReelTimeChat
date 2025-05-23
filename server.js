const express = require("express")
const http = require("http")
const socketIO = require("socket.io")
const mysql = require("mysql2/promise")
const path = require("path")
const { format } = require("date-fns")
const fr = require("date-fns/locale/fr")
const bcrypt = require("bcrypt")

// Initialisation de l'application Express
const app = express()
const server = http.createServer(app)
const io = socketIO(server)

// Configuration de la base de données MySQL
const dbConfig = {
  host: "localhost",
  user: "root",
  password: process.env.DB_PASSWORD || "", // Utilisez une variable d'environnement en production
  database: "chat_app",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
}

// Pool de connexions MySQL
let pool

// Initialisation du pool de connexions
async function initializeDatabase() {
  try {
    pool = mysql.createPool(dbConfig)
    console.log("✅ Connecté à MySQL avec succès")

    // Vérifier si les tables existent
    const [userRows] = await pool.query("SELECT COUNT(*) as count FROM users")
    const [roomRows] = await pool.query("SELECT COUNT(*) as count FROM rooms")
    const [messageRows] = await pool.query("SELECT COUNT(*) as count FROM messages")

    console.log(`👤 La table 'users' contient ${userRows[0].count} utilisateurs`)
    console.log(`🏠 La table 'rooms' contient ${roomRows[0].count} salons`)
    console.log(`💬 La table 'messages' contient ${messageRows[0].count} messages`)

    // Vérifier si le salon général existe
    const [generalRoomRows] = await pool.query("SELECT * FROM rooms WHERE name = 'general'")
    if (generalRoomRows.length === 0) {
      await pool.query(
        "INSERT INTO rooms (name, description, is_private) VALUES ('general', 'Salon de discussion général', FALSE)",
      )
      console.log("🏠 Salon général créé")
    }
  } catch (err) {
    console.error("❌ Erreur de connexion à MySQL:", err)
    console.log("💡 Assurez-vous que MySQL est en cours d'exécution et que la base de données est créée")
    process.exit(1)
  }
}

// Middleware
app.use(express.json())
app.use(express.static(path.join(__dirname, "public")))

// Fonction pour formater la date
function formatTime(date) {
  return format(new Date(date), "HH:mm", { locale: fr })
}

// Routes API
app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || username.trim() === "" || !password) {
      return res.status(400).json({ message: "Le nom d'utilisateur et le mot de passe sont requis" })
    }

    // Vérifier si l'utilisateur existe
    const [users] = await pool.query("SELECT * FROM users WHERE username = ?", [username])

    if (users.length === 0) {
      return res.status(401).json({ message: "Nom d'utilisateur ou mot de passe incorrect" })
    }

    const user = users[0]

    // Vérifier le mot de passe
    const passwordMatch = await bcrypt.compare(password, user.password)

    if (!passwordMatch) {
      return res.status(401).json({ message: "Nom d'utilisateur ou mot de passe incorrect" })
    }

    // Mettre à jour le statut en ligne
    await pool.query("UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = ?", [user.id])

    res.status(200).json({ user })
  } catch (error) {
    console.error("Erreur lors de la connexion:", error)
    res.status(500).json({ message: "Erreur lors de la connexion" })
  }
})

app.post("/api/signup", async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || username.trim() === "" || !password) {
      return res.status(400).json({ message: "Le nom d'utilisateur et le mot de passe sont requis" })
    }

    // Vérifier si l'utilisateur existe déjà
    const [existingUsers] = await pool.query("SELECT * FROM users WHERE username = ?", [username])

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: "Ce nom d'utilisateur est déjà pris" })
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10)

    // Générer un avatar aléatoire
    const colors = ["FF5733", "33FF57", "3357FF", "F033FF", "FF33A8", "33FFF6", "FFD133"]
    const randomColor = colors[Math.floor(Math.random() * colors.length)]
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(username.charAt(0))}&background=${randomColor}&color=fff`

    // Créer un nouvel utilisateur
    const [result] = await pool.query(
      "INSERT INTO users (username, password, avatar, is_online) VALUES (?, ?, ?, TRUE)",
      [username, hashedPassword, avatar]
    )
    const userId = result.insertId

    // Récupérer les informations du nouvel utilisateur
    const [newUserRows] = await pool.query("SELECT * FROM users WHERE id = ?", [userId])
    const user = newUserRows[0]

    res.status(201).json({ user })
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error)
    res.status(500).json({ message: "Erreur lors de l'inscription" })
  }
})

app.post("/api/logout", async (req, res) => {
  try {
    const { userId } = req.body

    if (!userId) {
      return res.status(400).json({ message: "ID utilisateur requis" })
    }

    // Mettre à jour le statut hors ligne
    await pool.query("UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = ?", [userId])

    res.status(200).json({ message: "Déconnexion réussie" })
  } catch (error) {
    console.error("Erreur lors de la déconnexion:", error)
    res.status(500).json({ message: "Erreur lors de la déconnexion" })
  }
})

// Liste des utilisateurs connectés
const connectedUsers = new Map()

// Gestion des connexions Socket.IO
io.on("connection", async (socket) => {
  console.log(`🔌 Nouvelle connexion socket: ${socket.id}`)

  // Authentification de l'utilisateur
  socket.on("authenticate", async (userData) => {
    try {
      const { userId, username } = userData

      if (!userId || !username) {
        return socket.emit("error", { message: "Données d'authentification invalides" })
      }

      console.log(`👤 Utilisateur connecté: ${username} (ID: ${userId})`)

      // Stocker les informations de l'utilisateur
      socket.userId = userId
      socket.username = username

      // Stocker la connexion socket
      connectedUsers.set(userId.toString(), socket.id)

      // Rejoindre le salon général
      socket.join("general")
      socket.currentRoom = "general"

      // Envoyer la liste des utilisateurs en ligne
      const [onlineUsers] = await pool.query("SELECT * FROM users WHERE is_online = TRUE")
      io.emit("userList", onlineUsers)

      // Envoyer la liste des salons
      const [rooms] = await pool.query("SELECT * FROM rooms")
      socket.emit("roomList", rooms)

      // Envoyer l'historique des messages du salon général
      const [messages] = await pool.query(`
        SELECT m.*, u.username, u.avatar 
        FROM messages m 
        JOIN users u ON m.sender_id = u.id 
        WHERE m.room = 'general' AND m.is_deleted = FALSE
        ORDER BY m.created_at 
        LIMIT 50
      `)

      // Formater les messages pour l'affichage
      const formattedMessages = messages.map((message) => ({
        id: message.id,
        text: message.text,
        sender: {
          id: message.sender_id,
          username: message.username,
          avatar: message.avatar,
        },
        time: formatTime(message.created_at),
        created_at: message.created_at,
        is_edited: message.is_edited,
      }))

      socket.emit("messageHistory", { room: "general", messages: formattedMessages })

      // Notifier les autres utilisateurs
      socket.to("general").emit("userJoined", {
        user: {
          id: userId,
          username: username,
        },
        room: "general",
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Erreur lors de l'authentification socket:", error)
      socket.emit("error", { message: "Erreur lors de l'authentification" })
    }
  })

  // Gestion de l'événement de rejoindre un salon
  socket.on("joinRoom", async ({ room }) => {
    try {
      if (!socket.userId) {
        return socket.emit("error", { message: "Vous devez être authentifié pour rejoindre un salon" })
      }

      // Vérifier si le salon existe
      const [roomRows] = await pool.query("SELECT * FROM rooms WHERE name = ?", [room])
      if (roomRows.length === 0) {
        return socket.emit("error", { message: "Salon non trouvé" })
      }

      // Quitter le salon actuel
      socket.leave(socket.currentRoom)

      // Rejoindre le nouveau salon
      socket.join(room)
      socket.currentRoom = room
      console.log(`👤 ${socket.username} a rejoint le salon ${room}`)

      // Envoyer l'historique des messages du salon
      const [messages] = await pool.query(
        `
        SELECT m.*, u.username, u.avatar 
        FROM messages m 
        JOIN users u ON m.sender_id = u.id 
        WHERE m.room = ? AND m.is_deleted = FALSE
        ORDER BY m.created_at 
        LIMIT 50
      `,
        [room],
      )

      // Formater les messages pour l'affichage
      const formattedMessages = messages.map((message) => ({
        id: message.id,
        text: message.text,
        sender: {
          id: message.sender_id,
          username: message.username,
          avatar: message.avatar,
        },
        time: formatTime(message.created_at),
        created_at: message.created_at,
        is_edited: message.is_edited,
      }))

      socket.emit("messageHistory", { room, messages: formattedMessages })

      // Notifier les autres utilisateurs
      socket.to(room).emit("userJoined", {
        user: {
          id: socket.userId,
          username: socket.username,
        },
        room,
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Erreur lors de la rejointe du salon:", error)
      socket.emit("error", { message: "Erreur lors de la rejointe du salon" })
    }
  })

  // Gestion de l'événement de création de salon
  socket.on("createRoom", async (roomData) => {
    try {
      const { name, description, isPrivate } = roomData

      if (!socket.userId) {
        return socket.emit("error", { message: "Vous devez être authentifié pour créer un salon" })
      }

      // Vérifier si le salon existe déjà
      const [existingRooms] = await pool.query("SELECT * FROM rooms WHERE name = ?", [name])
      if (existingRooms.length > 0) {
        return socket.emit("error", { message: "Un salon avec ce nom existe déjà" })
      }

      // Créer un nouveau salon
      const [result] = await pool.query("INSERT INTO rooms (name, description, is_private) VALUES (?, ?, ?)", [
        name,
        description,
        isPrivate || false,
      ])

      console.log(`🏠 Nouveau salon créé: ${name}`)

      // Récupérer les informations du nouveau salon
      const [roomRows] = await pool.query("SELECT * FROM rooms WHERE id = ?", [result.insertId])
      const room = roomRows[0]

      // Rejoindre le nouveau salon
      socket.leave(socket.currentRoom)
      socket.join(name)
      socket.currentRoom = name

      // Envoyer la liste mise à jour des salons à tous les utilisateurs
      const [rooms] = await pool.query("SELECT * FROM rooms")
      io.emit("roomList", rooms)

      // Notifier la création du salon
      io.emit("roomCreated", room)
    } catch (error) {
      console.error("Erreur lors de la création du salon:", error)
      socket.emit("error", { message: "Erreur lors de la création du salon" })
    }
  })

  // Gestion de l'envoi de message
  socket.on("chatMessage", async (messageData) => {
    try {
      const { text } = messageData
      const room = socket.currentRoom || "general"

      if (!socket.userId) {
        return socket.emit("error", { message: "Vous devez être authentifié pour envoyer un message" })
      }

      if (!text || text.trim() === "") {
        return socket.emit("error", { message: "Le message ne peut pas être vide" })
      }

      console.log(`📩 Message reçu de ${socket.username} dans ${room}: ${text}`)

      // Enregistrer le message dans la base de données
      const [result] = await pool.query("INSERT INTO messages (sender_id, room, text) VALUES (?, ?, ?)", [
        socket.userId,
        room,
        text,
      ])

      const messageId = result.insertId

      // Récupérer le message avec les informations de l'expéditeur
      const [messageRows] = await pool.query(
        `
        SELECT m.*, u.username, u.avatar 
        FROM messages m 
        JOIN users u ON m.sender_id = u.id 
        WHERE m.id = ?
      `,
        [messageId],
      )

      const message = messageRows[0]

      // Formater le message pour l'affichage
      const formattedMessage = {
        id: message.id,
        text: message.text,
        sender: {
          id: message.sender_id,
          username: message.username,
          avatar: message.avatar,
        },
        room: message.room,
        time: formatTime(message.created_at),
        created_at: message.created_at,
      }

      // Envoyer le message à tous les clients dans la salle
      io.to(room).emit("message", formattedMessage)
    } catch (error) {
      console.error("Erreur lors de l'envoi du message:", error)
      socket.emit("error", { message: "Erreur lors de l'envoi du message" })
    }
  })

  // Gestion de la suppression de message
  socket.on("deleteMessage", async (messageData) => {
    try {
      const { messageId } = messageData

      if (!socket.userId) {
        return socket.emit("error", { message: "Vous devez être authentifié pour supprimer un message" })
      }

      // Vérifier si l'utilisateur est l'auteur du message
      const [messageRows] = await pool.query("SELECT * FROM messages WHERE id = ? AND sender_id = ?", [
        messageId,
        socket.userId,
      ])

      if (messageRows.length === 0) {
        return socket.emit("error", { message: "Vous ne pouvez pas supprimer ce message" })
      }

      // Marquer le message comme supprimé
      await pool.query("UPDATE messages SET is_deleted = TRUE WHERE id = ?", [messageId])

      // Notifier tous les clients dans la salle
      io.to(socket.currentRoom).emit("messageDeleted", { messageId })
    } catch (error) {
      console.error("Erreur lors de la suppression du message:", error)
      socket.emit("error", { message: "Erreur lors de la suppression du message" })
    }
  })

  // Gestion de l'édition de message
  socket.on("editMessage", async (messageData) => {
    try {
      const { messageId, text } = messageData

      if (!socket.userId) {
        return socket.emit("error", { message: "Vous devez être authentifié pour éditer un message" })
      }

      if (!text || text.trim() === "") {
        return socket.emit("error", { message: "Le message ne peut pas être vide" })
      }

      // Vérifier si l'utilisateur est l'auteur du message
      const [messageRows] = await pool.query("SELECT * FROM messages WHERE id = ? AND sender_id = ?", [
        messageId,
        socket.userId,
      ])

      if (messageRows.length === 0) {
        return socket.emit("error", { message: "Vous ne pouvez pas éditer ce message" })
      }

      // Mettre à jour le message
      await pool.query("UPDATE messages SET text = ?, is_edited = TRUE WHERE id = ?", [text, messageId])

      // Récupérer le message mis à jour
      const [updatedMessageRows] = await pool.query(
        `
        SELECT m.*, u.username, u.avatar 
        FROM messages m 
        JOIN users u ON m.sender_id = u.id 
        WHERE m.id = ?
      `,
        [messageId],
      )

      const message = updatedMessageRows[0]

      // Formater le message pour l'affichage
      const formattedMessage = {
        id: message.id,
        text: message.text,
        sender: {
          id: message.sender_id,
          username: message.username,
          avatar: message.avatar,
        },
        room: message.room,
        time: formatTime(message.created_at),
        created_at: message.created_at,
        is_edited: true,
      }

      // Notifier tous les clients dans la salle
      io.to(socket.currentRoom).emit("messageEdited", formattedMessage)
    } catch (error) {
      console.error("Erreur lors de l'édition du message:", error)
      socket.emit("error", { message: "Erreur lors de l'édition du message" })
    }
  })

  // Gestion de la frappe
  socket.on("typing", () => {
    if (!socket.userId || !socket.currentRoom) return

    socket.to(socket.currentRoom).emit("typing", {
      userId: socket.userId,
      username: socket.username,
      room: socket.currentRoom,
    })
  })

  // Gestion de l'arrêt de frappe
  socket.on("stopTyping", () => {
    if (!socket.userId || !socket.currentRoom) return

    socket.to(socket.currentRoom).emit("stopTyping", {
      userId: socket.userId,
      room: socket.currentRoom,
    })
  })

  // Gestion de la déconnexion
  socket.on("disconnect", async () => {
    if (!socket.userId) return

    console.log(`👋 Utilisateur déconnecté: ${socket.username} (ID: ${socket.userId})`)

    try {
      // Mettre à jour le statut hors ligne
      await pool.query("UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = ?", [socket.userId])

      // Supprimer la connexion socket
      connectedUsers.delete(socket.userId.toString())

      // Envoyer la liste mise à jour des utilisateurs en ligne
      const [onlineUsers] = await pool.query("SELECT * FROM users WHERE is_online = TRUE")
      io.emit("userList", onlineUsers)

      // Notifier les autres utilisateurs
      io.emit("userLeft", {
        user: {
          id: socket.userId,
          username: socket.username,
        },
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Erreur lors de la déconnexion:", error)
    }
  })
})

// Route pour servir l'application
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"))
})

// Démarrer le serveur
const PORT = process.env.PORT || 3000

// Initialiser la base de données puis démarrer le serveur
initializeDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`
🚀 Serveur démarré sur le port ${PORT}
📱 Accédez à l'application à l'adresse http://localhost:${PORT}
    `)
  })
})
