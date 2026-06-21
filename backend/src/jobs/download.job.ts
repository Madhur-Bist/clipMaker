import { Job } from 'bullmq';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { Video } from '../models/Video';
import { Project } from '../models/Project';
import { JobModel } from '../models/Job';
import { downloadVideo, getVideoInfo } from '../utils/ytdlp';
import { getVideoMetadata } from '../utils/ffmpeg';
import { clipQueue } from '../queue/queue';

export async function processDownload(job: Job): Promise<void> {
  const { projectId, url } = job.data;

  await JobModel.create({ jobId: `download_${job.id!}`, type: 'download', projectId, status: 'active' });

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

    const video = await Video.create({
      projectId,
      originalPath: videoPath,
      format: videoPath.split('.').pop() || 'mp4',
      duration: metadata.duration,
      resolution: { width: metadata.width, height: metadata.height },
      fileSize: fs.statSync(videoPath).size,
      status: 'ready',
    });

    project.metadata.duration = metadata.duration;
    await project.save();

    await JobModel.findOneAndUpdate({ jobId: `download_${job.id!}` }, { status: 'completed', progress: 100 });

    await clipQueue.add('clip', { projectId, videoId: video._id.toString() });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `download_${job.id!}` }, { status: 'failed', error: error.message });
    await Project.findByIdAndUpdate(projectId, { status: 'error', errorMessage: error.message });
    throw error;
  }
}
