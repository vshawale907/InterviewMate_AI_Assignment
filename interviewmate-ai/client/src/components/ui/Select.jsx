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
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-slate-300"
          >
            {label}
            {required ? <span className="ml-1 text-rose-400">*</span> : null}
          </label>
        ) : null}

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-10 w-full appearance-none rounded-xl border bg-surface-900/90 pl-3.5 pr-10 text-sm text-slate-100',
              'transition-colors duration-150 focus:outline-none focus:ring-2',
              error
                ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
                : 'border-slate-700/80 hover:border-slate-600 focus:border-brand-500 focus:ring-brand-500/25',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              className
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" className="bg-surface-900 text-slate-400">
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => {
              const value = typeof opt === 'string' ? opt : opt.value;
              const text = typeof opt === 'string' ? opt : opt.label;
              return (
                <option key={value} value={value} className="bg-surface-900 text-slate-100">
                  {text}
                </option>
              );
            })}
          </select>

          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        {error ? (
          <p className="text-xs text-rose-400">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
