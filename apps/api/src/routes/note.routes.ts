import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middlewares/auth';
import { Note } from '../models/Note';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

// Get Visible Notes
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }

    let notes;
    if (req.user.role === Role.STUDENT) {
      notes = await Note.find({
        $or: [
          { visibleToAll: true },
          { visibleToStudents: req.user.id }
        ]
      }).sort({ createdAt: -1 });
    } else {
      notes = await Note.find().sort({ createdAt: -1 });
    }

    res.json(notes);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Create Note (Admin/Tutor only)
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req: AuthRequest, res) => {
  try {
    const { 
      title, description, imageUrl, category, difficulty, visibleToAll, visibleToStudents,
      hindiText, tamilMeaning, englishMeaning, pronunciationTamil, explanation, exampleSentence,
      practiceQuestion, quizQuestion, quizOptions, quizAnswer
    } = req.body;

    if (!title || !description || !category || !difficulty) {
       res.status(400).json({ message: 'Missing required note parameters' });
       return;
    }

    const note = new Note({
      title,
      description,
      imageUrl,
      category,
      difficulty,
      createdBy: req.user?.id || 'System',
      visibleToAll: visibleToAll !== undefined ? visibleToAll : true,
      visibleToStudents: visibleToStudents || [],
      hindiText,
      tamilMeaning,
      englishMeaning,
      pronunciationTamil,
      explanation,
      exampleSentence,
      practiceQuestion,
      quizQuestion,
      quizOptions,
      quizAnswer
    });

    await note.save();
    res.status(201).json(note);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update Note (Admin/Tutor only)
router.put('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { 
      title, description, imageUrl, category, difficulty, visibleToAll, visibleToStudents,
      hindiText, tamilMeaning, englishMeaning, pronunciationTamil, explanation, exampleSentence,
      practiceQuestion, quizQuestion, quizOptions, quizAnswer
    } = req.body;

    const note = await Note.findById(req.params.id);
    if (!note) {
       res.status(404).json({ message: 'Note not found' });
       return;
    }

    if (title) note.title = title;
    if (description) note.description = description;
    if (imageUrl !== undefined) note.imageUrl = imageUrl;
    if (category) note.category = category;
    if (difficulty) note.difficulty = difficulty;
    if (visibleToAll !== undefined) note.visibleToAll = visibleToAll;
    if (visibleToStudents) note.visibleToStudents = visibleToStudents;
    
    if (hindiText) note.hindiText = hindiText;
    if (tamilMeaning) note.tamilMeaning = tamilMeaning;
    if (englishMeaning) note.englishMeaning = englishMeaning;
    if (pronunciationTamil) note.pronunciationTamil = pronunciationTamil;
    if (explanation) note.explanation = explanation;
    if (exampleSentence) note.exampleSentence = exampleSentence;
    if (practiceQuestion) note.practiceQuestion = practiceQuestion;
    if (quizQuestion) note.quizQuestion = quizQuestion;
    if (quizOptions) note.quizOptions = quizOptions;
    if (quizAnswer) note.quizAnswer = quizAnswer;

    await note.save();
    res.json(note);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Like a note
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      res.status(404).json({ message: 'Note not found' });
      return;
    }
    note.likesCount = (note.likesCount || 0) + 1;
    await note.save();
    res.json(note);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Bookmark a note
router.post('/:id/bookmark', requireAuth, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      res.status(404).json({ message: 'Note not found' });
      return;
    }
    note.bookmarksCount = (note.bookmarksCount || 0) + 1;
    await note.save();
    res.json(note);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete Note (Admin/Tutor only)
router.delete('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) {
       res.status(404).json({ message: 'Note not found' });
       return;
    }
    res.json({ message: 'Note deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
