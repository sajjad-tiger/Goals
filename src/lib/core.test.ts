import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, getNextRecurrenceDate } from './date';
import {
  assessDailyLoad,
  computeGoalProgress,
  getGoalAncestry,
  suggestSubtasks,
} from './progress';
import { calculateHabitStreak } from './streaks';
import { MOTIVATION_LIBRARY, pickMotivationLine } from './motivation';
import { buildCsvExport, buildWhatsAppSummary, computeScorecard } from './summary';
import { createEmptyAppData, createSeedAppData } from './seed';
import { migrateAppData } from './db';
import { getGreetingPeriod, isBackupReminderDue } from './colorUtils';
import { DEVELOPER_NAME, DEVELOPER_URL, PACK_TEMPLATES } from '../types';
import type { AppData, Goal, Habit, HabitLog, Task } from '../types';

test('upward horizon rollup propagates daily task completion to lifetime goal', () => {
  const now = new Date().toISOString();
  const goals: Goal[] = [
    { id: 'life', title: 'Life', horizon: 'lifetime', categoryId: 'health', targetDate: '', whyItMatters: '', milestones: [], archived: false, createdAt: now, updatedAt: now },
    { id: 'year', title: 'Year', horizon: 'yearly', categoryId: 'health', targetDate: '', whyItMatters: '', milestones: [], parentGoalId: 'life', archived: false, createdAt: now, updatedAt: now },
    { id: 'month', title: 'Month', horizon: 'monthly', categoryId: 'health', targetDate: '', whyItMatters: '', milestones: [], parentGoalId: 'year', archived: false, createdAt: now, updatedAt: now },
    { id: 'week', title: 'Week', horizon: 'weekly', categoryId: 'health', targetDate: '', whyItMatters: '', milestones: [], parentGoalId: 'month', archived: false, createdAt: now, updatedAt: now },
  ];
  const tasks: Task[] = [
    { id: 't1', title: 'Walk 1', horizon: 'daily', categoryId: 'health', priority: 'medium', dueDate: '2026-12-18', recurrence: 'none', tags: [], subtasks: [], goalId: 'week', completed: true, createdAt: now, updatedAt: now },
    { id: 't2', title: 'Walk 2', horizon: 'daily', categoryId: 'health', priority: 'medium', dueDate: '2026-12-18', recurrence: 'none', tags: [], subtasks: [], goalId: 'week', completed: false, createdAt: now, updatedAt: now },
  ];

  assert.equal(computeGoalProgress('week', goals, tasks).percent, 50);
  assert.equal(computeGoalProgress('month', goals, tasks).percent, 50);
  assert.equal(computeGoalProgress('year', goals, tasks).percent, 50);
  assert.equal(computeGoalProgress('life', goals, tasks).percent, 50);
  assert.deepEqual(getGoalAncestry('month', goals).map((g) => g.id), ['month', 'year', 'life']);
});

test('forgiving habit streak forgives one missed day, resets on two, and respects freeze days', () => {
  const today = '2026-12-18';
  const habit: Habit = {
    id: 'h1',
    title: 'Walk',
    categoryId: 'health',
    scheduleType: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    timesPerWeek: 7,
    archived: false,
    createdAt: today,
  };

  // Completed today, missed yesterday (-1), completed -2, -3, -4 => streak = 4, 1 forgiven day used
  const logsOneMiss: HabitLog[] = [0, -2, -3, -4].map((offset) => {
    const dk = addDays(today, offset);
    return { id: `h1_${dk}`, habitId: 'h1', date: dk, completed: true };
  });
  const s1 = calculateHabitStreak(habit, logsOneMiss, today);
  assert.equal(s1.current, 4);
  assert.equal(s1.forgivenDaysUsed, 1);

  // Completed today, missed -1 and -2, completed -3 => streak = 1 (reset!)
  const logsTwoMiss: HabitLog[] = [0, -3].map((offset) => {
    const dk = addDays(today, offset);
    return { id: `h1_${dk}`, habitId: 'h1', date: dk, completed: true };
  });
  const s2 = calculateHabitStreak(habit, logsTwoMiss, today);
  assert.equal(s2.current, 1);
  assert.equal(s2.forgivenDaysUsed, 0);

  // Completed today and -3, frozen on -1 and -2 => streak = 2, frozenDaysInStreak = 2, forgiven = 0!
  const frozen = [addDays(today, -1), addDays(today, -2)];
  const s3 = calculateHabitStreak(habit, logsTwoMiss, today, 1, frozen);
  assert.equal(s3.current, 2);
  assert.equal(s3.frozenDaysInStreak, 2);
  assert.equal(s3.forgivenDaysUsed, 0);
});

test('motivation library supports 100+ EN/UR lines, custom lines, sets, and favorites', () => {
  const originals = MOTIVATION_LIBRARY.filter((m) => !m.author);
  assert.ok(originals.length >= 100, `Expected 100+ original lines, got ${originals.length}`);
  assert.ok(originals.every((m) => m.en.length > 5 && m.ur.length > 4));

  const first = pickMotivationLine({ situation: 'start_day', tone: 'friendly', seedIndex: 0 });
  const second = pickMotivationLine({ situation: 'start_day', tone: 'friendly', lastId: first.id, seedIndex: 0 });
  assert.notEqual(first.id, second.id);

  const customOnly = pickMotivationLine({
    situation: 'start_day',
    tone: 'friendly',
    enabledSets: ['custom'],
    customLines: [{ id: 'c1', situation: 'start_day', tone: 'friendly', en: 'Stay calm and steady.', ur: 'پُرسکون رہیں۔' }],
  });
  assert.equal(customOnly.id, 'c1');

  const favPick = pickMotivationLine({
    situation: 'start_day',
    tone: 'friendly',
    favoriteIds: ['pd-02'],
    preferFavorites: true,
  });
  assert.equal(favPick.id, 'pd-02');
});

test('daily load assessor warns when overloaded and subtask suggester splits big tasks', () => {
  const now = new Date().toISOString();
  const tasks: Task[] = Array.from({ length: 7 }, (_, i) => ({
    id: `t${i}`,
    title: `Task ${i}`,
    horizon: 'daily',
    categoryId: 'work',
    priority: 'medium',
    dueDate: '2026-12-18',
    recurrence: 'none',
    tags: [],
    subtasks: [],
    completed: false,
    createdAt: now,
    updatedAt: now,
  }));
  const load = assessDailyLoad(tasks, 6);
  assert.equal(load.overloaded, true);
  assert.equal(load.recommendedDropCount, 1);

  const steps = suggestSubtasks('Prepare quarterly presentation for team', 'en');
  assert.ok(steps && steps.length >= 3);
  assert.equal(suggestSubtasks('Buy milk', 'en'), null);
});

test('recurrence date math handles daily, weekly, monthly clamping, yearly, and custom', () => {
  assert.equal(getNextRecurrenceDate('2026-12-18', 'daily'), '2026-12-19');
  assert.equal(getNextRecurrenceDate('2026-12-18', 'weekly'), '2026-12-25');
  assert.equal(getNextRecurrenceDate('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(getNextRecurrenceDate('2026-12-18', 'yearly'), '2027-12-18');
  assert.equal(getNextRecurrenceDate('2026-12-18', 'custom', 4), '2026-12-22');
});

test('scorecard, WhatsApp summary footer credit, and import-safe CSV export', () => {
  const today = '2026-12-18';
  const seed = createSeedAppData(today);
  const card = computeScorecard(seed, 7, today, 'en');
  assert.ok(card.tasksTotal > 0);
  assert.ok(card.plainSummary.length > 20);

  const wa = buildWhatsAppSummary(seed, 'daily', today, 'en');
  assert.match(wa, /\*Daily Summary\*/);
  assert.ok(wa.includes(DEVELOPER_NAME));
  assert.ok(wa.includes(DEVELOPER_URL));

  const waUr = buildWhatsAppSummary(seed, 'daily', today, 'ur');
  assert.match(waUr, /آج کا خلاصہ/);
  assert.ok(waUr.includes(DEVELOPER_NAME));

  const csv = buildCsvExport(seed);
  assert.ok(csv.startsWith('Type,Title,Horizon,Category'));
  assert.ok(csv.split('\n').length > 10);
});

test('migrateAppData preserves v1 user records and skips onboarding for existing users', () => {
  const now = new Date().toISOString();
  const legacyV1: AppData = {
    version: 1,
    profile: { name: 'Sara', nickname: '', photoDataUrl: '' },
    settings: {
      language: 'en',
      theme: 'light',
      accentColor: '#4F46E5',
      tone: 'friendly',
      showMotivation: true,
      celebrateSound: false,
      dailyTaskLimit: 6,
      reminders: { notificationsEnabled: false, morningCheckInTime: '08:00', eveningReviewTime: '20:30' },
      weekStartsOn: 1,
    },
    categories: [{ id: 'custom-art', name: 'Art', color: '#112233', icon: 'star' }],
    goals: [{ id: 'g1', title: 'Paint 10 pieces', horizon: 'yearly', categoryId: 'custom-art', targetDate: '', whyItMatters: 'Joy', milestones: [], archived: false, createdAt: now, updatedAt: now }],
    tasks: [{ id: 't1', title: 'Buy brushes', horizon: 'daily', categoryId: 'custom-art', priority: 'low', dueDate: '2026-12-18', recurrence: 'none', tags: [], subtasks: [], completed: false, createdAt: now, updatedAt: now }],
    habits: [],
    habitLogs: [],
    reviews: [],
    focusSessions: [],
  };

  const migrated = migrateAppData(legacyV1);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.tasks[0].title, 'Buy brushes');
  assert.equal(migrated.goals[0].title, 'Paint 10 pieces');
  assert.ok(migrated.categories.some((c) => c.id === 'custom-art' && c.color === '#112233'));
  assert.equal(migrated.settings.onboardingDone, true);
  assert.ok(Array.isArray(migrated.weeklyReviews));
  assert.ok(Array.isArray(migrated.quickNotes));
  assert.ok(Array.isArray(migrated.customQuotes));
});

test('isBackupReminderDue enforces real data and 14-day threshold', () => {
  const today = '2026-12-18';
  const seedOnly = createSeedAppData(today);
  seedOnly.settings.firstUsedAt = '2026-11-01T00:00:00.000Z';
  assert.equal(isBackupReminderDue(seedOnly, today), false);

  const realRecent = createEmptyAppData();
  realRecent.tasks = [{ id: 'r1', title: 'Real task', horizon: 'daily', categoryId: 'work', priority: 'medium', dueDate: today, recurrence: 'none', tags: [], subtasks: [], completed: false, createdAt: today, updatedAt: today }];
  realRecent.settings.firstUsedAt = '2026-12-10T00:00:00.000Z';
  assert.equal(isBackupReminderDue(realRecent, today), false);

  realRecent.settings.firstUsedAt = '2026-12-01T00:00:00.000Z';
  assert.equal(isBackupReminderDue(realRecent, today), true);

  realRecent.settings.lastBackupAt = '2026-12-12T00:00:00.000Z';
  assert.equal(isBackupReminderDue(realRecent, today), false);
});

test('greeting periods and pack templates integrity', () => {
  assert.equal(getGreetingPeriod(7), 'morning');
  assert.equal(getGreetingPeriod(14), 'afternoon');
  assert.equal(getGreetingPeriod(19), 'evening');
  assert.equal(getGreetingPeriod(23), 'night');

  assert.equal(PACK_TEMPLATES.length, 4);
  for (const pack of PACK_TEMPLATES) {
    assert.ok(pack.goals.length >= 1);
    assert.ok(pack.habits.length >= 1);
    assert.ok(pack.tasks.length >= 1);
  }
});
