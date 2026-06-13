const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { protect, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../config/cloudinary');
const Job = require('../models/Job');
const Chat = require('../models/Chat');
const WorkerProfile = require('../models/WorkerProfile');
const User = require('../models/User');

// POST /api/jobs  — employer creates a job request
router.post(
  '/',
  protect,
  requireRole('employer'),
  [
    body('workerId').notEmpty(),
    body('skill').notEmpty(),
    body('title').notEmpty().isLength({ max: 120 }),
    body('description').optional().isLength({ max: 500 }),
    body('address').optional().isLength({ max: 200 }),
    body('scheduledAt').optional().isISO8601(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { workerId, skill, title, description, address, scheduledAt, location } = req.body;

    try {
      const workerUser = await User.findById(workerId);
      if (!workerUser || workerUser.role !== 'worker') {
        return res.status(404).json({ message: 'Worker not found' });
      }
      const workerProfile = await WorkerProfile.findOne({ user: workerId });

      // Create or find existing chat between employer and worker
      let chat = await Chat.findOne({ participants: { $all: [req.user._id, workerId] } });
      if (!chat) {
        chat = await Chat.create({ participants: [req.user._id, workerId] });
      }

      const job = await Job.create({
        employer: req.user._id,
        worker: workerId,
        workerProfile: workerProfile?._id,
        skill,
        title,
        description,
        address,
        location,
        scheduledAt,
        chat: chat._id,
      });

      chat.job = job._id;
      await chat.save();

      await job.populate([
        { path: 'employer', select: 'name avatar phone' },
        { path: 'worker', select: 'name avatar phone' },
      ]);

      res.status(201).json(job);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// GET /api/jobs  — list jobs for current user
router.get('/', protect, async (req, res) => {
  const { status, page = 1 } = req.query;
  const filter = req.user.role === 'employer'
    ? { employer: req.user._id }
    : { worker: req.user._id };
  if (status) filter.status = status;

  try {
    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * 20)
      .limit(20)
      .populate('employer', 'name avatar')
      .populate('worker', 'name avatar')
      .select('-photos');
    const total = await Job.countDocuments(filter);
    res.json({ jobs, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/jobs/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('employer', 'name avatar phone')
      .populate('worker', 'name avatar phone')
      .populate('workerProfile', 'skills rating reviewCount');
    if (!job) return res.status(404).json({ message: 'Job not found' });
    const ids = [job.employer._id.toString(), job.worker._id.toString()];
    if (!ids.includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(job);
  } catch {
    res.status(404).json({ message: 'Job not found' });
  }
});

// PUT /api/jobs/:id/accept  — worker accepts
router.put('/:id/accept', protect, requireRole('worker'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.worker.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your job' });
    }
    if (job.status !== 'pending') {
      return res.status(400).json({ message: `Cannot accept a ${job.status} job` });
    }
    job.status = 'accepted';
    job.acceptedAt = new Date();
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/jobs/:id/decline  — worker declines
router.put('/:id/decline', protect, requireRole('worker'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.worker.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your job' });
    }
    if (!['pending', 'accepted'].includes(job.status)) {
      return res.status(400).json({ message: 'Cannot decline at this stage' });
    }
    job.status = 'declined';
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/jobs/:id/start
router.put('/:id/start', protect, requireRole('worker'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job || job.worker.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Job not found' });
    }
    if (job.status !== 'accepted') {
      return res.status(400).json({ message: 'Job must be accepted first' });
    }
    job.status = 'in_progress';
    job.startedAt = new Date();
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/jobs/:id/cancel  — employer cancels
router.put('/:id/cancel', protect, requireRole('employer'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job || job.employer.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Job not found' });
    }
    if (['completed', 'cancelled'].includes(job.status)) {
      return res.status(400).json({ message: 'Cannot cancel this job' });
    }
    job.status = 'cancelled';
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/jobs/:id/complete  — either party marks done; finalise when both confirm
router.put('/:id/complete', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const isEmployer = job.employer.toString() === req.user._id.toString();
    const isWorker = job.worker.toString() === req.user._id.toString();
    if (!isEmployer && !isWorker) return res.status(403).json({ message: 'Access denied' });

    if (!['accepted', 'in_progress'].includes(job.status)) {
      return res.status(400).json({ message: 'Job is not in progress' });
    }

    if (isEmployer) job.employerMarkedDone = true;
    if (isWorker) job.workerMarkedDone = true;

    if (job.employerMarkedDone && job.workerMarkedDone) {
      job.status = 'completed';
      job.completedAt = new Date();

      // Update worker stats
      await WorkerProfile.findOneAndUpdate(
        { user: job.worker },
        { $inc: { completedJobs: 1 } }
      );
    }
    await job.save();
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/jobs/:id/no-show  — report no-show
router.post('/:id/no-show', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const isParticipant = [job.employer.toString(), job.worker.toString()]
      .includes(req.user._id.toString());
    if (!isParticipant) return res.status(403).json({ message: 'Access denied' });

    if (job.status !== 'accepted') {
      return res.status(400).json({ message: 'Can only report no-show on accepted jobs' });
    }

    job.status = 'no_show';
    job.noShowReportedBy = req.user._id;
    job.noShowReason = req.body.reason || '';
    await job.save();

    // Increment flag on the reported person
    const reportedUserId = req.user._id.toString() === job.employer.toString()
      ? job.worker
      : job.employer;
    await User.findByIdAndUpdate(reportedUserId, { $inc: { flagCount: 1 } });
    await WorkerProfile.findOneAndUpdate(
      { user: job.worker },
      { $inc: { noShowCount: 1 } }
    );

    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/jobs/:id/photos  — upload job photos (before/after/problem)
router.post(
  '/:id/photos',
  protect,
  uploadImage.single('photo'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No photo' });
    try {
      const job = await Job.findById(req.params.id);
      if (!job) return res.status(404).json({ message: 'Job not found' });

      const isParticipant = [job.employer.toString(), job.worker.toString()]
        .includes(req.user._id.toString());
      if (!isParticipant) return res.status(403).json({ message: 'Access denied' });

      const photo = {
        url: req.file.path,
        publicId: req.file.filename,
        type: req.body.type || 'problem',
        uploadedBy: req.user._id,
      };
      job.photos.push(photo);
      await job.save();

      // If it's an after photo, add to worker's gallery too
      if (photo.type === 'after') {
        await WorkerProfile.findOneAndUpdate(
          { user: job.worker },
          {
            $push: {
              workPhotos: {
                url: photo.url,
                publicId: photo.publicId,
                caption: `After - ${job.title}`,
                jobId: job._id,
              },
            },
          }
        );
      }

      res.json(photo);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;
