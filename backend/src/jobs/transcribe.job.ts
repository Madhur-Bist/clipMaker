import { Job } from 'bullmq';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import { transcribeAudio } from '../utils/whisper';
import { analyzeQueue } from '../queue/queue';

export async function processTranscribe(job: Job): Promise<void> {
  const { projectId, videoId, audioPath } = job.data;

  await JobModel.create({ jobId: `transcribe_${job.id!}`, type: 'transcribe', projectId, videoId, status: 'active' });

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

    await JobModel.findOneAndUpdate({ jobId: `transcribe_${job.id!}` }, { status: 'completed', progress: 100 });

    await analyzeQueue.add('analyze', { projectId, videoId });
  } catch (error: any) {
    await JobModel.findOneAndUpdate({ jobId: `transcribe_${job.id!}` }, { status: 'failed', error: error.message });
    throw error;
  }
}
