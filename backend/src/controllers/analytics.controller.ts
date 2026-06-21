import { Request, Response, NextFunction } from 'express';

export async function trackEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { action, metadata } = req.body;
    const sessionId = (req as any).sessionId;
    console.log(`[Analytics] ${sessionId}: ${action}`, metadata);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}
