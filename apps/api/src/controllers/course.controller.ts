import { Request, Response } from 'express';
import { Course } from '../models/Course';

export const getCourses = async (req: Request, res: Response) => {
  try {
    let courses = await Course.find({}).sort({ createdAt: -1 });
    if (courses.length === 0) {
        courses = [
            {
                _id: 'default_course',
                title: 'Hindi for Beginners',
                description: 'Start learning Hindi from scratch.',
                price: 0,
                difficulty: 'Beginner'
            } as any
        ];
    }
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching courses' });
  }
};

export const getCourseById = async (req: Request, res: Response) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) { res.status(404).json({ message: 'Course not found' }); return; }
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching course' });
  }
};
