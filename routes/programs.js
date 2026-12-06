const express = require('express');
const Program = require('../models/Program');
const { authenticate, requireRole, canAccessUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Get program for a user
router.get('/:userId', async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    let program = await Program.findOne({ userId: req.params.userId });
    if (!program) {
      program = await Program.create({ userId: req.params.userId, ex: [], meals: [] });
    }
    res.json({ program });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors du chargement du programme' });
  }
});

// Add exercise
router.post('/:userId/ex', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const { name, dur, video, detail } = req.body;
    if (!name || !dur) {
      return res.status(400).json({ error: 'Nom et durée requis' });
    }

    const program = await Program.findOneAndUpdate(
      { userId: req.params.userId },
      { $push: { ex: { name: name.trim(), dur: Number(dur), video: video || '', detail: detail || '' } } },
      { new: true, upsert: true }
    );
    res.status(201).json({ program });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'ajout de l\'exercice' });
  }
});

// Delete exercise
router.delete('/:userId/ex/:exId', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const program = await Program.findOneAndUpdate(
      { userId: req.params.userId },
      { $pull: { ex: { _id: req.params.exId } } },
      { new: true }
    );
    res.json({ program });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'exercice' });
  }
});

// Add meal
router.post('/:userId/meals', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const { name, foods, recipe, photo, video } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Nom du repas requis' });
    }

    const program = await Program.findOneAndUpdate(
      { userId: req.params.userId },
      {
        $push: {
          meals: {
            name: name.trim(),
            foods: foods || '',
            recipe: recipe || '',
            photo: photo || '',
            video: video || '',
          },
        },
      },
      { new: true, upsert: true }
    );
    res.status(201).json({ program });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de l\'ajout du repas' });
  }
});

// Delete meal
router.delete('/:userId/meals/:mealId', requireRole('admin', 'coach'), async (req, res) => {
  try {
    const allowed = await canAccessUser(req.user, req.params.userId);
    if (!allowed) return res.status(403).json({ error: 'Accès refusé' });

    const program = await Program.findOneAndUpdate(
      { userId: req.params.userId },
      { $pull: { meals: { _id: req.params.mealId } } },
      { new: true }
    );
    res.json({ program });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la suppression du repas' });
  }
});

module.exports = router;
