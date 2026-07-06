import { Router, type Request, type Response, type NextFunction } from 'express';
import type Database from 'better-sqlite3';
import { validateTimezone, AppError } from '../validation.js';
import { createHabit, getHabits } from '../../db/repository.js';

export function habitsRouter(db: Database.Database, clock: () => Date): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = clock();
      const timezone = validateTimezone(req.query['timezone']);
      const habits = getHabits(db, timezone, now);
      res.status(200).json(habits);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = clock();
      const body = req.body as unknown;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new AppError('INVALID_BODY', 400, 'Request body must be a JSON object');
      }
      const { name: rawName, emoji: rawEmoji, timezone: rawTimezone } = body as Record<string, unknown>;

      const timezone = validateTimezone(rawTimezone);

      const name = typeof rawName === 'string' ? rawName.trim() : '';
      if (!name) {
        throw new AppError('NAME_REQUIRED', 400, 'name is required and cannot be empty');
      }
      if (name.length > 100) {
        throw new AppError('NAME_TOO_LONG', 400, 'name must be at most 100 characters');
      }

      let emoji: string | null = null;
      if (rawEmoji !== undefined && rawEmoji !== null) {
        const trimmed = typeof rawEmoji === 'string' ? rawEmoji.trim() : '';
        if (trimmed.length > 16) {
          throw new AppError('EMOJI_TOO_LONG', 400, 'emoji must be at most 16 characters');
        }
        emoji = trimmed || null;
      }

      const habit = createHabit(db, name, emoji, timezone, now);
      res.status(200).json(habit);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
