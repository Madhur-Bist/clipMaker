import { Job } from 'bullmq';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import { addCaptions } from '../utils/ffmpeg';

export async function processCaption(job: Job): Promise<void> {
  const { projectId, videoId, clipId, clipPath, moment } = job.data;

  await JobModel.create({ jobId: `caption_${job.id!}`, type: 'caption', projectId, videoId, status: 'active' });

  try {
    const transcript = await Transcript.findOne({ videoId });
    if (!transcript) throw new Error(`NOT_FOUND: Transcript for video ${videoId} not found`);

    const relevantWords = transcript.words.filter(w => w.start >= moment.start && w.end <= moment.end);
    if (relevantWords.length === 0) {
      await JobModel.findOneAndUpdate({ jobId: `caption_${job.id!}` }, { status: 'completed', progress: 100 });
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

    await JobModel.findOneAndUpdate({ jobId: `caption_${job.id!}` }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `caption_${job.id!}` }, { status: 'failed', error: error.message });
    await Clip.findByIdAndUpdate(clipId, { status: 'error' });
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
    return `${num}\n${formatSRTTime(line.start)} --> ${formatSRTTime(line.end)}\n${line.text}\n\n`;
  }).join('');
}

function formatSRTTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const ms = Math.floor((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(Math.floor(s)).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}
