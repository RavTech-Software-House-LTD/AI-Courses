import type { ErrorCode } from './contract.js';
import { isValidIANATimezone, localDateFromInstant, yesterdayLocalDate } from '../domain/dates.js';

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function validateTimezone(tz: unknown): string {
  if (typeof tz !== 'string' || !tz.trim()) {
    throw new AppError('INVALID_TIMEZONE', 400, 'timezone is required');
  }
  if (!isValidIANATimezone(tz)) {
    throw new AppError('INVALID_TIMEZONE', 400, `'${tz}' is not a valid IANA timezone`);
  }
  return tz;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateDate(d: unknown): string {
  if (typeof d !== 'string' || !DATE_REGEX.test(d)) {
    throw new AppError('INVALID_DATE', 400, 'date must be in YYYY-MM-DD format');
  }
  // Check it is a real calendar date
  const [y, m, day] = d.split('-').map(Number);
  const parsed = new Date(y, m - 1, day);
  if (parsed.getFullYear() !== y || parsed.getMonth() + 1 !== m || parsed.getDate() !== day) {
    throw new AppError('INVALID_DATE', 400, `'${d}' is not a real calendar date`);
  }
  return d;
}

export function validateDateWindow(localDate: string, timezone: string, now: Date): void {
  const today = localDateFromInstant(now, timezone);
  const yesterday = yesterdayLocalDate(today);
  if (localDate !== today && localDate !== yesterday) {
    throw new AppError(
      'DATE_OUT_OF_WINDOW',
      400,
      `date '${localDate}' is outside the allowed window (today or yesterday in ${timezone})`,
    );
  }
}

export function validateId(raw: unknown): number {
  if (typeof raw !== 'string' || !/^[1-9][0-9]*$/.test(raw)) {
    throw new AppError('HABIT_NOT_FOUND', 404, `habit '${String(raw)}' not found`);
  }
  return Number(raw);
}
