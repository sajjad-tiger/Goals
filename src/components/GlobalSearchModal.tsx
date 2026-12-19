import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, Search, StickyNote, Target, X } from 'lucide-react';
import { AppData, Goal, Habit, Task } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  onSelectTask: (task: Task) => void;
  onSelectGoal: (goal: Goal) => void;
  onGoToHabits: (habit: Habit) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  data,
  onSelectTask,
  onSelectGoal,
  onGoToHabits,
}) => {
  const [query, setQuery] = useState('');
  const catMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { tasks: [], goals: [], habits: [], notes: [] };
    return {
      tasks: data.tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.notes ?? '').toLowerCase().includes(q) ||
            t.tags.some((tg) => tg.toLowerCase().includes(q))
        )
        .slice(0, 8),
      goals: data.goals
        .filter(
          (g) =>
            g.title.toLowerCase().includes(q) ||
            g.whyItMatters.toLowerCase().includes(q)
        )
        .slice(0, 6),
      habits: data.habits
        .filter((h) => h.title.toLowerCase().includes(q))
        .slice(0, 6),
      notes: (data.quickNotes ?? [])
        .filter((n) => n.text.toLowerCase().includes(q))
        .slice(0, 5),
    };
  }, [query, data]);

  if (!open) return null;

  const total =
    results.tasks.length +
    results.goals.length +
    results.habits.length +
    results.notes.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div className="animate-sheet-up w-full max-w-xl rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2E8F0] dark:border-[#26314F]">
          <Search className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, goals, habits, notes..."
            className="flex-1 bg-transparent text-sm text-[#0F172A] dark:text-[#F1F5F9] outline-none min-h-[36px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="min-w-[38px] min-h-[38px] rounded-xl inline-flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!query.trim() ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] text-center py-6">
              Type a keyword to search across all tasks, goals, habits, and notes.
            </p>
          ) : total === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] text-center py-6">
              No matches for “{query}”.
            </p>
          ) : (
            <>
              {results.tasks.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Tasks
                  </p>
                  {results.tasks.map((t) => {
                    const cat = catMap.get(t.categoryId);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTask(t);
                          onClose();
                        }}
                        className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] text-start text-sm"
                      >
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          style={{ color: cat?.color ?? 'var(--brand)' }}
                        />
                        <span className={`flex-1 truncate ${t.completed ? 'line-through text-[#64748B]' : ''}`}>
                          {t.title}
                        </span>
                        <span className="text-[11px] text-[#64748B] font-num">{t.horizon}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {results.goals.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Goals
                  </p>
                  {results.goals.map((g) => {
                    const cat = catMap.get(g.categoryId);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          onSelectGoal(g);
                          onClose();
                        }}
                        className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] text-start text-sm"
                      >
                        <Target className="w-4 h-4 shrink-0" style={{ color: g.color ?? cat?.color ?? 'var(--brand)' }} />
                        <span className="flex-1 truncate">{g.title}</span>
                        <span className="text-[11px] text-[#64748B] font-num">{g.horizon}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {results.habits.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Habits
                  </p>
                  {results.habits.map((h) => {
                    const cat = catMap.get(h.categoryId);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          onGoToHabits(h);
                          onClose();
                        }}
                        className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] text-start text-sm"
                      >
                        {h.icon ? (
                          <CategoryIcon
                            name={h.icon}
                            className="w-4 h-4 shrink-0"
                            style={{ color: h.color ?? cat?.color ?? '#10B981' }}
                          />
                        ) : (
                          <Flame className="w-4 h-4 shrink-0" style={{ color: h.color ?? cat?.color ?? '#F59E0B' }} />
                        )}
                        <span className="flex-1 truncate">{h.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {results.notes.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Notes
                  </p>
                  {results.notes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start gap-2.5 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#1A2440] text-xs"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                      <span className="flex-1">{n.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
