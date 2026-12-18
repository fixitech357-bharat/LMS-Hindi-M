import mongoose, { Document, Schema } from 'mongoose';

export interface ILesson extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  youtubeUrl: string;
  instagramUrl?: string;
  thumbnailUrl?: string;
  isPremium: boolean;
  order: number;
}

const lessonSchema = new Schema<ILesson>({
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  youtubeUrl: { type: String, required: true },
  instagramUrl: { type: String },
  thumbnailUrl: { type: String },
  isPremium: { type: Boolean, default: false },
  order: { type: Number, required: true }
}, {
  timestamps: true
});

export const Lesson = mongoose.model<ILesson>('Lesson', lessonSchema);
