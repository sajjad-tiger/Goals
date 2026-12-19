import { RecurrenceType } from '../types';

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(key: string, delta: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey).getTime();
  const b = parseDateKey(toKey).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function startOfWeekKey(key: string, weekStartsOn: 0 | 1 = 1): string {
  const dt = parseDateKey(key);
  const dow = dt.getDay();
  const diff = (dow - weekStartsOn + 7) % 7;
  dt.setDate(dt.getDate() - diff);
  return toDateKey(dt);
}

export function endOfWeekKey(key: string, weekStartsOn: 0 | 1 = 1): string {
  return addDays(startOfWeekKey(key, weekStartsOn), 6);
}

export function getMonthKey(key: string): string {
  return key.slice(0, 7);
}

export function getYearKey(key: string): string {
  return key.slice(0, 4);
}

export function getWeekday(key: string): number {
  return parseDateKey(key).getDay();
}

export function getDaysInRange(startKey: string, endKey: string): string[] {
  const days: string[] = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 400) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
    guard++;
  }
  return days;
}

export function getLastNDays(endKey: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(addDays(endKey, -i));
  }
  return out;
}

export function getNextRecurrenceDate(
  currentKey: string,
  recurrence: RecurrenceType,
  intervalDays = 1
): string | null {
  if (recurrence === 'none') return null;
  const base = currentKey || toDateKey();
  const dt = parseDateKey(base);
  switch (recurrence) {
    case 'daily':
      dt.setDate(dt.getDate() + 1);
      return toDateKey(dt);
    case 'weekly':
      dt.setDate(dt.getDate() + 7);
      return toDateKey(dt);
    case 'monthly': {
      const targetDay = dt.getDate();
      dt.setDate(1);
      dt.setMonth(dt.getMonth() + 1);
      const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      dt.setDate(Math.min(targetDay, maxDay));
      return toDateKey(dt);
    }
    case 'yearly': {
      const targetDay = dt.getDate();
      dt.setDate(1);
      dt.setFullYear(dt.getFullYear() + 1);
      const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
      dt.setDate(Math.min(targetDay, maxDay));
      return toDateKey(dt);
    }
    case 'custom': {
      const safe = Math.max(1, Math.floor(intervalDays || 1));
      dt.setDate(dt.getDate() + safe);
      return toDateKey(dt);
    }
    default:
      return null;
  }
}

export function formatReadableDate(key: string, lang: 'en' | 'ur' = 'en'): string {
  if (!key) return '';
  const dt = parseDateKey(key);
  const locale = lang === 'ur' ? 'ur-PK' : 'en-US';
  try {
    return dt.toLocaleDateString(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return key;
  }
}

export function formatShortDate(key: string, lang: 'en' | 'ur' = 'en'): string {
  if (!key) return '';
  const dt = parseDateKey(key);
  const locale = lang === 'ur' ? 'ur-PK' : 'en-US';
  try {
    return dt.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return key;
  }
}

export function getGreetingKey(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function isOverdueTask(dueDate: string, completed: boolean, skipped: boolean | undefined, todayKey: string): boolean {
  if (completed || skipped || !dueDate) return false;
  return dueDate < todayKey;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
