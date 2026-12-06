const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  dur: { type: Number, required: true },
  video: { type: String, default: '' },
  detail: { type: String, default: '' },
});

const mealSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  foods: { type: String, default: '' },
  recipe: { type: String, default: '' },
  photo: { type: String, default: '' },
  video: { type: String, default: '' },
});

const programSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    ex: { type: [exerciseSchema], default: [] },
    meals: { type: [mealSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Program', programSchema);
