import mongoose, { Schema, Document } from 'mongoose';
import { JobType, JobStatus } from '../types';

export interface IJob extends Document {
  jobId: string;
  type: JobType;
  projectId: mongoose.Types.ObjectId;
  videoId?: mongoose.Types.ObjectId;
  status: JobStatus;
  progress: number;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

const jobSchema = new Schema<IJob>({
  jobId: { type: String, required: true, unique: true },
  type: { type: String, enum: ['download', 'transcribe', 'analyze', 'clip', 'caption', 'voiceover', 'export'], required: true },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video' },
  status: { type: String, enum: ['active', 'completed', 'failed', 'delayed'], default: 'active' },
  progress: { type: Number, default: 0 },
  error: String,
  completedAt: Date,
}, { timestamps: true });

export const JobModel = mongoose.model<IJob>('Job', jobSchema);
