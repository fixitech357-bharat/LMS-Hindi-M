import mongoose, { Document, Schema } from 'mongoose';

export interface IGameProgress extends Document {
  userId: mongoose.Types.ObjectId;
  courseId?: mongoose.Types.ObjectId;
  lessonId?: string;
  level: number; // 1-5
  score: number;
  maxScore: number;
  completed: boolean;
  attempts: number;
  lastPlayedAt: Date;
}

const gameProgressSchema = new Schema<IGameProgress>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
  lessonId: { type: String },
  level: { type: Number, required: true, min: 1, max: 5 },
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 0 },
  completed: { type: Boolean, default: false },
  attempts: { type: Number, default: 0 },
  lastPlayedAt: { type: Date, default: Date.now },
}, { timestamps: true });

gameProgressSchema.index({ userId: 1, level: 1, lessonId: 1 }, { unique: true });

export const GameProgress = mongoose.model<IGameProgress>('GameProgress', gameProgressSchema);
