require("dotenv").config()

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
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "chat_app",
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
    console.log("Connected to MySQL")

    const [userRows] = await pool.query("SELECT COUNT(*) as count FROM users")
    const [roomRows] = await pool.query("SELECT COUNT(*) as count FROM rooms")
    const [messageRows] = await pool.query("SELECT COUNT(*) as count FROM messages")

    console.log(`Users: ${userRows[0].count}`)
    console.log(`Rooms: ${roomRows[0].count}`)
    console.log(`Messages: ${messageRows[0].count}`)

    const [generalRoomRows] = await pool.query("SELECT * FROM rooms WHERE name = 'general'")
    if (generalRoomRows.length === 0) {
      await pool.query(
        "INSERT INTO rooms (name, description, is_private) VALUES ('general', 'General chat room', FALSE)",
      )
      console.log("General room created")
    }
  } catch (err) {
    console.error("MySQL connection error:", err)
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

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required" })
    }

    const [users] = await pool.query(
      "SELECT id, username, password, avatar, is_online, last_seen, created_at FROM users WHERE username = ?",
      [username]
    )

    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid username or password" })
    }

    const user = users[0]

    const passwordMatch = await bcrypt.compare(password, user.password)

    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid username or password" })
    }

    await pool.query("UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = ?", [user.id])

    const { password: _password, ...safeUser } = user
    res.status(200).json({ user: safeUser })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ message: "Login error" })
  }
})

app.post("/api/signup", async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required" })
    }

    const [existingUsers] = await pool.query("SELECT * FROM users WHERE username = ?", [username])

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: "Username already taken" })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const colors = ["FF5733", "33FF57", "3357FF", "F033FF", "FF33A8", "33FFF6", "FFD133"]
    const randomColor = colors[Math.floor(Math.random() * colors.length)]
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(username.charAt(0))}&background=${randomColor}&color=fff`

    const [result] = await pool.query(
      "INSERT INTO users (username, password, avatar, is_online) VALUES (?, ?, ?, TRUE)",
      [username, hashedPassword, avatar]
    )
    const userId = result.insertId

    const [newUserRows] = await pool.query(
      "SELECT id, username, avatar, is_online, last_seen, created_at FROM users WHERE id = ?",
      [userId]
    )
    const user = newUserRows[0]

    res.status(201).json({ user })
  } catch (error) {
    console.error("Signup error:", error)
    res.status(500).json({ message: "Signup error" })
  }
})

app.post("/api/logout", async (req, res) => {
  try {
    const { userId } = req.body

    if (!userId) {
      return res.status(400).json({ message: "User ID required" })
    }

    await pool.query("UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = ?", [userId])

    res.status(200).json({ message: "Logout successful" })
  } catch (error) {
    console.error("Logout error:", error)
    res.status(500).json({ message: "Logout error" })
  }
})

// Liste des utilisateurs connectés
const connectedUsers = new Map()

// Gestion des connexions Socket.IO
io.on("connection", async (socket) => {
  console.log(`New socket connection: ${socket.id}`)

  socket.on("authenticate", async (userData) => {
    try {
      const { userId, username } = userData

      if (!userId || !username) {
        return socket.emit("error", { message: "Invalid authentication data" })
      }

      console.log(`User connected: ${username} (ID: ${userId})`)

      socket.userId = userId
      socket.username = username

      connectedUsers.set(userId.toString(), socket.id)

      socket.join("general")
      socket.currentRoom = "general"

      const [onlineUsers] = await pool.query(
        "SELECT id, username, avatar, is_online, last_seen FROM users WHERE is_online = TRUE"
      )
      io.emit("userList", onlineUsers)

      const [rooms] = await pool.query("SELECT * FROM rooms")
      socket.emit("roomList", rooms)

      const [messages] = await pool.query(`
        SELECT m.*, u.username, u.avatar 
        FROM messages m 
        JOIN users u ON m.sender_id = u.id 
        WHERE m.room = 'general' AND m.is_deleted = FALSE
        ORDER BY m.created_at 
        LIMIT 50
      `)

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

      io.emit("userJoined", {
        user: {
          id: userId,
          username: username,
        },
        room: "general",
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Socket authentication error:", error)
      socket.emit("error", { message: "Socket authentication error" })
    }
  })

  socket.on("joinRoom", async ({ room }) => {
    try {
      if (!socket.userId) {
        return socket.emit("error", { message: "You must be authenticated to join a room" })
      }

      const [roomRows] = await pool.query("SELECT * FROM rooms WHERE name = ?", [room])
      if (roomRows.length === 0) {
        return socket.emit("error", { message: "Room not found" })
      }

      socket.leave(socket.currentRoom)

      socket.join(room)
      socket.currentRoom = room
      console.log(`User ${socket.username} joined room ${room}`)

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

      io.emit("userJoined", {
        user: {
          id: socket.userId,
          username: socket.username,
        },
        room,
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Room join error:", error)
      socket.emit("error", { message: "Room join error" })
    }
  })

  socket.on("createRoom", async (roomData) => {
    try {
      const { name, description, isPrivate } = roomData

      if (!socket.userId) {
        return socket.emit("error", { message: "You must be authenticated to create a room" })
      }

      const [existingRooms] = await pool.query("SELECT * FROM rooms WHERE name = ?", [name])
      if (existingRooms.length > 0) {
        return socket.emit("error", { message: "A room with this name already exists" })
      }

      const [result] = await pool.query("INSERT INTO rooms (name, description, is_private) VALUES (?, ?, ?)", [
        name,
        description,
        isPrivate || false,
      ])

      console.log(`New room created: ${name}`)

      const [roomRows] = await pool.query("SELECT * FROM rooms WHERE id = ?", [result.insertId])
      const room = roomRows[0]

      socket.leave(socket.currentRoom)
      socket.join(name)
      socket.currentRoom = name

      const [rooms] = await pool.query("SELECT * FROM rooms")
      io.emit("roomList", rooms)

      io.emit("roomCreated", room)
    } catch (error) {
      console.error("Room creation error:", error)
      socket.emit("error", { message: "Room creation error" })
    }
  })

  socket.on("chatMessage", async (messageData) => {
    try {
      const { text } = messageData
      const room = socket.currentRoom || "general"

      if (!socket.userId) {
        return socket.emit("error", { message: "You must be authenticated to send a message" })
      }

      if (!text || text.trim() === "") {
        return socket.emit("error", { message: "Message cannot be empty" })
      }

      console.log(`Message received from ${socket.username} in ${room}: ${text}`)

      const [result] = await pool.query("INSERT INTO messages (sender_id, room, text) VALUES (?, ?, ?)", [
        socket.userId,
        room,
        text,
      ])

      const messageId = result.insertId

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

      io.to(room).emit("message", formattedMessage)
    } catch (error) {
      console.error("Message sending error:", error)
      socket.emit("error", { message: "Message sending error" })
    }
  })

  socket.on("deleteMessage", async (messageData) => {
    try {
      const { messageId } = messageData

      if (!socket.userId) {
        return socket.emit("error", { message: "You must be authenticated to delete a message" })
      }

      const [messageRows] = await pool.query("SELECT * FROM messages WHERE id = ? AND sender_id = ?", [
        messageId,
        socket.userId,
      ])

      if (messageRows.length === 0) {
        return socket.emit("error", { message: "You cannot delete this message" })
      }

      await pool.query("UPDATE messages SET is_deleted = TRUE WHERE id = ?", [messageId])

      io.to(socket.currentRoom).emit("messageDeleted", { messageId })
    } catch (error) {
      console.error("Message deletion error:", error)
      socket.emit("error", { message: "Message deletion error" })
    }
  })

  socket.on("editMessage", async (messageData) => {
    try {
      const { messageId, text } = messageData

      if (!socket.userId) {
        return socket.emit("error", { message: "You must be authenticated to edit a message" })
      }

      if (!text || text.trim() === "") {
        return socket.emit("error", { message: "Message cannot be empty" })
      }

      const [messageRows] = await pool.query("SELECT * FROM messages WHERE id = ? AND sender_id = ?", [
        messageId,
        socket.userId,
      ])

      if (messageRows.length === 0) {
        return socket.emit("error", { message: "You cannot edit this message" })
      }

      await pool.query("UPDATE messages SET text = ?, is_edited = TRUE WHERE id = ?", [text, messageId])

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

      io.to(socket.currentRoom).emit("messageEdited", formattedMessage)
    } catch (error) {
      console.error("Message editing error:", error)
      socket.emit("error", { message: "Message editing error" })
    }
  })

  socket.on("typing", () => {
    if (!socket.userId || !socket.currentRoom) return

    socket.to(socket.currentRoom).emit("typing", {
      userId: socket.userId,
      username: socket.username,
      room: socket.currentRoom,
    })
  })

  socket.on("stopTyping", () => {
    if (!socket.userId || !socket.currentRoom) return

    socket.to(socket.currentRoom).emit("stopTyping", {
      userId: socket.userId,
      room: socket.currentRoom,
    })
  })

  socket.on("disconnect", async () => {
    if (!socket.userId) return

    console.log(`User disconnected: ${socket.username} (ID: ${socket.userId})`)

    try {
      await pool.query("UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = ?", [socket.userId])

      connectedUsers.delete(socket.userId.toString())

      const [onlineUsers] = await pool.query(
        "SELECT id, username, avatar, is_online, last_seen FROM users WHERE is_online = TRUE"
      )
      io.emit("userList", onlineUsers)

      io.emit("userLeft", {
        user: {
          id: socket.userId,
          username: socket.username,
        },
        time: formatTime(new Date()),
      })
    } catch (error) {
      console.error("Disconnect error:", error)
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
🚀 Server started on port ${PORT}
📱 Access the application at http://localhost:${PORT}
    `)
  })
})
