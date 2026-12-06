require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const seedDatabase = require('./seed');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const programRoutes = require('./routes/programs');
const weightRoutes = require('./routes/weights');
const sessionRoutes = require('./routes/sessions');
const noteRoutes = require('./routes/notes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/weights', weightRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/notes', noteRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('Connecté à MongoDB');
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`Serveur SportSuivi démarré sur http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Erreur de connexion MongoDB :', err.message);
    process.exit(1);
  });
