import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  ArrowLeft,
  ChevronDown,
  FileText,
  FileUp,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { ResumeCard, getResumeAtsScore, getResumeCompletionPct } from './ResumeCard';
import { TemplatePreviewModal } from '../templates/TemplatePreviewModal';
import { useResumeStore } from '../../../stores/useResumeStore';
import { getCurrentUserId, loadResumeLocally } from '../../../services/resumeService';
import { triggerPdfExport } from '../../../utils/pdfExport';

const SORT_OPTIONS = [
  { id: 'updated', label: 'Last Updated' },
  { id: 'title', label: 'Title (A-Z)' },
  { id: 'completion', label: 'Completion' },
  { id: 'ats', label: 'ATS Estimate' },
];

export const ResumeDashboardView = ({
  onOpenImportModal,
  onOpenUploadModal,
  onOpenStartModal,
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('updated');
  const [previewResume, setPreviewResume] = useState(null);

  const catalog = useResumeStore((state) => state.catalog || []);
  const currentResume = useResumeStore((state) => state.resume);
  const setViewMode = useResumeStore((state) => state.setViewMode);
  const createNewResume = useResumeStore((state) => state.createNewResume);
  const switchResume = useResumeStore((state) => state.switchResume);
  const applyTemplate = useResumeStore((state) => state.applyTemplate);
  const duplicateResume = useResumeStore((state) => state.duplicateResume);
  const deleteResume = useResumeStore((state) => state.deleteResume);
  const renameResume = useResumeStore((state) => state.renameResume);
  const cleanupEmptyDrafts = useResumeStore((state) => state.cleanupEmptyDrafts);
  const clearAllDrafts = useResumeStore((state) => state.clearAllDrafts);

  // Auto-clean unbuilt redundant drafts silently in the background
  useEffect(() => {
    cleanupEmptyDrafts();
  }, [cleanupEmptyDrafts]);

  // STRICT FILTER: Display active resumes built, imported, or saved by the user, hydrated with full local body
  const displayResumes = useMemo(() => {
    const userId = getCurrentUserId();
    return catalog
      .filter((item) => Boolean(item.isImported || item.isSavedByUser))
      .map((item) => {
        if (item.id === currentResume?.id) return currentResume;
        const fullLocal = loadResumeLocally(userId, item.id);
        if (fullLocal) return fullLocal;
        return {
          ...item,
          personal: item.personal || {},
          design: item.design || { template: item.template || 'modern' },
        };
      });
  }, [catalog, currentResume]);

  const unbuiltCount = catalog.filter((c) => !c.isImported && !c.isSavedByUser).length;

  const filteredResumes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = displayResumes.filter((r) => {
      if (!query) return true;
      const titleMatch = (r.title || '').toLowerCase().includes(query);
      const roleMatch = (r.personal?.headline || '').toLowerCase().includes(query);
      const nameMatch = (r.personal?.fullName || '').toLowerCase().includes(query);
      const tplMatch = (r.design?.template || '').toLowerCase().includes(query);
      return titleMatch || roleMatch || nameMatch || tplMatch;
    });

    const sorted = [...list];
    if (sortBy === 'title') {
      sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'completion') {
      sorted.sort((a, b) => getResumeCompletionPct(b) - getResumeCompletionPct(a));
    } else if (sortBy === 'ats') {
      sorted.sort((a, b) => getResumeAtsScore(b) - getResumeAtsScore(a));
    } else {
      sorted.sort((a, b) => {
        const ta = a.lastUpdated ? new Date(a.lastUpdated).getTime() : 0;
        const tb = b.lastUpdated ? new Date(b.lastUpdated).getTime() : 0;
        return tb - ta;
      });
    }
    return sorted;
  }, [displayResumes, searchQuery, sortBy]);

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
    <div className="w-full max-w-[1380px] mx-auto px-2 sm:px-4 lg:px-6 space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. Back Navigation & Top Page Header */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            setViewMode('landing');
            navigate('/app/career/resume-builder');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to Overview</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-[#5064F5] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-tight">
                My Resumes
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B5CA] mt-0.5">
                Create, manage, and optimize your resumes with AI for better job matches.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:flex-wrap w-full lg:w-auto">
            <button
              type="button"
              onClick={handleCreateNew}
              className="col-span-2 sm:col-span-1 h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs sm:text-[13px] font-semibold shadow-[0_6px_18px_rgba(80,100,245,0.28)] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Resume</span>
            </button>

            {onOpenUploadModal && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="h-10 inline-flex items-center justify-center gap-2 px-3 sm:px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:bg-slate-50 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-[13px] font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <FileUp className="w-4 h-4 text-[#64748B] dark:text-[#A8B5CA] shrink-0" />
                <span className="truncate">Upload Resume</span>
              </button>
            )}

            {onOpenImportModal && (
              <button
                type="button"
                onClick={onOpenImportModal}
                className="h-10 inline-flex items-center justify-center gap-2 px-3 sm:px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:bg-slate-50 dark:hover:bg-[#222E45] text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-[13px] font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-[#64748B] dark:text-[#A8B5CA] shrink-0" />
                <span className="truncate">Import Profile</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Search Bar, Resume Count & Sort Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-[#DCE3EE]/70 dark:border-[#303C50]/70">
        <div className="relative flex-1 max-w-md pt-3 sm:pt-2">
          <Search className="w-4 h-4 text-[#64748B] dark:text-[#A8B5CA] absolute left-3.5 top-[calc(50%+4px)] -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search resumes"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resumes..."
            className="w-full pl-10 pr-3 h-10 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#A8B5CA] focus:outline-none focus:ring-2 focus:ring-[#5064F5]/25 focus:border-[#5064F5] transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap sm:pt-2">
          {unbuiltCount > 0 && (
            <button
              type="button"
              onClick={clearAllDrafts}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-medium transition-colors cursor-pointer"
              title="Remove unbuilt empty draft resumes"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Delete Drafts ({unbuiltCount})</span>
            </button>
          )}

          <span className="text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] whitespace-nowrap">
            {filteredResumes.length} {filteredResumes.length === 1 ? 'resume' : 'resumes'}
          </span>

          <div className="relative inline-flex items-center">
            <ArrowDownUp className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute left-3 pointer-events-none" />
            <select
              aria-label="Sort resumes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-10 pl-8 pr-8 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:bg-slate-50 dark:hover:bg-[#222E45] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] appearance-none focus:outline-none focus:ring-2 focus:ring-[#5064F5]/25 focus:border-[#5064F5] cursor-pointer transition-colors"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute right-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. Four-Column Desktop Resumes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
        {/* New Resume Dashed Card */}
        <button
          type="button"
          onClick={handleCreateNew}
          className="h-full min-h-[176px] sm:min-h-[248px] rounded-[16px] border-2 border-dashed border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/70 bg-white/75 dark:bg-[#161D2E]/55 hover:bg-[#5064F5]/[0.04] p-5 sm:p-6 flex flex-col items-center justify-center gap-3 text-center transition-all duration-200 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-[#5064F5]/15 border border-[#5064F5]/25 text-[#5064F5] flex items-center justify-center group-hover:scale-105 group-hover:bg-[#5064F5] group-hover:text-white transition-all duration-200">
            <Plus className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-[200px]">
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#5064F5] transition-colors">
              New Resume
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] leading-relaxed">
              Start from scratch with AI guidance and professional templates.
            </p>
          </div>
        </button>

        {filteredResumes.map((res) => (
          <ResumeCard
            key={res.id}
            resume={res}
            isActive={res.id === currentResume?.id}
            onOpen={() => {
              switchResume(res.id);
              setViewMode('editor');
              navigate('/app/career/resume-builder/edit');
            }}
            onPreview={() => setPreviewResume(res)}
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

      {/* Empty Search Match Notice */}
      {filteredResumes.length === 0 && searchQuery.trim().length > 0 && (
        <div className="rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            No resumes matched &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs font-semibold text-[#5064F5] hover:underline cursor-pointer"
          >
            Clear search filter
          </button>
        </div>
      )}

      {/* Full A4 Preview Modal for Saved Resumes */}
      <TemplatePreviewModal
        isOpen={!!previewResume}
        onClose={() => setPreviewResume(null)}
        templateId={previewResume?.design?.template || 'modern'}
        accentColor={previewResume?.design?.accentColor}
        customResume={previewResume}
        template={{
          id: previewResume?.design?.template || 'modern',
          name: previewResume?.title || 'Saved Resume',
        }}
        onApply={(tplId, color, customDesign) => {
          if (previewResume?.id) {
            switchResume(previewResume.id);
            applyTemplate(tplId, color, customDesign);
          }
          setViewMode('editor');
          navigate('/app/career/resume-builder/edit');
        }}
      />
    </div>
  );
};
