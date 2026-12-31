import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { useDashboardStore } from '../../stores/useDashboardStore';
import { Navbar } from './Navbar';
import { AndroidBottomNav } from './AndroidBottomNav';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { LoadingState } from '../common/LoadingState';
import { usePageSeo } from '../../hooks/usePageSeo';
const FloatingAIAssistant = React.lazy(() => import('../ai-assistant/FloatingAIAssistant'));

export const AppLayout = () => {
  usePageSeo({
    title: 'Workspace | SkillVerse AI',
    robots: 'noindex, nofollow',
  });
  const location = useLocation();
  const uid = useAuthStore((state) => state.user?.id || state.user?.uid);
  const initPlan = useDashboardStore((state) => state.initRealtime);
  React.useEffect(() => initPlan(uid), [initPlan, uid]);
  const isResumeBuilder = location.pathname.startsWith('/app/career/resume-builder');
  const isStudyAssistant = location.pathname.startsWith('/app/learning/study-assistant');
  const isCodingPlatform = location.pathname.startsWith('/app/learning/dsa-platform');
  const isCareerAdvisor = location.pathname.startsWith('/app/learning/career-advisor');
  const isCommunicationCoach = location.pathname.startsWith('/app/learning/communication-coach');
  const isMockInterviews = location.pathname.startsWith('/app/career/mock-interviews');
  const isImmersiveResumeWorkspace =
    location.pathname.startsWith('/app/career/resume-builder/edit') ||
    location.pathname.startsWith('/app/career/resume-builder/create');
  const hideAndroidBottomNav = isImmersiveResumeWorkspace || isMockInterviews || isCommunicationCoach;
  const isDashboard = location.pathname === '/app/dashboard' || location.pathname === '/app' || location.pathname === '/app/';
  const isWideLayout =
    isResumeBuilder ||
    isStudyAssistant ||
    isCodingPlatform ||
    isCareerAdvisor ||
    isCommunicationCoach ||
    isMockInterviews ||
    isDashboard;

  return (
    <div className="min-h-screen overflow-x-clip bg-app-bg text-app-text flex flex-col relative font-sans antialiased print:bg-white print:min-h-0 print:block">
      {/* Top Navigation Header - Sticky to stay pinned at top of viewport during scroll */}
      <div className="sticky top-0 z-40 w-full no-print print:hidden">
        <Navbar />
      </div>

      {/* Main Content Area */}
      <main
        data-skillio-route={location.pathname + location.search}
        data-skillio-key={location.key}
        className={
          location.pathname.startsWith('/app/career/resume-builder/edit')
            ? 'flex-1 p-0 m-0 w-full relative print:p-0 print:m-0 print:max-w-none print:w-full print:block'
            : isResumeBuilder
            ? `flex-1 px-3 py-2 ${hideAndroidBottomNav ? 'pb-4' : 'pb-24'} sm:px-5 sm:py-3 ${hideAndroidBottomNav ? '' : 'sm:pb-24'} lg:px-6 lg:py-3 lg:pb-3 w-full max-w-[1920px] mx-auto relative print:p-0 print:m-0 print:max-w-none print:w-full print:block`
            : isCareerAdvisor
              ? `flex-1 px-4 py-2 ${hideAndroidBottomNav ? 'pb-4' : 'pb-16'} sm:px-6 sm:py-2.5 lg:px-8 lg:py-3 w-full max-w-[1600px] mx-auto relative print:p-0 print:m-0 print:max-w-none print:w-full print:block`
              : isWideLayout
              ? `flex-1 p-3 ${hideAndroidBottomNav ? 'pb-4' : 'pb-24'} sm:p-5 ${hideAndroidBottomNav ? '' : 'sm:pb-24'} lg:p-6 w-full ${isDashboard ? 'max-w-[1740px] lg:px-[3vw] lg:py-[clamp(12px,5svh-20px,32px)]' : 'max-w-[1920px]'} mx-auto relative print:p-0 print:m-0 print:max-w-none print:w-full print:block`
              : `flex-1 p-4 ${hideAndroidBottomNav ? 'pb-6' : 'pb-24'} sm:p-6 sm:pb-24 lg:p-8 max-w-7xl w-full mx-auto relative print:p-0 print:m-0 print:max-w-none print:w-full print:block`
        }
      >
        <ErrorBoundary>
          <Suspense fallback={<div data-skillio-loading><LoadingState fullPage message="Loading workspace..." /></div>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Android Material 3 Bottom Navigation Bar (< lg screens only; desktop unchanged) */}
      <AndroidBottomNav hidden={hideAndroidBottomNav} />

      {/* Floating AI Placement Assistant (hidden in Study Studio which has its own built-in Skillio panel) */}
      {!isStudyAssistant && (
        <Suspense fallback={null}>
          <FloatingAIAssistant />
        </Suspense>
      )}
    </div>
  );
};

export default AppLayout;
