import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast, type ToastVariant } from '../../context/ToastContext';

const VARIANT_STYLES: Record<
  ToastVariant,
  { icon: React.ReactNode; border: string; accent: string }
> = {
  success: {
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
    border: 'border-emerald-400/25',
    accent: 'text-emerald-300',
  },
  error: {
    icon: <XCircle className="w-5 h-5 text-rose-400 shrink-0" />,
    border: 'border-rose-400/30',
    accent: 'text-rose-300',
  },
  warning: {
    icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
    border: 'border-amber-400/25',
    accent: 'text-amber-300',
  },
  info: {
    icon: <Info className="w-5 h-5 text-[#C4B5FD] shrink-0" />,
    border: 'border-[#8B5CF6]/30',
    accent: 'text-[#C4B5FD]',
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl bg-[#151B35]/95 backdrop-blur-md border ${style.border} shadow-2xl shadow-black/50`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold ${style.accent}`}>{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[#A5A9C5] leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
