import mongoose, { Document, Schema } from 'mongoose';

export interface IGameQuestion extends Document {
  level: number; // 1=Vowels, 2=Consonants, 3=Numbers, 4=WordMatch, 5=SentenceBuilder
  questionText: string; // Hindi character/word/sentence
  options: string[]; // Multiple choice options
  correctAnswer: string;
  hindiChar?: string;
  tamilMeaning?: string;
  englishMeaning?: string;
  pronunciation?: string;
  lessonId?: string;
  courseId?: string;
  isActive: boolean;
  order: number;
  points: number;
}

const gameQuestionSchema = new Schema<IGameQuestion>({
  level: { type: Number, required: true, min: 1, max: 5 },
  questionText: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: String, required: true },
  hindiChar: { type: String },
  tamilMeaning: { type: String },
  englishMeaning: { type: String },
  pronunciation: { type: String },
  lessonId: { type: String },
  courseId: { type: String },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
  points: { type: Number, default: 10 },
}, { timestamps: true });

gameQuestionSchema.index({ level: 1, isActive: 1 });

export const GameQuestion = mongoose.model<IGameQuestion>('GameQuestion', gameQuestionSchema);
