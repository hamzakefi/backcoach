const express = require('express');
const WeightEntry = require('../models/WeightEntry');
const { authenticate, canAccessUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const weights = await WeightEntry.find({ userId: req.params.userId }).sort({ createdAt: 1 });
    res.json({ weights });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement des poids' });
  }
});

router.post('/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const { w, date } = req.body;
    if (w === undefined || isNaN(Number(w))) {
      return res.status(400).json({ error: 'Poids valide requis' });
    }
    const entry = await WeightEntry.create({
      userId: req.params.userId,
      date: date || new Date().toISOString().slice(0, 10),
      w: Number(w),
    });
    res.status(201).json({ entry });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'enregistrement du poids' });
  }
});

module.exports = router;
