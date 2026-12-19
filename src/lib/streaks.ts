import { Habit, HabitLog } from '../types';
import { addDays, getWeekday, startOfWeekKey } from './date';

export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.archived || habit.paused) return false;
  if (habit.scheduleType === 'daily') return true;
  if (habit.scheduleType === 'weekdays') {
    const dow = getWeekday(dateKey);
    return habit.weekdays.length === 0 ? true : habit.weekdays.includes(dow);
  }
  return true;
}

export function getHabitCompletionMap(logs: HabitLog[], habitId: string): Set<string> {
  const set = new Set<string>();
  for (const l of logs) {
    if (l.habitId === habitId && l.completed) set.add(l.date);
  }
  return set;
}

export interface StreakStats {
  current: number;
  longest: number;
  forgivenDaysUsed: number;
  frozenDaysInStreak: number;
  completedLast30: number;
  targetLast30: number;
  rateLast30: number;
  weeklyCompleted: number;
  weeklyTarget: number;
}

/**
 * Computes a forgiving habit streak that:
 * - Respects freeze days (vacation / sick days) without breaking streaks
 * - Forgives ONE missed scheduled day (two consecutive un-frozen misses reset it)
 */
export function calculateHabitStreak(
  habit: Habit,
  logs: HabitLog[],
  todayKey: string,
  weekStartsOn: 0 | 1 = 1,
  freezeDates: string[] = []
): StreakStats {
  const doneSet = getHabitCompletionMap(logs, habit.id);
  const freezeSet = new Set(freezeDates);

  const weekStart = startOfWeekKey(todayKey, weekStartsOn);
  let weeklyCompleted = 0;
  for (let i = 0; i < 7; i++) {
    if (doneSet.has(addDays(weekStart, i))) weeklyCompleted++;
  }
  const weeklyTarget =
    habit.scheduleType === 'daily'
      ? 7
      : habit.scheduleType === 'weekdays'
        ? Math.max(1, habit.weekdays.length)
        : Math.max(1, Math.min(7, habit.timesPerWeek || 3));

  if (habit.scheduleType === 'weekly_count') {
    let current = 0;
    let forgiven = 0;
    let missedInRow = 0;
    for (let w = 0; w < 52; w++) {
      const ws = addDays(weekStart, -w * 7);
      let hits = 0;
      let frozenCount = 0;
      for (let d = 0; d < 7; d++) {
        const dk = addDays(ws, d);
        if (doneSet.has(dk)) hits++;
        if (freezeSet.has(dk)) frozenCount++;
      }
      if (hits >= weeklyTarget || (frozenCount >= 3 && current > 0)) {
        if (hits >= weeklyTarget) current++;
        missedInRow = 0;
      } else if (w === 0) {
        continue;
      } else {
        missedInRow++;
        if (missedInRow === 1 && current > 0 && forgiven === 0) {
          forgiven++;
        } else {
          break;
        }
      }
    }

    let longest = 0;
    let run = 0;
    let runMiss = 0;
    for (let w = 51; w >= 0; w--) {
      const ws = addDays(weekStart, -w * 7);
      let hits = 0;
      for (let d = 0; d < 7; d++) {
        if (doneSet.has(addDays(ws, d))) hits++;
      }
      if (hits >= weeklyTarget) {
        run++;
        runMiss = 0;
        if (run > longest) longest = run;
      } else if (w !== 0) {
        runMiss++;
        if (runMiss > 1) run = 0;
      }
    }

    let completedLast30 = 0;
    for (let i = 0; i < 30; i++) {
      if (doneSet.has(addDays(todayKey, -i))) completedLast30++;
    }
    const targetLast30 = Math.max(1, Math.round((weeklyTarget / 7) * 30));
    return {
      current,
      longest: Math.max(longest, current),
      forgivenDaysUsed: forgiven,
      frozenDaysInStreak: 0,
      completedLast30,
      targetLast30,
      rateLast30: Math.min(100, Math.round((completedLast30 / targetLast30) * 100)),
      weeklyCompleted,
      weeklyTarget,
    };
  }

  let current = 0;
  let forgivenDaysUsed = 0;
  let frozenDaysInStreak = 0;
  let pendingForgiven = 0;
  let consecutiveMisses = 0;
  let started = false;

  for (let i = 0; i < 365; i++) {
    const dk = addDays(todayKey, -i);
    const done = doneSet.has(dk);
    const isFrozen = freezeSet.has(dk);

    if (done) {
      if (pendingForgiven > 0) {
        forgivenDaysUsed += pendingForgiven;
        pendingForgiven = 0;
      }
      current++;
      consecutiveMisses = 0;
      started = true;
      continue;
    }

    if (isFrozen) {
      // Freeze days never break a streak and do not consume the forgiven miss
      if (started) frozenDaysInStreak++;
      continue;
    }

    if (!isHabitScheduledOnDate(habit, dk) && !habit.paused) continue;
    if (habit.paused) continue;

    if (i === 0 && !started) continue;

    consecutiveMisses++;
    if (consecutiveMisses === 1) {
      pendingForgiven = 1;
      continue;
    }
    break;
  }

  if (current === 0) {
    forgivenDaysUsed = 0;
    frozenDaysInStreak = 0;
  }

  let longest = 0;
  let run = 0;
  let missRun = 0;
  for (let i = 364; i >= 0; i--) {
    const dk = addDays(todayKey, -i);
    if (freezeSet.has(dk)) continue;
    if (!isHabitScheduledOnDate(habit, dk)) continue;
    if (doneSet.has(dk)) {
      run++;
      missRun = 0;
      if (run > longest) longest = run;
    } else if (i !== 0) {
      missRun++;
      if (missRun > 1) run = 0;
    }
  }

  let completedLast30 = 0;
  let targetLast30 = 0;
  for (let i = 0; i < 30; i++) {
    const dk = addDays(todayKey, -i);
    if (freezeSet.has(dk)) continue;
    if (isHabitScheduledOnDate(habit, dk)) {
      targetLast30++;
      if (doneSet.has(dk)) completedLast30++;
    }
  }

  return {
    current,
    longest: Math.max(longest, current),
    forgivenDaysUsed: Math.min(1, forgivenDaysUsed),
    frozenDaysInStreak,
    completedLast30,
    targetLast30,
    rateLast30: targetLast30 > 0 ? Math.round((completedLast30 / targetLast30) * 100) : 0,
    weeklyCompleted,
    weeklyTarget,
  };
}

export interface HeatmapCell {
  date: string;
  count: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
  frozen: boolean;
}

export function buildHeatmapData(
  habits: Habit[],
  logs: HabitLog[],
  todayKey: string,
  days = 84,
  freezeDates: string[] = []
): HeatmapCell[] {
  const activeHabits = habits.filter((h) => !h.archived && !h.paused);
  const freezeSet = new Set(freezeDates);
  const doneByDate = new Map<string, Set<string>>();
  for (const l of logs) {
    if (!l.completed) continue;
    if (!doneByDate.has(l.date)) doneByDate.set(l.date, new Set());
    doneByDate.get(l.date)!.add(l.habitId);
  }

  const cells: HeatmapCell[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dk = addDays(todayKey, -i);
    const total = activeHabits.filter((h) => isHabitScheduledOnDate(h, dk)).length;
    const doneSet = doneByDate.get(dk);
    const count = activeHabits.filter((h) => doneSet?.has(h.id)).length;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count > 0) {
      const ratio = total > 0 ? count / total : 1;
      if (ratio >= 0.99) level = 4;
      else if (ratio >= 0.65) level = 3;
      else if (ratio >= 0.35) level = 2;
      else level = 1;
    }
    cells.push({ date: dk, count, total, level, frozen: freezeSet.has(dk) });
  }
  return cells;
}

export function buildSingleHabitHeatmap(
  habit: Habit,
  logs: HabitLog[],
  todayKey: string,
  days = 28,
  freezeDates: string[] = []
): Array<{ date: string; done: boolean; frozen: boolean }> {
  const doneSet = getHabitCompletionMap(logs, habit.id);
  const freezeSet = new Set(freezeDates);
  const cells: Array<{ date: string; done: boolean; frozen: boolean }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const dk = addDays(todayKey, -i);
    cells.push({ date: dk, done: doneSet.has(dk), frozen: freezeSet.has(dk) });
  }
  return cells;
}
