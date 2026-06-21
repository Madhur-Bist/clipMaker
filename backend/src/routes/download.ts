import { Router } from 'express';
import { downloadClip, downloadAllClips } from '../controllers/download.controller';

const router = Router();
router.get('/clip/:id', downloadClip);
router.get('/project/:projectId', downloadAllClips);

export default router;
