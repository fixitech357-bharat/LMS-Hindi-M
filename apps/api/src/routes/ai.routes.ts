import { Router } from 'express';
import { askAi, generateQuizAI } from '../controllers/ai.controller';
import { requireAuth, requireRole } from '../middlewares/auth';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

router.post('/ask', requireAuth, askAi);
router.post('/generate-quiz', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), generateQuizAI);

export default router;
