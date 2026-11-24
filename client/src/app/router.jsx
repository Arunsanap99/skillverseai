import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { AuthGuard } from '../components/layout/AuthGuard';
import { LoadingState } from '../components/common/LoadingState';

// Lazy-loaded page components for route-level code splitting & performance
const LandingPage = lazy(() => import('../pages/LandingPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const LogoutActionPage = lazy(() => import('../pages/LogoutActionPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const StudentProfilePage = lazy(() => import('../pages/StudentProfilePage'));
const CareerAdvisorPage = lazy(() => import('../pages/CareerAdvisorPage'));
const CodingPlatformPage = lazy(() => import('../pages/CodingPlatformPage'));
const MockInterviewsPage = lazy(() => import('../pages/MockInterviewsPage'));
const ResumeBuilderPage = lazy(() => import('../pages/ResumeBuilderPage'));
const StudyAssistantPage = lazy(() => import('../pages/StudyAssistantPage'));
const CommunicationCoachPage = lazy(() => import('../pages/CommunicationCoachPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const HelpSupportPage = lazy(() => import('../pages/HelpSupportPage'));
const DocumentWorkspacePage = lazy(() => import('../pages/DocumentWorkspacePage'));
const JobMatchingPage = lazy(() => import('../pages/JobMatchingPage'));
const ProjectWorkspacePage = lazy(() => import('../pages/ProjectWorkspacePage'));
const PortfolioBuilderPage = lazy(() => import('../pages/PortfolioBuilderPage'));
const PlacementDashboardPage = lazy(() => import('../pages/PlacementDashboardPage'));
const RecruiterPortalPage = lazy(() => import('../pages/RecruiterPortalPage'));
const AptitudeDashboardPage = lazy(() => import('../pages/AptitudeDashboardPage'));
const AptitudeCategoryPage = lazy(() => import('../pages/AptitudeCategoryPage'));
const AptitudeTopicPage = lazy(() => import('../pages/AptitudeTopicPage'));
const AptitudeTestPage = lazy(() => import('../pages/AptitudeTestPage'));
const MostRepeatedQuestionsPage = lazy(() => import('../pages/MostRepeatedQuestionsPage'));
const CompanyPlacementPage = lazy(() => import('../pages/CompanyPlacementPage'));
const NotificationsCenterPage = lazy(() => import('../pages/NotificationsCenterPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

// Helper component to preserve deep paths when redirecting legacy routes into /app/*
const RedirectToApp = () => {
  const location = useLocation();
  return <Navigate to={`/app${location.pathname}`} replace />;
};

// Helper for top-level / standalone lazy views
const withSuspense = (Component, message = 'Loading SkillVerse...') => (
  <Suspense fallback={<LoadingState fullPage message={message} />}>
    <Component />
  </Suspense>
);

export const router = createBrowserRouter([
  /* PUBLIC ROUTES */
  {
    path: '/',
    element: withSuspense(LandingPage),
    errorElement: withSuspense(NotFoundPage),
  },
  {
    path: '/login',
    element: withSuspense(LoginPage, 'Loading secure sign in...'),
  },
  {
    path: '/register',
    element: withSuspense(RegisterPage, 'Preparing registration...'),
  },
  {
    path: '/forgot-password',
    element: withSuspense(ForgotPasswordPage),
  },
  {
    path: '/logout',
    element: withSuspense(LogoutActionPage),
  },

  /* PROTECTED PORTAL ROUTES (Under /app) */
  {
    path: '/app',
    element: (
      <AuthGuard>
        <AppLayout />
      </AuthGuard>
    ),
    errorElement: withSuspense(NotFoundPage),
    children: [
      {
        index: true,
        element: <Navigate to="/app/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },

      /* LEARNING & DEVELOPMENT MODULES */
      {
        path: 'learning/student-profile',
        element: <StudentProfilePage />,
      },
      {
        path: 'learning/career-advisor',
        element: <CareerAdvisorPage />,
      },
      {
        path: 'learning/roadmap',
        element: <Navigate to="/app/learning/dsa-platform" replace />,
      },
      {
        path: 'learning/dsa-platform',
        element: <CodingPlatformPage />,
      },
      {
        path: 'learning/study-assistant',
        element: <StudyAssistantPage />,
      },
      {
        path: 'learning/study-assistant/:documentId',
        element: <DocumentWorkspacePage />,
      },
      {
        path: 'ai/study-assistant',
        element: <Navigate to="/app/learning/study-assistant" replace />,
      },
      {
        path: 'learning/skill-assessments',
        element: <Navigate to="/app/learning/dsa-platform" replace />,
      },
      {
        path: 'learning/communication-coach',
        element: <CommunicationCoachPage />,
      },

      /* CAREER DEVELOPMENT MODULES */
      {
        path: 'career/resume-builder',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/create',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/templates',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/edit',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/editor/:resumeId',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/my-resumes',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/resume-builder/analyzer',
        element: <ResumeBuilderPage />,
      },
      {
        path: 'career/mock-interviews',
        element: <MockInterviewsPage />,
      },
      {
        path: 'mock-interviews',
        element: <MockInterviewsPage />,
      },
      {
        path: 'interviews',
        element: <MockInterviewsPage />,
      },
      {
        path: 'interview',
        element: <MockInterviewsPage />,
      },
      {
        path: 'career/job-matching',
        element: <JobMatchingPage />,
      },
      {
        path: 'career/project-workspace',
        element: <ProjectWorkspacePage />,
      },
      {
        path: 'career/portfolio-builder',
        element: <PortfolioBuilderPage />,
      },

      /* PLACEMENT & RECRUITMENT MODULES */
      {
        path: 'placement/aptitude',
        element: <AptitudeDashboardPage />,
      },
      {
        path: 'placement/aptitude/most-repeated',
        element: <MostRepeatedQuestionsPage />,
      },
      {
        path: 'placement/company/:companyId',
        element: <CompanyPlacementPage />,
      },
      {
        path: 'placement/aptitude/:categoryId',
        element: <AptitudeCategoryPage />,
      },
      {
        path: 'placement/aptitude/:categoryId/:topicId',
        element: <AptitudeTopicPage />,
      },
      {
        path: 'placement/aptitude/test/:testId',
        element: <AptitudeTestPage />,
      },
      {
        path: 'aptitude',
        element: <Navigate to="/app/placement/aptitude" replace />,
      },
      {
        path: 'learning/aptitude',
        element: <Navigate to="/app/placement/aptitude" replace />,
      },
      {
        path: 'career/aptitude',
        element: <Navigate to="/app/placement/aptitude" replace />,
      },
      {
        path: 'placement/dashboard',
        element: <PlacementDashboardPage />,
      },
      {
        path: 'recruitment/recruiter-portal',
        element: <RecruiterPortalPage />,
      },

      /* AI & INTELLIGENCE MODULES */
      {
        path: 'ai/assistant',
        element: <Navigate to="/app/dashboard" replace />,
      },

      /* SYSTEM ROUTES */
      {
        path: 'system/notifications',
        element: <NotificationsCenterPage />,
      },
      {
        path: 'system/settings',
        element: <SettingsPage />,
      },
      {
        path: 'system/help',
        element: <HelpSupportPage />,
      },
      {
        path: 'logout',
        element: <LogoutActionPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },

  /* BACKWARD COMPATIBLE REDIRECTS FOR LEGACY DIRECT URLS */
  {
    path: '/dashboard',
    element: <Navigate to="/app/dashboard" replace />,
  },
  {
    path: '/mock-interviews',
    element: <Navigate to="/app/career/mock-interviews" replace />,
  },
  {
    path: '/interviews',
    element: <Navigate to="/app/career/mock-interviews" replace />,
  },
  {
    path: '/interview',
    element: <Navigate to="/app/career/mock-interviews" replace />,
  },
  {
    path: '/learning/*',
    element: <RedirectToApp />,
  },
  {
    path: '/career/*',
    element: <RedirectToApp />,
  },
  {
    path: '/placement/*',
    element: <RedirectToApp />,
  },
  {
    path: '/recruitment/*',
    element: <RedirectToApp />,
  },
  {
    path: '/ai/*',
    element: <RedirectToApp />,
  },
  {
    path: '/system/*',
    element: <RedirectToApp />,
  },

  /* GLOBAL 404 */
  {
    path: '*',
    element: withSuspense(NotFoundPage),
  },
]);

export default router;
