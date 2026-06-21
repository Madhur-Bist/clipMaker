import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export function sessionMiddleware(req: Request, res: Response, next: NextFunction): void {
  let sessionId = req.headers['x-session-id'] as string;
  if (!sessionId) {
    sessionId = req.cookies?.sessionId;
  }
  if (!sessionId) {
    sessionId = uuidv4();
    res.cookie('sessionId', sessionId, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true });
  }
  (req as any).sessionId = sessionId;
  next();
}
