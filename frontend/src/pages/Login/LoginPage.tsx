import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { DEMO_STUDENT_USER } from '../../data/demoData';
import { Logo } from '../../components/common/Logo';
import { API_CONFIG } from '../../services/api';

export const LoginPage: React.FC = () => {
  const { navigate, loginDemo, loginQuickDemo } = useApp();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid academic or personal email address.';
    }

    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors({});
    try {
      const user = await loginDemo({ email, password, rememberMe });
      showToast({
        variant: 'success',
        title: `Welcome back, ${user.fullName}`,
        description: API_CONFIG.isDemoMode ? 'Demo student workspace loaded with sample question banks.' : 'Your ExamForge workspace is ready.',
      });
      navigate('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sign in.';
      setErrors({ form: message });
      showToast({ variant: 'error', title: 'Sign-in failed', description: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = async () => {
    setIsSubmitting(true);
    try {
      const user = await loginQuickDemo();
      showToast({
        variant: 'info',
        title: 'Demo Session Active',
        description: `Signed in as ${user.fullName} with sample academic data.`,
      });
      navigate('/dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = resetEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResetError('Please enter a valid email address.');
      return;
    }
    setResetError('');
    setIsSendingReset(true);
    try {
      const response = await authService.requestPasswordReset(trimmed);
      setForgotOpen(false);
      setResetEmail('');
      showToast({ variant: response.data.sent ? 'success' : 'warning', title: response.data.sent ? 'Reset Request Queued' : 'Password Recovery Unavailable', description: response.data.sent ? 'If the account exists, recovery instructions will be sent.' : 'Email delivery is not configured on this server. No reset email was sent.' });
    } catch (error) {
      showToast({ variant: 'error', title: 'Recovery request failed', description: error instanceof Error ? error.message : 'Please retry.' });
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B1A] text-[#F5F3FF] relative flex flex-col justify-center px-4 py-12 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ef-orb-1 absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#6D28D9]/20 blur-[110px]" />
        <div className="ef-orb-2 absolute bottom-0 -right-24 w-96 h-96 rounded-full bg-[#2546D3]/18 blur-[110px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A5A9C5] hover:text-[#F5F3FF] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <Logo size="sm" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/14 p-6 sm:p-8 shadow-2xl shadow-black/40"
        >
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F3FF]">
            Sign in to ExamForge AI
          </h1>
          <p className="mt-1.5 text-sm text-[#A5A9C5]">
            Access your study question banks and practice sessions.
          </p>

          {errors.form && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-300"
            >
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#C4B5FD]">
                Email Address
              </label>
              <div className="mt-1.5 relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder={DEMO_STUDENT_USER.email}
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-4 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 transition-colors ${
                    errors.email
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-rose-300" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-[#C4B5FD]">
                Password
              </label>
              <div className="mt-1.5 relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-11 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 transition-colors ${
                    errors.password
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-rose-300" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#A5A9C5] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#C4B5FD]/30 bg-[#10152B] accent-[#6D28D9]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetError('');
                  setForgotOpen(true);
                }}
                className="text-xs font-medium text-[#C4B5FD] hover:text-[#F5F3FF] transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-[#C4B5FD]/10 space-y-3">
            {API_CONFIG.isDemoMode && <>
            <button
              type="button"
              onClick={handleQuickDemo}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#C4B5FD] bg-[#10152B] border border-[#8B5CF6]/30 hover:border-[#8B5CF6]/60 hover:text-[#F5F3FF] transition-colors"
            >
              Continue with Demo Student Account
            </button>
            </>}

            <p className="text-center text-xs text-[#A5A9C5]">
              New to ExamForge AI?{' '}
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="font-semibold text-[#C4B5FD] hover:text-[#F5F3FF] transition-colors"
              >
                Create an account
              </button>
            </p>
          </div>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setForgotOpen(false)}
              className="fixed inset-0 bg-[#050712]/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#151B35] border border-[#C4B5FD]/15 p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="forgot-title" className="text-lg font-bold text-[#F5F3FF]">
                    Reset Password
                  </h2>
                  <p className="mt-1 text-xs text-[#A5A9C5]">
                    {API_CONFIG.isDemoMode ? 'Demo mode: enter your email to simulate a recovery request.' : 'Enter your account email. This server will report whether email delivery is configured.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  aria-label="Close reset password dialog"
                  className="p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleResetPassword} noValidate className="mt-4 space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-[#C4B5FD]">
                    Account Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => {
                      setResetEmail(e.target.value);
                      setResetError('');
                    }}
                    placeholder="you@university.edu"
                    className="mt-1.5 w-full rounded-xl bg-[#10152B] border border-[#C4B5FD]/15 focus:border-[#8B5CF6] px-3.5 py-2.5 text-sm text-[#F5F3FF]"
                  />
                  {resetError && <p className="mt-1.5 text-xs text-rose-300">{resetError}</p>}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-[#A5A9C5] bg-[#10152B] border border-[#C4B5FD]/12"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingReset}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3]"
                  >
                    {isSendingReset ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
