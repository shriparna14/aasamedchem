const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'aasamedchem_secret_jwt_key_2026_precision_pharma';

/**
 * Middleware to authenticate requests using JWT
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  // Token format is usually: Bearer <token>
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

/**
 * Middleware to authorize specific user roles
 * @param {string[]} roles - Array of allowed roles, e.g. ['ADMIN', 'SELLER']
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Forbidden: Role '${req.user.role}' is not authorized to access this resource` 
      });
    }
    
    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRoles,
};
