import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { Notification } from '../models/Notification';

const router = Router();

// Get Notifications
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Mark Notification as Read
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
       res.status(404).json({ message: 'Notification not found' });
       return;
    }

    notification.read = true;
    await notification.save();
    res.json(notification);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
