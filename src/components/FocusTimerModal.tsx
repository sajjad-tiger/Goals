import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { Task } from '../types';
import { ProgressRing } from './ProgressRing';

const PRESETS = [
  { label: '25 / 5', focusMin: 25, breakMin: 5 },
  { label: '50 / 10', focusMin: 50, breakMin: 10 },
  { label: '15 / 3', focusMin: 15, breakMin: 3 },
];

export const FocusTimerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  initialTaskId?: string;
  onCompleteSession: (taskId: string | undefined, taskTitle: string, minutes: number) => void;
}> = ({ open, onClose, tasks, initialTaskId, onCompleteSession }) => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(initialTaskId ?? '');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].focusMin * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (initialTaskId) setSelectedTaskId(initialTaskId);
  }, [initialTaskId]);

  useEffect(() => {
    if (!running || !open) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const preset = PRESETS[presetIdx];
          if (phase === 'focus') {
            const t = tasks.find((x) => x.id === selectedTaskId);
            onCompleteSession(t?.id, t?.title ?? 'Focused work', preset.focusMin);
            setPhase('break');
            return preset.breakMin * 60;
          } else {
            setPhase('focus');
            return preset.focusMin * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, open, presetIdx, phase, selectedTaskId, tasks, onCompleteSession]);

  if (!open) return null;

  const preset = PRESETS[presetIdx];
  const totalSec = (phase === 'focus' ? preset.focusMin : preset.breakMin) * 60;
  const pct = Math.round(((totalSec - secondsLeft) / totalSec) * 100);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const openTasks = tasks.filter((t) => !t.completed && !t.skipped);

  const selectPreset = (idx: number) => {
    setPresetIdx(idx);
    setRunning(false);
    setPhase('focus');
    setSecondsLeft(PRESETS[idx].focusMin * 60);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Focus timer"
    >
      <div className="animate-sheet-up w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Focus timer
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {phase === 'focus' ? 'Quiet focus block' : 'Short restorative break'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex justify-center gap-2 mb-6">
          {PRESETS.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => selectPreset(idx)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                idx === presetIdx
                  ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                  : 'bg-[#F1F5F9] dark:bg-[#1A2440] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {p.label} min
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center my-4">
          <ProgressRing
            percent={pct}
            size={188}
            strokeWidth={12}
            color={phase === 'focus' ? 'var(--brand)' : 'var(--success)'}
            label={`${mm}:${ss}`}
            sublabel={phase === 'focus' ? 'Focus' : 'Break'}
          />
        </div>

        <div className="mt-5">
          <label
            htmlFor="focus-task-select"
            className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
          >
            Linked task
          </label>
          <select
            id="focus-task-select"
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="">General focus session</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--brand)] text-[var(--brand-ink)] font-semibold text-sm active:scale-[0.98] transition-transform"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setPhase('focus');
              setSecondsLeft(preset.focusMin * 60);
            }}
            aria-label="Reset timer"
            className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-2xl border border-[#E2E8F0] dark:border-[#26314F] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
