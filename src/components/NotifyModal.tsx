import { FormEvent, useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import { notifyPosterApi } from '../lib/api';
import { isValidEmail } from '../lib/validation';
import { Item } from '../types';

interface NotifyModalProps {
  item: Item;
  studentId: string;
  onClose: () => void;
  onSent: () => void;
}

export function NotifyModal({ item, studentId, onClose, onSent }: NotifyModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sending, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError('');

    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address so the poster can reply.');
      return;
    }
    if (!text.trim()) {
      setError('Write a short message explaining how to connect.');
      return;
    }

    setSending(true);
    try {
      const res = await notifyPosterApi(studentId, {
        id: item.id,
        name: name.trim(),
        email: email.trim(),
        text: text.trim(),
      });
      if (!res.ok) {
        setError(res.error || 'Could not send notification.');
        return;
      }
      onSent();
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1D2939]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notify-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
    >
      <div className="glass-modal w-full sm:max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl animate-sheet-in pb-safe max-h-[92dvh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-[#CBD2D9] mx-auto mb-4 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="notify-modal-title" className="text-lg font-semibold text-[#1D2939]">
              Notify poster
            </h2>
            <p className="mt-0.5 text-xs text-[#526071] truncate">
              Emails the poster about &ldquo;{item.title}&rdquo;
            </p>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            aria-label="Close notify dialog"
            className="-mt-1.5 -mr-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#526071] hover:bg-[#ECEFF4] transition-colors shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="notify-name" className="block text-sm font-medium text-[#1D2939] mb-1">
              Your name
            </label>
            <input
              id="notify-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              maxLength={80}
              placeholder="e.g. Rohan Mehta"
              disabled={sending}
              className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="notify-email" className="block text-sm font-medium text-[#1D2939] mb-1">
              Your email (for reply)
            </label>
            <input
              id="notify-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="you@campus.edu"
              disabled={sending}
              className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="notify-text" className="block text-sm font-medium text-[#1D2939] mb-1">
              Message
            </label>
            <textarea
              id="notify-text"
              rows={3}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              maxLength={500}
              placeholder="Share where and when you can meet, or details that confirm it's a match."
              disabled={sending}
              className="w-full p-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none resize-none disabled:opacity-60"
            />
            <p className="mt-1 text-right text-[11px] text-[#687586] tabular-nums">
              {text.length}/500
            </p>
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
              disabled={sending}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#526071] bg-[#F0F2F6] hover:bg-[#E4E8EF] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="min-h-[44px] px-5 rounded-xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sending ? 'Sending...' : 'Send notification'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
