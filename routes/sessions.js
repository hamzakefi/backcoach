const express = require('express');
const SessionLog = require('../models/SessionLog');
const { authenticate, canAccessUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const sessions = await SessionLog.find({ userId: req.params.userId }).sort({ createdAt: 1 });
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement des séances' });
  }
});

router.post('/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const { name, sec, date } = req.body;
    if (!name || !sec || Number(sec) <= 0) {
      return res.status(400).json({ error: 'Nom et durée (> 0 s) requis' });
    }
    const session = await SessionLog.create({
      userId: req.params.userId,
      date: date || new Date().toISOString().slice(0, 10),
      name: String(name).trim(),
      sec: Number(sec),
    });
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'enregistrement de la séance' });
  }
});

module.exports = router;
