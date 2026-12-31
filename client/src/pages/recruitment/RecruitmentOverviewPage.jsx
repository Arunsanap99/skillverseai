import { useActiveJobs } from '../../hooks/useActiveJobs';
import { salaryLabel as formatSalary, checkedAt, resolveApplyTarget } from '../../components/recruitment/jobDisplay';
import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Building2,
  Code2,
  MapPin,
  ArrowRight,
  Briefcase,
  Sparkles,
  GraduationCap,
  Globe,
  TrendingUp,
  RefreshCw,
  Bell,
  Plus,
  Zap,
  Bookmark,
  ExternalLink,
  Clock,
  Flame,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { CompanyAvatar } from '../../components/recruitment/CompanyAvatar';
import { CompanyCard } from '../../components/recruitment/CompanyCard';
import { LaptopSearchIllustration } from '../../components/job-matching/HeroIllustrations';
import { recruitmentService } from '../../services/recruitmentService';
import { useAuthSession } from '../../hooks/useAuthSession';
import { toast } from 'sonner';

const QUICK_CATEGORIES = [
  { label: 'Fresher Jobs', to: '/app/recruitment/fresher', icon: GraduationCap },
  { label: 'Internships', to: '/app/recruitment/internships', icon: Sparkles },
  { label: 'Remote Jobs', to: '/app/recruitment/remote', icon: Globe },
  { label: 'Experienced', to: '/app/recruitment/experienced', icon: TrendingUp },
  { label: 'A–Z Companies', to: '/app/recruitment/companies', icon: Building2 },
];

const formatRelativeTime = (value) => {
  if (!value) return 'Recently';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return 'Recently';
  const diffHrs = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 3600000));
  if (diffHrs < 1) return 'Just now';
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
};


export default function RecruitmentOverviewPage() {
  const navigate = useNavigate();
  const { isAdmin, isRecruiter } = useAuthSession();
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState('');
  const [skill, setSkill] = useState('');
  const [location, setLocation] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState({
    stats: { totalJobs: 0, activeJobs: 0, totalCompanies: 0, newJobsToday: 0 },
    recentJobs: [],
    hiringCompanies: [],
    recommendedJobs: [],
    offline: false,
  });
  const [savedIds, setSavedIds] = useState(() => recruitmentService.getSavedJobIds());

  const loadData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    const data = await recruitmentService.getOverview();
    setOverview(data);
    setSavedIds(recruitmentService.getSavedJobIds());
    if (!silent) setLoading(false);
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      if (!overview.offline) loadData({ silent: true });
    }, 30000);
    const onFocus = () => loadData({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [overview.offline]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (company.trim()) params.set('company', company.trim());
    if (skill.trim()) params.set('skill', skill.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/app/recruitment/jobs?${params.toString()}`);
  };

  const handleToggleSave = async (job) => {
    const res = await recruitmentService.toggleSaveJob(job);
    setSavedIds(new Set(res.items.map((j) => j.jobId || j.id)));
    toast.success(res.saved ? 'Job saved to your list' : 'Removed from saved jobs');
  };

  const { stats, recentJobs: listings = [], hiringCompanies: companies = [] } = overview;
  const recentJobs = useActiveJobs(listings);
  const featured = useActiveJobs(companies.map(company => company.featuredJob).filter(Boolean));
  const hiringCompanies = companies.map(company => {
    if (!company.featuredJob || featured.includes(company.featuredJob)) return company;
    return { ...company, featuredJob: null, activeJobs: company.activeJobs - 1 };
  }).filter(company => company.activeJobs > 0);

  const sortedJobs = useMemo(() => {
    const list = [...recentJobs];
    if (sortOrder === 'title') {
      return list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    }
    return list.sort(
      (a, b) => new Date(b.postedAt || b.firstSeenAt || 0).getTime() - new Date(a.postedAt || a.firstSeenAt || 0).getTime()
    );
  }, [recentJobs, sortOrder]);

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-4 pb-10">
      {/* Breadcrumb & Header */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#94A3B8]">
          <Link to="/app/dashboard" className="hover:text-indigo-500 transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-emerald-500 font-medium">Recruitment</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-[0_0_14px_rgba(59,130,246,0.35)] shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-[#F4F6FC] truncate">
                Global Recruitment Portal
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] truncate">
                Explore verified opportunities across India and global tech companies, powered by live ATS integrations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-slate-200 dark:border-[#24324E] bg-white/80 dark:bg-[#151E35] hover:border-indigo-500/50 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
            <Link to="/app/career/job-matching">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-indigo-500/35 bg-indigo-500/10 text-indigo-600 dark:text-[#8DA2FF] hover:bg-indigo-500/20 hover:border-indigo-400/60 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Job Match</span>
              </Button>
            </Link>
            <Link to="/app/career/job-matching">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-slate-200 dark:border-[#24324E] bg-white/80 dark:bg-[#151E35] hover:border-indigo-500/50 transition-all"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Job Alerts</span>
              </Button>
            </Link>
            {(isAdmin || isRecruiter) && (
              <Link to="/app/recruitment/admin?tab=jobs">
                <Button
                  size="sm"
                  className="h-9 px-4 gap-1.5 text-xs rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white border-0 shadow-[0_4px_14px_rgba(99,102,241,0.35)] transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Post a Job</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <RecruitmentNavTabs />

      {/* Gradient Hero Search Banner with Laptop Illustration */}
      <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-[#141D4B] via-[#1B225B] to-[#3B2682] p-5 sm:p-6 text-white shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5 items-center">
          <div className="space-y-4 min-w-0">
            <div>
              <h2 className="text-base sm:text-xl font-extrabold tracking-tight">
                Find your next role by title, company, skill, or location
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/80 mt-0.5">
                Direct career-page listings from Greenhouse, Lever, Ashby, Workable, SmartRecruiters &amp; Workday.
              </p>
            </div>

            <form onSubmit={handleHeroSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-indigo-200/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Job title or role..."
                  className="pl-8 h-10 rounded-xl bg-white/10 border-white/15 text-white placeholder:text-indigo-200/60 text-xs focus-visible:ring-indigo-400"
                />
              </div>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-indigo-200/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company..."
                  className="pl-8 h-10 rounded-xl bg-white/10 border-white/15 text-white placeholder:text-indigo-200/60 text-xs focus-visible:ring-indigo-400"
                />
              </div>
              <div className="relative">
                <Code2 className="w-3.5 h-3.5 text-indigo-200/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={skill}
                  onChange={(e) => setSkill(e.target.value)}
                  placeholder="Skill (React, Go...)"
                  className="pl-8 h-10 rounded-xl bg-white/10 border-white/15 text-white placeholder:text-indigo-200/60 text-xs focus-visible:ring-indigo-400"
                />
              </div>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-indigo-200/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location..."
                  className="pl-8 h-10 rounded-xl bg-white/10 border-white/15 text-white placeholder:text-indigo-200/60 text-xs focus-visible:ring-indigo-400"
                />
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full h-10 rounded-xl gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold border-0"
              >
                <span>Search Jobs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {QUICK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-indigo-200" />
                    {cat.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="hidden lg:flex justify-center">
            <LaptopSearchIllustration />
          </div>
        </div>
      </div>

      {/* 4 Live KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Active Jobs',
            value: Math.max(0, (stats.activeJobs || 0) - listings.length + recentJobs.length),
            icon: Briefcase,
            tone: 'bg-blue-500/15 text-blue-500 border-blue-500/25',
            to: '/app/recruitment/jobs',
          },
          {
            label: 'Hiring Companies',
            value: stats.totalCompanies || 0,
            icon: Building2,
            tone: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
            to: '/app/recruitment/companies',
          },
          {
            label: 'New Jobs Today',
            value: stats.newJobsToday || 0,
            icon: Zap,
            tone: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
            to: '/app/recruitment/fresher',
          },
          {
            label: 'Total Indexed Jobs',
            value: stats.totalJobs || 0,
            icon: Globe,
            tone: 'bg-purple-500/15 text-purple-500 border-purple-500/25',
            to: '/app/recruitment/jobs',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              variant="interactive"
              onClick={() => navigate(item.to)}
              className="p-4 rounded-2xl flex items-center gap-3.5"
            >
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-[#F4F6FC] leading-tight">
                  {Number(item.value).toLocaleString()}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-[#B4BFD6]">{item.label}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Latest Job Opportunities Horizontal Rows */}
      <Card className="p-4 sm:p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F6FC] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Latest Job Opportunities</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              Real-time jobs from top companies across India and worldwide.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort Latest Jobs"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium"
            >
              <option value="latest">Sort: Latest</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
            <Link
              to="/app/recruitment/jobs"
              className="text-xs font-semibold text-indigo-600 dark:text-[#748BFF] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-4 rounded-xl border border-slate-200 dark:border-[#24324E] animate-pulse flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 w-1/3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-[#1E2A47]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-[#1E2A47]" />
                    <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-[#1E2A47]" />
                  </div>
                </div>
                <div className="h-6 w-36 rounded bg-slate-200 dark:bg-[#1E2A47]" />
                <div className="h-8 w-28 rounded-lg bg-slate-200 dark:bg-[#1E2A47]" />
              </div>
            ))}
          </div>
        ) : sortedJobs.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Briefcase className="w-9 h-9 text-indigo-500 mx-auto" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">No live jobs synced yet</h4>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6] max-w-md mx-auto">
              {overview.offline
                ? 'The recruitment feed is unavailable. Try refreshing in a moment.'
                : 'Open Recruitment Admin to scan ATS boards or post a new job.'}
            </p>
            <Button size="sm" onClick={loadData}>
              Refresh Feed
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedJobs.map((job) => {
              const jobId = job.jobId || job.id;
              const skills = Array.isArray(job.skills) ? job.skills : [];
              const salary = formatSalary(job);
              const expLabel =
                job.experienceMin !== undefined && job.experienceMax !== undefined
                  ? `${job.experienceMin}–${job.experienceMax} yrs`
                  : job.experienceLevel || null;
              const isSaved = savedIds.has(jobId);

              return (
                <div
                  key={jobId}
                  className="p-3.5 sm:p-4 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#131C33] hover:border-indigo-500/50 transition-colors duration-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3.5 min-w-0 lg:w-[40%]">
                    <CompanyAvatar name={job.companyName || job.companyId} logoUrl={job.logoUrl} primaryColor={job.primaryColor} size="md" />
                    <div className="min-w-0 space-y-1">
                      <Link
                        to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
                        className="block text-sm font-semibold text-app-text hover:text-purple-primary break-words"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-[#B4BFD6] truncate flex items-center gap-1.5">
                        <span className="truncate">{job.companyName || job.companyId} · {job.location || 'Location not listed'}</span>
                        {job.companyVerified && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 shrink-0">
                            Verified
                          </span>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-medium pt-0.5">
                        {job.employmentType && (
                          <span className="px-2 py-0.5 rounded bg-white dark:bg-[#1A2540] border border-slate-200 dark:border-[#2A3B5C] capitalize">
                            {job.employmentType}
                          </span>
                        )}
                        {job.workMode && (
                          <span className="px-2 py-0.5 rounded bg-white dark:bg-[#1A2540] border border-slate-200 dark:border-[#2A3B5C] capitalize">
                            {job.workMode}
                          </span>
                        )}
                        {expLabel && (
                          <span className="px-2 py-0.5 rounded bg-white dark:bg-[#1A2540] border border-slate-200 dark:border-[#2A3B5C] capitalize">
                            {expLabel}
                          </span>
                        )}
                        {salary && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            Pay · {salary}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-app-muted">
                    {job.postedAt && <p>Posted {formatRelativeTime(job.postedAt)}</p>}
                    {checkedAt(job) && <p className="inline-flex items-center gap-1"><Clock className="size-3" /> Last seen {checkedAt(job)}</p>}
                  </div>

                  {/* Skill Pills / Category & Source Fallback */}
                  <div className="flex flex-wrap items-center gap-1.5 lg:w-[24%]">
                    {skills.length > 0 ? (
                      <>
                        {skills.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-[#1A2540] border border-slate-200 dark:border-[#2A3B5C] text-slate-700 dark:text-slate-200"
                          >
                            {sk}
                          </span>
                        ))}
                        {skills.length > 3 && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-indigo-500/10 text-indigo-500">
                            +{skills.length - 3}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        {job.category && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium capitalize bg-white dark:bg-[#1A2540] border border-slate-200 dark:border-[#2A3B5C] text-slate-600 dark:text-slate-300">
                            {job.category}
                          </span>
                        )}
                        {job.source && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium capitalize bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300">
                            {job.source}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Save & View & Apply */}
                  <div className="flex items-center gap-2 shrink-0 justify-end">
                    <button
                      type="button"
                      onClick={() => handleToggleSave(job)}
                      aria-label={`Save ${job.title}`}
                      className={`h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                        isSaved
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                          : 'border-slate-200 dark:border-[#24324E] text-slate-400 hover:text-indigo-500'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                    {(() => {
                      const target = resolveApplyTarget(job);
                      if (target.url) {
                        return (
                          <a
                            href={target.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={target.isDirect ? 'Apply on official employer site' : 'Open original job listing'}
                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white transition-all whitespace-nowrap"
                          >
                            <span>Apply Now</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        );
                      }
                      return (
                        <Link
                          to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#24324E] text-app-muted whitespace-nowrap"
                        >
                          <span>Unavailable</span>
                        </Link>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Hiring Companies */}
      {hiringCompanies.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC]">Hiring Companies</h3>
            <Link
              to="/app/recruitment/companies"
              className="text-xs font-medium text-indigo-600 dark:text-[#748BFF] hover:underline inline-flex items-center gap-1"
            >
              A–Z Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {hiringCompanies.map((comp) => (
              <CompanyCard key={comp.companyId || comp.id} company={comp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
