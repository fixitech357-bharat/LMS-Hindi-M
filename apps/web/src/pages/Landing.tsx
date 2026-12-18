import React, { useState, useEffect } from 'react';
import { Logo } from '../components/Logo';
import {
  Users, BookOpen, Video, Award, BrainCircuit,
  ArrowRight, Shield, GraduationCap, CheckCircle, Phone, Mail, Building2, HelpCircle
} from 'lucide-react';

interface LandingProps {
  onLogin: () => void;
}

/* ── Programs data ─────────────────────────────────────────── */
const PROGRAMS = [
  {
    num: '01', title: 'Kids Hindi', desc: 'For children beginning their Hindi-learning journey.',
    topics: ['Hindi basics', 'Simple words', 'Greetings', 'Numbers', 'Colors', 'Animals', 'Family', 'Food', 'Everyday objects', 'Simple sentences', 'Speaking practice', 'Fun quizzes'],
    style: 'Simple · Visual · Interactive · Practice', color: 'bg-orange-500',
  },
  {
    num: '02', title: 'Hindi Foundation', desc: 'For beginners with little or no Hindi knowledge.',
    topics: ['Hindi basics', 'Common vocabulary', 'Daily-use sentences', 'Sentence formation', 'Question words', 'Basic conversations', 'Listening practice', 'Speaking practice', 'Daily tasks', 'Quick tests'],
    style: 'Step-by-step · Practical', color: 'bg-blue-500',
  },
  {
    num: '03', title: 'Speaking & Conversation', desc: 'For learners who want practical speaking practice.',
    topics: ['Everyday conversations', 'Speaking activities', 'Live practice', 'Phone-call Hindi', 'Shopping Hindi', 'Travel Hindi', 'Asking questions', 'Giving responses', 'Listening practice', 'Conversation exercises'],
    style: 'Practice · Conversation', color: 'bg-emerald-500',
  },
  {
    num: '04', title: 'Professional Hindi', desc: 'For working professionals who need Hindi at work.',
    topics: ['Workplace vocabulary', 'Professional conversations', 'Phone communication', 'Customer interaction', 'Basic formal Hindi', 'Workplace questions', 'Professional expressions', 'Speaking practice'],
    style: 'Formal · Practical', color: 'bg-indigo-500',
  },
];

/* ── Curriculum data ───────────────────────────────────────── */
const MODULES = [
  { title: 'Hindi Basics', topics: ['Common Hindi words', 'Greetings', 'Everyday expressions', 'Basic pronunciation', 'Simple introductions'] },
  { title: 'Vocabulary', topics: ['Daily-use words', 'Family', 'Food', 'Places', 'Travel', 'Work', 'Objects', 'Common actions'] },
  { title: 'Sentence Formation', topics: ['Simple sentence structures', 'Positive sentences', 'Questions', 'Responses', 'Common patterns'] },
  { title: 'Daily Conversation', topics: ['Greetings', 'Introduction', 'Asking questions', 'Giving information', 'Requesting help', 'Everyday conversations'] },
  { title: 'Listening Practice', topics: ['Common spoken expressions', 'Understanding simple sentences', 'Listen and identify', 'Listen and respond'] },
  { title: 'Speaking Practice', topics: ['Repeat', 'Read aloud', 'Guided speaking', 'Question and answer', 'Short conversations'] },
  { title: 'Phone Hindi', topics: ['Starting a call', 'Asking who is speaking', 'Asking for information', 'Requesting a call back', 'Ending a conversation'] },
  { title: 'Travel Hindi', topics: ['Asking directions', 'Transportation', 'Hotel', 'Food', 'Shopping', 'Basic travel talk'] },
  { title: 'Workplace Hindi', topics: ['Professional vocabulary', 'Workplace expressions', 'Questions', 'Requests', 'Conversations'] },
  { title: 'Revision', topics: ['Vocabulary revision', 'Sentence revision', 'Conversation revision', 'Quick tests', 'Speaking practice'] },
];

/* ── Daily tasks data ──────────────────────────────────────── */
const TASKS = [
  { day: 'Day 01', title: 'Greetings & Introduction', task: 'Learn 5 greetings and introduce yourself.' },
  { day: 'Day 02', title: 'Vocabulary', task: 'Learn 10 useful Hindi words.' },
  { day: 'Day 03', title: 'Questions', task: 'Practice 5 common questions and answers.' },
  { day: 'Day 04', title: 'Sentence Formation', task: 'Create 5 simple Hindi sentences.' },
  { day: 'Day 05', title: 'Shopping Hindi', task: 'Practice asking about price and quantity.' },
  { day: 'Day 06', title: 'Travel Hindi', task: 'Practice asking for directions.' },
  { day: 'Day 07', title: 'Phone Hindi', task: 'Practice a short phone conversation.' },
  { day: 'Day 08', title: 'Workplace Hindi', task: 'Practice simple workplace expressions.' },
  { day: 'Day 09', title: 'Speaking Practice', task: 'Speak for 2 minutes using learned words.' },
  { day: 'Day 10', title: 'Revision & Test', task: 'Complete a quick Hindi assessment.' },
];

/* ── Quick test questions ──────────────────────────────────── */
const QUIZ = [
  { q: "What does 'नमस्ते' mean?", hi: 'नमस्ते', options: ['Goodbye', 'Hello', 'Sorry', 'Thank you'], correct: 1 },
  { q: "What does 'धन्यवाद' mean?", hi: 'धन्यवाद', options: ['Welcome', 'Please', 'Thank you', 'Excuse me'], correct: 2 },
  { q: "What does 'पानी' mean?", hi: 'पानी', options: ['Milk', 'Water', 'Tea', 'Food'], correct: 1 },
  { q: "What does 'घर' mean?", hi: 'घर', options: ['School', 'Market', 'House', 'Office'], correct: 2 },
  { q: "What does 'माँ' mean?", hi: 'माँ', options: ['Mother', 'Father', 'Sister', 'Brother'], correct: 0 },
  { q: "What does 'किताब' mean?", hi: 'किताब', options: ['Pen', 'Paper', 'Book', 'Bag'], correct: 2 },
  { q: "What does 'खाना' mean?", hi: 'खाना', options: ['Sleep', 'Food', 'Walk', 'Read'], correct: 1 },
  { q: "What does 'दोस्त' mean?", hi: 'दोस्त', options: ['Teacher', 'Neighbour', 'Friend', 'Cousin'], correct: 2 },
  { q: "What does 'अच्छा' mean?", hi: 'अच्छा', options: ['Bad', 'Good', 'Fast', 'Slow'], correct: 1 },
  { q: "What does 'फिर मिलेंगे' mean?", hi: 'फिर मिलेंगे', options: ['Good morning', 'See you again', 'How are you?', 'I am fine'], correct: 1 },
];

/* ── Packages data ─────────────────────────────────────────── */
const PACKAGES = [
  { name: 'Quick Start', desc: 'For beginners.', price: '₹399', featured: false, features: ['Hindi basics', 'Vocabulary', 'Learning materials', 'Daily tasks', 'Practice activities', 'Quick tests'] },
  { name: 'Kids Hindi', desc: 'For children.', price: '₹599', featured: false, features: ['Kids Hindi basics', 'Vocabulary', 'Interactive activities', 'Daily tasks', 'Kids quizzes', 'Simple speaking practice', 'Learning materials'] },
  { name: 'Speak & Practice', desc: 'For learners who want guided speaking practice.', price: '₹799', featured: true, features: ['Everything in Quick Start', 'Live sessions', 'Speaking practice', 'Conversation activities', 'Phone Hindi', 'Daily tasks', 'Quick tests', 'Doubt clarification'] },
  { name: 'Personal Guidance', desc: 'For learners seeking personalized support.', price: '₹1,499', featured: false, features: ['Everything in Speak & Practice', 'One-to-one guidance', 'Personalized practice', 'Speaking correction', 'Individual tasks', 'Flexible sessions', 'Additional assessments'] },
];

/* ── FAQ data ──────────────────────────────────────────────── */
const FAQS = [
  { q: 'Who can join Quick Hindi Learning?', a: 'Quick Hindi Learning is open to kids, school students, college students, beginners, working professionals, travelers and anyone who wants to understand and speak practical Hindi. Content is adjusted based on age, level and goals.' },
  { q: 'Is there a Kids Hindi program?', a: 'Yes. Kids Hindi is a dedicated program with age-appropriate activities such as greetings, colours, numbers, animals, family, food, everyday objects, simple sentences and picture vocabulary.' },
  { q: 'Do I need previous Hindi knowledge?', a: 'No. The Hindi Foundation and Quick Start programs are designed for complete beginners. Learners with some knowledge can join Speaking & Conversation or Professional Hindi for more practice.' },
  { q: 'Are live sessions available?', a: 'Live sessions are included in the Speak & Practice and Personal Guidance packages. Availability, frequency and duration depend on the selected package and current scheduling.' },
  { q: 'How do daily tasks work?', a: 'Learners receive short, practical daily tasks based on their level. Tasks take a small amount of time and are meant to be repeated consistently.' },
  { q: 'What are Quick Tests?', a: 'Quick Tests are short practice quizzes that help learners check vocabulary and understanding. They are not formal language-proficiency examinations.' },
  { q: 'Are tests available for kids?', a: 'Yes. Kids Hindi includes simple multiple-choice learning questions that focus on recognition and recall.' },
  { q: 'Are learning materials provided?', a: 'Yes. Learning resources such as vocabulary lists, conversation examples, daily practice sheets and revision materials are provided according to the selected program and package.' },
  { q: 'Is one-to-one guidance available?', a: 'One-to-one guidance is available through the Personal Guidance package. It includes personalized practice, speaking correction, individual tasks and additional assessments.' },
  { q: 'Is a certificate provided?', a: 'Certificate availability depends on the selected program or package. Please confirm current details before enrollment.' },
  { q: 'Can session timings be discussed?', a: 'Yes. Session timings can be discussed based on your availability and the selected package. The final schedule is confirmed before sessions begin.' },
  { q: 'How do I enroll?', a: 'Click Login to create an account, or email quickhindilearning@gmail.com with the package you are interested in. You will receive the current details, schedule options and next steps.' },
];

export const Landing: React.FC<LandingProps> = ({ onLogin }) => {
  const [stats, setStats] = useState({ students: 0, tutors: 0, courses: 0, totalUsers: 0 });
  const [loading, setLoading] = useState(true);
  const [openModule, setOpenModule] = useState<number | null>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [doneTasks, setDoneTasks] = useState<Record<number, boolean>>({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(new Array(QUIZ.length).fill(null));
  const [quizDone, setQuizDone] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users/stats`)
      .then(res => res.json())
      .then(data => {
        setStats({
          students: data.students || 0,
          tutors: data.tutors || 0,
          courses: data.courses || 0,
          totalUsers: data.totalUsers || 0
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const roleCard = (title: string, desc: string, icon: React.ReactNode, color: string) => (
    <div
      onClick={() => onLogin()}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/30 hover:shadow-md"
    >
      <div className={`absolute -right-16 -top-16 h-32 w-32 rounded-full opacity-10 blur-xl transition-all duration-300 group-hover:scale-150 ${color}`} />
      <div className="flex flex-col h-full justify-between">
        <div>
          <div className={`mb-4 inline-flex rounded-xl p-3 text-white ${color}`}>{icon}</div>
          <h3 className="text-lg font-semibold text-slate-800 group-hover:text-orange-600 transition-colors">{title}</h3>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">{desc}</p>
        </div>
        <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-orange-600">
          <span>Login or Signup</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </div>
  );

  const quiz = QUIZ[quizIndex];
  const correctCount = QUIZ.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      {/* Navbar Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="h-20 flex items-center justify-between px-6 md:px-12">
          <a href="#home" className="flex items-center">
            <Logo size="md" />
          </a>
          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-500">
            <a href="#programs" className="hover:text-slate-900">Programs</a>
            <a href="#curriculum" className="hover:text-slate-900">Curriculum</a>
            <a href="#daily" className="hover:text-slate-900">Daily Tasks</a>
            <a href="#tests" className="hover:text-slate-900">Quick Tests</a>
            <a href="#packages" className="hover:text-slate-900">Packages</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLogin}
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 transition-colors shadow-sm"
            >
              Start Learning
            </button>
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setNavOpen(v => !v)}
              className="lg:hidden px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
            >
              Menu
            </button>
          </div>
        </div>
        {navOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-6 py-4 grid gap-3 text-sm text-slate-600">
            <a href="#programs" onClick={() => setNavOpen(false)}>Programs</a>
            <a href="#curriculum" onClick={() => setNavOpen(false)}>Curriculum</a>
            <a href="#daily" onClick={() => setNavOpen(false)}>Daily Tasks</a>
            <a href="#tests" onClick={() => setNavOpen(false)}>Quick Tests</a>
            <a href="#packages" onClick={() => setNavOpen(false)}>Packages</a>
            <a href="#faq" onClick={() => setNavOpen(false)}>FAQ</a>
          </div>
        )}
      </header>

      <main id="home" className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-12 md:py-16 flex flex-col gap-20">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-100 text-orange-700 text-xs font-semibold">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>By XSympan Technologies</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight">
              Master Hindi Language with <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-amber-500 to-blue-600">Quick Hindi Learning</span>
            </h1>
            <p className="text-sm md:text-base text-slate-500 max-w-xl leading-relaxed">
              Simple Hindi learning through practical lessons, daily tasks, live sessions, quick tests and real-life conversation practice. Learn Hindi easily. Practice daily. Speak confidently.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center justify-center px-5 py-3 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors shadow-md"
              >
                Start Learning
              </button>
              <a href="#programs" className="inline-flex items-center justify-center px-5 py-3 text-xs font-semibold text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors">
                Explore Programs
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {['Practical Hindi', 'Daily Practice', 'Live Sessions', 'Quick Tests', 'Speaking Practice'].map(t => (
                <span key={t} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full">
                  <CheckCircle className="h-3 w-3 text-emerald-500" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Vocabulary Card Graphics Mockup */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-gradient-to-tr from-orange-300 to-blue-300 opacity-20 blur-3xl -z-10" />
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xl space-y-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Interactive Vocabulary Practice</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 rounded-xl bg-orange-50/50 border border-orange-100/60">
                  <div>
                    <p className="text-xs text-orange-800 font-bold">नमस्ते (Namaste)</p>
                    <p className="text-[10px] text-slate-400">Greeting / Hello</p>
                  </div>
                  <span className="text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full font-semibold">Beginner</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-blue-50/50 border border-blue-100/60">
                  <div>
                    <p className="text-xs text-blue-800 font-bold">धन्यवाद (Dhanyavaad)</p>
                    <p className="text-[10px] text-slate-400">Thank you</p>
                  </div>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">Beginner</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/60">
                  <div>
                    <p className="text-xs text-emerald-800 font-bold">आप कैसे हैं? (Aap kaise hain?)</p>
                    <p className="text-[10px] text-slate-400">How are you?</p>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">Conversational</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/60 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Learn 10 new words today</p>
                  <p className="text-[10px] text-slate-400">Keep up your streak! 🔥</p>
                </div>
                <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">+10</div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Database Statistics Panel */}
        <section className="rounded-3xl bg-slate-950 p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-orange-600/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-blue-600/10 blur-3xl" />
          <div className="relative space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-3">
              <h2 className="text-xl md:text-2xl font-bold">LMS Database Live Metrics</h2>
              <p className="text-xs text-slate-400">These figures are fetched live from the active PostgreSQL database.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-3xl font-extrabold text-orange-400">{loading ? '...' : stats.students}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-1">Enrolled Students</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-3xl font-extrabold text-blue-400">{loading ? '...' : stats.tutors}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-1">Certified Tutors</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-3xl font-extrabold text-emerald-400">{loading ? '...' : stats.courses}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-1">Available Courses</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <p className="text-3xl font-extrabold text-indigo-400">{loading ? '...' : stats.totalUsers}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-1">Total Users Registered</p>
              </div>
            </div>
          </div>
        </section>

        {/* Programs */}
        <section id="programs" className="space-y-8 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Programs</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Choose Your Learning Path</h2>
            <p className="text-sm text-slate-500">Four structured learning paths for different ages, levels and goals. Each path focuses on practical usage rather than theory alone.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {PROGRAMS.map(p => (
              <article key={p.num} className="flex flex-col rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <div className="text-[11px] font-extrabold tracking-widest text-orange-600 mb-2">{p.num}</div>
                <h3 className="text-base font-bold text-slate-800 mb-1.5">{p.title}</h3>
                <p className="text-xs text-slate-500 mb-4">{p.desc}</p>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-5 flex-1">
                  {p.topics.map(t => (
                    <li key={t} className="flex items-start gap-1.5 text-[11px] text-slate-600 leading-snug">
                      <span className="mt-1.5 h-1 w-1 rounded-full bg-orange-500 flex-shrink-0" />{t}
                    </li>
                  ))}
                </ul>
                <span className="self-start text-[10px] font-bold tracking-wide uppercase text-emerald-700 bg-emerald-100 px-2.5 py-1.5 rounded-md">{p.style}</span>
              </article>
            ))}
          </div>
        </section>

        {/* Curriculum */}
        <section id="curriculum" className="space-y-8 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Detailed Curriculum</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">What Learners Learn</h2>
            <p className="text-sm text-slate-500">Ten structured modules that move from basics to practical conversation. Click a module to view the topics.</p>
          </div>
          <div className="grid gap-3">
            {MODULES.map((m, i) => (
              <div key={m.title} className={`rounded-2xl bg-white border overflow-hidden transition-colors ${openModule === i ? 'border-orange-400 shadow-sm' : 'border-slate-200/80'}`}>
                <button
                  type="button"
                  onClick={() => setOpenModule(openModule === i ? null : i)}
                  className="w-full flex items-center gap-4 px-5 py-4 text-left"
                  aria-expanded={openModule === i}
                >
                  <span className="text-[11px] font-extrabold tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1.5 rounded-md min-w-[42px] text-center">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="flex-1 text-sm font-bold text-slate-800">{m.title}</span>
                  <span className={`h-6 w-6 rounded-full border flex items-center justify-center text-sm font-bold transition-all ${openModule === i ? 'bg-orange-600 border-orange-600 text-white rotate-45' : 'border-slate-300 text-orange-600'}`}>+</span>
                </button>
                {openModule === i && (
                  <div className="px-5 pb-5 pt-1 border-t border-slate-100">
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-3">
                      {m.topics.map(t => (
                        <li key={t} className="flex items-start gap-2 text-xs text-slate-600">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-orange-400 flex-shrink-0" />{t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Daily Tasks */}
        <section id="daily" className="space-y-8 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Daily Task System</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Daily Hindi Practice</h2>
            <p className="text-sm text-slate-500"><strong>Small practice every day.</strong> Tap any card to mark it complete. Daily tasks can vary according to the learner's program and level.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {TASKS.map((t, i) => {
              const done = !!doneTasks[i];
              return (
                <button
                  key={t.day}
                  type="button"
                  onClick={() => setDoneTasks(d => ({ ...d, [i]: !d[i] }))}
                  aria-pressed={done}
                  className={`text-left rounded-2xl border p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${done ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200/80 hover:border-orange-300'}`}
                >
                  <div className={`text-[10px] font-extrabold tracking-widest mb-1 ${done ? 'text-emerald-700' : 'text-orange-600'}`}>{t.day}</div>
                  <h3 className="text-xs font-bold text-slate-800 mb-1.5">{t.title}</h3>
                  <p className="text-[11px] text-slate-500 leading-relaxed mb-3">{t.task}</p>
                  <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide ${done ? 'text-emerald-700' : 'text-orange-600'}`}>
                    <span className={`h-3.5 w-3.5 rounded border flex items-center justify-center text-[8px] text-white ${done ? 'bg-emerald-600 border-emerald-600' : 'border-current'}`}>{done ? '✓' : ''}</span>
                    {done ? 'Done' : 'Mark done'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Tests */}
        <section id="tests" className="space-y-8 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Quick Tests</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Learn. Practice. Check Your Understanding.</h2>
            <p className="text-sm text-slate-500">Short interactive quizzes that help learners review vocabulary and understanding. Try the sample test below.</p>
          </div>
          <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-lg overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-950 text-white">
              <span className="text-[11px] font-extrabold tracking-widest uppercase text-orange-400">Sample Quick Test · Hindi Basics</span>
              <span className="text-xs font-semibold text-slate-300">{quizDone ? 'Completed' : `Question ${quizIndex + 1} of ${QUIZ.length}`}</span>
            </div>
            <div className="h-1 bg-slate-100">
              <div className="h-1 bg-orange-500 transition-all" style={{ width: quizDone ? '100%' : `${(quizIndex / QUIZ.length) * 100}%` }} />
            </div>
            {!quizDone ? (
              <div className="p-6 space-y-5">
                <div>
                  <div className="text-2xl font-semibold text-orange-600 mb-1">{quiz.hi}</div>
                  <div className="text-base font-bold text-slate-800">{quiz.q}</div>
                </div>
                <div className="grid gap-2.5">
                  {quiz.options.map((opt, i) => {
                    const selected = answers[quizIndex] === i;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers(a => { const n = [...a]; n[quizIndex] = i; return n; })}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm text-left transition-colors ${selected ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-orange-300 hover:bg-orange-50/40'}`}
                      >
                        <span className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-extrabold ${selected ? 'bg-orange-600 text-white' : 'bg-orange-50 text-orange-600 border border-orange-100'}`}>
                          {['A', 'B', 'C', 'D'][i]}
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={quizIndex === 0}
                    onClick={() => setQuizIndex(i => Math.max(0, i - 1))}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {quizIndex < QUIZ.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setQuizIndex(i => Math.min(QUIZ.length - 1, i + 1))}
                      className="px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuizDone(true)}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-orange-600 rounded-lg hover:bg-orange-700"
                    >
                      Submit
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-5">
                <span className="inline-block text-[10px] font-extrabold tracking-widest uppercase text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-full">Test Completed</span>
                <div className="text-4xl font-extrabold text-slate-900">{correctCount} <span className="text-xl text-slate-400">/ {QUIZ.length}</span></div>
                <div className="text-base font-bold text-orange-600">{Math.round((correctCount / QUIZ.length) * 100)}%</div>
                <div className="flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => { setAnswers(new Array(QUIZ.length).fill(null)); setQuizIndex(0); setQuizDone(false); }}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-orange-600 rounded-lg hover:bg-orange-700"
                  >
                    Try Again
                  </button>
                  <button type="button" onClick={onLogin} className="px-5 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50">
                    Practice in Portal
                  </button>
                </div>
              </div>
            )}
          </div>
          <p className="text-center text-xs text-slate-400 max-w-xl mx-auto">Quick tests are practice assessments and are not formal language-proficiency examinations.</p>
        </section>

        {/* Packages */}
        <section id="packages" className="space-y-8 scroll-mt-24 border-t border-slate-200 pt-16">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Packages</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Choose Your Learning Program</h2>
            <p className="text-sm text-slate-500">Simple, structured packages for different learning goals and levels. All packages can be discussed and adjusted before enrolment.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
            {PACKAGES.map(pkg => (
              <article key={pkg.name} className={`relative flex flex-col rounded-3xl bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${pkg.featured ? 'border-2 border-orange-500' : 'border border-slate-200/80'}`}>
                {pkg.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-extrabold tracking-widest uppercase text-white bg-orange-600 px-3 py-1.5 rounded-full whitespace-nowrap">Most Requested</span>
                )}
                <h3 className="text-base font-extrabold text-slate-800 mb-1">{pkg.name}</h3>
                <p className="text-xs text-slate-500 mb-4 min-h-[36px]">{pkg.desc}</p>
                <div className="pb-4 mb-4 border-b border-slate-200">
                  <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{pkg.price}</span>
                </div>
                <ul className="grid gap-2 flex-1 mb-5">
                  {pkg.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="mt-0.5 h-4 w-4 rounded-full bg-orange-100 text-orange-600 text-[9px] font-extrabold flex items-center justify-center flex-shrink-0">✓</span>{f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onLogin}
                  className={`w-full px-4 py-2.5 text-xs font-bold rounded-lg transition-colors ${pkg.featured ? 'bg-orange-600 text-white hover:bg-orange-700' : 'text-slate-700 border border-slate-300 hover:border-orange-500 hover:text-orange-600'}`}
                >
                  Get Started
                </button>
              </article>
            ))}
          </div>
          <p className="max-w-3xl mx-auto text-xs text-orange-900 bg-orange-50 border border-orange-100 rounded-2xl px-5 py-3.5">
            <strong>Pricing note:</strong> Pricing shown is indicative. Package contents, session frequency, duration and pricing may change. Please confirm current details before enrollment.
          </p>
        </section>

        {/* How learning works */}
        <section className="rounded-3xl bg-slate-950 p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-orange-600/10 blur-3xl" />
          <div className="relative space-y-8 text-center">
            <div className="space-y-2">
              <h2 className="text-xl md:text-2xl font-bold">Learn → Practice → Test → Improve → Speak</h2>
              <p className="text-xs text-slate-400">A simple, repeatable learning cycle that builds real, usable Hindi step by step.</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {['Learn', 'Practice', 'Test', 'Improve', 'Speak'].map((s, i, arr) => (
                <React.Fragment key={s}>
                  <span className="text-xs font-extrabold uppercase tracking-wider bg-white/10 border border-white/15 px-4 py-2.5 rounded-xl">{s}</span>
                  {i < arr.length - 1 && <span className="text-orange-400 font-extrabold">→</span>}
                </React.Fragment>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-left pt-6 border-t border-white/10">
              {[
                ['01 Learn', 'Pick up new words, phrases and patterns in small, manageable sets.'],
                ['02 Practice', 'Use what you learn through short exercises and daily activities.'],
                ['03 Test', 'Check understanding with quick quizzes and simple recall tasks.'],
                ['04 Improve', 'Review mistakes and focus on the areas that need more practice.'],
                ['05 Speak', 'Use Hindi in short, guided conversations that mirror real life.'],
              ].map(([title, desc]) => (
                <div key={title}>
                  <h4 className="text-[11px] font-extrabold uppercase tracking-widest text-orange-300 mb-1.5">{title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Who can join */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">Eligibility</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Who Can Join?</h2>
            <p className="text-sm text-slate-500">Quick Hindi Learning is designed for a wide range of learners. Content is adjusted to the learner's age, level and goals.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              ['👧', 'Kids', 'Age-appropriate beginner learning.'],
              ['🎓', 'Students', 'School and college learners.'],
              ['🌱', 'Beginners', 'Learners starting from the basics.'],
              ['💼', 'Professionals', 'Practical workplace communication.'],
              ['✈️', 'Travelers', 'Useful travel conversations.'],
              ['🗣️', 'Practice Learners', 'People who know some Hindi and want more speaking practice.'],
            ].map(([emoji, title, desc]) => (
              <div key={title} className="flex items-start gap-4 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className="h-12 w-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-xl flex-shrink-0">{emoji}</div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 mb-1">{title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="space-y-8 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-600">FAQ</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Frequently Asked Questions</h2>
            <p className="text-sm text-slate-500">Common questions about programs, packages, sessions and materials.</p>
          </div>
          <div className="max-w-3xl mx-auto grid gap-3">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`rounded-2xl bg-white border overflow-hidden ${openFaq === i ? 'border-orange-400 shadow-sm' : 'border-slate-200/80'}`}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left"
                  aria-expanded={openFaq === i}
                >
                  <HelpCircle className="h-4 w-4 text-orange-500 flex-shrink-0" />
                  <span className="flex-1 text-sm font-semibold text-slate-800">{f.q}</span>
                  <span className={`text-lg font-bold leading-none ${openFaq === i ? 'text-orange-600' : 'text-slate-400'}`}>{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 pt-0 pl-12 text-xs text-slate-600 leading-relaxed">{f.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Contact CTA */}
        <section className="rounded-3xl bg-slate-950 p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 h-48 w-48 rounded-full bg-orange-600/15 blur-3xl" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-orange-300">Contact</span>
              <h2 className="text-2xl md:text-3xl font-bold">Ready to Learn Hindi Easily?</h2>
              <p className="text-sm text-slate-300 max-w-xl">Start with simple words, practice useful sentences, complete daily tasks and gradually build your Hindi communication skills.</p>
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center justify-center px-5 py-3 text-xs font-bold text-white bg-orange-600 rounded-xl hover:bg-orange-700 transition-colors shadow-md"
              >
                Start Learning
              </button>
            </div>
            <ul className="lg:col-span-5 grid gap-3">
              <li className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                <Mail className="h-4 w-4 text-orange-300 flex-shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Email</div>
                  <a href="mailto:quickhindilearning@gmail.com" className="text-xs font-semibold text-orange-200 hover:underline">quickhindilearning@gmail.com</a>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                <Building2 className="h-4 w-4 text-orange-300 flex-shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Parent Company</div>
                  <div className="text-xs font-semibold text-slate-200">XSympan Technologies</div>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                <Phone className="h-4 w-4 text-orange-300 flex-shrink-0" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Program</div>
                  <div className="text-xs font-semibold text-slate-200">Quick Hindi Learning</div>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* Roles Quick Login Portal Grid (hidden unless sandbox is on) */}
        {import.meta.env.VITE_ENABLE_SANDBOX === 'true' && (
          <section id="portal" className="space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h2 className="text-2xl font-bold text-slate-800">Role-Based Quick Entry Portals</h2>
              <p className="text-xs text-slate-500">Select a portal to log in instantly. Switch dashboards at any time using the header sandbox toggle.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {roleCard('Student Portal', 'Enroll in courses, join live Jitsi video classrooms, practice grammar, and interact with the AI assistant tutor.', <GraduationCap className="h-6 w-6" />, 'bg-orange-500')}
              {roleCard('Tutor Workspace', 'Schedule video classes, generate rooms, grade assignments, review student streak stats, and manage discussions.', <Users className="h-6 w-6" />, 'bg-emerald-500')}
              {roleCard('Academy Admin', 'Publish learning materials, coordinate tutor allocations, schedule live sessions, and review enrollments.', <BookOpen className="h-6 w-6" />, 'bg-blue-500')}
              {roleCard('Super Admin', 'Manage system subscriptions, configure pricing packages, oversee administrators, and review application system logs.', <Shield className="h-6 w-6" />, 'bg-purple-500')}
            </div>
          </section>
        )}

        {/* Features Section */}
        <section id="features" className="space-y-8 py-8 border-t border-slate-200">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl font-bold text-slate-800">LMS Platform Integrations</h2>
            <p className="text-xs text-slate-500">Experience the integrated tools designed for next-generation virtual academies.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex gap-4">
              <div className="h-10 w-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0"><Video className="h-5 w-5" /></div>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800">Embedded Jitsi Video</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Join live video classrooms directly inside the student portal, powered by embedded Jitsi Meet widgets with connection failover support.</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex gap-4">
              <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0"><BrainCircuit className="h-5 w-5" /></div>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800">24/7 AI Hindi Assistant</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Ask grammar questions, verify translation scripts, and generate sample vocabulary items using our Gemini AI integration.</p>
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex gap-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><Award className="h-5 w-5" /></div>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800">Quizzes & Certifications</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Take graded quizzes at the end of each module. Earn verified certifications and review tutor feedback instantly.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 py-8 px-6 md:px-12 text-center text-xs text-slate-400 border-t border-slate-800">
        <p className="font-semibold text-slate-200 mb-1">Quick Hindi Learning — by XSympan Technologies</p>
        <p className="mb-2 text-orange-300 uppercase tracking-widest text-[10px] font-bold">Learn Hindi. Practice Daily. Speak Confidently.</p>
        <p>© 2026 XSympan Technologies. All rights reserved.</p>
      </footer>
    </div>
  );
};
