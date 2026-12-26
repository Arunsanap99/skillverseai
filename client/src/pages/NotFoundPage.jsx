import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Home } from 'lucide-react';
import { usePageSeo } from '../hooks/usePageSeo';

export const NotFoundPage = () => {
  usePageSeo({
    title: 'Page Not Found | SkillVerse AI',
    robots: 'noindex, nofollow',
  });
  const navigate = useNavigate();

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-3xl mb-4">
        404
      </div>

      <h1 className="text-2xl font-bold text-app-text mb-2">Page Not Found</h1>

      <p className="text-xs sm:text-sm text-app-muted max-w-md mb-6 leading-relaxed">
        The route you are trying to access does not exist or has been relocated. Check the sidebar navigation or search using Ctrl + K.
      </p>

      <Button
        variant="primary"
        onClick={() => navigate('/app/dashboard')}
        icon={<Home className="w-4 h-4" />}
      >
        Return to Dashboard
      </Button>
    </div>
  );
};

export default NotFoundPage;

