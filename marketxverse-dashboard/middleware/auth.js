// Blocks access unless the session says the user has logged in.
function requireLogin(req, res, next) {
  if (req.session && req.session.loggedIn) {
    return next();
  }
  // API calls get a JSON 401, page loads get redirected to the login screen.
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.redirect('/login');
}

module.exports = { requireLogin };
