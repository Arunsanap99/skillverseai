import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import { AuthGuard } from '../components/layout/AuthGuard';
import { LoadingState } from '../components/common/LoadingState';

// Lazy-loaded page components for route-level code splitting & performance
const LandingPage = lazy(() => import('../pages/LandingPage'));
const AppLayout = lazy(() => import('../components/layout/AppLayout'));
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
const ComingSoonPage = lazy(() => import('../pages/ComingSoonPage'));
const PlacementDashboardPage = lazy(() => import('../pages/PlacementDashboardPage'));
const RecruiterPortalPage = lazy(() => import('../pages/RecruiterPortalPage'));
const RecruitmentOverviewPage = lazy(() => import('../pages/recruitment/RecruitmentOverviewPage'));
const ExploreJobsPage = lazy(() => import('../pages/recruitment/ExploreJobsPage'));
const CompaniesDirectoryPage = lazy(() => import('../pages/recruitment/CompaniesDirectoryPage'));
const CompanyProfilePage = lazy(() => import('../pages/recruitment/CompanyProfilePage'));
const JobDetailsPage = lazy(() => import('../pages/recruitment/JobDetailsPage'));
import { AdminGuard } from '../components/recruitment/AdminGuard';
const SavedJobsPage = lazy(() => import('../pages/recruitment/SavedJobsPage'));
const RecruitmentAdminPage = lazy(() => import('../pages/recruitment/RecruitmentAdminPage'));
const ProjectAdminPage = lazy(() => import('../pages/admin/ProjectAdminPage'));
const AptitudeDashboardPage = lazy(() => import('../pages/AptitudeDashboardPage'));
const AptitudeCategoryPage = lazy(() => import('../pages/AptitudeCategoryPage'));
const AptitudeTopicPage = lazy(() => import('../pages/AptitudeTopicPage'));
const AptitudeTestPage = lazy(() => import('../pages/AptitudeTestPage'));
const MostRepeatedQuestionsPage = lazy(() => import('../pages/MostRepeatedQuestionsPage'));
const CompanyPlacementPage = lazy(() => import('../pages/CompanyPlacementPage'));
const NotificationsCenterPage = lazy(() => import('../pages/NotificationsCenterPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const PortfolioManagementPage = lazy(() => import('../pages/PortfolioManagementPage'));
const PublicPortfolioPage = lazy(() => import('../pages/PublicPortfolioPage'));
const TemplateThumbnailRenderer = lazy(() => import('../pages/TemplateThumbnailRenderer'));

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
    path: '/p/:slug',
    element: withSuspense(PublicPortfolioPage, 'Loading portfolio...'),
    errorElement: withSuspense(NotFoundPage),
  },
  {
    path: '/__thumb__/:templateId',
    element: withSuspense(TemplateThumbnailRenderer, 'Loading template...'),
    errorElement: withSuspense(NotFoundPage),
  },

  /* PROTECTED PORTAL ROUTES (Under /app) */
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
        {withSuspense(AppLayout, 'Loading workspace...')}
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
        element: <ComingSoonPage title="Project Workspace" />,
      },
      {
        path: 'career/portfolio-builder',
        element: <ComingSoonPage title="Portfolio Builder" />,
      },
      {
        path: 'career/portfolio-builder/editor/:portfolioId',
        element: <ComingSoonPage title="Portfolio Builder" />,
      },
      {
        path: 'portfolio/management',
        element: <PortfolioManagementPage />,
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
        path: 'recruitment',
        element: <RecruitmentOverviewPage />,
      },
      {
        path: 'recruitment/jobs',
        element: <ExploreJobsPage />,
      },
      {
        path: 'recruitment/jobs/:jobId',
        element: <JobDetailsPage />,
      },
      {
        path: 'recruitment/companies',
        element: <CompaniesDirectoryPage />,
      },
      {
        path: 'recruitment/companies/:companyId',
        element: <CompanyProfilePage />,
      },
      {
        path: 'recruitment/fresher',
        element: (
          <ExploreJobsPage
            title="Fresher Jobs"
            description="Entry-level roles for 0–1 year experience and recent graduates."
            presetExperience="fresher"
          />
        ),
      },
      {
        path: 'recruitment/internships',
        element: (
          <ExploreJobsPage
            title="Internships"
            description="Verified engineering, product, and data internships across global companies."
            presetEmploymentType="internship"
          />
        ),
      },
      {
        path: 'recruitment/experienced',
        element: (
          <ExploreJobsPage
            title="Experienced Jobs"
            description="Mid-level and senior engineering roles across verified employers."
            presetExperience="experienced"
          />
        ),
      },
      {
        path: 'recruitment/remote',
        element: (
          <ExploreJobsPage
            title="Remote Jobs"
            description="Work-from-anywhere and distributed roles worldwide."
            presetWorkMode="remote"
          />
        ),
      },
      {
        path: 'recruitment/saved',
        element: <SavedJobsPage />,
      },
      {
        path: 'recruitment/admin',
        element: <Navigate to="/admin/recruitment" replace />,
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
    path: '/admin',
    element: (
      <AdminGuard>
        {withSuspense(ProjectAdminPage, 'Loading Project Admin...')}
      </AdminGuard>
    ),
  },
  {
    path: '/admin/recruitment',
    element: (
      <AdminGuard>
        {withSuspense(RecruitmentAdminPage, 'Loading Recruitment Admin...')}
      </AdminGuard>
    ),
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
