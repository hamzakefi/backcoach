const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    from: { type: String, enum: ['user', 'coach'], required: true },
    type: { type: String, enum: ['question', 'remarque', 'conseil'], required: true },
    text: { type: String, required: true },
    reply: { type: String, default: '' },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);
