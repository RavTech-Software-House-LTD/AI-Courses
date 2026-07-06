import { describe, it, expect } from 'vitest';
import { isValidIANATimezone, localDateFromInstant, yesterdayLocalDate, isConsecutive } from './dates.js';

describe('isValidIANATimezone', () => {
  it('accepts canonical timezone', () => {
    expect(isValidIANATimezone('America/New_York')).toBe(true);
  });

  it('rejects deprecated alias US/Pacific', () => {
    expect(isValidIANATimezone('US/Pacific')).toBe(false);
  });

  it('rejects garbage timezone', () => {
    expect(isValidIANATimezone('Not/AZone')).toBe(false);
  });

  it('accepts UTC', () => {
    expect(isValidIANATimezone('UTC')).toBe(true);
  });
});

describe('localDateFromInstant', () => {
  it('returns date in requested timezone, not UTC', () => {
    // 2026-07-05 23:59 in New York (UTC-4) = 2026-07-06 03:59 UTC
    const now = new Date('2026-07-06T03:59:00.000Z');
    expect(localDateFromInstant(now, 'America/New_York')).toBe('2026-07-05');
    expect(localDateFromInstant(now, 'UTC')).toBe('2026-07-06');
  });

  it('handles Pacific/Auckland being ahead of UTC', () => {
    // NZ July = NZST (UTC+12). Need UTC >= 12:00 for Auckland to flip to Jul 6.
    // 2026-07-05 15:00 UTC = 2026-07-06 03:00 Auckland (Jul 6) = 2026-07-05 08:00 LA (Jul 5)
    const now = new Date('2026-07-05T15:00:00.000Z');
    expect(localDateFromInstant(now, 'America/Los_Angeles')).toBe('2026-07-05');
    expect(localDateFromInstant(now, 'Pacific/Auckland')).toBe('2026-07-06');
  });
});

describe('yesterdayLocalDate', () => {
  it('handles normal day rollback', () => {
    expect(yesterdayLocalDate('2026-07-05')).toBe('2026-07-04');
  });

  it('handles month boundary', () => {
    expect(yesterdayLocalDate('2026-07-01')).toBe('2026-06-30');
  });

  it('handles year boundary', () => {
    expect(yesterdayLocalDate('2027-01-01')).toBe('2026-12-31');
  });

  it('handles leap day', () => {
    expect(yesterdayLocalDate('2028-03-01')).toBe('2028-02-29');
  });

  it('handles day after leap day', () => {
    expect(yesterdayLocalDate('2028-02-29')).toBe('2028-02-28');
  });

  it('handles non-leap year March 1', () => {
    expect(yesterdayLocalDate('2026-03-01')).toBe('2026-02-28');
  });
});

describe('isConsecutive', () => {
  it('returns true for consecutive dates', () => {
    expect(isConsecutive('2026-07-04', '2026-07-05')).toBe(true);
  });

  it('returns false for same date', () => {
    expect(isConsecutive('2026-07-05', '2026-07-05')).toBe(false);
  });

  it('returns false for non-consecutive dates', () => {
    expect(isConsecutive('2026-07-03', '2026-07-05')).toBe(false);
  });

  it('handles month boundary', () => {
    expect(isConsecutive('2026-06-30', '2026-07-01')).toBe(true);
  });
});
