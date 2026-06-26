// middleware/auth.js
const jwt = require('jsonwebtoken');

const SECRET = () => process.env.JWT_SECRET || 'fallback_dev_secret_change_me';

// Sign an admin token (1 day expiry)
const signToken = () =>
  jwt.sign({ role: 'admin' }, SECRET(), { expiresIn: '1d' });

// Middleware — protects admin routes
const requireAdmin = (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorised' });
  try {
    jwt.verify(token, SECRET());
    next();
  } catch {
    res.status(401).json({ error: 'Token invalid or expired' });
  }
};

module.exports = { signToken, requireAdmin };
