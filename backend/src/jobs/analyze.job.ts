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

  await JobModel.create({ jobId: `analyze_${job.id!}`, type: 'analyze', projectId, videoId, status: 'active' });

  try {
    const { moments, summary } = await analyzeTranscript(videoId);
    const transcript = await Transcript.findOne({ videoId });
    const text = transcript?.fullText || '';

    const [titles, hashtags, descriptions] = await Promise.all([
      generateTitles(text, moments),
      generateHashtags(text, summary),
      generateDescriptions(text, summary),
    ]);

    await Analysis.create({
      projectId, videoId, moments, titles, hashtags, descriptions, summary, status: 'ready',
    });

    await analyzeCopyright(projectId, videoId, text);

    await JobModel.findOneAndUpdate({ jobId: `analyze_${job.id!}` }, { status: 'completed', progress: 100 });

    await clipQueue.add('clip', { projectId, videoId, moments: moments.slice(0, 5) });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `analyze_${job.id!}` }, { status: 'failed', error: error.message });
    throw error;
  }
}
