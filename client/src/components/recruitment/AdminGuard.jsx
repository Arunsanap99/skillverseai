import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

export const AdminGuard = ({ children }) => {
  const { user, isAuthenticated, authInitialized } = useAuthStore();
  const demoRole = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('skillverse_demo_role') : null;
  const isDevSession = Boolean(import.meta.env.DEV && demoRole);
  const isDevAdmin = isDevSession && demoRole === 'admin';
  const isAdmin = Boolean(user?.role === 'admin' || user?.admin === true || isDevAdmin);

  if (!authInitialized && !isDevSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0D1322] text-sm text-slate-500">
        Verifying administrator access...
      </div>
    );
  }

  if (!isAuthenticated && !isDevAdmin) {
    return <Navigate to="/login" replace />;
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
