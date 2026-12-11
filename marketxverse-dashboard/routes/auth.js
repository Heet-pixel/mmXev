const express = require('express');
const router = express.Router();

// POST /api/login - checks the password against the one set in .env
router.post('/login', (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  if (password === process.env.LOGIN_PASSWORD) {
    req.session.loggedIn = true;
    return res.json({ success: true });
  }

  return res.status(401).json({ error: 'Incorrect password' });
});

// POST /api/logout - destroys the session
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

module.exports = router;
