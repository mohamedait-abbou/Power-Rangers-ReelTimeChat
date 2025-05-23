const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  avatar: {
    type: String,
    default: function () {
      // Générer une couleur aléatoire pour l'avatar
      const colors = ["FF5733", "33FF57", "3357FF", "F033FF", "FF33A8", "33FFF6", "FFD133"]
      const randomColor = colors[Math.floor(Math.random() * colors.length)]
      return `https://ui-avatars.com/api/?name=${this.username.charAt(0)}&background=${randomColor}&color=fff`
    },
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
})

// Méthode pour comparer les mots de passe
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}

// Middleware pour hacher le mot de passe avant de sauvegarder
userSchema.pre("save", async function (next) {
  // Seulement hacher le mot de passe s'il a été modifié (ou est nouveau)
  if (!this.isModified("password")) return next()

  try {
    // Générer un sel
    const salt = await bcrypt.genSalt(10)
    // Hacher le mot de passe avec le sel
    this.password = await bcrypt.hash(this.password, salt)
    next()
  } catch (error) {
    next(error)
  }
})

module.exports = mongoose.model("User", userSchema)
