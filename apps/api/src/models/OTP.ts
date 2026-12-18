import mongoose, { Document, Schema } from 'mongoose';

export interface IOTP extends Document {
  email: string;
  otp: string;
  type: 'register' | 'forgot_password';
  createdAt: Date;
}

const otpSchema = new Schema<IOTP>({
  email: { type: String, required: true },
  otp: { type: String, required: true },
  type: { type: String, enum: ['register', 'forgot_password'], required: true },
  createdAt: { type: Date, default: Date.now, expires: 600 } // 600 seconds = 10 minutes TTL
});

export const OTP = mongoose.model<IOTP>('OTP', otpSchema);
