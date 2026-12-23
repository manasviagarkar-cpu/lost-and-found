import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
  hasBottomBar?: boolean;
}

export function ToastContainer({
  toasts,
  onDismiss,
  hasBottomBar = false,
}: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className={`fixed left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none md:left-auto md:right-5 md:top-5 md:bottom-auto md:w-[360px] ${
        hasBottomBar ? 'bottom-[84px]' : 'bottom-5'
      }`}
      aria-live="polite"
      role="status"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-[#E8F4EF]/95 text-[#1D5F47] border border-[#BFE0D2]'
            : toast.tone === 'error'
            ? 'bg-[#FDF0EC]/95 text-[#9C3A24] border border-[#F2C9BC]'
            : 'bg-white/95 text-[#1D2939] border border-[#D8E1EA]';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
            ? AlertCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-modal-in backdrop-blur-md rounded-2xl shadow-lg px-4 py-3 flex items-start gap-2.5 text-sm font-medium ${toneClasses}`}
          >
            <Icon className="w-[18px] h-[18px] shrink-0 mt-0.5" aria-hidden="true" />
            <span className="flex-1 min-w-0 break-words leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="-my-1.5 -mr-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl opacity-70 hover:opacity-100 transition-opacity shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
