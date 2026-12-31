import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { usePageSeo } from '../../hooks/usePageSeo';

export const AdminGuard = ({ children }) => {
  usePageSeo({
    title: 'Admin | SkillVerse AI',
    robots: 'noindex, nofollow',
  });
  const { user, isAuthenticated, authInitialized } = useAuthStore();
  const location = useLocation();
  const isAdmin = Boolean(user?.role === 'admin' || user?.admin === true);

  if (!authInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0D1322] text-sm text-slate-500">
        Verifying administrator access...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0D1322] p-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-[#F4F6FC]">Administrator Access Required</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This Recruitment Admin Panel is restricted to authorized administrators.
          </p>
          <Link to="/app/dashboard" className="inline-block">
            <Button size="sm">Return to Dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return children;
};
