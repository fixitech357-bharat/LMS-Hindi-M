import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import { ContentLibrary } from '../models/ContentLibrary';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Get Content Library items
router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await ContentLibrary.find({ status: 'active' }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Create item (Admin/Tutor only)
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { title, description, youtubeUrl, instagramUrl, category, thumbnailUrl } = req.body;
    if (!title || !description || !category) {
       res.status(400).json({ message: 'Title, description, and category are required' });
       return;
    }

    const item = new ContentLibrary({
      title,
      description,
      youtubeUrl,
      instagramUrl,
      category,
      thumbnailUrl,
      status: 'active'
    });

    await item.save();
    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update item (Admin/Tutor only)
router.put('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { title, description, youtubeUrl, instagramUrl, category, thumbnailUrl, status } = req.body;
    const item = await ContentLibrary.findById(req.params.id);
    if (!item) {
       res.status(404).json({ message: 'Content not found' });
       return;
    }

    if (title) item.title = title;
    if (description) item.description = description;
    if (youtubeUrl !== undefined) item.youtubeUrl = youtubeUrl;
    if (instagramUrl !== undefined) item.instagramUrl = instagramUrl;
    if (category) item.category = category;
    if (thumbnailUrl) item.thumbnailUrl = thumbnailUrl;
    if (status) item.status = status;

    await item.save();
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete item (Admin/Tutor only)
router.delete('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const item = await ContentLibrary.findByIdAndDelete(req.params.id);
    if (!item) {
       res.status(404).json({ message: 'Content not found' });
       return;
    }
    res.json({ message: 'Content deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
