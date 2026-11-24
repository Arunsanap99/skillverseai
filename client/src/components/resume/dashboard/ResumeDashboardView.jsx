import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Upload,
  ArrowLeft,
  FileUp,
  Search,
  Trash2,
  Layers,
} from 'lucide-react';
import { ResumeCard } from './ResumeCard';
import { useResumeStore } from '../../../stores/useResumeStore';
import { triggerPdfExport } from '../../../utils/pdfExport';
import { cn } from '../../../utils/cn';

export const ResumeDashboardView = ({
  onOpenImportModal,
  onOpenPdfModal,
  onOpenUploadModal,
  onOpenStartModal,
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const catalog = useResumeStore((state) => state.catalog || []);
  const currentResume = useResumeStore((state) => state.resume);
  const setViewMode = useResumeStore((state) => state.setViewMode);
  const createNewResume = useResumeStore((state) => state.createNewResume);
  const switchResume = useResumeStore((state) => state.switchResume);
  const duplicateResume = useResumeStore((state) => state.duplicateResume);
  const deleteResume = useResumeStore((state) => state.deleteResume);
  const renameResume = useResumeStore((state) => state.renameResume);
  const cleanupEmptyDrafts = useResumeStore((state) => state.cleanupEmptyDrafts);
  const clearAllDrafts = useResumeStore((state) => state.clearAllDrafts);

  // Auto-clean unbuilt redundant drafts silently in the background
  useEffect(() => {
    cleanupEmptyDrafts();
  }, [cleanupEmptyDrafts]);

  // STRICT FILTER: Display active resumes ONLY if imported or built/saved by the user
  const displayResumes = catalog
    .filter((item) => Boolean(item.isImported || item.isSavedByUser))
    .map((item) => {
      if (item.id === currentResume.id) return currentResume;
      return {
        ...item,
        personal: item.personal || currentResume.personal,
        design: item.design || { template: item.template || 'stockholm' },
      };
    });

  const unbuiltCount = catalog.filter((c) => !c.isImported && !c.isSavedByUser).length;

  const filteredResumes = displayResumes.filter((r) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const titleMatch = (r.title || '').toLowerCase().includes(query);
    const roleMatch = (r.personal?.headline || '').toLowerCase().includes(query);
    const nameMatch = (r.personal?.fullName || '').toLowerCase().includes(query);
    return titleMatch || roleMatch || nameMatch;
  });

  const handleCreateNew = () => {
    if (onOpenStartModal) {
      onOpenStartModal();
      return;
    }
    createNewResume('My Resume');
    setViewMode('templates');
    navigate('/app/career/resume-builder/templates');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200 max-w-7xl mx-auto">
      {/* 1. Clean Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div>
          <button
            type="button"
            onClick={() => {
              setViewMode('landing');
              navigate('/app/career/resume-builder');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer mb-2.5 group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Overview</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            My Resumes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage, edit, or create your professional ATS-optimized resumes.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Resume</span>
          </button>

          {onOpenUploadModal && (
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer"
            >
              <FileUp className="w-4 h-4 text-indigo-500" />
              <span>Upload Resume</span>
            </button>
          )}

          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-slate-400" />
              <span>Import Profile</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Search Bar & Action Indicators */}
      <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resumes..."
            className="w-full pl-9 pr-3 h-9 rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {unbuiltCount > 0 && (
            <button
              type="button"
              onClick={clearAllDrafts}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-medium shadow-2xs transition-colors cursor-pointer"
              title="Remove unbuilt empty draft resumes"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Delete Empty Drafts ({unbuiltCount})</span>
            </button>
          )}

          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium font-mono bg-slate-100 dark:bg-white/[0.04] px-3 py-1.5 rounded-lg border border-slate-200/60 dark:border-white/[0.06]">
            {filteredResumes.length} {filteredResumes.length === 1 ? 'resume' : 'resumes'}
          </div>
        </div>
      </div>

      {/* 3. Resumes Grid & Empty State */}
      <div className="space-y-4">
        {filteredResumes.length === 0 && !searchQuery.trim() ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-xs space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-xs">
              <Layers className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                No Resumes Created Yet
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Follow our streamlined 5-step journey: <strong>1. Start</strong> → <strong>2. Choose Template</strong> → <strong>3. Fill Info</strong> → <strong>4. Live Edit</strong> → <strong>5. Download</strong>.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCreateNew}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer hover:scale-[1.01] active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Resume</span>
              </button>
              {onOpenUploadModal && (
                <button
                  type="button"
                  onClick={onOpenUploadModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                >
                  <FileUp className="w-4 h-4 text-indigo-500" />
                  <span>Upload Resume</span>
                </button>
              )}
              {onOpenImportModal && (
                <button
                  type="button"
                  onClick={onOpenImportModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-slate-400" />
                  <span>Import Profile</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {/* New Resume Quick Card */}
            <button
              type="button"
              onClick={handleCreateNew}
              className="min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/[0.12] hover:border-indigo-500/60 dark:hover:border-indigo-500/60 bg-slate-50/60 dark:bg-white/[0.015] hover:bg-indigo-50/40 dark:hover:bg-indigo-500/[0.04] p-6 flex flex-col items-center justify-center gap-3 transition-all duration-200 cursor-pointer group shadow-2xs hover:shadow-md"
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-200 shadow-2xs">
                <Plus className="w-5 h-5" />
              </div>
              <div className="text-center">
                <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  New Resume
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Start from scratch or template
                </div>
              </div>
            </button>

            {filteredResumes.map((res) => (
              <ResumeCard
                key={res.id}
                resume={res}
                isActive={res.id === currentResume.id}
                onOpen={() => {
                  switchResume(res.id);
                  setViewMode('editor');
                  navigate('/app/career/resume-builder/edit');
                }}
                onDuplicate={() => duplicateResume(res.id)}
                onDelete={() => deleteResume(res.id)}
                onRename={(newTitle) => renameResume(res.id, newTitle)}
                onDownloadPdf={() => {
                  switchResume(res.id);
                  setViewMode('editor');
                  navigate('/app/career/resume-builder/edit');
                  setTimeout(() => {
                    triggerPdfExport(res);
                  }, 350);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
