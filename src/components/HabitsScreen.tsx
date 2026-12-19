import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Edit3,
  Flame,
  Pause,
  Play,
  Plus,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppData,
  COLORBLIND_PALETTE,
  Habit,
  HabitScheduleType,
  PACK_TEMPLATES,
  PackTemplate,
  QuickTemplate,
  STARTER_TEMPLATES,
} from '../types';
import { addDays, generateId, getLastNDays, parseDateKey } from '../lib/date';
import {
  buildHeatmapData,
  buildSingleHabitHeatmap,
  calculateHabitStreak,
} from '../lib/streaks';
import { hexToRgba } from '../lib/colorUtils';
import { getTranslations } from '../lib/i18n';
import { CATEGORY_ICON_KEYS, CategoryIcon } from './CategoryIcon';
import { EmptyState } from './EmptyState';

interface HabitsScreenProps {
  data: AppData;
  todayKey: string;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onSaveHabit: (habit: Habit) => void;
  onTogglePauseHabit: (habitId: string) => void;
  onToggleArchiveHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onToggleFreezeDate: (dateKey: string) => void;
  onApplyTemplate: (template: QuickTemplate) => void;
  onApplyPackTemplate: (pack: PackTemplate) => void;
  externalCreateTrigger?: number;
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const HabitsScreen: React.FC<HabitsScreenProps> = ({
  data,
  todayKey,
  onToggleHabit,
  onSaveHabit,
  onTogglePauseHabit,
  onToggleArchiveHabit,
  onDeleteHabit,
  onToggleFreezeDate,
  onApplyTemplate,
  onApplyPackTemplate,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const [showArchived, setShowArchived] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id ?? 'health');
  const [icon, setIcon] = useState('');
  const [color, setColor] = useState('');
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState('4');
  const [targetTime, setTargetTime] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [goalId, setGoalId] = useState('');
  const [error, setError] = useState('');
  const [freezeInputDate, setFreezeInputDate] = useState(todayKey);

  const freezeDates = data.settings.streakFreezeDates ?? [];
  const todayFrozen = freezeDates.includes(todayKey);

  const catMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const visibleHabits = useMemo(
    () => data.habits.filter((h) => (showArchived ? h.archived : !h.archived)),
    [data.habits, showArchived]
  );

  const last7 = useMemo(() => getLastNDays(todayKey, 7), [todayKey]);
  const heatmap = useMemo(
    () => buildHeatmapData(data.habits, data.habitLogs, todayKey, 84, freezeDates),
    [data.habits, data.habitLogs, todayKey, freezeDates]
  );

  const openCreateModal = () => {
    setEditingHabit(null);
    setTitle('');
    setCategoryId(data.categories[0]?.id ?? 'health');
    setIcon('');
    setColor('');
    setScheduleType('daily');
    setWeekdays([1, 2, 3, 4, 5]);
    setTimesPerWeek('4');
    setTargetTime('');
    setReminderEnabled(false);
    setGoalId('');
    setError('');
    setShowModal(true);
  };

  const openEditModal = (h: Habit) => {
    setEditingHabit(h);
    setTitle(h.title);
    setCategoryId(h.categoryId);
    setIcon(h.icon ?? '');
    setColor(h.color ?? '');
    setScheduleType(h.scheduleType);
    setWeekdays(h.weekdays.length ? h.weekdays : [1, 2, 3, 4, 5]);
    setTimesPerWeek(String(h.timesPerWeek || 3));
    setTargetTime(h.targetTime ?? '');
    setReminderEnabled(Boolean(h.reminderEnabled));
    setGoalId(h.goalId ?? '');
    setError('');
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(lang === 'ur' ? 'براہ کرم عادت کا نام درج کریں۔' : 'Please enter a habit name.');
      return;
    }
    onSaveHabit({
      id: editingHabit?.id ?? generateId('habit'),
      title: trimmed,
      categoryId,
      icon: icon || undefined,
      color: color || undefined,
      scheduleType,
      weekdays: scheduleType === 'weekdays' ? weekdays : [0, 1, 2, 3, 4, 5, 6],
      timesPerWeek: Math.max(1, Math.min(7, Number(timesPerWeek) || 3)),
      targetTime: targetTime || undefined,
      reminderEnabled,
      goalId: goalId || undefined,
      paused: editingHabit?.paused ?? false,
      archived: editingHabit?.archived ?? false,
      createdAt: editingHabit?.createdAt ?? new Date().toISOString(),
    });
    setShowModal(false);
  };

  const toggleWeekday = (d: number) => {
    setWeekdays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const heatmapColor = (level: 0 | 1 | 2 | 3 | 4, frozen: boolean) => {
    if (frozen) return 'bg-[#BAE6FD] dark:bg-[#0EA5E9]/40 ring-1 ring-[#0EA5E9]';
    switch (level) {
      case 0:
        return 'bg-[#F1F5F9] dark:bg-[#1A2440]';
      case 1:
        return 'bg-[#C7D2FE] dark:bg-[#312E81]';
      case 2:
        return 'bg-[#818CF8] dark:bg-[#4338CA]';
      case 3:
        return 'bg-[#4F46E5] dark:bg-[#6366F1]';
      case 4:
        return 'bg-[#10B981] dark:bg-[#34D399]';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {t.nav.habits}
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {t.habits.forgivenNote}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 ${
              showArchived
                ? 'border-[var(--brand)] text-[var(--brand)] bg-[var(--brand-soft)]'
                : 'border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            {t.goals.showArchived}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[42px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            style={{
              background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {t.habits.newHabit}
          </button>
        </div>
      </div>

      {/* Streak Freeze Bar (vacation / sick days) */}
      <section className="rounded-2xl bg-[#F0F9FF] dark:bg-[#0EA5E9]/10 border border-[#0EA5E9]/30 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Snowflake className="w-5 h-5 text-[#0EA5E9] shrink-0" />
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Streak freeze days (vacation / sick)
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
              Freeze days keep your streaks safe without guilt.{' '}
              <span className="font-num">{freezeDates.length}</span> saved.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFreezeDate(todayKey)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border ${
              todayFrozen
                ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                : 'bg-white dark:bg-[#121A2E] border-[#0EA5E9]/40 text-[#0284C7] dark:text-[#38BDF8]'
            }`}
          >
            {todayFrozen ? 'Unfreeze today' : 'Freeze today'}
          </button>
          <input
            type="date"
            aria-label="Choose freeze date"
            value={freezeInputDate}
            onChange={(e) => setFreezeInputDate(e.target.value)}
            className="min-h-[38px] rounded-xl border border-[#0EA5E9]/30 bg-white dark:bg-[#121A2E] px-2 text-xs font-num"
          />
          <button
            type="button"
            onClick={() => onToggleFreezeDate(freezeInputDate)}
            className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#121A2E] border border-[#0EA5E9]/30 text-xs font-semibold"
          >
            {freezeDates.includes(freezeInputDate) ? 'Remove' : 'Add day'}
          </button>
        </div>
      </section>

      {/* Active / Archived Habits List */}
      {visibleHabits.length === 0 ? (
        <EmptyState
          kind="habits"
          title={showArchived ? 'No archived habits' : t.habits.emptyTitle}
          body={showArchived ? 'Archived habits appear here so your streak history stays safe.' : t.habits.emptyBody}
          action={
            !showArchived && (
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
              >
                {t.habits.newHabit}
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleHabits.map((habit) => {
            const cat = catMap.get(habit.categoryId);
            const hColor = habit.color || cat?.color || '#10B981';
            const hIcon = habit.icon || cat?.icon || 'star';
            const streak = calculateHabitStreak(
              habit,
              data.habitLogs,
              todayKey,
              data.settings.weekStartsOn,
              freezeDates
            );
            const miniHeatmap = buildSingleHabitHeatmap(
              habit,
              data.habitLogs,
              todayKey,
              28,
              freezeDates
            );
            const unit =
              habit.scheduleType === 'weekly_count'
                ? t.habits.streakWeeks
                : t.habits.streakDays;

            return (
              <div
                key={habit.id}
                className={`rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] border-s-4 p-4 sm:p-5 space-y-4 ${
                  habit.paused ? 'opacity-75' : ''
                }`}
                style={{ borderInlineStartColor: hColor }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: hColor }}
                    >
                      <CategoryIcon name={hIcon} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex flex-wrap items-center gap-2">
                        <span>{habit.title}</span>
                        {habit.paused && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#1A2440] text-[#64748B]">
                            Paused
                          </span>
                        )}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5">
                        <span>
                          {habit.scheduleType === 'daily'
                            ? t.habits.daily
                            : habit.scheduleType === 'weekly_count'
                              ? `${habit.timesPerWeek}× / week`
                              : habit.weekdays.map((d) => WEEKDAY_LABELS[d]).join(' ')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">{streak.rateLast30}% (30d)</span>
                        {habit.targetTime && (
                          <span className="font-num">· {habit.targetTime}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-end me-1">
                      <p className="inline-flex items-center gap-1 font-num text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        <Flame
                          className="w-4 h-4"
                          style={{
                            color: hColor,
                            filter:
                              streak.current >= 7
                                ? `drop-shadow(0 0 8px ${hColor})`
                                : undefined,
                          }}
                          aria-hidden="true"
                        />
                        {streak.current}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {unit} · {t.habits.best}{' '}
                        <span className="font-num">{streak.longest}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditModal(habit)}
                      aria-label={`Edit habit ${habit.title}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePauseHabit(habit.id)}
                      aria-label={habit.paused ? `Resume ${habit.title}` : `Pause ${habit.title}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#F59E0B]"
                    >
                      {habit.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchiveHabit(habit.id)}
                      aria-label={habit.archived ? `Restore ${habit.title}` : `Archive ${habit.title}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
                    >
                      {habit.archived ? (
                        <ArchiveRestore className="w-4 h-4" />
                      ) : (
                        <Archive className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Delete habit ${habit.title}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 7-day tap strip in habit color */}
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {last7.map((dk) => {
                    const done = data.habitLogs.some(
                      (l) => l.habitId === habit.id && l.date === dk && l.completed
                    );
                    const frozen = freezeDates.includes(dk);
                    const dow = parseDateKey(dk).getDay();
                    const isToday = dk === todayKey;
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => onToggleHabit(habit.id, dk)}
                        aria-label={`${habit.title} on ${dk}`}
                        aria-pressed={done}
                        className="min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 border-2 transition-colors"
                        style={{
                          backgroundColor: done
                            ? hColor
                            : frozen
                              ? 'rgba(14,165,233,0.16)'
                              : isToday
                                ? hexToRgba(hColor, 0.1)
                                : undefined,
                          borderColor: done
                            ? hColor
                            : frozen
                              ? '#0EA5E9'
                              : isToday
                                ? hColor
                                : 'var(--border)',
                          color: done ? '#FFFFFF' : undefined,
                        }}
                      >
                        <span className="text-[10px] font-medium">{WEEKDAY_LABELS[dow]}</span>
                        {done ? (
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        ) : frozen ? (
                          <Snowflake className="w-3 h-3 text-[#0EA5E9]" />
                        ) : (
                          <span className="font-num text-[11px]">{dk.slice(8)}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Clickable 28-day mini heatmap to edit/undo any past day */}
                <div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    Last 28 days (tap any square to check off or undo)
                  </p>
                  <div className="grid grid-cols-14 gap-1">
                    {miniHeatmap.map((cell) => (
                      <button
                        key={cell.date}
                        type="button"
                        title={`${cell.date}${cell.frozen ? ' (Frozen)' : cell.done ? ' (Done)' : ' (Missed)'}`}
                        aria-label={`Toggle ${habit.title} on ${cell.date}`}
                        onClick={() => onToggleHabit(habit.id, cell.date)}
                        className="aspect-square rounded-[4px] transition-transform hover:scale-110"
                        style={{
                          backgroundColor: cell.done
                            ? hColor
                            : cell.frozen
                              ? '#0EA5E9'
                              : 'rgba(148,163,184,0.22)',
                          opacity: cell.frozen && !cell.done ? 0.55 : 1,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 12-week Consistency Heatmap */}
      <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.habits.heatmapTitle}
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lv) => (
              <span
                key={lv}
                className={`w-3 h-3 rounded-sm ${heatmapColor(lv as 0 | 1 | 2 | 3 | 4, false)}`}
              />
            ))}
            <span>More</span>
            <span className="ms-2 w-3 h-3 rounded-sm bg-[#BAE6FD] ring-1 ring-[#0EA5E9]" />
            <span>Freeze</span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1.5" role="img" aria-label="12-week habit consistency heatmap">
          {heatmap.map((cell) => (
            <button
              key={cell.date}
              type="button"
              onClick={() => onToggleFreezeDate(cell.date)}
              title={`${cell.date}: ${cell.count}/${cell.total} completed${cell.frozen ? ' (Freeze day)' : ''} — click to toggle freeze`}
              className={`aspect-square rounded-md transition-transform hover:scale-105 ${heatmapColor(
                cell.level,
                cell.frozen
              )}`}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] font-num text-[#64748B] dark:text-[#94A3B8]">
          <span>{addDays(todayKey, -83)}</span>
          <span>Tap any day to toggle freeze</span>
          <span>{todayKey}</span>
        </div>
      </section>

      {/* Starter Templates */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] px-1">
          {t.habits.templatesTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STARTER_TEMPLATES.map((tpl) => {
            const cat = catMap.get(tpl.categoryId);
            const col = cat?.color ?? '#4F46E5';
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="text-start p-4 rounded-2xl border hover:shadow-md transition-all"
                style={{
                  backgroundColor: hexToRgba(col, 0.08),
                  borderColor: hexToRgba(col, 0.25),
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: col }}
                  >
                    <CategoryIcon name={cat?.icon ?? 'star'} className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-bold" style={{ color: col }}>
                    + {t.common.add}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === 'ur' ? tpl.titleUr : tpl.title}
                </p>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1] leading-snug">
                  {lang === 'ur' ? tpl.notesUr : tpl.notes}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pack Templates */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] px-1">
          Routine packs (goals + habits + tasks)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PACK_TEMPLATES.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => onApplyPackTemplate(pack)}
              className="text-start p-4 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] hover:border-[var(--brand)] transition-colors"
            >
              <p className="text-sm font-bold" style={{ color: pack.color }}>
                {lang === 'ur' ? pack.nameUr : pack.name}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {pack.goals.length} goal · {pack.habits.length} habits · {pack.tasks.length} tasks
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Create / Edit Habit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingHabit ? 'Edit habit' : t.habits.newHabit}
        >
          <div className="animate-sheet-up w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {editingHabit ? t.common.edit : t.habits.newHabit}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label={t.common.close}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="habit-title" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  Name
                </label>
                <input
                  id="habit-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g., Evening walk"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 text-sm"
                />
                {error && <p className="mt-1 text-xs font-medium text-[#EF4444]">{error}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="habit-cat" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    {t.plan.category}
                  </label>
                  <select
                    id="habit-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                  >
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'ur' && c.nameUr ? c.nameUr : c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="habit-icon" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Icon (optional)
                  </label>
                  <select
                    id="habit-icon"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                  >
                    <option value="">Category default</option>
                    {CATEGORY_ICON_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Color
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setColor('')}
                    className={`min-h-[28px] px-2 rounded-lg border text-xs ${
                      !color ? 'border-[var(--brand)] bg-[var(--brand-soft)] font-semibold' : 'border-[#E2E8F0]'
                    }`}
                  >
                    Default
                  </button>
                  {COLORBLIND_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={`Color ${hex}`}
                      className={`w-6 h-6 rounded-full border-2 ${
                        color === hex ? 'border-[#0F172A] dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="habit-sched" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Schedule
                  </label>
                  <select
                    id="habit-sched"
                    value={scheduleType}
                    onChange={(e) => setScheduleType(e.target.value as HabitScheduleType)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                  >
                    <option value="daily">{t.habits.daily}</option>
                    <option value="weekdays">{t.habits.weekdays}</option>
                    <option value="weekly_count">{t.habits.weeklyCount}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="habit-time" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Target time
                  </label>
                  <input
                    id="habit-time"
                    type="time"
                    value={targetTime}
                    onChange={(e) => setTargetTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
                  />
                </div>
              </div>

              {scheduleType === 'weekdays' && (
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAY_LABELS.map((lbl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border ${
                        weekdays.includes(idx)
                          ? 'bg-[var(--brand)] border-[var(--brand)] text-white'
                          : 'border-[#E2E8F0] dark:border-[#26314F] text-[#64748B]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}

              {scheduleType === 'weekly_count' && (
                <div>
                  <label htmlFor="habit-times" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Times per week
                  </label>
                  <input
                    id="habit-times"
                    type="number"
                    min={1}
                    max={7}
                    value={timesPerWeek}
                    onChange={(e) => setTimesPerWeek(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--brand)]"
                />
                <span>Enable reminder at target time</span>
              </label>

              <div>
                <label htmlFor="habit-goal" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {t.plan.linkGoal}
                </label>
                <select
                  id="habit-goal"
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                >
                  <option value="">{t.common.none}</option>
                  {data.goals
                    .filter((g) => !g.archived)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#64748B]"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
