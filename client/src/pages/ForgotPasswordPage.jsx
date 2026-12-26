import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { resetPassword } from '../services/firebase';
import { usePageSeo } from '../hooks/usePageSeo';
import { toast } from 'sonner';

export const ForgotPasswordPage = () => {
  usePageSeo({
    title: 'Reset Password | SkillVerse AI',
    robots: 'noindex, nofollow',
    canonicalPath: '/forgot-password',
  });
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const mapResetError = (err) => {
    if (!err) return 'Could not process password reset request.';
    if (err.includes('auth/user-not-found')) {
      return 'No account exists with this email address. Please register or check your spelling.';
    }
    if (err.includes('auth/invalid-email')) {
      return 'Please provide a valid email address.';
    }
    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your account email address.');
      return;
    }

    setIsSubmitting(true);
    const result = await resetPassword(email.trim());
    setIsSubmitting(false);

    if (result.success) {
      setIsSent(true);
      toast.success('Password reset email dispatched!');
    } else {
      setErrorMessage(mapResetError(result.error));
    }
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col justify-center px-6 sm:px-10 pt-20 pb-12 relative">
      <div className="absolute top-4 left-4 right-4 sm:top-6 sm:left-8 sm:right-8 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
          <BrandLogo size="md" />
        </Link>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
            Account Recovery
          </p>
          <h1 className="text-3xl font-bold text-app-text tracking-[-0.03em]">
            Reset your password
          </h1>
          <p className="text-sm leading-relaxed text-app-muted">
            Enter your registered email address and we will send a recovery link.
          </p>
        </div>

        <div className="pt-6 border-t border-app-border">
          {isSent ? (
            <div className="text-center py-4 space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-app-text">Check Your Inbox</h3>
              <p className="text-xs text-app-muted leading-relaxed">
                A password reset authorization link has been dispatched to{' '}
                <span className="font-semibold text-app-text">{email}</span>. Click the link to update your credentials.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSent(false)}
                  className="w-full justify-center border-app-border hover:border-indigo-400"
                >
                  Resend Instructions
                </Button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-purple-primary hover:underline font-semibold pt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Error Message */}
              {errorMessage && (
                <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed flex-1">{errorMessage}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="block text-sm font-medium text-app-text">
                    Account Email Address
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-app-muted pointer-events-none flex items-center">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="reset-email"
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

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  className="w-full justify-center py-2.5 text-xs font-bold"
                >
                  Send Recovery Link
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>

                <div className="pt-2 text-center">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-1.5 text-xs text-app-muted hover:text-app-text transition-colors font-medium"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </Link>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
