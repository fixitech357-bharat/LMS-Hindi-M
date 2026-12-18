import { Router } from 'express';
import { getCourses } from '../controllers/course.controller';
import { requireAuth } from '../middlewares/auth';

const router = Router();

router.get('/', requireAuth, getCourses);

export default router;
