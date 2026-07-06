import { describe, it, expect } from 'vitest';
import { computeStreak } from './streak.js';

describe('computeStreak', () => {
  // Case 1: Same instant → different local dates in different timezones
  it('Pacific/Auckland vs America/Los_Angeles: same UTC instant maps to different local dates', () => {
    // NZ July = NZST (UTC+12). 2026-07-05 15:00 UTC = Jul 6 03:00 Auckland, Jul 5 08:00 LA (PDT = UTC-7)
    const now = new Date('2026-07-05T15:00:00.000Z');
    const auckland = computeStreak(['2026-07-06'], 'Pacific/Auckland', now);
    expect(auckland).toEqual({ state: 'active', length: 1 });
    const la = computeStreak(['2026-07-05'], 'America/Los_Angeles', now);
    expect(la).toEqual({ state: 'active', length: 1 });
  });

  // Case 2: DST spring-forward (23-hour day) — run spanning it is unbroken
  it('DST spring-forward: 2026-03-07 and 2026-03-08 are consecutive calendar days', () => {
    // now = 2026-03-09 noon in New York (after spring forward)
    const now = new Date('2026-03-09T17:00:00.000Z'); // noon NY (EDT = UTC-4)
    const result = computeStreak(['2026-03-07', '2026-03-08'], 'America/New_York', now);
    expect(result).toEqual({ state: 'at-risk', length: 2 });
  });

  // Case 3: DST fall-back (25-hour day) — run spanning it is unbroken
  it('DST fall-back: 2026-10-31 and 2026-11-01 are consecutive calendar days', () => {
    // now = 2026-11-02 noon in New York (after fall back)
    const now = new Date('2026-11-02T17:00:00.000Z'); // noon NY (EST = UTC-5)
    const result = computeStreak(['2026-10-31', '2026-11-01'], 'America/New_York', now);
    expect(result).toEqual({ state: 'at-risk', length: 2 });
  });

  // Case 4: Leap day consecutive
  it('Feb 28 → Feb 29 → Mar 1 consecutive (leap year 2028)', () => {
    const now = new Date('2028-03-01T12:00:00.000Z');
    const result = computeStreak(['2028-02-28', '2028-02-29', '2028-03-01'], 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 3 });
  });

  // Case 5: Year boundary consecutive
  it('Dec 31 → Jan 1 consecutive', () => {
    const now = new Date('2027-01-01T12:00:00.000Z');
    const result = computeStreak(['2026-12-31', '2027-01-01'], 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 2 });
  });

  // Case 6: 23:59 + 00:01 completions = two consecutive calendar days
  it('23:59 and 00:01 are two different calendar days, not a 24h window', () => {
    // Completion on 2026-07-04 (at 23:59 NY time) and 2026-07-05 (at 00:01 NY time)
    const now = new Date('2026-07-05T06:00:00.000Z'); // 2am NY = 2026-07-05
    const result = computeStreak(['2026-07-04', '2026-07-05'], 'America/New_York', now);
    expect(result).toEqual({ state: 'active', length: 2 });
  });

  // Case 7: Completions until two days ago → Broken length 0 (missed-day reset)
  it('last completion two days ago → Broken length 0', () => {
    const now = new Date('2026-07-05T10:00:00.000Z'); // UTC = July 5
    const result = computeStreak(['2026-07-03'], 'UTC', now);
    expect(result).toEqual({ state: 'broken', length: 0 });
  });

  // Case 8: Never-completed → Not Started
  it('never completed → Not Started length 0, not Broken', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const result = computeStreak([], 'UTC', now);
    expect(result).toEqual({ state: 'not-started', length: 0 });
  });

  // Case 9: Run ending today → Active, correct length
  it('run ending today → Active with correct consecutive count', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const result = computeStreak(['2026-07-03', '2026-07-04', '2026-07-05'], 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 3 });
  });

  // Case 10: Run ending yesterday, none today → At Risk
  it('run ending yesterday, none today → At Risk', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const result = computeStreak(['2026-07-03', '2026-07-04'], 'UTC', now);
    expect(result).toEqual({ state: 'at-risk', length: 2 });
  });

  // Case 11: Same length at 23:59 (Active) vs 00:01 next day (At Risk)
  it('23:59 today → Active n; 00:01 next day → At Risk n (transition on read only)', () => {
    const tz = 'America/New_York';
    // 2026-07-05 23:59 NY = 2026-07-06 03:59 UTC
    const t2359 = new Date('2026-07-06T03:59:00.000Z');
    const r1 = computeStreak(['2026-07-04', '2026-07-05'], tz, t2359);
    expect(r1).toEqual({ state: 'active', length: 2 });

    // 2026-07-06 00:01 NY = 2026-07-06 04:01 UTC
    const t0001 = new Date('2026-07-06T04:01:00.000Z');
    const r2 = computeStreak(['2026-07-04', '2026-07-05'], tz, t0001);
    expect(r2).toEqual({ state: 'at-risk', length: 2 });
  });

  // Case 12: At Risk + one more midnight → Broken 0 on next read
  it('At Risk, then clock passes another midnight → Broken 0', () => {
    const tz = 'UTC';
    // At Risk on July 5: last completion July 4
    const atRiskTime = new Date('2026-07-05T10:00:00.000Z');
    const r1 = computeStreak(['2026-07-04'], tz, atRiskTime);
    expect(r1).toEqual({ state: 'at-risk', length: 1 });

    // Now it's July 6 — didn't complete July 5 → Broken
    const brokenTime = new Date('2026-07-06T10:00:00.000Z');
    const r2 = computeStreak(['2026-07-04'], tz, brokenTime);
    expect(r2).toEqual({ state: 'broken', length: 0 });
  });

  // Case 13: At Risk run n + today appended → Active n+1
  it('At Risk n + today completed → Active n+1', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const before = computeStreak(['2026-07-04'], 'UTC', now);
    expect(before).toEqual({ state: 'at-risk', length: 1 });

    const after = computeStreak(['2026-07-04', '2026-07-05'], 'UTC', now);
    expect(after).toEqual({ state: 'active', length: 2 });
  });

  // Case 14: Broken + today appended → Active 1
  it('Broken + today completed → Active 1', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const before = computeStreak(['2026-07-02', '2026-07-03'], 'UTC', now);
    expect(before).toEqual({ state: 'broken', length: 0 });

    const after = computeStreak(['2026-07-02', '2026-07-03', '2026-07-05'], 'UTC', now);
    expect(after).toEqual({ state: 'active', length: 1 });
  });

  // Case 15: Today's date removed (undo) → falls back correctly
  it('undo today → falls back to At Risk if yesterday completed, run ending yesterday undamaged', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const withToday = computeStreak(['2026-07-03', '2026-07-04', '2026-07-05'], 'UTC', now);
    expect(withToday).toEqual({ state: 'active', length: 3 });

    const afterUndo = computeStreak(['2026-07-03', '2026-07-04'], 'UTC', now);
    expect(afterUndo).toEqual({ state: 'at-risk', length: 2 });
  });

  // Case 16: Gap mid-history — only run ending today/yesterday counts
  it('gap mid-history: only the run ending today counts, not historical runs', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const result = computeStreak(['2026-07-01', '2026-07-02', '2026-07-05'], 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 1 });
  });

  // Case 17: Determinism — same inputs produce same result
  it('determinism: identical inputs always produce identical output', () => {
    const dates = ['2026-07-03', '2026-07-04', '2026-07-05'];
    const now = new Date('2026-07-05T10:00:00.000Z');
    const r1 = computeStreak(dates, 'UTC', now);
    const r2 = computeStreak(dates, 'UTC', now);
    expect(r1).toEqual(r2);
  });

  // Case 18: Not Started + today completed → Active 1
  it('Not Started + today completed → Active 1', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const result = computeStreak(['2026-07-05'], 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 1 });
  });

  // Case 19: Long run, correct length computation
  it('7-day consecutive run ending today → Active length 7', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    const dates = ['2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04', '2026-07-05'];
    const result = computeStreak(dates, 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 7 });
  });

  // Case 20: Run with extra history before the gap
  it('run broken by gap but current run correct', () => {
    const now = new Date('2026-07-05T10:00:00.000Z');
    // 10-day run, then gap, then 3-day current run
    const dates = ['2026-06-15', '2026-06-16', '2026-06-17', '2026-07-03', '2026-07-04', '2026-07-05'];
    const result = computeStreak(dates, 'UTC', now);
    expect(result).toEqual({ state: 'active', length: 3 });
  });
});
