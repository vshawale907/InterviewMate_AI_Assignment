import { cn } from '../../utils/cn';

export const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-[#E5DED3] bg-[#FFFCF7] shadow-card',
        hover && 'transition-all duration-200 hover:border-[#D4C9BA] hover:shadow-lift',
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
  <h3 className={cn('text-lg font-semibold tracking-tight text-ink', className)}>{children}</h3>
);

export const CardDescription = ({ children, className = '' }) => (
  <p className={cn('text-sm text-ink-secondary', className)}>{children}</p>
);

export const CardContent = ({ children, className = '' }) => (
  <div className={cn(className)}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={cn('mt-5 flex items-center justify-end gap-3 border-t border-sand pt-4', className)}>
    {children}
  </div>
);
