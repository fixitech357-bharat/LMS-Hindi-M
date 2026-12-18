import mongoose, { Document, Schema } from 'mongoose';

export interface IContentLibrary extends Document {
  title: string;
  description: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  category: string;
  thumbnailUrl?: string;
  status: 'active' | 'archived';
  createdAt: Date;
}

const contentLibrarySchema = new Schema<IContentLibrary>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  youtubeUrl: { type: String },
  instagramUrl: { type: String },
  category: { type: String, required: true },
  thumbnailUrl: { type: String },
  status: { type: String, enum: ['active', 'archived'], default: 'active' }
}, {
  timestamps: true
});

export const ContentLibrary = mongoose.model<IContentLibrary>('ContentLibrary', contentLibrarySchema);
