const jwt = require("jsonwebtoken")
const User = require("../models/User")

// Clé secrète pour JWT
const JWT_SECRET = process.env.JWT_SECRET || "votre_clé_secrète_jwt"

// Middleware pour vérifier le token JWT
exports.authenticateToken = async (req, res, next) => {
  try {
    const token = req.cookies.token

    if (!token) {
      return res.status(401).json({ message: "Non autorisé - Token manquant" })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    const user = await User.findById(decoded.userId).select("-password")

    if (!user) {
      return res.status(401).json({ message: "Non autorisé - Utilisateur non trouvé" })
    }

    req.user = user
    next()
  } catch (error) {
    console.error("Erreur d'authentification:", error)
    return res.status(401).json({ message: "Non autorisé - Token invalide" })
  }
}

// Fonction pour générer un token JWT
exports.generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" })
}
