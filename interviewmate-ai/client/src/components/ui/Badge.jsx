import { cn } from '../../utils/cn';

const variantClasses = {
  default: 'bg-slate-800/90 text-slate-300 border-slate-700/80',
  brand: 'bg-brand-500/15 text-brand-200 border-brand-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  info: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

const dotClasses = {
  default: 'bg-slate-400',
  brand: 'bg-brand-400',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
  info: 'bg-sky-400',
};

export const Badge = ({ children, variant = 'default', dot = false, className = '' }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant] || variantClasses.default,
        className
      )}
    >
      {dot ? (
        <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant] || dotClasses.default)} />
      ) : null}
      {children}
    </span>
  );
};
