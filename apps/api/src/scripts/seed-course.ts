import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const courseSchema = new mongoose.Schema({
  title: String,
  description: String,
  thumbnail: String,
  instructor: mongoose.Schema.Types.ObjectId,
  price: Number,
  level: String,
  status: String,
  curriculum: [mongoose.Schema.Types.Mixed]
});

const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);

async function checkAndSeed() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI as string);
    const count = await Course.countDocuments();
    if (count === 0) {
      console.log('No courses found, creating a default one...');
      const defaultCourse = new Course({
        title: 'Complete Hindi Masterclass',
        description: 'Learn Hindi from scratch to conversational fluency.',
        thumbnail: 'https://via.placeholder.com/300',
        price: 0,
        level: 'beginner',
        status: 'published',
        curriculum: [
          { title: 'Module 1', lessons: [] }
        ]
      });
      await defaultCourse.save();
      console.log('Default course created successfully:', defaultCourse._id);
    } else {
      console.log(`Found ${count} courses in the database.`);
      const courses = await Course.find();
      courses.forEach(c => console.log(c._id, c.title));
    }
  } catch (err: any) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkAndSeed();
