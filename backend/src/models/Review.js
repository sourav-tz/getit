const mongoose = require('mongoose');

const REVIEW_TAGS = [
  'punctual', 'skilled', 'fair_price', 'professional', 'friendly',
  'clean_work', 'responsive', 'honest', 'experienced', 'recommended',
];

const reviewSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    revieweeRole: { type: String, enum: ['worker', 'employer'], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 500, default: '' },
    tags: {
      type: [{ type: String, enum: REVIEW_TAGS }],
      default: [],
    },
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

reviewSchema.index({ reviewee: 1, createdAt: -1 });
reviewSchema.index({ job: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
module.exports.REVIEW_TAGS = REVIEW_TAGS;
