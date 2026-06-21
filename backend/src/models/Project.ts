import mongoose, { Schema, Document } from 'mongoose';
import { ProjectStatus, SourceType, VideoMetadata } from '../types';

export interface IProject extends Document {
  sessionId: string;
  name: string;
  status: ProjectStatus;
  sourceType: SourceType;
  sourceUrl?: string;
  metadata: VideoMetadata;
  storageUsed: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>({
  sessionId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
  sourceType: { type: String, enum: ['url', 'upload'], required: true },
  sourceUrl: String,
  metadata: {
    title: String,
    description: String,
    duration: Number,
    thumbnail: String,
    channel: String,
    platform: String,
  },
  storageUsed: { type: Number, default: 0 },
  errorMessage: String,
}, { timestamps: true });

export const Project = mongoose.model<IProject>('Project', projectSchema);
