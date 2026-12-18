import mongoose, { Document, Schema } from 'mongoose';

export interface IAiKnowledge extends Document {
  title: string;
  hindiText: string;
  tamilMeaning: string;
  englishMeaning: string;
  pronunciationTamil: string;
  category: string;
  explanation: string;
  examples: string[];
  tags: string[];
  status: 'active' | 'inactive';
  createdBy: string;
  createdAt: Date;
}

const aiKnowledgeSchema = new Schema<IAiKnowledge>({
  title: { type: String, required: true },
  hindiText: { type: String, required: true },
  tamilMeaning: { type: String, required: true },
  englishMeaning: { type: String, required: true },
  pronunciationTamil: { type: String, required: true },
  category: { type: String, required: true },
  explanation: { type: String, required: true },
  examples: [{ type: String }],
  tags: [{ type: String }],
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdBy: { type: String, required: true }
}, {
  timestamps: true
});

export const AiKnowledge = mongoose.model<IAiKnowledge>('AiKnowledge', aiKnowledgeSchema);
