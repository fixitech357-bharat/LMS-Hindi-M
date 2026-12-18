import { Router } from 'express';
import { Role } from '@xtutiraiseup/shared';
import { User } from '../models/User';
import { Course } from '../models/Course';
import { requireAuth, requireRole } from '../middlewares/auth';
import { getMe, getAllUsers, updateUserRole, updateUserStatus, updateUser, deleteUser } from '../controllers/user.controller';

const router = Router();

router.get('/stats', async (req, res) => {
  try {
    const studentCount = await User.countDocuments({ role: Role.STUDENT });
    const tutorCount = await User.countDocuments({ role: Role.TUTOR });
    const courseCount = await Course.countDocuments();
    const totalUsers = await User.countDocuments();

    res.json({
      students: studentCount,
      tutors: tutorCount,
      courses: courseCount,
      totalUsers: totalUsers
    });
  } catch (err: any) {
    res.status(500).json({ message: 'Error retrieving stats' });
  }
});

router.get('/member/:memberId', async (req, res) => {
  try {
    const { memberId } = req.params;
    const user = await User.findOne({ memberId }).select('name memberId subscription status memberSince avatar role');
    
    if (!user) {
      res.status(404).json({ message: 'Member not found' });
      return;
    }
    
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ message: 'Error verifying member' });
  }
});

// Keep old route for backward compatibility
router.get('/verify/:memberId', async (req, res) => {
  try {
    const { memberId } = req.params;
    const user = await User.findOne({ memberId }).select('name memberId subscription status memberSince avatar role');
    if (!user) { res.status(404).json({ message: 'Member not found' }); return; }
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ message: 'Error verifying member' });
  }
});

router.get('/me', requireAuth, getMe);
router.get('/', requireAuth, requireRole([Role.ADMIN, Role.SUPERADMIN]), getAllUsers);
router.put('/role', requireAuth, requireRole([Role.SUPERADMIN]), updateUserRole);
router.put('/status', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN]), updateUserStatus);
router.put('/:id', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN]), updateUser);
router.delete('/:id', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN]), deleteUser);

export default router;
