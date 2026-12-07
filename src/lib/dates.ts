/** All dates are handled in the device's local timezone, as YYYY-MM-DD strings. */

export function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return toKey(new Date());
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function shiftKey(key: string, days: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}

export function isToday(key: string): boolean {
  return key === todayKey();
}

export function formatKey(key: string, opts?: Intl.DateTimeFormatOptions): string {
  const date = fromKey(key);
  return new Intl.DateTimeFormat(undefined, opts ?? { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
}

export function relativeLabel(key: string): string {
  if (isToday(key)) return 'Today';
  if (key === shiftKey(todayKey(), -1)) return 'Yesterday';
  if (key === shiftKey(todayKey(), 1)) return 'Tomorrow';
  return formatKey(key, { weekday: 'long', month: 'short', day: 'numeric' });
}
