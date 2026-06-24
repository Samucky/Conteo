const mongoose = require('mongoose');

const countSessionSchema = new mongoose.Schema(
  {
    area: { type: mongoose.Schema.Types.ObjectId, ref: 'Area', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    countNumber: { type: Number, enum: [1, 2, 3], required: true },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'in_progress',
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

countSessionSchema.index({ area: 1, date: 1, countNumber: 1 }, { unique: true });

module.exports = mongoose.model('CountSession', countSessionSchema);
