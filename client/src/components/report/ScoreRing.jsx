import { motion } from 'framer-motion';
import { Badge } from '../ui';

const getScoreMeta = (score) => {
  if (score >= 80) {
    return {
      label: 'Strong Command',
      stroke: '#788269',
      badgeVariant: 'success',
      textClass: 'text-sage-deep',
    };
  }
  if (score >= 65) {
    return {
      label: 'Solid Foundation',
      stroke: '#C39443',
      badgeVariant: 'warning',
      textClass: 'text-gold-deep',
    };
  }
  if (score >= 45) {
    return {
      label: 'Building Momentum',
      stroke: '#C66C48',
      badgeVariant: 'brand',
      textClass: 'text-terracotta-hover',
    };
  }
  return {
    label: 'Room to Grow',
    stroke: '#C85C50',
    badgeVariant: 'info',
    textClass: 'text-rose-deep',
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
            stroke="#EDE6DB"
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
            transition={{ duration: 0.75, ease: 'easeOut' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-serif text-4xl tracking-tight text-ink">{safeScore}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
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
