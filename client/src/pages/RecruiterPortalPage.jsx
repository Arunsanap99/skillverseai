import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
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

const INITIAL_JOBS = [
  {
    id: 'rec-job-1',
    title: 'Senior Frontend Engineer',
    department: 'Engineering',
    location: 'Bengaluru (Hybrid)',
    type: 'Full-Time',
    experience: '3-5 yrs',
    ctc: '₹24 - 32 LPA',
    status: 'Active',
    applicantsCount: 42,
    shortlistedCount: 8,
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'System Design'],
    postedDate: '2026-11-01',
  },
  {
    id: 'rec-job-2',
    title: 'Graduate SDE (Campus 2027)',
    department: 'Core Platform',
    location: 'Hyderabad (On-site)',
    type: 'Full-Time',
    experience: '0-1 yrs',
    ctc: '₹18 - 22 LPA',
    status: 'Active',
    applicantsCount: 156,
    shortlistedCount: 19,
    requiredSkills: ['Data Structures', 'Algorithms', 'Java', 'Python', 'SQL'],
    postedDate: '2026-11-05',
  },
  {
    id: 'rec-job-3',
    title: 'Cloud DevOps Specialist',
    department: 'Infrastructure',
    location: 'Remote',
    type: 'Full-Time',
    experience: '2-4 yrs',
    ctc: '₹20 - 28 LPA',
    status: 'Paused',
    applicantsCount: 28,
    shortlistedCount: 4,
    requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD'],
    postedDate: '2026-10-20',
  },
];

const INITIAL_CANDIDATES = [
  {
    id: 'cand-1',
    name: 'Alex Chen',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
    email: 'alex.chen@university.edu',
    university: 'National Institute of Technology',
    branch: 'Computer Science',
    cgpa: 8.85,
    appliedJobId: 'rec-job-2',
    appliedRole: 'Graduate SDE (Campus 2027)',
    appliedDate: '2026-11-08',
    stage: 'Interview Scheduled', // 'Under Review' | 'Shortlisted' | 'Interview Scheduled' | 'Offer Extended' | 'Rejected'
    verifiedScore: 94,
    verifiedSkills: ['Data Structures', 'Algorithms', 'React', 'TypeScript', 'Node.js'],
    githubUrl: 'https://github.com/alexchen-dev',
    portfolioUrl: 'https://alexchen.dev',
    resumeName: 'Alex_Chen_SDE_Resume.pdf',
    notes: 'Exceptional DSA benchmark (98th percentile). Solved 450+ problems.',
  },
  {
    id: 'cand-2',
    name: 'Priya Sharma',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    email: 'priya.sharma@iitd.ac.in',
    university: 'Indian Institute of Technology, Delhi',
    branch: 'Electrical & Computing',
    cgpa: 9.12,
    appliedJobId: 'rec-job-1',
    appliedRole: 'Senior Frontend Engineer',
    appliedDate: '2026-11-06',
    stage: 'Shortlisted',
    verifiedScore: 91,
    verifiedSkills: ['React', 'TypeScript', 'Next.js', 'System Design'],
    githubUrl: 'https://github.com/priyasharma',
    portfolioUrl: 'https://priyasharma.io',
    resumeName: 'Priya_Sharma_Frontend.pdf',
    notes: 'Created open source micro-frontend tooling with 1.2k GitHub stars.',
  },
  {
    id: 'cand-3',
    name: 'Rohan Mehta',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
    email: 'rohan.mehta@bits-pilani.ac.in',
    university: 'BITS Pilani',
    branch: 'Information Technology',
    cgpa: 8.4,
    appliedJobId: 'rec-job-2',
    appliedRole: 'Graduate SDE (Campus 2027)',
    appliedDate: '2026-11-10',
    stage: 'Under Review',
    verifiedScore: 86,
    verifiedSkills: ['Python', 'SQL', 'FastAPI', 'Algorithms'],
    githubUrl: 'https://github.com/rohanmehta',
    portfolioUrl: 'https://rohanm.tech',
    resumeName: 'Rohan_Mehta_CV.pdf',
    notes: 'Strong database foundations and backend optimization experience.',
  },
  {
    id: 'cand-4',
    name: 'Ananya Iyer',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop',
    email: 'ananya.iyer@iiith.ac.in',
    university: 'IIIT Hyderabad',
    branch: 'Computer Science',
    cgpa: 9.4,
    appliedJobId: 'rec-job-3',
    appliedRole: 'Cloud DevOps Specialist',
    appliedDate: '2026-11-02',
    stage: 'Offer Extended',
    verifiedScore: 97,
    verifiedSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD'],
    githubUrl: 'https://github.com/ananyaiyer',
    portfolioUrl: 'https://ananya.cloud',
    resumeName: 'Ananya_Iyer_DevOps.pdf',
    notes: 'Certified Kubernetes Administrator (CKA) + AWS Solutions Architect Associate.',
  },
  {
    id: 'cand-5',
    name: 'Karan Patel',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
    email: 'karan.patel@dtu.ac.in',
    university: 'Delhi Technological University',
    branch: 'Software Engineering',
    cgpa: 7.9,
    appliedJobId: 'rec-job-2',
    appliedRole: 'Graduate SDE (Campus 2027)',
    appliedDate: '2026-11-04',
    stage: 'Under Review',
    verifiedScore: 79,
    verifiedSkills: ['Java', 'SQL', 'Data Structures'],
    githubUrl: 'https://github.com/karanpatel',
    portfolioUrl: '',
    resumeName: 'Karan_Patel_Resume.pdf',
    notes: 'Completed full-stack internship at FinTech startup.',
  },
];

const HIRING_STAGES = [
  'All Stages',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Offer Extended',
  'Rejected',
];

export const RecruiterPortalPage = () => {
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'postings' | 'talent-search'
  const [jobs, setJobs] = useState(INITIAL_JOBS);
  const [candidates, setCandidates] = useState(INITIAL_CANDIDATES);
  const [selectedStage, setSelectedStage] = useState('All Stages');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showPostJobModal, setShowPostJobModal] = useState(false);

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
        <div className="flex items-center gap-2.5">
          <Button
            variant={activeTab === 'pipeline' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('pipeline')}
          >
            <Users className="w-4 h-4 mr-1.5" />
            Applicant Pipeline ({candidates.length})
          </Button>
          <Button
            variant={activeTab === 'postings' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('postings')}
          >
            <Briefcase className="w-4 h-4 mr-1.5" />
            Job Openings ({jobs.length})
          </Button>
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
            <span className="text-[10px] sm:text-xs uppercase font-bold text-app-muted tracking-wider block truncate">Verified Pool</span>
            <div className="text-lg sm:text-2xl font-black text-indigo-300">100%</div>
          </div>
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </Card>
      </div>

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
                  <img
                    src={cand.avatar}
                    alt={cand.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/30 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-app-text text-base">{cand.name}</h3>
                      <Badge variant={getStageBadgeVariant(cand.stage)}>
                        {cand.stage}
                      </Badge>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {cand.verifiedScore}% Verified Match
                      </span>
                    </div>

                    <div className="text-xs text-app-muted flex items-center gap-2 flex-wrap">
                      <span>{cand.appliedRole}</span>
                      <span>•</span>
                      <span>{cand.university}</span>
                      <span>•</span>
                      <span className="text-indigo-400 font-semibold">CGPA: {cand.cgpa}</span>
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
                <span className="text-app-muted">AI Verification Score</span>
                <p className="font-semibold text-emerald-400 mt-0.5">{selectedCandidate.verifiedScore}% Verified DSA & Projects</p>
              </div>
            </div>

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

            <div className="space-y-1.5 text-xs">
              <span className="font-bold text-app-text uppercase tracking-wider">Recruiter Evaluation Notes</span>
              <p className="text-app-muted leading-relaxed bg-app-bg p-3 rounded-lg border border-app-border">
                {selectedCandidate.notes}
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-app-border">
              <a
                href={selectedCandidate.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-indigo-400 hover:underline flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                GitHub Profile
              </a>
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

            <div className="flex items-center justify-between pt-4 border-t border-app-border">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info(`Resume file "${selectedCandidate.resumeName}" opened.`)}
                >
                  <FileText className="w-3.5 h-3.5 mr-1 text-indigo-400" />
                  View Resume
                </Button>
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

