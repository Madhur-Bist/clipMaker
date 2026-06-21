import mongoose, { Schema, Document } from 'mongoose';
import { RiskLevel } from '../types';

export interface ICopyright extends Document {
  projectId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  sourceClassification: string;
  riskScore: RiskLevel;
  riskReason: string;
  transformationScore: number;
  originalityScore: number;
  analysisDetails: Record<string, any>;
  createdAt: Date;
}

const copyrightSchema = new Schema<ICopyright>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
  sourceClassification: { type: String, required: true },
  riskScore: { type: String, enum: ['low', 'medium', 'high'], required: true },
  riskReason: { type: String, required: true },
  transformationScore: { type: Number, min: 0, max: 100, default: 0 },
  originalityScore: { type: Number, min: 0, max: 100, default: 0 },
  analysisDetails: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export const Copyright = mongoose.model<ICopyright>('Copyright', copyrightSchema);
