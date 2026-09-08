/**
 * Humanization of the two raw numeric `FileMeta` fields, at render time only.
 *
 * Conventions — sizes & dates: raw `File.size` (bytes) and `File.lastModified`
 * (epoch ms) are what travels in state; the strings below are produced here, by
 * the render, and never stored. This module owns both conversions so that no
 * component grows its own.
 *
 * Absence convention: a value that cannot be humanized returns `undefined`, so
 * the caller simply does not render the row — never `""`, never `"unknown"`.
 *
 * Framework-free per the `src/lib/` dependency rule: no React, no store.
 */

/** Decimal units, as macOS Finder reports them: 1 KB is 1000 bytes. */
const UNIT_STEP = 1000;
const UNITS: readonly string[] = ['KB', 'MB', 'GB', 'TB', 'PB'];

/**
 * Bytes as human-readable text — `"842 bytes"`, `"1.2 MB"`, `"14 GB"`.
 *
 * Below 1000 bytes the exact byte count is shown, because rounding a small file
 * to `"0.8 KB"` discards the only precision the row carries. At and above 1000
 * bytes the value is scaled and rendered with one fractional digit below 100
 * and none above it, through `Intl.NumberFormat`, so the decimal separator
 * follows the viewer's locale.
 */
export function formatSize(bytes: number): string | undefined {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return undefined;
  }

  if (bytes < UNIT_STEP) {
    const count = Math.round(bytes);
    return `${formatNumber(count, 0)} ${count === 1 ? 'byte' : 'bytes'}`;
  }

  let value = bytes;
  let unitIndex = -1;

  while (value >= UNIT_STEP && unitIndex < UNITS.length - 1) {
    value /= UNIT_STEP;
    unitIndex += 1;
  }

  return `${formatNumber(value, value < 100 ? 1 : 0)} ${UNITS[unitIndex]}`;
}

/**
 * Epoch milliseconds as a localized date and time — e.g. `"Sep 6, 2026, 1:04 PM"`
 * under `en-US`. The locale is the viewer's: `undefined` is passed deliberately
 * so the runtime resolves it, and no i18n layer is introduced (there is none).
 *
 * The label this value renders under is always "Last Modified"; it is never
 * relabelled "Created", which browsers cannot report at all.
 */
export function formatDateTime(epochMs: number): string | undefined {
  if (!Number.isFinite(epochMs)) {
    return undefined;
  }

  const date = new Date(epochMs);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/**
 * A pixel count as a bare integer — `"4032"`, never `"4,032"` and never with a
 * unit suffix, because the Width and Height labels already supply the unit.
 * `0` is never a legal dimension (AD-21), so it yields `undefined` and the row
 * is not rendered.
 */
export function formatPixels(pixels: number): string | undefined {
  if (!Number.isFinite(pixels) || pixels <= 0) {
    return undefined;
  }
  return String(Math.round(pixels));
}

function formatNumber(value: number, fractionDigits: number): string {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}
