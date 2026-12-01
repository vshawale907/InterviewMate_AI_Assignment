import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';

const variantClasses = {
  primary:
    'bg-terracotta text-white hover:bg-terracotta-hover hover:-translate-y-px active:translate-y-0 border border-terracotta shadow-sm focus-visible:ring-terracotta',
  secondary:
    'bg-ivory text-ink hover:bg-oat border border-sand hover:border-sand-strong focus-visible:ring-terracotta',
  outline:
    'bg-transparent text-ink hover:bg-ivory border border-sand-strong hover:border-ink-muted focus-visible:ring-terracotta',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-oat/80 border border-transparent focus-visible:ring-terracotta',
  danger:
    'bg-status-error text-white hover:bg-[#B34E42] border border-status-error focus-visible:ring-status-error',
};

const sizeClasses = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-[10px]',
  md: 'h-10 px-4 text-sm gap-2 rounded-[11px]',
  lg: 'h-11 px-5 text-[15px] gap-2 rounded-[12px]',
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
        whileTap={isDisabled ? undefined : { scale: 0.99 }}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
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
