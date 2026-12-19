import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Edit3,
  Flame,
  Lightbulb,
  Plus,
  RefreshCw,
  Star,
  Timer,
  Trash2,
} from 'lucide-react';
import { AppData, PRIORITY_COLORS, Task } from '../types';
import {
  addDays,
  formatReadableDate,
  formatShortDate,
  getGreetingKey,
  isOverdueTask,
} from '../lib/date';
import {
  assessDailyLoad,
  computeGoalProgress,
  shouldSuggestBreakdown,
  suggestSubtasks,
} from '../lib/progress';
import { isHabitScheduledOnDate, calculateHabitStreak } from '../lib/streaks';
import { formatMotivation, MotivationLine } from '../lib/motivation';
import { getGreetingPeriod, hexToRgba } from '../lib/colorUtils';
import { getTranslations } from '../lib/i18n';
import { CategoryIcon } from './CategoryIcon';
import { ProgressRing } from './ProgressRing';
import { EmptyState } from './EmptyState';

interface TodayScreenProps {
  data: AppData;
  todayKey: string;
  motivationLine: MotivationLine;
  hasSample: boolean;
  onNextQuote: (preferFavorites?: boolean) => void;
  onToggleFavoriteQuote: (quoteId: string) => void;
  onToggleTask: (taskId: string) => void;
  onToggleTopThree: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onQuickAddTask: (title: string) => void;
  onMoveTaskDate: (taskId: string, newDate: string) => void;
  onRollAllOverdue: () => void;
  onDropTask: (taskId: string) => void;
  onBreakDownTask: (taskId: string, steps: string[]) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onOpenFocus: (taskId?: string) => void;
  onOpenNewTaskModal: () => void;
  onClearSampleData: () => void;
  onGoToReview: () => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  data,
  todayKey,
  motivationLine,
  hasSample,
  onNextQuote,
  onToggleFavoriteQuote,
  onToggleTask,
  onToggleTopThree,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onQuickAddTask,
  onMoveTaskDate,
  onRollAllOverdue,
  onDropTask,
  onBreakDownTask,
  onToggleHabit,
  onOpenFocus,
  onOpenNewTaskModal,
  onClearSampleData,
  onGoToReview,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const [quickTitle, setQuickTitle] = useState('');
  const [topThreeMode, setTopThreeMode] = useState(false);
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);
  const [preferFavQuotes, setPreferFavQuotes] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);

  const catMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );
  const goalMap = useMemo(
    () => new Map(data.goals.map((g) => [g.id, g])),
    [data.goals]
  );

  const overdueTasks = useMemo(
    () =>
      data.tasks
        .filter((task) => isOverdueTask(task.dueDate, task.completed, task.skipped, todayKey))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [data.tasks, todayKey]
  );

  const todayTasksAll = useMemo(
    () =>
      data.tasks
        .filter((task) => task.dueDate === todayKey && !task.skipped)
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          if (Boolean(a.isTopThree) !== Boolean(b.isTopThree)) return a.isTopThree ? -1 : 1;
          const pRank = { high: 0, medium: 1, low: 2 };
          return pRank[a.priority] - pRank[b.priority];
        }),
    [data.tasks, todayKey]
  );

  const topThreeTasks = useMemo(
    () => todayTasksAll.filter((tk) => tk.isTopThree).slice(0, 3),
    [todayTasksAll]
  );

  const visibleTodayTasks = topThreeMode ? topThreeTasks : todayTasksAll;

  const todayHabits = useMemo(
    () =>
      data.habits.filter(
        (h) => !h.archived && !h.paused && isHabitScheduledOnDate(h, todayKey)
      ),
    [data.habits, todayKey]
  );

  const tasksDoneCount = todayTasksAll.filter((x) => x.completed).length;
  const habitsDoneCount = todayHabits.filter((h) =>
    data.habitLogs.some((l) => l.habitId === h.id && l.date === todayKey && l.completed)
  ).length;

  const totalItems = todayTasksAll.length + todayHabits.length;
  const completedItems = tasksDoneCount + habitsDoneCount;
  const remainingItems = Math.max(0, totalItems - completedItems);
  const completionPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const load = assessDailyLoad(todayTasksAll, data.settings.dailyTaskLimit);
  const userName = data.profile.nickname || data.profile.name || '';
  const hour = new Date().getHours();
  const greeting = t.greetings[getGreetingKey(hour)];
  const greetingPeriod = getGreetingPeriod(hour);
  const isSunday = new Date().getDay() === 0;
  const quote = formatMotivation(motivationLine, lang, userName);
  const isFavQuote = (data.settings.favoriteQuoteIds ?? []).includes(motivationLine.id);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed);
    setQuickTitle('');
  };

  const startLongPress = (task: Task) => {
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      onEditTask(task);
    }, 520);
  };
  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const renderPriorityChip = (priority: Task['priority']) => {
    const color = PRIORITY_COLORS[priority];
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border"
        style={{
          color,
          backgroundColor: hexToRgba(color, 0.1),
          borderColor: hexToRgba(color, 0.25),
        }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        {t.priority[priority]}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Sample data notice */}
      {hasSample && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[var(--brand-soft)] border border-[#E2E8F0] dark:border-[#26314F]">
          <p className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]">
            {t.today.clearSampleBanner}
          </p>
          <button
            type="button"
            onClick={onClearSampleData}
            className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#1A2440] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#26314F] hover:opacity-90 whitespace-nowrap"
          >
            {t.today.clearSampleBtn}
          </button>
        </div>
      )}

      {/* Sunday Weekly Review Prompt */}
      {isSunday && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#EEF2FF] dark:bg-[#4F46E5]/15 border border-[#4F46E5]/30">
          <div className="flex items-center gap-2.5 text-sm">
            <CalendarDays className="w-5 h-5 text-[#4F46E5] dark:text-[#A5B4FC] shrink-0" />
            <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {lang === 'ur'
                ? 'آج اتوار ہے — ہفتہ وار جائزہ کے لیے چند منٹ نکالیں۔'
                : 'Happy Sunday! Take 5 minutes for your weekly review & next week’s top 3 priorities.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToReview}
            className="min-h-[36px] px-3.5 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold whitespace-nowrap"
          >
            {t.review.weeklyTab}
          </button>
        </div>
      )}

      {/* Colorful Time-of-Day Greeting Banner with Summary Ring */}
      <section
        className={`greeting-${greetingPeriod} rounded-3xl p-5 sm:p-6 text-white shadow-lg`}
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0 flex-1">
            <p className="text-xs font-medium text-white/85">
              {formatReadableDate(todayKey, lang)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {greeting}
              {userName ? `${lang === 'ur' ? '، ' : ', '}${userName}` : ''}
            </h1>
            <p className="text-xs sm:text-sm text-white/90 font-num">
              {completedItems} {t.common.done.toLowerCase()} · {remainingItems}{' '}
              {t.common.remaining.toLowerCase()}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenFocus()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-sm text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Timer className="w-4 h-4" aria-hidden="true" />
                {t.today.focusButton}
              </button>
              <button
                type="button"
                onClick={onOpenNewTaskModal}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-white text-[#0F172A] hover:bg-white/95 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                {lang === 'ur' ? 'تفصیلی کام' : 'Detailed task'}
              </button>
              <button
                type="button"
                onClick={() => setTopThreeMode((v) => !v)}
                aria-pressed={topThreeMode}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  topThreeMode
                    ? 'bg-[#F59E0B] text-white'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                <Star className="w-4 h-4" fill={topThreeMode ? 'currentColor' : 'none'} aria-hidden="true" />
                Top 3 ({topThreeTasks.length})
              </button>
            </div>
          </div>

          <ProgressRing
            percent={completionPct}
            size={100}
            strokeWidth={10}
            onWhite
            sublabel={t.common.done}
          />
        </div>
      </section>

      {/* Main 2-column balanced layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Quick add bar */}
          <form onSubmit={handleQuickAdd} className="flex gap-2">
            <label htmlFor="today-quick-add" className="sr-only">
              {t.today.quickAddPlaceholder}
            </label>
            <input
              id="today-quick-add"
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={t.today.quickAddPlaceholder}
              className="flex-1 min-h-[48px] rounded-2xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-4 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B]"
            />
            <button
              type="submit"
              className="min-h-[48px] min-w-[48px] px-4 rounded-2xl text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-transform"
              style={{
                background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
              }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.common.add}</span>
            </button>
          </form>

          {/* Realistic daily load warning */}
          {load.overloaded && (
            <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-[#FFFBEB] dark:bg-[#F59E0B]/10 border border-[#F59E0B]/30">
              <AlertTriangle className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.today.loadWarningTitle} ·{' '}
                  <span className="font-num">
                    {load.taskCount}/{load.limit}
                  </span>
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {t.today.loadWarningBody}
                </p>
              </div>
            </div>
          )}

          {/* Top 3 Focus Card (when pinned items exist) */}
          {!topThreeMode && topThreeTasks.length > 0 && (
            <section
              aria-label="Top 3 for today"
              className="rounded-2xl bg-[#FFFBEB] dark:bg-[#F59E0B]/10 border border-[#F59E0B]/30 p-4 space-y-2.5"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5" fill="currentColor" />
                Top 3 for today
              </h2>
              <div className="space-y-1.5">
                {topThreeTasks.map((tk) => (
                  <div key={tk.id} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleTask(tk.id)}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        tk.completed
                          ? 'bg-[#10B981] border-[#10B981] text-white'
                          : 'border-[#F59E0B]'
                      }`}
                    >
                      {tk.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTask(tk)}
                      className={`text-sm font-medium text-start truncate flex-1 ${
                        tk.completed ? 'line-through text-[#64748B]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {tk.title}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Overdue / not done yesterday */}
          {overdueTasks.length > 0 && !topThreeMode && (
            <section
              aria-label={t.today.overdueTitle}
              className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#EF4444]/30 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#FEF2F2] dark:bg-[#EF4444]/10 border-b border-[#EF4444]/20">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.today.overdueTitle}{' '}
                  <span className="font-num text-[#EF4444]">({overdueTasks.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={onRollAllOverdue}
                  className="text-xs font-semibold text-[var(--brand)] hover:underline whitespace-nowrap min-h-[36px] px-2"
                >
                  {t.today.rollAll}
                </button>
              </div>
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#26314F]">
                {overdueTasks.map((task) => {
                  const cat = catMap.get(task.categoryId);
                  return (
                    <li
                      key={task.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 border-s-4"
                      style={{ borderInlineStartColor: cat?.color ?? '#EF4444' }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                          {task.title}
                        </p>
                        <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5 flex-wrap">
                          {cat && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg font-medium"
                              style={{ backgroundColor: hexToRgba(cat.color, 0.14), color: cat.color }}
                            >
                              <CategoryIcon name={cat.icon} className="w-3 h-3" />
                              {lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name}
                            </span>
                          )}
                          <span className="font-num">{formatShortDate(task.dueDate, lang)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMoveTaskDate(task.id, todayKey)}
                          className="min-h-[38px] px-3 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.today.moveToToday}
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveTaskDate(task.id, addDays(todayKey, 1))}
                          className="min-h-[38px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2440] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-medium inline-flex items-center gap-1"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.today.reschedule}
                        </button>
                        <button
                          type="button"
                          aria-label={`${t.today.drop} ${task.title}`}
                          onClick={() => onDropTask(task.id)}
                          className="min-h-[38px] px-2.5 rounded-xl text-[#64748B] hover:text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/15 text-xs font-medium"
                        >
                          {t.today.drop}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Today's Tasks */}
          <section aria-label={t.today.tasksTitle} className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {topThreeMode ? 'Top 3 focus mode' : t.today.tasksTitle}
              </h2>
              <span className="font-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                {tasksDoneCount}/{todayTasksAll.length} {t.common.done.toLowerCase()}
              </span>
            </div>

            {visibleTodayTasks.length === 0 ? (
              <EmptyState
                kind="tasks"
                title={topThreeMode ? 'No Top 3 tasks pinned yet' : t.today.emptyTitle}
                body={
                  topThreeMode
                    ? 'Tap the star icon on any task to pin your most important 3 items for today.'
                    : t.today.emptyBody
                }
                action={
                  topThreeMode ? (
                    <button
                      type="button"
                      onClick={() => setTopThreeMode(false)}
                      className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
                    >
                      Show all tasks
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenNewTaskModal}
                      className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
                    >
                      {t.plan.quickAdd}
                    </button>
                  )
                }
              />
            ) : (
              <ul className="space-y-2.5">
                {visibleTodayTasks.map((task) => {
                  const cat = catMap.get(task.categoryId);
                  const catColor = cat?.color ?? '#4F46E5';
                  const linkedGoal = task.goalId ? goalMap.get(task.goalId) : undefined;
                  const canBreakDown = shouldSuggestBreakdown(task);
                  const steps = canBreakDown ? suggestSubtasks(task.title, lang) : null;
                  const subDone = task.subtasks.filter((s) => s.completed).length;

                  return (
                    <li
                      key={task.id}
                      onTouchStart={() => startLongPress(task)}
                      onTouchEnd={cancelLongPress}
                      onTouchMove={cancelLongPress}
                      className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] border-s-4 px-4 py-3.5 sm:px-5 transition-shadow hover:shadow-sm"
                      style={{
                        borderInlineStartColor: catColor,
                        backgroundColor: task.completed ? undefined : hexToRgba(catColor, 0.04),
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={
                            task.completed
                              ? `Mark '${task.title}' incomplete`
                              : `Complete '${task.title}'`
                          }
                          aria-pressed={task.completed}
                          className="min-w-[44px] min-h-[44px] -m-1.5 flex items-center justify-center shrink-0 rounded-xl"
                        >
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${
                              task.completed
                                ? 'bg-[#10B981] border-[#10B981] text-white'
                                : 'hover:scale-105'
                            }`}
                            style={{ borderColor: task.completed ? '#10B981' : catColor }}
                          >
                            {task.completed && <Check className="w-4 h-4 stroke-[2.5]" />}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="text-start w-full group"
                          >
                            <p
                              className={`text-[15px] font-semibold leading-snug ${
                                task.completed
                                  ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                                  : 'text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[var(--brand)]'
                              }`}
                            >
                              {task.title}
                            </p>
                          </button>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {cat && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-medium"
                                style={{
                                  backgroundColor: hexToRgba(catColor, 0.14),
                                  color: catColor,
                                }}
                              >
                                <CategoryIcon name={cat.icon} className="w-3 h-3" />
                                {lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name}
                              </span>
                            )}
                            {renderPriorityChip(task.priority)}
                            {task.dueTime && (
                              <span className="inline-flex items-center gap-1 font-num">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                {task.dueTime}
                              </span>
                            )}
                            {task.subtasks.length > 0 && (
                              <span className="font-num">
                                {subDone}/{task.subtasks.length} steps
                              </span>
                            )}
                            {linkedGoal && (
                              <span className="truncate max-w-[180px]">↗ {linkedGoal.title}</span>
                            )}
                          </div>

                          {movingTaskId === task.id && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="date"
                                aria-label="Move task to date"
                                defaultValue={task.dueDate}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    onMoveTaskDate(task.id, e.target.value);
                                    setMovingTaskId(null);
                                  }
                                }}
                                className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#1A2440] px-2 text-xs font-num"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  onMoveTaskDate(task.id, addDays(todayKey, 1));
                                  setMovingTaskId(null);
                                }}
                                className="min-h-[36px] px-2.5 rounded-lg bg-[#F1F5F9] dark:bg-[#1A2440] text-xs font-medium"
                              >
                                Tomorrow
                              </button>
                              <button
                                type="button"
                                onClick={() => setMovingTaskId(null)}
                                className="text-xs text-[#64748B] px-1"
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {canBreakDown && steps && (
                            <button
                              type="button"
                              onClick={() => onBreakDownTask(task.id, steps)}
                              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand)] hover:underline min-h-[32px]"
                            >
                              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                              {t.today.breakDown}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleTopThree(task.id)}
                            aria-label={task.isTopThree ? 'Unpin from Top 3' : 'Pin to Top 3'}
                            className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl ${
                              task.isTopThree ? 'text-[#F59E0B]' : 'text-[#94A3B8] hover:text-[#F59E0B]'
                            }`}
                          >
                            <Star className="w-4 h-4" fill={task.isTopThree ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            aria-label={`Edit '${task.title}'`}
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovingTaskId(movingTaskId === task.id ? null : task.id)}
                            aria-label={`Move '${task.title}'`}
                            className="hidden sm:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                          >
                            <CalendarPlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateTask(task)}
                            aria-label={`Duplicate '${task.title}'`}
                            className="hidden sm:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!task.completed && (
                            <button
                              type="button"
                              onClick={() => onOpenFocus(task.id)}
                              aria-label={`Focus timer for '${task.title}'`}
                              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                            >
                              <Timer className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete '${task.title}'`}
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#EF4444]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Today's Habits */}
          {todayHabits.length > 0 && !topThreeMode && (
            <section aria-label={t.today.habitsTitle} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.today.habitsTitle}
                </h2>
                <span className="font-num text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {habitsDoneCount}/{todayHabits.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {todayHabits.map((habit) => {
                  const done = data.habitLogs.some(
                    (l) => l.habitId === habit.id && l.date === todayKey && l.completed
                  );
                  const cat = catMap.get(habit.categoryId);
                  const hColor = habit.color || cat?.color || '#10B981';
                  const streak = calculateHabitStreak(
                    habit,
                    data.habitLogs,
                    todayKey,
                    data.settings.weekStartsOn,
                    data.settings.streakFreezeDates
                  );
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onToggleHabit(habit.id, todayKey)}
                      aria-pressed={done}
                      className="min-h-[66px] w-full flex items-center gap-3 p-4 rounded-2xl border-2 text-start transition-all"
                      style={{
                        borderColor: done ? hColor : 'var(--border)',
                        backgroundColor: done ? hexToRgba(hColor, 0.12) : undefined,
                      }}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white transition-transform"
                        style={{ backgroundColor: done ? hColor : hexToRgba(hColor, 0.22) }}
                      >
                        {done ? (
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        ) : (
                          <CategoryIcon
                            name={habit.icon || cat?.icon || 'star'}
                            className="w-4 h-4"
                            style={{ color: hColor }}
                          />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {habit.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1 mt-0.5 font-num">
                          <Flame
                            className="w-3.5 h-3.5"
                            style={{
                              color: hColor,
                              filter: streak.current >= 7 ? `drop-shadow(0 0 6px ${hColor})` : undefined,
                            }}
                          />
                          {streak.current}{' '}
                          {habit.scheduleType === 'weekly_count'
                            ? t.habits.streakWeeks
                            : t.habits.streakDays}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right/Secondary column */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Colorful Daily Quote Widget */}
          {data.settings.showMotivation && (data.settings.showDailyQuoteWidget ?? true) && (
            <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  Daily quote
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreferFavQuotes((v) => !v)}
                    aria-pressed={preferFavQuotes}
                    className={`min-h-[30px] px-2 rounded-lg text-[11px] font-semibold ${
                      preferFavQuotes
                        ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]'
                        : 'text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]'
                    }`}
                  >
                    Favorites
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteQuote(motivationLine.id)}
                    aria-label={isFavQuote ? 'Remove from favorites' : 'Save quote to favorites'}
                    className={`min-w-[32px] min-h-[32px] rounded-lg inline-flex items-center justify-center ${
                      isFavQuote ? 'text-[#F59E0B]' : 'text-[#94A3B8] hover:text-[#F59E0B]'
                    }`}
                  >
                    <Star className="w-4 h-4" fill={isFavQuote ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#0F172A] dark:text-[#F1F5F9] font-medium">
                “{quote.text}”
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {quote.author ? `— ${quote.author}` : t.appName}
                </span>
                <button
                  type="button"
                  onClick={() => onNextQuote(preferFavQuotes)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] hover:underline"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.today.anotherQuote}
                </button>
              </div>
            </div>
          )}

          {/* Weekly Goals Preview with Gradient Progress Bars */}
          {data.goals.filter((g) => !g.archived && g.horizon === 'weekly').length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.horizons.weekly} {t.nav.goals.toLowerCase()}
                </h3>
                <button
                  type="button"
                  onClick={onGoToReview}
                  className="text-xs font-semibold text-[var(--brand)] hover:underline"
                >
                  {t.review.dailyTab}
                </button>
              </div>
              {data.goals
                .filter((g) => !g.archived && g.horizon === 'weekly')
                .slice(0, 4)
                .map((g) => {
                  const prog = computeGoalProgress(g.id, data.goals, data.tasks);
                  const cat = catMap.get(g.categoryId);
                  const gColor = g.color || cat?.color || '#4F46E5';
                  return (
                    <div key={g.id}>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[#0F172A] dark:text-[#F1F5F9] font-medium truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: gColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{g.title}</span>
                        </span>
                        <span className="font-num font-semibold text-[#0F172A] dark:text-[#F1F5F9] shrink-0">
                          {prog.percent}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1A2440] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${prog.percent}%`,
                            background: `linear-gradient(90deg, ${gColor} 0%, ${hexToRgba(gColor, 0.7)} 100%)`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
