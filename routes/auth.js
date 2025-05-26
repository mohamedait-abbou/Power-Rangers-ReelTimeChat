const express = require("express")
const router = express.Router()
const User = require("../models/User")
const { generateToken, authenticateToken } = require("../middleware/auth")

// Route d'inscription
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    })

    if (existingUser) {
      return res.status(400).json({
        message: existingUser.email === email ? "Email already in use" : "Username already taken",
      })
    }

    const newUser = new User({
      username,
      email,
      password,
    })

    await newUser.save()

    const token = generateToken(newUser._id)

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    })

    const userResponse = {
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      avatar: newUser.avatar,
      createdAt: newUser.createdAt,
    }

    res.status(201).json({ user: userResponse })
  } catch (error) {
    console.error("Registration error:", error)
    res.status(500).json({ message: "Registration error" })
  }
})

// Route de connexion
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email })

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" })
    }

    const isMatch = await user.comparePassword(password)

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" })
    }

    user.isOnline = true
    user.lastSeen = Date.now()
    await user.save()

    const token = generateToken(user._id)

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    })

    const userResponse = {
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      createdAt: user.createdAt,
    }

    res.status(200).json({ user: userResponse })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ message: "Login error" })
  }
})

// Route de déconnexion
router.post("/logout", authenticateToken, async (req, res) => {
  try {
    const user = req.user
    user.isOnline = false
    user.lastSeen = Date.now()
    await user.save()

    res.clearCookie("token")

    res.status(200).json({ message: "Logout successful" })
  } catch (error) {
    console.error("Logout error:", error)
    res.status(500).json({ message: "Logout error" })
  }
})

// Route pour vérifier l'authentification
router.get("/me", authenticateToken, (req, res) => {
  res.status(200).json({ user: req.user })
})

module.exports = router
