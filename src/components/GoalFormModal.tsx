import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  Category,
  COLORBLIND_PALETTE,
  Goal,
  Horizon,
  HORIZON_ORDER,
  Language,
  Milestone,
  NEXT_HORIZON,
} from '../types';
import { addDays, generateId, toDateKey } from '../lib/date';
import { getTranslations } from '../lib/i18n';

interface GoalFormModalProps {
  open: boolean;
  initialGoal?: Goal | null;
  defaultHorizon?: Horizon;
  categories: Category[];
  goals: Goal[];
  lang: Language;
  onClose: () => void;
  onSave: (goal: Goal) => void;
}

export const GoalFormModal: React.FC<GoalFormModalProps> = ({
  open,
  initialGoal,
  defaultHorizon = 'weekly',
  categories,
  goals,
  lang,
  onClose,
  onSave,
}) => {
  const t = getTranslations(lang);
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<Horizon>(defaultHorizon);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'personal');
  const [color, setColor] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [parentGoalId, setParentGoalId] = useState('');
  const [manualProgress, setManualProgress] = useState('0');
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [newMilestone, setNewMilestone] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setTitle(initialGoal.title);
      setHorizon(initialGoal.horizon);
      setCategoryId(initialGoal.categoryId);
      setColor(initialGoal.color ?? '');
      setTargetDate(initialGoal.targetDate);
      setWhyItMatters(initialGoal.whyItMatters);
      setParentGoalId(initialGoal.parentGoalId ?? '');
      setManualProgress(String(initialGoal.manualProgress ?? 0));
      setMilestones(initialGoal.milestones);
    } else {
      setTitle('');
      setHorizon(defaultHorizon);
      setCategoryId(categories[0]?.id ?? 'personal');
      setColor('');
      const offset =
        defaultHorizon === 'daily'
          ? 0
          : defaultHorizon === 'weekly'
            ? 7
            : defaultHorizon === 'monthly'
              ? 30
              : defaultHorizon === 'yearly'
                ? 365
                : 1825;
      setTargetDate(addDays(toDateKey(), offset));
      setWhyItMatters('');
      setParentGoalId('');
      setManualProgress('0');
      setMilestones([]);
    }
    setNewMilestone('');
    setError('');
  }, [open, initialGoal, defaultHorizon, categories]);

  if (!open) return null;

  const preferredParentHorizon = NEXT_HORIZON[horizon];
  const candidateParents = goals.filter(
    (g) =>
      !g.archived &&
      g.id !== initialGoal?.id &&
      HORIZON_ORDER.indexOf(g.horizon) > HORIZON_ORDER.indexOf(horizon)
  );

  const handleAddMilestone = () => {
    const trimmed = newMilestone.trim();
    if (!trimmed) return;
    setMilestones((prev) => [...prev, { id: generateId('ms'), title: trimmed, completed: false }]);
    setNewMilestone('');
  };

  const moveMilestone = (idx: number, dir: -1 | 1) => {
    const next = [...milestones];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setMilestones(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(lang === 'ur' ? 'براہ کرم ہدف کا عنوان درج کریں۔' : 'Please enter a goal title.');
      return;
    }
    const now = new Date().toISOString();
    onSave({
      id: initialGoal?.id ?? generateId('goal'),
      title: trimmed,
      horizon,
      categoryId,
      color: color || undefined,
      targetDate,
      whyItMatters: whyItMatters.trim(),
      milestones,
      parentGoalId: parentGoalId || undefined,
      manualProgress: Number(manualProgress) || 0,
      archived: initialGoal?.archived ?? false,
      completedAt: initialGoal?.completedAt,
      createdAt: initialGoal?.createdAt ?? now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialGoal ? 'Edit goal' : t.goals.newGoal}
    >
      <div className="animate-sheet-up w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] dark:border-[#26314F]">
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {initialGoal ? t.common.edit : t.goals.newGoal}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <label htmlFor="goal-title" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              Title
            </label>
            <input
              id="goal-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Walk 16 times this month"
              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 text-sm"
            />
            {error && <p className="mt-1 text-xs font-medium text-[#EF4444]">{error}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-horizon" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Horizon
              </label>
              <select
                id="goal-horizon"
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
              <label htmlFor="goal-category" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.plan.category}
              </label>
              <select
                id="goal-category"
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

          {/* Color override picker */}
          <div>
            <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Color (optional override)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setColor('')}
                className={`min-h-[30px] px-2.5 rounded-lg border text-xs ${
                  !color ? 'border-[var(--brand)] bg-[var(--brand-soft)] font-semibold' : 'border-[#E2E8F0] dark:border-[#26314F] text-[#64748B]'
                }`}
              >
                Category default
              </button>
              {COLORBLIND_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Goal color ${hex}`}
                  onClick={() => setColor(hex)}
                  className={`w-7 h-7 rounded-full border-2 ${
                    color === hex ? 'border-[#0F172A] dark:border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-target" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.goals.targetDate}
              </label>
              <input
                id="goal-target"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
            <div>
              <label htmlFor="goal-parent" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                {t.goals.parentGoal}{preferredParentHorizon ? ` (${t.horizons[preferredParentHorizon]})` : ''}
              </label>
              <select
                id="goal-parent"
                value={parentGoalId}
                onChange={(e) => setParentGoalId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              >
                <option value="">{t.common.none}</option>
                {candidateParents.map((g) => (
                  <option key={g.id} value={g.id}>
                    [{t.horizons[g.horizon]}] {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="goal-why" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
              {t.goals.whyItMatters}
            </label>
            <textarea
              id="goal-why"
              rows={2}
              value={whyItMatters}
              onChange={(e) => setWhyItMatters(e.target.value)}
              placeholder="Write one honest sentence about why this matters to you..."
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Add, Edit, Reorder & Delete Milestones */}
          <div>
            <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              {t.goals.milestones}
            </span>
            <div className="space-y-1.5 mb-2">
              {milestones.map((ms, idx) => (
                <div key={ms.id} className="flex items-center gap-1.5 bg-[#F8FAFC] dark:bg-[#1A2440] rounded-xl px-2.5 py-1.5">
                  <input
                    type="checkbox"
                    checked={ms.completed}
                    onChange={() =>
                      setMilestones((prev) =>
                        prev.map((x) => (x.id === ms.id ? { ...x, completed: !x.completed } : x))
                      )
                    }
                    className="w-4 h-4 accent-[#10B981] shrink-0"
                  />
                  <input
                    type="text"
                    value={ms.title}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((x) => (x.id === ms.id ? { ...x, title: e.target.value } : x))
                      )
                    }
                    className={`flex-1 bg-transparent text-sm outline-none min-w-0 ${ms.completed ? 'line-through text-[#64748B]' : ''}`}
                  />
                  <button
                    type="button"
                    aria-label="Move milestone up"
                    disabled={idx === 0}
                    onClick={() => moveMilestone(idx, -1)}
                    className="p-1.5 text-[#64748B] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move milestone down"
                    disabled={idx === milestones.length - 1}
                    onClick={() => moveMilestone(idx, 1)}
                    className="p-1.5 text-[#64748B] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove milestone ${ms.title}`}
                    onClick={() => setMilestones((prev) => prev.filter((x) => x.id !== ms.id))}
                    className="p-1.5 text-[#64748B] hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMilestone();
                  }
                }}
                placeholder="Add a milestone..."
                className="flex-1 min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                aria-label="Add milestone"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#F1F5F9] dark:bg-[#1A2440]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {milestones.length === 0 && (
            <div>
              <label htmlFor="goal-manual-pct" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                Manual progress ({manualProgress}%)
              </label>
              <input
                id="goal-manual-pct"
                type="range"
                min={0}
                max={100}
                step={5}
                value={manualProgress}
                onChange={(e) => setManualProgress(e.target.value)}
                className="w-full accent-[var(--brand)]"
              />
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] dark:border-[#26314F]">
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
        </form>
      </div>
    </div>
  );
};
