/** Dates are shown in the user's own language. */

/** A moment, in the user's time zone. */
export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, { timeStyle: 'medium' });
}

/**
 * A calendar day (YYYY-MM-DD) as the API counts it, which is in UTC. Without timeZone, users
 * west of Greenwich would see the day before.
 */
export function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
