const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Program = require('../models/Program');
const WeightEntry = require('../models/WeightEntry');
const SessionLog = require('../models/SessionLog');
const Note = require('../models/Note');
const { authenticate, requireRole, canAccessUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Admin activity stats
router.get('/admin/activity', requireRole('admin'), async (req, res) => {
  try {
    const [admins, coaches, users, totalSessions, totalMessages, recentSessions] = await Promise.all([
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'coach' }),
      User.countDocuments({ role: 'user' }),
      SessionLog.countDocuments(),
      Note.countDocuments({ from: 'user' }),
      SessionLog.find().sort({ date: -1, createdAt: -1 }).limit(10).populate('userId', 'username'),
    ]);

    res.json({
      counts: { admins, coaches, users, totalSessions, totalMessages },
      recentSessions: recentSessions.map((s) => ({
        _id: s._id,
        date: s.date,
        name: s.name,
        sec: s.sec,
        username: s.userId ? s.userId.username : 'Inconnu',
      })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement de l\'activité' });
  }
});

// Admin JSON export (without passwords)
router.get('/admin/export', requireRole('admin'), async (req, res) => {
  try {
    const [users, programs, weights, sessions, notes] = await Promise.all([
      User.find().select('-pass').lean(),
      Program.find().lean(),
      WeightEntry.find().lean(),
      SessionLog.find().lean(),
      Note.find().lean(),
    ]);
    res.json({ users, programs, weights, sessions, notes });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'export' });
  }
});

// List users (admin sees all, coach sees assigned users)
router.get('/', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { role: 'user', coachId: req.user._id };
    const users = await User.find(filter).select('-pass').sort({ createdAt: 1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement des utilisateurs' });
  }
});

// Get single user
router.get('/:id', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.id);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });
    const user = await User.findById(req.params.id).select('-pass');
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create user (admin or coach)
router.post('/', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const { username, pw, role, coachId } = req.body;
    if (!username || !pw || pw.length < 6) {
      return res.status(400).json({ error: 'Identifiant et mot de passe (6+ car.) requis' });
    }
    const existing = await User.findOne({ username: username.trim() });
    if (existing) {
      return res.status(409).json({ error: 'Identifiant déjà utilisé' });
    }

    const isAdmin = req.user.role === 'admin';
    const finalRole = isAdmin && ['admin', 'coach', 'user'].includes(role) ? role : 'user';
    const finalCoachId = isAdmin ? (coachId || null) : req.user._id;

    const hashedPass = await bcrypt.hash(pw, 10);
    const created = await User.create({
      username: username.trim(),
      pass: hashedPass,
      role: finalRole,
      coachId: finalCoachId,
      profile: null,
    });

    const safeUser = created.toObject();
    delete safeUser.pass;
    res.status(201).json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la création du compte' });
  }
});

// Change role (admin only)
router.patch('/:id/role', requireRole('admin'), async (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'coach', 'user'].includes(role)) {
      return res.status(400).json({ error: 'Rôle invalide' });
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-pass');
    if (!updated) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du changement de rôle' });
  }
});

// Reset / change password
router.patch('/:id/password', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.id);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const { pw } = req.body;
    if (!pw || pw.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
    }
    const hashedPass = await bcrypt.hash(pw, 10);
    const updated = await User.findByIdAndUpdate(req.params.id, { pass: hashedPass });
    if (!updated) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({ message: 'Mot de passe modifié' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la modification du mot de passe' });
  }
});

// Delete user and associated data
router.delete('/:id', requireRole('admin', 'coach'), async (req, res) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      return res.status(400).json({ error: 'Impossible de supprimer votre propre compte' });
    }
    const allowed = await canAccessUser(req.user, req.params.id);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Utilisateur introuvable' });

    await Promise.all([
      Program.deleteMany({ userId: req.params.id }),
      WeightEntry.deleteMany({ userId: req.params.id }),
      SessionLog.deleteMany({ userId: req.params.id }),
      Note.deleteMany({ userId: req.params.id }),
    ]);

    res.json({ message: 'Compte et données associées supprimés' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la suppression' });
  }
});

module.exports = router;
