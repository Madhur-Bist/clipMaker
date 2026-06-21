import { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Project } from '../models/Project';
import { Video } from '../models/Video';
import { downloadQueue, clipQueue } from '../queue/queue';
import { env } from '../config/env';
import { getVideoMetadata } from '../utils/ffmpeg';

export async function processVideoUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { url, name } = req.body;
    const sessionId = (req as any).sessionId;

    const project = await Project.create({
      sessionId, name: name || 'New Project', sourceType: 'url', sourceUrl: url,
    });

    await downloadQueue.add('download', { projectId: project._id.toString(), url });
    res.status(202).json({ projectId: project._id, status: 'queued' });
  } catch (error) {
    next(error);
  }
}

export async function uploadVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file;
    if (!file) { res.status(400).json({ error: 'No file provided' }); return; }

    const sessionId = (req as any).sessionId;
    const project = await Project.create({
      sessionId, name: file.originalname.replace(/\.[^/.]+$/, ''), sourceType: 'upload',
    });

    const uploadDir = env.UPLOAD_DIR;
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const ext = path.extname(file.originalname);
    const filename = `upload_${uuidv4()}${ext}`;
    const destPath = path.join(uploadDir, filename);
    fs.writeFileSync(destPath, file.buffer);

    const metadata = await getVideoMetadata(destPath);
    const video = await Video.create({
      projectId: project._id, originalPath: destPath, format: ext.replace('.', ''),
      duration: metadata.duration, resolution: { width: metadata.width, height: metadata.height },
      fileSize: file.size, status: 'ready',
    });

    project.metadata = { duration: metadata.duration, title: file.originalname };
    await project.save();

    await clipQueue.add('clip', {
      projectId: project._id.toString(), videoId: video._id.toString(),
    });

    res.status(202).json({ projectId: project._id, videoId: video._id, status: 'queued' });
  } catch (error) {
    next(error);
  }
}

export async function getVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) { res.status(404).json({ error: 'Video not found' }); return; }
    res.json(video);
  } catch (error) {
    next(error);
  }
}

export async function getVideoStream(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) { res.status(404).json({ error: 'Video not found' }); return; }

    const videoPath = path.resolve(video.originalPath);
    if (!fs.existsSync(videoPath)) { res.status(404).json({ error: 'Video file not found' }); return; }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      const stream = fs.createReadStream(videoPath, { start, end });
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': `video/${video.format}`,
      });
      stream.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': `video/${video.format}`,
      });
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    next(error);
  }
}
