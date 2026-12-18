import mongoose, { Document, Schema } from 'mongoose';

export interface ICertificate extends Document {
  certificateId: string;
  studentId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  issueDate: Date;
  score: number;
  rank: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const certificateSchema = new Schema<ICertificate>({
  certificateId: { type: String, required: true, unique: true },
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  issueDate: { type: Date, default: Date.now },
  score: { type: Number, required: true },
  rank: { type: Number, required: true },
  status: { type: String, default: 'active' }
}, {
  timestamps: true
});

// A student can only have one certificate per course
certificateSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

export const Certificate = mongoose.model<ICertificate>('Certificate', certificateSchema);
