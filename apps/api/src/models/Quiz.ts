import mongoose, { Document, Schema } from 'mongoose';

export interface IQuizQuestion {
  questionText: string;
  options: string[];
  correctOptionIndex: number;
}

export interface IQuiz extends Document {
  title: string;
  courseId: mongoose.Types.ObjectId;
  moduleId: string;
  questions: IQuizQuestion[];
  timeLimitSeconds: number;
  createdAt: Date;
  updatedAt: Date;
}

const quizSchema = new Schema<IQuiz>({
  title: { type: String, required: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  moduleId: { type: String, required: true },
  questions: [{
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctOptionIndex: { type: Number, required: true }
  }],
  timeLimitSeconds: { type: Number, default: 600 }
}, {
  timestamps: true,
});

export const Quiz = mongoose.model<IQuiz>('Quiz', quizSchema);
