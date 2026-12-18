import mongoose, { Document, Schema } from 'mongoose';

export interface ITask extends Document {
  title: string;
  completed: boolean;
  studentId: string;
  date: string;
}

const taskSchema = new Schema<ITask>({
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
  studentId: { type: String, required: true },
  date: { type: String, required: true }
}, {
  timestamps: true
});

export const Task = mongoose.model<ITask>('Task', taskSchema);
