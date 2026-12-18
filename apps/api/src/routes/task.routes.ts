import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { Task } from '../models/Task';

const router = Router();

// Get Student Tasks
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const tasks = await Task.find({ studentId: req.user.id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Create Task
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const { title, date } = req.body;
    if (!title) {
       res.status(400).json({ message: 'Title is required' });
       return;
    }

    const task = new Task({
      title,
      completed: false,
      studentId: req.user.id,
      date: date || new Date().toISOString().split('T')[0]
    });

    await task.save();
    res.status(201).json(task);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update Task (Toggle Completion) - supports both PUT and PATCH
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { completed, title } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) { res.status(404).json({ message: 'Task not found' }); return; }
    if (completed !== undefined) task.completed = completed;
    if (title) task.title = title;
    await task.save();
    res.json(task);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const { completed, title } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) { res.status(404).json({ message: 'Task not found' }); return; }
    if (completed !== undefined) task.completed = completed;
    if (title) task.title = title;
    await task.save();
    res.json(task);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});


// Delete Task
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
       res.status(404).json({ message: 'Task not found' });
       return;
    }
    res.json({ message: 'Task deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
