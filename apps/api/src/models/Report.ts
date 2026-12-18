import mongoose, { Document, Schema } from 'mongoose';

export interface IReport extends Document {
  title: string;
  metricType: string;
  value: number;
  date: string;
}

const reportSchema = new Schema<IReport>({
  title: { type: String, required: true },
  metricType: { type: String, required: true },
  value: { type: Number, required: true },
  date: { type: String, required: true }
}, {
  timestamps: true
});

export const Report = mongoose.model<IReport>('Report', reportSchema);
