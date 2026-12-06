const mongoose = require('mongoose');

const weightEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    w: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WeightEntry', weightEntrySchema);
