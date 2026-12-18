import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  title: string;
  message: string;
  read: boolean;
  userId: string;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>({
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  userId: { type: String, required: true }
}, {
  timestamps: true
});

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
