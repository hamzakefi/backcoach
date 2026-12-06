const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true },
    prenom: { type: String, required: true, trim: true },
    age: { type: Number, required: true },
    poids: { type: Number, required: true },
    taille: { type: Number, required: true },
    handicap: { type: String, required: true },
    ops: { type: String, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    pass: { type: String, required: true },
    role: { type: String, enum: ['admin', 'coach', 'user'], default: 'user' },
    coachId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    profile: { type: profileSchema, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
