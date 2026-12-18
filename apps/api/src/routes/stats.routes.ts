import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { User } from '../models/User';
import { Course } from '../models/Course';
import { Lesson } from '../models/Lesson';
import { Note } from '../models/Note';
import { Payment } from '../models/Payment';
import { LiveSession } from '../models/LiveSession';
import { ContentVideo } from '../models/ContentVideo';
import { Attendance } from '../models/Attendance';
import { Role, PAID_PLAN_NAMES } from '@xtutiraiseup/shared';

const router = Router();

router.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const role = req.user?.role;
    
    if (role === Role.SUPERADMIN || role === Role.ADMIN) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [
        totalStudents,
        totalTutors,
        totalAdmins,
        totalCourses,
        totalLessons,
        totalNotes,
        activePremiumUsers,
        todayActiveUsers,
        totalPayments,
        totalLiveClasses,
        totalVideos
      ] = await Promise.all([
        User.countDocuments({ role: Role.STUDENT }),
        User.countDocuments({ role: Role.TUTOR }),
        User.countDocuments({ role: Role.ADMIN }),
        Course.countDocuments(),
        Lesson.countDocuments(),
        Note.countDocuments(),
        User.countDocuments({ subscription: { $in: [...PAID_PLAN_NAMES, 'Basic', 'Premium', 'Enterprise'] } }),
        Attendance.distinct('userId', { date: { $gte: todayStart } }).then(ids => ids.length),
        Payment.countDocuments({ status: 'paid' }),
        LiveSession.countDocuments(),
        ContentVideo.countDocuments()
      ]);

      res.json({
        totalStudents,
        totalTutors,
        totalAdmins,
        totalUsers: totalStudents + totalTutors + totalAdmins,
        totalCourses,
        totalLessons,
        totalNotes,
        activePremiumUsers,
        todayActiveUsers,
        totalPayments,
        totalLiveClasses,
        totalCertificates: 0, // Mock for now
        totalVideos
      });
    } else if (role === Role.TUTOR) {
      // Mock stats for Tutor for now
      res.json({
        myStudents: 15,
        mySessions: 4,
        myNotes: 12
      });
    } else {
      // Student
      const user = await User.findById(req.user?.id);
      res.json({
        lessonsCompleted: user?.totalCompletedLessons || 0,
        currentStreak: user?.learningStreak || 0,
        attendancePercentage: user?.attendancePercentage || 0,
        quizScoresAverage: 85, // mock
        videosWatched: 12 // mock
      });
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
