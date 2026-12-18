import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { Course } from '../models/Course';
import { Note } from '../models/Note';
import { Task } from '../models/Task';
import { Notification } from '../models/Notification';
import { ChatMessage } from '../models/ChatMessage';
import { Payment } from '../models/Payment';
import { Subscription } from '../models/Subscription';
import { Lesson } from '../models/Lesson';
import { Report } from '../models/Report';
import { ContentLibrary } from '../models/ContentLibrary';
import { LiveSession } from '../models/LiveSession';
import { AiKnowledge } from '../models/AiKnowledge';
import { ContentVideo } from '../models/ContentVideo';
import { Attendance } from '../models/Attendance';
import { GameProgress } from '../models/GameProgress';
import { GameQuestion } from '../models/GameQuestion';
import { Role, PLANS, PAID_PLAN_NAMES } from '@xtutiraiseup/shared';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quick-hindi-lms';

async function seed() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Course.deleteMany({});
    await Note.deleteMany({});
    await Task.deleteMany({});
    await Notification.deleteMany({});
    await ChatMessage.deleteMany({});
    await Payment.deleteMany({});
    await Subscription.deleteMany({});
    await Lesson.deleteMany({});
    await Report.deleteMany({});
    await ContentLibrary.deleteMany({});
    await ContentVideo.deleteMany({});
    await LiveSession.deleteMany({});
    await AiKnowledge.deleteMany({});
    await Attendance.deleteMany({});
    await GameProgress.deleteMany({});
    await GameQuestion.deleteMany({});

    console.log('Seeding Users (1 SuperAdmin, 2 Admins, 5 Tutors, 25 Students)...');
    
    // 1 Super Admin
    const superAdmin = await User.create({
      firebaseUid: 'superadmin-uid',
      name: 'Super Admin',
      email: 'superadmin@quickhindi.com',
      password: 'password123',
      role: Role.SUPERADMIN,
      status: 'active',
      subscription: 'Personal Guidance',
      userIdCode: 'QHL-SAD-2026-0001'
    });

    // 2 Admins
    const admins = [];
    for (let i = 1; i <= 2; i++) {
      const admin = await User.create({
        firebaseUid: `admin-uid-${i}`,
        name: `Admin Veera ${i}`,
        email: `admin${i}@quickhindi.com`,
        password: 'password123',
        role: Role.ADMIN,
        status: 'active',
        subscription: 'Personal Guidance',
        userIdCode: `QHL-ADM-2026-${String(i).padStart(4, '0')}`
      });
      admins.push(admin);
    }

    // 5 Tutors
    const tutors = [];
    for (let i = 1; i <= 5; i++) {
      const tutor = await User.create({
        firebaseUid: `tutor-uid-${i}`,
        name: `Tutor Ramesh ${i}`,
        email: `tutor${i}@quickhindi.com`,
        password: 'password123',
        role: Role.TUTOR,
        status: 'active',
        subscription: 'Personal Guidance',
        userIdCode: `QHL-TUT-2026-${String(i).padStart(4, '0')}`
      });
      tutors.push(tutor);
    }

    // 25 Students
    const students = [];
    for (let i = 1; i <= 25; i++) {
      const student = await User.create({
        firebaseUid: `student-uid-${i}`,
        name: `Student Aarav ${i}`,
        email: `student${i}@quickhindi.com`,
        password: 'password123',
        role: Role.STUDENT,
        status: 'active',
        subscription: i % 2 === 0 ? PAID_PLAN_NAMES[((i / 2) - 1) % PAID_PLAN_NAMES.length] : 'Free',
        userIdCode: `QHL-STU-2026-${String(i).padStart(4, '0')}`
      });
      students.push(student);
    }

    console.log('Seeding 4 Plan-based Courses with rich lessons...');
    const planCourses: Record<string, {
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
          { title: '49 Basic Hindi Phrases for Every Situation', description: 'Master useful phrases for travel, work and daily life.', youtubeUrl: 'https://www.youtube.com/watch?v=1DHoLOKDouI' },
          { title: 'Greetings and Social Hindi', description: 'Greet people correctly in formal and informal situations.', youtubeUrl: 'https://www.youtube.com/watch?v=zQlQWjr8VxA' },
          { title: 'Speak Hindi Fluently: Guided Practice', description: 'Practice longer answers and build speaking fluency with feedback.', youtubeUrl: 'https://www.youtube.com/watch?v=RtBp9zdvYbE' },
        ],
      },
    };
    const youtubeId = (url: string) => (url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1] || 'dQw4w9WgXcQ';
    const courses = [];
    const planLessons = new Map<string, Array<{ title: string; description: string; youtubeUrl: string }>>();
    for (let i = 0; i < PLANS.length; i++) {
      const plan = PLANS[i];
      const info = planCourses[plan.name];
      const course = await Course.create({
        title: info.title,
        description: info.description,
        thumbnail: info.thumbnail,
        previewVideo: 'https://www.w3schools.com/html/mov_bbb.mp4',
        language: 'Hindi',
        difficulty: info.difficulty,
        price: plan.price,
        duration: info.duration,
        plan: plan.name,
        tutorId: tutors[i % 5]._id
      });
      planLessons.set(course._id.toString(), info.lessons);
      courses.push(course);
    }

    console.log('Seeding 500+ Beginner Learning Notes (7 Categories, 75 notes each)...');
    const categories = [
      'Hindi Basics', 'Daily Words', 'Grammar Basics', 
      'Speaking Practice', 'Common Sentences', 'Quiz Preparation', 'Revision Notes'
    ];

    let noteCount = 0;
    for (const cat of categories) {
      for (let i = 1; i <= 75; i++) {
        noteCount++;
        
        let hindiText = `Hindi Word #${i}`;
        let tamilMeaning = `தமிழ் பொருள் #${i}`;
        let englishMeaning = `English Meaning #${i}`;
        let pronunciationTamil = `ஒலிப்பு #${i}`;
        let explanation = `This is explanation #${i} for category ${cat}. Hindi grammar requires verbs to match the subject's grammatical gender.`;
        let exampleSentence = `यह मेरी पुस्तक है (This is my book #${i})`;
        let practiceQuestion = `Construct a sentence using this word #${i}`;
        let quizQuestion = `What is the correct translation of Hindi Word #${i}?`;
        let quizOptions = [`Translation A`, `Translation B`, `Translation C`, `Translation D`];
        let quizAnswer = `Translation A`;

        // Cycle through actual Hindi learning values to make the notes rich and educational
        if (cat === 'Hindi Basics') {
          const basics = [
            { h: 'अ', t: 'உயிரெழுத்து அ', e: 'Vowel A', p: 'அ' },
            { h: 'आ', t: 'உயிரெழுத்து ஆ', e: 'Vowel AA', p: 'ஆ' },
            { h: 'इ', t: 'உயிரெழுத்து இ', e: 'Vowel I', p: 'இ' },
            { h: 'क', t: 'மெய்யெழுத்து க', e: 'Consonant Ka', p: 'க' },
            { h: 'ख', t: 'மெய்யெழுத்து க2', e: 'Consonant Kha', p: 'க²' },
            { h: 'लाल', t: 'சிகப்பு', e: 'Red color', p: 'லால்' },
            { h: 'नीला', t: 'நீலம்', e: 'Blue color', p: 'நீலா' },
            { h: 'पीला', t: 'மஞ்சள்', e: 'Yellow color', p: 'பீலா' },
            { h: 'रविवार', t: 'ஞாயிறு', e: 'Sunday', p: 'ரவிவார்' },
            { h: 'सोमवार', t: 'திங்கள்', e: 'Monday', p: 'ஸோம்வார்' }
          ];
          const item = basics[(i - 1) % basics.length];
          hindiText = item.h;
          tamilMeaning = item.t;
          englishMeaning = item.e;
          pronunciationTamil = item.p;
          explanation = `Learn Devanagari letter or basic name ${item.h} with its matching phonetic pronunciation.`;
          exampleSentence = `यह ${item.h} है। (This is ${item.e}.)`;
          practiceQuestion = `Write ${item.h} five times in your workbook.`;
          quizQuestion = `Identify the English meaning for "${item.h}":`;
          quizOptions = [item.e, 'Wrong Answer 1', 'Wrong Answer 2', 'Wrong Answer 3'];
          quizAnswer = item.e;
        } 
        else if (cat === 'Daily Words') {
          const daily = [
            { h: 'खाना', t: 'சாப்பிடு', e: 'Eat', p: 'கானா' },
            { h: 'पीना', t: 'குடி', e: 'Drink', p: 'பீனா' },
            { h: 'जाना', t: 'செல் / போ', e: 'Go', p: 'ஜானா' },
            { h: 'आना', t: 'வா', e: 'Come', p: 'ஆனா' },
            { h: 'सोना', t: 'தூங்கு', e: 'Sleep', p: 'ஸோனா' },
            { h: 'पढ़ना', t: 'படி', e: 'Read', p: 'பட்னா' },
            { h: 'लिखना', t: 'எழுது', e: 'Write', p: 'லிக்னா' },
            { h: 'दौड़ना', t: 'ஓடு', e: 'Run', p: 'தௌட்னா' },
            { h: 'हंसना', t: 'சிரி', e: 'Laugh', p: 'ஹன்ஸ்னா' },
            { h: 'रोना', t: 'அழு', e: 'Cry', p: 'ரோனா' }
          ];
          const item = daily[(i - 1) % daily.length];
          hindiText = item.h;
          tamilMeaning = item.t;
          englishMeaning = item.e;
          pronunciationTamil = item.p;
          explanation = `Action verb: "${item.h}". Essential for everyday Hindi sentences.`;
          exampleSentence = `मैं ${item.h} चाहता हूँ। (I want to ${item.e.toLowerCase()}.)`;
          practiceQuestion = `Translate: "I ${item.e.toLowerCase()} food"`;
          quizQuestion = `What does "${item.h}" mean?`;
          quizOptions = [item.e, 'Walk', 'Run', 'Speak'];
          quizAnswer = item.e;
        }
        else if (cat === 'Speaking Practice') {
          const speak = [
            { h: 'आपका नाम क्या है?', t: 'உங்கள் பெயர் என்ன?', e: 'What is your name?', p: 'ஆப்கா நாம் க்யா ஹை?' },
            { h: 'मेरा नाम आरव है।', t: 'என் பெயர் ஆரவ்.', e: 'My name is Aarav.', p: 'மேரா நாம் ஆரவ் ஹை.' },
            { h: 'आप कहाँ रहते हैं?', t: 'நீங்கள் எங்கு வசிக்கிறீர்கள்?', e: 'Where do you live?', p: 'ஆப் கஹான் ரஹ்தே ஹைன்?' },
            { h: 'मैं चेन्नई में रहता हूँ।', t: 'நான் சென்னையில் வசிக்கிறேன்.', e: 'I live in Chennai.', p: 'மைன் சென்னை மேன் ரஹ்தா ஹூன்.' },
            { h: 'Ordering food: मुझे पानी चाहिए।', t: 'எனக்கு தண்ணீர் வேண்டும்.', e: 'I want water.', p: 'முஜே பானि சாஹியே.' }
          ];
          const item = speak[(i - 1) % speak.length];
          hindiText = item.h;
          tamilMeaning = item.t;
          englishMeaning = item.e;
          pronunciationTamil = item.p;
          explanation = `Dialogue practice block for speaking exercises. Repeat after tutor.`;
          exampleSentence = `${item.h}`;
          practiceQuestion = `Practice speaking aloud: "${item.p}"`;
          quizQuestion = `Translate the dialogue: "${item.h}"`;
          quizOptions = [item.e, 'Goodbye', 'Welcome', 'Thank you'];
          quizAnswer = item.e;
        }
        else if (cat === 'Common Sentences') {
          const common = [
            { h: 'शुभ प्रभात', t: 'காலை வணக்கம்', e: 'Good Morning', p: 'ஷுப் ப்ரபாத்' },
            { h: 'शुभ रात्रि', t: 'இரவு வணக்கம்', e: 'Good Night', p: 'ஷுப் ராத்ரி' },
            { h: 'धन्यवाद', t: 'நன்றி', e: 'Thank you', p: 'தன்யவாத்' },
            { h: 'क्षमा करें', t: 'மன்னிக்கவும்', e: 'Excuse me / Sorry', p: 'க்ஷமா கரேண்' },
            { h: 'स्वागत है', t: 'வரவேற்கிறோம்', e: 'Welcome', p: 'ஸ்வாகத் ஹை' }
          ];
          const item = common[(i - 1) % common.length];
          hindiText = item.h;
          tamilMeaning = item.t;
          englishMeaning = item.e;
          pronunciationTamil = item.p;
          explanation = `Polite social phrase or greeting used in day-to-day conversation.`;
          exampleSentence = `${item.h}, आप कैसे हैं? (${item.e}, how are you?)`;
          practiceQuestion = `Construct a dialogue greeting someone.`;
          quizQuestion = `How do you write "${item.e}" in Devanagari?`;
          quizOptions = [item.h, 'अलविदा', 'नमस्ते', 'धन्यवाद'];
          quizAnswer = item.h;
        }

        await Note.create({
          title: `${cat} Module - Topic Card #${i}`,
          description: `Learn ${hindiText} in Devanagari script. Pronunciation: ${pronunciationTamil}. Tamil: ${tamilMeaning}. English: ${englishMeaning}.`,
          imageUrl: `https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=1000`,
          category: cat,
          difficulty: i % 3 === 0 ? 'Beginner' : i % 3 === 1 ? 'Intermediate' : 'Advanced',
          createdBy: tutors[0]._id.toString(),
          visibleToAll: true,
          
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
      }
    }
    console.log(`Successfully seeded ${noteCount} Beginner Notes!`);

    console.log('Seeding 16 Video Lessons mapped to Courses...');
    let lessonCount = 0;
    for (const c of courses) {
      const lessons = planLessons.get(c._id.toString()) || [];
      for (let i = 0; i < lessons.length; i++) {
        lessonCount++;
        const l = lessons[i];
        await Lesson.create({
          courseId: c._id,
          title: l.title,
          description: l.description,
          youtubeUrl: l.youtubeUrl,
          thumbnailUrl: `https://img.youtube.com/vi/${youtubeId(l.youtubeUrl)}/hqdefault.jpg`,
          isPremium: i > 0,
          order: i + 1
        });
      }
    }

    console.log('Seeding 20 Live Classes (Google Meet / Zoom)...');
    for (let i = 1; i <= 20; i++) {
      await LiveSession.create({
        title: `Live Session #${i}: Speaking Practice`,
        description: 'Interactive conversation practice room.',
        tutorId: tutors[i % 5]._id.toString(),
        tutorName: tutors[i % 5].name,
        startTime: new Date(Date.now() + i * 24 * 3600 * 1000).toISOString(),
        durationMinutes: 45,
        meetingLink: 'https://meet.google.com/abc-defg-hij',
        roomName: `QuickHindiLiveRoom${i}`,
        status: i % 2 === 0 ? 'scheduled' : 'completed'
      });
    }

    console.log('Seeding 50 Daily Tasks...');
    for (let i = 1; i <= 50; i++) {
      await Task.create({
        title: `Hindi Self-Practice Task #${i}: Read matras and construct sentences`,
        completed: i % 3 === 0,
        studentId: students[i % 25]._id.toString(),
        date: new Date().toISOString().split('T')[0]
      });
    }

    console.log('Seeding 30 Notifications...');
    for (let i = 1; i <= 30; i++) {
      await Notification.create({
        title: `System Alert: Live Room Scheduled`,
        message: `Tutor Ramesh has scheduled a speaking room for tomorrow.`,
        read: i % 2 === 0,
        userId: students[i % 25]._id.toString()
      });
    }

    console.log('Seeding 50 Chat Messages in Lounge...');
    for (let i = 1; i <= 50; i++) {
      await ChatMessage.create({
        senderName: i % 2 === 0 ? 'Tutor Ramesh 1' : 'Student Aarav 1',
        message: `Practice chat note log message #${i} for classroom doubts solving.`,
        roomId: i % 3 === 0 ? 'tutors' : 'lounge'
      });
    }

    console.log('Seeding 20 Reports...');
    for (let i = 1; i <= 20; i++) {
      await Report.create({
        title: `Analytical Progress Report #${i}`,
        metricType: i % 2 === 0 ? 'MRR Growth' : 'Vocabulary Quiz score avg',
        value: i * 150,
        date: new Date().toISOString().split('T')[0]
      });
    }

    console.log('Seeding 10 Subscription/payment records...');
    for (let i = 1; i <= 10; i++) {
      const planDef = PLANS[(i - 1) % PLANS.length];
      const planName = planDef.name;
      const payment = await Payment.create({
        userId: students[i % 25]._id.toString(),
        planName,
        amount: planDef.price,
        currency: 'INR',
        razorpayOrderId: `order_seed_${i}_a`,
        razorpayPaymentId: `pay_seed_${i}_a`,
        status: 'paid',
        paymentMethod: 'card',
        paidAt: new Date()
      });

      await Subscription.create({
        userId: students[i % 25]._id.toString(),
        planName,
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        paymentId: payment._id.toString(),
        features: [...planDef.features]
      });
    }

    console.log('Seeding Content Library YouTube/Instagram Content...');
    await ContentLibrary.create([
      {
        title: 'Master Devanagari Script in 15 Minutes',
        description: 'Complete video course walking through all vowels, consonants, and syllable matras.',
        youtubeUrl: 'https://youtu.be/watch?v=dQw4w9WgXcQ',
        category: 'Grammar',
        status: 'active'
      },
      {
        title: 'How to introduce yourself in Hindi',
        description: 'Learn Hello (Namaste), My name is (Mera naam... hai), and simple greetings.',
        instagramUrl: 'https://instagram.com/reel/mock_id',
        category: 'Greetings',
        status: 'active'
      }
    ]);

    console.log('Seeding ContentVideo Library links...');
    await ContentVideo.create([
      {
        title: 'Master Devanagari Script in 15 Minutes',
        description: 'Complete video course walking through all vowels, consonants, and syllable matras.',
        platform: 'YouTube',
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg',
        category: 'Hindi Basics',
        isPremium: false,
        status: 'Active',
        createdBy: superAdmin._id.toString()
      },
      {
        title: 'Basic greetings in Hindi (Shorts)',
        description: 'Practice saying hello, welcome, and thank you with Tutor Ramesh.',
        platform: 'YouTube',
        videoUrl: 'https://www.youtube.com/shorts/5e_09v4sB0g',
        embedUrl: 'https://www.youtube.com/embed/5e_09v4sB0g',
        thumbnailUrl: 'https://img.youtube.com/vi/5e_09v4sB0g/0.jpg',
        category: 'Daily Words',
        isPremium: false,
        status: 'Active',
        createdBy: superAdmin._id.toString()
      },
      {
        title: 'Introduce Yourself in Hindi (Instagram Reel)',
        description: 'Learn simple introductions: Mera naam... hai. Spoken Hindi practice reels.',
        platform: 'Instagram',
        videoUrl: 'https://www.instagram.com/reel/C8o7A2B1/',
        embedUrl: 'https://www.instagram.com/reel/C8o7A2B1/embed',
        thumbnailUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?q=80&w=1000',
        category: 'Speaking Practice',
        isPremium: false,
        status: 'Active',
        createdBy: superAdmin._id.toString()
      }
    ]);

    console.log('Seeding AI Knowledge Training nodes...');
    await AiKnowledge.create([
      {
        title: 'Greetings: Welcome Swagat',
        hindiText: 'आपका स्वागत है',
        tamilMeaning: 'உங்களை வரவேற்கிறோம்',
        englishMeaning: 'You are welcome / Welcome',
        pronunciationTamil: 'ஆப்கา ஸ்வாகத் ஹை',
        category: 'Greetings',
        explanation: 'Used as a polite welcoming sentence in Hindi for guests or visitor arrivals.',
        examples: ['नमस्ते, आपका स्वागत है (Hello, welcome!)'],
        tags: ['welcome', 'greeting', 'swagat', 'vanakkam'],
        status: 'active',
        createdBy: 'system@quickhindi.com'
      },
      {
        title: 'Relations: Friend Dost',
        hindiText: 'दोस्त / मित्र',
        tamilMeaning: 'நண்பன்',
        englishMeaning: 'Friend',
        pronunciationTamil: 'தோஸ்த் / மித்ர',
        category: 'Daily words',
        explanation: 'Dost is standard friendly conversational text, while Mitra is more formal.',
        examples: ['वह मेरा पक्का दोस्त है (He is my best friend)'],
        tags: ['friend', 'dost', 'mitra', 'nanban'],
        status: 'active',
        createdBy: 'system@quickhindi.com'
      }
    ]);

    console.log('Seeding Game Questions...');
    const vowels = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'];
    const vowelsTamil = ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'ஏ', 'ஐ', 'ஓ', 'ஔ', 'அம்', 'அஹ'];
    const vowelsEng = ['a', 'aa', 'i', 'ee', 'u', 'oo', 'e', 'ai', 'o', 'au', 'am', 'ah'];
    
    for (let i = 0; i < vowels.length; i++) {
      for (let j = 0; j < 4; j++) {
        await GameQuestion.create({
          level: 1,
          questionText: `${vowels[i]} என்பது இந்தியில் எது?`,
          options: [vowelsTamil[i], vowelsTamil[(i + 1) % vowelsTamil.length], vowelsTamil[(i + 2) % vowelsTamil.length], vowelsTamil[(i + 3) % vowelsTamil.length]].sort(() => Math.random() - 0.5),
          correctAnswer: vowelsTamil[i],
          hindiChar: vowels[i],
          tamilMeaning: vowelsTamil[i],
          englishMeaning: vowelsEng[i],
          pronunciation: vowelsEng[i],
          order: i * 4 + j
        });
      }
    }

    const consonants = ['क','ख','ग','घ','ङ','च','छ','ज','झ','ञ','ट','ठ','ड','ढ','ण','त','थ','द','ध','न','प','फ','ब','भ','म','य','र','ल','व','श','ष','स','ह'];
    for (let i = 0; i < consonants.length; i++) {
      for (let j = 0; j < 3; j++) {
        await GameQuestion.create({
          level: 2,
          questionText: `${consonants[i]} = ?`,
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: 'Option A',
          hindiChar: consonants[i],
          order: i * 3 + j
        });
      }
    }

    for (let i = 1; i <= 50; i++) {
      await GameQuestion.create({
        level: 3,
        questionText: `Number ${i} in Hindi = ?`,
        options: [String(i), String(i+1), String(i+2), String(i+3)].sort(() => Math.random() - 0.5),
        correctAnswer: String(i),
        hindiChar: String(i), // Not true hindi numeral but placeholder
        englishMeaning: String(i),
        order: i
      });
    }

    for (let i = 1; i <= 50; i++) {
      await GameQuestion.create({
        level: 4,
        questionText: `Word Match ${i}`,
        options: ['Word 1', 'Word 2', 'Word 3', 'Word 4'],
        correctAnswer: 'Word 1',
        order: i
      });
    }

    for (let i = 1; i <= 30; i++) {
      await GameQuestion.create({
        level: 5,
        questionText: `Sentence Scramble ${i}`,
        options: ['Sentence 1', 'Sentence 2', 'Sentence 3', 'Sentence 4'],
        correctAnswer: 'Sentence 1',
        order: i
      });
    }

    console.log('Seeding Attendance records...');
    for (const student of students) {
      await Attendance.create({
        userId: student._id,
        type: 'login',
        status: 'present',
        date: new Date()
      });
    }

    console.log('Database successfully seeded with ALL required collections!');
    process.exit(0);
  } catch (error: any) {
    console.error('\n⚠️ Seed error:', error.message || error);
    process.exit(1);
  }
}

seed();
