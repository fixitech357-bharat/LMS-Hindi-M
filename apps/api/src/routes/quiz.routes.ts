import { Router } from 'express';
import { getQuizzes, submitQuizAttempt } from '../controllers/quiz.controller';
import { requireAuth } from '../middlewares/auth';

const router = Router();

router.get('/', requireAuth, getQuizzes);
router.get('/:courseId', requireAuth, getQuizzes);
router.post('/submit', requireAuth, submitQuizAttempt);

export default router;
