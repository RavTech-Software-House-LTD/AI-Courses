import type Database from 'better-sqlite3';
import type { HabitRow } from '../http/contract.js';
import { computeStreak } from '../domain/streak.js';
import { localDateFromInstant } from '../domain/dates.js';

interface RawHabit {
  id: number;
  name: string;
  emoji: string | null;
  archived: number;
}

function buildHabitRow(
  raw: RawHabit,
  completionDates: string[],
  timezone: string,
  now: Date,
): HabitRow {
  const streak = computeStreak(completionDates, timezone, now);
  const today = localDateFromInstant(now, timezone);
  const completedToday = completionDates.includes(today) ? today : null;
  return {
    id: raw.id,
    name: raw.name,
    emoji: raw.emoji,
    archived: raw.archived === 1,
    completedToday,
    streak,
  };
}

export function createHabit(
  db: Database.Database,
  name: string,
  emoji: string | null,
  timezone: string,
  now: Date,
): HabitRow {
  const stmt = db.prepare<[string, string | null], RawHabit>(
    'INSERT INTO habits (name, emoji) VALUES (?, ?) RETURNING id, name, emoji, archived',
  );
  const raw = stmt.get(name, emoji)!;
  return buildHabitRow(raw, [], timezone, now);
}

export function getHabits(db: Database.Database, timezone: string, now: Date): HabitRow[] {
  const habits = db.prepare<[], RawHabit>('SELECT id, name, emoji, archived FROM habits ORDER BY id ASC').all();
  return habits.map((h) => {
    const dates = getCompletionDates(db, h.id);
    return buildHabitRow(h, dates, timezone, now);
  });
}

export function getHabit(
  db: Database.Database,
  id: number,
  timezone: string,
  now: Date,
): HabitRow | undefined {
  const raw = db.prepare<[number], RawHabit>(
    'SELECT id, name, emoji, archived FROM habits WHERE id = ?',
  ).get(id);
  if (!raw) return undefined;
  const dates = getCompletionDates(db, id);
  return buildHabitRow(raw, dates, timezone, now);
}

export function addCompletion(db: Database.Database, habitId: number, localDate: string): void {
  db.prepare<[number, string]>('INSERT OR IGNORE INTO completions (habit_id, local_date) VALUES (?, ?)').run(habitId, localDate);
}

export function removeCompletion(db: Database.Database, habitId: number, localDate: string): void {
  db.prepare<[number, string]>('DELETE FROM completions WHERE habit_id = ? AND local_date = ?').run(habitId, localDate);
}

export function getCompletionDates(db: Database.Database, habitId: number): string[] {
  const rows = db.prepare<[number], { local_date: string }>(
    'SELECT local_date FROM completions WHERE habit_id = ? ORDER BY local_date ASC',
  ).all(habitId);
  return rows.map((r) => r.local_date);
}
