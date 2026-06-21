import { Worker } from 'bullmq';
import { connection } from '../config/redis';
import { processDownload } from '../jobs/download.job';
import { processTranscribe } from '../jobs/transcribe.job';
import { processAnalyze } from '../jobs/analyze.job';
import { processClip } from '../jobs/clip.job';
import { processCaption } from '../jobs/caption.job';
import { processVoiceover } from '../jobs/voiceover.job';
import { processExport } from '../jobs/export.job';

export function setupWorkers(): void {
  new Worker('download', processDownload, { connection, concurrency: 2 });
  new Worker('transcribe', processTranscribe, { connection, concurrency: 1 });
  new Worker('analyze', processAnalyze, { connection, concurrency: 3 });
  new Worker('clip', processClip, { connection, concurrency: 4 });
  new Worker('caption', processCaption, { connection, concurrency: 4 });
  new Worker('voiceover', processVoiceover, { connection, concurrency: 2 });
  new Worker('export', processExport, { connection, concurrency: 2 });
  console.log('BullMQ workers initialized');
}
