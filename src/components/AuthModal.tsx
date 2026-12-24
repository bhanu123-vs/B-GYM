import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BGymLogo } from './BGymLogo';

export type AuthModalMode = 'signin' | 'signup' | 'reset' | 'verify';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  busy: boolean;
  error: string | null;
  pendingVerifyEmail?: string | null;
  onClose: () => void;
  onClearError: () => void;
  onSignInGoogle: () => Promise<boolean>;
  onSignInEmail: (email: string, password: string) => Promise<'verified' | 'unverified' | 'error'>;
  onSignUpEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<'verify-sent' | 'error'>;
  onResetPassword: (email: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) {
    return { score: 0, label: '', barClass: 'bg-slate-800' };
  }
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-cyan-400' };
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-400' };
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'signin',
  busy,
  error,
  pendingVerifyEmail,
  onClose,
  onClearError,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onResetPassword,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setLocalError(null);
      setInfoMessage(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  if (!open) return null;

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setLocalError(null);
    setInfoMessage(null);
    onClearError();
  };

  const activeError = localError || error;

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);
    onClearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    const result = await onSignInEmail(trimmedEmail, password);
    setPassword('');
    if (result === 'verified') {
      onClose();
    } else if (result === 'unverified') {
      setMode('verify');
      setInfoMessage(
        'Your account is signed in, but cloud sync unlocks as soon as you verify your email address.'
      );
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);
    onClearError();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    const result = await onSignUpEmail(trimmedName, trimmedEmail, password);
    setPassword('');
    setConfirmPassword('');
    if (result === 'verify-sent') {
      setMode('verify');
      setInfoMessage(
        'Account created! We sent a verification link to your inbox. Verify it to activate cloud sync across all your devices.'
      );
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);
    onClearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter the email address linked to your account.');
      return;
    }

    const ok = await onResetPassword(trimmedEmail);
    if (ok) {
      setInfoMessage(
        `Password reset link sent to ${trimmedEmail}. Check your inbox (and spam folder).`
      );
    }
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    setInfoMessage(null);
    onClearError();
    const ok = await onSignInGoogle();
    if (ok) onClose();
  };

  const handleResendClick = async () => {
    setLocalError(null);
    setInfoMessage(null);
    const ok = await onResendVerification();
    if (ok) {
      setInfoMessage('Verification email re-sent! Check your inbox and spam folder.');
    }
  };

  const handleRefreshVerifyClick = async () => {
    setLocalError(null);
    setInfoMessage(null);
    const verified = await onRefreshVerification();
    if (verified) {
      onClose();
    } else {
      setLocalError(
        'Your email is still not verified yet. Open the link in your inbox, then click Refresh again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F141B] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="relative px-6 pt-6 pb-4 border-b border-slate-800/80 bg-[#0A0E14]">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close sign-in modal"
            className="absolute top-4 right-4 rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white hover:border-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-start gap-3">
            <BGymLogo size="md" />
            <div>
              <h2
                id="auth-modal-title"
                className="font-display-heading text-2xl font-bold text-slate-50 tracking-tight"
              >
                {mode === 'signin'
                  ? 'Welcome back'
                  : mode === 'signup'
                  ? 'Create your account'
                  : mode === 'reset'
                  ? 'Reset your password'
                  : 'Verify your email'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {mode === 'signin'
                  ? 'Sign in to sync your workouts, streaks, and progress across devices.'
                  : mode === 'signup'
                  ? 'Save every set, PR, streak point, and custom plan securely in the cloud.'
                  : mode === 'reset'
                  ? 'Enter your email and we will send you a secure reset link.'
                  : 'One quick click in your inbox activates encrypted cloud sync.'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Tabs (for Sign In / Sign Up) */}
          {(mode === 'signin' || mode === 'signup') && (
            <div className="grid grid-cols-2 rounded-xl border border-slate-800 bg-[#090D13] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                disabled={busy}
                className={`rounded-lg py-2 transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                disabled={busy}
                className={`rounded-lg py-2 transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Error / Info Alerts */}
          {activeError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-200">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          {infoMessage && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Verify Email Screen */}
          {mode === 'verify' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-[#090D13] p-4 space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2 font-semibold text-cyan-300">
                  <ShieldCheck className="h-4 w-4 text-cyan-400" />
                  Verification Pending
                </div>
                <p className="leading-relaxed text-slate-400">
                  We require email verification before syncing customer workout records for{' '}
                  <strong className="text-slate-200">
                    {pendingVerifyEmail || email || 'your account'}
                  </strong>
                  .
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleRefreshVerifyClick()}
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                I&apos;ve Verified — Refresh Status
              </button>

              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => void handleResendClick()}
                  disabled={busy}
                  className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer disabled:opacity-50"
                >
                  Resend verification email
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    switchMode('signin');
                  }}
                  disabled={busy}
                  className="text-slate-400 hover:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Google One-Click Button (Sign In & Sign Up) */}
              {(mode === 'signin' || mode === 'signup') && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleGoogleClick()}
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-700 bg-white hover:bg-slate-100 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-slate-700" />
                    ) : (
                      <GoogleMark />
                    )}
                    Continue with Google
                  </button>

                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
                    <span className="h-px flex-1 bg-slate-800" />
                    <span>or continue with email</span>
                    <span className="h-px flex-1 bg-slate-800" />
                  </div>
                </>
              )}

              {/* Sign In Form */}
              {mode === 'signin' && (
                <form onSubmit={handleSignInSubmit} className="space-y-3.5" noValidate>
                  <label className="block space-y-1.5 text-xs">
                    <span className="text-slate-300 font-medium">Email address</span>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 font-medium">Password</span>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              )}

              {/* Sign Up Form */}
              {mode === 'signup' && (
                <form onSubmit={handleSignUpSubmit} className="space-y-3" noValidate>
                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-300 font-medium">Full name</span>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-300 font-medium">Email address</span>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-300 font-medium">Password</span>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {password && (
                      <div className="pt-1 space-y-1">
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`h-1 rounded-full ${
                                strength.score >= step ? strength.barClass : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Password strength: <span className="text-slate-200 font-medium">{strength.label}</span>
                        </div>
                      </div>
                    )}
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-300 font-medium">Confirm password</span>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {busy ? 'Creating account...' : 'Create Free Account'}
                  </button>
                </form>
              )}

              {/* Reset Password Form */}
              {mode === 'reset' && (
                <form onSubmit={handleResetSubmit} className="space-y-3.5" noValidate>
                  <label className="block space-y-1.5 text-xs">
                    <span className="text-slate-300 font-medium">Account email address</span>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-700 bg-[#090D13] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors cursor-pointer"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Send Reset Link
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="w-full text-center text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}
            </>
          )}

          {/* Footer security & guest note */}
          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Secured by Firebase Auth
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Continue as guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
