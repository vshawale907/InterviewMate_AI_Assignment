import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export const BrandLogo = ({ to = '/', compact = false, size = 'md', className = '' }) => {
  const sizeClass =
    size === 'lg' ? 'text-[28px]' : size === 'sm' ? 'text-[20px]' : 'text-[23px]';

  return (
    <Link
      to={to}
      aria-label="morrow. home"
      className={cn(
        'inline-flex items-center rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
        className
      )}
    >
      {compact ? (
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-sand bg-ivory font-serif text-[20px] leading-none text-ink shadow-card">
          m<span className="text-terracotta">.</span>
        </span>
      ) : (
        <span
          className={cn(
            'font-serif leading-none tracking-[-0.02em] text-ink select-none',
            sizeClass
          )}
        >
          morrow<span className="text-terracotta">.</span>
        </span>
      )}
    </Link>
  );
};
