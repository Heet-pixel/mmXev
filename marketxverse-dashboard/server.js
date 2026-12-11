require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const { requireLogin } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const clientRoutes = require('./routes/clients');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/market';

// --- Database ---
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB at', MONGO_URI))
  .catch((err) => console.error('MongoDB connection error:', err));

// --- Core middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sessions are stored in MongoDB and use a plain session cookie
// (no maxAge), so once the browser is fully closed the cookie is
// dropped and the user has to enter the password again next time.
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: MONGO_URI }),
    cookie: {
      httpOnly: true
      // no "maxAge" => browser-session cookie, cleared on browser close
    }
  })
);

// --- Static assets (css/js) are public, pages are gated individually ---
app.use('/css', express.static(path.join(__dirname, 'public/css')));
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/img', express.static(path.join(__dirname, 'public/img')));

// --- Page routes ---
app.get('/', (req, res) => {
  res.redirect(req.session && req.session.loggedIn ? '/dashboard' : '/login');
});

app.get('/login', (req, res) => {
  if (req.session && req.session.loggedIn) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(__dirname, 'public/login.html'));
});

app.get('/dashboard', requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/dashboard.html'));
});

// --- API routes ---
app.use('/api', authRoutes);
app.use('/api/clients', requireLogin, clientRoutes);

app.listen(PORT, () => {
  console.log(`MarketMinds × EquiVerse dashboard running on http://localhost:${PORT}`);
});
