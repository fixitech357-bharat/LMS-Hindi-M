import mongoose, { Document, Schema } from 'mongoose';
import { Role } from '@xtutiraiseup/shared';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  firebaseUid?: string;
  name: string;
  email: string;
  role: Role;
  password?: string;
  status: 'active' | 'blocked' | 'pending';
  subscription: 'Free' | 'Quick Start' | 'Kids Hindi' | 'Speak & Practice' | 'Personal Guidance' | 'Basic' | 'Premium' | 'Enterprise' | 'Silver' | 'Gold' | 'Platinum';
  completedLessons: string[];
  quizScores: { quizId: string; score: number; total: number }[];
  googleId?: string;
  avatar?: string;
  authProvider: 'local' | 'google';
  userIdCode?: string;
  memberId?: string;
  memberSince?: Date;
  learningStreak: number;
  totalCompletedLessons: number;
  batchNumber?: string;
  assignedTutorId?: string;
  assignedCourseId?: string;
  attendancePercentage: number;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>({
  firebaseUid: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, enum: Object.values(Role), default: Role.STUDENT },
  password: { type: String },
  status: { type: String, enum: ['active', 'blocked', 'pending'], default: 'active' },
  subscription: { type: String, enum: ['Free', 'Quick Start', 'Kids Hindi', 'Speak & Practice', 'Personal Guidance', 'Basic', 'Premium', 'Enterprise', 'Silver', 'Gold', 'Platinum'], default: 'Free' },
  completedLessons: [{ type: String }],
  quizScores: [{
    quizId: { type: String, required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true }
  }],
  googleId: { type: String, unique: true, sparse: true },
  avatar: { type: String },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  userIdCode: { type: String, unique: true, sparse: true },
  memberId: { type: String, unique: true, sparse: true },
  memberSince: { type: Date },
  learningStreak: { type: Number, default: 0 },
  totalCompletedLessons: { type: Number, default: 0 },
  batchNumber: { type: String },
  assignedTutorId: { type: String },
  assignedCourseId: { type: String },
  attendancePercentage: { type: Number, default: 0 }
}, {
  timestamps: true,
});

// Pre-save password hashing hook
userSchema.pre('save', async function(next) {
  const user = this as IUser;
  if (!user.isModified('password') || !user.password) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    next();
  } catch (err: any) {
    next(err);
  }
});

// Compare password helper
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
