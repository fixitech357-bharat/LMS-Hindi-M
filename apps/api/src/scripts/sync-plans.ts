import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { PLANS } from '@xtutiraiseup/shared';
import { Course } from '../models/Course';
import { Lesson } from '../models/Lesson';
import { User } from '../models/User';
import { Payment } from '../models/Payment';
import { Subscription } from '../models/Subscription';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://212cs032_db_user:Veera%4070100@cluster0.jc32yxf.mongodb.net/quick-hindi-lms?retryWrites=true&w=majority';

// Old paid tier names map to the closest new plan.
const LEGACY_PLAN_MAP: Record<string, string> = {
  Basic: 'Quick Start',
  Silver: 'Quick Start',
  Premium: 'Speak & Practice',
  Gold: 'Speak & Practice',
  Enterprise: 'Personal Guidance',
  Platinum: 'Personal Guidance',
};

const PLAN_COURSES: Record<string, {
  title: string; description: string; thumbnail: string; duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  lessons: Array<{ title: string; description: string; youtubeUrl: string }>;
}> = {
  'Quick Start': {
    title: 'Quick Start: Hindi Basics for Beginners',
    description: 'Start from zero. Learn Devanagari letters, everyday words, polite phrases and your first Hindi sentences with short video lessons and quick tests.',
    thumbnail: '/courses/quick-start.jpg',
    duration: '4 Weeks',
    difficulty: 'Beginner',
    lessons: [
      { title: 'Hindi Alphabet: Vowels and Consonants', description: 'Learn स्वर (vowels) and व्यंजन (consonants) with clear sounds and examples.', youtubeUrl: 'https://www.youtube.com/watch?v=Zv55AD9yZKc' },
      { title: 'Family Words in Hindi', description: 'Name family members in Hindi and use them in simple sentences.', youtubeUrl: 'https://www.youtube.com/watch?v=8qSCse2HBRs' },
      { title: 'Polite Words: Please and Thank You', description: 'Use कृपया and धन्यवाद to speak politely every day.', youtubeUrl: 'https://www.youtube.com/watch?v=2dppgrUYOVk' },
      { title: 'Greetings: How Are You?', description: 'Ask and answer आप कैसे हैं? in a natural conversation.', youtubeUrl: 'https://www.youtube.com/watch?v=CYNSBSSnQo8' },
    ],
  },
  'Kids Hindi': {
    title: 'Kids Hindi: Fun Hindi for Children',
    description: 'A playful Hindi course for children. Sing the alphabet, learn colours and animals, and repeat simple words with fun pictures.',
    thumbnail: '/courses/kids-hindi.jpg',
    duration: '4 Weeks',
    difficulty: 'Beginner',
    lessons: [
      { title: 'Hindi Alphabet Song', description: 'Sing अ से अनार and learn the Hindi letters with music.', youtubeUrl: 'https://www.youtube.com/watch?v=4nHsq4NnRaY' },
      { title: 'Varnamala with Pictures', description: 'Learn each Hindi letter with a colourful picture word.', youtubeUrl: 'https://www.youtube.com/watch?v=oXTxKM6ZkDY' },
      { title: 'Colours in Hindi', description: 'Learn रंगों के नाम (colour names) with bright examples.', youtubeUrl: 'https://www.youtube.com/watch?v=G0-cNXBjyK8' },
      { title: 'Animals in Hindi', description: 'Learn जानवरों के नाम (animal names) with pictures and sounds.', youtubeUrl: 'https://www.youtube.com/watch?v=s0U5kcttA4M' },
    ],
  },
  'Speak & Practice': {
    title: 'Speak & Practice: Guided Speaking Practice',
    description: 'Speak Hindi with confidence. Practice live conversations, introductions, phone Hindi and daily dialogues step by step.',
    thumbnail: '/courses/speak-practice.jpg',
    duration: '6 Weeks',
    difficulty: 'Intermediate',
    lessons: [
      { title: 'Introduce Yourself in Hindi', description: 'Say your name, where you live and what you do with confidence.', youtubeUrl: 'https://www.youtube.com/watch?v=WkgdcOSsbCc' },
      { title: 'Hindi Manners and Polite Phrases', description: 'Use polite words that native speakers use every day.', youtubeUrl: 'https://www.youtube.com/watch?v=5cBchfv42Z0' },
      { title: 'Phone Hindi: Make a Call', description: 'Make and answer phone calls in simple, clear Hindi.', youtubeUrl: 'https://www.youtube.com/watch?v=6cYga3WImTU' },
      { title: '20 Minutes of Conversation Practice', description: 'Listen and repeat real Hindi conversations on daily topics.', youtubeUrl: 'https://www.youtube.com/watch?v=lsOUAfUHgMA' },
    ],
  },
  'Personal Guidance': {
    title: 'Personal Guidance: One-to-One Coaching',
    description: 'Get one-to-one guidance for your goals. Personal speaking correction, custom tasks and a learning plan made for you.',
    thumbnail: '/courses/personal-guidance.jpg',
    duration: '8 Weeks',
    difficulty: 'Advanced',
    lessons: [
      { title: 'Learn Hindi Through English: Lesson 1', description: 'Introduce yourself and describe your mood and work in Hindi.', youtubeUrl: 'https://www.youtube.com/watch?v=AHFBK0YDk3s' },
      { title: '49 Basic Hindi Phrases for Every Situation', description: 'Useful phrases for travel, work and daily life.', youtubeUrl: 'https://www.youtube.com/watch?v=1DHoLOKDouI' },
      { title: 'Greetings and Social Hindi', description: 'Greet people correctly in formal and informal situations.', youtubeUrl: 'https://www.youtube.com/watch?v=zQlQWjr8VxA' },
      { title: 'Speak Hindi Fluently: Guided Practice', description: 'Practice longer answers and build speaking fluency with feedback.', youtubeUrl: 'https://www.youtube.com/watch?v=RtBp9zdvYbE' },
    ],
  },
};

const youtubeId = (url: string) => (url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1] || 'dQw4w9WgXcQ';

async function syncPlans() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.');

    // 1. Update the four cheapest courses to the four plan-based courses.
    const courses = await Course.find({}).sort({ price: 1 });
    if (courses.length < PLANS.length) {
      throw new Error(`Need at least ${PLANS.length} courses; found ${courses.length}. Run seed first.`);
    }

    for (let i = 0; i < PLANS.length; i++) {
      const plan = PLANS[i];
      const info = PLAN_COURSES[plan.name];
      const course = courses[i];
      await Course.updateOne(
        { _id: course._id },
        {
          $set: {
            title: info.title,
            description: info.description,
            thumbnail: info.thumbnail,
            price: plan.price,
            difficulty: info.difficulty,
            duration: info.duration,
            plan: plan.name,
          },
        }
      );

      // Upsert lessons in order so existing lesson IDs (and progress) stay valid.
      const existing = await Lesson.find({ courseId: course._id }).sort({ order: 1 });
      for (let j = 0; j < info.lessons.length; j++) {
        const l = info.lessons[j];
        const fields = {
          title: l.title,
          description: l.description,
          youtubeUrl: l.youtubeUrl,
          thumbnailUrl: `https://img.youtube.com/vi/${youtubeId(l.youtubeUrl)}/hqdefault.jpg`,
          isPremium: j > 0,
          order: j + 1,
        };
        if (existing[j]) {
          await Lesson.updateOne({ _id: existing[j]._id }, { $set: fields });
        } else {
          await Lesson.create({ courseId: course._id, ...fields });
        }
      }
      if (existing.length > info.lessons.length) {
        const extraIds = existing.slice(info.lessons.length).map((l) => l._id);
        await Lesson.deleteMany({ _id: { $in: extraIds } });
      }
      console.log(`Updated course -> ${plan.name} (₹${plan.price}) with ${info.lessons.length} lessons`);
    }

    // 2. Remove the extra seeded courses and their lessons.
    const extraCourses = courses.slice(PLANS.length);
    for (const course of extraCourses) {
      const deletedLessons = await Lesson.deleteMany({ courseId: course._id });
      await Course.deleteOne({ _id: course._id });
      console.log(`Removed extra course "${course.title}" and ${deletedLessons.deletedCount} lessons.`);
    }

    // 3. Move legacy subscription names to the new plans.
    const users = await User.find({ subscription: { $in: Object.keys(LEGACY_PLAN_MAP) } });
    for (const user of users) {
      const from = user.subscription;
      const to = LEGACY_PLAN_MAP[from];
      await User.updateOne({ _id: user._id }, { $set: { subscription: to } });
      console.log(`User ${user.email}: ${from} -> ${to}`);
    }

    // 4. Rename legacy plan names on payment and subscription records.
    for (const [from, to] of Object.entries(LEGACY_PLAN_MAP)) {
      const payments = await Payment.updateMany({ planName: from }, { $set: { planName: to } });
      const subs = await Subscription.updateMany({ planName: from }, { $set: { planName: to } });
      if (payments.modifiedCount || subs.modifiedCount) {
        console.log(`Records: ${from} -> ${to} (payments: ${payments.modifiedCount}, subscriptions: ${subs.modifiedCount})`);
      }
    }

    console.log('Plan and course sync complete.');
    process.exit(0);
  } catch (error: any) {
    console.error('Sync error:', error.message || error);
    process.exit(1);
  }
}

syncPlans();
