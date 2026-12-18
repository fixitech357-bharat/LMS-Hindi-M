import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { LessonProgress } from '../models/LessonProgress';

const router = Router();

// Get progress for all lessons in a course
router.get('/course/:courseId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const progress = await LessonProgress.find({ studentId, courseId: req.params.courseId });
    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Start a lesson (creates tracking block)
router.post('/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const { courseId, lessonId } = req.body;
    if (!courseId || !lessonId) {
      res.status(400).json({ message: 'courseId and lessonId are required' });
      return;
    }

    let progress = await LessonProgress.findOne({ studentId, courseId, lessonId });
    if (!progress) {
      progress = new LessonProgress({
        studentId,
        courseId,
        lessonId,
        startedAt: new Date(),
        lastViewed: new Date()
      });
      await progress.save();
    } else {
      progress.lastViewed = new Date();
      await progress.save();
    }

    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update progress stats (watch percentage, quiz, pdf)
router.post('/update', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const { courseId, lessonId, watchPercentage, pdfOpened, quizScore } = req.body;

    const progress = await LessonProgress.findOne({ studentId, courseId, lessonId });
    if (!progress) {
      res.status(404).json({ message: 'Lesson progress record not found. Please start the lesson first.' });
      return;
    }

    if (watchPercentage !== undefined) {
      progress.watchPercentage = Math.max(progress.watchPercentage, watchPercentage);
    }
    if (pdfOpened !== undefined) {
      progress.pdfOpened = pdfOpened;
    }
    if (quizScore !== undefined) {
      progress.quizScore = Math.max(progress.quizScore, quizScore);
    }
    progress.lastViewed = new Date();

    await progress.save();
    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Complete the lesson after validation
router.post('/complete', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const { courseId, lessonId } = req.body;

    const progress = await LessonProgress.findOne({ studentId, courseId, lessonId });
    if (!progress) {
      res.status(404).json({ message: 'Lesson progress record not found.' });
      return;
    }

    // Server-side validation logic
    if (progress.watchPercentage < 80) {
       res.status(400).json({ message: 'You must watch at least 80% of the lesson video to complete it.' });
       return;
    }
    if (!progress.pdfOpened) {
       res.status(400).json({ message: 'You must open or download the PDF study material to complete the lesson.' });
       return;
    }
    if (progress.quizScore < 1) { // Assuming at least 1 correct answer on quiz
       res.status(400).json({ message: 'You must pass the lesson quiz to complete the lesson.' });
       return;
    }

    progress.completed = true;
    progress.completionDate = new Date();
    progress.lastViewed = new Date();

    await progress.save();
    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Sync progress tracking (Real Learning Flow)
router.post('/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const { courseId, lessonId, lastWatchTime, duration, watchPercentage, completed, quizScore } = req.body;

    if (!courseId || !lessonId) {
      res.status(400).json({ message: 'courseId and lessonId are required' });
      return;
    }

    let progress = await LessonProgress.findOne({ studentId, courseId, lessonId });
    if (!progress) {
      progress = new LessonProgress({
        studentId,
        courseId,
        lessonId,
        startedAt: new Date(),
      });
    }

    if (lastWatchTime !== undefined) progress.lastWatchTime = lastWatchTime;
    if (duration !== undefined) progress.duration = duration;
    
    if (watchPercentage !== undefined) {
      progress.watchPercentage = Math.max(progress.watchPercentage, watchPercentage);
    }
    
    if (quizScore !== undefined) {
      progress.quizScore = Math.max(progress.quizScore, quizScore);
    }
    
    if (completed !== undefined) {
      progress.completed = completed;
      if (completed && !progress.completionDate) {
        progress.completionDate = new Date();
      }
    }

    // Auto-complete if watch percentage >= 90
    if (progress.watchPercentage >= 90 && !progress.completed) {
      progress.completed = true;
      progress.completionDate = new Date();
    }

    progress.lastViewed = new Date();
    await progress.save();

    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
