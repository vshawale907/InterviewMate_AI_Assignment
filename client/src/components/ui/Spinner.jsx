import { cn } from '../../utils/cn';

const sizeClasses = {
  xs: 'h-3.5 w-3.5 border-2',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[3px]',
  xl: 'h-12 w-12 border-[3px]',
};

export const Spinner = ({ size = 'md', className = '', label = '' }) => {
  return (
    <span className="inline-flex items-center gap-2.5" role="status" aria-live="polite">
      <span
        className={cn(
          'inline-block animate-spin rounded-full border-terracotta/25 border-t-terracotta',
          sizeClasses[size] || sizeClasses.md,
          className
        )}
      />
      {label ? <span className="text-sm text-ink-secondary">{label}</span> : null}
      <span className="sr-only">{label || 'Loading'}</span>
    </span>
  );
};
