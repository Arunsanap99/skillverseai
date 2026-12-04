import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { JobCard } from '../../components/recruitment/JobCard';
import { CompanyCard } from '../../components/recruitment/CompanyCard';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const QUICK_CATEGORIES = [
  { label: 'Fresher Jobs', to: '/app/recruitment/fresher', icon: GraduationCap },
  { label: 'Internships', to: '/app/recruitment/internships', icon: Sparkles },
  { label: 'Remote Jobs', to: '/app/recruitment/remote', icon: Globe },
  { label: 'Experienced', to: '/app/recruitment/experienced', icon: TrendingUp },
  { label: 'A–Z Companies', to: '/app/recruitment/companies', icon: Building2 },
];

export default function RecruitmentOverviewPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState('');
  const [skill, setSkill] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState({
    stats: { totalJobs: 0, activeJobs: 0, totalCompanies: 0, newJobsToday: 0 },
    recentJobs: [],
    hiringCompanies: [],
    recommendedJobs: [],
    offline: false,
  });
  const [savedIds, setSavedIds] = useState(() => recruitmentService.getSavedJobIds());

  const loadData = async () => {
    setLoading(true);
    const data = await recruitmentService.getOverview();
    setOverview(data);
    setSavedIds(recruitmentService.getSavedJobIds());
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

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

  const { stats, recentJobs = [], hiringCompanies = [], recommendedJobs = [] } = overview;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Recruitment Portal"
        description="Explore verified opportunities across India and global tech companies, powered by live ATS integrations."
        breadcrumbs={[{ label: 'Recruitment' }]}
        actions={
          <Button variant="outline" size="sm" onClick={loadData} className="gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      <RecruitmentNavTabs />

      {/* Clean Hero Search Section */}
      <Card variant="elevated" sheen className="p-5 sm:p-7 overflow-hidden">
        <div className="max-w-3xl mb-5">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F6FC]">
            Find your next role by title, company, skill, or location
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Direct career-page listings from Greenhouse, Lever, Ashby, Workable, SmartRecruiters, and Workday.
          </p>
        </div>

        <form onSubmit={handleHeroSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Job title or role..."
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company..."
              className="pl-9"
            />
          </div>
          <div className="relative">
            <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="Skill (React, Go...)"
              className="pl-9"
            />
          </div>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location..."
              className="pl-9"
            />
          </div>
          <Button type="submit" className="w-full gap-1.5">
            <span>Search Jobs</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-[#2A3752]">
          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.to}
                to={cat.to}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-[#23314D] dark:hover:bg-[#2D3E61] dark:text-slate-200 transition-colors"
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </Link>
            );
          })}
        </div>
      </Card>

      {/* Live Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Jobs', value: stats.activeJobs || 0 },
          { label: 'Hiring Companies', value: stats.totalCompanies || 0 },
          { label: 'New Jobs Today', value: stats.newJobsToday || 0 },
          { label: 'Total Indexed Jobs', value: stats.totalJobs || 0 },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-[#F4F6FC] mt-1">
              {Number(item.value).toLocaleString()}
            </p>
          </Card>
        ))}
      </div>

      {/* Empty / Setup State when database has no synced jobs yet */}
      {!loading && recentJobs.length === 0 && hiringCompanies.length === 0 && (
        <Card className="p-8 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-indigo-500 mx-auto" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F6FC]">
            No live jobs synced yet
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
            {overview.offline
              ? 'The recruitment API is currently offline. Start the backend server to query Firestore and live ATS feeds.'
              : 'Your recruitment database is connected and ready. Open the Recruitment Admin Panel to discover companies and run an ATS scan.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/app/recruitment/companies">
              <Button size="sm" variant="outline">Browse Companies A–Z</Button>
            </Link>
            <Button size="sm" onClick={loadData}>Refresh Feed</Button>
          </div>
        </Card>
      )}

      {/* Recently Added Jobs */}
      {recentJobs.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F6FC]">
              Recently Added Jobs
            </h3>
            <Link
              to="/app/recruitment/jobs"
              className="text-xs font-medium text-indigo-600 dark:text-[#748BFF] hover:underline inline-flex items-center gap-1"
            >
              View all jobs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {recentJobs.map((job) => (
              <JobCard
                key={job.jobId || job.id}
                job={job}
                isSaved={savedIds.has(job.jobId || job.id)}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        </section>
      )}

      {/* Hiring Companies */}
      {hiringCompanies.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F6FC]">
              Hiring Companies
            </h3>
            <Link
              to="/app/recruitment/companies"
              className="text-xs font-medium text-indigo-600 dark:text-[#748BFF] hover:underline inline-flex items-center gap-1"
            >
              A–Z Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {hiringCompanies.map((comp) => (
              <CompanyCard key={comp.companyId || comp.id} company={comp} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended Opportunities */}
      {recommendedJobs.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F6FC]">
              Recommended Opportunities
            </h3>
            <Link
              to="/app/recruitment/jobs"
              className="text-xs font-medium text-indigo-600 dark:text-[#748BFF] hover:underline inline-flex items-center gap-1"
            >
              Explore more <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {recommendedJobs.map((job) => (
              <JobCard
                key={job.jobId || job.id}
                job={job}
                isSaved={savedIds.has(job.jobId || job.id)}
                onToggleSave={handleToggleSave}
                matchScore={job.matchScore}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
