import type { StreakState } from '../http/contract.js';
import { localDateFromInstant, yesterdayLocalDate } from './dates.js';

export function computeStreak(
  completionDates: string[],
  timezone: string,
  now: Date,
): { state: StreakState; length: number } {
  const today = localDateFromInstant(now, timezone);
  const yesterday = yesterdayLocalDate(today);

  if (completionDates.length === 0) {
    return { state: 'not-started', length: 0 };
  }

  const last = completionDates[completionDates.length - 1];

  // Active: last completion is today
  if (last === today) {
    const run = consecutiveRunEndingAt(completionDates, today);
    return { state: 'active', length: run };
  }

  // At Risk: last completion is yesterday
  if (last === yesterday) {
    const run = consecutiveRunEndingAt(completionDates, yesterday);
    return { state: 'at-risk', length: run };
  }

  // Broken: there is history but nothing recent enough
  if (completionDates.length > 0) {
    return { state: 'broken', length: 0 };
  }

  return { state: 'not-started', length: 0 };
}

function consecutiveRunEndingAt(dates: string[], endDate: string): number {
  let count = 0;
  let current = endDate;
  for (let i = dates.length - 1; i >= 0; i--) {
    if (dates[i] === current) {
      count++;
      current = yesterdayLocalDate(current);
    } else {
      break;
    }
  }
  return count;
}
