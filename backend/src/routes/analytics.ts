import { Router } from 'express';
import { trackEvent } from '../controllers/analytics.controller';

const router = Router();
router.post('/event', trackEvent);

export default router;
