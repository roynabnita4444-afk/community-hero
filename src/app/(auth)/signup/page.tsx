'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ShieldCheck, Eye, EyeOff, UserPlus, CheckCircle2, Mail, RotateCcw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { signupSchema, type SignupInput } from '@/lib/validations';

const RESEND_COOLDOWN = 60; // seconds

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Post-signup state
  const [awaitingEmail, setAwaitingEmail] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [confirmedPassword, setConfirmedPassword] = useState('');

  // Resend cooldown
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = () => {
    setResendCooldown(RESEND_COOLDOWN);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current!);
          cooldownRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const onSubmit = async (data: SignupInput) => {
    setLoading(true);
    setErrorMsg(null);

    // Step 1: Sign up the user
    const { error: signUpError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { username: data.username },
      },
    });

    if (signUpError) {
      setErrorMsg(signUpError.message);
      setLoading(false);
      return;
    }

    // Step 2: Try to immediately sign in (works when email confirmation is disabled)
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    setLoading(false);

    if (!signInError && signInData.session) {
      // Email confirmation is disabled — logged in instantly!
      toast.success('Welcome to Community Hero! 🎉');
      router.push('/');
      router.refresh();
      return;
    }

    // Email confirmation is required — show the awaiting-email state
    setConfirmedEmail(data.email);
    setConfirmedPassword(data.password);
    setAwaitingEmail(true);
    startCooldown(); // Start the resend cooldown immediately
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || !confirmedEmail) return;

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: confirmedEmail,
      });

      if (error) throw error;

      toast.success('Confirmation email resent!');
      startCooldown();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to resend email';
      toast.error(message);
    }
  };

  // ─── Email Awaiting State ─────────────────────────────────────────────────
  if (awaitingEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl flex flex-col items-center gap-6 text-center">
            {/* Icon */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg">
              <Mail className="w-8 h-8 text-white" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-white">Check your inbox</h1>
              <p className="text-white/60 text-sm mt-2 leading-relaxed">
                We sent a confirmation link to{' '}
                <span className="text-white font-semibold">{confirmedEmail}</span>.
                <br />
                Click it to activate your account.
              </p>
            </div>

            {/* Verified check */}
            <div className="w-full bg-emerald-950/40 border border-emerald-500/20 rounded-2xl p-4 flex items-start gap-3 text-left">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-sm text-emerald-300 leading-relaxed">
                Once you click the link, come back and{' '}
                <Link href="/login" className="underline font-bold text-emerald-200 hover:text-white transition-colors">
                  sign in here
                </Link>
                .
              </div>
            </div>

            {/* Resend button with countdown */}
            <button
              onClick={handleResend}
              disabled={resendCooldown > 0}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s…` : 'Resend confirmation email'}
            </button>

            <p className="text-white/40 text-xs">
              Wrong email?{' '}
              <button
                onClick={() => {
                  setAwaitingEmail(false);
                  setErrorMsg(null);
                }}
                className="text-brand hover:text-blue-300 font-medium transition-colors"
              >
                Go back and re-enter
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Signup Form ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand to-blue-700 flex items-center justify-center shadow-lg mb-3">
              <ShieldCheck className="w-7 h-7 text-white" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">Create account</h1>
            <p className="text-sm text-white/60 mt-1">Join Community Hero today</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            {/* Username */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-username" className="text-sm font-medium text-white/80">
                Username
              </label>
              <input
                id="signup-username"
                type="text"
                autoComplete="username"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                placeholder="janesmith"
                {...register('username')}
              />
              {errors.username && (
                <p className="text-xs text-red-400">{errors.username.message}</p>
              )}
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-email" className="text-sm font-medium text-white/80">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                placeholder="you@example.com"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-password" className="text-sm font-medium text-white/80">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                  placeholder="Min. 8 characters"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-confirm-password" className="text-sm font-medium text-white/80">
                Confirm password
              </label>
              <input
                id="signup-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                placeholder="••••••••"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>
              )}
            </div>

            {/* Inline Error */}
            {errorMsg && (
              <p className="text-xs font-semibold text-red-400 text-center bg-red-950/40 border border-red-500/25 rounded-xl p-3">
                {errorMsg}
              </p>
            )}

            {/* Submit */}
            <button
              id="signup-submit-btn"
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-brand hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors shadow-lg shadow-brand/30 mt-2"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-white/50 mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-brand hover:text-blue-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
