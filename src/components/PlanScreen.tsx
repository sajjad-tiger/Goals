import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  List,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { AppData, Goal, Horizon, HORIZON_ORDER, PRIORITY_COLORS, Task } from '../types';
import { computeGoalProgress } from '../lib/progress';
import { addDays, formatShortDate, parseDateKey, startOfWeekKey } from '../lib/date';
import { hexToRgba } from '../lib/colorUtils';
import { getTranslations } from '../lib/i18n';
import { CategoryIcon } from './CategoryIcon';
import { EmptyState } from './EmptyState';

interface PlanScreenProps {
  data: AppData;
  todayKey: string;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDuplicateTask: (task: Task) => void;
  onMoveTaskDate: (taskId: string, newDate: string) => void;
  onDeleteTask: (taskId: string) => void;
  onBulkComplete: (ids: string[]) => void;
  onBulkMove: (ids: string[], newDate: string) => void;
  onBulkCategory: (ids: string[], categoryId: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onOpenNewTaskModal: (horizon: Horizon) => void;
  onOpenNewGoalModal: (horizon: Horizon) => void;
  onEditGoal: (goal: Goal) => void;
}

export const PlanScreen: React.FC<PlanScreenProps> = ({
  data,
  todayKey,
  onToggleTask,
  onEditTask,
  onDuplicateTask,
  onMoveTaskDate,
  onDeleteTask,
  onBulkComplete,
  onBulkMove,
  onBulkCategory,
  onBulkDelete,
  onOpenNewTaskModal,
  onOpenNewGoalModal,
  onEditGoal,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const [activeHorizon, setActiveHorizon] = useState<Horizon>('daily');
  const [viewMode, setViewMode] = useState<'list' | 'week'>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'due' | 'priority' | 'title'>('due');
  const [showCompleted, setShowCompleted] = useState(false);
  const [completedExpanded, setCompletedExpanded] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDate, setBulkDate] = useState(todayKey);
  const [bulkCatId, setBulkCatId] = useState(data.categories[0]?.id ?? 'personal');
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);

  const catMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const horizonGoals = useMemo(
    () =>
      data.goals.filter(
        (g) =>
          !g.archived &&
          g.horizon === activeHorizon &&
          (categoryFilter === 'all' || g.categoryId === categoryFilter) &&
          (!search.trim() || g.title.toLowerCase().includes(search.toLowerCase()))
      ),
    [data.goals, activeHorizon, categoryFilter, search]
  );

  const horizonTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.tasks.filter(
      (task) =>
        task.horizon === activeHorizon &&
        !task.skipped &&
        (categoryFilter === 'all' || task.categoryId === categoryFilter) &&
        (!q ||
          task.title.toLowerCase().includes(q) ||
          task.tags.some((tg) => tg.toLowerCase().includes(q)))
    );
    const pRank = { high: 0, medium: 1, low: 2 };
    return list.sort((a, b) => {
      if (sortBy === 'priority') return pRank[a.priority] - pRank[b.priority];
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
    });
  }, [data.tasks, activeHorizon, categoryFilter, search, sortBy]);

  // Split tasks cleanly so old completed tasks never mix with active/today items
  const sections = useMemo(() => {
    const overdue: Task[] = [];
    const dueNow: Task[] = [];
    const upcoming: Task[] = [];
    const completed: Task[] = [];

    for (const tk of horizonTasks) {
      if (tk.completed) {
        completed.push(tk);
      } else if (tk.dueDate && tk.dueDate < todayKey) {
        overdue.push(tk);
      } else if (!tk.dueDate || tk.dueDate === todayKey) {
        dueNow.push(tk);
      } else {
        upcoming.push(tk);
      }
    }
    return { overdue, dueNow, upcoming, completed };
  }, [horizonTasks, todayKey]);

  const weekDates = useMemo(() => {
    const start = startOfWeekKey(todayKey, data.settings.weekStartsOn);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [todayKey, data.settings.weekStartsOn]);

  const supportsWeekView = activeHorizon === 'daily' || activeHorizon === 'weekly';

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderTaskRow = (task: Task) => {
    const cat = catMap.get(task.categoryId);
    const catColor = cat?.color ?? '#4F46E5';
    const selected = selectedIds.has(task.id);
    const pColor = PRIORITY_COLORS[task.priority];

    return (
      <li
        key={task.id}
        className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] border-s-4 px-4 py-3 sm:px-5 space-y-2"
        style={{
          borderInlineStartColor: catColor,
          backgroundColor: task.completed ? undefined : hexToRgba(catColor, 0.03),
        }}
      >
        <div className="flex items-center gap-3">
          {bulkMode ? (
            <button
              type="button"
              onClick={() => toggleSelect(task.id)}
              aria-label={`Select '${task.title}'`}
              className="min-w-[40px] min-h-[40px] -m-1 flex items-center justify-center text-[var(--brand)] shrink-0"
            >
              {selected ? (
                <CheckSquare className="w-5 h-5" />
              ) : (
                <Square className="w-5 h-5 text-[#94A3B8]" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleTask(task.id)}
              aria-label={task.completed ? `Undo '${task.title}'` : `Complete '${task.title}'`}
              className="min-w-[40px] min-h-[40px] -m-1 flex items-center justify-center shrink-0"
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full border-2"
                style={{
                  borderColor: task.completed ? '#10B981' : catColor,
                  backgroundColor: task.completed ? '#10B981' : undefined,
                }}
              >
                {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.5] text-white" />}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => (bulkMode ? toggleSelect(task.id) : onEditTask(task))}
            className="flex-1 min-w-0 text-start"
          >
            <p
              className={`text-sm font-semibold truncate ${
                task.completed ? 'line-through text-[#64748B]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {task.title}
            </p>
            <div className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5">
              {cat && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-medium"
                  style={{ backgroundColor: hexToRgba(catColor, 0.14), color: catColor }}
                >
                  <CategoryIcon name={cat.icon} className="w-3 h-3" />
                  {lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name}
                </span>
              )}
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold"
                style={{ backgroundColor: hexToRgba(pColor, 0.12), color: pColor }}
              >
                {t.priority[task.priority]}
              </span>
              {task.dueDate && (
                <span className="font-num">{formatShortDate(task.dueDate, lang)}</span>
              )}
              {task.recurrence !== 'none' && <span>· {task.recurrence}</span>}
            </div>
          </button>

          {!bulkMode && (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setMovingTaskId(movingTaskId === task.id ? null : task.id)}
                aria-label={`Move '${task.title}'`}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
              >
                <CalendarPlus className="w-4 h-4" />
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
                onClick={() => onDuplicateTask(task)}
                aria-label={`Duplicate '${task.title}'`}
                className="hidden sm:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-xl text-[#64748B] hover:text-[var(--brand)]"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                aria-label={`Delete '${task.title}'`}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#EF4444]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {movingTaskId === task.id && (
          <div className="flex flex-wrap items-center gap-2 ps-11 pt-1">
            <input
              type="date"
              aria-label="Reschedule date"
              defaultValue={task.dueDate || todayKey}
              onChange={(e) => {
                if (e.target.value) {
                  onMoveTaskDate(task.id, e.target.value);
                  setMovingTaskId(null);
                }
              }}
              className="min-h-[34px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-2 text-xs font-num"
            />
            <button
              type="button"
              onClick={() => {
                onMoveTaskDate(task.id, todayKey);
                setMovingTaskId(null);
              }}
              className="min-h-[34px] px-2.5 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-semibold"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                onMoveTaskDate(task.id, addDays(todayKey, 1));
                setMovingTaskId(null);
              }}
              className="min-h-[34px] px-2.5 rounded-lg bg-[#F1F5F9] dark:bg-[#1A2440] text-xs font-medium"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => setMovingTaskId(null)}
              className="text-xs text-[#64748B]"
            >
              Cancel
            </button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {/* Title & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {t.nav.plan}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenNewGoalModal(activeHorizon)}
            className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
          >
            + {t.goals.newGoal}
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTaskModal(activeHorizon)}
            className="min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            style={{
              background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {t.plan.quickAdd}
          </button>
        </div>
      </div>

      {/* Five-Horizon Tabs */}
      <div
        role="tablist"
        aria-label="Planning horizons"
        className="flex items-center gap-1 p-1 rounded-2xl bg-[#F1F5F9] dark:bg-[#1A2440] overflow-x-auto no-scrollbar"
      >
        {HORIZON_ORDER.map((h) => {
          const active = activeHorizon === h;
          return (
            <button
              key={h}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setActiveHorizon(h);
                setSelectedIds(new Set());
                if (h !== 'daily' && h !== 'weekly') setViewMode('list');
              }}
              className={`flex-1 min-h-[44px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-white dark:bg-[#121A2E] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {t.horizons[h]}
            </button>
          );
        })}
      </div>

      {/* Search, Filter, Sort, Show Completed, List/Week & Bulk toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search
            className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="plan-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`${t.common.search}...`}
            className="w-full min-h-[42px] ps-10 pe-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] text-sm"
          />
        </div>
        <select
          aria-label={t.plan.category}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-3 text-xs sm:text-sm"
        >
          <option value="all">{t.common.all}</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {lang === 'ur' && c.nameUr ? c.nameUr : c.name}
            </option>
          ))}
        </select>
        <select
          aria-label={t.plan.sortLabel}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'due' | 'priority' | 'title')}
          className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-3 text-xs sm:text-sm"
        >
          <option value="due">{t.plan.sortDue}</option>
          <option value="priority">{t.plan.sortPriority}</option>
          <option value="title">{t.plan.sortTitle}</option>
        </select>
        <label className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="accent-[var(--brand)]"
          />
          <span>Show completed ({sections.completed.length})</span>
        </label>
        {supportsWeekView && (
          <div className="flex items-center p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2440]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold ${
                viewMode === 'list' ? 'bg-white dark:bg-[#121A2E] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              aria-label="Week calendar view"
              aria-pressed={viewMode === 'week'}
              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold ${
                viewMode === 'week' ? 'bg-white dark:bg-[#121A2E] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Week
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setBulkMode((v) => !v);
            setSelectedIds(new Set());
          }}
          className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap ${
            bulkMode
              ? 'bg-[var(--brand-soft)] border-[var(--brand)] text-[var(--brand)]'
              : 'border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E]'
          }`}
        >
          {t.plan.bulkMode}
        </button>
      </div>

      {/* Bulk Action Bar */}
      {bulkMode && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-3 rounded-2xl bg-[var(--brand-soft)] border border-[var(--brand)]/30">
          <span className="text-sm font-semibold font-num">{selectedIds.size} selected</span>
          <button
            type="button"
            onClick={() => {
              onBulkComplete(Array.from(selectedIds));
              setSelectedIds(new Set());
              setBulkMode(false);
            }}
            className="min-h-[36px] px-3 rounded-xl bg-[#10B981] text-white text-xs font-semibold"
          >
            {t.plan.markDone}
          </button>
          <div className="flex items-center gap-1">
            <input
              type="date"
              aria-label="Bulk move date"
              value={bulkDate}
              onChange={(e) => setBulkDate(e.target.value)}
              className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#1A2440] px-2 text-xs font-num"
            />
            <button
              type="button"
              onClick={() => {
                onBulkMove(Array.from(selectedIds), bulkDate);
                setSelectedIds(new Set());
                setBulkMode(false);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-[#1A2440] border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold"
            >
              Move
            </button>
          </div>
          <div className="flex items-center gap-1">
            <select
              aria-label="Bulk category"
              value={bulkCatId}
              onChange={(e) => setBulkCatId(e.target.value)}
              className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#1A2440] px-2 text-xs"
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                onBulkCategory(Array.from(selectedIds), bulkCatId);
                setSelectedIds(new Set());
                setBulkMode(false);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-[#1A2440] border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold"
            >
              Set category
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onBulkDelete(Array.from(selectedIds));
              setSelectedIds(new Set());
              setBulkMode(false);
            }}
            className="min-h-[36px] px-3 rounded-xl bg-[#EF4444] text-white text-xs font-semibold ms-auto"
          >
            {t.plan.deleteSelected}
          </button>
        </div>
      )}

      {/* Horizon Goals */}
      {horizonGoals.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] px-1">
            {t.plan.goalsInHorizon}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {horizonGoals.map((goal) => {
              const prog = computeGoalProgress(goal.id, data.goals, data.tasks);
              const cat = catMap.get(goal.categoryId);
              const gColor = goal.color || cat?.color || '#4F46E5';
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => onEditGoal(goal)}
                  className="text-start rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] overflow-hidden hover:border-[var(--brand)]/50 transition-colors"
                >
                  <div
                    className="px-4 py-3 flex items-start justify-between gap-3"
                    style={{ backgroundColor: hexToRgba(gColor, 0.1) }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {goal.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                        {cat && (
                          <CategoryIcon
                            name={cat.icon}
                            className="w-3.5 h-3.5"
                            style={{ color: gColor }}
                          />
                        )}
                        <span>{cat ? (lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name) : ''}</span>
                        {goal.targetDate && (
                          <span className="font-num">· {formatShortDate(goal.targetDate, lang)}</span>
                        )}
                      </p>
                    </div>
                    <span className="font-num text-sm font-bold shrink-0" style={{ color: gColor }}>
                      {prog.percent}%
                    </span>
                  </div>
                  <div className="px-4 py-3">
                    <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1A2440] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${prog.percent}%`,
                          background: `linear-gradient(90deg, ${gColor} 0%, ${hexToRgba(gColor, 0.65)} 100%)`,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Week Calendar Drag & Drop View (Daily & Weekly horizons) */}
      {supportsWeekView && viewMode === 'week' ? (
        <section className="space-y-2">
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] px-1">
            Drag and drop tasks between days on desktop, or use the Move icon on touch screens.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {weekDates.map((dk) => {
              const isToday = dk === todayKey;
              const dowLabel = parseDateKey(dk).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-US', {
                weekday: 'short',
              });
              const dayTasks = horizonTasks.filter(
                (tk) => tk.dueDate === dk && (showCompleted || !tk.completed)
              );
              return (
                <div
                  key={dk}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverDate(dk);
                  }}
                  onDragLeave={() => setDragOverDate(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || dragTaskId;
                    if (id) onMoveTaskDate(id, dk);
                    setDragTaskId(null);
                    setDragOverDate(null);
                  }}
                  className={`rounded-2xl border-2 p-3 min-h-[160px] flex flex-col gap-2 transition-colors ${
                    dragOverDate === dk
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
                      : isToday
                        ? 'border-[#4F46E5]/50 bg-[#EEF2FF]/60 dark:bg-[#4F46E5]/10'
                        : 'border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={isToday ? 'text-[#4F46E5] dark:text-[#A5B4FC]' : 'text-[#64748B]'}>
                      {dowLabel}
                    </span>
                    <span className="font-num">{dk.slice(8)}</span>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    {dayTasks.map((tk) => {
                      const cat = catMap.get(tk.categoryId);
                      const col = cat?.color ?? '#4F46E5';
                      return (
                        <div
                          key={tk.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', tk.id);
                            setDragTaskId(tk.id);
                          }}
                          className="rounded-xl p-2 text-xs border-s-4 cursor-grab active:cursor-grabbing bg-[#F8FAFC] dark:bg-[#1A2440]"
                          style={{ borderInlineStartColor: col }}
                        >
                          <button
                            type="button"
                            onClick={() => onEditTask(tk)}
                            className={`text-start font-medium line-clamp-2 w-full ${
                              tk.completed ? 'line-through text-[#64748B]' : ''
                            }`}
                          >
                            {tk.title}
                          </button>
                          <div className="mt-1 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => onToggleTask(tk.id)}
                              className="text-[10px] font-semibold"
                              style={{ color: tk.completed ? '#10B981' : col }}
                            >
                              {tk.completed ? 'Done' : 'Check'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveTaskDate(tk.id, addDays(dk, 1))}
                              className="text-[10px] text-[#64748B] hover:text-[var(--brand)]"
                            >
                              Next day →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Separated Horizon Task Sections */
        <div className="space-y-5">
          {horizonTasks.length === 0 ? (
            <EmptyState
              kind="tasks"
              title={t.plan.emptyHorizon}
              body={t.today.emptyBody}
              action={
                <button
                  type="button"
                  onClick={() => onOpenNewTaskModal(activeHorizon)}
                  className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
                >
                  {t.plan.quickAdd}
                </button>
              }
            />
          ) : (
            <>
              {sections.overdue.length > 0 && (
                <section className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-[#EF4444] px-1">
                    Overdue ({sections.overdue.length})
                  </h2>
                  <ul className="space-y-2">{sections.overdue.map(renderTaskRow)}</ul>
                </section>
              )}

              <section className="space-y-2.5">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] px-1">
                  Today / Due now ({sections.dueNow.length})
                </h2>
                {sections.dueNow.length === 0 ? (
                  <p className="text-xs text-[#64748B] px-1">Nothing due right now.</p>
                ) : (
                  <ul className="space-y-2">{sections.dueNow.map(renderTaskRow)}</ul>
                )}
              </section>

              {sections.upcoming.length > 0 && (
                <section className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-[#0EA5E9] px-1">
                    Upcoming ({sections.upcoming.length})
                  </h2>
                  <ul className="space-y-2">{sections.upcoming.map(renderTaskRow)}</ul>
                </section>
              )}

              {(showCompleted || completedExpanded) && sections.completed.length > 0 && (
                <section className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setCompletedExpanded((v) => !v)}
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#10B981] px-1"
                  >
                    {showCompleted || completedExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    Completed ({sections.completed.length})
                  </button>
                  <ul className="space-y-2 opacity-85">{sections.completed.map(renderTaskRow)}</ul>
                </section>
              )}

              {!showCompleted && !completedExpanded && sections.completed.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompletedExpanded(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981] hover:underline px-1"
                >
                  <ChevronRight className="w-4 h-4" />
                  Show completed ({sections.completed.length})
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
