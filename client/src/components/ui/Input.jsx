import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

export const Input = forwardRef(
  (
    {
      label,
      error,
      hint,
      leftIcon = null,
      rightElement = null,
      as = 'input',
      rows = 3,
      className = '',
      containerClassName = '',
      id,
      required = false,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const Component = as === 'textarea' ? 'textarea' : 'input';

    return (
      <div className={cn('space-y-1.5', containerClassName)}>
        {label ? (
          <label htmlFor={inputId} className="block text-[13px] font-medium text-ink">
            {label}
            {required ? <span className="ml-1 text-terracotta">*</span> : null}
          </label>
        ) : null}

        <div className="relative flex items-center">
          {leftIcon ? (
            <span className="pointer-events-none absolute left-3.5 text-ink-muted">
              {leftIcon}
            </span>
          ) : null}

          <Component
            ref={ref}
            id={inputId}
            rows={as === 'textarea' ? rows : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            className={cn(
              'w-full rounded-[11px] border bg-ivory text-sm text-ink placeholder:text-ink-muted',
              'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0',
              as === 'textarea' ? 'min-h-[92px] resize-y px-3.5 py-2.5' : 'h-10 px-3.5',
              leftIcon && 'pl-10',
              rightElement && 'pr-10',
              error
                ? 'border-status-error/80 focus:border-status-error focus:ring-status-error/15'
                : 'border-sand hover:border-sand-strong focus:border-terracotta focus:ring-terracotta/15',
              'disabled:cursor-not-allowed disabled:bg-oat/60 disabled:opacity-70',
              className
            )}
            {...props}
          />

          {rightElement ? (
            <span className="absolute right-2.5 flex items-center text-ink-secondary">
              {rightElement}
            </span>
          ) : null}
        </div>

        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-status-error">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
