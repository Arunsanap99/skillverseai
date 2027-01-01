import { useActiveJobs } from '../../hooks/useActiveJobs';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Briefcase, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { JobFiltersBar } from '../../components/recruitment/JobFiltersBar';
import { JobCard } from '../../components/recruitment/JobCard';
import { recruitmentService } from '../../services/recruitmentService';
import { useSkillioCapabilities, registerScreenDataProvider, unregisterScreenDataProvider } from '../../services/skillioCapabilityRegistry';
import { toast } from 'sonner';

export default function ExploreJobsPage({
  title = 'Explore Jobs',
  description = 'Search and filter verified job openings across global companies and ATS career boards.',
  presetExperience = 'all',
  presetWorkMode = 'all',
  presetEmploymentType = 'all',
}) {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    q: searchParams.get('q') || '',
    company: searchParams.get('company') || '',
    skill: searchParams.get('skill') || '',
    location: searchParams.get('location') || '',
    experienceLevel: presetExperience,
    workMode: presetWorkMode,
    employmentType: presetEmploymentType,
    sort: 'pay_listed',
    page: 1,
    limit: 20,
  }));

  const [results, setState] = useState(() => {
    const cached = recruitmentService.peekCachedJobs({
      q: searchParams.get('q') || '',
      company: searchParams.get('company') || '',
      skill: searchParams.get('skill') || '',
      location: searchParams.get('location') || '',
      experienceLevel: presetExperience,
      workMode: presetWorkMode,
      employmentType: presetEmploymentType,
      sort: 'pay_listed',
      page: 1,
      limit: 20,
    });
    return cached
      ? { ...cached, loading: false }
      : { items: [], total: 0, page: 1, totalPages: 1, loading: true, offline: false };
  });
  const items = useActiveJobs(results.items);
  const state = { ...results, items, total: Math.max(0, results.total - results.items.length + items.length) };
  const [savedIds, setSavedIds] = useState(() => recruitmentService.getSavedJobIds());

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      experienceLevel: presetExperience,
      workMode: presetWorkMode,
      employmentType: presetEmploymentType,
      page: 1,
    }));
  }, [presetExperience, presetWorkMode, presetEmploymentType]);

  const request = useRef(null);
  const loadJobs = useCallback(async (background = false) => {
    if (background && request.current) return;
    const cached = !background ? recruitmentService.peekCachedJobs(filters) : null;
    if (cached) {
      setState({ ...cached, loading: false });
      background = true;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (!background) setState((s) => ({ ...s, loading: true }));
    const res = await recruitmentService.getJobs(filters, controller.signal);
    if (controller.signal.aborted) return;
    request.current = null;
    if (background && res.offline) {
      setState(s => ({ ...s, offline: true }));
      return;
    }
    setState({
      items: res.items,
      total: res.total,
      page: res.page,
      totalPages: res.totalPages,
      loading: false,
      offline: res.offline,
    });
  }, [filters]);

  useEffect(() => {
    // Skip stale intermediate render while preset filters sync on tab switch
    if (
      filters.experienceLevel !== presetExperience ||
      filters.workMode !== presetWorkMode ||
      filters.employmentType !== presetEmploymentType
    ) {
      return undefined;
    }
    const isTypingQuery = Boolean(filters.q || filters.company || filters.skill || filters.location);
    const delayMs = isTypingQuery ? 180 : 0;
    const t = delayMs > 0 ? setTimeout(loadJobs, delayMs) : null;
    if (delayMs === 0) void loadJobs();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadJobs(true);
    }, 60000);
    return () => {
      request.current?.abort();
      request.current = null;
      if (t) clearTimeout(t);
      clearInterval(interval);
    };
  }, [loadJobs, filters.experienceLevel, filters.workMode, filters.employmentType, filters.q, filters.company, filters.skill, filters.location, presetExperience, presetWorkMode, presetEmploymentType]);

  const handleReset = () => {
    setFilters({
      q: '',
      company: '',
      skill: '',
      location: '',
      experienceLevel: presetExperience,
      workMode: presetWorkMode,
      employmentType: presetEmploymentType,
      sort: 'pay_listed',
      page: 1,
      limit: 20,
    });
  };

  useSkillioCapabilities('recruitment_jobs', {
    searchJobs: ({ query, filters: f = {} }) => {
      setFilters((prev) => ({
        ...prev,
        ...(query !== undefined ? { q: query } : {}),
        ...(f.experience ? { experienceLevel: f.experience } : {}),
        ...(f.workMode ? { workMode: f.workMode } : {}),
        ...(f.employmentType ? { employmentType: f.employmentType } : {}),
        ...(f.location ? { location: f.location } : {}),
        page: 1,
      }));
      return true;
    },
    applyFilter: (f = {}) => {
      setFilters((prev) => ({
        ...prev,
        ...(f.experience ? { experienceLevel: f.experience } : {}),
        ...(f.workMode ? { workMode: f.workMode } : {}),
        ...(f.employmentType ? { employmentType: f.employmentType } : {}),
        page: 1,
      }));
      return true;
    },
    clearFilters: () => {
      handleReset();
      return true;
    },
  });

  useEffect(() => {
    registerScreenDataProvider('recruitment_jobs', () => ({
      totalJobs: state?.total || 0,
      visibleJobs: (state?.items || []).slice(0, 12).map((j) => ({
        id: j.jobId || j.id,
        title: j.title,
        company: j.companyName || j.company,
        location: j.location,
        workMode: j.workMode,
        experienceLevel: j.experienceLevel,
        employmentType: j.employmentType,
      })),
    }));
    return () => unregisterScreenDataProvider('recruitment_jobs');
  }, [state.items, state.total]);

  const handleToggleSave = async (job) => {
    const res = await recruitmentService.toggleSaveJob(job);
    setSavedIds(new Set(res.items.map((j) => j.jobId || j.id)));
    toast.success(res.saved ? 'Job saved' : 'Removed from saved jobs');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: 'Recruitment', path: '/app/recruitment' }, { label: title }]}
      />

      <RecruitmentNavTabs />

      <JobFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleReset}
        hideExperience={presetExperience !== 'all' || presetEmploymentType === 'internship'}
        hideWorkMode={presetWorkMode !== 'all'}
        hideEmploymentType={presetEmploymentType !== 'all'}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] tabular-nums text-app-muted pt-0.5">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {state.loading ? 'Loading opportunities...' : `${state.total.toLocaleString()} opportunities found`}
        </span>
        <div className="flex items-center gap-2.5">
          {state.offline && state.items.length > 0 && <span role="status">Offline · Last results</span>}
          <span className="text-xs">Page {state.page} of {Math.max(1, state.totalPages)}</span>
          <button type="button" onClick={() => loadJobs()} disabled={state.loading}
            title="Refresh listings" aria-label="Refresh listings"
            className="grid size-8 place-items-center rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-500 hover:text-indigo-600 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors focus-visible:outline-indigo-500 disabled:opacity-50">
            <RefreshCw className={`size-3.5 ${state.loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {state.loading && state.items.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 min-[1152px]:grid-cols-3 gap-4" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl border border-slate-200/80 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-slate-200/80 dark:bg-slate-700/50" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-3/4 rounded bg-slate-200/80 dark:bg-slate-700/50" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-200/70 dark:bg-slate-700/40" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-slate-200/60 dark:bg-slate-700/35" />
              <div className="h-3 w-2/3 rounded bg-slate-200/60 dark:bg-slate-700/35" />
              <div className="pt-2 flex gap-2">
                <div className="h-7 w-20 rounded-lg bg-slate-200/70 dark:bg-slate-700/40" />
                <div className="h-7 w-24 rounded-lg bg-slate-200/70 dark:bg-slate-700/40" />
              </div>
            </div>
          ))}
        </div>
      ) : !state.loading && state.items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Briefcase className="w-9 h-9 text-indigo-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
            No matching jobs found
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {state.offline
              ? 'Backend recruitment service is offline. Start the server or check your connection.'
              : 'Try clearing some filters or run a company scan in the Recruitment Admin Panel.'}
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <Button size="sm" variant="outline" onClick={handleReset}>
              Reset Filters
            </Button>
            <Link to="/app/recruitment/companies">
              <Button size="sm">Browse Companies</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:auto-rows-fr md:grid-cols-2 min-[1152px]:grid-cols-3 gap-4">
          {state.items.map((job) => (
            <JobCard
              key={job.jobId || job.id}
              job={job}
              isSaved={savedIds.has(job.jobId || job.id)}
              onToggleSave={handleToggleSave}
              matchScore={job.matchScore}
            />
          ))}
        </div>
      )}

      {state.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            size="sm"
            variant="outline"
            disabled={state.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
            className="gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </Button>
          <span className="text-xs font-medium px-3 text-slate-600 dark:text-slate-300">
            {state.page} / {state.totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={state.page >= state.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: Math.min(state.totalPages, f.page + 1) }))}
            className="gap-1"
          >
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
