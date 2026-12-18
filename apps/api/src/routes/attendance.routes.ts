import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middlewares/auth';
import { Attendance } from '../models/Attendance';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Student's own attendance
router.get('/my', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    // Get last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const records = await Attendance.find({ 
      userId: studentId,
      date: { $gte: thirtyDaysAgo }
    }).sort({ date: -1 });
    
    res.json(records);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Mark attendance
router.post('/mark', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const { type = 'manual', lessonId, courseId, status = 'present', durationMinutes, note } = req.body;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Upsert logic for same day and same type
    let attendance = await Attendance.findOne({
      userId,
      type,
      date: { $gte: todayStart, $lte: todayEnd }
    });

    if (attendance) {
      if (lessonId) attendance.lessonId = lessonId;
      if (courseId) attendance.courseId = courseId;
      if (status) attendance.status = status;
      if (durationMinutes) attendance.durationMinutes = (attendance.durationMinutes || 0) + durationMinutes;
      await attendance.save();
    } else {
      attendance = new Attendance({
        userId,
        type,
        lessonId,
        courseId,
        status: status || 'present',
        durationMinutes: durationMinutes || 0,
        date: new Date()
      });
      await attendance.save();
    }

    res.json(attendance);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Mark daily login (idempotent)
router.post('/mark-login', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const type = 'login';
    
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    let attendance = await Attendance.findOne({
      userId,
      type,
      date: { $gte: todayStart, $lte: todayEnd }
    });

    if (!attendance) {
      attendance = new Attendance({
        userId,
        type,
        status: 'present',
        date: new Date()
      });
      await attendance.save();
    }
    
    res.json({ message: 'Login attendance marked' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Admin/Tutor view
router.get('/admin', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN, Role.TUTOR]), async (req, res) => {
  try {
    const { userId, courseId, startDate, endDate } = req.query;
    let query: any = {};
    
    if (userId) query.userId = userId;
    if (courseId) query.courseId = courseId;
    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate as string), $lte: new Date(endDate as string) };
    }

    const records = await Attendance.find(query).populate('userId', 'name email').sort({ date: -1 });
    res.json(records);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
