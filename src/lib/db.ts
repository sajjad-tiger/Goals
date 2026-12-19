import { openDB, IDBPDatabase } from 'idb';
import { AppData, AppSnapshot, DEFAULT_CATEGORIES } from '../types';
import { createEmptyAppData, createSeedAppData } from './seed';
import { generateId } from './date';

const DB_NAME = 'goals-offline-db';
const DB_VERSION = 1;
const STATE_STORE = 'state';
const SNAPSHOT_STORE = 'snapshots';
const CURRENT_KEY = 'current';
const MAX_SNAPSHOTS = 12;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STATE_STORE)) {
          db.createObjectStore(STATE_STORE);
        }
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
          db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export function isValidAppData(candidate: unknown): candidate is AppData {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<AppData>;
  return (
    Array.isArray(obj.tasks) &&
    Array.isArray(obj.goals) &&
    Array.isArray(obj.habits) &&
    Array.isArray(obj.habitLogs) &&
    Array.isArray(obj.categories) &&
    typeof obj.settings === 'object' &&
    obj.settings !== null
  );
}

/**
 * Non-destructive migration for existing v1 IndexedDB users:
 * preserves every task, goal, habit, log, review, custom category, and setting.
 */
export function migrateAppData(raw: AppData): AppData {
  const defaultColorMap = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c.color]));
  const categories = raw.categories.map((cat) => {
    // Only upgrade untouched default categories to the new vibrant v2 palette
    const v2 = defaultColorMap.get(cat.id);
    if (cat.isDefault && v2 && ['#0F766E', '#14B8A6', '#E11D48', '#64748B'].includes(cat.color)) {
      return { ...cat, color: v2 };
    }
    return cat;
  });

  const existingIds = new Set(categories.map((c) => c.id));
  for (const dc of DEFAULT_CATEGORIES) {
    if (!existingIds.has(dc.id) && raw.version < 2) {
      categories.push({ ...dc });
    }
  }

  return {
    ...raw,
    version: 2,
    categories,
    weeklyReviews: Array.isArray(raw.weeklyReviews) ? raw.weeklyReviews : [],
    quickNotes: Array.isArray(raw.quickNotes) ? raw.quickNotes : [],
    customQuotes: Array.isArray(raw.customQuotes) ? raw.customQuotes : [],
    focusSessions: Array.isArray(raw.focusSessions) ? raw.focusSessions : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    settings: {
      ...raw.settings,
      showDailyQuoteWidget: raw.settings.showDailyQuoteWidget ?? true,
      enabledQuoteSets: raw.settings.enabledQuoteSets ?? ['built_in', 'public_domain', 'custom'],
      favoriteQuoteIds: raw.settings.favoriteQuoteIds ?? [],
      reduceMotion: raw.settings.reduceMotion ?? false,
      streakFreezeDates: raw.settings.streakFreezeDates ?? [],
      firstUsedAt: raw.settings.firstUsedAt ?? new Date().toISOString(),
      // Existing returning users with data skip onboarding automatically!
      onboardingDone:
        typeof raw.settings.onboardingDone === 'boolean'
          ? raw.settings.onboardingDone
          : raw.tasks.length > 0 || raw.goals.length > 0 || raw.habits.length > 0,
    },
  };
}

export async function loadAppData(): Promise<{ data: AppData; isFirstLaunch: boolean }> {
  try {
    const db = await getDb();
    const existing = await db.get(STATE_STORE, CURRENT_KEY);
    if (isValidAppData(existing)) {
      const migrated = migrateAppData(existing);
      if (migrated.version !== existing.version) {
        await db.put(STATE_STORE, migrated, CURRENT_KEY);
      }
      return {
        data: migrated,
        isFirstLaunch: !migrated.settings.onboardingDone,
      };
    }
    // Brand new device: initialize clean empty state with onboarding flag false
    const fresh = createSeedAppData();
    fresh.version = 2;
    fresh.settings.firstUsedAt = new Date().toISOString();
    fresh.settings.onboardingDone = false;
    await db.put(STATE_STORE, fresh, CURRENT_KEY);
    return { data: fresh, isFirstLaunch: true };
  } catch (err) {
    console.warn('IndexedDB unavailable, falling back to memory seed:', err);
    const fallback = migrateAppData(createSeedAppData());
    fallback.settings.onboardingDone = true;
    return { data: fallback, isFirstLaunch: false };
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  const db = await getDb();
  await db.put(STATE_STORE, data, CURRENT_KEY);
}

export async function listSnapshots(): Promise<AppSnapshot[]> {
  try {
    const db = await getDb();
    const all = (await db.getAll(SNAPSHOT_STORE)) as AppSnapshot[];
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function createSnapshot(
  data: AppData,
  reason: AppSnapshot['reason'] = 'auto'
): Promise<AppSnapshot> {
  const snapshot: AppSnapshot = {
    id: generateId('snap'),
    createdAt: new Date().toISOString(),
    reason,
    summary: `${data.tasks.length} tasks · ${data.goals.length} goals · ${data.habits.length} habits`,
    data: JSON.parse(JSON.stringify(data)) as AppData,
  };
  const db = await getDb();
  await db.put(SNAPSHOT_STORE, snapshot);

  const all = (await db.getAll(SNAPSHOT_STORE)) as AppSnapshot[];
  const sorted = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const old of sorted.slice(MAX_SNAPSHOTS)) {
    await db.delete(SNAPSHOT_STORE, old.id);
  }
  return snapshot;
}

export async function deleteSnapshot(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(SNAPSHOT_STORE, id);
}

export async function clearSampleDataOnly(current: AppData): Promise<AppData> {
  const cleaned: AppData = {
    ...current,
    goals: current.goals.filter((g) => !g.isSample),
    tasks: current.tasks.filter((t) => !t.isSample),
    habits: current.habits.filter((h) => !h.isSample),
    habitLogs: current.habitLogs.filter((l) => {
      const parent = current.habits.find((h) => h.id === l.habitId);
      return parent && !parent.isSample;
    }),
    reviews: current.reviews.filter((r) => !r.isSample),
    settings: {
      ...current.settings,
      sampleDataCleared: true,
    },
  };
  await createSnapshot(current, 'pre-restore');
  await saveAppData(cleaned);
  return cleaned;
}

export async function resetAllLocalData(current: AppData): Promise<AppData> {
  const empty = createEmptyAppData(current.settings);
  empty.version = 2;
  empty.settings.onboardingDone = true;
  empty.settings.firstUsedAt = new Date().toISOString();
  await createSnapshot(current, 'pre-restore');
  await saveAppData(empty);
  return empty;
}

export function hasSampleData(data: AppData): boolean {
  return (
    data.goals.some((g) => g.isSample) ||
    data.tasks.some((t) => t.isSample) ||
    data.habits.some((h) => h.isSample)
  );
}

export async function requestPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return { supported: false, persisted: false };
  }
  try {
    const already = await navigator.storage.persisted();
    if (already) return { supported: true, persisted: true };
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: granted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function checkPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persisted();
    return { supported: true, persisted };
  } catch {
    return { supported: true, persisted: false };
  }
}
