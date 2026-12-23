import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { adminListApi, loginApi } from '../lib/api';
import { isValidStudentBtId, normalizeBtId } from '../lib/validation';
import { AdminItem } from '../types';
import { BrandMark } from './BrandMark';

interface LoginScreenProps {
  mode: 'student' | 'admin';
  pendingItemId: string | null;
  onModeChange: (mode: 'student' | 'admin') => void;
  onStudentSuccess: (studentId: string) => void;
  onAdminSuccess: (adminKey: string, items: AdminItem[]) => void;
}

export function LoginScreen({
  mode,
  pendingItemId,
  onModeChange,
  onStudentSuccess,
  onAdminSuccess,
}: LoginScreenProps) {
  const [btId, setBtId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleStudentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const normalized = normalizeBtId(btId);
    if (!normalized) {
      setError('Enter your BT ID (for example 24BT0076).');
      return;
    }

    if (normalized !== 'ADMIN' && !normalized.startsWith('ADMIN') && !isValidStudentBtId(normalized)) {
      setError('Use 24BT, 25BT, or 26BT followed by 4 digits (not 0000).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginApi(normalized);
      if (!res.ok) {
        setError(res.error || 'Could not sign in. Please check your BT ID.');
        return;
      }
      if (res.isAdmin) {
        setPassword('');
        onModeChange('admin');
        return;
      }
      onStudentSuccess(normalized);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLink = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await loginApi('ADMIN');
      if (!res.ok) {
        setError(res.error || 'Admin sign-in is unavailable right now.');
        return;
      }
      setPassword('');
      onModeChange('admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!password) {
      setError('Enter the admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminListApi(password);
      if (!res.ok) {
        setError(res.error || 'Wrong password.');
        return;
      }
      onAdminSuccess(password, res.items || []);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[100dvh] flex flex-col items-center justify-center p-4 sm:p-6 bg-[#F5F6F9]">
      <div className="w-full max-w-[420px]">
        <div className="card-surface overflow-hidden">
          <div className="header-gradient px-6 sm:px-7 pt-7 pb-6 text-white">
            <div className="flex items-start justify-between gap-4">
              <BrandMark tone="light" size="lg" />
              {mode === 'admin' && (
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
              )}
            </div>
            <p className="mt-4 text-sm text-white/88 leading-relaxed">
              {mode === 'admin'
                ? 'Enter the administrator password to open the moderation panel.'
                : pendingItemId
                ? 'Sign in with your BT ID to view the shared campus item.'
                : 'Sign in with your campus BT ID to browse, report, and recover items.'}
            </p>
          </div>

          <div className="p-6 sm:p-7">
            {mode === 'student' ? (
              <form onSubmit={handleStudentSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="bt-id-input"
                    className="block text-sm font-medium text-[#1D2939] mb-1.5"
                  >
                    BT ID
                  </label>
                  <input
                    id="bt-id-input"
                    type="text"
                    value={btId}
                    onChange={(e) => {
                      setBtId(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="24BT0076"
                    autoComplete="username"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={submitting}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-[15px] font-medium text-[#1D2939] placeholder:text-[#7B8794] focus:bg-white focus:border-[#4A6E8C] focus:outline-none transition-colors disabled:opacity-60"
                  />
                  <p className="mt-1.5 text-xs text-[#687586]">
                    Format: 24BT, 25BT, or 26BT followed by 4 digits. Spaces and case are ignored.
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <span>{submitting ? 'Checking ID...' : 'Continue'}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>

                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleAdminLink}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#4A6E8C] hover:text-[#375772] underline underline-offset-4 decoration-[#4A6E8C]/40 transition-colors disabled:opacity-50"
                  >
                    Signing in as admin?
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAdminSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-password-input"
                    className="block text-sm font-medium text-[#1D2939] mb-1.5"
                  >
                    Admin password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#687586] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Enter admin password"
                      autoComplete="current-password"
                      disabled={submitting}
                      autoFocus
                      className="w-full min-h-[48px] pl-11 pr-12 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-[15px] text-[#1D2939] placeholder:text-[#7B8794] focus:bg-white focus:border-[#4A6E8C] focus:outline-none transition-colors disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="min-w-[44px] min-h-[44px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-xl text-[#526071] hover:bg-[#E7ECF2] transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#687586]">
                    Kept in memory only and cleared when you refresh or log out.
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <span>{submitting ? 'Verifying...' : 'Open Admin Panel'}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setError('');
                    setPassword('');
                    onModeChange('student');
                  }}
                  className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#526071] hover:bg-[#F0F2F6] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to student sign-in</span>
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-[#687586]">
          Campus Lost &amp; Found &middot; No campus code required to browse
        </p>
      </div>
    </main>
  );
}
