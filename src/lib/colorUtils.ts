import { AppData } from '../types';
import { diffDays } from './date';

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export function getGreetingPeriod(hour: number): GreetingPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return `rgba(79, 70, 229, ${alpha})`;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(79, 70, 229, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Shows the 14-day backup reminder ONLY when the user has real (non-sample) data
 * AND 14+ days have elapsed since their last backup (or since firstUsedAt if never backed up).
 */
export function isBackupReminderDue(data: AppData, todayKey: string): boolean {
  const hasRealData =
    data.tasks.some((t) => !t.isSample) ||
    data.goals.some((g) => !g.isSample) ||
    data.habits.some((h) => !h.isSample) ||
    (data.quickNotes ?? []).length > 0;

  if (!hasRealData) return false;

  const referenceIso = data.settings.lastBackupAt || data.settings.firstUsedAt;
  if (!referenceIso) return false;

  const refDateKey = referenceIso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(refDateKey)) return false;

  return diffDays(refDateKey, todayKey) >= 14;
}

export function detectInAppBrowser(userAgent: string): boolean {
  return /(FBAN|FBAV|Instagram|Line\/|MicroMessenger|Twitter|LinkedInApp|Snapchat|TikTok|WebView|; wv\))/i.test(
    userAgent
  );
}
