import { cn } from '../../utils/cn';

const variantClasses = {
  text: 'h-4 w-full rounded-md',
  title: 'h-6 w-2/3 rounded-lg',
  circle: 'h-10 w-10 rounded-full',
  rect: 'h-24 w-full rounded-xl',
  card: 'h-36 w-full rounded-2xl',
};

export const Skeleton = ({ variant = 'text', className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-800/90',
        variantClasses[variant] || variantClasses.text,
        className
      )}
    />
  );
};
