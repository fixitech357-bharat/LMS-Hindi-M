import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middlewares/auth';
import { GameQuestion } from '../models/GameQuestion';
import { GameProgress } from '../models/GameProgress';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Get active questions for level
router.get('/questions/:level', requireAuth, async (req, res) => {
  try {
    const level = parseInt(req.params.level);
    if (isNaN(level)) {
       res.status(400).json({ message: 'Invalid level' });
       return;
    }
    const questions = await GameQuestion.aggregate([
      { $match: { level, isActive: true } },
      { $sample: { size: 20 } } // return max 20 random questions per play
    ]);
    res.json(questions);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Admin list all questions
router.get('/questions', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN, Role.TUTOR]), async (req, res) => {
  try {
    const { level } = req.query;
    let query: any = {};
    if (level) query.level = Number(level);
    const questions = await GameQuestion.find(query).sort({ level: 1, order: 1 });
    res.json(questions);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Admin add question
router.post('/questions', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN, Role.TUTOR]), async (req, res) => {
  try {
    const question = new GameQuestion(req.body);
    await question.save();
    res.status(201).json(question);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Admin update question
router.put('/questions/:id', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN, Role.TUTOR]), async (req, res) => {
  try {
    const question = await GameQuestion.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!question) {
       res.status(404).json({ message: 'Question not found' });
       return;
    }
    res.json(question);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Admin delete question
router.delete('/questions/:id', requireAuth, requireRole([Role.SUPERADMIN, Role.ADMIN, Role.TUTOR]), async (req, res) => {
  try {
    const question = await GameQuestion.findByIdAndDelete(req.params.id);
    if (!question) {
       res.status(404).json({ message: 'Question not found' });
       return;
    }
    res.json({ message: 'Question deleted' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Get student progress
router.get('/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const progress = await GameProgress.find({ userId: req.user?.id }).sort({ level: 1 });
    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Get student progress for specific level
router.get('/progress/:level', requireAuth, async (req: AuthRequest, res) => {
  try {
    const level = parseInt(req.params.level);
    const progress = await GameProgress.findOne({ userId: req.user?.id, level });
    res.json(progress || { level, score: 0, maxScore: 0, completed: false });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update progress
router.post('/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { level, score, completed, lessonId, courseId } = req.body;
    let progress = await GameProgress.findOne({ userId: req.user?.id, level, lessonId });
    
    if (progress) {
      if (score > progress.maxScore) {
        progress.maxScore = score;
      }
      progress.score = score;
      if (completed) progress.completed = true;
      progress.attempts += 1;
      progress.lastPlayedAt = new Date();
      await progress.save();
    } else {
      progress = new GameProgress({
        userId: req.user?.id,
        courseId,
        lessonId,
        level,
        score,
        maxScore: score,
        completed: completed || false,
        attempts: 1,
        lastPlayedAt: new Date()
      });
      await progress.save();
    }
    res.json(progress);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
