import React, { useState, useEffect } from 'react';
import { Copy, Lightbulb, Plus, Trash2, X } from 'lucide-react';
import {
  Category,
  Goal,
  Horizon,
  HORIZON_ORDER,
  Language,
  Priority,
  RecurrenceType,
  Subtask,
  Task,
  TimeOfDay,
} from '../types';
import { generateId, toDateKey } from '../lib/date';
import { suggestSubtasks } from '../lib/progress';
import { getTranslations } from '../lib/i18n';

interface TaskFormModalProps {
  open: boolean;
  initialTask?: Task | null;
  defaultHorizon?: Horizon;
  defaultDueDate?: string;
  defaultGoalId?: string;
  categories: Category[];
  goals: Goal[];
  lang: Language;
  onClose: () => void;
  onSave: (task: Task) => void;
  onDuplicate?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  open,
  initialTask,
  defaultHorizon = 'daily',
  defaultDueDate,
  defaultGoalId,
  categories,
  goals,
  lang,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}) => {
  const t = getTranslations(lang);
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<Horizon>(defaultHorizon);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'personal');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(defaultDueDate ?? toDateKey());
  const [dueTime, setDueTime] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('any');
  const [estimateMinutes, setEstimateMinutes] = useState<string>('25');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('');
  const [isTopThree, setIsTopThree] = useState(false);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [recurrenceInterval, setRecurrenceInterval] = useState<string>('3');
  const [goalId, setGoalId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setHorizon(initialTask.horizon);
      setCategoryId(initialTask.categoryId);
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate);
      setDueTime(initialTask.dueTime ?? '');
      setTimeOfDay(initialTask.timeOfDay ?? 'any');
      setEstimateMinutes(String(initialTask.estimateMinutes ?? 25));
      setReminderEnabled(Boolean(initialTask.reminderEnabled));
      setReminderTime(initialTask.reminderTime ?? '');
      setIsTopThree(Boolean(initialTask.isTopThree));
      setRecurrence(initialTask.recurrence);
      setRecurrenceInterval(String(initialTask.recurrenceInterval ?? 3));
      setGoalId(initialTask.goalId ?? '');
      setNotes(initialTask.notes ?? '');
      setTagsText(initialTask.tags.join(', '));
      setSubtasks(initialTask.subtasks);
    } else {
      setTitle('');
      setHorizon(defaultHorizon);
      setCategoryId(categories[0]?.id ?? 'personal');
      setPriority('medium');
      setDueDate(
        defaultDueDate !== undefined
          ? defaultDueDate
          : defaultHorizon === 'lifetime'
            ? ''
            : toDateKey()
      );
      setDueTime('');
      setTimeOfDay('any');
      setEstimateMinutes('25');
      setReminderEnabled(false);
      setReminderTime('');
      setIsTopThree(false);
      setRecurrence('none');
      setRecurrenceInterval('3');
      setGoalId(defaultGoalId ?? '');
      setNotes('');
      setTagsText('');
      setSubtasks([]);
    }
    setNewSubtask('');
    setError('');
  }, [open, initialTask, defaultHorizon, defaultDueDate, defaultGoalId, categories]);

  if (!open) return null;

  const suggestion = suggestSubtasks(title, lang);
  const activeGoals = goals.filter((g) => !g.archived);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { id: generateId('st'), title: trimmed, completed: false }]);
    setNewSubtask('');
  };

  const applySuggestions = () => {
    if (!suggestion) return;
    setSubtasks((prev) => [
      ...prev,
      ...suggestion.map((s) => ({ id: generateId('st'), title: s, completed: false })),
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(lang === 'ur' ? 'براہ کرم عنوان درج کریں۔' : 'Please enter a task title.');
      return;
    }
    const now = new Date().toISOString();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id: initialTask?.id ?? generateId('task'),
      title: trimmed,
      notes: notes.trim() || undefined,
      horizon,
      categoryId,
      priority,
      dueDate,
      dueTime: dueTime || undefined,
      timeOfDay,
      estimateMinutes: Math.max(5, parseInt(estimateMinutes || '25', 10) || 25),
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime || dueTime || '09:00' : undefined,
      isTopThree,
      recurrence,
      recurrenceInterval:
        recurrence === 'custom' ? Math.max(1, parseInt(recurrenceInterval || '3', 10) || 3) : undefined,
      tags,
      subtasks,
      goalId: goalId || undefined,
      completed: initialTask?.completed ?? false,
      completedAt: initialTask?.completedAt,
      skipped: initialTask?.skipped,
      skippedReason: initialTask?.skippedReason,
      skippedDate: initialTask?.skippedDate,
      createdAt: initialTask?.createdAt ?? now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialTask ? 'Edit task' : 'Add task'}
    >
      <div className="animate-sheet-up w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-[#26314F]">
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {initialTask ? t.common.edit : t.plan.quickAdd}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.plan.titlePlaceholder}
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
            {error && <p className="mt-1 text-xs font-medium text-[#EF4444]">{error}</p>}
          </div>

          {suggestion && subtasks.length === 0 && (
            <button
              type="button"
              onClick={applySuggestions}
              className="w-full flex items-center gap-2.5 text-start px-3.5 py-2.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-medium hover:opacity-90"
            >
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.today.breakDown}: {suggestion.slice(0, 2).join(' · ')}…</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-horizon" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Horizon
              </label>
              <select
                id="task-horizon"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as Horizon)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                {HORIZON_ORDER.map((h) => (
                  <option key={h} value={h}>{t.horizons[h]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-category" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.category}
              </label>
              <select
                id="task-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ur' && c.nameUr ? c.nameUr : c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.priority}
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                <option value="low">{t.priority.low}</option>
                <option value="medium">{t.priority.medium}</option>
                <option value="high">{t.priority.high}</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-estimate" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Estimate (min)
              </label>
              <input
                id="task-estimate"
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimateMinutes}
                onChange={(e) => setEstimateMinutes(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-due" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.dueDate}
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
            <div>
              <label htmlFor="task-time" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.dueTime}
              </label>
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-repeat" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.repeat}
              </label>
              <select
                id="task-repeat"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                <option value="none">One-off</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="custom">Custom (days)</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-tod" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Time of day
              </label>
              <select
                id="task-tod"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                <option value="any">Anytime</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
            </div>
          </div>

          {recurrence === 'custom' && (
            <div>
              <label htmlFor="task-interval" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Repeat every N days
              </label>
              <input
                id="task-interval"
                type="number"
                min={1}
                max={365}
                value={recurrenceInterval}
                onChange={(e) => setRecurrenceInterval(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
          )}

          {/* Top 3 & Reminder */}
          <div className="flex flex-wrap items-center gap-4 py-1">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isTopThree}
                onChange={(e) => setIsTopThree(e.target.checked)}
                className="w-4 h-4 accent-[#F59E0B]"
              />
              <span>Pin to Top 3 for today</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--brand)]"
              />
              <span>Reminder</span>
            </label>
            {reminderEnabled && (
              <input
                type="time"
                aria-label="Reminder time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-2.5 text-xs font-num"
              />
            )}
          </div>

          <div>
            <label htmlFor="task-goal" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              {t.plan.linkGoal}
            </label>
            <select
              id="task-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
            >
              <option value="">{t.common.none}</option>
              {activeGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  [{t.horizons[g.horizon]}] {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-tags" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              Tags (comma separated)
            </label>
            <input
              id="task-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="focus, morning, home"
              className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              {t.common.notes}
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              {t.plan.subtasks}
            </span>
            <div className="space-y-1.5 mb-2">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() =>
                      setSubtasks((prev) =>
                        prev.map((x) => (x.id === st.id ? { ...x, completed: !x.completed } : x))
                      )
                    }
                    className="w-4 h-4 accent-[#10B981]"
                  />
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) =>
                      setSubtasks((prev) =>
                        prev.map((x) => (x.id === st.id ? { ...x, title: e.target.value } : x))
                      )
                    }
                    className={`flex-1 bg-transparent text-sm outline-none ${st.completed ? 'line-through text-[#64748B]' : ''}`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove subtask ${st.title}`}
                    onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                    className="p-2 text-[#64748B] hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder={t.plan.addSubtask}
                className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                aria-label={t.plan.addSubtask}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#F1F5F9] dark:bg-[#1A2440]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
            <div className="flex items-center gap-1">
              {initialTask && onDuplicate && (
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate(initialTask);
                    onClose();
                  }}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicate
                </button>
              )}
              {initialTask && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(initialTask.id);
                    onClose();
                  }}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#EF4444]/15 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t.common.delete}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 ms-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-[var(--brand-ink)] text-sm font-semibold"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
