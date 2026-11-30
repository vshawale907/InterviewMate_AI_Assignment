import { motion } from 'framer-motion';
import { Badge } from '../ui';

const getScoreMeta = (score) => {
  if (score >= 80) {
    return {
      label: 'Excellent',
      stroke: '#34D399',
      badgeVariant: 'success',
      textClass: 'text-emerald-300',
    };
  }
  if (score >= 65) {
    return {
      label: 'Strong',
      stroke: '#818CF8',
      badgeVariant: 'brand',
      textClass: 'text-brand-200',
    };
  }
  if (score >= 45) {
    return {
      label: 'Developing',
      stroke: '#FBBF24',
      badgeVariant: 'warning',
      textClass: 'text-amber-300',
    };
  }
  return {
    label: 'Needs Practice',
    stroke: '#FB7185',
    badgeVariant: 'danger',
    textClass: 'text-rose-300',
  };
};

export const ScoreRing = ({ score = 0, size = 148, strokeWidth = 11 }) => {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeScore / 100);
  const meta = getScoreMeta(safeScore);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1E293B"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={meta.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-white">
            {safeScore}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            out of 100
          </span>
        </div>
      </div>

      <Badge variant={meta.badgeVariant} dot>
        <span className={meta.textClass}>{meta.label}</span>
      </Badge>
    </div>
  );
};
