import mongoose, { Document, Schema } from 'mongoose';

export interface ICourse extends Document {
  title: string;
  description: string;
  thumbnail: string;
  previewVideo?: string;
  language: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  price: number;
  duration: string; // e.g., '10 Weeks'
  plan?: string; // subscription plan this course belongs to
  tutorId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  thumbnail: { type: String, required: true },
  previewVideo: { type: String },
  language: { type: String, default: 'Hindi' },
  difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  price: { type: Number, required: true },
  duration: { type: String, required: true },
  plan: { type: String },
  tutorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
});

export const Course = mongoose.model<ICourse>('Course', courseSchema);
