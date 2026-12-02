import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Modal = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer = null,
  size = 'md',
  closeOnBackdrop = true,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          {/* Warm dark charcoal backdrop so background blurs and recedes cleanly */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className="fixed inset-0 bg-[#282722]/45 backdrop-blur-xs"
            style={{ backgroundColor: 'rgba(40, 39, 34, 0.45)', backdropFilter: 'blur(4px)' }}
          />

          {/* Solid warm ivory modal surface */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={cn(
              'relative z-10 w-full rounded-[18px] border border-[#D4C9BA] bg-[#FFFCF7] p-6 text-[#282722]',
              sizeClasses[size] || sizeClasses.md
            )}
            style={{
              backgroundColor: '#FFFCF7',
              boxShadow: '0 24px 60px rgba(40, 39, 34, 0.18)',
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                {title ? (
                  <h2 className="font-serif text-2xl text-[#282722]">{title}</h2>
                ) : null}
                {description ? (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#77736B]">{description}</p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-[8px] p-1.5 text-[#99948B] transition-colors hover:bg-[#EDE6DB] hover:text-[#282722] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C66C48]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">{children}</div>

            {footer ? (
              <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E5DED3] pt-4">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
};
