const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { getRedis } = require('../config/redis');
const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

// Generate a 6-digit OTP and store it in Redis
const generateOTP = () => String(Math.floor(100000 + Math.random() * 900000));

const sendOTP = async (phone, otp) => {
  // In production, use Twilio/Msg91. For dev, log to console.
  if (process.env.NODE_ENV === 'production' && process.env.TWILIO_ACCOUNT_SID) {
    const twilio = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    await twilio.messages.create({
      body: `Your Getit OTP is: ${otp}. Valid for 5 minutes.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${phone}`,
    });
  } else {
    console.log(`[DEV] OTP for ${phone}: ${otp}`);
  }
};

// POST /api/auth/send-otp
router.post(
  '/send-otp',
  [
    body('phone').matches(/^[6-9]\d{9}$/).withMessage('Invalid Indian mobile number'),
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('role').optional().isIn(['worker', 'employer']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { phone, name, role } = req.body;
    try {
      const redis = getRedis();
      const rateLimitKey = `otp_rate:${phone}`;
      const attempts = await redis.incr(rateLimitKey);
      if (attempts === 1) await redis.expire(rateLimitKey, 600); // 10 min window
      if (attempts > 5) {
        return res.status(429).json({ message: 'Too many OTP requests. Try after 10 minutes.' });
      }

      const otp = generateOTP();
      const otpKey = `otp:${phone}`;
      await redis.setex(otpKey, parseInt(process.env.OTP_EXPIRY) || 300, otp);

      await sendOTP(phone, otp);

      const existingUser = await User.findOne({ phone });
      res.json({
        message: 'OTP sent',
        isNewUser: !existingUser,
        requiresName: !existingUser,
        requiresRole: !existingUser,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Failed to send OTP' });
    }
  }
);

// POST /api/auth/verify-otp
router.post(
  '/verify-otp',
  [
    body('phone').matches(/^[6-9]\d{9}$/).withMessage('Invalid phone'),
    body('otp').isLength({ min: 6, max: 6 }).isNumeric().withMessage('OTP must be 6 digits'),
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('role').optional().isIn(['worker', 'employer']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { phone, otp, name, role } = req.body;
    try {
      const redis = getRedis();
      const stored = await redis.get(`otp:${phone}`);
      if (!stored || stored !== otp) {
        return res.status(400).json({ message: 'Invalid or expired OTP' });
      }
      await redis.del(`otp:${phone}`);
      await redis.del(`otp_rate:${phone}`);

      let user = await User.findOne({ phone });
      let isNew = false;

      if (!user) {
        if (!name || !role) {
          return res.status(400).json({ message: 'Name and role required for new users' });
        }
        user = await User.create({ phone, name, role, isVerified: true });
        isNew = true;

        if (role === 'worker') {
          // Create a placeholder profile; worker fills details later
          await WorkerProfile.create({
            user: user._id,
            skills: [],
            location: { type: 'Point', coordinates: [0, 0] },
          }).catch(() => {}); // ignore if already exists
        }
      } else {
        user.isVerified = true;
        user.lastSeen = new Date();
        await user.save();
      }

      const token = sign(user._id);
      res.json({ token, user, isNew });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Verification failed' });
    }
  }
);

// GET /api/auth/me
const { protect } = require('../middleware/auth');
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
