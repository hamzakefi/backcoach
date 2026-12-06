const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const WeightEntry = require('../models/WeightEntry');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis' });
    }
    const user = await User.findOne({ username: username.trim() });
    if (!user || !user.pass) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    }
    const valid = await bcrypt.compare(password, user.pass);
    if (!valid) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    }
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const safeUser = user.toObject();
    delete safeUser.pass;
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erreur serveur lors de la connexion' });
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', authenticate, async (req, res) => {
  try {
    const { nom, prenom, age, poids, taille, handicap, hd, ops } = req.body;
    if (!nom || !prenom || !age || !poids || !taille) {
      return res.status(400).json({ error: 'Champs de profil obligatoires manquants' });
    }
    const handicapText = handicap === 'oui' ? `Oui — ${hd || ''}`.trim() : 'Non';
    const profile = {
      nom: String(nom).trim(),
      prenom: String(prenom).trim(),
      age: Number(age),
      poids: Number(poids),
      taille: Number(taille),
      handicap: handicapText,
      ops: ops ? String(ops).trim() : '',
    };

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { profile },
      { new: true }
    ).select('-pass');

    const today = new Date().toISOString().slice(0, 10);
    await WeightEntry.create({
      userId: req.user._id,
      date: today,
      w: Number(poids),
    });

    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la sauvegarde du profil' });
  }
});

module.exports = router;
