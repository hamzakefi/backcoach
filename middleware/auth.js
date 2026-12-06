const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'sportsuivi_dev_secret';

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id).select('-pass');
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session invalide ou expirée' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès refusé' });
    }
    next();
  };
}

async function canAccessUser(reqUser, targetUserId) {
  if (reqUser.role === 'admin') return true;
  if (String(reqUser._id) === String(targetUserId)) return true;
  if (reqUser.role === 'coach') {
    const target = await User.findById(targetUserId).select('coachId role');
    return Boolean(target && target.role === 'user' && String(target.coachId) === String(reqUser._id));
  }
  return false;
}

module.exports = { authenticate, requireRole, canAccessUser, JWT_SECRET };
