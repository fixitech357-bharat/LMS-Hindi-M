import { Router } from 'express';
import { getSessions, createSession } from '../controllers/liveSession.controller';
import { requireAuth, requireRole } from '../middlewares/auth';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

router.get('/', requireAuth, getSessions);
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), createSession);

export default router;
