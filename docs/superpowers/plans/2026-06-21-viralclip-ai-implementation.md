# ViralClip AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build complete ViralClip AI SaaS application — video URL/upload → transcript → AI analysis → clip generation → captions → copyright analysis → download. No auth.

**Architecture:** Monolithic Express API + BullMQ job queue (Redis) for async video processing pipeline. React SPA frontend with React Query + Zustand. MongoDB for persistence. All in Docker Compose.

**Tech Stack:** React + Vite + TypeScript + TailwindCSS + Shadcn UI on frontend. Node.js + Express + TypeScript + Mongoose + BullMQ on backend. FFmpeg + yt-dlp + WhisperX for video processing. OpenAI + DeepSeek for AI.

## Global Constraints

- No authentication — session-based identity via localStorage UUID
- Dark theme with glassmorphism design
- Local storage for files (swappable to S3/R2 later)
- All video processing async via BullMQ job queue
- Copyright risk analysis required on every project (no "copyright-free" claims)
- Supported sources: YouTube, Vimeo, Twitch, Loom, TikTok URL, direct MP4 URL, local upload
- Output: 1080x1920 9:16 vertical clips

---

## Plan 1: Backend

### Task B1: Project Scaffolding & Configuration

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/.env.example`
- Create: `backend/nodemon.json`
- Create: `backend/src/config/env.ts`
- Create: `backend/src/config/database.ts`
- Create: `backend/src/config/redis.ts`

**Interfaces:**
- Produces: env validation schema, MongoDB connection function, Redis connection function

- [ ] **Create `backend/package.json`**

```json
{
  "name": "viralclip-backend",
  "version": "1.0.0",
  "scripts": {
    "dev": "nodemon",
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.1.4",
    "mongoose": "^8.0.3",
    "bullmq": "^5.7.0",
    "ioredis": "^5.3.2",
    "zod": "^3.22.4",
    "dotenv": "^16.3.1",
    "multer": "^1.4.5-lts.1",
    "archiver": "^6.0.1",
    "uuid": "^9.0.0",
    "openai": "^4.20.1",
    "fluent-ffmpeg": "^2.1.2",
    "axios": "^1.6.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.4",
    "@types/multer": "^1.4.11",
    "@types/fluent-ffmpeg": "^2.1.24",
    "@types/cors": "^2.8.17",
    "@types/archiver": "^6.0.2",
    "@types/uuid": "^9.0.7",
    "typescript": "^5.3.3",
    "nodemon": "^3.0.2",
    "ts-node": "^10.9.2"
  }
}
```

- [ ] **Create `backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Create `backend/nodemon.json`**

```json
{
  "watch": ["src"],
  "ext": "ts",
  "exec": "ts-node src/server.ts"
}
```

- [ ] **Create `backend/.env.example`**

```
PORT=4000
MONGODB_URI=mongodb://mongo:27017/viralclip
REDIS_URI=redis://redis:6379
OPENAI_API_KEY=
DEEPSEEK_API_KEY=
UPLOAD_DIR=./uploads
OUTPUT_DIR=./outputs
MAX_FILE_SIZE_MB=500
NODE_ENV=development
```

- [ ] **Create `backend/src/config/env.ts`**

```typescript
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/viralclip'),
  REDIS_URI: z.string().default('redis://localhost:6379'),
  OPENAI_API_KEY: z.string().optional(),
  DEEPSEEK_API_KEY: z.string().optional(),
  UPLOAD_DIR: z.string().default('./uploads'),
  OUTPUT_DIR: z.string().default('./outputs'),
  MAX_FILE_SIZE_MB: z.coerce.number().default(500),
  NODE_ENV: z.enum(['development', 'production']).default('development'),
});

export const env = envSchema.parse(process.env);
```

- [ ] **Create `backend/src/config/database.ts`**

```typescript
import mongoose from 'mongoose';
import { env } from './env';

export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}
```

- [ ] **Create `backend/src/config/redis.ts`**

```typescript
import Redis from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.REDIS_URI, {
  maxRetriesPerRequest: null,
});

export async function connectRedis(): Promise<void> {
  try {
    await redis.ping();
    console.log('Redis connected');
  } catch (error) {
    console.error('Redis connection error:', error);
    process.exit(1);
  }
}
```

---

### Task B2: MongoDB Models

**Files:**
- Create: `backend/src/types/index.ts`
- Create: `backend/src/models/Project.ts`
- Create: `backend/src/models/Video.ts`
- Create: `backend/src/models/Transcript.ts`
- Create: `backend/src/models/Clip.ts`
- Create: `backend/src/models/Analysis.ts`
- Create: `backend/src/models/Copyright.ts`
- Create: `backend/src/models/Job.ts`

**Interfaces:**
- Consumes: env config, database connection
- Produces: All Mongoose models with TypeScript types

- [ ] **Create `backend/src/types/index.ts`** with all shared types:

```typescript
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
```

- [ ] **Create `backend/src/models/Project.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Video.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Transcript.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Clip.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Analysis.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Copyright.ts`**

```typescript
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
```

- [ ] **Create `backend/src/models/Job.ts`**

```typescript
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
```

---

### Task B3: Express App Setup + Middleware

**Files:**
- Create: `backend/src/middleware/errorHandler.ts`
- Create: `backend/src/middleware/session.ts`
- Create: `backend/src/middleware/validate.ts`
- Create: `backend/src/middleware/rateLimiter.ts`
- Create: `backend/src/app.ts`
- Create: `backend/src/server.ts`

**Interfaces:**
- Consumes: env config, MongoDB connection, Redis connection
- Produces: Express app, server entry point

- [ ] **Create `backend/src/middleware/errorHandler.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
  console.error('Error:', err);

  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Validation error', details: err.errors });
    return;
  }

  if (err.message.startsWith('NOT_FOUND:')) {
    res.status(404).json({ error: err.message.replace('NOT_FOUND:', '').trim() });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}
```

- [ ] **Create `backend/src/middleware/session.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export function sessionMiddleware(req: Request, res: Response, next: NextFunction): void {
  let sessionId = req.headers['x-session-id'] as string;
  if (!sessionId) {
    sessionId = req.cookies?.sessionId;
  }
  if (!sessionId) {
    sessionId = uuidv4();
    res.cookie('sessionId', sessionId, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true });
  }
  (req as any).sessionId = sessionId;
  next();
}
```

- [ ] **Create `backend/src/middleware/validate.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = schema.parse(req[source]);
      req[source] = data;
      next();
    } catch (error) {
      next(error);
    }
  };
}
```

- [ ] **Create `backend/src/middleware/rateLimiter.ts`**

```typescript
import rateLimit from 'express-rate-limit';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
```

- [ ] **Create `backend/src/app.ts`**

```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { generalLimiter } from './middleware/rateLimiter';
import { sessionMiddleware } from './middleware/session';
import { errorHandler } from './middleware/errorHandler';
import projectRoutes from './routes/projects';
import videoRoutes from './routes/videos';
import transcriptRoutes from './routes/transcripts';
import clipRoutes from './routes/clips';
import downloadRoutes from './routes/download';
import analyticsRoutes from './routes/analytics';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(generalLimiter);
app.use(sessionMiddleware);

app.use('/api/projects', projectRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/transcripts', transcriptRoutes);
app.use('/api/clips', clipRoutes);
app.use('/api/download', downloadRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
```

- [ ] **Create `backend/src/server.ts`**

```typescript
import app from './app';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { setupWorkers } from './queue/worker';

async function start(): Promise<void> {
  await connectDatabase();
  await connectRedis();
  setupWorkers();

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

start().catch(console.error);
```

---

### Task B4: Video Processing Utilities

**Files:**
- Create: `backend/src/utils/ffmpeg.ts`
- Create: `backend/src/utils/ytdlp.ts`
- Create: `backend/src/utils/whisper.ts`
- Create: `backend/src/utils/storage.ts`

**Interfaces:**
- Consumes: env config
- Produces: FFmpeg wrapper (clip, resize, caption overlay), yt-dlp wrapper (download, metadata), WhisperX wrapper (transcribe), storage utilities

- [ ] **Create `backend/src/utils/ffmpeg.ts`**

```typescript
import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import { env } from '../config/env';

export function extractAudio(videoPath: string, outputName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(env.OUTPUT_DIR, `${outputName}.wav`);
    ffmpeg(videoPath)
      .output(outputPath)
      .audioCodec('pcm_s16le')
      .audioFrequency(16000)
      .audioChannels(1)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function createClip(inputPath: string, start: number, duration: number, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .setStartTime(start)
      .duration(duration)
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function reframeToVertical(inputPath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .size('1080x1920')
      .aspect('9:16')
      .autopad(true)
      .videoFilter('crop=ih*9/16:ih')
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function addCaptions(inputPath: string, subtitlePath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .videoFilter(`subtitles=${subtitlePath}:force_style='Fontsize=24,Alignment=2'`)
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export function getVideoMetadata(inputPath: string): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) return reject(err);
      const stream = metadata.streams.find(s => s.codec_type === 'video');
      resolve({
        duration: metadata.format.duration || 0,
        width: stream?.width || 0,
        height: stream?.height || 0,
      });
    });
  });
}

export function concatClips(clipPaths: string[], outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const listPath = path.join(env.OUTPUT_DIR, 'concat_list.txt');
    const fs = require('fs');
    fs.writeFileSync(listPath, clipPaths.map(p => `file '${p}'`).join('\n'));

    ffmpeg(listPath)
      .inputOptions(['-f', 'concat', '-safe', '0'])
      .output(outputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .on('end', () => {
        fs.unlinkSync(listPath);
        resolve(outputPath);
      })
      .on('error', (err) => {
        fs.unlinkSync(listPath);
        reject(err);
      })
      .run();
  });
}
```

- [ ] **Create `backend/src/utils/ytdlp.ts`**

```typescript
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env';

const execAsync = promisify(exec);

interface VideoInfo {
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  channel: string;
  platform: string;
}

export async function getVideoInfo(url: string): Promise<VideoInfo> {
  const { stdout } = await execAsync(
    `yt-dlp --dump-json --no-download "${url}"`,
    { maxBuffer: 10 * 1024 * 1024 }
  );
  const data = JSON.parse(stdout);
  return {
    title: data.title || 'Untitled',
    description: data.description || '',
    duration: data.duration || 0,
    thumbnail: data.thumbnail || '',
    channel: data.channel || data.uploader || '',
    platform: data.extractor || 'unknown',
  };
}

export async function downloadVideo(url: string, outputName: string): Promise<string> {
  const outputDir = env.UPLOAD_DIR;
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputTemplate = path.join(outputDir, `${outputName}.%(ext)s`);

  await execAsync(
    `yt-dlp -f "bestvideo[height<=1080]+bestaudio/best[height<=1080]" -o "${outputTemplate}" "${url}"`,
    { maxBuffer: 50 * 1024 * 1024, timeout: 600000 }
  );

  const files = fs.readdirSync(outputDir).filter(f => f.startsWith(outputName));
  if (files.length === 0) throw new Error('Download failed - no output file found');

  return path.join(outputDir, files[0]);
}
```

- [ ] **Create `backend/src/utils/whisper.ts`**

```typescript
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env';

const execAsync = promisify(exec);

interface WordTimestamp {
  start: number;
  end: number;
  word: string;
  confidence: number;
}

interface Segment {
  start: number;
  end: number;
  text: string;
  speaker?: string;
  confidence: number;
}

interface TranscriptionResult {
  fullText: string;
  segments: Segment[];
  words: WordTimestamp[];
  language: string;
}

export async function transcribeAudio(audioPath: string, outputName: string): Promise<TranscriptionResult> {
  const outputDir = env.OUTPUT_DIR;
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, `${outputName}.json`);

  await execAsync(
    `whisperx "${audioPath}" --model large-v3 --output_dir "${outputDir}" --output_format json --compute_type int8`,
    { maxBuffer: 100 * 1024 * 1024, timeout: 600000 }
  );

  if (!fs.existsSync(outputPath)) {
    return {
      fullText: '',
      segments: [],
      words: [],
      language: 'en',
    };
  }

  const data = JSON.parse(fs.readFileSync(outputPath, 'utf-8'));

  return {
    fullText: data.text || '',
    segments: (data.segments || []).map((s: any) => ({
      start: s.start,
      end: s.end,
      text: s.text,
      speaker: s.speaker,
      confidence: s.confidence || 0,
    })),
    words: (data.segments || []).flatMap((s: any) =>
      (s.words || []).map((w: any) => ({
        start: w.start || s.start,
        end: w.end || s.end,
        word: w.word || w.text || '',
        confidence: w.confidence || s.confidence || 0,
      }))
    ),
    language: data.language || 'en',
  };
}
```

- [ ] **Create `backend/src/utils/storage.ts`**

```typescript
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import { env } from '../config/env';

export function ensureDirectories(): void {
  [env.UPLOAD_DIR, env.OUTPUT_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export function getFilePath(...parts: string[]): string {
  return path.join(env.OUTPUT_DIR, ...parts);
}

export function getUploadPath(...parts: string[]): string {
  return path.join(env.UPLOAD_DIR, ...parts);
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function getFileSize(filePath: string): number {
  if (!fs.existsSync(filePath)) return 0;
  return fs.statSync(filePath).size;
}

export function deleteFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

export function createZipArchive(files: { name: string; path: string }[], outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => resolve(outputPath));
    archive.on('error', reject);

    archive.pipe(output);
    files.forEach(f => {
      archive.file(f.path, { name: f.name });
    });
    archive.finalize();
  });
}

export function getStorageUsage(): number {
  let total = 0;
  [env.UPLOAD_DIR, env.OUTPUT_DIR].forEach(dir => {
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir).map(f => path.join(dir, f));
      total += files.reduce((sum, f) => {
        try { return sum + fs.statSync(f).size; } catch { return sum; }
      }, 0);
    }
  });
  return total;
}
```

---

### Task B5: BullMQ Queue Setup

**Files:**
- Create: `backend/src/queue/queue.ts`
- Create: `backend/src/queue/worker.ts`

**Interfaces:**
- Consumes: Redis connection, all job processors
- Produces: Queue definitions, worker setup function

- [ ] **Create `backend/src/queue/queue.ts`**

```typescript
import { Queue } from 'bullmq';
import { redis } from '../config/redis';

export const downloadQueue = new Queue('download', { connection: redis });
export const transcribeQueue = new Queue('transcribe', { connection: redis });
export const analyzeQueue = new Queue('analyze', { connection: redis });
export const clipQueue = new Queue('clip', { connection: redis });
export const captionQueue = new Queue('caption', { connection: redis });
export const voiceoverQueue = new Queue('voiceover', { connection: redis });
export const exportQueue = new Queue('export', { connection: redis });

export const queues = {
  download: downloadQueue,
  transcribe: transcribeQueue,
  analyze: analyzeQueue,
  clip: clipQueue,
  caption: captionQueue,
  voiceover: voiceoverQueue,
  export: exportQueue,
};
```

- [ ] **Create `backend/src/queue/worker.ts`**

```typescript
import { Worker } from 'bullmq';
import { redis } from '../config/redis';
import { processDownload } from '../jobs/download.job';
import { processTranscribe } from '../jobs/transcribe.job';
import { processAnalyze } from '../jobs/analyze.job';
import { processClip } from '../jobs/clip.job';
import { processCaption } from '../jobs/caption.job';
import { processVoiceover } from '../jobs/voiceover.job';
import { processExport } from '../jobs/export.job';

export function setupWorkers(): void {
  new Worker('download', processDownload, {
    connection: redis,
    concurrency: 2,
  });

  new Worker('transcribe', processTranscribe, {
    connection: redis,
    concurrency: 1,
  });

  new Worker('analyze', processAnalyze, {
    connection: redis,
    concurrency: 3,
  });

  new Worker('clip', processClip, {
    connection: redis,
    concurrency: 4,
  });

  new Worker('caption', processCaption, {
    connection: redis,
    concurrency: 4,
  });

  new Worker('voiceover', processVoiceover, {
    connection: redis,
    concurrency: 2,
  });

  new Worker('export', processExport, {
    connection: redis,
    concurrency: 2,
  });

  console.log('BullMQ workers initialized');
}
```

---

### Task B6: Download & Transcribe Jobs

**Files:**
- Create: `backend/src/jobs/download.job.ts`
- Create: `backend/src/jobs/transcribe.job.ts`

**Interfaces:**
- Consumes: yt-dlp utils, FFmpeg utils, storage utils, BullMQ queues
- Produces: Job processors for download and transcribe

- [ ] **Create `backend/src/jobs/download.job.ts`**

```typescript
import { Job } from 'bullmq';
import { v4 as uuidv4 } from 'uuid';
import { Video } from '../models/Video';
import { Project } from '../models/Project';
import { JobModel } from '../models/Job';
import { downloadVideo, getVideoInfo } from '../utils/ytdlp';
import { extractAudio, getVideoMetadata } from '../utils/ffmpeg';
import { getFilePath, getUploadPath } from '../utils/storage';
import { transcribeQueue } from '../queue/queue';

export async function processDownload(job: Job): Promise<void> {
  const { projectId, url } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'download', projectId, status: 'active' });

  try {
    const project = await Project.findById(projectId);
    if (!project) throw new Error(`NOT_FOUND: Project ${projectId} not found`);

    project.status = 'processing';
    await project.save();

    const outputName = uuidv4();
    let videoPath: string;

    if (project.sourceType === 'url' && url) {
      const info = await getVideoInfo(url);
      project.metadata = {
        title: info.title,
        description: info.description,
        duration: info.duration,
        thumbnail: info.thumbnail,
        channel: info.channel,
        platform: info.platform,
      };
      await project.save();

      videoPath = await downloadVideo(url, outputName);
    } else {
      throw new Error('No URL provided for download job');
    }

    const metadata = await getVideoMetadata(videoPath);

    const audioPath = await extractAudio(videoPath, `${outputName}_audio`);

    const video = await Video.create({
      projectId,
      originalPath: videoPath,
      audioPath,
      format: videoPath.split('.').pop() || 'mp4',
      duration: metadata.duration,
      resolution: { width: metadata.width, height: metadata.height },
      fileSize: require('fs').statSync(videoPath).size,
      status: 'ready',
    });

    project.metadata.duration = metadata.duration;
    await project.save();

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });

    await transcribeQueue.add('transcribe', {
      projectId,
      videoId: video._id.toString(),
      audioPath: audioPath,
    });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    await Project.findByIdAndUpdate(projectId, { status: 'error', errorMessage: error.message });
    throw error;
  }
}
```

- [ ] **Create `backend/src/jobs/transcribe.job.ts`**

```typescript
import { Job } from 'bullmq';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import { transcribeAudio } from '../utils/whisper';
import { analyzeQueue } from '../queue/queue';

export async function processTranscribe(job: Job): Promise<void> {
  const { projectId, videoId, audioPath } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'transcribe', projectId, videoId, status: 'active' });

  try {
    const result = await transcribeAudio(audioPath, `transcript_${videoId}`);

    await Transcript.create({
      videoId,
      fullText: result.fullText,
      segments: result.segments,
      words: result.words,
      language: result.language,
      duration: result.segments.length > 0 ? result.segments[result.segments.length - 1].end : 0,
      status: 'ready',
    });

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });

    await analyzeQueue.add('analyze', {
      projectId,
      videoId,
    });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    throw error;
  }
}
```

---

### Task B7: Analyze Job

**Files:**
- Create: `backend/src/jobs/analyze.job.ts`
- Create: `backend/src/ai/client.ts`
- Create: `backend/src/ai/analyze.ts`

**Interfaces:**
- Consumes: Transcript model, AI client, BullMQ queues
- Produces: Analysis job processor, AI client setup, moment detection

- [ ] **Create `backend/src/ai/client.ts`**

```typescript
import OpenAI from 'openai';
import { env } from '../config/env';

let openaiInstance: OpenAI | null = null;

export function getAIClient(): OpenAI {
  if (!openaiInstance) {
    const apiKey = env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY not configured');
    }
    openaiInstance = new OpenAI({ apiKey });
  }
  return openaiInstance;
}

export async function callAI(prompt: string, systemPrompt: string = 'You are a helpful assistant.', format: 'json' | 'text' = 'text'): Promise<string> {
  const client = getAIClient();
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ],
    response_format: format === 'json' ? { type: 'json_object' } : undefined,
    temperature: 0.7,
    max_tokens: 2000,
  });

  return response.choices[0]?.message?.content || '';
}
```

- [ ] **Create `backend/src/ai/analyze.ts`**

```typescript
import { Transcript } from '../models/Transcript';
import { callAI } from './client';

const MOMENT_TYPES = ['curiosity', 'emotional', 'storytelling', 'shocking', 'contrarian', 'business', 'motivational', 'educational', 'funny', 'retention'];

const ANALYSIS_SYSTEM_PROMPT = `You are a viral content analyst. Analyze transcripts and detect the highest-engagement moments.
Return JSON with structure: { "moments": [{ "start": number, "end": number, "score": 0-100, "type": string, "reason": string }] }
Types: curiosity, emotional, storytelling, shocking, contrarian, business, motivational, educational, funny, retention
Score is engagement potential. Focus on hooks, peaks, and retention triggers.`;

export async function analyzeTranscript(videoId: string): Promise<{
  moments: any[];
  summary: string;
}> {
  const transcript = await Transcript.findOne({ videoId });
  if (!transcript) throw new Error(`NOT_FOUND: Transcript for video ${videoId} not found`);

  const text = transcript.fullText.slice(0, 15000);

  const result = await callAI(
    `Analyze this transcript and find the most engaging moments for short-form viral clips:\n\n${text}`,
    ANALYSIS_SYSTEM_PROMPT,
    'json'
  );

  const parsed = JSON.parse(result);

  const summaryResult = await callAI(
    `Summarize this transcript in 2-3 sentences:\n\n${text}`,
    'You are a content summarizer. Be concise and informative.',
    'text'
  );

  return {
    moments: (parsed.moments || []).filter((m: any) => m.start !== undefined && m.end !== undefined),
    summary: summaryResult,
  };
}
```

- [ ] **Create `backend/src/jobs/analyze.job.ts`**

```typescript
import { Job } from 'bullmq';
import { Analysis } from '../models/Analysis';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import { analyzeTranscript } from '../ai/analyze';
import { generateTitles } from '../ai/titles';
import { generateHashtags } from '../ai/hashtags';
import { generateDescriptions } from '../ai/descriptions';
import { analyzeCopyright } from '../ai/copyright';
import { clipQueue } from '../queue/queue';

export async function processAnalyze(job: Job): Promise<void> {
  const { projectId, videoId } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'analyze', projectId, videoId, status: 'active' });

  try {
    const { moments, summary } = await analyzeTranscript(videoId);

    const transcript = await Transcript.findOne({ videoId });
    const text = transcript?.fullText || '';

    const [titles, hashtags, descriptions] = await Promise.all([
      generateTitles(text, moments),
      generateHashtags(text, summary),
      generateDescriptions(text, summary),
    ]);

    const analysis = await Analysis.create({
      projectId,
      videoId,
      moments,
      titles,
      hashtags,
      descriptions,
      summary,
      status: 'ready',
    });

    await analyzeCopyright(projectId, videoId, text);

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });

    await clipQueue.add('clip', {
      projectId,
      videoId,
      moments: moments.slice(0, 5),
    });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    throw error;
  }
}
```

---

### Task B8: AI Services — Titles, Hashtags, Descriptions, Copyright

**Files:**
- Create: `backend/src/ai/titles.ts`
- Create: `backend/src/ai/hashtags.ts`
- Create: `backend/src/ai/descriptions.ts`
- Create: `backend/src/ai/copyright.ts`
- Create: `backend/src/ai/rewrite.ts`
- Create: `backend/src/ai/voiceover.ts`

**Interfaces:**
- Consumes: AI client, Transcript model
- Produces: Title generation, hashtag generation, description generation, copyright analysis, script rewrite, voiceover script generation

- [ ] **Create `backend/src/ai/titles.ts`**

```typescript
import { callAI } from './client';
import { Moment } from '../types';

const TITLE_PROMPT = `Generate 10 viral-worthy titles for this content. Each title must be:
- Under 80 characters
- Intriguing / clickable
- Suitable for YouTube Shorts / TikTok / Instagram Reels

Return JSON with structure: { "titles": [{ "text": string, "score": 0-100 }] }`;

export async function generateTitles(transcript: string, moments: Moment[]): Promise<{ text: string; score: number }[]> {
  const momentText = moments.map(m => `[${m.start}s-${m.end}s] (${m.type}, score:${m.score}) ${m.reason}`).join('\n');

  const result = await callAI(
    `Transcript excerpt: ${transcript.slice(0, 3000)}\n\nKey moments:\n${momentText}\n\nGenerate 10 viral titles.`,
    TITLE_PROMPT,
    'json'
  );

  const parsed = JSON.parse(result);
  return (parsed.titles || []).slice(0, 10);
}
```

- [ ] **Create `backend/src/ai/hashtags.ts`**

```typescript
import { callAI } from './client';

const HASHTAG_PROMPT = `Generate 20 hashtags for short-form video content, ranked by relevance from highest to lowest.
Include a mix of: broad trending tags, niche content tags, and platform-specific tags.

Return JSON with structure: { "hashtags": [{ "tag": string, "relevance": 1-100 }] }`;

export async function generateHashtags(transcript: string, summary: string): Promise<{ tag: string; relevance: number }[]> {
  const result = await callAI(
    `Content summary: ${summary}\n\nTranscript excerpt: ${transcript.slice(0, 2000)}\n\nGenerate 20 ranked hashtags.`,
    HASHTAG_PROMPT,
    'json'
  );

  const parsed = JSON.parse(result);
  return (parsed.hashtags || []).slice(0, 20);
}
```

- [ ] **Create `backend/src/ai/descriptions.ts`**

```typescript
import { callAI } from './client';
import { PlatformDescriptions } from '../types';

const DESC_SYSTEM_PROMPT = `Generate platform-optimized descriptions for YouTube, TikTok, and Instagram.
Each should be tailored to the platform's style and best practices.

Return JSON with structure: { "youtube": string, "tiktok": string, "instagram": string }`;

export async function generateDescriptions(transcript: string, summary: string): Promise<PlatformDescriptions> {
  const result = await callAI(
    `Content summary: ${summary}\n\nTranscript: ${transcript.slice(0, 2000)}\n\nGenerate platform descriptions.`,
    DESC_SYSTEM_PROMPT,
    'json'
  );

  const parsed = JSON.parse(result);
  return {
    youtube: parsed.youtube || '',
    tiktok: parsed.tiktok || '',
    instagram: parsed.instagram || '',
  };
}
```

- [ ] **Create `backend/src/ai/copyright.ts`**

```typescript
import { callAI } from './client';
import { Copyright } from '../models/Copyright';
import { Analysis } from '../models/Analysis';

const COPYRIGHT_SYSTEM_PROMPT = `Analyze this content for copyright risk. Classify the source type and assess risk.

Return JSON with structure:
{
  "sourceClassification": "original" | "podcast" | "interview" | "news" | "tv" | "movie" | "sports" | "anime" | "music" | "course" | "documentary",
  "riskScore": "low" | "medium" | "high",
  "riskReason": "string explaining why this risk level was assigned",
  "explanation": "detailed analysis of the content's nature"
}`;

const TRANSFORMATION_SYSTEM_PROMPT = `Analyze how transformative the clip creation process would be for this content. 
Calculate scores 0-100 for each dimension.

Return JSON with structure:
{
  "transformationScore": 0-100,
  "originalityScore": 0-100,
  "scores": {
    "reframing": 0-100,
    "captionChanges": 0-100,
    "narrationAdded": 0-100,
    "summaryAdded": 0-100,
    "visualChanges": 0-100,
    "voiceoverAdded": 0-100
  },
  "originalityLabel": "low" | "medium" | "high"
}`;

export async function analyzeCopyright(projectId: string, videoId: string, transcript: string): Promise<void> {
  const [riskResult, transformResult] = await Promise.all([
    callAI(transcript.slice(0, 3000), COPYRIGHT_SYSTEM_PROMPT, 'json'),
    callAI(transcript.slice(0, 3000), TRANSFORMATION_SYSTEM_PROMPT, 'json'),
  ]);

  const risk = JSON.parse(riskResult);
  const transform = JSON.parse(transformResult);

  await Copyright.create({
    projectId,
    videoId,
    sourceClassification: risk.sourceClassification || 'unknown',
    riskScore: risk.riskScore || 'medium',
    riskReason: risk.riskReason || 'Unable to determine risk level',
    transformationScore: transform.transformationScore || 0,
    originalityScore: transform.originalityScore || 0,
    analysisDetails: {
      riskExplanation: risk.explanation || '',
      transformationScores: transform.scores || {},
      originalityLabel: transform.originalityLabel || 'medium',
    },
  });
}
```

- [ ] **Create `backend/src/ai/rewrite.ts`**

```typescript
import { callAI } from './client';

const REWRITE_SYSTEM_PROMPT = `Rewrite this content for a short-form vertical video. Requirements:
- Preserve the original meaning
- Use completely different wording
- Simplify language for broad appeal
- Increase engagement and hook retention
- Maximum 120 words
- Suitable for voiceover narration
- Sound natural when spoken aloud`;

export async function rewriteScript(transcript: string): Promise<string> {
  const result = await callAI(
    `Rewrite this for a 60-second vertical video:\n\n${transcript.slice(0, 4000)}`,
    REWRITE_SYSTEM_PROMPT,
    'text'
  );

  return result.trim();
}
```

- [ ] **Create `backend/src/ai/voiceover.ts`**

```typescript
import { callAI } from './client';

const VOICEOVER_SYSTEM_PROMPT = `Create a voiceover script and scene suggestions for a short-form video.
The script should be timed and matched to visual scenes.

Return JSON with structure:
{
  "narrationScript": "full voiceover script text",
  "sections": [{ "startTime": number, "endTime": number, "text": string, "sceneSuggestion": string }],
  "estimatedDuration": number (seconds)
}`;

export async function generateVoiceover(transcript: string): Promise<{
  narrationScript: string;
  sections: { startTime: number; endTime: number; text: string; sceneSuggestion: string }[];
  estimatedDuration: number;
}> {
  const result = await callAI(
    `Create a voiceover script from this content:\n\n${transcript.slice(0, 4000)}`,
    VOICEOVER_SYSTEM_PROMPT,
    'json'
  );

  return JSON.parse(result);
}
```

---

### Task B9: Clip & Caption Jobs

**Files:**
- Create: `backend/src/jobs/clip.job.ts`
- Create: `backend/src/jobs/caption.job.ts`

**Interfaces:**
- Consumes: FFmpeg utils, storage utils, Video/Clip models
- Produces: Clip job processor, caption job processor

- [ ] **Create `backend/src/jobs/clip.job.ts`**

```typescript
import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Video } from '../models/Video';
import { Clip } from '../models/Clip';
import { Project } from '../models/Project';
import { JobModel } from '../models/Job';
import { createClip, reframeToVertical, getVideoMetadata } from '../utils/ffmpeg';
import { env } from '../config/env';
import { captionQueue } from '../queue/queue';

const CLIP_DURATIONS = [15, 30, 45, 60, 90];

export async function processClip(job: Job): Promise<void> {
  const { projectId, videoId, moments } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'clip', projectId, videoId, status: 'active' });

  try {
    const video = await Video.findById(videoId);
    if (!video) throw new Error(`NOT_FOUND: Video ${videoId} not found`);

    const outputDir = path.join(env.OUTPUT_DIR, `project_${projectId}`);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    let totalClips = 0;

    for (const moment of moments) {
      const momentDuration = moment.end - moment.start;

      for (const clipDuration of CLIP_DURATIONS) {
        if (clipDuration > momentDuration && clipDuration > 30) continue;

        const actualDuration = Math.min(clipDuration, momentDuration, 90);
        if (actualDuration < 10) continue;

        const clipId = uuidv4();
        const tempClipPath = path.join(outputDir, `temp_${clipId}.mp4`);
        const finalClipPath = path.join(outputDir, `clip_${clipId}.mp4`);

        await createClip(video.originalPath, moment.start, actualDuration, tempClipPath);

        await reframeToVertical(tempClipPath, finalClipPath);

        fs.unlinkSync(tempClipPath);

        const clipMetadata = await getVideoMetadata(finalClipPath);

        const clip = await Clip.create({
          projectId,
          videoId,
          startTime: moment.start,
          endTime: moment.start + actualDuration,
          duration: actualDuration,
          filePath: finalClipPath,
          format: 'mp4',
          resolution: { width: clipMetadata.width, height: clipMetadata.height },
          fileSize: fs.statSync(finalClipPath).size,
          status: 'ready',
          type: 'standard',
        });

        await captionQueue.add('caption', {
          projectId,
          videoId,
          clipId: clip._id.toString(),
          clipPath: finalClipPath,
          moment,
        });

        totalClips++;
      }
    }

    const project = await Project.findById(projectId);
    if (project) {
      const projectDir = path.join(env.OUTPUT_DIR, `project_${projectId}`);
      const dirSize = fs.readdirSync(projectDir).reduce((sum, f) => {
        try { return sum + fs.statSync(path.join(projectDir, f)).size; } catch { return sum; }
      }, 0);
      project.storageUsed = dirSize;
      await project.save();
    }

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    throw error;
  }
}
```

- [ ] **Create `backend/src/jobs/caption.job.ts`**

```typescript
import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import { addCaptions } from '../utils/ffmpeg';
import { env } from '../config/env';

export async function processCaption(job: Job): Promise<void> {
  const { projectId, videoId, clipId, clipPath, moment } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'caption', projectId, videoId, status: 'active' });

  try {
    const transcript = await Transcript.findOne({ videoId });
    if (!transcript) throw new Error(`NOT_FOUND: Transcript for video ${videoId} not found`);

    const relevantWords = transcript.words.filter(
      w => w.start >= moment.start && w.end <= moment.end
    );

    if (relevantWords.length === 0) {
      await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });
      return;
    }

    const srtPath = clipPath.replace('.mp4', '.srt');
    const srtContent = generateSRT(relevantWords);
    fs.writeFileSync(srtPath, srtContent);

    const captionedPath = clipPath.replace('.mp4', '_captioned.mp4');
    await addCaptions(clipPath, srtPath, captionedPath);

    fs.unlinkSync(srtPath);
    fs.unlinkSync(clipPath);
    fs.renameSync(captionedPath, clipPath);

    const clip = await Clip.findById(clipId);
    if (clip) {
      clip.captionStyle = 'tiktok';
      clip.fileSize = fs.statSync(clipPath).size;
      await clip.save();
    }

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    const clip = await Clip.findById(clipId);
    if (clip) clip.status = 'error';
    await clip?.save();
    throw error;
  }
}

function generateSRT(words: { start: number; end: number; word: string }[]): string {
  const maxCharsPerLine = 40;
  let lines: { start: number; end: number; text: string }[] = [];
  let currentLine = '';
  let lineStart = words[0]?.start || 0;

  for (const w of words) {
    const candidate = currentLine ? `${currentLine} ${w.word}` : w.word;
    if (candidate.length > maxCharsPerLine && currentLine) {
      lines.push({ start: lineStart, end: w.start, text: currentLine.trim() });
      currentLine = w.word;
      lineStart = w.start;
    } else {
      currentLine = candidate;
    }
  }
  if (currentLine.trim()) {
    lines.push({ start: lineStart, end: words[words.length - 1]?.end || lineStart, text: currentLine.trim() });
  }

  return lines.map((line, i) => {
    const num = i + 1;
    const start = formatSRTTime(line.start);
    const end = formatSRTTime(line.end);
    return `${num}\n${start} --> ${end}\n${line.text}\n\n`;
  }).join('');
}

function formatSRTTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const ms = Math.floor((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(Math.floor(s)).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}
```

---

### Task B10: Voiceover & Export Jobs

**Files:**
- Create: `backend/src/jobs/voiceover.job.ts`
- Create: `backend/src/jobs/export.job.ts`

**Interfaces:**
- Consumes: AI voiceover service, FFmpeg utils, storage utils
- Produces: Voiceover job processor, export/ZIP job processor

- [ ] **Create `backend/src/jobs/voiceover.job.ts`**

```typescript
import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Video } from '../models/Video';
import { Clip } from '../models/Clip';
import { Analysis } from '../models/Analysis';
import { JobModel } from '../models/Job';
import { rewriteScript } from '../ai/rewrite';
import { generateVoiceover } from '../ai/voiceover';
import { createClip, addCaptions } from '../utils/ffmpeg';
import { env } from '../config/env';

export async function processVoiceover(job: Job): Promise<void> {
  const { projectId, videoId, moments } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'voiceover', projectId, videoId, status: 'active' });

  try {
    const video = await Video.findById(videoId);
    const analysis = await Analysis.findOne({ videoId });
    if (!video || !analysis) throw new Error('Video or analysis not found');

    const transcript = analysis.summary || '';
    const rewritten = await rewriteScript(transcript);

    analysis.rewrittenScript = rewritten;
    await analysis.save();

    const voiceoverData = await generateVoiceover(rewritten);

    const outputDir = path.join(env.OUTPUT_DIR, `project_${projectId}`);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    for (const section of voiceoverData.sections.slice(0, 3)) {
      const clipId = uuidv4();
      const tempPath = path.join(outputDir, `temp_${clipId}.mp4`);
      const finalPath = path.join(outputDir, `clip_${clipId}.mp4`);

      const duration = section.endTime - section.startTime;
      await createClip(video.originalPath, section.startTime, Math.min(duration, 60), tempPath);

      const srtPath = tempPath.replace('.mp4', '.srt');
      fs.writeFileSync(srtPath, `1\n00:00:00,000 --> 00:00:${String(Math.floor(duration)).padStart(2, '0')},000\n${section.text}\n`);
      await addCaptions(tempPath, srtPath, finalPath);

      fs.unlinkSync(tempPath);
      fs.unlinkSync(srtPath);

      await Clip.create({
        projectId,
        videoId,
        startTime: section.startTime,
        endTime: section.endTime,
        duration: Math.min(duration, 60),
        filePath: finalPath,
        format: 'mp4',
        resolution: { width: 1080, height: 1920 },
        status: 'ready',
        type: 'transformed',
      });
    }

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    throw error;
  }
}
```

- [ ] **Create `backend/src/jobs/export.job.ts`**

```typescript
import { Job } from 'bullmq';
import path from 'path';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { Project } from '../models/Project';
import { JobModel } from '../models/Job';
import { createZipArchive } from '../utils/storage';
import { env } from '../config/env';

export async function processExport(job: Job): Promise<void> {
  const { projectId } = job.data;

  await JobModel.create({ jobId: job.id!, type: 'export', projectId, status: 'active' });

  try {
    const clips = await Clip.find({ projectId, status: 'ready' });

    const files = clips.map((clip, i) => ({
      name: `clip_${i + 1}_${clip.duration}s.mp4`,
      path: clip.filePath,
    }));

    const outputPath = path.join(env.OUTPUT_DIR, `project_${projectId}_export.zip`);
    await createZipArchive(files, outputPath);

    fs.writeFileSync(path.join(env.OUTPUT_DIR, `project_${projectId}_export_path.txt`), outputPath);

    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: job.id! }, { status: 'failed', error: error.message });
    throw error;
  }
}
```

---

### Task B11: API Routes & Controllers

**Files:**
- Create: `backend/src/controllers/project.controller.ts`
- Create: `backend/src/controllers/video.controller.ts`
- Create: `backend/src/controllers/transcript.controller.ts`
- Create: `backend/src/controllers/clip.controller.ts`
- Create: `backend/src/controllers/download.controller.ts`
- Create: `backend/src/controllers/analytics.controller.ts`
- Create: `backend/src/routes/projects.ts`
- Create: `backend/src/routes/videos.ts`
- Create: `backend/src/routes/transcripts.ts`
- Create: `backend/src/routes/clips.ts`
- Create: `backend/src/routes/download.ts`
- Create: `backend/src/routes/analytics.ts`

**Interfaces:**
- Consumes: All models, BullMQ queues, storage utils
- Produces: Complete API endpoints with validation

- [ ] **Create `backend/src/controllers/project.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { Project } from '../models/Project';
import { Video } from '../models/Video';
import { Clip } from '../models/Clip';
import { Analysis } from '../models/Analysis';
import { Copyright } from '../models/Copyright';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import fs from 'fs';

export async function createProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.create({
      sessionId: (req as any).sessionId,
      name: req.body.name || 'Untitled Project',
      sourceType: req.body.sourceType,
      sourceUrl: req.body.sourceUrl,
    });
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
}

export async function getProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const projects = await Project.find({ sessionId: (req as any).sessionId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(projects);
  } catch (error) {
    next(error);
  }
}

export async function getProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      sessionId: (req as any).sessionId,
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const [videos, clips, analysis, copyrightData, jobs] = await Promise.all([
      Video.find({ projectId: project._id }),
      Clip.find({ projectId: project._id }),
      Analysis.findOne({ projectId: project._id }),
      Copyright.findOne({ projectId: project._id }),
      JobModel.find({ projectId: project._id }).sort({ createdAt: -1 }),
    ]);

    res.json({
      project,
      videos,
      clips,
      analysis,
      copyright: copyrightData,
      jobs,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      sessionId: (req as any).sessionId,
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const videos = await Video.find({ projectId: project._id });
    for (const video of videos) {
      if (video.originalPath && fs.existsSync(video.originalPath)) fs.unlinkSync(video.originalPath);
      if (video.audioPath && fs.existsSync(video.audioPath)) fs.unlinkSync(video.audioPath);
    }
    await Video.deleteMany({ projectId: project._id });

    const clips = await Clip.find({ projectId: project._id });
    for (const clip of clips) {
      if (clip.filePath && fs.existsSync(clip.filePath)) fs.unlinkSync(clip.filePath);
    }
    await Clip.deleteMany({ projectId: project._id });

    await Analysis.deleteMany({ projectId: project._id });
    await Copyright.deleteMany({ projectId: project._id });
    await Transcript.deleteMany({ projectId: project._id });
    await JobModel.deleteMany({ projectId: project._id });

    res.json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create `backend/src/controllers/video.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Project } from '../models/Project';
import { Video } from '../models/Video';
import { downloadQueue } from '../queue/queue';
import { env } from '../config/env';
import { getVideoMetadata } from '../utils/ffmpeg';

export async function processVideoUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { url, name } = req.body;
    const sessionId = (req as any).sessionId;

    const project = await Project.create({
      sessionId,
      name: name || 'New Project',
      sourceType: 'url',
      sourceUrl: url,
    });

    await downloadQueue.add('download', { projectId: project._id.toString(), url });

    res.status(202).json({ projectId: project._id, status: 'queued' });
  } catch (error) {
    next(error);
  }
}

export async function uploadVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    const sessionId = (req as any).sessionId;

    const project = await Project.create({
      sessionId,
      name: file.originalname.replace(/\.[^/.]+$/, ''),
      sourceType: 'upload',
    });

    const uploadDir = env.UPLOAD_DIR;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const ext = path.extname(file.originalname);
    const filename = `upload_${uuidv4()}${ext}`;
    const destPath = path.join(uploadDir, filename);
    fs.writeFileSync(destPath, file.buffer);

    const metadata = await getVideoMetadata(destPath);

    const video = await Video.create({
      projectId: project._id,
      originalPath: destPath,
      format: ext.replace('.', ''),
      duration: metadata.duration,
      resolution: { width: metadata.width, height: metadata.height },
      fileSize: file.size,
      status: 'ready',
    });

    project.metadata = { duration: metadata.duration, title: file.originalname };
    await project.save();

    const { transcribeQueue } = require('../queue/queue');
    const audioPath = destPath.replace(ext, '.wav');
    await transcribeQueue.add('transcribe', {
      projectId: project._id.toString(),
      videoId: video._id.toString(),
      audioPath,
    });

    res.status(202).json({ projectId: project._id, videoId: video._id, status: 'queued' });
  } catch (error) {
    next(error);
  }
}

export async function getVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video not found' });
      return;
    }
    res.json(video);
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create `backend/src/controllers/transcript.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { Transcript } from '../models/Transcript';

export async function getTranscript(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const transcript = await Transcript.findOne({ videoId: req.params.videoId });
    if (!transcript) {
      res.status(404).json({ error: 'Transcript not found' });
      return;
    }
    res.json(transcript);
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create `backend/src/controllers/clip.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { Clip } from '../models/Clip';

export async function getClips(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filter: any = {};
    if (req.query.projectId) filter.projectId = req.query.projectId;
    if (req.query.type) filter.type = req.query.type;

    const clips = await Clip.find(filter).sort({ createdAt: -1 });
    res.json(clips);
  } catch (error) {
    next(error);
  }
}

export async function getClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) {
      res.status(404).json({ error: 'Clip not found' });
      return;
    }
    res.json(clip);
  } catch (error) {
    next(error);
  }
}

export async function deleteClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findByIdAndDelete(req.params.id);
    if (!clip) {
      res.status(404).json({ error: 'Clip not found' });
      return;
    }
    if (clip.filePath && require('fs').existsSync(clip.filePath)) {
      require('fs').unlinkSync(clip.filePath);
    }
    res.json({ message: 'Clip deleted' });
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create `backend/src/controllers/download.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { createZipArchive } from '../utils/storage';
import { env } from '../config/env';

export async function downloadClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip || !fs.existsSync(clip.filePath)) {
      res.status(404).json({ error: 'Clip file not found' });
      return;
    }

    const filename = `clip_${clip.duration}s.mp4`;
    res.download(clip.filePath, filename);
  } catch (error) {
    next(error);
  }
}

export async function downloadAllClips(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clips = await Clip.find({ projectId: req.params.projectId, status: 'ready' });

    if (clips.length === 0) {
      res.status(404).json({ error: 'No clips to download' });
      return;
    }

    const files = clips.map((clip, i) => ({
      name: `clip_${i + 1}_${clip.duration}s.mp4`,
      path: clip.filePath,
    }));

    const zipPath = path.join(env.OUTPUT_DIR, `export_${req.params.projectId}.zip`);
    await createZipArchive(files, zipPath);

    res.download(zipPath, `viralclips_${req.params.projectId}.zip`, () => {
      fs.unlinkSync(zipPath);
    });
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create `backend/src/controllers/analytics.controller.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';

export async function trackEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { action, metadata } = req.body;
    const sessionId = (req as any).sessionId;

    // In production, log to a proper analytics system
    console.log(`[Analytics] ${sessionId}: ${action}`, metadata);

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}
```

- [ ] **Create routes files** — each simple Express Router that maps to controller functions:

```typescript
// routes/projects.ts
import { Router } from 'express';
import { createProject, getProjects, getProject, deleteProject } from '../controllers/project.controller';
import { z } from 'zod';
import { validate } from '../middleware/validate';

const router = Router();
const createProjectSchema = z.object({
  name: z.string().optional(),
  sourceType: z.enum(['url', 'upload']),
  sourceUrl: z.string().url().optional(),
});

router.post('/', validate(createProjectSchema), createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.delete('/:id', deleteProject);

export default router;
```

```typescript
// routes/videos.ts
import { Router } from 'express';
import multer from 'multer';
import { processVideoUrl, uploadVideo, getVideo } from '../controllers/video.controller';
import { validate } from '../middleware/validate';
import { uploadLimiter } from '../middleware/rateLimiter';
import { z } from 'zod';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

const processUrlSchema = z.object({
  url: z.string().url(),
  name: z.string().optional(),
});

router.post('/process', validate(processUrlSchema), processVideoUrl);
router.post('/upload', uploadLimiter, upload.single('file'), uploadVideo);
router.get('/:id', getVideo);

export default router;
```

```typescript
// routes/transcripts.ts
import { Router } from 'express';
import { getTranscript } from '../controllers/transcript.controller';

const router = Router();
router.get('/:videoId', getTranscript);

export default router;
```

```typescript
// routes/clips.ts
import { Router } from 'express';
import { getClips, getClip, deleteClip } from '../controllers/clip.controller';

const router = Router();
router.get('/', getClips);
router.get('/:id', getClip);
router.delete('/:id', deleteClip);

export default router;
```

```typescript
// routes/download.ts
import { Router } from 'express';
import { downloadClip, downloadAllClips } from '../controllers/download.controller';

const router = Router();
router.get('/clip/:id', downloadClip);
router.get('/project/:projectId', downloadAllClips);

export default router;
```

```typescript
// routes/analytics.ts
import { Router } from 'express';
import { trackEvent } from '../controllers/analytics.controller';

const router = Router();
router.post('/event', trackEvent);

export default router;
```

---

## Plan 2: Frontend

### Task F1: Project Scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`

- [ ] **Create `frontend/package.json`**

```json
{
  "name": "viralclip-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0",
    "@tanstack/react-query": "^5.13.4",
    "zustand": "^4.4.7",
    "framer-motion": "^10.16.16",
    "axios": "^1.6.2",
    "lucide-react": "^0.299.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-progress": "^1.0.3",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-tooltip": "^1.0.7",
    "react-dropzone": "^14.2.3"
  },
  "devDependencies": {
    "@types/react": "^18.2.45",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.3",
    "vite": "^5.0.10"
  }
}
```

- [ ] **Create `frontend/vite.config.ts`**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
```

- [ ] **Create `frontend/tailwind.config.js`**

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        viral: {
          50: '#f0f4ff',
          100: '#dbe4ff',
          200: '#bac8ff',
          300: '#91a7ff',
          400: '#748ffc',
          500: '#5c7cfa',
          600: '#4c6ef5',
          700: '#4263eb',
          800: '#3b5bdb',
          900: '#364fc7',
        },
        glass: {
          light: 'rgba(255, 255, 255, 0.05)',
          medium: 'rgba(255, 255, 255, 0.1)',
          heavy: 'rgba(255, 255, 255, 0.15)',
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
```

- [ ] **Create `frontend/postcss.config.js`**

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Create `frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ViralClip AI</title>
  </head>
  <body class="bg-gray-950 text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Create `frontend/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  * {
    @apply border-gray-800;
  }
  body {
    @apply bg-gray-950 text-gray-100 antialiased;
  }
}

@layer components {
  .glass {
    @apply bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl;
  }
  .glass-hover {
    @apply hover:bg-white/10 transition-all duration-300;
  }
  .gradient-text {
    @apply bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent;
  }
  .gradient-border {
    @apply border border-transparent bg-gradient-to-r from-cyan-500 to-purple-500;
    -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
    mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
  }
}

/* Scrollbar */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
```

- [ ] **Create `frontend/src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30000 },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);
```

---

### Task F2: Library Files — API Client, Session, Utils

**Files:**
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/lib/session.ts`
- Create: `frontend/src/lib/utils.ts`
- Create: `frontend/src/types/index.ts`
- Create: `frontend/src/store/app.store.ts`

- [ ] **Create `frontend/src/lib/session.ts`**

```typescript
import { v4 as uuidv4 } from 'uuid';

const SESSION_KEY = 'viralclip_session_id';

export function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}
```

- [ ] **Create `frontend/src/lib/api.ts`**

```typescript
import axios from 'axios';
import { getSessionId } from './session';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  config.headers['x-session-id'] = getSessionId();
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

export default api;
```

- [ ] **Create `frontend/src/lib/utils.ts`**

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'ready': return 'text-green-400';
    case 'processing': return 'text-yellow-400';
    case 'error': return 'text-red-400';
    default: return 'text-gray-400';
  }
}

export function getRiskColor(risk: string): string {
  switch (risk) {
    case 'low': return 'text-green-400 bg-green-500/10';
    case 'medium': return 'text-yellow-400 bg-yellow-500/10';
    case 'high': return 'text-red-400 bg-red-500/10';
    default: return 'text-gray-400 bg-gray-500/10';
  }
}
```

- [ ] **Create `frontend/src/types/index.ts`**

```typescript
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
```

- [ ] **Create `frontend/src/store/app.store.ts`**

```typescript
import { create } from 'zustand';

interface AppState {
  sidebarOpen: boolean;
  selectedClipId: string | null;
  activeTab: string;
  setSidebarOpen: (open: boolean) => void;
  setSelectedClipId: (id: string | null) => void;
  setActiveTab: (tab: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: true,
  selectedClipId: null,
  activeTab: 'overview',
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSelectedClipId: (id) => set({ selectedClipId: id }),
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
```

---

### Task F3: React Query Hooks

**Files:**
- Create: `frontend/src/hooks/useProjects.ts`
- Create: `frontend/src/hooks/useVideo.ts`
- Create: `frontend/src/hooks/useTranscript.ts`
- Create: `frontend/src/hooks/useClips.ts`
- Create: `frontend/src/hooks/useAnalysis.ts`

- [ ] **Create `frontend/src/hooks/useProjects.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { Project, ProjectDetail } from '../types';

export function useProjects() {
  return useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then(r => r.data),
  });
}

export function useProject(id: string | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then(r => r.data),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.project.status === 'processing') return 3000;
      return false;
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}
```

- [ ] **Create `frontend/src/hooks/useVideo.ts`**

```typescript
import { useMutation } from '@tanstack/react-query';
import api from '../lib/api';

export function useProcessUrl() {
  return useMutation({
    mutationFn: (data: { url: string; name?: string }) =>
      api.post('/videos/process', data).then(r => r.data),
  });
}

export function useUploadVideo() {
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post('/videos/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then(r => r.data);
    },
  });
}
```

- [ ] **Create `frontend/src/hooks/useTranscript.ts`**

```typescript
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Transcript } from '../types';

export function useTranscript(videoId: string | undefined) {
  return useQuery<Transcript>({
    queryKey: ['transcript', videoId],
    queryFn: () => api.get(`/transcripts/${videoId}`).then(r => r.data),
    enabled: !!videoId,
  });
}
```

- [ ] **Create `frontend/src/hooks/useClips.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { Clip } from '../types';

export function useClips(projectId: string | undefined) {
  return useQuery<Clip[]>({
    queryKey: ['clips', projectId],
    queryFn: () => api.get(`/clips?projectId=${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });
}

export function useDeleteClip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/clips/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clips'] }),
  });
}

export function useDownloadClip() {
  return useMutation({
    mutationFn: (id: string) => api.get(`/download/clip/${id}`, { responseType: 'blob' }).then(r => {
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `clip.mp4`;
      a.click();
      window.URL.revokeObjectURL(url);
    }),
  });
}
```

- [ ] **Create `frontend/src/hooks/useAnalysis.ts`**

```typescript
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Analysis, Copyright } from '../types';

export function useAnalysis(projectId: string | undefined) {
  return useQuery<Analysis>({
    queryKey: ['analysis', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then(r => r.data.analysis),
    enabled: !!projectId,
  });
}

export function useCopyright(projectId: string | undefined) {
  return useQuery<Copyright>({
    queryKey: ['copyright', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then(r => r.data.copyright),
    enabled: !!projectId,
  });
}
```

---

### Task F4: Shadcn UI Components

**Files:**
- Create: `frontend/src/components/ui/button.tsx`
- Create: `frontend/src/components/ui/card.tsx`
- Create: `frontend/src/components/ui/input.tsx`
- Create: `frontend/src/components/ui/badge.tsx`
- Create: `frontend/src/components/ui/progress.tsx`
- Create: `frontend/src/components/ui/tabs.tsx`
- Create: `frontend/src/components/ui/dialog.tsx`
- Create: `frontend/src/components/ui/toast.tsx`

Each follows the standard Shadcn pattern with `cn()` for class merging. These are lightweight primitives. Example for button:

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gray-400 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow hover:opacity-90',
        destructive: 'bg-red-500 text-white hover:bg-red-600',
        outline: 'border border-gray-700 bg-transparent hover:bg-white/5',
        secondary: 'bg-white/10 text-white hover:bg-white/20',
        ghost: 'hover:bg-white/5',
        link: 'text-cyan-400 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  )
);
Button.displayName = 'Button';

export { Button, buttonVariants };
```

Create similar concise Shadcn-style components for Card, Input, Badge, Progress, Tabs (using @radix-ui/react-tabs), Dialog, and a toast/notification system.

---

### Task F5: Layout Components

**Files:**
- Create: `frontend/src/components/layout/AppShell.tsx`
- Create: `frontend/src/components/layout/Header.tsx`
- Create: `frontend/src/components/layout/Sidebar.tsx`

- [ ] **Create `AppShell.tsx`** — wraps pages with Header + main content area, dark glassmorphism styling
- [ ] **Create `Header.tsx`** — ViralClip AI logo, navigation links (Home, Dashboard), session indicator
- [ ] **Create `Sidebar.tsx`** — project navigation, quick links, app info

---

### Task F6: Pages — HomePage

**Files:**
- Create: `frontend/src/pages/HomePage.tsx`
- Create: `frontend/src/components/upload/UrlInput.tsx`
- Create: `frontend/src/components/upload/FileDropzone.tsx`

- [ ] **Create `HomePage.tsx`** — Hero section with gradient text, supported sources grid, URL input, upload dropzone, how-it-works steps
- [ ] **Create `UrlInput.tsx`** — Paste URL input with validation, source type detection
- [ ] **Create `FileDropzone.tsx`** — react-dropzone with drag/drop, file type validation, size limit display

Key components:

```tsx
// HomePage.tsx structure
export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-6xl font-bold mb-6">
            Turn Any Video Into{' '}
            <span className="gradient-text">Viral Shorts</span>
          </h1>
          <p className="text-xl text-gray-400 mb-12">
            AI-powered clip generation, captions, and optimization for YouTube Shorts, TikTok, and Reels
          </p>
          {/* URL Input */}
          <UrlInput />
          {/* OR divider */}
          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-gray-800" />
            <span className="text-gray-500">OR</span>
            <div className="flex-1 h-px bg-gray-800" />
          </div>
          {/* Upload */}
          <FileDropzone />
        </div>
      </section>

      {/* Supported Sources */}
      <section className="py-16 px-4">
        {/* grid of source cards */}
      </section>

      {/* How it Works */}
      <section className="py-16 px-4">
        {/* step-by-step */}
      </section>
    </div>
  );
}
```

---

### Task F7: Pages — Dashboard

**Files:**
- Create: `frontend/src/pages/Dashboard.tsx`
- Create: `frontend/src/components/dashboard/StatsCards.tsx`
- Create: `frontend/src/components/dashboard/RecentProjects.tsx`
- Create: `frontend/src/components/dashboard/StorageGauge.tsx`

- [ ] **Create `Dashboard.tsx`** — Stats cards row, recent projects list, storage usage gauge
- [ ] **Create `StatsCards.tsx`** — 4 glass cards: Total Projects, Total Videos, Total Clips, Storage Used
- [ ] **Create `RecentProjects.tsx`** — List of projects with status badges, click to navigate to project page
- [ ] **Create `StorageGauge.tsx`** — Circular or bar gauge showing storage usage

---

### Task F8: Pages — ProjectPage

**Files:**
- Create: `frontend/src/pages/ProjectPage.tsx`
- Create: `frontend/src/components/project/ProjectHeader.tsx`
- Create: `frontend/src/components/project/StatusTracker.tsx`
- Create: `frontend/src/components/project/VideoPreview.tsx`

- [ ] **Create `ProjectPage.tsx`** — Main project workspace with tabbed interface: Overview, Transcript, Clips, AI Suggestions, Copyright, Transform
- [ ] **Create `ProjectHeader.tsx`** — Project name, status badge, duration, delete button
- [ ] **Create `StatusTracker.tsx`** — Step-by-step processing pipeline with animated progress
- [ ] **Create `VideoPreview.tsx`** — HTML5 video player with controls

---

### Task F9: Transcript & Moments Components

**Files:**
- Create: `frontend/src/components/transcript/TranscriptViewer.tsx`
- Create: `frontend/src/components/analysis/MomentsTimeline.tsx`
- Create: `frontend/src/components/analysis/MomentCard.tsx`

- [ ] **Create `TranscriptViewer.tsx`** — Scrollable transcript with speaker labels, clickable timestamps, search
- [ ] **Create `MomentsTimeline.tsx`** — Horizontal timeline showing detected moments, scored and color-coded
- [ ] **Create `MomentCard.tsx`** — Individual moment display with type badge, score, reason, action buttons

---

### Task F10: Clip Components

**Files:**
- Create: `frontend/src/components/clips/ClipGrid.tsx`
- Create: `frontend/src/components/clips/ClipCard.tsx`
- Create: `frontend/src/components/clips/ClipPlayer.tsx`

- [ ] **Create `ClipGrid.tsx`** — Grid layout of generated clips with filter by type
- [ ] **Create `ClipCard.tsx`** — Thumbnail, duration badge, download button, caption style selector
- [ ] **Create `ClipPlayer.tsx`** — Inline video player for clip preview

---

### Task F11: AI Suggestions Components

**Files:**
- Create: `frontend/src/components/titles/TitleSuggestions.tsx`
- Create: `frontend/src/components/titles/HashtagCloud.tsx`
- Create: `frontend/src/components/captions/CaptionStylePicker.tsx`

- [ ] **Create `TitleSuggestions.tsx`** — List of 10 AI-generated titles with copy buttons
- [ ] **Create `HashtagCloud.tsx`** — Tag cloud of 20 hashtags, click to copy
- [ ] **Create `CaptionStylePicker.tsx`** — Tabs for TikTok/Instagram/Shorts styles with preview

---

### Task F12: Copyright & Transform Components

**Files:**
- Create: `frontend/src/components/copyright/RiskAnalysis.tsx`
- Create: `frontend/src/components/copyright/TransformationScore.tsx`
- Create: `frontend/src/components/transform/TransformPanel.tsx`

- [ ] **Create `RiskAnalysis.tsx`** — Risk badge, source classification, risk explanation
- [ ] **Create `TransformationScore.tsx`** — Progress bar for transformation score + originality score with labels
- [ ] **Create `TransformPanel.tsx`** — Summary display, rewritten script, voiceover controls, transformed clips section

---

### Task F13: App Router Setup

- [ ] **Update `frontend/src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import HomePage from './pages/HomePage';
import Dashboard from './pages/Dashboard';
import ProjectPage from './pages/ProjectPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
```

---

## Plan 3: Docker & Deployment

### Task D1: Docker Configuration

**Files:**
- Create: `backend/Dockerfile`
- Create: `frontend/Dockerfile`
- Create: `docker-compose.yml`
- Create: `.env.example`
- Create: `.dockerignore`

- [ ] **Create `backend/Dockerfile`**

```dockerfile
FROM node:20-alpine
RUN apk add --no-cache ffmpeg yt-dlp python3 py3-pip
RUN pip3 install whisperx
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

- [ ] **Create `frontend/Dockerfile`**

```dockerfile
FROM node:20-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

- [ ] **Create `docker-compose.yml`**

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    volumes:
      - mongo_data:/data/db
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped

  backend:
    build: ./backend
    ports:
      - "4000:4000"
    environment:
      - PORT=4000
      - MONGODB_URI=mongodb://mongodb:27017/viralclip
      - REDIS_URI=redis://redis:6379
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - DEEPSEEK_API_KEY=${DEEPSEEK_API_KEY}
      - NODE_ENV=production
    volumes:
      - uploads:/app/uploads
      - outputs:/app/outputs
    depends_on:
      - mongodb
      - redis
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  mongo_data:
  redis_data:
  uploads:
  outputs:
```

- [ ] **Create `.env.example`** at project root:

```
OPENAI_API_KEY=sk-your-key-here
DEEPSEEK_API_KEY=sk-your-key-here
```

---

## File Summary

**Backend (30+ files):**
- config/ (3 files): env, database, redis
- middleware/ (4 files): errorHandler, session, validate, rateLimiter
- models/ (7 files): Project, Video, Transcript, Clip, Analysis, Copyright, Job
- routes/ (6 files): projects, videos, transcripts, clips, download, analytics
- controllers/ (6 files): one per route
- jobs/ (6 files): download, transcribe, analyze, clip, caption, voiceover, export
- queue/ (2 files): queue, worker
- ai/ (7 files): client, analyze, titles, hashtags, descriptions, copyright, rewrite, voiceover
- utils/ (4 files): ffmpeg, ytdlp, whisper, storage
- types/ (1 file): index
- app.ts + server.ts

**Frontend (30+ files):**
- lib/ (3 files): api, session, utils
- types/ (1 file): index
- store/ (1 file): app.store
- hooks/ (5 files): useProjects, useVideo, useTranscript, useClips, useAnalysis
- components/ui/ (8 files): button, card, input, badge, progress, tabs, dialog, toast
- components/layout/ (3 files): AppShell, Header, Sidebar
- components/upload/ (2 files): UrlInput, FileDropzone
- components/dashboard/ (3 files): StatsCards, RecentProjects, StorageGauge
- components/project/ (3 files): ProjectHeader, StatusTracker, VideoPreview
- components/transcript/ (1 file): TranscriptViewer
- components/analysis/ (2 files): MomentsTimeline, MomentCard
- components/clips/ (3 files): ClipGrid, ClipCard, ClipPlayer
- components/titles/ (2 files): TitleSuggestions, HashtagCloud
- components/captions/ (1 file): CaptionStylePicker
- components/copyright/ (2 files): RiskAnalysis, TransformationScore
- components/transform/ (1 file): TransformPanel
- pages/ (3 files): HomePage, Dashboard, ProjectPage
- App.tsx + main.tsx + index.css + config files

**Docker (4 files):**
- backend/Dockerfile
- frontend/Dockerfile
- docker-compose.yml
- .env.example
