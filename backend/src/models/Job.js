const mongoose = require('mongoose');

const JOB_STATUS = [
  'pending',      // Employer created, waiting for worker acceptance
  'accepted',     // Worker accepted
  'declined',     // Worker declined
  'in_progress',  // Work started
  'completed',    // Both marked done
  'cancelled',    // Employer cancelled
  'no_show',      // Worker didn't show up
];

const jobPhotoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String },
  type: { type: String, enum: ['before', 'after', 'problem'], default: 'problem' },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const jobSchema = new mongoose.Schema(
  {
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    workerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkerProfile',
    },
    skill: { type: String, required: true },
    title: { type: String, required: true, maxlength: 120 },
    description: { type: String, maxlength: 500 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] }, // [lng, lat]
    },
    address: { type: String, maxlength: 200 },
    status: { type: String, enum: JOB_STATUS, default: 'pending' },
    scheduledAt: { type: Date },
    acceptedAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    employerMarkedDone: { type: Boolean, default: false },
    workerMarkedDone: { type: Boolean, default: false },
    employerReviewed: { type: Boolean, default: false },
    workerReviewed: { type: Boolean, default: false },
    photos: { type: [jobPhotoSchema], default: [] },
    noShowReportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    noShowReason: { type: String, maxlength: 200 },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat' },
  },
  { timestamps: true }
);

jobSchema.index({ location: '2dsphere' });
jobSchema.index({ employer: 1, status: 1 });
jobSchema.index({ worker: 1, status: 1 });

module.exports = mongoose.model('Job', jobSchema);
module.exports.JOB_STATUS = JOB_STATUS;
