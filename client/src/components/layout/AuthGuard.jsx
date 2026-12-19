import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';

export const AuthGuard = ({ children, allowedRoles }) => {
  const { authInitialized, isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!authInitialized) {
    return (
      <div role="status" className="min-h-screen grid place-items-center bg-app-bg text-sm text-app-muted">
        Loading your workspace…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-app-bg text-app-text flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
          <span className="text-2xl font-bold">403</span>
        </div>
        <h2 className="text-xl font-bold mb-2">Access Restricted</h2>
        <p className="text-sm text-app-muted max-w-md mb-6">
          Your current account role (<span className="text-emerald-400 font-semibold">{user?.role}</span>) does not have authorization to view this module.
        </p>
        <button
          onClick={() => window.history.back()}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 rounded-xl text-sm font-bold text-slate-950 transition-colors cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  return children;
};
