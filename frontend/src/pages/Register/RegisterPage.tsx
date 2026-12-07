import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Logo } from '../../components/common/Logo';
import { API_CONFIG } from '../../services/api';

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptedTerms?: string;
}

export const RegisterPage: React.FC = () => {
  const { navigate, registerDemo } = useApp();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Enter your full name (at least 2 characters).';
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      next.acceptedTerms = 'You must agree to the Terms and Conditions to continue.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const user = await registerDemo({
        fullName,
        email,
        password,
        confirmPassword,
        acceptedTerms,
      });
      showToast({
        variant: 'success',
        title: API_CONFIG.isDemoMode ? 'Account created (Demo)' : 'Account created',
        description: `Welcome, ${user.fullName}. ${user.credits} credits are available in your workspace.`,
      });
      navigate('/dashboard');
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Registration failed',
        description: err instanceof Error ? err.message : 'Unable to create account.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B1A] text-[#F5F3FF] relative flex flex-col justify-center px-4 py-12 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ef-orb-1 absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#6D28D9]/20 blur-[110px]" />
        <div className="ef-orb-2 absolute bottom-0 -left-24 w-96 h-96 rounded-full bg-[#2546D3]/18 blur-[110px]" />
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
            Create your ExamForge account
          </h1>
          <p className="mt-1.5 text-sm text-[#A5A9C5]">
            Start building personalized question banks from your study notes.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-[#C4B5FD]">
                Full Name
              </label>
              <div className="mt-1.5 relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder="Aarav Kulkarni"
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-4 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 ${
                    errors.fullName
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
              </div>
              {errors.fullName && <p className="mt-1 text-xs text-rose-300">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#C4B5FD]">
                Email Address
              </label>
              <div className="mt-1.5 relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="student@university.edu"
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-4 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 ${
                    errors.email
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-[#C4B5FD]">
                Password
              </label>
              <div className="mt-1.5 relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Minimum 8 characters"
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-11 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 ${
                    errors.password
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-300">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#C4B5FD]">
                Confirm Password
              </label>
              <div className="mt-1.5 relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A5A9C5]" />
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword)
                      setErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                  placeholder="Re-enter password"
                  className={`w-full rounded-xl bg-[#10152B] border pl-10 pr-11 py-2.5 text-sm text-[#F5F3FF] placeholder-[#A5A9C5]/50 ${
                    errors.confirmPassword
                      ? 'border-rose-400/60 focus:border-rose-400'
                      : 'border-[#C4B5FD]/15 focus:border-[#8B5CF6]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF]"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-300">{errors.confirmPassword}</p>
              )}
            </div>

            <div>
              <label className="flex items-start gap-2.5 text-xs text-[#A5A9C5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (errors.acceptedTerms)
                      setErrors((p) => ({ ...p, acceptedTerms: undefined }));
                  }}
                  className="mt-0.5 w-4 h-4 rounded border-[#C4B5FD]/30 bg-[#10152B] accent-[#6D28D9]"
                />
                <span className="leading-relaxed">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setTermsModalOpen(true)}
                    className="text-[#C4B5FD] underline hover:text-[#F5F3FF]"
                  >
                    Terms and Conditions
                  </button>{' '}
                  for using ExamForge AI.
                </span>
              </label>
              {errors.acceptedTerms && (
                <p className="mt-1 text-xs text-rose-300">{errors.acceptedTerms}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all disabled:opacity-60"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-5 pt-5 border-t border-[#C4B5FD]/10 text-center text-xs text-[#A5A9C5]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="font-semibold text-[#C4B5FD] hover:text-[#F5F3FF] transition-colors"
            >
              Sign in
            </button>
          </p>
        </motion.div>
      </div>

      {/* Terms Modal */}
      <AnimatePresence>
        {termsModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="terms-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTermsModalOpen(false)}
              className="fixed inset-0 bg-[#050712]/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="relative z-10 w-full max-w-lg rounded-2xl bg-[#151B35] border border-[#C4B5FD]/15 p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <h2 id="terms-title" className="text-lg font-bold text-[#F5F3FF]">
                  Terms and Conditions{API_CONFIG.isDemoMode ? ' (Demo)' : ''}
                </h2>
                <button
                  type="button"
                  onClick={() => setTermsModalOpen(false)}
                  aria-label="Close terms dialog"
                  className="p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2.5 text-xs text-[#A5A9C5] leading-relaxed">
                <p>
                  1. Academic Study Use: ExamForge AI is designed to help students transform
                  personal lecture notes and study guides into self-testing question banks.
                </p>
                <p>
                  2. Privacy: Uploaded study documents are processed by the ExamForge backend to
                  generate questions. Keep confidential material out of uploads unless authorized.
                </p>
                <p>
                  3. Credit Allocation: Question generation consumes study credits based on volume,
                  format complexity, and explanation options.
                </p>
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setAcceptedTerms(true);
                    setErrors((p) => ({ ...p, acceptedTerms: undefined }));
                    setTermsModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3]"
                >
                  Accept &amp; Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
