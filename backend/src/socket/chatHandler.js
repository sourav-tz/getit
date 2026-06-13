const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Message = require('../models/Message');

const authenticateSocket = async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Not authenticated'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id name avatar role');
    if (!user) return next(new Error('User not found'));
    socket.user = user;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
};

const registerChatHandlers = (io) => {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();

    // Join personal room for direct notifications
    socket.join(`user:${userId}`);
    User.findByIdAndUpdate(userId, { lastSeen: new Date() }).exec();

    // Join a chat room
    socket.on('join_chat', async ({ chatId }) => {
      try {
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.participants.map(String).includes(userId)) return;
        socket.join(`chat:${chatId}`);

        // Mark messages as read
        await Message.updateMany(
          { chat: chatId, readBy: { $ne: socket.user._id }, sender: { $ne: socket.user._id } },
          { $addToSet: { readBy: socket.user._id } }
        );
        chat.unreadCount.set(userId, 0);
        await chat.save();

        socket.to(`chat:${chatId}`).emit('user_joined', { userId, chatId });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('leave_chat', ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
    });

    // Send a text message
    socket.on('send_message', async ({ chatId, text }) => {
      if (!text?.trim()) return;
      try {
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.participants.map(String).includes(userId)) return;

        const message = await Message.create({
          chat: chatId,
          sender: socket.user._id,
          type: 'text',
          text: text.trim().slice(0, 2000),
          readBy: [socket.user._id],
        });

        chat.lastMessage = { text: text.trim().slice(0, 80), sender: socket.user._id, at: new Date() };
        chat.participants.forEach((pid) => {
          const key = pid.toString();
          if (key !== userId) {
            chat.unreadCount.set(key, (chat.unreadCount.get(key) || 0) + 1);
          }
        });
        await chat.save();

        await message.populate('sender', 'name avatar');
        io.to(`chat:${chatId}`).emit('new_message', message);

        // Notify offline participant
        chat.participants.forEach((pid) => {
          const key = pid.toString();
          if (key !== userId) {
            io.to(`user:${key}`).emit('chat_notification', {
              chatId,
              message: { _id: message._id, text: text.trim().slice(0, 80), sender: socket.user },
            });
          }
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Typing indicators
    socket.on('typing_start', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing', { userId, chatId, isTyping: true });
    });
    socket.on('typing_stop', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing', { userId, chatId, isTyping: false });
    });

    // Job status notifications (emitted from REST routes via io)
    socket.on('disconnect', () => {
      User.findByIdAndUpdate(userId, { lastSeen: new Date() }).exec();
    });
  });
};

module.exports = registerChatHandlers;
