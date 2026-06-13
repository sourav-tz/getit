const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[6-9]\d{9}$/, // Indian mobile numbers
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, enum: ['worker', 'employer'], required: true },
    avatar: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    flagCount: { type: Number, default: 0 },
    isBanned: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 });

module.exports = mongoose.model('User', userSchema);
