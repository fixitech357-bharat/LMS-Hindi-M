import { Router } from 'express';
import userRoutes from './user.routes';
import courseRoutes from './course.routes';
import liveSessionRoutes from './liveSession.routes';
import quizRoutes from './quiz.routes';
import aiRoutes from './ai.routes';
import authRoutes from './auth.routes';
import paymentRoutes from './payment.routes';
import mediaRoutes from './media.routes';
import noteRoutes from './note.routes';
import taskRoutes from './task.routes';
import notificationRoutes from './notification.routes';
import chatRoutes from './chat.routes';
import contentLibraryRoutes from './contentLibrary.routes';
import contentVideoRoutes from './contentVideo.routes';
import lessonRoutes from './lesson.routes';
import aiKnowledgeRoutes from './aiKnowledge.routes';
import lessonProgressRoutes from './lessonProgress.routes';
import attendanceRoutes from './attendance.routes';
import gameRoutes from './game.routes';
import statsRoutes from './stats.routes';
import certificateRoutes from './certificate.routes';

const router = Router();

// In-memory API Rate Limiter
const rateLimitWindowMs = 60 * 1000; // 1 minute
const maxRequestsPerWindow = 100;
const requestTracker = new Map<string, { count: number; windowStart: number }>();

const rateLimiter = (req: any, res: any, next: any) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = requestTracker.get(ip);
  
  if (!record) {
    requestTracker.set(ip, { count: 1, windowStart: now });
    next();
    return;
  }

  if (now - record.windowStart > rateLimitWindowMs) {
    record.count = 1;
    record.windowStart = now;
    next();
    return;
  }

  record.count++;
  if (record.count > maxRequestsPerWindow) {
     res.status(429).json({ message: 'Too many requests. Please try again in a minute.' });
     return;
  }
  next();
};

// Apply Rate Limiting globally to all API routes
router.use(rateLimiter);

// Register routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/courses', courseRoutes);
router.use('/live-sessions', liveSessionRoutes);
router.use('/quizzes', quizRoutes);
router.use('/ai', aiRoutes);
router.use('/payments', paymentRoutes);
router.use('/media', mediaRoutes);
router.use('/notes', noteRoutes);
router.use('/tasks', taskRoutes);
router.use('/notifications', notificationRoutes);
router.use('/chats', chatRoutes);
router.use('/content-library', contentLibraryRoutes);
router.use('/content-videos', contentVideoRoutes);
router.use('/lessons', lessonRoutes);
router.use('/ai-knowledge', aiKnowledgeRoutes);
router.use('/lesson-progress', lessonProgressRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/games', gameRoutes);
router.use('/stats', statsRoutes);
router.use('/certificates', certificateRoutes);

export default router;
