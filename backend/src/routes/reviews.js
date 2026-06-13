const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const Review = require('../models/Review');
const Job = require('../models/Job');
const WorkerProfile = require('../models/WorkerProfile');
const { REVIEW_TAGS } = require('../models/Review');

// POST /api/reviews  — leave a review after job completion
router.post(
  '/',
  protect,
  [
    body('jobId').notEmpty(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('comment').optional().isLength({ max: 500 }),
    body('tags').optional().isArray(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { jobId, rating, comment, tags = [] } = req.body;

    try {
      const job = await Job.findById(jobId);
      if (!job) return res.status(404).json({ message: 'Job not found' });
      if (job.status !== 'completed') {
        return res.status(400).json({ message: 'Can only review completed jobs' });
      }

      const isEmployer = job.employer.toString() === req.user._id.toString();
      const isWorker = job.worker.toString() === req.user._id.toString();
      if (!isEmployer && !isWorker) return res.status(403).json({ message: 'Access denied' });

      // Determine reviewee
      const revieweeId = isEmployer ? job.worker : job.employer;
      const revieweeRole = isEmployer ? 'worker' : 'employer';

      // Check already reviewed
      const existing = await Review.findOne({ job: jobId, reviewer: req.user._id });
      if (existing) return res.status(400).json({ message: 'Already reviewed this job' });

      const validTags = tags.filter((t) => REVIEW_TAGS.includes(t));

      const review = await Review.create({
        job: jobId,
        reviewer: req.user._id,
        reviewee: revieweeId,
        revieweeRole,
        rating,
        comment,
        tags: validTags,
      });

      // Mark reviewed on job
      if (isEmployer) job.employerReviewed = true;
      if (isWorker) job.workerReviewed = true;
      await job.save();

      // Recalculate worker's average rating
      if (revieweeRole === 'worker') {
        const allReviews = await Review.find({ reviewee: revieweeId, revieweeRole: 'worker' });
        const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
        await WorkerProfile.findOneAndUpdate(
          { user: revieweeId },
          { rating: Math.round(avg * 10) / 10, reviewCount: allReviews.length }
        );
      }

      await review.populate('reviewer', 'name avatar');
      res.status(201).json(review);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// GET /api/reviews/worker/:userId  — public reviews for a worker
router.get('/worker/:userId', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  try {
    const reviews = await Review.find({ reviewee: req.params.userId, revieweeRole: 'worker', isPublic: true })
      .sort({ createdAt: -1 })
      .skip((page - 1) * 10)
      .limit(10)
      .populate('reviewer', 'name avatar')
      .populate('job', 'skill title');
    const total = await Review.countDocuments({ reviewee: req.params.userId, revieweeRole: 'worker' });
    res.json({ reviews, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
