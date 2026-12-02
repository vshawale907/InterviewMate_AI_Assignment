import { cn } from '../../utils/cn';

const variantClasses = {
  text: 'h-4 w-full rounded-[6px]',
  title: 'h-6 w-2/3 rounded-[8px]',
  circle: 'h-10 w-10 rounded-full',
  rect: 'h-24 w-full rounded-[12px]',
  card: 'h-36 w-full rounded-[16px]',
};

export const Skeleton = ({ variant = 'text', className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-oat',
        variantClasses[variant] || variantClasses.text,
        className
      )}
    />
  );
};
