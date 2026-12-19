import React, { useState } from 'react';
import { CheckSquare, Flame, Plus, StickyNote, Target, X } from 'lucide-react';
import { Language } from '../types';

interface QuickAddFabProps {
  lang: Language;
  onAddTask: () => void;
  onAddGoal: () => void;
  onAddHabit: () => void;
  onAddNote: () => void;
}

export const QuickAddFab: React.FC<QuickAddFabProps> = ({
  lang,
  onAddTask,
  onAddGoal,
  onAddHabit,
  onAddNote,
}) => {
  const [open, setOpen] = useState(false);

  const actions = [
    {
      id: 'task',
      label: lang === 'ur' ? 'نیا کام' : 'Task',
      icon: <CheckSquare className="w-4 h-4" />,
      color: '#4F46E5',
      onClick: onAddTask,
    },
    {
      id: 'goal',
      label: lang === 'ur' ? 'نیا ہدف' : 'Goal',
      icon: <Target className="w-4 h-4" />,
      color: '#8B5CF6',
      onClick: onAddGoal,
    },
    {
      id: 'habit',
      label: lang === 'ur' ? 'نئی عادت' : 'Habit',
      icon: <Flame className="w-4 h-4" />,
      color: '#10B981',
      onClick: onAddHabit,
    },
    {
      id: 'note',
      label: lang === 'ur' ? 'نوٹ' : 'Note',
      icon: <StickyNote className="w-4 h-4" />,
      color: '#F59E0B',
      onClick: onAddNote,
    },
  ];

  return (
    <div className="no-print fixed bottom-20 end-4 lg:bottom-6 lg:end-6 z-40 flex flex-col items-end gap-2">
      {open && (
        <div
          className="flex flex-col items-end gap-2 mb-1 animate-sheet-up"
          role="menu"
          aria-label="Quick add menu"
        >
          {actions.map((a) => (
            <button
              key={a.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                a.onClick();
              }}
              className="min-h-[44px] flex items-center gap-2.5 ps-4 pe-3 rounded-2xl bg-white dark:bg-[#1A2440] border border-[#E2E8F0] dark:border-[#26314F] shadow-lg text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:scale-[1.02] transition-transform"
            >
              <span>{a.label}</span>
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: a.color }}
              >
                {a.icon}
              </span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close quick add' : 'Quick add'}
        aria-expanded={open}
        className="w-14 h-14 rounded-2xl text-white shadow-xl flex items-center justify-center active:scale-95 transition-transform"
        style={{
          background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
        }}
      >
        {open ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
      </button>
    </div>
  );
};
