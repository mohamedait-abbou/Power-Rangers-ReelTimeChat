const jwt = require("jsonwebtoken")
const User = require("../models/User")

// Clé secrète pour JWT
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key"

// Middleware pour vérifier le token JWT
exports.authenticateToken = async (req, res, next) => {
  try {
    const token = req.cookies.token

    if (!token) {
      return res.status(401).json({ message: "Unauthorized - Missing token" })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    const user = await User.findById(decoded.userId).select("-password")

    if (!user) {
      return res.status(401).json({ message: "Unauthorized - User not found" })
    }

    req.user = user
    next()
  } catch (error) {
    console.error("Authentication error:", error)
    return res.status(401).json({ message: "Unauthorized - Invalid token" })
  }
}

// Fonction pour générer un token JWT
exports.generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" })
}
