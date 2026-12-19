import React, { useEffect } from 'react';
import { Check, Undo2 } from 'lucide-react';

export interface ToastNotice {
  id: string;
  message: string;
  celebrate?: boolean;
  bigBurst?: boolean;
  undoLabel?: string;
  onUndo?: () => void;
}

const PARTICLES = [
  { tx: '-54px', ty: '-64px', rot: '-120deg', color: '#4F46E5' },
  { tx: '52px', ty: '-62px', rot: '115deg', color: '#F59E0B' },
  { tx: '-24px', ty: '-82px', rot: '-60deg', color: '#10B981' },
  { tx: '26px', ty: '-78px', rot: '80deg', color: '#0EA5E9' },
  { tx: '-70px', ty: '-30px', rot: '-140deg', color: '#EC4899' },
  { tx: '68px', ty: '-26px', rot: '130deg', color: '#8B5CF6' },
  { tx: '-6px', ty: '-92px', rot: '45deg', color: '#F97316' },
  { tx: '12px', ty: '-70px', rot: '-90deg', color: '#22C55E' },
  { tx: '-42px', ty: '-44px', rot: '-100deg', color: '#EF4444' },
  { tx: '40px', ty: '-42px', rot: '95deg', color: '#F59E0B' },
];

export const CelebrationToast: React.FC<{
  notice: ToastNotice | null;
  reduceMotion?: boolean;
  onDismiss: () => void;
}> = ({ notice, reduceMotion = false, onDismiss }) => {
  useEffect(() => {
    if (!notice) return;
    const ms = notice.onUndo ? 5500 : 3400;
    const timer = window.setTimeout(onDismiss, ms);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  if (!notice) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md flex justify-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative pointer-events-auto animate-celebrate-pop flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0F172A] dark:bg-[#1A2440] text-white border border-white/10 shadow-xl">
        {notice.celebrate && !reduceMotion && (
          <span className="pointer-events-none absolute left-1/2 top-0" aria-hidden="true">
            {(notice.bigBurst ? PARTICLES : PARTICLES.slice(0, 6)).map((p, i) => (
              <span
                key={i}
                className={`${notice.bigBurst ? 'animate-confetti-burst' : 'animate-confetti'} absolute block w-2.5 h-2.5 rounded-sm`}
                style={{
                  backgroundColor: p.color,
                  ['--tx' as string]: p.tx,
                  ['--ty' as string]: p.ty,
                  ['--rot' as string]: p.rot,
                }}
              />
            ))}
          </span>
        )}
        {notice.celebrate && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
        <span className="text-sm font-medium leading-snug">{notice.message}</span>
        {notice.onUndo && (
          <button
            type="button"
            onClick={() => {
              notice.onUndo?.();
              onDismiss();
            }}
            className="inline-flex items-center gap-1 shrink-0 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            {notice.undoLabel ?? 'Undo'}
          </button>
        )}
      </div>
    </div>
  );
};
