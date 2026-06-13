/** Client-safe timezone helpers for scheduling. */

export const COMMON_TIMEZONES = [
  'UTC',
  'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Africa/Johannesburg', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore',
  'Asia/Hong_Kong', 'Asia/Tokyo', 'Australia/Sydney',
];

export function browserTimezone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
}

/**
 * Convert a timezone-naive local datetime (from a <input type="datetime-local">,
 * e.g. "2026-06-20T14:30") interpreted IN `tz` into the correct absolute UTC instant.
 */
export function zonedTimeToUtc(localStr: string, tz: string): Date {
  const asUTC = new Date(localStr.length === 16 ? localStr + ':00Z' : localStr + 'Z');
  const tzWall = new Date(asUTC.toLocaleString('en-US', { timeZone: tz }));
  const utcWall = new Date(asUTC.toLocaleString('en-US', { timeZone: 'UTC' }));
  const offset = tzWall.getTime() - utcWall.getTime();
  return new Date(asUTC.getTime() - offset);
}

/** Format a UTC instant for display in a given timezone. */
export function formatInTz(date: Date | string, tz: string, withDate = true): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      ...(withDate ? { month: 'short', day: 'numeric' } : {}),
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(date));
  } catch { return new Date(date).toLocaleString(); }
}

/** Short tz abbreviation, e.g. "GMT+2". */
export function tzAbbrev(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch { return tz; }
}
