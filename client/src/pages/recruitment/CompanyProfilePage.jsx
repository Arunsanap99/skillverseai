import { useActiveJobs } from '../../hooks/useActiveJobs';
import { checkedAt, employerLink, resolveApplyTarget, salaryLabel } from '../../components/recruitment/jobDisplay';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  RefreshCw,
  Search,
  Share2,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { CompanyAvatar, getDeterministicBrandColor } from '../../components/recruitment/CompanyAvatar';
import { SyncCompanyJobsModal } from '../../components/recruitment/SyncCompanyJobsModal';
import { LiveTerminalModal } from '../../components/recruitment/LiveTerminalModal';
import { CompanyResearchModal } from '../../components/recruitment/CompanyResearchModal';
import { recruitmentService } from '../../services/recruitmentService';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from 'sonner';

function formatRelativeDate(dateStr) {
  if (!dateStr) return 'Recently';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Today';
  const days = Math.floor(diffMs / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export default function CompanyProfilePage() {
  const { companyId } = useParams();
  const { user } = useAuthStore();
  const isAdmin = Boolean(user?.role === 'admin' || user?.admin === true);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [company, setCompany] = useState(null);
  const [listings, setJobs] = useState([]);
  const jobs = useActiveJobs(listings);
  const [savedIds, setSavedIds] = useState(() => recruitmentService.getSavedJobIds());
  const [activeTab, setActiveTab] = useState('jobs');
  const [search, setSearch] = useState('');
  const [workMode, setWorkMode] = useState('all');
  const [category, setCategory] = useState('all');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [activeScan, setActiveScan] = useState(null);
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [showResearchModal, setShowResearchModal] = useState(false);

  const loadCompany = useCallback(async () => {
    setLoading(true);
    try {
      const res = await recruitmentService.getCompanyById(companyId);
      setCompany(res.company);
      setJobs(res.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const categories = useMemo(() => {
    const set = new Set(jobs.map((j) => j.category).filter(Boolean));
    return Array.from(set);
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (workMode !== 'all' && String(j.workMode || '').toLowerCase() !== workMode) return false;
      if (category !== 'all' && String(j.category || '').toLowerCase() !== category.toLowerCase()) return false;
      if (q && !`${j.title} ${j.location} ${(j.skills || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [jobs, search, workMode, category]);

  const allSelected = filteredJobs.length > 0 && filteredJobs.every((j) => selectedIds.has(j.jobId || j.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredJobs.map((j) => j.jobId || j.id)));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSave = async (job) => {
    const res = await recruitmentService.toggleSaveJob(job);
    setSavedIds(new Set(res.items.map((j) => j.jobId || j.id)));
    toast.success(res.saved ? 'Job saved' : 'Removed from saved jobs');
  };

  const handleStartSyncScrape = async (opts) => {
    if (!company || !isAdmin) {
      toast.info('Job scanning is restricted to administrators.');
      return;
    }
    setSyncing(true);
    try {
      const scan = await recruitmentService.triggerScan({
        mode: 'company',
        companyId: company.companyId || companyId,
        ...opts,
      });
      setShowSyncModal(false);
      setActiveScan(scan);
      setShowTerminalModal(true);
      toast.success(`Started scrape for ${company.name}`);
      await loadCompany();
    } catch (err) {
      toast.error(err?.message || 'Failed to sync jobs');
    } finally {
      setSyncing(false);
    }
  };

  const handleShareJob = (job) => {
    const url = employerLink(job.directApplyUrl) || window.location.href;
    const text = `${job.title} at ${company?.name || job.companyName} — ${url}`;
    if (navigator.share) {
      navigator.share({ title: job.title, text, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success('Application link copied');
    }
  };

  const accent = company?.primaryColor || getDeterministicBrandColor(company?.name || companyId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/recruitment/companies"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Companies Directory
        </Link>
        <RecruitmentNavTabs />
      </div>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading company profile...</Card>
      ) : !company ? (
        <Card className="p-8 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">Company not found</h3>
          <Link to="/app/recruitment/companies">
            <Button size="sm" variant="outline">Browse Companies</Button>
          </Link>
        </Card>
      ) : (
        <>
          {/* Header Card */}
          <Card className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <CompanyAvatar
                name={company.name}
                logoUrl={company.logoUrl}
                primaryColor={accent}
                size="lg"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F6FC] truncate">
                    {company.name}
                  </h1>
                  <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 text-[11px] capitalize">
                    {company.atsProvider || 'Scraped Career Board'}
                  </Badge>
                </div>
                <p className="text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400 mt-1">
                  {jobs.length} Open {jobs.length === 1 ? 'Role' : 'Roles'}
                  {company.country ? ` · ${company.country}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowResearchModal(true)}
                className="gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                Research Company
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={loadCompany}
                className="gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
              {employerLink(company.careersUrl || company.careerUrl) && (
                <a href={employerLink(company.careersUrl || company.careerUrl)} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="gap-1.5">
                    Official Careers <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </a>
              )}
            </div>
          </Card>

          {/* Tabs */}
          <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#24324E]">
            <button
              type="button"
              onClick={() => setActiveTab('jobs')}
              className={`pb-2.5 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'jobs'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Briefcase className="w-4 h-4" /> Open Jobs ({filteredJobs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('problems')}
              className={`pb-2.5 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'problems'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Code2 className="w-4 h-4" /> Interview Problems (0)
            </button>
          </div>

          {activeTab === 'problems' ? (
            <Card className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No company-specific coding problems indexed for {company.name} yet.
              </p>
              <Link to="/app/coding">
                <Button size="sm" variant="outline">Practice Coding DSA</Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {/* Filter Bar */}
              <Card className="p-3 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search roles or skills..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 dark:bg-[#101729] border border-slate-200 dark:border-[#24324E] text-sm text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#101729] border border-slate-200 dark:border-[#24324E] text-xs sm:text-sm text-slate-800 dark:text-slate-200"
                >
                  <option value="all">Work Mode: All</option>
                  <option value="remote">Work Mode: Remote</option>
                  <option value="hybrid">Work Mode: Hybrid</option>
                  <option value="onsite">Work Mode: Onsite</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#101729] border border-slate-200 dark:border-[#24324E] text-xs sm:text-sm text-slate-800 dark:text-slate-200"
                >
                  <option value="all">Category: All</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </Card>

              {/* Select All Bar */}
              {filteredJobs.length > 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 dark:border-slate-600"
                    />
                    <span>Select all on this page ({filteredJobs.length})</span>
                  </label>
                  {selectedIds.size > 0 && (
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      {selectedIds.size} selected
                    </span>
                  )}
                </div>
              )}

              {/* Job List Rows */}
              {filteredJobs.length === 0 ? (
                <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No open roles match your current filters for {company.name}.
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {filteredJobs.map((job) => {
                    const id = job.jobId || job.id;
                    const isSaved = savedIds.has(id);
                    const isChecked = selectedIds.has(id);
                    return (
                      <Card
                        key={id}
                        className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-500/40 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOne(id)}
                            aria-label={`Select ${job.title}`}
                            className="mt-2 rounded border-slate-300 dark:border-slate-600 shrink-0"
                          />
                          <div className="relative shrink-0">
                            <CompanyAvatar
                              name={company.name}
                              logoUrl={company.logoUrl}
                              primaryColor={accent}
                              size="md"
                            />
                            {company.verified && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 bg-white dark:bg-[#11182B] rounded-full absolute -bottom-1 -right-1" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link
                                to={`/app/recruitment/jobs/${encodeURIComponent(id)}`}
                                className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[#F4F6FC] hover:text-blue-600 dark:hover:text-blue-400 truncate"
                              >
                                {job.title}
                              </Link>
                              {job.category && (
                                <Badge variant="outline" className="text-[11px] capitalize">
                                  {job.category}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {[
                                job.employmentType,
                                'Pay · ' + salaryLabel(job),
                                checkedAt(job) && 'Last seen ' + checkedAt(job),
                                job.location || job.workMode,
                                job.postedAt && `Posted ${formatRelativeDate(job.postedAt)}`,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                            {Array.isArray(job.skills) && job.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {job.skills.slice(0, 5).map((skill) => (
                                  <span
                                    key={skill}
                                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#151E35] text-[11px] text-slate-600 dark:text-slate-300"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap pl-7 lg:pl-0">
                          <Link to={`/app/recruitment/jobs/${encodeURIComponent(id)}`}>
                            <Button size="sm" variant="outline" className="h-8 text-xs">
                              View Details
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleShareJob(job)}
                            aria-label="Share job"
                            className="h-8 w-8 p-0 text-emerald-600 dark:text-emerald-400"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleSave(job)}
                            aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
                            className={`h-8 w-8 p-0 ${isSaved ? 'text-indigo-600 dark:text-indigo-400 border-indigo-500/40' : ''}`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                          </Button>
                          {(() => {
                            const target = resolveApplyTarget(job);
                            if (!target.url) {
                              return (
                                <Button size="sm" variant="outline" disabled className="h-8 text-xs opacity-70 cursor-not-allowed">
                                  Unavailable
                                </Button>
                              );
                            }
                            return (
                              <a
                                href={target.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={target.isDirect ? 'Apply on official employer site' : 'Open original job listing'}
                              >
                                <Button size="sm" className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                                  Apply Now <ExternalLink className="w-3 h-3" />
                                </Button>
                              </a>
                            );
                          })()}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
      <SyncCompanyJobsModal
        isOpen={showSyncModal}
        company={company}
        onClose={() => setShowSyncModal(false)}
        onStart={handleStartSyncScrape}
      />

      <CompanyResearchModal
        open={showResearchModal}
        companyId={company?.companyId || companyId}
        companyName={company?.name || ''}
        onClose={() => setShowResearchModal(false)}
      />

      <LiveTerminalModal
        isOpen={showTerminalModal}
        scan={activeScan}
        onClose={() => {
          setShowTerminalModal(false);
          loadCompany();
        }}
      />
    </div>
  );
}
