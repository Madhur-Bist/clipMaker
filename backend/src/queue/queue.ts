import { Queue } from 'bullmq';
import { connection } from '../config/redis';

export const downloadQueue = new Queue('download', { connection });
export const transcribeQueue = new Queue('transcribe', { connection });
export const analyzeQueue = new Queue('analyze', { connection });
export const clipQueue = new Queue('clip', { connection });
export const captionQueue = new Queue('caption', { connection });
export const voiceoverQueue = new Queue('voiceover', { connection });
export const exportQueue = new Queue('export', { connection });
