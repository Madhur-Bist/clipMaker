import mongoose, { Schema, Document } from 'mongoose';
import { TranscriptSegment, TranscriptWord } from '../types';

export interface ITranscript extends Document {
  videoId: mongoose.Types.ObjectId;
  fullText: string;
  segments: TranscriptSegment[];
  words: TranscriptWord[];
  language: string;
  duration: number;
  status: 'processing' | 'ready' | 'error';
  createdAt: Date;
}

const transcriptSchema = new Schema<ITranscript>({
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
  fullText: { type: String, default: '' },
  segments: [{
    start: Number,
    end: Number,
    text: String,
    speaker: String,
    confidence: Number,
  }],
  words: [{
    start: Number,
    end: Number,
    word: String,
    confidence: Number,
  }],
  language: { type: String, default: 'en' },
  duration: Number,
  status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
}, { timestamps: true });

export const Transcript = mongoose.model<ITranscript>('Transcript', transcriptSchema);
