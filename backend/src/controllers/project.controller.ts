import { Request, Response, NextFunction } from 'express';
import { Project } from '../models/Project';
import { Video } from '../models/Video';
import { Clip } from '../models/Clip';
import { Analysis } from '../models/Analysis';
import { Copyright } from '../models/Copyright';
import { Transcript } from '../models/Transcript';
import { JobModel } from '../models/Job';
import fs from 'fs';

export async function createProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.create({
      sessionId: (req as any).sessionId,
      name: req.body.name || 'Untitled Project',
      sourceType: req.body.sourceType,
      sourceUrl: req.body.sourceUrl,
    });
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
}

export async function getProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const projects = await Project.find({ sessionId: (req as any).sessionId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(projects);
  } catch (error) {
    next(error);
  }
}

export async function getProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.findOne({ _id: req.params.id, sessionId: (req as any).sessionId });
    if (!project) { res.status(404).json({ error: 'Project not found' }); return; }

    const [videos, clips, analysis, copyrightData, jobs] = await Promise.all([
      Video.find({ projectId: project._id }),
      Clip.find({ projectId: project._id }),
      Analysis.findOne({ projectId: project._id }),
      Copyright.findOne({ projectId: project._id }),
      JobModel.find({ projectId: project._id }).sort({ createdAt: -1 }),
    ]);

    res.json({ project, videos, clips, analysis, copyright: copyrightData, jobs });
  } catch (error) {
    next(error);
  }
}

export async function deleteProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, sessionId: (req as any).sessionId });
    if (!project) { res.status(404).json({ error: 'Project not found' }); return; }

    const videos = await Video.find({ projectId: project._id });
    for (const video of videos) {
      if (video.originalPath && fs.existsSync(video.originalPath)) fs.unlinkSync(video.originalPath);
      if (video.audioPath && fs.existsSync(video.audioPath)) fs.unlinkSync(video.audioPath);
    }
    await Video.deleteMany({ projectId: project._id });

    const clips = await Clip.find({ projectId: project._id });
    for (const clip of clips) {
      if (clip.filePath && fs.existsSync(clip.filePath)) fs.unlinkSync(clip.filePath);
    }
    await Clip.deleteMany({ projectId: project._id });

    await Analysis.deleteMany({ projectId: project._id });
    await Copyright.deleteMany({ projectId: project._id });
    await Transcript.deleteMany({ projectId: project._id });
    await JobModel.deleteMany({ projectId: project._id });

    res.json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
}
