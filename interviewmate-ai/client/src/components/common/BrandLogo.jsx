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
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E5DED3] bg-[#FFFCF7] font-serif text-[20px] leading-none text-[#282722] shadow-card">
          m<span className="text-[#C66C48]">.</span>
        </span>
      ) : (
        <span
          className={cn(
            'font-serif leading-none tracking-[-0.02em] text-[#282722] select-none',
            sizeClass
          )}
        >
          morrow<span className="text-[#C66C48]">.</span>
        </span>
      )}
    </Link>
  );
};
