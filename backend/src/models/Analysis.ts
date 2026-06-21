import mongoose, { Schema, Document } from 'mongoose';
import { Moment, TitleSuggestion, HashtagSuggestion, PlatformDescriptions, AnalysisStatus } from '../types';

export interface IAnalysis extends Document {
  projectId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  moments: Moment[];
  titles: TitleSuggestion[];
  hashtags: HashtagSuggestion[];
  descriptions: PlatformDescriptions;
  summary?: string;
  rewrittenScript?: string;
  status: AnalysisStatus;
  createdAt: Date;
}

const analysisSchema = new Schema<IAnalysis>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
  moments: [{
    start: Number,
    end: Number,
    score: Number,
    type: String,
    reason: String,
  }],
  titles: [{
    text: String,
    score: Number,
  }],
  hashtags: [{
    tag: String,
    relevance: Number,
  }],
  descriptions: {
    youtube: String,
    tiktok: String,
    instagram: String,
  },
  summary: String,
  rewrittenScript: String,
  status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
}, { timestamps: true });

export const Analysis = mongoose.model<IAnalysis>('Analysis', analysisSchema);
