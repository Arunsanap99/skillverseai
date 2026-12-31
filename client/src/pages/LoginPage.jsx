import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, BookOpen, Code2, Mic, User, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';
import { usePageSeo } from '../hooks/usePageSeo';
import { toast } from 'sonner';

export const LoginPage = () => {
  usePageSeo({
    title: 'Login | SkillVerse AI',
    robots: 'noindex, nofollow',
    canonicalPath: '/login',
  });
  const navigate = useNavigate();
  const location = useLocation();
  const {
    authInitialized,
    isAuthenticated,
    isLoading,
    user,
    loginWithCredentials,
    loginWithGoogle,
    logout,
  } = useAuthStore();

  const initialMode = location.state?.from?.pathname?.startsWith('/admin') ? 'admin' : 'user';
  const [loginMode, setLoginMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handlingSignInRef = useRef(false);

  const isAdminAccount = (account) => Boolean(account?.admin === true || account?.role === 'admin');

  // If already authenticated outside an active submit flow, redirect cleanly
  useEffect(() => {
    if (authInitialized && isAuthenticated && !isLoading && !isSubmitting && !handlingSignInRef.current) {
      const fromPath = location.state?.from?.pathname;
      const destination = fromPath
        ? fromPath.startsWith('/admin') && !isAdminAccount(user)
          ? '/app/dashboard'
          : fromPath
        : '/app/dashboard';
      navigate(destination, { replace: true });
    }
  }, [authInitialized, isAuthenticated, isLoading, isSubmitting, user, navigate, location]);

  const mapAuthError = (err) => {
    if (!err) return 'Failed to sign in. Please verify your credentials.';
    if (err.includes('auth/invalid-credential') || err.includes('auth/wrong-password') || err.includes('auth/user-not-found')) {
      return 'Invalid email or password. Please check your details and try again.';
    }
    if (err.includes('auth/too-many-requests')) {
      return 'Access temporarily restricted due to multiple failed login attempts. Please try again shortly or reset your password.';
    }
    if (err.includes('auth/network-request-failed')) {
      return 'Network connection issue. Please check your internet connection.';
    }
    return err;
  };

  const finishSignIn = async (signedInUser, viaGoogle = false) => {
    const fromPath = location.state?.from?.pathname;

    if (loginMode === 'admin') {
      if (!isAdminAccount(signedInUser)) {
        await logout();
        handlingSignInRef.current = false;
        setIsSubmitting(false);
        setErrorMessage(
          'This account does not have administrator access. Switch to User to continue, or sign in with an admin account.'
        );
        return;
      }

      toast.success(viaGoogle ? 'Signed in as Admin with Google' : 'Signed in as Admin');
      const destination = fromPath?.startsWith('/admin') ? fromPath : '/admin';
      navigate(destination, { replace: true });
      return;
    }

    toast.success(viaGoogle ? 'Signed in with Google' : 'Signed in successfully');
    const destination = fromPath && !fromPath.startsWith('/admin') ? fromPath : '/app/dashboard';
    navigate(destination, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    handlingSignInRef.current = true;
    setIsSubmitting(true);
    const result = await loginWithCredentials(email.trim(), password);

    if (result.success) {
      await finishSignIn(result.user, false);
    } else {
      handlingSignInRef.current = false;
      setIsSubmitting(false);
      setErrorMessage(mapAuthError(result.error));
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    handlingSignInRef.current = true;
    setIsSubmitting(true);
    const result = await loginWithGoogle();

    if (result.success) {
      await finishSignIn(result.user, true);
    } else {
      handlingSignInRef.current = false;
      setIsSubmitting(false);
      setErrorMessage(mapAuthError(result.error));
    }
  };

  if (!authInitialized || (isAuthenticated && !isSubmitting && !handlingSignInRef.current)) {
    return (
      <div role="status" className="min-h-screen flex flex-col items-center justify-center gap-4 bg-app-bg">
        <img
          src="/SkillVerseLoader.svg"
          alt="SkillVerse AI"
          className="w-16 h-16 select-none"
        />
        <span className="text-sm font-medium text-app-muted tracking-tight">
          {isAuthenticated
            ? `Redirecting to ${location.state?.from?.pathname?.startsWith('/admin') && isAdminAccount(user) ? 'Admin Panel' : 'your dashboard'}…`
            : 'Checking your session…'}
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-[100svh] bg-white dark:bg-app-bg text-app-text flex flex-col lg:grid lg:grid-cols-2 relative">
      {/* Top Bar Controls */}
      <header className="lg:absolute inset-x-0 top-0 px-5 py-4 sm:px-8 sm:py-6 flex items-center justify-between z-20">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
          <BrandLogo size="md" />
        </Link>
        <ThemeToggle />
      </header>

      {/* Left Editorial Column (desktop) */}
      <div className="hidden lg:flex flex-col justify-center px-14 pt-28 pb-16 border-r border-app-border bg-indigo-50 dark:bg-[#101930]">
        <div className="mx-auto max-w-md space-y-9">
          <p className="text-5xl xl:text-6xl font-bold tracking-[-0.04em] leading-[1.08]">
            Pick up where <span className="text-indigo-600 dark:text-indigo-400">you left off.</span>
          </p>
          <ul className="space-y-5 text-app-muted">
            {[[BookOpen, 'Review your notes and flashcards'], [Code2, 'Continue a coding challenge'], [Mic, 'Practice your next interview']].map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-4">
                <Icon className="size-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right Open Form Column (fits cleanly in one viewport) */}
      <main className="flex flex-1 flex-col justify-center px-5 sm:px-12 pt-6 pb-10 lg:pt-24 lg:pb-14">
        <div className="w-full max-w-[420px] mx-auto space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-bold text-app-text tracking-[-0.035em]">
              Welcome back
            </h1>
            <p className="text-sm text-app-muted">
              {loginMode === 'admin'
                ? 'Sign in with an authorized administrator account.'
                : 'Sign in to your SkillVerse workspace.'}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Sign in portal"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-app-input border border-app-border"
          >
            {[
              { id: 'user', label: 'User', icon: User },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ].map(({ id, label, icon: Icon }) => {
              const selected = loginMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isSubmitting}
                  onClick={() => {
                    setLoginMode(id);
                    setErrorMessage('');
                  }}
                  className={`flex items-center justify-center gap-2 h-9 rounded-lg text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'bg-white dark:bg-app-card text-indigo-600 dark:text-indigo-400 shadow-sm ring-1 ring-app-border'
                      : 'text-app-muted hover:text-app-text'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {errorMessage && (
            <div role="alert" className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300 [overflow-wrap:anywhere]">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-app-text">
                Email Address
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-app-muted pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@institution.edu"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg pl-10 pr-4 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium text-app-text">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-app-muted pointer-events-none flex items-center">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-lg pl-10 pr-10 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-colors focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 grid size-11 place-items-center text-app-muted hover:text-app-text transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-app-border bg-app-input text-indigo-600 focus:ring-indigo-500/40 cursor-pointer"
              />
              <label htmlFor="remember-me" className="ml-2 block text-xs text-app-muted cursor-pointer select-none">
                Remember this session
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className="w-full justify-center h-11 rounded-lg text-sm font-semibold"
            >
              {loginMode === 'admin' ? 'Sign In as Admin' : 'Sign In as User'}
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-app-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white dark:bg-app-bg text-app-muted font-mono uppercase tracking-wider text-[10px]">
                Or continue with
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2.5 px-4 h-11 rounded-lg border border-app-border bg-transparent hover:bg-app-hover text-app-text text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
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

          {loginMode === 'admin' ? (
            <p className="text-center text-xs text-app-muted pt-2">
              Administrator access is restricted to authorized accounts.
            </p>
          ) : (
            <p className="text-center text-sm text-app-muted pt-2">
              Don&apos;t have an account yet?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                Create Account
              </Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
