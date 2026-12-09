import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { AndroidBottomNav } from './AndroidBottomNav';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { LoadingState } from '../common/LoadingState';
import { FloatingAIAssistant } from '../ai-assistant/FloatingAIAssistant';

export const AppLayout = () => {
  const location = useLocation();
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
    <div className="min-h-screen overflow-x-clip bg-slate-50 dark:bg-[#0B1222] text-slate-900 dark:text-[#F4F6FC] flex flex-col relative selection:bg-[#536DFE]/25 selection:text-white font-sans antialiased transition-colors duration-150 print:bg-white print:min-h-0 print:block">
      {/* Subtle ambient lighting mesh */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.06),transparent)] dark:bg-none no-print print:hidden" />

      {/* Top Navigation Header - Sticky to stay pinned at top of viewport during scroll */}
      <div className="sticky top-0 z-50 w-full no-print print:hidden">
        <Navbar />
      </div>

      {/* Main Content Area */}
      <main
        className={
          isResumeBuilder
            ? `flex-1 px-3 py-2 ${hideAndroidBottomNav ? 'pb-4' : 'pb-24'} sm:px-5 sm:py-3 lg:px-6 lg:py-3 lg:pb-3 w-full max-w-[1920px] mx-auto relative z-10 print:p-0 print:m-0 print:max-w-none print:w-full print:block`
            : isWideLayout
              ? `flex-1 p-3 ${hideAndroidBottomNav ? 'pb-4' : 'pb-24'} sm:p-5 lg:p-6 w-full max-w-[1920px] mx-auto relative z-10 print:p-0 print:m-0 print:max-w-none print:w-full print:block`
              : `flex-1 p-4 ${hideAndroidBottomNav ? 'pb-6' : 'pb-24'} sm:p-6 lg:p-8 max-w-7xl w-full mx-auto relative z-10 print:p-0 print:m-0 print:max-w-none print:w-full print:block`
        }
      >
        <ErrorBoundary>
          <Suspense fallback={<LoadingState fullPage message="Loading workspace..." />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Android Material 3 Bottom Navigation Bar (< lg screens only; desktop unchanged) */}
      <AndroidBottomNav hidden={hideAndroidBottomNav} />

      {/* Floating AI Placement Assistant (excluded from Resume Builder & Communication Coach) */}
      {!isResumeBuilder && !isCommunicationCoach && <FloatingAIAssistant />}
    </div>
  );
};

export default AppLayout;
