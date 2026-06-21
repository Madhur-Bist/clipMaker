import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
  console.error('Error:', err);

  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Validation error', details: err.errors });
    return;
  }

  if (err.message.startsWith('NOT_FOUND:')) {
    res.status(404).json({ error: err.message.replace('NOT_FOUND:', '').trim() });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}
