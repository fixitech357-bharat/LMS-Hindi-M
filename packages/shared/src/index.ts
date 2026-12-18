import { z } from 'zod';

export const Role = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  TUTOR: 'tutor',
  STUDENT: 'student',
} as const;

export type Role = typeof Role[keyof typeof Role];

export const PLANS = [
  {
    id: 'quick-start',
    name: 'Quick Start',
    price: 399,
    tagline: 'For beginners.',
    popular: false,
    features: ['Hindi basics', 'Vocabulary', 'Learning materials', 'Daily tasks', 'Practice activities', 'Quick tests'],
  },
  {
    id: 'kids-hindi',
    name: 'Kids Hindi',
    price: 599,
    tagline: 'For children.',
    popular: false,
    features: ['Kids Hindi basics', 'Vocabulary', 'Interactive activities', 'Daily tasks', 'Kids quizzes', 'Simple speaking practice', 'Learning materials'],
  },
  {
    id: 'speak-practice',
    name: 'Speak & Practice',
    price: 799,
    tagline: 'For learners who want guided speaking practice.',
    popular: true,
    features: ['Everything in Quick Start', 'Live sessions', 'Speaking practice', 'Conversation activities', 'Phone Hindi', 'Daily tasks', 'Quick tests', 'Doubt clarification'],
  },
  {
    id: 'personal-guidance',
    name: 'Personal Guidance',
    price: 1499,
    tagline: 'For learners seeking personalized support.',
    popular: false,
    features: ['Everything in Speak & Practice', 'One-to-one guidance', 'Personalized practice', 'Speaking correction', 'Individual tasks', 'Flexible session coordination', 'Personalized learning support', 'Additional assessments'],
  },
] as const;

export type PlanName = typeof PLANS[number]['name'];

export const PAID_PLAN_NAMES: PlanName[] = PLANS.map((p) => p.name);

export const isPaidPlan = (plan?: string): plan is PlanName =>
  !!plan && PAID_PLAN_NAMES.includes(plan as PlanName);

export const getPlan = (name?: string) => PLANS.find((p) => p.name === name);

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: z.nativeEnum(Role),
  createdAt: z.string().optional(),
});

export type User = z.infer<typeof UserSchema>;

export const LessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(), // Text description or content
  videoUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  duration: z.string().optional(),
});

export type Lesson = z.infer<typeof LessonSchema>;

export const ModuleSchema = z.object({
  id: z.string(),
  title: z.string(),
  lessons: z.array(LessonSchema),
});

export type Module = z.infer<typeof ModuleSchema>;

export const CourseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  thumbnail: z.string(),
  previewVideo: z.string().optional(),
  language: z.string().default('Hindi'),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  price: z.number(),
  duration: z.string(),
  tutor: z.object({
    id: z.string(),
    name: z.string(),
  }),
  modules: z.array(ModuleSchema),
});

export type Course = z.infer<typeof CourseSchema>;

export const LiveSessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  tutorId: z.string(),
  tutorName: z.string(),
  startTime: z.string(), // ISO string
  durationMinutes: z.number(),
  meetingLink: z.string(),
  roomName: z.string(), // Jitsi room name
  status: z.enum(['scheduled', 'active', 'completed', 'cancelled']),
});

export type LiveSession = z.infer<typeof LiveSessionSchema>;

export const SubscriptionPlanSchema = z.object({
  id: z.string(),
  name: z.enum(['Free', 'Quick Start', 'Kids Hindi', 'Speak & Practice', 'Personal Guidance']),
  price: z.number(),
  billingCycle: z.enum(['monthly', 'quarterly', 'yearly', 'one-time']),
  features: z.array(z.string()),
});

export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  questionText: z.string(),
  options: z.array(z.string()),
  correctOptionIndex: z.number(),
});

export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const QuizSchema = z.object({
  id: z.string(),
  title: z.string(),
  courseId: z.string(),
  moduleId: z.string(),
  questions: z.array(QuizQuestionSchema),
  timeLimitSeconds: z.number(),
});

export type Quiz = z.infer<typeof QuizSchema>;

export const NoteSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string().optional(),
  category: z.enum(['Hindi basics', 'Daily words', 'Grammar basics', 'Speaking practice', 'Common sentences', 'Quiz preparation', 'Revision notes']),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  createdBy: z.string(),
  visibleToAll: z.boolean().default(true),
  visibleToStudents: z.array(z.string()).optional()
});

export type Note = z.infer<typeof NoteSchema>;

export const TaskSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  completed: z.boolean().default(false),
  studentId: z.string(),
  date: z.string()
});

export type Task = z.infer<typeof TaskSchema>;

export const NotificationSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  message: z.string(),
  read: z.boolean().default(false),
  userId: z.string(),
  createdAt: z.string().optional()
});

export type Notification = z.infer<typeof NotificationSchema>;

export const ChatMessageSchema = z.object({
  id: z.string().optional(),
  senderName: z.string(),
  message: z.string(),
  roomId: z.string(),
  createdAt: z.string().optional()
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const PaymentSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  orderId: z.string(),
  paymentId: z.string().optional(),
  amount: z.number(),
  plan: z.enum(['Free', 'Quick Start', 'Kids Hindi', 'Speak & Practice', 'Personal Guidance']),
  status: z.enum(['pending', 'success', 'failed']),
  createdAt: z.string().optional()
});

export type Payment = z.infer<typeof PaymentSchema>;

