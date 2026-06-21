import mongoose, { Schema, Document } from 'mongoose';
import { VideoStatus } from '../types';

export interface IVideo extends Document {
  projectId: mongoose.Types.ObjectId;
  originalPath: string;
  audioPath?: string;
  format: string;
  duration: number;
  resolution?: { width: number; height: number };
  fileSize: number;
  status: VideoStatus;
  metadata: Record<string, any>;
  createdAt: Date;
}

const videoSchema = new Schema<IVideo>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  originalPath: { type: String, required: true },
  audioPath: String,
  format: { type: String, required: true },
  duration: { type: Number, required: true },
  resolution: {
    width: Number,
    height: Number,
  },
  fileSize: { type: Number, required: true },
  status: { type: String, enum: ['downloading', 'processing', 'ready', 'error'], default: 'downloading' },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export const Video = mongoose.model<IVideo>('Video', videoSchema);
