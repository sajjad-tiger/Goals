import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Edit3,
  Package,
  Plus,
  Trash2,
} from 'lucide-react';
import { AppData, Goal, HORIZON_ORDER, PACK_TEMPLATES, PackTemplate } from '../types';
import { computeGoalProgress, getGoalAncestry } from '../lib/progress';
import { formatShortDate } from '../lib/date';
import { hexToRgba } from '../lib/colorUtils';
import { getTranslations } from '../lib/i18n';
import { CategoryIcon } from './CategoryIcon';
import { EmptyState } from './EmptyState';

interface GoalsScreenProps {
  data: AppData;
  onOpenNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDuplicateGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
  onToggleArchiveGoal: (goalId: string) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onToggleTask: (taskId: string) => void;
  onApplyPackTemplate: (pack: PackTemplate) => void;
}

export const GoalsScreen: React.FC<GoalsScreenProps> = ({
  data,
  onOpenNewGoal,
  onEditGoal,
  onDuplicateGoal,
  onDeleteGoal,
  onToggleArchiveGoal,
  onToggleMilestone,
  onToggleTask,
  onApplyPackTemplate,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const [groupBy, setGroupBy] = useState<'horizon' | 'category'>('horizon');
  const [showArchived, setShowArchived] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const catMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const visibleGoals = useMemo(
    () => data.goals.filter((g) => (showArchived ? g.archived : !g.archived)),
    [data.goals, showArchived]
  );

  const groups = useMemo(() => {
    if (groupBy === 'horizon') {
      return HORIZON_ORDER.slice()
        .reverse()
        .map((h) => ({
          key: h,
          label: t.horizons[h],
          items: visibleGoals.filter((g) => g.horizon === h),
        }))
        .filter((g) => g.items.length > 0);
    }
    return data.categories
      .map((cat) => ({
        key: cat.id,
        label: lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name,
        color: cat.color,
        icon: cat.icon,
        items: visibleGoals.filter((g) => g.categoryId === cat.id),
      }))
      .filter((g) => g.items.length > 0);
  }, [groupBy, visibleGoals, data.categories, t, lang]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {t.nav.goals}
        </h1>
        <button
          type="button"
          onClick={onOpenNewGoal}
          className="min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          style={{
            background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {t.goals.newGoal}
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2440]">
          <button
            type="button"
            onClick={() => setGroupBy('horizon')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap ${
              groupBy === 'horizon'
                ? 'bg-white dark:bg-[#121A2E] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {t.goals.byHorizon}
          </button>
          <button
            type="button"
            onClick={() => setGroupBy('category')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap ${
              groupBy === 'category'
                ? 'bg-white dark:bg-[#121A2E] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {t.goals.byCategory}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 ${
            showArchived
              ? 'border-[var(--brand)] text-[var(--brand)] bg-[var(--brand-soft)]'
              : 'border-[#E2E8F0] dark:border-[#26314F] text-[#64748B] dark:text-[#94A3B8] bg-white dark:bg-[#121A2E]'
          }`}
        >
          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
          {t.goals.showArchived}
        </button>
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          kind="goals"
          title={showArchived ? 'No archived goals yet' : t.goals.emptyTitle}
          body={
            showArchived
              ? 'Finished goals you archive will rest cleanly here.'
              : t.goals.emptyBody
          }
          action={
            !showArchived && (
              <button
                type="button"
                onClick={onOpenNewGoal}
                className="min-h-[44px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
              >
                {t.goals.newGoal}
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.key} className="space-y-3">
              <h2 className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2 px-1">
                {'icon' in group && group.icon && (
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: group.color }}
                  >
                    <CategoryIcon name={group.icon} className="w-3.5 h-3.5" />
                  </span>
                )}
                <span>{group.label}</span>
                <span className="font-num">({group.items.length})</span>
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {group.items.map((goal) => {
                  const prog = computeGoalProgress(goal.id, data.goals, data.tasks);
                  const cat = catMap.get(goal.categoryId);
                  const gColor = goal.color || cat?.color || '#4F46E5';
                  const ancestry = getGoalAncestry(goal.parentGoalId, data.goals);
                  const linkedTasks = data.tasks.filter(
                    (tk) => tk.goalId === goal.id && !tk.skipped
                  );

                  return (
                    <article
                      key={goal.id}
                      className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] overflow-hidden flex flex-col"
                    >
                      {/* Soft tinted header in category/goal color */}
                      <div
                        className="px-5 py-4 flex items-start justify-between gap-3 border-b"
                        style={{
                          backgroundColor: hexToRgba(gColor, 0.12),
                          borderColor: hexToRgba(gColor, 0.2),
                        }}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {cat && (
                            <span
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
                              style={{ backgroundColor: gColor }}
                            >
                              <CategoryIcon name={cat.icon} className="w-4 h-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                              {goal.title}
                            </h3>
                            <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1] flex flex-wrap items-center gap-1.5">
                              <span>{cat ? (lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name) : ''}</span>
                              <span aria-hidden="true">·</span>
                              <span>{t.horizons[goal.horizon]}</span>
                              {goal.targetDate && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-num">
                                    {formatShortDate(goal.targetDate, lang)}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="font-num text-xl font-bold shrink-0" style={{ color: gColor }}>
                          {prog.percent}%
                        </span>
                      </div>

                      <div className="p-5 flex-1 flex flex-col gap-4">
                        {/* Gradient Progress bar */}
                        <div>
                          <div className="h-2.5 rounded-full bg-[#F1F5F9] dark:bg-[#1A2440] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${prog.percent}%`,
                                background:
                                  prog.percent >= 100
                                    ? 'linear-gradient(90deg, #10B981 0%, #22C55E 100%)'
                                    : `linear-gradient(90deg, ${gColor} 0%, ${hexToRgba(gColor, 0.65)} 100%)`,
                              }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5">
                            <span>
                              {prog.source === 'rollup'
                                ? t.goals.rollupBadge
                                : prog.source === 'milestones'
                                  ? 'From milestones'
                                  : prog.source === 'tasks'
                                    ? 'From tasks'
                                    : prog.source === 'manual'
                                      ? 'Manual progress'
                                      : 'No linked items yet'}
                            </span>
                            {prog.milestoneTotal > 0 && (
                              <span className="font-num">
                                · {prog.milestoneDone}/{prog.milestoneTotal} milestones
                              </span>
                            )}
                            {prog.taskTotal > 0 && (
                              <span className="font-num">
                                · {prog.taskDone}/{prog.taskTotal} tasks
                              </span>
                            )}
                          </p>
                        </div>

                        {ancestry.length > 0 && (
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            ↗ {ancestry.map((a) => a.title).join(' → ')}
                          </p>
                        )}

                        {goal.whyItMatters && (
                          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                            {goal.whyItMatters}
                          </p>
                        )}

                        {/* Inline Milestones */}
                        {goal.milestones.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
                            <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              {t.goals.milestones}
                            </p>
                            {goal.milestones.map((ms) => (
                              <button
                                key={ms.id}
                                type="button"
                                onClick={() => onToggleMilestone(goal.id, ms.id)}
                                className="w-full min-h-[36px] flex items-center gap-2.5 text-start text-sm"
                              >
                                <span
                                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                                  style={{
                                    borderColor: ms.completed ? '#10B981' : gColor,
                                    backgroundColor: ms.completed ? '#10B981' : undefined,
                                  }}
                                >
                                  {ms.completed && <Check className="w-3.5 h-3.5 stroke-[2.5] text-white" />}
                                </span>
                                <span className={ms.completed ? 'line-through text-[#64748B]' : ''}>
                                  {ms.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Inline Linked Tasks */}
                        {linkedTasks.length > 0 && (
                          <div className="space-y-1 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
                            <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              {t.goals.linkedTasks}
                            </p>
                            {linkedTasks.slice(0, 3).map((tk) => (
                              <button
                                key={tk.id}
                                type="button"
                                onClick={() => onToggleTask(tk.id)}
                                className="w-full min-h-[34px] flex items-center gap-2.5 text-start text-xs"
                              >
                                <span
                                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                                  style={{
                                    borderColor: tk.completed ? '#10B981' : gColor,
                                    backgroundColor: tk.completed ? '#10B981' : undefined,
                                  }}
                                >
                                  {tk.completed && <Check className="w-2.5 h-2.5 stroke-[3] text-white" />}
                                </span>
                                <span className={`truncate ${tk.completed ? 'line-through text-[#64748B]' : ''}`}>
                                  {tk.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Actions with Duplicate & inline Delete Confirmation */}
                        <div className="mt-auto flex flex-wrap items-center justify-end gap-1 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
                          {confirmDeleteId === goal.id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#EF4444] font-medium">Delete goal?</span>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteGoal(goal.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-[#EF4444] text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] px-2.5 text-xs text-[#64748B]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditGoal(goal)}
                                aria-label={`${t.common.edit} ${goal.title}`}
                                className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                {t.common.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicateGoal(goal)}
                                aria-label={`Duplicate ${goal.title}`}
                                className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium text-[#64748B] hover:text-[var(--brand)] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] inline-flex items-center gap-1"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleArchiveGoal(goal.id)}
                                aria-label={goal.archived ? `Restore ${goal.title}` : `Archive ${goal.title}`}
                                className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium text-[#64748B] hover:text-[var(--brand)] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] inline-flex items-center gap-1"
                              >
                                {goal.archived ? (
                                  <ArchiveRestore className="w-3.5 h-3.5" />
                                ) : (
                                  <Archive className="w-3.5 h-3.5" />
                                )}
                                {goal.archived ? t.common.unarchive : t.common.archive}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(goal.id)}
                                aria-label={`${t.common.delete} ${goal.title}`}
                                className="min-w-[38px] min-h-[38px] rounded-xl text-[#64748B] hover:text-[#EF4444] inline-flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* One-tap Pack Templates */}
      <section className="space-y-3 pt-2">
        <h2 className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2 px-1">
          <Package className="w-4 h-4 text-[var(--brand)]" />
          One-tap starter packs
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PACK_TEMPLATES.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => onApplyPackTemplate(pack)}
              className="text-start rounded-2xl border p-4 hover:shadow-md transition-all"
              style={{
                backgroundColor: hexToRgba(pack.color, 0.08),
                borderColor: hexToRgba(pack.color, 0.25),
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: pack.color }}
                >
                  <CategoryIcon name={pack.icon} className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold" style={{ color: pack.color }}>
                  + Add pack
                </span>
              </div>
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {lang === 'ur' ? pack.nameUr : pack.name}
              </p>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1] leading-snug">
                {lang === 'ur' ? pack.descriptionUr : pack.description}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
