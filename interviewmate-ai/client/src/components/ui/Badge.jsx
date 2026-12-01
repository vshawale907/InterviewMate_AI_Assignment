import { cn } from '../../utils/cn';

const variantClasses = {
  default: 'bg-oat text-ink-secondary border-sand',
  brand: 'bg-terracotta-soft text-terracotta-hover border-terracotta/25',
  success: 'bg-sage-soft text-sage-deep border-sage/30',
  warning: 'bg-gold-soft text-gold-deep border-gold/60',
  danger: 'bg-[#F9E3E0] text-[#9E4237] border-status-error/30',
  info: 'bg-rose-soft text-rose-deep border-rose/45',
};

const dotClasses = {
  default: 'bg-ink-muted',
  brand: 'bg-terracotta',
  success: 'bg-sage',
  warning: 'bg-status-warning',
  danger: 'bg-status-error',
  info: 'bg-rose-deep',
};

export const Badge = ({ children, variant = 'default', dot = false, className = '' }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-0.5 text-xs font-medium',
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
