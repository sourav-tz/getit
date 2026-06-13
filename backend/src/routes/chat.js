const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { uploadImage, uploadVoice } = require('../config/cloudinary');
const Chat = require('../models/Chat');
const Message = require('../models/Message');

// GET /api/chats  — all chats for current user
router.get('/', protect, async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
      .sort({ 'lastMessage.at': -1 })
      .populate('participants', 'name avatar role')
      .populate('job', 'title skill status');
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/chats/:id  — single chat metadata
router.get('/:id', protect, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate('participants', 'name avatar role phone')
      .populate('job', 'title skill status worker employer');
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    if (!chat.participants.some((p) => p._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Access denied' });
    }
    // Reset unread count
    chat.unreadCount.set(req.user._id.toString(), 0);
    await chat.save();
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/chats/:id/messages
router.get('/:id/messages', protect, async (req, res) => {
  const { before, limit = 30 } = req.query;
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat || !chat.participants.map(String).includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const filter = { chat: req.params.id, deletedAt: null };
    if (before) filter.createdAt = { $lt: new Date(before) };

    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('sender', 'name avatar');

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/chats/:id/messages/image
router.post(
  '/:id/messages/image',
  protect,
  uploadImage.single('image'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image' });
    try {
      const chat = await Chat.findById(req.params.id);
      if (!chat || !chat.participants.map(String).includes(req.user._id.toString())) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const message = await Message.create({
        chat: req.params.id,
        sender: req.user._id,
        type: 'image',
        mediaUrl: req.file.path,
        mediaPublicId: req.file.filename,
      });

      chat.lastMessage = { text: '📷 Photo', sender: req.user._id, at: new Date() };
      chat.participants.forEach((pid) => {
        const key = pid.toString();
        if (key !== req.user._id.toString()) {
          chat.unreadCount.set(key, (chat.unreadCount.get(key) || 0) + 1);
        }
      });
      await chat.save();

      await message.populate('sender', 'name avatar');
      res.status(201).json(message);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// POST /api/chats/:id/messages/voice
router.post(
  '/:id/messages/voice',
  protect,
  uploadVoice.single('voice'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No audio' });
    try {
      const chat = await Chat.findById(req.params.id);
      if (!chat || !chat.participants.map(String).includes(req.user._id.toString())) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const message = await Message.create({
        chat: req.params.id,
        sender: req.user._id,
        type: 'voice',
        mediaUrl: req.file.path,
        mediaPublicId: req.file.filename,
        duration: req.body.duration ? parseFloat(req.body.duration) : undefined,
      });

      chat.lastMessage = { text: '🎤 Voice note', sender: req.user._id, at: new Date() };
      chat.participants.forEach((pid) => {
        const key = pid.toString();
        if (key !== req.user._id.toString()) {
          chat.unreadCount.set(key, (chat.unreadCount.get(key) || 0) + 1);
        }
      });
      await chat.save();

      await message.populate('sender', 'name avatar');
      res.status(201).json(message);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;
