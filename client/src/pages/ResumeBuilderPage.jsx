import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { ResumeTopBar } from '../components/resume/ResumeTopBar';
import { ResumeWriteWorkspace } from '../components/resume/ResumeWriteWorkspace';
import { ResumeDesignWorkspace } from '../components/resume/ResumeDesignWorkspace';
import { ResumeLivePreview } from '../components/resume/ResumeLivePreview';
import { ResumeLandingView } from '../components/resume/landing/ResumeLandingView';
import { ResumeInformationForm } from '../components/resume/ResumeInformationForm';
import { ResumeTemplateGallery } from '../components/resume/templates/ResumeTemplateGallery';
import { ResumeDashboardView } from '../components/resume/dashboard/ResumeDashboardView';
import { ATSAnalyzerTab } from '../components/resume/ats/ATSAnalyzerTab';
import { ResizableSplitPane } from '../components/resume/ResizableSplitPane';
import { ImportProfileModal } from '../components/resume/ImportProfileModal';
import { UploadResumeModal } from '../components/resume/UploadResumeModal';
import { StartResumeModal } from '../components/resume/StartResumeModal';
import { useResumeStore } from '../stores/useResumeStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useSkillioCapabilities } from '../services/skillioCapabilityRegistry';
import { cn } from '../utils/cn';

export const ResumeBuilderPage = () => {
  const location = useLocation();
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const { initResume, viewMode, setViewMode, mobileView, createNewResume, activeTab, resume } = useResumeStore();
  const authUser = useAuthStore((state) => state.user);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);

  useEffect(() => {
    initResume(authUser?.uid || authUser?.id, resumeId);
  }, [authUser?.uid, authUser?.id, initResume, resumeId]);

  useSkillioCapabilities('resume_builder', {
    open_templates: () => {
      setViewMode('templates');
      navigate('/app/career/resume-builder/templates');
      return true;
    },
    open_personal_info: () => {
      setViewMode('form');
      navigate('/app/career/resume-builder/create');
      return true;
    },
    open_my_resumes: () => {
      setViewMode('dashboard');
      navigate('/app/career/resume-builder/my-resumes');
      return true;
    },
    check_ats: () => {
      setViewMode('analyzer');
      navigate('/app/career/resume-builder/analyzer');
      return true;
    },
    open_preview: () => {
      setViewMode('editor');
      return true;
    },
  });

  // Synchronize URL route with viewMode & enforce step gating
  useEffect(() => {
    if (location.pathname.endsWith('/create')) {
      setViewMode('form');
    } else if (location.pathname.endsWith('/templates')) {
      setViewMode('templates');
    } else if (location.pathname.endsWith('/edit') || location.pathname.includes('/editor/')) {
      if (!resume?.id) {
        setViewMode('templates');
        navigate('/app/career/resume-builder/templates', { replace: true });
      } else {
        setViewMode('editor');
      }
    } else if (location.pathname.endsWith('/my-resumes')) {
      setViewMode('dashboard');
    } else if (location.pathname.endsWith('/analyzer')) {
      setViewMode('analyzer');
    } else if (
      location.pathname.endsWith('/resume-builder') ||
      location.pathname.endsWith('/resume-builder/')
    ) {
      setViewMode('landing');
    }
  }, [location.pathname, setViewMode, resume?.id, navigate]);

  return (
    <div className={cn(
      'flex flex-col animate-in fade-in duration-200 print:h-auto print:space-y-0 print:block',
      viewMode === 'editor' || viewMode === 'analyzer'
        ? 'min-h-[calc(100dvh-60px)] lg:h-[calc(100dvh-60px)] space-y-0'
        : 'min-h-[calc(100dvh-72px)] lg:h-[calc(100dvh-84px)] space-y-2.5 sm:space-y-3.5'
    )}>
      {/* 1. Global Navigation Top Bar (Only visible in Editor or Analyzer mode) */}
      {(viewMode === 'editor' || viewMode === 'analyzer') && (
        <div className="no-print print:hidden">
          <ResumeTopBar
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onOpenUploadModal={() => setIsUploadModalOpen(true)}
            onOpenStartModal={() => setIsStartModalOpen(true)}
          />
        </div>
      )}

      {/* 2. Main View Modes Switcher: Landing -> Multi-Step Form -> Templates -> Editor -> Dashboard -> Analyzer */}
      {viewMode === 'landing' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar no-print print:hidden rounded-2xl">
          <ResumeLandingView />
        </div>
      ) : viewMode === 'form' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar no-print print:hidden rounded-2xl">
          <ResumeInformationForm />
        </div>
      ) : viewMode === 'dashboard' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar no-print print:hidden rounded-2xl p-2 sm:p-4">
          <ResumeDashboardView
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onOpenUploadModal={() => setIsUploadModalOpen(true)}
            onOpenStartModal={() => setIsStartModalOpen(true)}
          />
        </div>
      ) : viewMode === 'analyzer' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar no-print print:hidden rounded-2xl p-4 max-w-4xl mx-auto w-full">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setViewMode('editor');
                navigate('/app/career/resume-builder/edit');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Editor</span>
            </button>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              ATS Resume Readiness Audit
            </h2>
          </div>
          <ATSAnalyzerTab />
        </div>
      ) : viewMode === 'templates' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar no-print print:hidden">
          <ResumeTemplateGallery
            onBackToOverview={() => {
              setViewMode('landing');
              navigate('/app/career/resume-builder');
            }}
            onBackToEditor={() => {
              setViewMode('editor');
              navigate('/app/career/resume-builder/edit');
            }}
          />
        </div>
      ) : (
        /* 3. Professional Resume Editor: Fixed 40% Editor + 60% Live Preview Layout */
        <ResizableSplitPane
          mobileView={mobileView}
          left={
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 custom-scrollbar">
              {activeTab === 'design' ? (
                <ResumeDesignWorkspace />
              ) : (
                <ResumeWriteWorkspace />
              )}
            </div>
          }
          right={<ResumeLivePreview />}
        />
      )}

      {/* 3. Student Profile Import Modal */}
      <ImportProfileModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />

      {/* 4. Upload Existing Resume Modal */}
      <UploadResumeModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      {/* 5. "How do you want to start?" Modal (Resume.io inspired) */}
      <StartResumeModal
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        onCreateNew={() => {
          createNewResume('Untitled Resume');
          setViewMode('form');
          navigate('/app/career/resume-builder/create');
        }}
        onUploadExisting={() => setIsUploadModalOpen(true)}
      />
    </div>
  );
};

export default ResumeBuilderPage;
