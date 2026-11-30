import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export const BrandLogo = ({ to = '/', compact = false, className = '' }) => {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
        className
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-700 text-white shadow-glow">
        <Sparkles className="h-5 w-5" />
      </span>
      {!compact ? (
        <span className="text-base font-bold tracking-tight text-white">
          InterviewMate <span className="text-brand-400">AI</span>
        </span>
      ) : null}
    </Link>
  );
};
