import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Building2,
  School,
  Sparkles,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from 'sonner';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { authInitialized, isAuthenticated, isLoading, registerUser, loginWithGoogle } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('student');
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

    const allowedRoles = ['student', 'faculty', 'recruiter'];
    const safeRole = allowedRoles.includes(role) ? role : 'student';

    setIsSubmitting(true);
    const result = await registerUser({
      email: email.trim(),
      password,
      displayName: fullName.trim(),
      role: safeRole,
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
    const result = await loginWithGoogle(role);
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Signed in with Google');
      navigate('/app/dashboard', { replace: true });
    } else {
      setErrorMessage(mapRegisterError(result.error));
    }
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col justify-center pt-16 pb-10 px-4 sm:px-6 relative">
      <ThemeToggle className="absolute top-3 right-4 sm:top-5 sm:right-6" />

      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center mb-6 relative z-10 space-y-2">
        <Link to="/" className="inline-block hover:opacity-95 transition-opacity">
          <BrandLogo size="lg" />
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-app-text tracking-tight">
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-app-muted">
          Choose your role to personalize your workspace.
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-lg relative z-10">
        <div className="bg-app-card border border-app-border rounded-2xl p-5 sm:p-8 shadow-sm">
          {/* Role Selector Bento Grid */}
          <div className="mb-5 space-y-1.5">
            <label className="block text-sm font-medium text-app-text">
              Select Your Account Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={role === 'student'}
                onClick={() => setRole('student')}
                className={`px-1 py-3 rounded-xl border text-center transition-all ${
                  role === 'student'
                    ? 'border-indigo-500 bg-indigo-500/10 text-purple-primary'
                    : 'border-app-border bg-app-input text-app-muted hover:border-indigo-400'
                }`}
              >
                <GraduationCap className="w-5 h-5 mx-auto mb-1" />
                <div className="text-xs font-bold">Student</div>
              </button>

              <button
                type="button"
                aria-pressed={role === 'faculty'}
                onClick={() => setRole('faculty')}
                className={`px-1 py-3 rounded-xl border text-center transition-all ${
                  role === 'faculty'
                    ? 'border-indigo-500 bg-indigo-500/10 text-purple-primary'
                    : 'border-app-border bg-app-input text-app-muted hover:border-indigo-400'
                }`}
              >
                <School className="w-5 h-5 mx-auto mb-1" />
                <div className="text-xs font-bold">Faculty</div>
              </button>

              <button
                type="button"
                aria-pressed={role === 'recruiter'}
                onClick={() => setRole('recruiter')}
                className={`px-1 py-3 rounded-xl border text-center transition-all ${
                  role === 'recruiter'
                    ? 'border-indigo-500 bg-indigo-500/10 text-purple-primary'
                    : 'border-app-border bg-app-input text-app-muted hover:border-indigo-400'
                }`}
              >
                <Building2 className="w-5 h-5 mx-auto mb-1" />
                <div className="text-xs font-bold">Recruiter</div>
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name Field */}
            <div className="space-y-1.5">
              <label htmlFor="reg-name" className="block text-sm font-medium text-app-text">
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
                  className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-sm font-medium text-app-text">
                College or Work Email
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  placeholder="alex.chen@university.edu"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Password & Confirm Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="block text-sm font-medium text-app-text">
                  Password
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-10 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-app-muted hover:text-app-text p-0.5"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-confirm-password" className="block text-sm font-medium text-app-text">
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
                    className="w-full bg-app-input border border-app-border rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted transition-all focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-start pt-1">
              <input
                id="agree-terms"
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-app-border bg-app-input text-indigo-600 focus:ring-indigo-500/40 cursor-pointer"
              />
              <label htmlFor="agree-terms" className="ml-2 block text-xs text-app-muted select-none leading-relaxed">
                I agree to the{' '}
                <a href="#terms" className="text-purple-primary hover:underline">
                  Terms of Service
                </a>{' '}
                and understand that placement metrics are verified deterministically.
              </label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              className="w-full justify-center py-2.5 text-xs font-bold"
            >
              Create {role === 'student' ? 'Student' : role === 'faculty' ? 'Faculty' : 'Recruiter'} Account
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          {/* Social Divider */}
          <div className="mt-5 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-app-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-app-card text-app-muted font-medium">Or register with</span>
            </div>
          </div>

          {/* Google Sign In */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleGoogleSignUp}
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
        </div>

        {/* Link to Login */}
        <p className="mt-6 text-center text-xs text-app-muted">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-purple-primary hover:underline">
            Sign In to Account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
