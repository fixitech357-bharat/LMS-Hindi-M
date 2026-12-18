import mongoose, { Document, Schema } from 'mongoose';

export interface ILessonProgress extends Document {
  studentId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  lessonId: string; // references static/seeded lesson id
  watchPercentage: number;
  pdfOpened: boolean;
  quizScore: number;
  completed: boolean;
  completionDate?: Date;
  startedAt: Date;
  lastViewed: Date;
  lastWatchTime: number;
  duration: number;
}

const lessonProgressSchema = new Schema<ILessonProgress>({
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  lessonId: { type: String, required: true },
  watchPercentage: { type: Number, default: 0 },
  pdfOpened: { type: Boolean, default: false },
  quizScore: { type: Number, default: 0 },
  completed: { type: Boolean, default: false },
  completionDate: { type: Date },
  startedAt: { type: Date, default: Date.now },
  lastViewed: { type: Date, default: Date.now },
  lastWatchTime: { type: Number, default: 0 },
  duration: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Ensure a student has unique progress tracking per lesson
lessonProgressSchema.index({ studentId: 1, courseId: 1, lessonId: 1 }, { unique: true });

export const LessonProgress = mongoose.model<ILessonProgress>('LessonProgress', lessonProgressSchema);
