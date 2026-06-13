const mongoose = require('mongoose');

const SKILLS = [
  'plumbing', 'electrical', 'carpentry', 'painting', 'cooking',
  'driving', 'cleaning', 'gardening', 'ac_repair', 'appliance_repair',
  'masonry', 'welding', 'security', 'delivery', 'childcare',
  'eldercare', 'tailoring', 'beauty', 'pest_control', 'moving',
];

const AVAILABILITY = ['immediate', 'today', 'tomorrow', 'busy'];

const workPhotoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String },
  caption: { type: String, maxlength: 120 },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  uploadedAt: { type: Date, default: Date.now },
});

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    skills: {
      type: [{ type: String, enum: SKILLS }],
      validate: [(v) => v.length > 0 && v.length <= 5, 'Select 1-5 skills'],
    },
    bio: { type: String, maxlength: 300, default: '' },
    experience: { type: Number, min: 0, max: 50, default: 0 }, // years
    dailyRate: { type: Number, min: 0, default: 0 }, // INR per day
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator: (v) =>
            Array.isArray(v) &&
            v.length === 2 &&
            v[0] >= -180 && v[0] <= 180 &&
            v[1] >= -90 && v[1] <= 90,
          message: 'Invalid coordinates',
        },
      },
    },
    city: { type: String, trim: true },
    area: { type: String, trim: true },
    availability: {
      type: String,
      enum: AVAILABILITY,
      default: 'immediate',
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    completedJobs: { type: Number, default: 0 },
    noShowCount: { type: Number, default: 0 },
    workPhotos: { type: [workPhotoSchema], default: [] },
    idVerified: { type: Boolean, default: false },
    languages: {
      type: [String],
      default: ['Hindi'],
    },
    isProfileComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

workerProfileSchema.index({ location: '2dsphere' });
workerProfileSchema.index({ skills: 1 });
workerProfileSchema.index({ availability: 1 });
workerProfileSchema.index({ rating: -1 });

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
module.exports.SKILLS = SKILLS;
module.exports.AVAILABILITY = AVAILABILITY;
