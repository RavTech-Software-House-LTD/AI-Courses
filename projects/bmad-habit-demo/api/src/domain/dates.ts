// UTC is a canonical IANA Zone entry but V8/ICU omits it from supportedValuesOf; add explicitly
const VALID_TIMEZONES = new Set([...Intl.supportedValuesOf('timeZone'), 'UTC']);

export function isValidIANATimezone(tz: string): boolean {
  return VALID_TIMEZONES.has(tz);
}

export function localDateFromInstant(now: Date, timezone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function yesterdayLocalDate(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function isConsecutive(a: string, b: string): boolean {
  return yesterdayLocalDate(b) === a;
}
