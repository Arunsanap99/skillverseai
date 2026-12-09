import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { CompanyAvatar } from '../components/recruitment/CompanyAvatar';
import { recruitmentService } from '../services/recruitmentService';
import { toast } from 'sonner';
import {
  Briefcase,
  Users,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  Clock,
  ChevronRight,
  Building2,
  MapPin,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Calendar,
  Award,
  X,
  Mail,
  FileText,
  Trash2,
  Send,
  Eye,
} from 'lucide-react';

const HIRING_STAGES = [
  'All Stages',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Offer Extended',
  'Rejected',
];

export const RecruiterPortalPage = () => {
  const [activeTab, setActiveTab] = useState('companies'); // 'companies' | 'postings' | 'pipeline'
  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState('All Stages');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showPostJobModal, setShowPostJobModal] = useState(false);

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, compRes, usersRes] = await Promise.all([
        recruitmentService.getJobs({ limit: 50 }).catch(() => ({ items: [] })),
        recruitmentService.getCompanies({ limit: 60 }).catch(() => ({ items: [] })),
        recruitmentService.getAdminUsers().catch(() => []),
      ]);

      const mappedJobs = (jobsRes?.items || []).map((j) => ({
        id: j.jobId || j.id,
        title: j.title || 'Untitled Role',
        department: j.companyName || j.category || 'Engineering',
        location: j.location || 'Remote',
        type: j.employmentType || 'Full-Time',
        experience: j.experienceLevel || 'All Levels',
        ctc: j.salaryText || j.salary || j.source || 'Live ATS',
        status: ['active', 'published'].includes(String(j.status || 'published').toLowerCase()) ? 'Active' : 'Paused',
        applicantsCount: j.applicantsCount ?? 0,
        shortlistedCount: j.shortlistedCount ?? 0,
        requiredSkills: Array.isArray(j.skills) ? j.skills : [],
        postedDate: j.postedAt ? new Date(j.postedAt).toISOString().split('T')[0] : '—',
      }));

      const mappedCompanies = (compRes?.items || [])
        .slice()
        .sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0));

      const isSyntheticTestUser = (u) => {
        const email = String(u?.email || '').toLowerCase();
        const name = String(u?.displayName || '').toLowerCase();
        return (
          email.endsWith('@skillverse.edu') ||
          /^(dev_|rtdb_test_|checker_|test_)/.test(email) ||
          /^(dev_|rtdb_test_|checker_|test_)/.test(name)
        );
      };

      const mappedCandidates = (Array.isArray(usersRes) ? usersRes : [])
        .filter((u) => u && u.role !== 'admin' && !isSyntheticTestUser(u))
        .map((u) => ({
          id: u.uid,
          name: u.displayName || u.email?.split('@')[0] || u.uid,
          avatar: u.photoURL || '',
          email: u.email || '—',
          university: u.status === 'disabled' ? 'Disabled Account' : 'Verified Student',
          branch: 'SkillVerse Member',
          cgpa: null,
          appliedJobId: null,
          appliedRole: 'Registered Candidate',
          appliedDate: u.creationTime ? new Date(u.creationTime).toISOString().split('T')[0] : '—',
          stage: 'Under Review',
          verifiedScore: null,
          verifiedSkills: [],
          githubUrl: '',
          portfolioUrl: '',
          resumeName: '',
          notes: u.lastSignInTime
            ? `Last active: ${new Date(u.lastSignInTime).toLocaleDateString()}`
            : 'No recent activity',
        }));

      setJobs(mappedJobs);
      setCompanies(mappedCompanies);
      setCandidates(mappedCandidates);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  // New Job Form State
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDept, setNewJobDept] = useState('Engineering');
  const [newJobLocation, setNewJobLocation] = useState('Bengaluru (Hybrid)');
  const [newJobCtc, setNewJobCtc] = useState('₹18 - 25 LPA');
  const [newJobType, setNewJobType] = useState('Full-Time');
  const [newJobSkills, setNewJobSkills] = useState('React, TypeScript, Node.js');

  // Filter candidates
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchStage = selectedStage === 'All Stages' || c.stage === selectedStage;
      const matchSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.university.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.appliedRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.verifiedSkills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStage && matchSearch;
    });
  }, [candidates, selectedStage, searchQuery]);

  // Stage change handler
  const handleStageChange = (candidateId, nextStage) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, stage: nextStage } : c))
    );
    if (selectedCandidate && selectedCandidate.id === candidateId) {
      setSelectedCandidate((prev) => ({ ...prev, stage: nextStage }));
    }
    toast.success(`Candidate moved to stage: ${nextStage}`);
  };

  // Create new job posting
  const handleCreateJob = (e) => {
    e.preventDefault();
    if (!newJobTitle.trim()) {
      toast.error('Job title is required');
      return;
    }
    const skillsArray = newJobSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const created = {
      id: `rec-job-${Date.now()}`,
      title: newJobTitle,
      department: newJobDept,
      location: newJobLocation,
      type: newJobType,
      experience: '0-2 yrs',
      ctc: newJobCtc,
      status: 'Active',
      applicantsCount: 0,
      shortlistedCount: 0,
      requiredSkills: skillsArray,
      postedDate: new Date().toISOString().split('T')[0],
    };

    setJobs((prev) => [created, ...prev]);
    toast.success('New job opening published to verified candidate network!');
    setShowPostJobModal(false);
    setNewJobTitle('');
  };

  // Close job
  const handleToggleJobStatus = (jobId) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, status: j.status === 'Active' ? 'Paused' : 'Active' } : j
      )
    );
    toast.info('Job posting status updated');
  };

  const getStageBadgeVariant = (stage) => {
    switch (stage) {
      case 'Offer Extended':
        return 'emerald';
      case 'Interview Scheduled':
        return 'indigo';
      case 'Shortlisted':
        return 'cyan';
      case 'Rejected':
        return 'danger';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <PageHeader
        title="Recruiter Portal & Verified Talent Pipeline"
        description="Enterprise recruitment workspace: Manage job postings, evaluate skill-verified university candidates, and advance applicants through structured hiring stages."
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={activeTab === 'companies' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('companies')}
          >
            <Building2 className="w-4 h-4 mr-1.5" />
            Hiring Companies ({companies.length})
          </Button>
          <Button
            variant={activeTab === 'postings' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('postings')}
          >
            <Briefcase className="w-4 h-4 mr-1.5" />
            Job Openings ({jobs.length})
          </Button>
          {candidates.length > 0 && (
            <Button
              variant={activeTab === 'pipeline' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('pipeline')}
            >
              <Users className="w-4 h-4 mr-1.5" />
              Applicant Pipeline ({candidates.length})
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowPostJobModal(true)}
            glow
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Post New Opening
          </Button>
        </div>
      </PageHeader>

      {/* Recruiter Overview KPI Stats (Compact 2x2 Android Grid, Desktop Unchanged) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 flex items-center justify-between gap-2 border-app-border bg-app-card">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <span className="text-[10px] sm:text-xs uppercase font-bold text-app-muted tracking-wider block truncate">Active Openings</span>
            <div className="text-lg sm:text-2xl font-black text-app-text">
              {jobs.filter((j) => j.status === 'Active').length}
            </div>
          </div>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </Card>

        <Card className="p-3 sm:p-4 flex items-center justify-between gap-2 border-app-border bg-app-card">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <span className="text-[10px] sm:text-xs uppercase font-bold text-app-muted tracking-wider block truncate">Total Candidates</span>
            <div className="text-lg sm:text-2xl font-black text-app-text">{candidates.length}</div>
          </div>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </Card>

        <Card className="p-3 sm:p-4 flex items-center justify-between gap-2 border-app-border bg-app-card">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <span className="text-[10px] sm:text-xs uppercase font-bold text-app-muted tracking-wider block truncate">Interviews</span>
            <div className="text-lg sm:text-2xl font-black text-emerald-400">
              {candidates.filter((c) => c.stage === 'Interview Scheduled').length}
            </div>
          </div>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </Card>

        <Card className="p-3 sm:p-4 flex items-center justify-between gap-2 border-app-border bg-app-card">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <span className="text-[10px] sm:text-xs uppercase font-bold text-app-muted tracking-wider block truncate">Hiring Companies</span>
            <div className="text-lg sm:text-2xl font-black text-indigo-400">
              {loading ? '...' : companies.length}
            </div>
          </div>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </Card>
      </div>

      {/* TAB 0: ACTUAL HIRING COMPANIES */}
      {activeTab === 'companies' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-app-text text-base">Companies Currently Hiring</h3>
              <p className="text-xs text-app-muted">Live company directory synced from ATS career pages</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-app-muted" />
              <Input
                placeholder="Search company or ATS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {companies
              .filter((c) => {
                const q = searchQuery.trim().toLowerCase();
                if (!q) return true;
                return `${c.name} ${c.domain} ${c.industry} ${c.atsProvider}`.toLowerCase().includes(q);
              })
              .map((comp) => {
                const cid = comp.companyId || comp.id;
                return (
                  <Link key={cid} to={`/app/recruitment/companies/${encodeURIComponent(cid)}`} className="block h-full">
                    <Card variant="interactive" className="p-4 h-full flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CompanyAvatar name={comp.name} logoUrl={comp.logoUrl} primaryColor={comp.primaryColor} size="sm" />
                          <div className="min-w-0">
                            <h4 className="font-semibold text-sm text-slate-900 dark:text-[#F4F6FC] truncate">{comp.name}</h4>
                            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">{comp.industry || comp.domain || 'Technology'}</p>
                          </div>
                        </div>
                        {comp.atsProvider && (
                          <Badge variant="outline" className="text-[9px] uppercase shrink-0">{comp.atsProvider}</Badge>
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-200/70 dark:border-[#24324E] flex items-center justify-between text-xs">
                        <span className="font-semibold text-indigo-600 dark:text-[#748BFF]">
                          {Number(comp.activeJobs || 0)} open roles
                        </span>
                        <span className="text-slate-500 dark:text-[#B4BFD6] flex items-center gap-1">
                          View <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 1: APPLICANT PIPELINE */}
      {activeTab === 'pipeline' && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <Card className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-app-muted" />
              <Input
                placeholder="Search candidate name, university, skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {/* Stage filter pills */}
            <div className="flex items-center gap-1.5 flex-wrap w-full md:w-auto">
              {HIRING_STAGES.map((stage) => (
                <button
                  key={stage}
                  onClick={() => setSelectedStage(stage)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectedStage === stage
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-app-bg text-app-muted hover:text-app-text border border-app-border'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </Card>

          {/* Candidate Table / List */}
          <div className="space-y-3">
            {filteredCandidates.map((cand) => (
              <Card
                key={cand.id}
                className="p-5 hover:border-indigo-500/40 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <CompanyAvatar name={cand.name} logoUrl={cand.avatar} size="md" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-app-text text-base">{cand.name}</h3>
                      <Badge variant={getStageBadgeVariant(cand.stage)}>
                        {cand.stage}
                      </Badge>
                      {cand.verifiedScore != null && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          {cand.verifiedScore}% Verified Match
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-app-muted flex items-center gap-2 flex-wrap">
                      <span>{cand.appliedRole}</span>
                      <span>•</span>
                      <span>{cand.email}</span>
                      {cand.cgpa != null && (
                        <>
                          <span>•</span>
                          <span className="text-indigo-400 font-semibold">CGPA: {cand.cgpa}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                      {cand.verifiedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded text-[11px] bg-app-navbar border border-app-border text-app-text"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions & Next Stage Progression */}
                <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-app-border justify-between lg:justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCandidate(cand)}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Review Profile
                  </Button>

                  {cand.stage === 'Under Review' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStageChange(cand.id, 'Shortlisted')}
                    >
                      <UserCheck className="w-3.5 h-3.5 mr-1" />
                      Shortlist
                    </Button>
                  )}

                  {cand.stage === 'Shortlisted' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStageChange(cand.id, 'Interview Scheduled')}
                    >
                      <Calendar className="w-3.5 h-3.5 mr-1" />
                      Schedule Interview
                    </Button>
                  )}

                  {cand.stage === 'Interview Scheduled' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStageChange(cand.id, 'Offer Extended')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      <Award className="w-3.5 h-3.5 mr-1" />
                      Extend Offer
                    </Button>
                  )}

                  {cand.stage !== 'Rejected' && cand.stage !== 'Offer Extended' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                      onClick={() => handleStageChange(cand.id, 'Rejected')}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </Card>
            ))}

            {filteredCandidates.length === 0 && (
              <Card className="p-12 text-center space-y-3">
                <Users className="w-12 h-12 mx-auto text-app-muted" />
                <h4 className="font-bold text-app-text">No applicants match this filter</h4>
                <p className="text-sm text-app-muted">Try clearing the search query or switching to another hiring stage.</p>
                <Button variant="outline" size="sm" onClick={() => { setSelectedStage('All Stages'); setSearchQuery(''); }}>
                  Reset Filters
                </Button>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: JOB OPENINGS */}
      {activeTab === 'postings' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-app-text text-base">Configured Job Requisitions</h3>
            <span className="text-xs text-app-muted">Applications update live via real-time portal</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {jobs.map((job) => (
              <Card key={job.id} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-app-text text-base leading-tight">{job.title}</h4>
                      <p className="text-xs text-app-muted mt-0.5">{job.department} • {job.location}</p>
                    </div>
                    <Badge variant={job.status === 'Active' ? 'emerald' : 'secondary'}>
                      {job.status}
                    </Badge>
                  </div>

                  <div className="text-sm font-semibold text-emerald-400">{job.ctc}</div>

                  <div className="text-xs text-app-muted flex items-center gap-3">
                    <span>{job.type}</span>
                    <span>•</span>
                    <span>Exp: {job.experience}</span>
                    <span>•</span>
                    <span>Posted {job.postedDate}</span>
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[11px] uppercase tracking-wider text-app-muted font-bold">Skills Required</span>
                    <div className="flex flex-wrap gap-1">
                      {job.requiredSkills.map((sk) => (
                        <span key={sk} className="text-[11px] px-2 py-0.5 bg-app-navbar rounded border border-app-border text-app-text">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-app-border flex items-center justify-between">
                  <div className="text-xs text-app-muted">
                    <span className="font-bold text-app-text">{job.applicantsCount}</span> candidates
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleJobStatus(job.id)}
                    >
                      {job.status === 'Active' ? 'Pause' : 'Activate'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setActiveTab('pipeline');
                        setSearchQuery(job.title);
                      }}
                    >
                      View ({job.applicantsCount})
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* CANDIDATE DETAIL MODAL */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 bg-app-card border-indigo-500/30 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <img
                  src={selectedCandidate.avatar}
                  alt={selectedCandidate.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-indigo-500"
                />
                <div>
                  <h3 className="text-xl font-bold text-app-text">{selectedCandidate.name}</h3>
                  <p className="text-xs text-app-muted flex items-center gap-2">
                    <span>{selectedCandidate.university}</span>
                    <span>•</span>
                    <span className="text-indigo-400 font-bold">CGPA: {selectedCandidate.cgpa}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCandidate(null)}
                className="text-app-muted hover:text-app-text p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-app-navbar border border-app-border text-xs">
              <div>
                <span className="text-app-muted">Applied Opening</span>
                <p className="font-semibold text-app-text mt-0.5">{selectedCandidate.appliedRole}</p>
              </div>
              <div>
                <span className="text-app-muted">Current Stage</span>
                <p className="font-semibold text-indigo-400 mt-0.5">{selectedCandidate.stage}</p>
              </div>
              <div>
                <span className="text-app-muted">Email Contact</span>
                <p className="font-semibold text-app-text mt-0.5">{selectedCandidate.email}</p>
              </div>
              <div>
                <span className="text-app-muted">{selectedCandidate.verifiedScore != null ? 'AI Verification Score' : 'Joined Date'}</span>
                <p className="font-semibold text-emerald-400 mt-0.5">
                  {selectedCandidate.verifiedScore != null
                    ? `${selectedCandidate.verifiedScore}% Verified DSA & Projects`
                    : selectedCandidate.appliedDate}
                </p>
              </div>
            </div>

            {selectedCandidate.verifiedSkills.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-app-text uppercase tracking-wider">Verified Competencies</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.verifiedSkills.map((sk) => (
                    <Badge key={sk} variant="indigo">
                      ✓ {sk}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <span className="font-bold text-app-text uppercase tracking-wider">Recruiter Evaluation Notes</span>
              <p className="text-app-muted leading-relaxed bg-app-bg p-3 rounded-lg border border-app-border">
                {selectedCandidate.notes}
              </p>
            </div>

            {(selectedCandidate.githubUrl || selectedCandidate.portfolioUrl) && (
              <div className="flex items-center gap-3 pt-2 border-t border-app-border">
                {selectedCandidate.githubUrl && (
                  <a
                    href={selectedCandidate.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    GitHub Profile
                  </a>
                )}
                {selectedCandidate.portfolioUrl && (
                  <a
                    href={selectedCandidate.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Portfolio Showcase
                  </a>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-app-border">
              <div className="flex items-center gap-2">
                {selectedCandidate.resumeName && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.info(`Resume file "${selectedCandidate.resumeName}" opened.`)}
                  >
                    <FileText className="w-3.5 h-3.5 mr-1 text-indigo-400" />
                    View Resume
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedCandidate(null)}
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    handleStageChange(selectedCandidate.id, 'Interview Scheduled');
                    setSelectedCandidate(null);
                  }}
                >
                  <Calendar className="w-3.5 h-3.5 mr-1" />
                  Schedule Round
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* CREATE NEW OPENING MODAL */}
      {showPostJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-lg p-6 space-y-5 bg-app-card border-indigo-500/30 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-app-text">Post New Job Opening</h3>
                <p className="text-xs text-app-muted">Publish requisition to university placement cells and student feeds</p>
              </div>
              <button
                onClick={() => setShowPostJobModal(false)}
                className="text-app-muted hover:text-app-text p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-app-text">Job Title *</label>
                <Input
                  placeholder="e.g. Associate Full Stack Engineer"
                  value={newJobTitle}
                  onChange={(e) => setNewJobTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Department</label>
                  <Input
                    placeholder="Engineering"
                    value={newJobDept}
                    onChange={(e) => setNewJobDept(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Location</label>
                  <Input
                    placeholder="Bengaluru (Hybrid)"
                    value={newJobLocation}
                    onChange={(e) => setNewJobLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">CTC Range</label>
                  <Input
                    placeholder="e.g. ₹18 - 25 LPA"
                    value={newJobCtc}
                    onChange={(e) => setNewJobCtc(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Employment Type</label>
                  <Input
                    placeholder="Full-Time"
                    value={newJobType}
                    onChange={(e) => setNewJobType(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-app-text">Required Skills (Comma separated)</label>
                <Input
                  placeholder="React, TypeScript, Go, Docker"
                  value={newJobSkills}
                  onChange={(e) => setNewJobSkills(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-app-border">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => setShowPostJobModal(false)}
                >
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  <Send className="w-3.5 h-3.5 mr-1" />
                  Publish Opening
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default RecruiterPortalPage;

