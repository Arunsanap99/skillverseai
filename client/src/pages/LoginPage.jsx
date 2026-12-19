import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from 'sonner';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    authInitialized, isAuthenticated,
    isLoading,
    loginWithCredentials,
    loginWithGoogle,
    loginAsDemo,
    error: authError,
  } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect to destination or dashboard
  useEffect(() => {
    if (authInitialized && isAuthenticated && !isLoading) {
      const destination = location.state?.from?.pathname || '/app/dashboard';
      navigate(destination, { replace: true });
    }
  }, [authInitialized, isAuthenticated, isLoading, navigate, location]);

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

    setIsSubmitting(true);
    const result = await loginWithCredentials(email.trim(), password);
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Signed in successfully');
      const destination = location.state?.from?.pathname || '/app/dashboard';
      navigate(destination, { replace: true });
    } else {
      setErrorMessage(mapAuthError(result.error));
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setIsSubmitting(true);
    const result = await loginWithGoogle('student');
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Signed in with Google');
      const destination = location.state?.from?.pathname || '/app/dashboard';
      navigate(destination, { replace: true });
    } else {
      setErrorMessage(mapAuthError(result.error));
    }
  };

  const handleDemoSignIn = (role = 'student') => {
    loginAsDemo(role);
    toast.success(`Entered demo session as ${role.toUpperCase()}`);
    const destination = location.state?.from?.pathname || '/app/dashboard';
    navigate(destination, { replace: true });
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col justify-center pt-16 pb-10 px-4 sm:px-6 relative">
      <ThemeToggle className="absolute top-3 right-4 sm:top-5 sm:right-6" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6 relative z-10 space-y-2">
        <Link to="/" className="inline-block hover:opacity-95 transition-opacity">
          <BrandLogo size="lg" />
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-app-text tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm leading-relaxed text-app-muted">
          Sign in to continue your placement preparation.
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-app-card border border-app-border rounded-2xl p-5 sm:p-8 shadow-sm">
          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-app-text">
                Email Address
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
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
                  className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium text-app-text">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-purple-primary hover:underline transition-colors font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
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
                  className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-10 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-app-muted hover:text-app-text transition-colors p-0.5 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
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

            {/* Primary Sign In Button */}
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className="w-full justify-center py-2.5 text-xs font-bold"
            >
              Sign In to Workspace
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          {/* Social Sign-in Divider */}
          <div className="mt-5 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-app-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-app-card text-app-muted font-medium">Or continue with</span>
            </div>
          </div>

          {/* Google Sign In Button */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-app-border bg-app-input hover:bg-app-hover text-app-text text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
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
              <span>Continue with Google Workspace</span>
            </button>
          </div>

          {/* Quick Demo Instant Access */}
          <div className="mt-5 pt-4 border-t border-app-border text-center">
            <p className="text-[11px] text-app-muted mb-2 font-medium flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-primary" />
              <span>Try a demo account</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoSignIn('student')}
                className="py-2 px-1 rounded-lg bg-app-input hover:bg-app-hover border border-app-border text-xs font-medium text-app-text transition-colors cursor-pointer"
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleDemoSignIn('admin')}
                className="py-2 px-1 rounded-lg bg-app-input hover:bg-app-hover border border-app-border text-xs font-medium text-app-text transition-colors cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        </div>

        {/* Link to Registration */}
        <p className="mt-6 text-center text-xs text-app-muted">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-semibold text-purple-primary hover:underline">
            Create Free Account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
