const express = require("express")
const router = express.Router()
const User = require("../models/User")
const { generateToken, authenticateToken } = require("../middleware/auth")

// Route d'inscription
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    })

    if (existingUser) {
      return res.status(400).json({
        message: existingUser.email === email ? "Cet email est déjà utilisé" : "Ce nom d'utilisateur est déjà pris",
      })
    }

    // Créer un nouvel utilisateur
    const newUser = new User({
      username,
      email,
      password,
    })

    // Sauvegarder l'utilisateur (le mot de passe sera haché par le middleware)
    await newUser.save()

    // Générer un token JWT
    const token = generateToken(newUser._id)

    // Définir le cookie
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours
      sameSite: "strict",
    })

    // Renvoyer les informations de l'utilisateur (sans le mot de passe)
    const userResponse = {
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      avatar: newUser.avatar,
      createdAt: newUser.createdAt,
    }

    res.status(201).json({ user: userResponse })
  } catch (error) {
    console.error("Erreur d'inscription:", error)
    res.status(500).json({ message: "Erreur lors de l'inscription" })
  }
})

// Route de connexion
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    // Trouver l'utilisateur par email
    const user = await User.findOne({ email })

    if (!user) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" })
    }

    // Vérifier le mot de passe
    const isMatch = await user.comparePassword(password)

    if (!isMatch) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" })
    }

    // Mettre à jour le statut en ligne
    user.isOnline = true
    user.lastSeen = Date.now()
    await user.save()

    // Générer un token JWT
    const token = generateToken(user._id)

    // Définir le cookie
    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours
      sameSite: "strict",
    })

    // Renvoyer les informations de l'utilisateur (sans le mot de passe)
    const userResponse = {
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      createdAt: user.createdAt,
    }

    res.status(200).json({ user: userResponse })
  } catch (error) {
    console.error("Erreur de connexion:", error)
    res.status(500).json({ message: "Erreur lors de la connexion" })
  }
})

// Route de déconnexion
router.post("/logout", authenticateToken, async (req, res) => {
  try {
    // Mettre à jour le statut hors ligne
    const user = req.user
    user.isOnline = false
    user.lastSeen = Date.now()
    await user.save()

    // Effacer le cookie
    res.clearCookie("token")

    res.status(200).json({ message: "Déconnexion réussie" })
  } catch (error) {
    console.error("Erreur de déconnexion:", error)
    res.status(500).json({ message: "Erreur lors de la déconnexion" })
  }
})

// Route pour vérifier l'authentification
router.get("/me", authenticateToken, (req, res) => {
  res.status(200).json({ user: req.user })
})

module.exports = router
