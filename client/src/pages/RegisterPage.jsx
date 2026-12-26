import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';
import { usePageSeo } from '../hooks/usePageSeo';
import { toast } from 'sonner';

export const RegisterPage = () => {
  usePageSeo({
    title: 'Create Account | SkillVerse AI',
    robots: 'noindex, nofollow',
    canonicalPath: '/register',
  });
  const navigate = useNavigate();
  const { authInitialized, isAuthenticated, isLoading, registerUser, loginWithGoogle } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authInitialized && isAuthenticated && !isLoading) {
      navigate('/app/dashboard', { replace: true });
    }
  }, [authInitialized, isAuthenticated, isLoading, navigate]);

  const mapRegisterError = (err) => {
    if (!err) return 'Registration failed. Please check your information.';
    if (err.includes('auth/email-already-in-use')) {
      return 'An account with this email address already exists. Please sign in instead.';
    }
    if (err.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters with mixed letters and numbers.';
    }
    if (err.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters in length.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Password and Confirm Password do not match.');
      return;
    }
    if (!agreeTerms) {
      setErrorMessage('Please acknowledge the terms and conditions to proceed.');
      return;
    }

    setIsSubmitting(true);
    const result = await registerUser({
      email: email.trim(),
      password,
      displayName: fullName.trim(),
    });
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Account created successfully! Welcome to SkillVerse AI.');
      navigate('/app/dashboard', { replace: true });
    } else {
      setErrorMessage(mapRegisterError(result.error));
    }
  };

  const handleGoogleSignUp = async () => {
    setErrorMessage('');
    setIsSubmitting(true);
    const result = await loginWithGoogle();
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Signed in with Google');
      navigate('/app/dashboard', { replace: true });
    } else {
      setErrorMessage(mapRegisterError(result.error));
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-app-bg text-app-text grid grid-cols-1 lg:grid-cols-12 relative">
      {/* Top Bar Controls */}
      <div className="absolute top-4 left-4 right-4 sm:top-6 sm:left-8 sm:right-8 flex items-center justify-between z-20">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
          <BrandLogo size="md" />
        </Link>
        <ThemeToggle />
      </div>

      {/* Left Editorial Column (desktop) */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-center px-14 xl:px-20 border-r border-slate-200/90 dark:border-app-border bg-[#F4F6FA] dark:bg-[#0E1629]/80">
        <div className="max-w-sm space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
            Get Started
          </p>
          <h1 className="text-4xl font-bold tracking-[-0.035em] leading-[1.08] text-app-text">
            One account. Every learning & career tool.
          </h1>
          <p className="text-sm sm:text-base text-app-muted leading-relaxed">
            Create your private SkillVerse AI workspace for Study Studio, DSA, aptitude practice, mock interviews, resumes, and portfolios.
          </p>
          <div className="pt-6 border-t border-app-border space-y-2.5 text-xs font-mono text-app-muted">
            <div>01 / Email verification included</div>
            <div>02 / No role selection required</div>
            <div>03 / Private owner-scoped records</div>
          </div>
        </div>
      </div>

      {/* Right Open Form Column (fits cleanly in one viewport) */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 sm:px-12 pt-16 pb-8">
        <div className="w-full max-w-[440px] mx-auto space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-app-text tracking-[-0.03em]">
              Create your account
            </h2>
            <p className="text-sm text-app-muted">
              Sign up with email and password or continue with Google.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="reg-name" className="block text-xs font-medium text-app-text">
                Full Name
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="reg-name"
                  type="text"
                  placeholder="Alex Chen"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg pl-9 pr-3.5 py-2 text-sm text-app-text placeholder:text-app-muted/70 transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-email" className="block text-xs font-medium text-app-text">
                Email Address
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  placeholder="you@university.edu"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg pl-9 pr-3.5 py-2 text-sm text-app-text placeholder:text-app-muted/70 transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="reg-password" className="block text-xs font-medium text-app-text">
                  Password
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 chars"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-app-input border border-app-border rounded-lg pl-9 pr-9 py-2 text-sm text-app-text placeholder:text-app-muted/70 transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 text-app-muted hover:text-app-text p-0.5 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-app-text">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="reg-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-app-input border border-app-border rounded-lg pl-9 pr-3.5 py-2 text-sm text-app-text placeholder:text-app-muted/70 transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center pt-0.5">
              <input
                id="agree-terms"
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-app-border bg-app-input text-indigo-600 focus:ring-indigo-500/40 cursor-pointer"
              />
              <label htmlFor="agree-terms" className="ml-2 block text-xs text-app-muted select-none">
                I agree to the{' '}
                <a href="#terms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                  Terms of Service
                </a>{' '}
                and Privacy Policy.
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className="w-full justify-center h-10 rounded-lg text-sm font-semibold"
            >
              Create Account
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-app-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white dark:bg-app-bg text-app-muted font-mono uppercase tracking-wider text-[10px]">
                Or
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2.5 px-4 h-10 rounded-lg border border-app-border bg-transparent hover:bg-app-hover text-app-text text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <p className="text-center text-xs text-app-muted pt-1">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
