import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middlewares/auth';
import { AiKnowledge } from '../models/AiKnowledge';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Get AI Knowledge items
router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await AiKnowledge.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Create item (Admin/Tutor/SuperAdmin only)
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req: AuthRequest, res) => {
  try {
    const { title, hindiText, tamilMeaning, englishMeaning, pronunciationTamil, category, explanation, examples, tags, status } = req.body;
    if (!title || !hindiText || !tamilMeaning || !englishMeaning || !pronunciationTamil || !category || !explanation) {
       res.status(400).json({ message: 'Missing required AI training content parameters' });
       return;
    }

    const item = new AiKnowledge({
      title,
      hindiText,
      tamilMeaning,
      englishMeaning,
      pronunciationTamil,
      category,
      explanation,
      examples: examples || [],
      tags: tags || [],
      status: status || 'active',
      createdBy: req.user?.email || 'Admin'
    });

    await item.save();
    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update item (Admin/Tutor/SuperAdmin only)
router.put('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { title, hindiText, tamilMeaning, englishMeaning, pronunciationTamil, category, explanation, examples, tags, status } = req.body;
    const item = await AiKnowledge.findById(req.params.id);
    if (!item) {
       res.status(404).json({ message: 'Content not found' });
       return;
    }

    if (title) item.title = title;
    if (hindiText) item.hindiText = hindiText;
    if (tamilMeaning) item.tamilMeaning = tamilMeaning;
    if (englishMeaning) item.englishMeaning = englishMeaning;
    if (pronunciationTamil) item.pronunciationTamil = pronunciationTamil;
    if (category) item.category = category;
    if (explanation) item.explanation = explanation;
    if (examples) item.examples = examples;
    if (tags) item.tags = tags;
    if (status) item.status = status;

    await item.save();
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete item (Admin/Tutor/SuperAdmin only)
router.delete('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const item = await AiKnowledge.findByIdAndDelete(req.params.id);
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
