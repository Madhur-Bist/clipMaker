import { Router } from 'express';
import multer from 'multer';
import { processVideoUrl, uploadVideo, getVideo, getVideoStream } from '../controllers/video.controller';
import { validate } from '../middleware/validate';
import { uploadLimiter } from '../middleware/rateLimiter';
import { z } from 'zod';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid file type'));
  },
});

const processUrlSchema = z.object({
  url: z.string().url(),
  name: z.string().optional(),
});

router.post('/process', validate(processUrlSchema), processVideoUrl);
router.post('/upload', uploadLimiter, upload.single('file'), uploadVideo);
router.get('/:id', getVideo);
router.get('/:id/stream', getVideoStream);

export default router;
