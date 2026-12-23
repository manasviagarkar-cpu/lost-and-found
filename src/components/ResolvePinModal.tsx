import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { resolveItemApi } from '../lib/api';
import { isValidPin } from '../lib/validation';
import { Item } from '../types';

interface ResolvePinModalProps {
  item: Item;
  studentId: string;
  onClose: () => void;
  onResolved: () => void;
}

export function ResolvePinModal({
  item,
  studentId,
  onClose,
  onResolved,
}: ResolvePinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isValidPin(pin)) {
      setError('Enter the 4-digit PIN created when this post was submitted.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resolveItemApi(studentId, item.id, pin.trim());
      if (!res.ok) {
        setError(res.error || 'Could not mark item as returned.');
        return;
      }
      onResolved();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1D2939]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolve-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="glass-modal w-full sm:max-w-[400px] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl animate-sheet-in pb-safe">
        <div className="w-10 h-1 rounded-full bg-[#CBD2D9] mx-auto mb-4 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F4EF] text-[#257A5B] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="resolve-modal-title" className="text-lg font-semibold text-[#1D2939]">
                Mark as returned
              </h2>
              <p className="mt-0.5 text-xs text-[#526071] leading-relaxed">
                Enter the 4-digit PIN from when this item was posted.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close PIN dialog"
            className="-mt-1.5 -mr-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#526071] hover:bg-[#ECEFF4] transition-colors shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="resolve-pin-input" className="sr-only">
              4-digit PIN
            </label>
            <input
              id="resolve-pin-input"
              type="text"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (error) setError('');
              }}
              placeholder="0000"
              autoFocus
              disabled={submitting}
              className="w-full min-h-[52px] px-4 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-center text-xl font-semibold tracking-[0.45em] tabular-nums text-[#1D2939] focus:bg-white focus:border-[#257A5B] focus:outline-none disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FDF0EC] border border-[#F2C9BC] px-3.5 py-2.5 text-sm text-[#9C3A24] font-medium"
            >
              {error}
            </div>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#526071] bg-[#F0F2F6] hover:bg-[#E4E8EF] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-xl bg-[#257A5B] hover:bg-[#1D6349] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Confirm returned'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
