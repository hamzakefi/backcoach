const express = require('express');
const Note = require('../models/Note');
const User = require('../models/User');
const { authenticate, requireRole, canAccessUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Get notes for current user or coach's assigned users
router.get('/', async (req, res) => {
  try {
    let notes;
    if (req.user.role === 'user') {
      notes = await Note.find({ userId: req.user._id }).sort({ createdAt: -1 });
    } else if (req.user.role === 'coach') {
      const assigned = await User.find({ role: 'user', coachId: req.user._id }).select('_id username');
      const ids = assigned.map((u) => u._id);
      notes = await Note.find({ userId: { $in: ids }, from: 'user' })
        .sort({ createdAt: -1 })
        .populate('userId', 'username');
    } else {
      notes = await Note.find({ from: 'user' }).sort({ createdAt: -1 }).populate('userId', 'username');
    }
    res.json({ notes });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement des notes' });
  }
});

// Get notes for a specific user
router.get('/user/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const notes = await Note.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json({ notes });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement des notes' });
  }
});

// Create note (user sends question/remarque, coach/admin sends conseil)
router.post('/', async (req, res) => {
  try {
    const { userId, type, text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'Le texte du message est requis' });
    }

    const today = new Date().toISOString().slice(0, 10);

    if (req.user.role === 'user') {
      const noteType = ['question', 'remarque'].includes(type) ? type : 'question';
      const note = await Note.create({
        userId: req.user._id,
        from: 'user',
        type: noteType,
        text: String(text).trim(),
        date: today,
      });
      return res.status(201).json({ note });
    }

    // Coach or admin sending advice
    if (!userId) return res.status(400).json({ error: 'userId requis' });
    const allowed = await canAccessUser(req.user, userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const note = await Note.create({
      userId,
      from: 'coach',
      type: 'conseil',
      text: String(text).trim(),
      date: today,
    });
    res.status(201).json({ note });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'envoi du message' });
  }
});

// Coach/admin replies to a user's note
router.patch('/:id/reply', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const { reply } = req.body;
    if (!reply || !String(reply).trim()) {
      return res.status(400).json({ error: 'Réponse requise' });
    }
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: 'Message introuvable' });

    const allowed = await canAccessUser(req.user, note.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    note.reply = String(reply).trim();
    await note.save();
    res.json({ note });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'envoi de la réponse' });
  }
});

module.exports = router;
