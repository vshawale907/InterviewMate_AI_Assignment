import { cn } from '../../utils/cn';

const variantClasses = {
  default: 'bg-[#EDE6DB] text-[#77736B] border-[#E5DED3]',
  brand: 'bg-[#F2DFD4] text-[#B65D3C] border-[#C66C48]/25',
  success: 'bg-[#DCE2D6] text-[#57604B] border-[#788269]/30',
  warning: 'bg-[#F7EED6] text-[#8B6B22] border-[#E6C982]/70',
  danger: 'bg-[#F9E3E0] text-[#9E4237] border-[#C85C50]/30',
  info: 'bg-[#F4E8E2] text-[#8B5944] border-[#D9B9AA]/60',
};

const dotClasses = {
  default: 'bg-[#99948B]',
  brand: 'bg-[#C66C48]',
  success: 'bg-[#788269]',
  warning: 'bg-[#C39443]',
  danger: 'bg-[#C85C50]',
  info: 'bg-[#8B5944]',
};

export const Badge = ({ children, variant = 'default', dot = false, className = '' }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant] || variantClasses.default,
        className
      )}
    >
      {dot ? (
        <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant] || dotClasses.default)} />
      ) : null}
      {children}
    </span>
  );
};
