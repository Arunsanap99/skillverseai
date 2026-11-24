import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-[#EDEDED] flex flex-col relative selection:bg-indigo-500/25 selection:text-white font-sans antialiased transition-colors duration-150 print:bg-white print:min-h-0 print:block">
      {/* Subtle ambient lighting mesh */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.06),transparent)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.09),rgba(16,185,129,0.04)_40%,transparent_75%)] no-print print:hidden" />

      {/* Top Navigation Header - Sticky to stay pinned at top of viewport during scroll */}
      <div className="sticky top-0 z-50 w-full no-print print:hidden">
        <Navbar />
      </div>

      {/* Main Content Area */}
      <main
        className={
          isWideLayout
            ? 'flex-1 p-3 sm:p-5 lg:p-6 w-full max-w-[1920px] mx-auto relative z-10 print:p-0 print:m-0 print:max-w-none print:w-full print:block'
            : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto relative z-10 print:p-0 print:m-0 print:max-w-none print:w-full print:block'
        }
      >
        <ErrorBoundary>
          <Suspense fallback={<LoadingState fullPage message="Loading workspace..." />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Floating AI Placement Assistant (strictly excluded from Resume Builder) */}
      {!isResumeBuilder && <FloatingAIAssistant />}
    </div>
  );
};

export default AppLayout;
