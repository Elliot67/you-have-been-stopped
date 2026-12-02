/**
 * Formats a remaining duration for the countdown timer: `m:ss`, or `h:mm:ss` from one hour.
 * Partial seconds are rounded up, so `0:00` is only shown once the time is really over.
 */
export function formatTimer(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/** Total minutes → hours and minutes, for the budget inputs. */
export function splitMinutes(totalMinutes: number): { hours: number; minutes: number } {
  const total = Math.max(0, Math.round(totalMinutes));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/**
 * Human duration, same in English and French: `45 s`, `15 min`, `1 h`, `1 h 30 min`.
 * Seconds are only shown under one minute; above, the value is rounded down to the minute.
 */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  if (total < 60) return `${total} s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}
