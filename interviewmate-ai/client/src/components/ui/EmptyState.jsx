import { cn } from '../../utils/cn';

export const EmptyState = ({
  icon = null,
  title,
  description,
  action = null,
  className = '',
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-surface-900/40 px-6 py-12 text-center',
        className
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-surface-850 text-brand-400">
          {icon}
        </div>
      ) : null}

      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
};
