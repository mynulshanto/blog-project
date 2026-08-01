const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Reads the JWT from an httpOnly cookie (or Authorization header as fallback),
// verifies it, and attaches the logged-in user to req.user.
// Any route that needs a logged-in user uses this as middleware.
async function protect(req, res, next) {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authenticated. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

// Optional auth: attaches req.user if a valid token is present, but doesn't
// block the request if not. Useful for e.g. showing "you already liked this"
// on public GET routes without requiring login just to view a post.
async function attachUserIfPresent(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
  } catch (err) {
    // ignore invalid token for optional auth
  }
  next();
}

// Restricts a route to specific roles, e.g. router.delete('/:id', protect, requireRole('admin'), ...)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    next();
  };
}

module.exports = { protect, attachUserIfPresent, requireRole };
