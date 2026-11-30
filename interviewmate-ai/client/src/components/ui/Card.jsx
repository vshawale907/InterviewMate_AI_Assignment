import { cn } from '../../utils/cn';

export const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-800/90 bg-surface-900/80 shadow-card backdrop-blur-sm',
        hover && 'transition-all duration-200 hover:border-slate-700 hover:bg-surface-900',
        padding,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '' }) => (
  <div className={cn('mb-4 space-y-1', className)}>{children}</div>
);

export const CardTitle = ({ children, className = '' }) => (
  <h3 className={cn('text-base font-semibold tracking-tight text-slate-100', className)}>
    {children}
  </h3>
);

export const CardDescription = ({ children, className = '' }) => (
  <p className={cn('text-sm text-slate-400', className)}>{children}</p>
);

export const CardContent = ({ children, className = '' }) => (
  <div className={cn(className)}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={cn('mt-5 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4', className)}>
    {children}
  </div>
);
