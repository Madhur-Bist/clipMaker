import { Router } from 'express';
import { getTranscript } from '../controllers/transcript.controller';

const router = Router();
router.get('/:videoId', getTranscript);

export default router;
