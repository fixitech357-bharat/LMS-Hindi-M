import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import { Lesson } from '../models/Lesson';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Get Lessons for Course
router.get('/course/:courseId', requireAuth, async (req, res) => {
  try {
    const lessons = await Lesson.find({ courseId: req.params.courseId }).sort({ order: 1 });
    res.json(lessons);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Get Single Lesson by ID
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) { res.status(404).json({ message: 'Lesson not found' }); return; }
    res.json(lesson);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});


// Create Lesson (Admin/Tutor only)
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { courseId, title, description, youtubeUrl, instagramUrl, thumbnailUrl, isPremium, order } = req.body;
    if (!courseId || !title || !description || !youtubeUrl) {
       res.status(400).json({ message: 'courseId, title, description, and youtubeUrl are required' });
       return;
    }

    const lesson = new Lesson({
      courseId,
      title,
      description,
      youtubeUrl,
      instagramUrl,
      thumbnailUrl,
      isPremium: isPremium !== undefined ? isPremium : false,
      order: order !== undefined ? order : 1
    });

    await lesson.save();
    res.status(201).json(lesson);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update Lesson (Admin/Tutor only)
router.put('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { title, description, youtubeUrl, instagramUrl, thumbnailUrl, isPremium, order } = req.body;
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
       res.status(404).json({ message: 'Lesson not found' });
       return;
    }

    if (title) lesson.title = title;
    if (description) lesson.description = description;
    if (youtubeUrl) lesson.youtubeUrl = youtubeUrl;
    if (instagramUrl !== undefined) lesson.instagramUrl = instagramUrl;
    if (thumbnailUrl !== undefined) lesson.thumbnailUrl = thumbnailUrl;
    if (isPremium !== undefined) lesson.isPremium = isPremium;
    if (order !== undefined) lesson.order = order;

    await lesson.save();
    res.json(lesson);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete Lesson (Admin/Tutor only)
router.delete('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const lesson = await Lesson.findByIdAndDelete(req.params.id);
    if (!lesson) {
       res.status(404).json({ message: 'Lesson not found' });
       return;
    }
    res.json({ message: 'Lesson deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
