import React from 'react';

type EmptyKind = 'tasks' | 'goals' | 'habits' | 'review' | 'insights';

export const EmptyState: React.FC<{
  kind: EmptyKind;
  title: string;
  body: string;
  action?: React.ReactNode;
}> = ({ kind, title, body, action }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E]">
      <div className="mb-4 w-28 h-24 flex items-center justify-center" aria-hidden="true">
        {kind === 'tasks' && (
          <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none">
            <rect x="20" y="14" width="80" height="68" rx="14" stroke="var(--border)" strokeWidth="2.5" fill="var(--elevated)" />
            <circle cx="40" cy="36" r="6" stroke="var(--brand)" strokeWidth="2.5" />
            <line x1="54" y1="36" x2="84" y2="36" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.45" />
            <circle cx="40" cy="56" r="6" fill="var(--success)" />
            <path d="M37.5 56l2 2 3.5-4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="54" y1="56" x2="78" y2="56" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.35" />
          </svg>
        )}
        {kind === 'goals' && (
          <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none">
            <path d="M16 74 Q60 28 104 74" stroke="var(--border)" strokeWidth="3" strokeLinecap="round" fill="none" />
            <circle cx="60" cy="38" r="14" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="2.5" />
            <circle cx="60" cy="38" r="5" fill="var(--accent)" />
            <line x1="60" y1="52" x2="60" y2="74" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="24" y1="74" x2="96" y2="74" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.4" />
          </svg>
        )}
        {kind === 'habits' && (
          <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={18 + i * 18}
                y={34}
                width="13"
                height="28"
                rx="4"
                fill={i === 3 ? 'var(--accent)' : i % 2 === 0 ? 'var(--brand)' : 'var(--border)'}
                fillOpacity={i === 1 ? 0.6 : 0.9}
              />
            ))}
            <path d="M24 26 Q60 10 96 26" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
          </svg>
        )}
        {kind === 'review' && (
          <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none">
            <rect x="24" y="16" width="72" height="64" rx="12" fill="var(--elevated)" stroke="var(--border)" strokeWidth="2.5" />
            <line x1="38" y1="34" x2="82" y2="34" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
            <line x1="38" y1="48" x2="72" y2="48" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.5" />
            <line x1="38" y1="62" x2="64" y2="62" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.35" />
            <circle cx="80" cy="60" r="10" fill="var(--accent)" />
          </svg>
        )}
        {kind === 'insights' && (
          <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none">
            <line x1="18" y1="74" x2="102" y2="74" stroke="var(--border)" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="24" y="50" width="14" height="24" rx="4" fill="var(--border)" />
            <rect x="44" y="38" width="14" height="36" rx="4" fill="var(--brand)" fillOpacity="0.6" />
            <rect x="64" y="28" width="14" height="46" rx="4" fill="var(--brand)" />
            <rect x="84" y="20" width="14" height="54" rx="4" fill="var(--success)" />
          </svg>
        )}
      </div>
      <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] max-w-sm leading-relaxed">
        {body}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
