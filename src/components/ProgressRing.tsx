import React, { useId } from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  colorEnd?: string;
  label?: string;
  sublabel?: string;
  onWhite?: boolean;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  size = 96,
  strokeWidth = 9,
  color = 'var(--brand)',
  colorEnd = 'var(--brand-2)',
  label,
  sublabel,
  onWhite = false,
}) => {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% complete`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={clamped >= 100 ? '#10B981' : color} />
            <stop offset="100%" stopColor={clamped >= 100 ? '#22C55E' : colorEnd} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={onWhite ? 'rgba(255,255,255,0.22)' : 'var(--border)'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={onWhite ? '#FFFFFF' : `url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span
          className={`font-num text-xl font-semibold ${
            onWhite ? 'text-white' : 'text-[#0F172A] dark:text-[#F1F5F9]'
          }`}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className={`text-[11px] mt-0.5 ${
              onWhite ? 'text-white/80' : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
