import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { Certificate } from '../models/Certificate';
import { LessonProgress } from '../models/LessonProgress';
import { Lesson } from '../models/Lesson';
import { Course } from '../models/Course';
import { User } from '../models/User';

const router = Router();

// Generate certificate
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const studentId = req.user?.id;
    const { courseId } = req.body;

    if (!courseId) {
      res.status(400).json({ message: 'courseId is required' });
      return;
    }

    // Check if certificate already exists
    const existingCert = await Certificate.findOne({ studentId, courseId });
    if (existingCert) {
      res.status(400).json({ message: 'Certificate already generated for this course', certificate: existingCert });
      return;
    }

    // Verify course exists
    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: 'Course not found' });
      return;
    }

    // Get all lessons for course
    const lessons = await Lesson.find({ courseId });
    if (lessons.length === 0) {
      res.status(400).json({ message: 'Course has no lessons' });
      return;
    }

    // Get all progress for student in this course
    const progressRecords = await LessonProgress.find({ studentId, courseId });
    
    // Check if all lessons have progress
    if (progressRecords.length < lessons.length) {
      res.status(400).json({ message: 'You have not started all lessons in this course' });
      return;
    }

    // Check completion and calculate score
    let totalScore = 0;
    let completedCount = 0;

    for (const record of progressRecords) {
      if (record.completed) {
        completedCount++;
      }
      totalScore += (record.quizScore || 0);
    }

    if (completedCount < lessons.length) {
      res.status(400).json({ message: 'You must complete all lessons to generate a certificate' });
      return;
    }

    const avgScore = totalScore / lessons.length;
    
    // Assuming passing score is > 0 or whatever logic is required. 
    // We'll set a baseline of 50 for a "passing quiz score" check if needed, 
    // or just let it pass since they completed the lessons.
    if (avgScore < 50) {
      res.status(400).json({ message: `Your average score (${avgScore}) is below passing criteria.` });
      return;
    }

    // Calculate rank based on existing certificates
    const rank = await Certificate.countDocuments({ courseId }) + 1;
    
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
    const certificateId = `QHL-CERT-${randomPart}`;

    const newCert = new Certificate({
      certificateId,
      studentId,
      courseId,
      score: avgScore,
      rank,
      status: 'active'
    });

    await newCert.save();
    res.status(201).json(newCert);

  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Verify certificate (Public)
router.get('/verify/:certificateId', async (req, res) => {
  try {
    const { certificateId } = req.params;

    const certificate = await Certificate.findOne({ certificateId })
      .populate('studentId', 'name memberId email avatar')
      .populate('courseId', 'title description difficulty');

    if (!certificate) {
      res.status(404).json({ message: 'Certificate not found or invalid' });
      return;
    }

    res.json(certificate);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
