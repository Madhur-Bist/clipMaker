import mongoose, { Schema, Document } from 'mongoose';
import { ClipType, ClipStatus, CaptionStyle } from '../types';

export interface IClip extends Document {
  projectId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  startTime: number;
  endTime: number;
  duration: number;
  filePath: string;
  thumbnailPath?: string;
  format: string;
  resolution: { width: number; height: number };
  fileSize?: number;
  status: ClipStatus;
  type: ClipType;
  captionStyle?: CaptionStyle;
  createdAt: Date;
}

const clipSchema = new Schema<IClip>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
  startTime: { type: Number, required: true },
  endTime: { type: Number, required: true },
  duration: { type: Number, required: true },
  filePath: { type: String, required: true },
  thumbnailPath: String,
  format: { type: String, default: 'mp4' },
  resolution: {
    width: { type: Number, default: 1080 },
    height: { type: Number, default: 1920 },
  },
  fileSize: Number,
  status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
  type: { type: String, enum: ['standard', 'transformed'], default: 'standard' },
  captionStyle: { type: String, enum: ['tiktok', 'instagram', 'shorts'] },
}, { timestamps: true });

export const Clip = mongoose.model<IClip>('Clip', clipSchema);
