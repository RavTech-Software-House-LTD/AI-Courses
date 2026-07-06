export type StreakState = 'active' | 'at-risk' | 'broken' | 'not-started';

export interface HabitRow {
  id: number;
  name: string;
  emoji: string | null;
  archived: boolean;
  completedToday: string | null;
  streak: { state: StreakState; length: number };
}

export type ErrorCode =
  | 'INVALID_TIMEZONE'
  | 'INVALID_DATE'
  | 'DATE_OUT_OF_WINDOW'
  | 'NAME_REQUIRED'
  | 'NAME_TOO_LONG'
  | 'EMOJI_TOO_LONG'
  | 'HABIT_NOT_FOUND'
  | 'INVALID_BODY'
  | 'NOT_FOUND'
  | 'INTERNAL';

export const ROUTES = {
  GET_HABITS: { method: 'GET', path: '/api/habits' },
  POST_HABIT: { method: 'POST', path: '/api/habits' },
  POST_CHECKIN: { method: 'POST', path: '/api/habits/:id/checkins' },
  DELETE_CHECKIN: { method: 'DELETE', path: '/api/habits/:id/checkins/:date' },
} as const;
