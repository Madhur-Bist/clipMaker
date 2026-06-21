import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { Clip } from '../models/Clip';
import { createZipArchive } from '../utils/storage';
import { env } from '../config/env';

export async function downloadClip(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clip = await Clip.findById(req.params.id);
    if (!clip || !fs.existsSync(clip.filePath)) {
      res.status(404).json({ error: 'Clip file not found' });
      return;
    }
    res.download(clip.filePath, `clip_${clip.duration}s.mp4`);
  } catch (error) {
    next(error);
  }
}

export async function downloadAllClips(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clips = await Clip.find({ projectId: req.params.projectId, status: 'ready' });
    if (clips.length === 0) { res.status(404).json({ error: 'No clips to download' }); return; }

    const files = clips.map((clip, i) => ({
      name: `clip_${i + 1}_${clip.duration}s.mp4`,
      path: clip.filePath,
    }));

    const zipPath = path.join(env.OUTPUT_DIR, `export_${req.params.projectId}.zip`);
    await createZipArchive(files, zipPath);
    res.download(zipPath, `viralclips_${req.params.projectId}.zip`, () => {
      fs.unlinkSync(zipPath);
    });
  } catch (error) {
    next(error);
  }
}
