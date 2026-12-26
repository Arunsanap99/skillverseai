import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from 'sonner';
import { GlobalLoader } from '../components/common/GlobalLoader';
import { usePageSeo } from '../hooks/usePageSeo';

export const LogoutActionPage = () => {
  usePageSeo({
    title: 'Signing Out | SkillVerse AI',
    robots: 'noindex, nofollow',
  });
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    let isMounted = true;
    const performLogout = async () => {
      await logout();
      if (isMounted) {
        toast.success('Signed out safely');
        navigate('/', { replace: true });
      }
    };
    performLogout();
    return () => {
      isMounted = false;
    };
  }, [logout, navigate]);

  return (
    <div className="min-h-screen bg-app-bg flex flex-col items-center justify-center p-6 text-app-text">
      <GlobalLoader variant="page" className="mb-3" />
      <p className="text-sm text-app-muted font-medium">Signing out safely...</p>
    </div>
  );
};

export default LogoutActionPage;

