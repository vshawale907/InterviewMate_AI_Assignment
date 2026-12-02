import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Select = forwardRef(
  (
    {
      label,
      options = [],
      placeholder = 'Select an option',
      error,
      hint,
      className = '',
      containerClassName = '',
      id,
      required = false,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
      <div className={cn('space-y-1.5', containerClassName)}>
        {label ? (
          <label htmlFor={selectId} className="block text-[13px] font-medium text-ink">
            {label}
            {required ? <span className="ml-1 text-terracotta">*</span> : null}
          </label>
        ) : null}

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-10 w-full appearance-none rounded-[11px] border bg-ivory pl-3.5 pr-10 text-sm text-ink',
              'transition-colors duration-150 focus:outline-none focus:ring-2',
              error
                ? 'border-status-error/80 focus:border-status-error focus:ring-status-error/15'
                : 'border-sand hover:border-sand-strong focus:border-terracotta focus:ring-terracotta/15',
              'disabled:cursor-not-allowed disabled:bg-oat/60 disabled:opacity-70',
              className
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" className="bg-ivory text-ink-muted">
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => {
              const value = typeof opt === 'string' ? opt : opt.value;
              const text = typeof opt === 'string' ? opt : opt.label;
              return (
                <option key={value} value={value} className="bg-ivory text-ink">
                  {text}
                </option>
              );
            })}
          </select>

          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
        </div>

        {error ? (
          <p className="text-xs text-status-error">{error}</p>
        ) : hint ? (
          <p className="text-xs text-ink-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
