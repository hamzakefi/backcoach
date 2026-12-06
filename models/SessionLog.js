const mongoose = require('mongoose');

const sessionLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    sec: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SessionLog', sessionLogSchema);
