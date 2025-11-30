const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const questions = require('./data/questions.js');
const servicesIA = require('./data/servicesIA.js');
const servicesRV = require('./data/servicesRV.js');
const cors = require('cors');

const app = express();

// Stockage des états du quiz par utilisateur
const quizStates = new Map();

// Middleware pour les cookies
app.use(cookieParser());

// Configuration des sessions
app.use(session({
  secret: 'votre_secret_key_complexe',
  name: 'quiz_session',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: false,
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 30 * 60 * 1000
  }
}));

// Configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// Middleware pour parser le JSON et les formulaires
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware CORS
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Accept', 'Origin', 'X-Quiz-User-Id']
}));

// Fichiers statiques
app.use(express.static(path.join(__dirname, 'public')));

// Nettoyage périodique des états inactifs (toutes les heures)
setInterval(() => {
  const now = Date.now();
  for (const [userId, state] of quizStates.entries()) {
    if (now - state.lastActivity > 3600000) { // 1 heure
      quizStates.delete(userId);
    }
  }
}, 3600000);

// Route principale
app.get('/', (req, res) => {
  try {
    res.render('index');
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).send('Une erreur est survenue');
  }
});

// Route pour gérer les actions du quiz
app.post('/action', (req, res) => {
  try {
    const { action, answer } = req.body;
    const userId = req.headers['x-quiz-user-id'];
    const origin = req.headers['origin'] || '';

    if (!userId) {
      return res.status(400).send('User ID required');
    }

    // Initialiser ou récupérer l'état du quiz pour cet utilisateur
    if (!quizStates.has(userId)) {
      quizStates.set(userId, {
        view: 'home',
        currentQuestion: 0,
        answers: [],
        lastActivity: Date.now()
      });
    }

    const quizState = quizStates.get(userId);
    quizState.lastActivity = Date.now();

    switch (action) {
      case 'start-quiz':
        quizState.view = 'quiz';
        quizState.currentQuestion = 0;
        quizState.answers = [];
        break;

      case 'answer':
        if (answer) {
          quizState.answers[quizState.currentQuestion] = answer;
          if (quizState.currentQuestion < questions.length - 1) {
            quizState.currentQuestion++;
          } else {
            quizState.view = 'results';
          }
        }
        break;

      case 'previous':
        if (quizState.currentQuestion > 0) {
          quizState.currentQuestion--;
        }
        break;

      case 'reset':
        quizState.view = 'home';
        quizState.currentQuestion = 0;
        quizState.answers = [];
        break;
    }

    // Mettre à jour l'état dans la Map
    quizStates.set(userId, quizState);

    // Détermine quel service afficher
    let servicesToShow = servicesRV;
    if (origin.includes('intelligence-artificielle.com')) {
      servicesToShow = servicesIA;
    }

    // Retourne la vue appropriée
    let viewData = {};
    switch (quizState.view) {
      case 'quiz':
        viewData = {
          question: questions[quizState.currentQuestion],
          currentQuestion: quizState.currentQuestion,
          totalQuestions: questions.length
        };
        return res.render('quiz', { ...viewData, layout: false });
      case 'results':
        viewData = { services: servicesToShow };
        return res.render('results', { ...viewData, layout: false });
      default:
        return res.render('index', { layout: false });
    }
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).send('Une erreur est survenue');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});