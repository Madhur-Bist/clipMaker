export interface Project {
  _id: string;
  sessionId: string;
  name: string;
  status: 'processing' | 'ready' | 'error';
  sourceType: 'url' | 'upload';
  sourceUrl?: string;
  metadata: {
    title?: string;
    description?: string;
    duration?: number;
    thumbnail?: string;
    channel?: string;
    platform?: string;
  };
  storageUsed: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Video {
  _id: string;
  projectId: string;
  originalPath: string;
  audioPath?: string;
  format: string;
  duration: number;
  resolution: { width: number; height: number };
  fileSize: number;
  status: string;
  metadata: Record<string, any>;
}

export interface Transcript {
  _id: string;
  videoId: string;
  fullText: string;
  segments: Array<{
    start: number;
    end: number;
    text: string;
    speaker?: string;
    confidence: number;
  }>;
  words: Array<{
    start: number;
    end: number;
    word: string;
    confidence: number;
  }>;
  language: string;
  duration: number;
  status: string;
}

export interface Clip {
  _id: string;
  projectId: string;
  videoId: string;
  startTime: number;
  endTime: number;
  duration: number;
  filePath: string;
  thumbnailPath?: string;
  format: string;
  resolution: { width: number; height: number };
  fileSize?: number;
  status: string;
  type: 'standard' | 'transformed';
  captionStyle?: string;
  createdAt: string;
}

export interface Analysis {
  _id: string;
  projectId: string;
  videoId: string;
  moments: Moment[];
  titles: TitleSuggestion[];
  hashtags: HashtagSuggestion[];
  descriptions: {
    youtube?: string;
    tiktok?: string;
    instagram?: string;
  };
  summary?: string;
  rewrittenScript?: string;
  status: string;
}

export interface Moment {
  start: number;
  end: number;
  score: number;
  type: string;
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

export interface Copyright {
  _id: string;
  projectId: string;
  videoId: string;
  sourceClassification: string;
  riskScore: 'low' | 'medium' | 'high';
  riskReason: string;
  transformationScore: number;
  originalityScore: number;
  analysisDetails: Record<string, any>;
}

export interface Job {
  _id: string;
  jobId: string;
  type: string;
  projectId: string;
  status: string;
  progress: number;
  error?: string;
}

export interface ProjectDetail {
  project: Project;
  videos: Video[];
  clips: Clip[];
  analysis: Analysis | null;
  copyright: Copyright | null;
  jobs: Job[];
}
