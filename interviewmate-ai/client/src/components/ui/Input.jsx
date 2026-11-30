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
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-slate-300"
          >
            {label}
            {required ? <span className="ml-1 text-rose-400">*</span> : null}
          </label>
        ) : null}

        <div className="relative flex items-center">
          {leftIcon ? (
            <span className="pointer-events-none absolute left-3.5 text-slate-400">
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
              'w-full rounded-xl border bg-surface-900/90 text-sm text-slate-100 placeholder:text-slate-500',
              'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0',
              as === 'textarea' ? 'py-2.5 px-3.5 resize-y min-h-[90px]' : 'h-10 px-3.5',
              leftIcon && 'pl-10',
              rightElement && 'pr-10',
              error
                ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
                : 'border-slate-700/80 hover:border-slate-600 focus:border-brand-500 focus:ring-brand-500/25',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              className
            )}
            {...props}
          />

          {rightElement ? (
            <span className="absolute right-2.5 flex items-center text-slate-400">
              {rightElement}
            </span>
          ) : null}
        </div>

        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-rose-400">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-slate-500">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
