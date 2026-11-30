/** Dates are shown in the user's own language and time zone. */

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, { timeStyle: 'medium' });
}
