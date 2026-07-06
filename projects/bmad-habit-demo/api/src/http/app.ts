import express, { type Request, type Response, type NextFunction, type Express } from 'express';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { AppError } from './validation.js';
import { habitsRouter } from './routes/habits.js';
import { checkinsRouter } from './routes/checkins.js';

export function createApp(db: Database.Database, clock: () => Date, staticDir?: string): Express {
  const app = express();

  app.use(express.json());

  app.use('/api/habits', habitsRouter(db, clock));
  app.use('/api/habits', checkinsRouter(db, clock));

  if (staticDir) {
    app.use(express.static(staticDir));
    // SPA fallback: return index.html for all non-API GET routes (client-side routing)
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(staticDir, 'index.html'), (err) => { if (err) next(err); });
      } else {
        next();
      }
    });
  }

  // 404 catch-all (must come before error handler)
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested path was not found' } });
  });

  // Terminal error middleware — handles AppError, body-parse SyntaxError, and everything else
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      return;
    }
    if (err instanceof SyntaxError && 'status' in err && (err as { status: number }).status === 400) {
      res.status(400).json({ error: { code: 'INVALID_BODY', message: 'Request body is not valid JSON' } });
      return;
    }
    process.stderr.write(`Internal error: ${err instanceof Error ? err.stack : String(err)}\n`);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'An internal error occurred' } });
  });

  return app;
}
