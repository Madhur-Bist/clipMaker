import { Request, Response, NextFunction } from 'express';
import { Transcript } from '../models/Transcript';

export async function getTranscript(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const transcript = await Transcript.findOne({ videoId: req.params.videoId });
    if (!transcript) { res.status(404).json({ error: 'Transcript not found' }); return; }
    res.json(transcript);
  } catch (error) {
    next(error);
  }
}
