import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { generalLimiter } from './middleware/rateLimiter';
import { sessionMiddleware } from './middleware/session';
import { errorHandler } from './middleware/errorHandler';
import projectRoutes from './routes/projects';
import videoRoutes from './routes/videos';
import transcriptRoutes from './routes/transcripts';
import clipRoutes from './routes/clips';
import downloadRoutes from './routes/download';
import analyticsRoutes from './routes/analytics';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(generalLimiter);
app.use(sessionMiddleware);

app.use('/api/projects', projectRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/transcripts', transcriptRoutes);
app.use('/api/clips', clipRoutes);
app.use('/api/download', downloadRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
