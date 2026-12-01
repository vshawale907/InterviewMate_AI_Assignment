import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';

const MotionLink = motion.create(Link);

const variantClasses = {
  primary:
    'bg-[#C66C48] text-white hover:bg-[#B65D3C] hover:-translate-y-px active:translate-y-0 border border-[#C66C48] shadow-sm focus-visible:ring-[#C66C48]',
  secondary:
    'bg-[#FFFCF7] text-[#282722] hover:bg-[#EDE6DB] border border-[#E5DED3] hover:border-[#D4C9BA] focus-visible:ring-[#C66C48]',
  outline:
    'bg-transparent text-[#282722] hover:bg-[#FFFCF7] border border-[#D4C9BA] hover:border-[#99948B] focus-visible:ring-[#C66C48]',
  ghost:
    'bg-transparent text-[#77736B] hover:text-[#282722] hover:bg-[#EDE6DB]/80 border border-transparent focus-visible:ring-[#C66C48]',
  danger:
    'bg-[#C85C50] text-white hover:bg-[#B34E42] border border-[#C85C50] focus-visible:ring-[#C85C50]',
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
      to = null,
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

    const sharedClasses = cn(
      'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F0E7]',
      'disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none',
      variantClasses[variant] || variantClasses.primary,
      sizeClasses[size] || sizeClasses.md,
      fullWidth && 'w-full',
      className
    );

    const content = (
      <>
        {loading ? (
          <Spinner size="sm" className="border-current/30 border-t-current" />
        ) : leftIcon ? (
          <span className="inline-flex shrink-0">{leftIcon}</span>
        ) : null}
        <span>{children}</span>
        {!loading && rightIcon ? <span className="inline-flex shrink-0">{rightIcon}</span> : null}
      </>
    );

    if (to && !isDisabled) {
      return (
        <MotionLink
          ref={ref}
          to={to}
          whileTap={{ scale: 0.99 }}
          className={sharedClasses}
          {...props}
        >
          {content}
        </MotionLink>
      );
    }

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        whileTap={isDisabled ? undefined : { scale: 0.99 }}
        className={sharedClasses}
        {...props}
      >
        {content}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
