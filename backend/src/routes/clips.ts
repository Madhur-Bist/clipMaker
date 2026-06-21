import { Router } from 'express';
import { getClips, getClip, deleteClip } from '../controllers/clip.controller';

const router = Router();
router.get('/', getClips);
router.get('/:id', getClip);
router.delete('/:id', deleteClip);

export default router;
