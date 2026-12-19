import {
  AppData,
  Category,
  DailyReview,
  Goal,
  Habit,
  HabitLog,
  Language,
  SkipReason,
  Task,
} from '../types';
import { addDays, formatShortDate, getLastNDays } from './date';
import { computeGoalProgress } from './progress';
import { calculateHabitStreak } from './streaks';

export interface ScorecardData {
  periodLabel: string;
  startDate: string;
  endDate: string;
  tasksCompleted: number;
  tasksTotal: number;
  completionRate: number;
  bestDay: { date: string; completed: number; rate: number } | null;
  topSkipReasons: Array<{ reason: SkipReason; count: number }>;
  activeStreakLeaders: Array<{ habitTitle: string; current: number; unit: 'days' | 'weeks' }>;
  goalMovers: Array<{ title: string; percent: number }>;
  plainSummary: string;
}

const SKIP_LABELS_EN: Record<SkipReason, string> = {
  tired: 'Low energy / tired',
  no_time: 'Not enough time',
  forgot: 'Forgot',
  not_important: 'Not important',
  other: 'Other',
};

const SKIP_LABELS_UR: Record<SkipReason, string> = {
  tired: 'تھکن / کم توانائی',
  no_time: 'وقت کی کمی',
  forgot: 'بھول گئے',
  not_important: 'زیادہ اہم نہیں تھا',
  other: 'دوسری وجہ',
};

export function getSkipReasonLabel(reason: SkipReason, lang: Language): string {
  return lang === 'ur' ? SKIP_LABELS_UR[reason] : SKIP_LABELS_EN[reason];
}

export function computeScorecard(
  data: AppData,
  daysCount: 7 | 30,
  todayKey: string,
  lang: Language
): ScorecardData {
  const days = getLastNDays(todayKey, daysCount);
  const startDate = days[0];
  const endDate = days[days.length - 1];
  const daySet = new Set(days);

  const periodTasks = data.tasks.filter(
    (t) => (t.dueDate && daySet.has(t.dueDate)) || (t.completedAt && daySet.has(t.completedAt.slice(0, 10)))
  );
  const completedTasks = periodTasks.filter((t) => t.completed);
  const completionRate =
    periodTasks.length > 0
      ? Math.round((completedTasks.length / periodTasks.length) * 100)
      : 0;

  // Best day by completed count (tasks + habits)
  const dayStats = days.map((dk) => {
    const tDone = data.tasks.filter(
      (t) => t.completed && ((t.completedAt && t.completedAt.slice(0, 10) === dk) || (!t.completedAt && t.dueDate === dk))
    ).length;
    const hDone = data.habitLogs.filter((l) => l.date === dk && l.completed).length;
    const tDue = data.tasks.filter((t) => t.dueDate === dk).length;
    const completed = tDone + hDone;
    const denom = Math.max(1, tDue + data.habits.filter((h) => !h.archived).length);
    return { date: dk, completed, rate: Math.min(100, Math.round((completed / denom) * 100)) };
  });

  const bestDay = dayStats
    .filter((d) => d.completed > 0)
    .sort((a, b) => b.completed - a.completed || b.rate - a.rate)[0] ?? null;

  // Most-skipped reasons across tasks and daily reviews
  const reasonCounts = new Map<SkipReason, number>();
  for (const t of data.tasks) {
    if (t.skipped && t.skippedReason && (!t.skippedDate || daySet.has(t.skippedDate))) {
      reasonCounts.set(t.skippedReason, (reasonCounts.get(t.skippedReason) || 0) + 1);
    }
  }
  for (const rev of data.reviews) {
    if (!daySet.has(rev.date)) continue;
    for (const reason of Object.values(rev.skippedReasons || {})) {
      reasonCounts.set(reason, (reasonCounts.get(reason) || 0) + 1);
    }
  }
  const topSkipReasons = Array.from(reasonCounts.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  const activeStreakLeaders = data.habits
    .filter((h) => !h.archived)
    .map((h) => {
      const s = calculateHabitStreak(h, data.habitLogs, todayKey, data.settings.weekStartsOn);
      return {
        habitTitle: h.title,
        current: s.current,
        unit: (h.scheduleType === 'weekly_count' ? 'weeks' : 'days') as 'days' | 'weeks',
      };
    })
    .filter((x) => x.current > 0)
    .sort((a, b) => b.current - a.current)
    .slice(0, 4);

  const goalMovers = data.goals
    .filter((g) => !g.archived && g.horizon !== 'lifetime')
    .map((g) => ({
      title: g.title,
      percent: computeGoalProgress(g.id, data.goals, data.tasks).percent,
    }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 4);

  const periodLabel =
    daysCount === 7
      ? lang === 'ur'
        ? 'گزشتہ 7 دن'
        : 'Last 7 days'
      : lang === 'ur'
        ? 'گزشتہ 30 دن'
        : 'Last 30 days';

  const name = data.profile.nickname || data.profile.name || '';
  const topReason = topSkipReasons[0];
  let plainSummary = '';
  if (lang === 'ur') {
    const intro = name ? `${name}، ` : '';
    if (completedTasks.length === 0) {
      plainSummary = `${intro}اس عرصے میں ابھی کوئی مکمل کام درج نہیں ہے۔ کل کے لیے ایک چھوٹا سا کام چن کر دوبارہ آغاز کریں۔`;
    } else {
      plainSummary = `${intro}آپ نے ${periodTasks.length} میں سے ${completedTasks.length} کام (${completionRate}%) مکمل کیے۔`;
      if (bestDay) {
        plainSummary += ` آپ کا بہترین دن ${formatShortDate(bestDay.date, 'ur')} رہا۔`;
      }
      if (topReason) {
        plainSummary += ` زیادہ تر کام چھوڑنے کی وجہ "${getSkipReasonLabel(topReason.reason, 'ur')}" رہی — اگلے دن کا منصوبہ ہلکا رکھیں۔`;
      }
    }
  } else {
    const intro = name ? `${name}, ` : '';
    if (completedTasks.length === 0) {
      plainSummary = `${intro}there are no completed tasks recorded in this window yet. Pick one small win for tomorrow to rebuild momentum.`;
    } else {
      plainSummary = `${intro}you finished ${completedTasks.length} of ${periodTasks.length} tasks (${completionRate}%).`;
      if (bestDay) {
        plainSummary += ` Your strongest day was ${formatShortDate(bestDay.date, 'en')} with ${bestDay.completed} wins.`;
      }
      if (topReason) {
        plainSummary += ` Most skips came from "${getSkipReasonLabel(topReason.reason, 'en').toLowerCase()}" — consider trimming one item next time.`;
      }
    }
  }

  return {
    periodLabel,
    startDate,
    endDate,
    tasksCompleted: completedTasks.length,
    tasksTotal: periodTasks.length,
    completionRate,
    bestDay,
    topSkipReasons,
    activeStreakLeaders,
    goalMovers,
    plainSummary,
  };
}

export function buildWhatsAppSummary(
  data: AppData,
  scope: 'daily' | 'weekly' | 'monthly',
  todayKey: string,
  lang: Language
): string {
  const name = data.profile.nickname || data.profile.name;
  const headerName = name ? ` — ${name}` : '';

  if (scope === 'daily') {
    const todayTasks = data.tasks.filter((t) => t.dueDate === todayKey);
    const done = todayTasks.filter((t) => t.completed);
    const left = todayTasks.filter((t) => !t.completed && !t.skipped);
    const habitsDone = data.habits.filter(
      (h) => !h.archived && data.habitLogs.some((l) => l.habitId === h.id && l.date === todayKey && l.completed)
    );
    const review = data.reviews.find((r) => r.date === todayKey);

    if (lang === 'ur') {
      const lines = [
        `*آج کا خلاصہ${headerName}* (${todayKey})`,
        `مکمل کام: ${done.length}/${todayTasks.length}`,
        `عادتیں: ${habitsDone.length}/${data.habits.filter((h) => !h.archived).length}`,
      ];
      if (done.length) {
        lines.push('', '*مکمل:*', ...done.map((t) => `✅ ${t.title}`));
      }
      if (left.length) {
        lines.push('', '*باقی:*', ...left.map((t) => `⬜ ${t.title}`));
      }
      if (review?.reflection) {
        lines.push('', `*خیال:* ${review.reflection}`);
      }
      lines.push('', '— Developed by Grashie Technologix (https://grashietechnologix.com/)');
      return lines.join('\n');
    }

    const lines = [
      `*Daily Summary${headerName}* (${todayKey})`,
      `Tasks: ${done.length}/${todayTasks.length} completed`,
      `Habits: ${habitsDone.length}/${data.habits.filter((h) => !h.archived).length} done`,
    ];
    if (done.length) {
      lines.push('', '*Done:*', ...done.map((t) => `✅ ${t.title}`));
    }
    if (left.length) {
      lines.push('', '*Remaining:*', ...left.map((t) => `⬜ ${t.title}`));
    }
    if (review?.rating) {
      lines.push('', `Day rating: ${review.rating}/5`);
    }
    if (review?.reflection) {
      lines.push(`Reflection: ${review.reflection}`);
    }
    lines.push('', '— Developed by Grashie Technologix (https://grashietechnologix.com/)');
    return lines.join('\n');
  }

  const daysCount = scope === 'weekly' ? 7 : 30;
  const card = computeScorecard(data, daysCount, todayKey, lang);
  const title =
    lang === 'ur'
      ? scope === 'weekly'
        ? `*ہفتہ وار خلاصہ${headerName}*`
        : `*ماہانہ خلاصہ${headerName}*`
      : scope === 'weekly'
        ? `*Weekly Summary${headerName}*`
        : `*Monthly Summary${headerName}*`;

  const lines = [
    `${title} (${card.startDate} → ${card.endDate})`,
    lang === 'ur'
      ? `تکمیل کی شرح: ${card.completionRate}% (${card.tasksCompleted}/${card.tasksTotal})`
      : `Completion rate: ${card.completionRate}% (${card.tasksCompleted}/${card.tasksTotal})`,
  ];
  if (card.bestDay) {
    lines.push(
      lang === 'ur'
        ? `بہترین دن: ${card.bestDay.date} (${card.bestDay.completed} کامیابیاں)`
        : `Best day: ${card.bestDay.date} (${card.bestDay.completed} wins)`
    );
  }
  if (card.goalMovers.length) {
    lines.push('', lang === 'ur' ? '*اہداف کی پیش رفت:*' : '*Goal Progress:*');
    for (const g of card.goalMovers) {
      lines.push(`• ${g.title}: ${g.percent}%`);
    }
  }
  lines.push('', card.plainSummary);
  lines.push('', '— Developed by Grashie Technologix (https://grashietechnologix.com/)');
  return lines.join('\n');
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const s = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvExport(data: AppData): string {
  const catMap = new Map<string, Category>(data.categories.map((c) => [c.id, c]));
  const goalMap = new Map<string, Goal>(data.goals.map((g) => [g.id, g]));

  const rows: string[] = [
    ['Type', 'Title', 'Horizon', 'Category', 'Priority', 'DueOrTargetDate', 'Status', 'ProgressOrStreak', 'LinkedGoal', 'Notes']
      .map(escapeCsvCell)
      .join(','),
  ];

  for (const g of data.goals) {
    const p = computeGoalProgress(g.id, data.goals, data.tasks).percent;
    rows.push(
      [
        'Goal',
        g.title,
        g.horizon,
        catMap.get(g.categoryId)?.name ?? g.categoryId,
        '',
        g.targetDate,
        g.archived ? 'Archived' : g.completedAt ? 'Completed' : 'Active',
        `${p}%`,
        g.parentGoalId ? goalMap.get(g.parentGoalId)?.title ?? '' : '',
        g.whyItMatters,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const t of data.tasks) {
    rows.push(
      [
        'Task',
        t.title,
        t.horizon,
        catMap.get(t.categoryId)?.name ?? t.categoryId,
        t.priority,
        t.dueDate,
        t.completed ? 'Completed' : t.skipped ? 'Skipped' : 'Open',
        t.subtasks.length ? `${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length} subtasks` : '',
        t.goalId ? goalMap.get(t.goalId)?.title ?? '' : '',
        t.notes ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const h of data.habits) {
    rows.push(
      [
        'Habit',
        h.title,
        h.scheduleType,
        catMap.get(h.categoryId)?.name ?? h.categoryId,
        '',
        h.targetTime ?? '',
        h.archived ? 'Archived' : 'Active',
        `${data.habitLogs.filter((l) => l.habitId === h.id && l.completed).length} logs`,
        h.goalId ? goalMap.get(h.goalId)?.title ?? '' : '',
        h.notes ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return rows.join('\n');
}

export function buildChartSeries(
  tasks: Task[],
  habits: Habit[],
  habitLogs: HabitLog[],
  categories: Category[],
  todayKey: string,
  daysCount: number
) {
  const days = getLastNDays(todayKey, daysCount);
  const dailySeries = days.map((dk) => {
    const due = tasks.filter((t) => t.dueDate === dk);
    const done = due.filter((t) => t.completed).length;
    const rate = due.length > 0 ? Math.round((done / due.length) * 100) : 0;
    const hDone = habitLogs.filter((l) => l.date === dk && l.completed).length;
    return {
      date: dk,
      label: dk.slice(5),
      completed: done,
      total: due.length,
      rate,
      habitsDone: hDone,
    };
  });

  // Weekly rollups (last 6 weeks)
  const weeklySeries = [];
  for (let w = 5; w >= 0; w--) {
    const end = addDays(todayKey, -w * 7);
    const start = addDays(end, -6);
    const windowDays = new Set(getLastNDays(end, 7));
    const due = tasks.filter((t) => t.dueDate && windowDays.has(t.dueDate));
    const done = due.filter((t) => t.completed).length;
    weeklySeries.push({
      label: start.slice(5),
      completed: done,
      total: due.length,
      rate: due.length > 0 ? Math.round((done / due.length) * 100) : 0,
    });
  }

  // Monthly rollups (last 4 months)
  const monthlySeries = [];
  for (let m = 3; m >= 0; m--) {
    const d = new Date(todayKey + 'T12:00:00');
    d.setMonth(d.getMonth() - m);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const due = tasks.filter((t) => t.dueDate && t.dueDate.startsWith(prefix));
    const done = due.filter((t) => t.completed).length;
    monthlySeries.push({
      label: prefix.slice(2),
      completed: done,
      total: due.length,
      rate: due.length > 0 ? Math.round((done / due.length) * 100) : 0,
    });
  }

  // Category breakdown
  const categorySeries = categories
    .map((cat) => {
      const catTasks = tasks.filter((t) => t.categoryId === cat.id);
      const done = catTasks.filter((t) => t.completed).length;
      return {
        name: cat.name,
        color: cat.color,
        completed: done,
        total: catTasks.length,
        rate: catTasks.length > 0 ? Math.round((done / catTasks.length) * 100) : 0,
      };
    })
    .filter((c) => c.total > 0);

  // Habit consistency
  const habitSeries = habits
    .filter((h) => !h.archived)
    .map((h) => {
      const s = calculateHabitStreak(h, habitLogs, todayKey);
      return {
        name: h.title.length > 18 ? h.title.slice(0, 17) + '…' : h.title,
        rate: s.rateLast30,
        streak: s.current,
      };
    });

  return { dailySeries, weeklySeries, monthlySeries, categorySeries, habitSeries };
}

export function getReviewForDate(reviews: DailyReview[], dateKey: string): DailyReview {
  return (
    reviews.find((r) => r.date === dateKey) ?? {
      date: dateKey,
      rating: 0,
      reflection: '',
      skippedReasons: {},
      updatedAt: new Date().toISOString(),
    }
  );
}
