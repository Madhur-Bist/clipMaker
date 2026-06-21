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

const MIN_CLIP_DURATION = 30;
const MAX_CLIP_DURATION = 120;
const TARGET_CLIP_DURATION = 60;

function splitDuration(totalDuration: number): Array<{ start: number; duration: number }> {
  if (totalDuration <= MAX_CLIP_DURATION) {
    return [{ start: 0, duration: totalDuration }];
  }
  const chunks: Array<{ start: number; duration: number }> = [];
  let offset = 0;
  while (offset < totalDuration) {
    let dur = TARGET_CLIP_DURATION;
    const remaining = totalDuration - offset;
    if (remaining < MIN_CLIP_DURATION && chunks.length > 0) {
      chunks[chunks.length - 1].duration += remaining;
      break;
    }
    if (remaining < MAX_CLIP_DURATION) {
      dur = remaining;
    }
    chunks.push({ start: offset, duration: Math.min(dur, remaining) });
    offset += dur;
  }
  return chunks;
}

export async function processClip(job: Job): Promise<void> {
  const { projectId, videoId } = job.data;

  await JobModel.create({ jobId: `clip_${job.id!}`, type: 'clip', projectId, videoId, status: 'active' });

  try {
    const video = await Video.findById(videoId);
    if (!video) throw new Error(`NOT_FOUND: Video ${videoId} not found`);

    const outputDir = path.join(env.OUTPUT_DIR, `project_${projectId}`);
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const segments = splitDuration(video.duration);

    for (const seg of segments) {
      const clipId = uuidv4();
      const tempClipPath = path.join(outputDir, `temp_${clipId}.mp4`);
      const finalClipPath = path.join(outputDir, `clip_${clipId}.mp4`);

      await createClip(video.originalPath, seg.start, seg.duration, tempClipPath);
      await reframeToVertical(tempClipPath, finalClipPath);
      fs.unlinkSync(tempClipPath);

      const clipMetadata = await getVideoMetadata(finalClipPath);
      await Clip.create({
        projectId, videoId,
        startTime: seg.start, endTime: seg.start + seg.duration,
        duration: seg.duration, filePath: finalClipPath, format: 'mp4',
        resolution: { width: clipMetadata.width, height: clipMetadata.height },
        fileSize: fs.statSync(finalClipPath).size, status: 'ready', type: 'standard',
      });
    }

    const project = await Project.findById(projectId);
    if (project) {
      const projectDir = path.join(env.OUTPUT_DIR, `project_${projectId}`);
      const dirSize = fs.readdirSync(projectDir).reduce((sum, f) => {
        try { return sum + fs.statSync(path.join(projectDir, f)).size; } catch { return sum; }
      }, 0);
      project.storageUsed = dirSize;
      project.status = 'ready';
      await project.save();
    }

    await JobModel.findOneAndUpdate({ jobId: `clip_${job.id!}` }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `clip_${job.id!}` }, { status: 'failed', error: error.message });
    await Project.findByIdAndUpdate(projectId, { status: 'error', errorMessage: error.message });
    throw error;
  }
}
