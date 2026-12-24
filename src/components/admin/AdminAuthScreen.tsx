import { FormEvent, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { AdminStatus, loginAdmin, setupAdminPassword } from '../../utils/api';

interface AdminAuthScreenProps {
  brandName: string;
  status: AdminStatus;
  loading: boolean;
  onAuthenticated: (token: string, envManaged: boolean) => void;
  onBackToSite: () => void;
}

export function AdminAuthScreen({
  brandName,
  status,
  loading,
  onAuthenticated,
  onBackToSite,
}: AdminAuthScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isSetupMode = !status.configured && !status.envManaged;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (isSetupMode) {
      if (password.length < 8) {
        setError('Please choose a password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isSetupMode
        ? await setupAdminPassword(password)
        : await loginAdmin(password);
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(res.token, res.envManaged);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen theme-canvas flex flex-col">
      <header className="h-16 px-5 sm:px-8 border-b theme-border flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </button>
        <span className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {brandName}
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl theme-surface border theme-border p-7 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl accent-soft flex items-center justify-center">
              {isSetupMode ? (
                <KeyRound className="w-5 h-5 accent-text" />
              ) : (
                <Lock className="w-5 h-5 accent-text" />
              )}
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {loading
                ? 'Checking admin access...'
                : isSetupMode
                ? 'Set Up Admin Access'
                : 'Admin Sign In'}
            </h1>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {loading
                ? 'Verifying server authentication state.'
                : isSetupMode
                ? 'Create your private admin password once. After this, only you can edit programs, upload photos, update your resume, or read messages.'
                : 'This dedicated console is private. Students and visitors can only view your published portfolio.'}
            </p>
          </div>

          {!loading && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {isSetupMode ? 'New Admin Password' : 'Admin Password'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetupMode ? 'At least 8 characters' : 'Enter admin password'}
                    className="w-full h-11 pl-3.5 pr-11 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full h-11 px-3.5 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200"
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-sm font-medium text-rose-600 dark:text-rose-400"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg text-sm font-medium accent-bg transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? isSetupMode
                    ? 'Saving & signing in...'
                    : 'Signing in...'
                  : isSetupMode
                  ? 'Create Admin Password'
                  : 'Sign In to Admin Console'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t theme-border flex items-start gap-2.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-zinc-400" />
            <p>
              {status.envManaged
                ? 'Protected by your server ADMIN_PASSCODE secret. Session stays active only in memory until you sign out or refresh.'
                : 'Your password is stored as a salted server-side hash, never in browser storage. You can also set ADMIN_PASSCODE in Secrets to override it.'}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
