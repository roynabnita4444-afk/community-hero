'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ShieldCheck, Eye, EyeOff, LogIn } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loginSchema, type LoginInput } from '@/lib/validations';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Forgot password state
  const [showResetSection, setShowResetSection] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    setErrorMsg(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    toast.success('Welcome back!');
    router.push('/');
    router.refresh();
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMsg(error.message);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast.error('Please enter your email address');
      return;
    }
    setResetLoading(true);
    setErrorMsg(null);
    
    const redirectToUrl = typeof window !== 'undefined' 
      ? `${window.location.origin}/reset-password`
      : 'https://community-hero-hazel.vercel.app/reset-password';

    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: redirectToUrl,
    });
    setResetLoading(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setResetSuccess(true);
    toast.success('Password reset link sent to your email!');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          {showResetSection ? (
            <>
              {/* Reset Password Form */}
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand to-blue-700 flex items-center justify-center shadow-lg mb-3">
                  <ShieldCheck className="w-7 h-7 text-white" aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-extrabold text-white">Reset password</h1>
                <p className="text-sm text-white/60 mt-1">We will email you a link to reset it</p>
              </div>

              {resetSuccess ? (
                <div className="text-center">
                  <p className="text-sm text-white/85 mb-6 leading-relaxed">
                    Password reset link sent to your email! Please check your inbox.
                  </p>
                  <button
                    onClick={() => {
                      setResetSuccess(false);
                      setShowResetSection(false);
                      setResetEmail('');
                    }}
                    className="w-full py-3 rounded-xl bg-brand hover:bg-blue-700 text-white font-semibold transition-colors min-h-[44px]"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reset-email" className="text-sm font-medium text-white/80">
                      Email address
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                      placeholder="you@example.com"
                      required
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-xs font-semibold text-red-400 text-center bg-red-950/40 border border-red-500/25 rounded-xl p-3">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-3 rounded-xl bg-brand hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors shadow-lg shadow-brand/30 min-h-[44px]"
                  >
                    {resetLoading ? 'Sending link…' : 'Send reset link'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowResetSection(false);
                      setErrorMsg(null);
                    }}
                    className="text-center text-sm text-brand hover:text-blue-300 font-medium transition-colors min-h-[44px]"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              {/* Logo */}
              <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand to-blue-700 flex items-center justify-center shadow-lg mb-3">
                  <ShieldCheck className="w-7 h-7 text-white" aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-extrabold text-white">Welcome back</h1>
                <p className="text-sm text-white/60 mt-1">Sign in to Community Hero</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-email" className="text-sm font-medium text-white/80">
                    Email address
                  </label>
                  <input
                    id="login-email"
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
                  <label htmlFor="login-password" className="text-sm font-medium text-white/80">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="w-full px-4 py-3 pr-12 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
                      placeholder="••••••••"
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
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetSection(true);
                        setErrorMsg(null);
                      }}
                      className="text-xs text-brand hover:text-blue-300 font-medium transition-colors min-h-[44px] flex items-center"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-400">{errors.password.message}</p>
                  )}
                </div>

                {/* Submit */}
                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-brand hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors shadow-lg shadow-brand/30 mt-1 min-h-[44px]"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  {loading ? 'Signing in…' : 'Sign in'}
                </button>
              </form>

              {/* Divider */}
              <div className="flex items-center my-5">
                <div className="flex-grow border-t border-white/10" />
                <span className="flex-shrink mx-4 text-xs text-white/40 uppercase font-semibold">Or continue with</span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              {/* OAuth button */}
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors text-sm font-semibold mb-6 min-h-[44px]"
              >
                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.513 0-6.36-2.847-6.36-6.36s2.847-6.36 6.36-6.36c1.53 0 2.925.54 4.023 1.44l3.123-3.123C19.062 1.449 15.849 0 12.24 0 5.48 0 0 5.48 0 12.24s5.48 12.24 12.24 12.24c6.887 0 12.24-5.48 12.24-12.24 0-.825-.075-1.62-.225-2.395H12.24z" />
                </svg>
                Google
              </button>

              {/* Inline Error Message */}
              {errorMsg && (
                <p className="text-xs font-semibold text-red-400 text-center bg-red-950/40 border border-red-500/25 rounded-xl p-3 mb-6">
                  {errorMsg}
                </p>
              )}

              <p className="text-center text-sm text-white/50">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="text-brand hover:text-blue-300 font-medium transition-colors">
                  Sign up
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
