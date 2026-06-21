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

  await JobModel.create({ jobId: `voiceover_${job.id!}`, type: 'voiceover', projectId, videoId, status: 'active' });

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
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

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
        projectId, videoId,
        startTime: section.startTime, endTime: section.endTime,
        duration: Math.min(duration, 60), filePath: finalPath, format: 'mp4',
        resolution: { width: 1080, height: 1920 }, status: 'ready', type: 'transformed',
      });
    }

    await JobModel.findOneAndUpdate({ jobId: `voiceover_${job.id!}` }, { status: 'completed', progress: 100 });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `voiceover_${job.id!}` }, { status: 'failed', error: error.message });
    throw error;
  }
}
