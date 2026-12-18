import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { ChatMessage } from '../models/ChatMessage';

const router = Router();

// Get Room Messages
router.get('/:roomId', requireAuth, async (req, res) => {
  try {
    const messages = await ChatMessage.find({ roomId: req.params.roomId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Post Room Message
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const { senderName, message, roomId } = req.body;
    if (!message || !roomId) {
       res.status(400).json({ message: 'Message and roomId are required' });
       return;
    }

    const chatMsg = new ChatMessage({
      senderName: senderName || req.user.email.split('@')[0],
      message,
      roomId
    });

    await chatMsg.save();

    // Emitting real-time updates if socket server is attached
    const io = req.app.get('io');
    if (io) {
      io.to(roomId).emit('message', chatMsg);
    }

    res.status(201).json(chatMsg);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
