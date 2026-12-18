import mongoose, { Document, Schema } from 'mongoose';

export interface INote extends Document {
  title: string;
  description: string;
  imageUrl?: string;
  category: string;
  difficulty: string;
  createdBy: string;
  visibleToAll: boolean;
  visibleToStudents?: string[];
  createdAt: Date;
  
  // Extended fields for production-ready LMS structured data
  hindiText?: string;
  tamilMeaning?: string;
  englishMeaning?: string;
  pronunciationTamil?: string;
  explanation?: string;
  exampleSentence?: string;
  practiceQuestion?: string;
  quizQuestion?: string;
  quizOptions?: string[];
  quizAnswer?: string;
  likesCount?: number;
  bookmarksCount?: number;
}

const noteSchema = new Schema<INote>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  imageUrl: { type: String },
  category: { type: String, required: true },
  difficulty: { type: String, required: true },
  createdBy: { type: String, required: true },
  visibleToAll: { type: Boolean, default: true },
  visibleToStudents: [{ type: String }],
  
  // Extended schema mappings
  hindiText: { type: String },
  tamilMeaning: { type: String },
  englishMeaning: { type: String },
  pronunciationTamil: { type: String },
  explanation: { type: String },
  exampleSentence: { type: String },
  practiceQuestion: { type: String },
  quizQuestion: { type: String },
  quizOptions: [{ type: String }],
  quizAnswer: { type: String },
  likesCount: { type: Number, default: 0 },
  bookmarksCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

export const Note = mongoose.model<INote>('Note', noteSchema);
