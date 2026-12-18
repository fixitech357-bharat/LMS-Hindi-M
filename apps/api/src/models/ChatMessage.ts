import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage extends Document {
  senderName: string;
  message: string;
  roomId: string;
  createdAt: Date;
}

const chatMessageSchema = new Schema<IChatMessage>({
  senderName: { type: String, required: true },
  message: { type: String, required: true },
  roomId: { type: String, required: true }
}, {
  timestamps: true
});

export const ChatMessage = mongoose.model<IChatMessage>('ChatMessage', chatMessageSchema);
