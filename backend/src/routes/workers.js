const router = require('express').Router();
const { body, query, validationResult } = require('express-validator');
const { protect, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../config/cloudinary');
const { getRedis } = require('../config/redis');
const WorkerProfile = require('../models/WorkerProfile');
const User = require('../models/User');

// GET /api/workers/search  — geospatial search (public)
router.get('/search', async (req, res) => {
  const { lat, lng, skill, radius = 5, minRating = 0, availability, page = 1 } = req.query;

  if (!lat || !lng) return res.status(400).json({ message: 'lat and lng are required' });

  const radiusKm = Math.min(parseFloat(radius), 50);
  const skip = (parseInt(page) - 1) * 20;

  const cacheKey = `search:${lat}:${lng}:${skill || 'all'}:${radiusKm}:${minRating}:${availability || 'all'}:${page}`;

  try {
    const redis = getRedis();
    const cached = await redis.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    const geoFilter = {
      location: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: radiusKm * 1000,
        },
      },
    };

    const filter = { ...geoFilter, isProfileComplete: true };
    if (skill) filter.skills = skill;
    if (availability) filter.availability = availability;
    if (parseFloat(minRating) > 0) filter.rating = { $gte: parseFloat(minRating) };

    const [workers, total] = await Promise.all([
      WorkerProfile.find(filter)
        .skip(skip)
        .limit(20)
        .populate('user', 'name avatar phone flagCount isBanned')
        .select('-__v'),
      WorkerProfile.countDocuments(filter),
    ]);

    const result = { workers, total, page: parseInt(page), pages: Math.ceil(total / 20) };
    await redis.setex(cacheKey, parseInt(process.env.SEARCH_CACHE_TTL) || 60, JSON.stringify(result));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Search failed' });
  }
});

// GET /api/workers/:id  — public worker profile
router.get('/:id', async (req, res) => {
  try {
    const profile = await WorkerProfile.findById(req.params.id)
      .populate('user', 'name avatar phone flagCount createdAt')
      .select('-__v');
    if (!profile) return res.status(404).json({ message: 'Worker not found' });
    res.json(profile);
  } catch {
    res.status(404).json({ message: 'Worker not found' });
  }
});

// GET /api/workers/me/profile  — own profile
router.get('/me/profile', protect, requireRole('worker'), async (req, res) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/workers/me/profile  — update own profile
router.put(
  '/me/profile',
  protect,
  requireRole('worker'),
  [
    body('skills').optional().isArray({ min: 1, max: 5 }),
    body('bio').optional().isLength({ max: 300 }),
    body('experience').optional().isInt({ min: 0, max: 50 }),
    body('dailyRate').optional().isInt({ min: 0 }),
    body('availability').optional().isIn(['immediate', 'today', 'tomorrow', 'busy']),
    body('location.coordinates').optional().isArray({ min: 2, max: 2 }),
    body('languages').optional().isArray(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const allowed = ['skills', 'bio', 'experience', 'dailyRate', 'availability',
      'location', 'city', 'area', 'languages'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (updates.skills && updates.location && updates.skills.length > 0) {
      updates.isProfileComplete = true;
    }

    try {
      const profile = await WorkerProfile.findOneAndUpdate(
        { user: req.user._id },
        updates,
        { new: true, runValidators: true }
      );
      if (!profile) return res.status(404).json({ message: 'Profile not found' });
      res.json(profile);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  }
);

// POST /api/workers/me/photos  — upload work photos
router.post(
  '/me/photos',
  protect,
  requireRole('worker'),
  uploadImage.single('photo'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No photo uploaded' });
    try {
      const profile = await WorkerProfile.findOne({ user: req.user._id });
      if (!profile) return res.status(404).json({ message: 'Profile not found' });
      if (profile.workPhotos.length >= 20) {
        return res.status(400).json({ message: 'Maximum 20 work photos allowed' });
      }
      profile.workPhotos.push({
        url: req.file.path,
        publicId: req.file.filename,
        caption: req.body.caption || '',
      });
      await profile.save();
      res.json(profile.workPhotos[profile.workPhotos.length - 1]);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// DELETE /api/workers/me/photos/:photoId
router.delete('/me/photos/:photoId', protect, requireRole('worker'), async (req, res) => {
  try {
    const { cloudinary } = require('../config/cloudinary');
    const profile = await WorkerProfile.findOne({ user: req.user._id });
    const photo = profile.workPhotos.id(req.params.photoId);
    if (!photo) return res.status(404).json({ message: 'Photo not found' });

    if (photo.publicId) {
      await cloudinary.uploader.destroy(photo.publicId).catch(() => {});
    }
    photo.remove();
    await profile.save();
    res.json({ message: 'Photo removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/workers/me/avatar
router.put(
  '/me/avatar',
  protect,
  uploadImage.single('avatar'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
    try {
      req.user.avatar = req.file.path;
      await req.user.save();
      res.json({ avatar: req.user.avatar });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;
