"use client";

interface ConfidenceGaugeProps {
  /** Percentage from 0 to 100, or null when idle */
  value: number | null;
  color: string;
  label: string;
  subtitle: string;
}

const TOTAL_TICKS = 44;

export function ConfidenceGauge({
  value,
  color,
  label,
  subtitle,
}: ConfidenceGaugeProps) {
  const clamped = value === null ? 0 : Math.max(0, Math.min(100, value));
  const activeTicks = value === null ? 0 : Math.round((clamped / 100) * TOTAL_TICKS);

  const cx = 130;
  const cy = 122;
  const outerR = 104;
  const innerR = 82;

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 260 142"
        className="w-full max-w-[250px] overflow-visible"
        role="img"
        aria-label={value === null ? "Awaiting leaf scan" : `Confidence ${clamped.toFixed(1)} percent`}
      >
        {Array.from({ length: TOTAL_TICKS }).map((_, i) => {
          // Sweep from 180 deg (left) to 0 deg (right)
          const t = i / (TOTAL_TICKS - 1);
          const angle = Math.PI - t * Math.PI;
          const x1 = Number((cx + innerR * Math.cos(angle)).toFixed(2));
          const y1 = Number((cy - innerR * Math.sin(angle)).toFixed(2));
          const x2 = Number((cx + outerR * Math.cos(angle)).toFixed(2));
          const y2 = Number((cy - outerR * Math.sin(angle)).toFixed(2));
          const isFilled = i < activeTicks;

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isFilled ? color : "#e4e2da"}
              strokeWidth={3.2}
              strokeLinecap="round"
            />
          );
        })}

        {/* Subtle center dot marker */}
        <circle
          cx={cx}
          cy={cy - 68}
          r={3.2}
          fill={value === null ? "#d0cec5" : color}
        />

        {/* Big clean percentage inside the arch */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          className="fill-ink font-sans text-[38px] font-semibold tracking-tight"
        >
          {value === null ? "—" : `${clamped.toFixed(0)}%`}
        </text>
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          className="fill-ink-muted font-sans text-[11px] font-medium"
        >
          {label}
        </text>
      </svg>

      <p className="mt-1 text-center text-xs text-ink-muted">{subtitle}</p>
    </div>
  );
}
