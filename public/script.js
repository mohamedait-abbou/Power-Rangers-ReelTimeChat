// Variables globales
let currentUser = null
let socket = null
let typingTimer
let notificationsEnabled = true
let darkMode = false
let editingMessageId = null
let currentRoom = "general"

// Éléments du DOM - Pages
const loginPage = document.getElementById("login-page")
const chatPage = document.getElementById("chat-page")
const signupPage = document.getElementById("signup-page")

// Éléments du DOM - Formulaires
const loginForm = document.getElementById("login-form")
const chatForm = document.getElementById("chat-form")
const editMessageForm = document.getElementById("edit-message-form")
const createRoomForm = document.getElementById("create-room-form")
const signupForm = document.getElementById("signup-form")

// Éléments du DOM - Messages d'erreur
const loginError = document.getElementById("login-error")
const signupError = document.getElementById("signup-error")

// Éléments du DOM - Chat
const chatMessages = document.getElementById("chat-messages")
const userList = document.getElementById("users")
const roomList = document.getElementById("rooms")
const msgInput = document.getElementById("msg")
const typingIndicator = document.getElementById("typing-indicator")
const userAvatar = document.getElementById("user-avatar")
const userName = document.getElementById("user-name")
const currentRoomElement = document.getElementById("current-room")
const roomDescription = document.getElementById("room-description")

// Éléments du DOM - Boutons
const logoutBtn = document.getElementById("logout-btn")
const themeToggle = document.getElementById("theme-toggle")
const notificationToggle = document.getElementById("notification-toggle")
const emojiButton = document.getElementById("emoji-button")
const createRoomBtn = document.getElementById("create-room-btn")
const showSignupLink = document.getElementById("show-signup")
const showLoginLink = document.getElementById("show-login")

// Éléments du DOM - Conteneurs
const emojiPickerContainer = document.getElementById("emoji-picker-container")
const emojiList = document.getElementById("emoji-list")

// Éléments du DOM - Modals
const editMessageModal = document.getElementById("edit-message-modal")
const createRoomModal = document.getElementById("create-room-modal")
const editMessageText = document.getElementById("edit-message-text")
const closeButtons = document.querySelectorAll(".close")

// Son de notification
const notificationSound = document.getElementById("notification-sound")

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
  console.log("DOM chargé, initialisation de l'application")

  // Vérifier si le thème sombre était activé précédemment
  if (localStorage.getItem("darkMode") === "true") {
    document.body.classList.add("dark-theme")
    if (themeToggle) {
      themeToggle.innerHTML = '<i class="fas fa-sun"></i>'
    }
    darkMode = true
  }

  // Vérifier si les notifications étaient désactivées précédemment
  if (localStorage.getItem("notifications") === "false") {
    if (notificationToggle) {
      notificationToggle.classList.add("muted")
    }
    notificationsEnabled = false
  }

  // Initialiser les événements des modals
  initModals()

  // Initialiser les emojis
  initEmojis()

  // Initialiser les événements de changement de formulaire
  initFormSwitching()

  // Afficher la page de connexion au chargement
  showLoginPage()
})

// Fonction pour initialiser les modals
function initModals() {
  // Fermer les modals quand on clique sur le bouton de fermeture
  closeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      editMessageModal.style.display = "none"
      createRoomModal.style.display = "none"
    })
  })

  // Fermer les modals quand on clique en dehors
  window.addEventListener("click", (e) => {
    if (e.target === editMessageModal) {
      editMessageModal.style.display = "none"
    }
    if (e.target === createRoomModal) {
      createRoomModal.style.display = "none"
    }
  })

  // Ouvrir le modal de création de salon
  if (createRoomBtn) {
    createRoomBtn.addEventListener("click", () => {
      createRoomModal.style.display = "block"
    })
  }
}

// Fonction pour initialiser les événements de changement de formulaire
function initFormSwitching() {
  if (showSignupLink) {
    showSignupLink.addEventListener("click", (e) => {
      e.preventDefault()
      showSignupPage()
    })
  }

  if (showLoginLink) {
    showLoginLink.addEventListener("click", (e) => {
      e.preventDefault()
      showLoginPage()
    })
  }
}

// Fonction pour initialiser les emojis
function initEmojis() {
  // Ajouter les événements de clic sur les emojis
  const emojis = emojiList.textContent.split(" ")
  emojiList.innerHTML = ""

  emojis.forEach((emoji) => {
    if (emoji.trim()) {
      const span = document.createElement("span")
      span.textContent = emoji
      span.addEventListener("click", () => {
        msgInput.value += emoji
        msgInput.focus()
        emojiPickerContainer.style.display = "none"
      })
      emojiList.appendChild(span)
    }
  })
}

// Fonction pour afficher la page de chat
function showChatPage() {
  console.log("Affichage de la page de chat")
  loginPage.classList.remove("active")
  signupPage.classList.remove("active")
  chatPage.classList.add("active")

  // Mettre à jour les informations de l'utilisateur
  if (currentUser) {
    userAvatar.src = currentUser.avatar
    userName.textContent = currentUser.username
  }
}

// Fonction pour afficher la page de connexion
function showLoginPage() {
  console.log("Affichage de la page de connexion")
  loginPage.classList.add("active")
  chatPage.classList.remove("active")
  signupPage.classList.remove("active")
  // Clear error messages
  loginError.textContent = ""
  signupError.textContent = ""
}

// Fonction pour afficher la page d'inscription
function showSignupPage() {
  console.log("Affichage de la page d'inscription")
  loginPage.classList.remove("active")
  chatPage.classList.remove("active")
  signupPage.classList.add("active")
  // Clear error messages
  loginError.textContent = ""
  signupError.textContent = ""
}

// Fonction pour initialiser le socket
function initializeSocket() {
  console.log("Initialisation du socket...")

  // Initialiser le socket
  socket = io()

  // Authentifier l'utilisateur
  socket.emit("authenticate", {
    userId: currentUser.id,
    username: currentUser.username,
  })

  // Gérer les événements socket
  setupSocketEvents()
}

// Fonction pour configurer les événements socket
function setupSocketEvents() {
  // Gérer les erreurs de connexion
  socket.on("connect_error", (error) => {
    console.error("Erreur de connexion socket:", error.message)
    alert("Erreur de connexion au serveur: " + error.message)
    showLoginPage()
  })

  // Écouter l'historique des messages
  socket.on("messageHistory", ({ room, messages }) => {
    console.log(`Reçu ${messages.length} messages d'historique pour ${room}`)

    // Effacer les messages existants
    chatMessages.innerHTML = ""

    // Afficher chaque message de l'historique
    messages.forEach((message) => {
      outputMessage(message)
    })

    // Faire défiler vers le bas pour voir les messages les plus récents
    chatMessages.scrollTop = chatMessages.scrollHeight
  })

  // Écouter les nouveaux messages
  socket.on("message", (message) => {
    console.log("Nouveau message reçu:", message.text)

    // Afficher le message
    outputMessage(message)

    // Faire défiler vers le bas pour voir les nouveaux messages
    chatMessages.scrollTop = chatMessages.scrollHeight

    // Jouer le son de notification si le message n'est pas de l'utilisateur actuel
    if (notificationsEnabled && message.sender.id !== currentUser.id) {
      notificationSound.play().catch((e) => console.log("Erreur de lecture audio:", e))
    }
  })

  // Écouter les messages édités
  socket.on("messageEdited", (message) => {
    console.log("Message édité:", message.id)

    // Trouver le message dans le DOM
    const messageElement = document.querySelector(`.message[data-id="${message.id}"]`)
    if (messageElement) {
      // Mettre à jour le texte du message
      const textElement = messageElement.querySelector(".text")
      if (textElement) {
        textElement.textContent = message.text
      }

      // Ajouter l'indicateur d'édition
      const metaRight = messageElement.querySelector(".meta-right")
      if (metaRight) {
        let editedIndicator = metaRight.querySelector(".edited-indicator")
        if (!editedIndicator) {
          editedIndicator = document.createElement("span")
          editedIndicator.className = "edited-indicator"
          editedIndicator.textContent = "(édité)"
          metaRight.insertBefore(editedIndicator, metaRight.firstChild)
        }
      }
    }
  })

  // Écouter les messages supprimés
  socket.on("messageDeleted", ({ messageId }) => {
    console.log("Message supprimé:", messageId)

    // Trouver le message dans le DOM et le supprimer
    const messageElement = document.querySelector(`.message[data-id="${messageId}"]`)
    if (messageElement) {
      messageElement.remove()
    }
  })

  // Écouter la liste des utilisateurs
  socket.on("userList", (users) => {
    console.log(`Liste des utilisateurs mise à jour: ${users.length} utilisateurs en ligne`)

    // Afficher la liste des utilisateurs
    outputUsers(users)
  })

  // Écouter la liste des salons
  socket.on("roomList", (rooms) => {
    console.log(`Liste des salons mise à jour: ${rooms.length} salons`)

    // Afficher la liste des salons
    outputRooms(rooms)
  })

  // Écouter l'événement de création de salon
  socket.on("roomCreated", (room) => {
    console.log(`Nouveau salon créé: ${room.name}`)

    // Fermer le modal
    createRoomModal.style.display = "none"

    // Réinitialiser le formulaire
    createRoomForm.reset()

    // Mettre à jour l'interface
    currentRoom = room.name
    currentRoomElement.textContent = room.name
    roomDescription.textContent = room.description || ""
  })

  // Écouter l'événement de frappe
  socket.on("typing", (data) => {
    // Afficher l'indicateur de frappe
    if (data.userId !== currentUser.id && data.room === currentRoom) {
      typingIndicator.textContent = `${data.username} est en train d'écrire...`
      typingIndicator.style.display = "block"
    }
  })

  // Écouter l'événement d'arrêt de frappe
  socket.on("stopTyping", (data) => {
    // Masquer l'indicateur de frappe si c'est le même utilisateur
    if (data.userId !== currentUser.id && data.room === currentRoom) {
      typingIndicator.style.display = "none"
    }
  })

  // Écouter l'événement d'utilisateur rejoint
  socket.on("userJoined", (data) => {
    console.log(`Utilisateur rejoint: ${data.user.username} dans ${data.room}`)

    // Afficher un message système si c'est le salon actuel
    if (currentRoom === data.room) {
      const message = {
        sender: { username: "Système" },
        text: `${data.user.username} a rejoint le salon`,
        time: data.time,
      }

      outputMessage(message)
      chatMessages.scrollTop = chatMessages.scrollHeight
    }
  })

  // Écouter l'événement d'utilisateur parti
  socket.on("userLeft", (data) => {
    console.log(`Utilisateur parti: ${data.user.username}`)

    // Afficher un message système
    const message = {
      sender: { username: "Système" },
      text: `${data.user.username} a quitté le chat`,
      time: data.time,
    }

    outputMessage(message)
    chatMessages.scrollTop = chatMessages.scrollHeight
  })

  // Écouter les erreurs
  socket.on("error", (error) => {
    console.error("Erreur socket:", error)
    alert(`Erreur: ${error.message}`)
  })
}

// Fonction pour afficher un message dans le DOM
function outputMessage(message) {
  const div = document.createElement("div")
  div.classList.add("message")

  if (message.id) {
    div.dataset.id = message.id
  }

  // Ajouter une classe spéciale pour les messages système
  if (message.sender.username === "Système") {
    div.classList.add("system-message")

    div.innerHTML = `
            <div class="meta">
                <div class="user-info">
                    <span class="username">${message.sender.username}</span>
                </div>
                <span class="time">${message.time}</span>
            </div>
            <p class="text">${message.text}</p>
        `
  } else {
    // Ajouter une classe spéciale pour mes propres messages
    if (currentUser && message.sender.id === currentUser.id) {
      div.classList.add("my-message")
    }

    let actionsHtml = ""
    if (currentUser && message.sender.id === currentUser.id) {
      actionsHtml = `
                <div class="actions">
                    <button class="edit-btn" title="Éditer"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" title="Supprimer"><i class="fas fa-trash"></i></button>
                </div>
            `
    }

    let editedIndicator = ""
    if (message.is_edited) {
      editedIndicator = '<span class="edited-indicator">(édité)</span>'
    }

    div.innerHTML = `
            <div class="meta">
                <div class="user-info">
                    <img src="${message.sender.avatar}" alt="${message.sender.username}">
                    <span class="username">${message.sender.username}</span>
                </div>
                <div class="meta-right">
                    ${editedIndicator}
                    ${actionsHtml}
                    <span class="time">${message.time}</span>
                </div>
            </div>
            <p class="text">${message.text}</p>
        `
  }

  chatMessages.appendChild(div)

  // Ajouter les événements pour les boutons d'édition et de suppression
  if (currentUser && message.sender.id === currentUser.id) {
    const editBtn = div.querySelector(".edit-btn")
    const deleteBtn = div.querySelector(".delete-btn")

    if (editBtn) {
      editBtn.addEventListener("click", () => {
        openEditMessageModal(message.id, message.text)
      })
    }

    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => {
        if (confirm("Êtes-vous sûr de vouloir supprimer ce message ?")) {
          deleteMessage(message.id)
        }
      })
    }
  }
}

// Fonction pour afficher la liste des utilisateurs dans le DOM
function outputUsers(users) {
  userList.innerHTML = ""

  users.forEach((user) => {
    const li = document.createElement("li")
    li.innerHTML = `
            <img src="${user.avatar}" alt="${user.username}">
            ${user.username}
            <span class="online-indicator"></span>
        `
    userList.appendChild(li)
  })
}

// Fonction pour afficher la liste des salons dans le DOM
function outputRooms(rooms) {
  roomList.innerHTML = ""

  rooms.forEach((room) => {
    const li = document.createElement("li")
    li.dataset.id = room.id
    li.dataset.name = room.name

    // Ajouter la classe active si c'est le salon actuel
    if (room.name === currentRoom) {
      li.classList.add("active")
    }

    li.innerHTML = `
            <i class="fas ${room.is_private ? "fa-lock" : "fa-hashtag"}"></i>
            ${room.name}
        `

    // Ajouter un événement de clic pour rejoindre le salon
    li.addEventListener("click", () => {
      joinRoom(room.name, room.description)
    })

    roomList.appendChild(li)
  })
}

// Fonction pour rejoindre un salon
function joinRoom(room, description) {
  // Mettre à jour le salon actuel
  currentRoom = room

  // Mettre à jour l'interface
  currentRoomElement.textContent = room
  roomDescription.textContent = description || ""

  // Mettre à jour les éléments actifs
  document.querySelectorAll(".room-list li").forEach((item) => {
    item.classList.remove("active")
    if (item.dataset.name === room) {
      item.classList.add("active")
    }
  })

  // Effacer les messages existants
  chatMessages.innerHTML = ""

  // Rejoindre le salon via socket
  socket.emit("joinRoom", { room })
}

// Fonction pour ouvrir le modal d'édition de message
function openEditMessageModal(messageId, text) {
  editingMessageId = messageId
  editMessageText.value = text
  editMessageModal.style.display = "block"
}

// Fonction pour supprimer un message
function deleteMessage(messageId) {
  if (socket) {
    socket.emit("deleteMessage", { messageId })
  }
}

// Gestion du formulaire de connexion
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault()
  console.log("Soumission du formulaire de connexion")

  const username = document.getElementById("username").value.trim()
  const password = document.getElementById("password").value.trim()

  if (!username || !password) {
    loginError.textContent = "Le nom d'utilisateur et le mot de passe sont requis"
    return
  }

  try {
    console.log("Envoi de la requête de connexion...")
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    })

    console.log("Réponse de la requête de connexion:", response.status)
    const data = await response.json()

    if (response.ok) {
      console.log("Connexion réussie:", data.user.username)
      // Mettre à jour l'utilisateur actuel
      currentUser = data.user

      // Initialiser le socket
      initializeSocket()

      // Afficher la page de chat
      showChatPage()
    } else {
      console.error("Erreur de connexion:", data.message)
      loginError.textContent = data.message || "Erreur lors de la connexion"
    }
  } catch (error) {
    console.error("Erreur lors de la connexion:", error)
    loginError.textContent = "Erreur lors de la connexion"
  }
})

// Gestion du formulaire d'envoi de message
chatForm.addEventListener("submit", (e) => {
  e.preventDefault()
  console.log("Soumission du formulaire d'envoi de message")

  // Récupérer le message
  const msg = msgInput.value.trim()

  // Vérifier si un message est présent
  if (!msg) {
    return
  }

  console.log("Envoi du message:", msg)

  // Envoyer le message au serveur
  socket.emit("chatMessage", { text: msg })

  // Vider le champ de saisie et lui redonner le focus
  msgInput.value = ""
  msgInput.focus()
})

// Gestion du formulaire d'édition de message
editMessageForm.addEventListener("submit", (e) => {
  e.preventDefault()
  console.log("Soumission du formulaire d'édition de message")

  const text = editMessageText.value.trim()

  if (!text) {
    return
  }

  // Envoyer la modification au serveur
  socket.emit("editMessage", { messageId: editingMessageId, text })

  // Fermer le modal
  editMessageModal.style.display = "none"
})

// Gestion du formulaire de création de salon
createRoomForm.addEventListener("submit", (e) => {
  e.preventDefault()
  console.log("Soumission du formulaire de création de salon")

  const name = document.getElementById("room-name").value.trim()
  const description = document.getElementById("room-description-input").value.trim()
  const isPrivate = document.getElementById("room-private").checked

  // Vérifier que le nom du salon est valide
  if (!name) {
    return
  }

  // Envoyer les données au serveur
  socket.emit("createRoom", { name, description, isPrivate })
})

// Gestion du formulaire d'inscription
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault()
  console.log("Soumission du formulaire d'inscription")

  const username = document.getElementById("signup-username").value.trim()
  const password = document.getElementById("signup-password").value.trim()

  if (!username || !password) {
    signupError.textContent = "Le nom d'utilisateur et le mot de passe sont requis"
    return
  }

  try {
    console.log("Envoi de la requête d'inscription...")
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    })

    console.log("Réponse de la requête d'inscription:", response.status)
    const data = await response.json()

    if (response.ok) {
      console.log("Inscription réussie:", data.user.username)
      // Mettre à jour l'utilisateur actuel
      currentUser = data.user

      // Initialiser le socket
      initializeSocket()

      // Afficher la page de chat
      showChatPage()
    } else {
      console.error("Erreur d'inscription:", data.message)
      signupError.textContent = data.message || "Erreur lors de l'inscription"
    }
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error)
    signupError.textContent = "Erreur lors de l'inscription"
  }
})

// Gestion du bouton de déconnexion
logoutBtn.addEventListener("click", async () => {
  console.log("Clic sur le bouton de déconnexion")
  try {
    const response = await fetch("/api/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId: currentUser.id }),
    })

    console.log("Réponse de la requête de déconnexion:", response.status)

    // Déconnecter le socket
    if (socket) {
      socket.disconnect()
    }

    // Réinitialiser l'utilisateur actuel
    currentUser = null

    // Afficher la page de connexion
    showLoginPage()
  } catch (error) {
    console.error("Erreur lors de la déconnexion:", error)
  }
})

// Gestion du bouton de thème
themeToggle.addEventListener("click", () => {
  console.log("Clic sur le bouton de thème")
  document.body.classList.toggle("dark-theme")
  darkMode = !darkMode

  // Mettre à jour l'icône
  themeToggle.innerHTML = darkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>'

  // Sauvegarder la préférence
  localStorage.setItem("darkMode", darkMode)
})

// Gestion du bouton de notification
notificationToggle.addEventListener("click", () => {
  console.log("Clic sur le bouton de notification")
  notificationsEnabled = !notificationsEnabled
  notificationToggle.classList.toggle("muted")

  // Sauvegarder la préférence
  localStorage.setItem("notifications", notificationsEnabled)
})

// Gestion du bouton emoji
emojiButton.addEventListener("click", () => {
  console.log("Clic sur le bouton emoji")
  emojiPickerContainer.style.display = emojiPickerContainer.style.display === "block" ? "none" : "block"
})

// Fermer le sélecteur d'emoji quand on clique ailleurs
document.addEventListener("click", (e) => {
  if (
    emojiPickerContainer &&
    emojiPickerContainer.style.display === "block" &&
    !emojiButton.contains(e.target) &&
    !emojiPickerContainer.contains(e.target)
  ) {
    console.log("Fermeture du sélecteur d'emoji")
    emojiPickerContainer.style.display = "none"
  }
})

// Gestion de la frappe
if (msgInput) {
  msgInput.addEventListener("input", () => {
    // Informer les autres utilisateurs que l'utilisateur est en train de taper
    if (socket) {
      socket.emit("typing")
    }

    // Effacer le timer précédent
    clearTimeout(typingTimer)

    // Définir un nouveau timer
    typingTimer = setTimeout(() => {
      if (socket) {
        socket.emit("stopTyping")
      }
    }, 1000)
  })
}
