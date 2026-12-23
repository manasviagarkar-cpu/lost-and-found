import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ConfirmDialogState } from '../types';

interface ConfirmDialogProps {
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

export function ConfirmDialog({ dialog, onClose }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dialog) {
      setBusy(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, busy, onClose]);

  if (!dialog) return null;

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await dialog.onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1D2939]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="glass-modal w-full max-w-[400px] rounded-3xl p-6 shadow-2xl animate-modal-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                dialog.destructive
                  ? 'bg-[#FDF0EC] text-[#B84C32]'
                  : 'bg-[#EBF1F6] text-[#375772]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="confirm-dialog-title"
                className="text-[17px] font-semibold text-[#1D2939] leading-snug"
              >
                {dialog.title}
              </h2>
              <p className="mt-1.5 text-sm text-[#526071] leading-relaxed">
                {dialog.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close dialog"
            className="-mt-2 -mr-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#526071] hover:bg-[#ECEFF4] transition-colors shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#526071] bg-[#F0F2F6] hover:bg-[#E4E8EF] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {dialog.cancelLabel || 'Cancel'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white transition-colors whitespace-nowrap disabled:opacity-60 ${
              dialog.destructive
                ? 'bg-[#B84C32] hover:bg-[#9E3E27]'
                : 'bg-[#4A6E8C] hover:bg-[#375772]'
            }`}
          >
            {busy ? 'Please wait...' : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
