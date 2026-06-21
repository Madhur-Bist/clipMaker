# ViralClip AI — Design Specification

## Overview

ViralClip AI is a browser-based SaaS application that lets users paste video URLs or upload local files to automatically generate short-form vertical clips with captions, AI titles, hashtags, copyright risk analysis, and transform-mode content (summaries, voiceovers, rewritten scripts).

No authentication required. Session-based identity via localStorage UUID.

## Architecture

Monolithic Express API backend with BullMQ job queue (Redis). React SPA frontend. All in Docker Compose.

## Folder Structure

```
clipMaker/
├── backend/
│   ├── src/
│   │   ├── config/           # database.ts, redis.ts, env.ts
│   │   ├── middleware/       # errorHandler, validate, rateLimiter, session
│   │   ├── models/           # Project, Video, Transcript, Clip, Analysis, Copyright, Job
│   │   ├── routes/           # projects, videos, transcripts, clips, download, analytics
│   │   ├── controllers/      # Thin request handlers
│   │   ├── services/         # Business logic (project, video, transcript, clip, download, analytics)
│   │   ├── queue/            # BullMQ queue.ts + worker.ts
│   │   ├── jobs/             # download, transcribe, analyze, clip, caption, voiceover, export
│   │   ├── ai/               # OpenAI + DeepSeek clients, prompts for analysis/titles/hashtags/rewrite/copyright
│   │   ├── utils/            # ffmpeg.ts, ytdlp.ts, whisper.ts
│   │   ├── types/            # Shared TypeScript types
│   │   ├── app.ts
│   │   └── server.ts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # ui/, layout/, dashboard/, project/, transcript/, clips/, analysis/, captions/, titles/, copyright/, upload/, transform/
│   │   ├── pages/            # HomePage, Dashboard, ProjectPage, NotFound
│   │   ├── hooks/            # React Query hooks (useProjects, useVideo, useTranscript, useClips, useAnalysis)
│   │   ├── store/            # Zustand app.store.ts
│   │   ├── lib/              # api.ts, session.ts, utils.ts
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── .env.example
```

## Database Collections (MongoDB / Mongoose)

### Project
- `sessionId: string` (indexed) — browser UUID for ownership
- `name: string`
- `status: enum` — processing | ready | error
- `sourceType: enum` — url | upload
- `sourceUrl: string?`
- `metadata: { title?, description?, duration?, thumbnail?, channel?, platform? }`
- `storageUsed: number`
- `errorMessage: string?`
- `createdAt: Date`
- `updatedAt: Date`

### Video
- `projectId: ObjectId` (ref: Project)
- `originalPath: string` — local path to original download/upload
- `audioPath: string?` — extracted audio
- `format: string`
- `duration: number` (seconds)
- `resolution: { width, height }?`
- `fileSize: number`
- `status: enum` — downloading | processing | ready | error
- `metadata: object`
- `createdAt: Date`

### Transcript
- `videoId: ObjectId` (ref: Video)
- `fullText: string`
- `segments: [{ start, end, text, speaker?, confidence }]`
- `words: [{ start, end, word, confidence }]`
- `language: string`
- `duration: number`
- `status: enum` — processing | ready | error
- `createdAt: Date`

### Clip
- `projectId: ObjectId` (ref: Project)
- `videoId: ObjectId` (ref: Video)
- `startTime: number`
- `endTime: number`
- `duration: number`
- `filePath: string`
- `thumbnailPath: string?`
- `format: string`
- `resolution: { width, height }`
- `fileSize: number?`
- `status: enum` — processing | ready | error
- `type: enum` — standard | transformed
- `captionStyle: string?`
- `createdAt: Date`

### Analysis
- `projectId: ObjectId` (ref: Project)
- `videoId: ObjectId` (ref: Video)
- `moments: [{ start, end, score, type, reason }]`
  - types: curiosity | emotional | storytelling | shocking | contrarian | business | motivational | educational | funny | retention
- `titles: [{ text, score }]` — top 10 viral titles per clip
- `hashtags: [{ tag, relevance }]` — top 20 ranked
- `descriptions: { youtube?, tiktok?, instagram? }`
- `summary: string?` — AI summary (transform mode)
- `rewrittenScript: string?` — AI rewrite (transform mode)
- `status: enum` — processing | ready | error
- `createdAt: Date`

### Copyright
- `projectId: ObjectId` (ref: Project)
- `videoId: ObjectId` (ref: Video)
- `sourceClassification: string` — podcast | interview | news | tv | movie | sports | anime | music | course | documentary | original
- `riskScore: enum` — low | medium | high
- `riskReason: string`
- `transformationScore: number` — 0-100
  - Components: reframing%, captionChanges%, narrationAdded%, summaryAdded%, visualChanges%, voiceoverAdded%
- `originalityScore: number` — 0-100
- `analysisDetails: object`
- `createdAt: Date`

### Job
- `jobId: string` — BullMQ job ID
- `type: string` — download | transcribe | analyze | clip | caption | voiceover | export
- `projectId: ObjectId`
- `videoId: ObjectId?`
- `status: enum` — active | completed | failed | delayed
- `progress: number` — 0-100
- `error: string?`
- `createdAt: Date`
- `completedAt: Date?`

### Analytics
- `sessionId: string`
- `action: string`
- `metadata: object`
- `timestamp: Date`

## API Endpoints

### Projects
- `POST /api/projects` — create project
- `GET /api/projects` — list projects (filtered by sessionId)
- `GET /api/projects/:id` — get project with status + related data
- `DELETE /api/projects/:id` — delete project + all assets

### Videos
- `POST /api/videos/process` — submit URL for processing (creates project if needed)
- `POST /api/videos/upload` — multipart upload local file
- `GET /api/videos/:id` — get video details

### Transcripts
- `GET /api/transcripts/:videoId` — get transcript with segments

### Clips
- `GET /api/clips?projectId=:id` — list clips for project
- `GET /api/clips/:id` — single clip
- `DELETE /api/clips/:id` — delete clip file

### Download
- `GET /api/download/clip/:id` — stream single clip file
- `GET /api/download/project/:id` — stream all clips as ZIP

### Analytics
- `POST /api/analytics/event` — track event

## Queue Architecture (BullMQ)

7 queues in Redis:

| Queue | Concurrency | Description |
|-------|-------------|-------------|
| download | 2 | yt-dlp download + FFmpeg audio extraction |
| transcribe | 1 | WhisperX transcription |
| analyze | 3 | AI content analysis + title/hashtag/description generation |
| clip | 4 | FFmpeg clipping + vertical reframing (9:16) |
| caption | 4 | Caption overlay rendering per clip |
| voiceover | 2 | AI voiceover generation for transform mode |
| export | 2 | ZIP packaging |

Each job enqueues the next on completion. 3 retry attempts with exponential backoff.

## Video Processing Pipeline

1. **Download** — yt-dlp downloads video + metadata. FFmpeg extracts audio to WAV.
2. **Transcribe** — WhisperX processes audio → full transcript + word timestamps + speaker diarization.
3. **Analyze** — AI analyzes transcript for engaging moments (curiosity hooks, emotional peaks, etc.). Returns scored moments. Also generates viral titles, hashtags, platform descriptions.
4. **Clip** — For each top moment, FFmpeg creates clips at 15/30/45/60/90s durations. Face detection centers active speaker. Output: 1080x1920 9:16 vertical.
5. **Caption** — For each clip, renders TikTok/Instagram/Shorts-style captions (word-by-word, animated, keyword-highlighted).
6. **Voiceover** (optional transform mode) — AI rewrites script → TTS voiceover → synced with visuals.
7. **Export** — ZIP all clips for download.

## AI Services

- **OpenAI** — primary LLM for moment analysis, title generation, hashtags, descriptions, rewrite
- **DeepSeek** — fallback/alternative LLM for same tasks
- **Prompts are structured** — return JSON for analysis, plain text for descriptions
- **Copyright analysis** — classifies source, calculates transformation & originality scores
- **Transformation score** — weighted: reframing 20%, caption changes 20%, narration added 20%, summary added 15%, visual changes 15%, voiceover added 10%

## Frontend Pages

### HomePage
- Hero section with headline + subtitle
- URL paste input with "Go" button
- File upload dropzone (MP4, MOV, AVI, WebM)
- Supported sources list
- How-it-works steps

### Dashboard
- Stats cards: Total Projects, Total Videos, Total Clips, Storage Used
- Recent Projects list with status indicators
- Storage usage gauge

### ProjectPage
- Video preview player (original + clips)
- Processing status tracker (step-by-step progress)
- Transcript viewer with speaker labels + clickable timestamps
- Detected moments timeline (scored, color-coded)
- Generated clips grid (thumbnail, duration, download per clip, download all)
- AI Suggestions panel (titles, hashtags, descriptions)
- Copyright risk analysis card (risk badge, transformation score bar, originality score)
- Transform mode panel (summary, rewritten script, voiceover controls)
- Caption style picker with live preview

## Design Language

- Dark theme with glassmorphism (backdrop-blur, semi-transparent backgrounds)
- Accent: vibrant gradient (cyan → purple)
- Professional, modern SaaS feel
- Responsive: desktop-first, mobile-friendly
- Framer Motion for micro-interactions and page transitions

## Tech Stack

- **Frontend:** React + Vite + TypeScript + TailwindCSS + Shadcn UI + React Query + Zustand + Framer Motion
- **Backend:** Node.js + Express + TypeScript + Mongoose + BullMQ
- **Storage:** Local filesystem (swappable to S3/R2)
- **Infrastructure:** Docker + Docker Compose (MongoDB + Redis + Backend + Frontend)

## Design Decisions

- **No auth** — lowers friction. Session-based identity via localStorage UUID.
- **Monolithic backend** — simpler deploy, one codebase. Can extract services later.
- **BullMQ** — battle-tested Redis queue with job chaining, retries, progress tracking.
- **Local storage first** — zero external dependencies for MVP. Swap to S3 by changing one service.
- **WhisperX** — supports speaker diarization out of box, essential for interview/podcast content.
- **yt-dlp** — supports all requested sources (YouTube, Vimeo, Twitch, Loom, TikTok).
- **Prompt-based AI analysis** — no fine-tuning needed. Structured JSON output from GPT-4o.
- **No WebRTC/streaming** — simpler to serve static files via Express with streaming download.

## Security

- Helmet middleware for HTTP headers
- Rate limiting on all routes
- Zod validation on all inputs
- Path traversal protection on file serving
- No user data stored (no emails, no passwords)
- File size limits on upload (500MB default)
- Rate-limited download endpoints
