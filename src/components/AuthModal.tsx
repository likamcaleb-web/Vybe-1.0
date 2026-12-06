import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { X, ArrowLeft, Eye, EyeOff, Lock, Mail, User, AtSign } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  confirmPasswordReset,
  loginLocalAccount,
  registerLocalAccount,
  requestPasswordReset,
} from '../services/vybeApi';
import { syncFirebaseUserProfile } from '../services/firestoreService';
import type { VybeUser } from '../types';
import {
  validateEmail,
  validatePassword,
  validateUsername,
} from '../utils/vybeLogic';
import { VybeLogo } from './VybeLogo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (user: VybeUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewCodeNote, setPreviewCodeNote] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setInfo('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await syncFirebaseUserProfile(cred.user);
      onAuthenticated(profile);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!displayName.trim()) {
      setError('Please enter your display name.');
      return;
    }
    const uErr = validateUsername(username);
    if (uErr) {
      setError(uErr);
      return;
    }
    const eErr = validateEmail(email);
    if (eErr) {
      setError(eErr);
      return;
    }
    const pErr = validatePassword(password);
    if (pErr) {
      setError(pErr);
      return;
    }

    setLoading(true);
    try {
      const { user } = await registerLocalAccount({
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
      });
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!identifier.trim() || !password) {
      setError('Enter your email or username and password.');
      return;
    }

    setLoading(true);
    try {
      const { user } = await loginLocalAccount({
        identifier: identifier.trim(),
        password,
      });
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const eErr = validateEmail(email);
    if (eErr) {
      setError(eErr);
      return;
    }
    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim().toLowerCase());
      setInfo(res.message);
      if (res.previewResetCode) {
        setPreviewCodeNote(res.previewResetCode);
        setResetCode(res.previewResetCode);
      }
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!resetCode.trim()) {
      setError('Enter your 6-digit verification code.');
      return;
    }
    const pErr = validatePassword(password);
    if (pErr) {
      setError(pErr);
      return;
    }
    setLoading(true);
    try {
      const { user } = await confirmPasswordReset({
        email: email.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword: password,
      });
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 p-6 sm:p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication dialog"
          className="absolute top-4 right-4 w-10 h-10 rounded-xl flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <VybeLogo size="md" showTagline />
          <h2
            id="auth-modal-title"
            className="mt-4 text-2xl font-display font-bold text-[#0A0A0F] dark:text-[#F5F7FF]"
          >
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Join VYBE'}
            {mode === 'forgot' && 'Recover your account'}
            {mode === 'reset' && 'Set a new password'}
          </h2>
          <p className="mt-1 text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            {mode === 'login' && 'Sign in to post, connect, and message creators.'}
            {mode === 'register' && 'Create your creator profile in seconds.'}
            {mode === 'forgot' && 'Enter your email address to verify your identity.'}
            {mode === 'reset' && 'Enter the verification code and choose a new password.'}
          </p>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="flex gap-1 p-1 rounded-xl bg-[#EBEEF8] dark:bg-[#1A1A24] mb-5">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#14141D] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('register');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#14141D] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {info && (
          <div className="mb-4 rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-4 py-3 text-sm text-[#0A0A0F] dark:text-[#F5F7FF]">
            <p>{info}</p>
            {previewCodeNote && (
              <p className="mt-1 font-mono-num font-semibold text-[#6C2EFF] dark:text-[#00D4FF]">
                Verification code: {previewCodeNote}
              </p>
            )}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
              >
                Email or username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or jay.vybe"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-[#6C2EFF] dark:text-[#00D4FF] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity min-h-[44px]"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-displayname"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
              >
                Display name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="reg-displayname"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-username"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
              >
                Username
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="alex.creates"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
              >
                Password (min. 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity min-h-[44px]"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
              >
                Account email
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 min-h-[44px]"
            >
              {loading ? 'Generating reset code...' : 'Request Reset Code'}
            </button>

            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
              className="inline-flex items-center gap-1.5 text-sm text-[#5A5F7A] dark:text-[#9CA1BA] hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <div>
              <label
                htmlFor="reset-code"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
              >
                6-digit verification code
              </label>
              <input
                id="reset-code"
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm font-mono-num text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
              />
            </div>

            <div>
              <label
                htmlFor="reset-new-password"
                className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
              >
                New password (min. 8 characters)
              </label>
              <input
                id="reset-new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a new password"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 min-h-[44px]"
            >
              {loading ? 'Updating password...' : 'Update Password & Sign In'}
            </button>
          </form>
        )}

        {(mode === 'login' || mode === 'register') && (
          <>
            <div className="my-5 flex items-center gap-3">
              <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
              <span className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">or</span>
              <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#1A1A24] text-sm font-medium text-[#0A0A0F] dark:text-[#F5F7FF] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2.5 min-h-[44px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google (Cloud Sync)
            </button>
          </>
        )}
      </div>
    </div>
  );
};
