import mongoose, { Document, Schema } from 'mongoose';

export interface IContentVideo extends Document {
  title: string;
  description: string;
  platform: 'YouTube' | 'Instagram';
  videoUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  category: string;
  courseId?: string;
  lessonId?: string;
  isPremium: boolean;
  status: 'Active' | 'Inactive';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const contentVideoSchema = new Schema<IContentVideo>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  platform: { type: String, enum: ['YouTube', 'Instagram'], required: true },
  videoUrl: { type: String, required: true },
  embedUrl: { type: String, required: true },
  thumbnailUrl: { type: String },
  category: { type: String, required: true },
  courseId: { type: String },
  lessonId: { type: String },
  isPremium: { type: Boolean, default: false },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdBy: { type: String, required: true }
}, {
  timestamps: true
});

export const ContentVideo = mongoose.model<IContentVideo>('ContentVideo', contentVideoSchema);
