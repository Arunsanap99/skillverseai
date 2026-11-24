import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { useStudentProfileStore } from '../stores/useStudentProfileStore';
import { toast } from 'sonner';
import {
  Briefcase,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Building2,
  MapPin,
  TrendingUp,
  Sparkles,
  ExternalLink,
  Clock,
  ArrowRight,
  Check,
  Send,
  SlidersHorizontal,
} from 'lucide-react';

const INITIAL_JOBS = [
  {
    id: 'job-1',
    title: 'Frontend Engineer (React / Next.js)',
    company: 'Stripe',
    companyLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop',
    location: 'Bengaluru (Hybrid)',
    type: 'Full-Time',
    ctc: '₹22 - 28 LPA',
    postedDaysAgo: 2,
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'TypeScript', 'Next.js'],
    description: 'Build mission-critical dashboard interfaces and high-performance financial checkout workflows.',
    matchScore: 94,
    missingSkills: ['Next.js'],
    verifiedMatches: ['React', 'JavaScript', 'Tailwind CSS', 'TypeScript'],
  },
  {
    id: 'job-2',
    title: 'Software Development Engineer I (Backend)',
    company: 'Razorpay',
    companyLogo: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=100&h=100&fit=crop',
    location: 'Bengaluru / Remote',
    type: 'Full-Time',
    ctc: '₹18 - 24 LPA',
    postedDaysAgo: 1,
    requiredSkills: ['Node.js', 'Express', 'PostgreSQL', 'Docker', 'Redis'],
    description: 'Scale payment gateway gateways processing 10,000+ transactions per second with 99.999% uptime.',
    matchScore: 88,
    missingSkills: ['Docker', 'Redis'],
    verifiedMatches: ['Node.js', 'Express', 'PostgreSQL'],
  },
  {
    id: 'job-3',
    title: 'Full Stack Engineer Intern',
    company: 'Swiggy',
    companyLogo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&h=100&fit=crop',
    location: 'Bengaluru / Hyderabad',
    type: 'Internship',
    ctc: '₹60,000 / month',
    postedDaysAgo: 3,
    requiredSkills: ['React', 'Node.js', 'MongoDB', 'REST APIs'],
    description: 'Join the Consumer App core team building ultra-fast order tracking and recommendation feeds.',
    matchScore: 96,
    missingSkills: [],
    verifiedMatches: ['React', 'Node.js', 'MongoDB', 'REST APIs'],
  },
  {
    id: 'job-4',
    title: 'AI Platform Engineer',
    company: 'Postman',
    companyLogo: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100&h=100&fit=crop',
    location: 'Remote (India)',
    type: 'Full-Time',
    ctc: '₹26 - 32 LPA',
    postedDaysAgo: 4,
    requiredSkills: ['Python', 'TypeScript', 'FastAPI', 'LangChain', 'Vector DBs'],
    description: 'Engineer developer-first AI tooling, agentic API discovery, and autonomous test suite generators.',
    matchScore: 78,
    missingSkills: ['LangChain', 'Vector DBs'],
    verifiedMatches: ['Python', 'TypeScript', 'FastAPI'],
  },
  {
    id: 'job-5',
    title: 'Cloud DevOps & Systems Associate',
    company: 'CRED',
    companyLogo: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=100&h=100&fit=crop',
    location: 'Bengaluru',
    type: 'Full-Time',
    ctc: '₹20 - 26 LPA',
    postedDaysAgo: 5,
    requiredSkills: ['Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Linux'],
    description: 'Maintain zero-downtime microservice clusters on AWS EKS and automate delivery pipelines.',
    matchScore: 72,
    missingSkills: ['Kubernetes', 'Terraform'],
    verifiedMatches: ['AWS', 'CI/CD', 'Linux'],
  },
];

const INITIAL_APPLICATIONS = [
  {
    id: 'app-1',
    jobId: 'job-3',
    title: 'Full Stack Engineer Intern',
    company: 'Swiggy',
    appliedDate: '2026-11-10',
    status: 'Interview Scheduled',
    statusStep: 3,
    ctc: '₹60,000 / month',
    matchScore: 96,
    nextAction: 'Technical Round 1 on Nov 18, 2026',
  },
  {
    id: 'app-2',
    jobId: 'job-1',
    title: 'Frontend Engineer (React / Next.js)',
    company: 'Stripe',
    appliedDate: '2026-11-12',
    status: 'Under Review',
    statusStep: 2,
    ctc: '₹22 - 28 LPA',
    matchScore: 94,
    nextAction: 'Recruiter resume evaluation in progress',
  },
];

export const JobMatchingPage = () => {
  const { profile } = useStudentProfileStore();
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'applications'
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [minMatch, setMinMatch] = useState(0);
  const [appliedJobs, setAppliedJobs] = useState(INITIAL_APPLICATIONS);
  const [selectedJobForModal, setSelectedJobForModal] = useState(null);

  // Filtered jobs calculation
  const filteredJobs = useMemo(() => {
    return INITIAL_JOBS.filter((job) => {
      const matchesSearch =
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = typeFilter === 'all' || job.type.toLowerCase() === typeFilter.toLowerCase();
      const matchesScore = job.matchScore >= minMatch;

      return matchesSearch && matchesType && matchesScore;
    });
  }, [searchQuery, typeFilter, minMatch]);

  const handleApply = (job) => {
    const isAlreadyApplied = appliedJobs.some((a) => a.jobId === job.id);
    if (isAlreadyApplied) {
      toast.info(`You have already applied for ${job.title} at ${job.company}`);
      return;
    }

    const newApp = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      title: job.title,
      company: job.company,
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'Applied',
      statusStep: 1,
      ctc: job.ctc,
      matchScore: job.matchScore,
      nextAction: 'Application submitted to recruitment portal',
    };

    setAppliedJobs([newApp, ...appliedJobs]);
    setSelectedJobForModal(null);
    toast.success(`Application submitted to ${job.company}!`);
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="Job Matching Intelligence"
        subtitle="Opportunities matched deterministically against your verified skill portfolio and DSA benchmarks."
      >
        <div className="flex items-center gap-2">
          <Badge variant="brand" size="md">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-400" />
            AI Matched
          </Badge>
        </div>
      </PageHeader>

      {/* Overview Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-app-muted text-xs mb-1">
            <span>Available Roles</span>
            <Briefcase className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-app-text">{INITIAL_JOBS.length}</div>
          <span className="text-[11px] text-emerald-400">Targeting {profile?.careerPreferences?.targetRole || 'Software Engineering'}</span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-app-muted text-xs mb-1">
            <span>High Matches (85%+)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            {INITIAL_JOBS.filter((j) => j.matchScore >= 85).length}
          </div>
          <span className="text-[11px] text-app-muted">Direct competency alignment</span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-app-muted text-xs mb-1">
            <span>Active Applications</span>
            <Send className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-app-text">{appliedJobs.length}</div>
          <span className="text-[11px] text-indigo-400">In recruitment pipeline</span>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-app-muted text-xs mb-1">
            <span>Avg Match Index</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-app-text">88.4%</div>
          <span className="text-[11px] text-emerald-400">Verified theoretical & practical</span>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-app-border pb-3">
        <Button
          variant={activeTab === 'explore' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('explore')}
        >
          <Search className="w-4 h-4 mr-1.5" />
          Explore Opportunities ({filteredJobs.length})
        </Button>
        <Button
          variant={activeTab === 'applications' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('applications')}
        >
          <Briefcase className="w-4 h-4 mr-1.5" />
          My Applications ({appliedJobs.length})
        </Button>
      </div>

      {/* TAB 1: Explore Opportunities */}
      {activeTab === 'explore' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-6">
                <Input
                  placeholder="Search by role, company, or technology..."
                  leftIcon={<Search className="w-4 h-4" />}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full bg-app-navbar border border-app-border rounded-lg px-3 py-2 text-sm text-app-text focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Job Types</option>
                  <option value="full-time">Full-Time</option>
                  <option value="internship">Internship</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={minMatch}
                  onChange={(e) => setMinMatch(Number(e.target.value))}
                  className="w-full bg-app-navbar border border-app-border rounded-lg px-3 py-2 text-sm text-app-text focus:outline-none focus:border-emerald-500"
                >
                  <option value="0">Any Match %</option>
                  <option value="75">75%+ Match</option>
                  <option value="85">85%+ High Match</option>
                  <option value="90">90%+ Elite Match</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Jobs List */}
          <div className="grid grid-cols-1 gap-4">
            {filteredJobs.length === 0 ? (
              <Card className="p-12 text-center">
                <Briefcase className="w-12 h-12 text-app-muted mx-auto mb-3 opacity-50" />
                <h4 className="text-base font-semibold text-app-text">No matching roles found</h4>
                <p className="text-xs text-app-muted mt-1">Try relaxing your search terms or minimum match threshold.</p>
              </Card>
            ) : (
              filteredJobs.map((job) => {
                const isApplied = appliedJobs.some((a) => a.jobId === job.id);
                return (
                  <Card key={job.id} hover className="p-5 sm:p-6 transition-all">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Left: Info */}
                      <div className="space-y-2.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-app-text hover:text-emerald-400 transition-colors">
                            {job.title}
                          </h3>
                          <Badge variant={job.matchScore >= 90 ? 'brand' : 'secondary'} size="sm">
                            {job.matchScore}% Match
                          </Badge>
                          <Badge variant="outline" size="sm">
                            {job.type}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-app-muted">
                          <span className="flex items-center gap-1 font-medium text-app-text">
                            <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                            {job.company}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1 font-semibold text-emerald-400">
                            {job.ctc}
                          </span>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3.5 h-3.5" />
                            {job.postedDaysAgo}d ago
                          </span>
                        </div>

                        <p className="text-xs text-app-muted line-clamp-2 leading-relaxed">
                          {job.description}
                        </p>

                        {/* Skill Badges */}
                        <div className="pt-2 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-app-muted mr-1">Skills:</span>
                          {job.verifiedMatches.map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium"
                            >
                              <Check className="w-3 h-3 text-emerald-400" />
                              {skill}
                            </span>
                          ))}
                          {job.missingSkills.map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium"
                            >
                              <AlertCircle className="w-3 h-3 text-amber-400" />
                              Missing: {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-app-border">
                        <div className="text-right hidden lg:block">
                          <div className="text-xs text-app-muted">Match Rating</div>
                          <div className="text-xl font-bold text-emerald-400">{job.matchScore}/100</div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isApplied ? (
                            <Button variant="secondary" size="sm" disabled>
                              <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-400" />
                              Applied
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setSelectedJobForModal(job)}
                            >
                              Quick Apply
                              <ArrowRight className="w-4 h-4 ml-1" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: My Applications */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          {appliedJobs.length === 0 ? (
            <Card className="p-12 text-center">
              <Briefcase className="w-12 h-12 text-app-muted mx-auto mb-3 opacity-50" />
              <h4 className="text-base font-semibold text-app-text">No job applications submitted yet</h4>
              <p className="text-xs text-app-muted mt-1">Browse open opportunities and apply with your verified portfolio.</p>
              <Button variant="primary" size="sm" className="mt-4" onClick={() => setActiveTab('explore')}>
                Explore Jobs
              </Button>
            </Card>
          ) : (
            appliedJobs.map((app) => (
              <Card key={app.id} className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-app-text">{app.title}</h4>
                      <Badge variant="brand" size="sm">
                        {app.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-app-muted mt-1">
                      <span className="font-medium text-app-text">{app.company}</span>
                      <span>Applied on {app.appliedDate}</span>
                      <span className="text-emerald-400 font-semibold">{app.ctc}</span>
                    </div>
                    <p className="text-xs text-indigo-400 mt-2 flex items-center gap-1 font-medium">
                      <Sparkles className="w-3.5 h-3.5" />
                      Next Step: {app.nextAction}
                    </p>
                  </div>

                  {/* Stepper Status */}
                  <div className="flex items-center gap-1 shrink-0 text-xs text-app-muted">
                    <span className={`px-2 py-1 rounded ${app.statusStep >= 1 ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'bg-slate-800'}`}>
                      Applied
                    </span>
                    <span>→</span>
                    <span className={`px-2 py-1 rounded ${app.statusStep >= 2 ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'bg-slate-800'}`}>
                      Review
                    </span>
                    <span>→</span>
                    <span className={`px-2 py-1 rounded ${app.statusStep >= 3 ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'bg-slate-800'}`}>
                      Interview
                    </span>
                    <span>→</span>
                    <span className={`px-2 py-1 rounded ${app.statusStep >= 4 ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'bg-slate-800'}`}>
                      Offer
                    </span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Quick Apply Confirmation Modal */}
      {selectedJobForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <Card className="w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-app-border pb-3">
              <div>
                <h3 className="text-lg font-bold text-app-text">Submit Application</h3>
                <p className="text-xs text-app-muted">{selectedJobForModal.title} at {selectedJobForModal.company}</p>
              </div>
              <button
                onClick={() => setSelectedJobForModal(null)}
                className="text-app-muted hover:text-app-text text-sm p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-app-navbar rounded-xl border border-app-border space-y-1.5">
                <span className="font-semibold text-app-text">Attached Candidate Profile:</span>
                <div className="text-app-muted">Name: {profile?.name || 'Student Candidate'}</div>
                <div className="text-app-muted">Verified Match Index: <span className="text-emerald-400 font-bold">{selectedJobForModal.matchScore}%</span></div>
                <div className="text-app-muted">Compensation Bracket: {selectedJobForModal.ctc}</div>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs">
                ✓ Verified credentials, completed projects, and DSA contest metrics will be securely shared with the recruiter.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setSelectedJobForModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleApply(selectedJobForModal)}>
                <Send className="w-3.5 h-3.5 mr-1" />
                Confirm & Submit
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default JobMatchingPage;

