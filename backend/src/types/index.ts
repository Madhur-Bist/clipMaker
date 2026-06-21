export type ProjectStatus = 'processing' | 'ready' | 'error';
export type SourceType = 'url' | 'upload';
export type VideoStatus = 'downloading' | 'processing' | 'ready' | 'error';
export type ClipType = 'standard' | 'transformed';
export type ClipStatus = 'processing' | 'ready' | 'error';
export type AnalysisStatus = 'processing' | 'ready' | 'error';
export type JobStatus = 'active' | 'completed' | 'failed' | 'delayed';
export type RiskLevel = 'low' | 'medium' | 'high';
export type MomentType = 'curiosity' | 'emotional' | 'storytelling' | 'shocking' | 'contrarian' | 'business' | 'motivational' | 'educational' | 'funny' | 'retention';
export type CaptionStyle = 'tiktok' | 'instagram' | 'shorts';
export type JobType = 'download' | 'transcribe' | 'analyze' | 'clip' | 'caption' | 'voiceover' | 'export';

export interface Moment {
  start: number;
  end: number;
  score: number;
  type: MomentType;
  reason: string;
}

export interface TitleSuggestion {
  text: string;
  score: number;
}

export interface HashtagSuggestion {
  tag: string;
  relevance: number;
}

export interface PlatformDescriptions {
  youtube?: string;
  tiktok?: string;
  instagram?: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker?: string;
  confidence: number;
}

export interface TranscriptWord {
  start: number;
  end: number;
  word: string;
  confidence: number;
}

export interface VideoMetadata {
  title?: string;
  description?: string;
  duration?: number;
  thumbnail?: string;
  channel?: string;
  platform?: string;
}
