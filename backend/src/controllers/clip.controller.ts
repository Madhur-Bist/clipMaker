import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import { Clip } from '../models/Clip';

export async function getClips(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filter: any = {};
    if (req.query.projectId) filter.projectId = req.query.projectId;
    if (req.query.type) filter.type = req.query.type;
    const clips = await Clip.find(filter).sort({ createdAt: -1 });
    res.json(clips);
  } catch (error) {
    next(error);
  }
}

export async function getClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip) { res.status(404).json({ error: 'Clip not found' }); return; }
    res.json(clip);
  } catch (error) {
    next(error);
  }
}

export async function deleteClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findByIdAndDelete(req.params.id);
    if (!clip) { res.status(404).json({ error: 'Clip not found' }); return; }
    if (clip.filePath && fs.existsSync(clip.filePath)) fs.unlinkSync(clip.filePath);
    res.json({ message: 'Clip deleted' });
  } catch (error) {
    next(error);
  }
}
