import mongoose, { Document, Schema } from 'mongoose';

export interface ILiveSession extends Document {
  title: string;
  description?: string;
  tutorId: mongoose.Types.ObjectId;
  startTime: Date;
  durationMinutes: number;
  meetingLink: string;
  roomName: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const liveSessionSchema = new Schema<ILiveSession>({
  title: { type: String, required: true },
  description: { type: String },
  tutorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, default: 60 },
  meetingLink: { type: String, required: true },
  roomName: { type: String, required: true },
  status: { type: String, enum: ['scheduled', 'active', 'completed', 'cancelled'], default: 'scheduled' },
}, {
  timestamps: true,
});

export const LiveSession = mongoose.model<ILiveSession>('LiveSession', liveSessionSchema);
