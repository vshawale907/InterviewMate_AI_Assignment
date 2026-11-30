import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';

const variantClasses = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-500 active:bg-brand-700 shadow-glow border border-brand-500/40 focus-visible:ring-brand-400',
  secondary:
    'bg-surface-800 text-slate-100 hover:bg-surface-700 border border-slate-700/80 focus-visible:ring-slate-400',
  outline:
    'bg-transparent text-slate-200 hover:bg-surface-800/80 border border-slate-700 hover:border-slate-600 focus-visible:ring-brand-400',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-surface-800/70 border border-transparent focus-visible:ring-slate-400',
  danger:
    'bg-rose-600/90 text-white hover:bg-rose-500 border border-rose-500/40 focus-visible:ring-rose-400',
};

const sizeClasses = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      fullWidth = false,
      leftIcon = null,
      rightIcon = null,
      type = 'button',
      className = '',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        whileTap={isDisabled ? undefined : { scale: 0.98 }}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-950',
          'disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none',
          variantClasses[variant] || variantClasses.primary,
          sizeClasses[size] || sizeClasses.md,
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {loading ? (
          <Spinner size="sm" className="border-current/30 border-t-current" />
        ) : leftIcon ? (
          <span className="inline-flex shrink-0">{leftIcon}</span>
        ) : null}
        <span>{children}</span>
        {!loading && rightIcon ? <span className="inline-flex shrink-0">{rightIcon}</span> : null}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
