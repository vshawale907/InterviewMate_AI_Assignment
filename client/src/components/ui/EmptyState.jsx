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
        'flex flex-col items-center justify-center rounded-[16px] border border-dashed border-sand-strong bg-ivory/75 px-6 py-12 text-center',
        className
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-sand bg-cream text-terracotta">
          {icon}
        </div>
      ) : null}

      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-ink-secondary">{description}</p>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
};
