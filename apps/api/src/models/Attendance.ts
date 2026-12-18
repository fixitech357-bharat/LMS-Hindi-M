import mongoose, { Document, Schema } from 'mongoose';

export interface IAttendance extends Document {
  userId: mongoose.Types.ObjectId;
  courseId?: mongoose.Types.ObjectId;
  classId?: mongoose.Types.ObjectId;
  lessonId?: string;
  date: Date;
  type: 'login' | 'lesson' | 'live_class' | 'quiz';
  status: 'present' | 'absent' | 'late' | 'completed';
  durationMinutes: number;
  createdAt: Date;
}

const attendanceSchema = new Schema<IAttendance>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
  classId: { type: Schema.Types.ObjectId, ref: 'LiveSession' },
  lessonId: { type: String },
  date: { type: Date, required: true, default: Date.now },
  type: { type: String, enum: ['login', 'lesson', 'live_class', 'quiz'], required: true },
  status: { type: String, enum: ['present', 'absent', 'late', 'completed'], default: 'present' },
  durationMinutes: { type: Number, default: 0 },
}, { timestamps: true });

attendanceSchema.index({ userId: 1, date: 1, type: 1 });

export const Attendance = mongoose.model<IAttendance>('Attendance', attendanceSchema);
