import { Router, type Request, type Response, type NextFunction } from 'express';
import type Database from 'better-sqlite3';
import { validateId, validateTimezone, validateDate, validateDateWindow, AppError } from '../validation.js';
import { getHabit, addCompletion, removeCompletion } from '../../db/repository.js';

export function checkinsRouter(db: Database.Database, clock: () => Date): Router {
  const router = Router();

  router.post('/:id/checkins', (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = clock();

      // Validation precedence per AC 1.1.10
      const id = validateId(req.params['id']);

      const body = req.body as unknown;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new AppError('INVALID_BODY', 400, 'Request body must be a JSON object');
      }
      const { timezone: rawTimezone, date: rawDate } = body as Record<string, unknown>;

      const timezone = validateTimezone(rawTimezone);
      const localDate = validateDate(rawDate);
      validateDateWindow(localDate, timezone, now);

      const habit = getHabit(db, id, timezone, now);
      if (!habit) {
        throw new AppError('HABIT_NOT_FOUND', 404, `Habit ${id} not found`);
      }

      addCompletion(db, id, localDate);

      const updated = getHabit(db, id, timezone, now)!;
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id/checkins/:date', (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = clock();

      // Validation precedence per AC 1.1.10
      const id = validateId(req.params['id']);
      const timezone = validateTimezone(req.query['timezone']);
      const localDate = validateDate(req.params['date']);
      validateDateWindow(localDate, timezone, now);

      const habit = getHabit(db, id, timezone, now);
      if (!habit) {
        throw new AppError('HABIT_NOT_FOUND', 404, `Habit ${id} not found`);
      }

      removeCompletion(db, id, localDate);

      const updated = getHabit(db, id, timezone, now)!;
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
