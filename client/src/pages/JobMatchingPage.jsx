import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Search,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Bookmark,
  Bell,
  SlidersHorizontal,
  Upload,
  RotateCcw,
  Star,
  Zap,
  Layers,
  FileText,
  ArrowRight,
  BarChart3,
  X,
  AlertCircle,
  Cpu,
  Mail,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CompanyAvatar } from '../components/recruitment/CompanyAvatar';
import { AiChipIllustration, ResumeMatchIllustration } from '../components/job-matching/HeroIllustrations';
import { jobMatchingApi } from '../services/jobMatchingService';
import { MatchAnalysisDrawer } from '../components/job-matching/MatchAnalysisDrawer';
import { ProfilePreferencesModal } from '../components/job-matching/ProfilePreferencesModal';
import { FollowUpDraftModal } from '../components/job-matching/JobActionsModals';
import { toast } from 'sonner';

const SECTIONS = [
  { id: 'recommended', label: 'Recommended for You' },
  { id: 'best', label: 'Best Matches' },
  { id: 'potential', label: 'Potential Matches' },
  { id: 'latest', label: 'Latest Jobs' },
  { id: 'remote', label: 'Remote' },
  { id: 'international', label: 'International' },
  { id: 'fresher', label: 'Fresher' },
  { id: 'experienced', label: 'Experienced' },
  { id: 'growth', label: 'Career Growth' },
  { id: 'tracker', label: 'Application Tracker' },
];

const APP_STATUSES = [
  { value: 'Saved', label: 'Saved' },
  { value: 'interested', label: 'Interested' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready_to_apply', label: 'Ready to Apply' },
  { value: 'Applied', label: 'Applied' },
  { value: 'Assessment', label: 'Assessment Scheduled' },
  { value: 'assessment_completed', label: 'Assessment Completed' },
  { value: 'interview_scheduled', label: 'Interview Scheduled' },
  { value: 'Interview', label: 'Interviewing' },
  { value: 'interview_completed', label: 'Interview Completed' },
  { value: 'Offer Received', label: 'Offer Received' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Withdrawn', label: 'Withdrawn' },
  { value: 'expired', label: 'Expired' },
  { value: 'archived', label: 'Archived' },
];

const SCORE_COLORS = (score) => {
  if (score >= 75) return 'text-emerald-500 dark:text-emerald-400';
  if (score >= 60) return 'text-indigo-500 dark:text-indigo-400';
  return 'text-amber-500 dark:text-amber-400';
};

const ELIGIBILITY_STYLES = {
  Eligible: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  'Potentially Eligible': 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  Ineligible: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25',
  'Insufficient Information': 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25',
};

export const JobMatchingPage = () => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [section, setSection] = useState('recommended');

  const [nlQuery, setNlQuery] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [industry, setIndustry] = useState('');
  const [minMatchScore, setMinMatchScore] = useState('');
  const [sortBy, setSortBy] = useState('matchScore');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [locationFilter, setLocationFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [visaOnly, setVisaOnly] = useState(false);

  const [data, setData] = useState({
    candidate: null,
    preferences: null,
    totalActiveJobs: 0,
    totalMatches: 0,
    stats: { excellentCount: 0, strongCount: 0, eligibleCount: 0 },
    matches: [],
  });
  const [applications, setApplications] = useState([]);
  const [staleFollowUps, setStaleFollowUps] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [gmailStatus, setGmailStatus] = useState(null);
  const [draftApp, setDraftApp] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const [selectedMatch, setSelectedMatch] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const requestSeqRef = useRef(0);

  const loadAll = useCallback(async () => {
    const reqId = ++requestSeqRef.current;
    setLoading(true);
    setErrorMsg('');
    try {
      const [recRes, appRes, notifRes, analyticsRes, gmailRes] = await Promise.all([
        jobMatchingApi.getRecommendations({
          nlQuery: nlQuery || undefined,
          workMode: workMode || undefined,
          experienceLevel: experienceLevel || undefined,
          industry: industry || undefined,
          minMatchScore: minMatchScore || undefined,
          location: locationFilter || undefined,
          company: companyFilter || undefined,
          visaSponsorship: visaOnly ? 'true' : undefined,
          sortBy,
        }),
        jobMatchingApi.listApplicationsDetailed().catch(() => ({ applications: [], staleFollowUps: [] })),
        jobMatchingApi.listNotifications().catch(() => []),
        jobMatchingApi.getCandidateAnalytics().catch(() => null),
        jobMatchingApi.getGmailStatus().catch(() => null),
      ]);
      if (reqId !== requestSeqRef.current) return;
      if (recRes) setData(recRes);
      if (Array.isArray(appRes?.applications)) setApplications(appRes.applications);
      if (Array.isArray(appRes?.staleFollowUps)) setStaleFollowUps(appRes.staleFollowUps);
      if (Array.isArray(notifRes)) setNotifications(notifRes);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (gmailRes) setGmailStatus(gmailRes);
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      const msg = err?.message || 'Could not load AI job matches. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      if (reqId === requestSeqRef.current) setLoading(false);
    }
  }, [nlQuery, workMode, experienceLevel, industry, minMatchScore, locationFilter, companyFilter, visaOnly, sortBy]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (section === 'tracker') {
      jobMatchingApi.getCandidateAnalytics().then((res) => {
        if (res) setAnalytics(res);
      }).catch(() => {});
    }
  }, [section, applications.length]);

  useEffect(() => {
    let lastFocusAt = 0;
    const onFocus = () => {
      const now = Date.now();
      if (now - lastFocusAt < 10000) return;
      lastFocusAt = now;
      if (!loading && !uploadingResume) loadAll();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadAll, loading, uploadingResume]);

  const savedApps = useMemo(() => applications.filter((a) => a.status === 'Saved'), [applications]);
  const savedSet = useMemo(() => new Set(applications.map((a) => a.jobId)), [applications]);
  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const visibleMatches = useMemo(() => {
    const all = data.matches || [];
    if (section === 'best') return all.filter((m) => m.matchScore >= 75);
    if (section === 'potential') return all.filter((m) => m.matchScore >= 60 && m.matchScore < 75);
    if (section === 'latest') {
      return [...all].sort((a, b) => new Date(b.job.postedAt).getTime() - new Date(a.job.postedAt).getTime());
    }
    if (section === 'remote') return all.filter((m) => m.job.isRemote);
    if (section === 'international') return all.filter((m) => m.job.isInternational);
    if (section === 'fresher') {
      return all.filter((m) =>
        m.job.minExperience !== null && m.job.minExperience !== undefined
          ? m.job.minExperience < 2
          : ['fresher', 'internship', 'junior'].includes(m.job.seniorityLevel)
      );
    }
    if (section === 'experienced') {
      return all.filter((m) =>
        m.job.minExperience !== null && m.job.minExperience !== undefined
          ? m.job.minExperience >= 2
          : ['mid', 'senior'].includes(m.job.seniorityLevel)
      );
    }
    if (section === 'growth') return all.filter((m) => m.matchScore >= 10 && m.matchScore < 60);
    return all;
  }, [data.matches, section]);

  const handleDirectResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds 5MB limit.');
      return;
    }
    setUploadingResume(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = String(reader.result || '').split(',')[1] || '';
          const parsed = await jobMatchingApi.parseResume({
            fileName: file.name,
            mimeType: file.type || 'application/pdf',
            fileBase64: base64,
          });
          if (!parsed || parsed.isValidResume === false) {
            if (parsed?.extractionFailed) {
              toast.info('Could not auto-extract text from this PDF. Please enter your skills to match jobs.');
              setProfileModalOpen(true);
              return;
            }
            toast.error(parsed?.rejectionReason || 'Please upload a valid resume PDF to find matching jobs.');
            return;
          }
          await jobMatchingApi.saveProfile({
            summary: parsed.summary || '',
            explicitSkills: parsed.explicitSkills || [],
            currentRole: parsed.suitableRoles?.[0] || '',
            yearsOfExperience: Number(parsed.yearsOfExperience || 0),
            projects: parsed.projects || [],
            internships: parsed.internships || [],
            education: parsed.education || [],
            links: parsed.links || {},
            suitableRoles: parsed.suitableRoles || [],
            estimatedSeniority: parsed.estimatedSeniority || 'fresher',
            source: 'resume_upload',
            confirmedByUser: true,
          });
          toast.success(
            `Resume analyzed (${(parsed.explicitSkills || []).length} skills)! Showing your matching jobs.`
          );
          await loadAll();
        } catch (err) {
          toast.error(err?.message || 'Failed to analyze resume');
        } finally {
          setUploadingResume(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingResume(false);
    }
  };

  const handleTrackApplication = async (match, status = 'Saved') => {
    try {
      const updated = await jobMatchingApi.upsertApplication({
        jobId: match.jobId,
        jobTitle: match.job.title,
        company: match.job.company,
        status,
      });
      if (updated) {
        setApplications((prev) => [updated, ...prev.filter((a) => a.jobId !== updated.jobId)]);
        toast.success(`Saved "${match.job.title}" as ${status}`);
      }
    } catch {
      toast.error('Could not update application tracker');
    }
  };

  const handleResetPersonalization = async () => {
    try {
      await jobMatchingApi.resetPersonalization();
      toast.success('Personalization signals reset');
      loadAll();
    } catch {
      toast.error('Failed to reset personalization');
    }
  };

  const handleClearSession = async () => {
    if (!window.confirm('Clear your active resume & job matches? Your saved jobs and application history will be preserved.')) {
      return;
    }
    requestSeqRef.current += 1;
    try {
      await jobMatchingApi.clearSessionProfile();
      setData((prev) => ({
        ...prev,
        candidate: null,
        requiresVerifiedResume: true,
        totalMatches: 0,
        stats: { excellentCount: 0, strongCount: 0, eligibleCount: 0 },
        matches: [],
      }));
      toast.success('Resume & matches cleared. Saved jobs and application history preserved.');
    } catch {
      toast.error('Failed to clear matching session');
    }
  };

  const handleDismissJob = async (match) => {
    try {
      await jobMatchingApi.recordFeedback({ jobId: match.jobId, company: match.job.company, action: 'dismiss' });
      setData((prev) => {
        const nextMatches = (prev.matches || []).filter((m) => m.jobId !== match.jobId);
        return {
          ...prev,
          totalMatches: nextMatches.length,
          stats: {
            excellentCount: nextMatches.filter((m) => m.matchScore >= 90).length,
            strongCount: nextMatches.filter((m) => m.matchScore >= 75 && m.matchScore < 90).length,
            eligibleCount: nextMatches.filter((m) => m.eligibilityStatus === 'Eligible').length,
          },
          matches: nextMatches,
        };
      });
      toast.success(`Dismissed "${match.job.title}". It will not appear again.`);
    } catch {
      toast.error('Could not dismiss job');
    }
  };

  const clearFilters = () => {
    setNlQuery('');
    setWorkMode('');
    setExperienceLevel('');
    setIndustry('');
    setMinMatchScore('');
    setLocationFilter('');
    setCompanyFilter('');
    setVisaOnly(false);
    setSortBy('matchScore');
  };

  const hasActiveFilters = Boolean(
    nlQuery || workMode || experienceLevel || industry || minMatchScore || locationFilter || companyFilter || visaOnly
  );
  const profileCompletion = data.candidate?.profileCompletion ?? 0;
  const hasSkills = (data.candidate?.skills || []).length > 0;
  const hasPrefs =
    (data.preferences?.preferredRoles || []).length > 0 ||
    (data.preferences?.workModes || []).length > 0 ||
    (data.preferences?.preferredLocations || []).length > 0;
  const isReady = profileCompletion >= 40 && hasSkills;

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-3 pb-10">
      {/* Top Header */}
      <Card className="px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 flex items-center justify-center text-white shadow-[0_0_14px_rgba(99,102,241,0.3)] shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-[#F4F6FC]">
              AI Job Matching &amp; Career Intelligence
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">
              Explainable eligibility, semantic skill matching &amp; gap roadmaps powered by Recruitment Portal jobs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowNotifs((v) => !v)}
              className="h-8 gap-1.5 text-xs"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Alerts ({unreadNotifs})</span>
            </Button>
            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xl p-3 z-40 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC]">Job Match Alerts</p>
                {notifications.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] py-3 text-center">No new alerts yet.</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          await jobMatchingApi.markNotificationRead(n.id);
                          setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border text-[11px] cursor-pointer ${
                          n.read
                            ? 'border-slate-200/70 dark:border-[#24324E] opacity-70'
                            : 'border-indigo-500/40 bg-indigo-500/10 font-medium'
                        }`}
                      >
                        {n.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetPersonalization}
            className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-slate-200 dark:border-[#24324E] bg-white/80 dark:bg-[#151E35] hover:border-indigo-500/50 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Signals</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleClearSession}
            className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-rose-500/30 text-rose-600 dark:text-rose-400 bg-white/80 dark:bg-[#151E35] hover:bg-rose-500/10 transition-all"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setProfileModalOpen(true)}
            className="h-9 px-4 gap-1.5 text-xs rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white border-0 shadow-[0_4px_14px_rgba(99,102,241,0.35)] transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Resume &amp; Preferences ({profileCompletion}%)</span>
          </Button>
        </div>
      </Card>

      {/* Full-Width Hero Banner (150-170px desktop height) */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl border border-indigo-500/35 bg-[radial-gradient(ellipse_at_85%_50%,rgba(99,102,241,0.34),transparent_55%),radial-gradient(ellipse_at_12%_50%,rgba(59,130,246,0.22),transparent_50%),linear-gradient(90deg,#12193E_0%,#192050_50%,#2B1A54_100%)] px-5 py-3.5 sm:px-6 lg:h-[164px] flex items-center text-white shadow-xl"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-[auto_1fr_auto_auto] gap-4 sm:gap-5 items-center">
          <div className="hidden sm:flex justify-center">
            <ResumeMatchIllustration />
          </div>

          <div className="space-y-1.5 min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Get AI-Powered Job Matches
            </h2>
            <p className="text-xs text-indigo-100/80 max-w-xl leading-relaxed">
              Upload your resume or complete your profile to receive personalized job recommendations, skill gap analysis, and a tailored career roadmap.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-sm transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingResume ? 'Analyzing...' : 'Upload Resume'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                  className="hidden"
                  disabled={uploadingResume}
                  onChange={handleDirectResumeUpload}
                />
              </label>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white shadow-sm transition-colors cursor-pointer"
              >
                <span>Update Profile ({profileCompletion}%)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            {[
              { label: 'Resume Analyzed', ok: profileCompletion > 0 },
              { label: 'Skills Extracted', ok: hasSkills },
              { label: 'Preferences Set', ok: hasPrefs },
              { label: 'Ready for Matching', ok: isReady },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${item.ok ? 'text-emerald-400' : 'text-slate-400'}`}
                />
                <span className={item.ok ? 'text-white font-medium' : 'text-indigo-200/70'}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <div className="hidden md:flex justify-center">
            <AiChipIllustration />
          </div>
        </div>
      </motion.div>

      {/* 5 Statistics Cards (Consistent 84px height + subtle accent gradients) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          {
            label: 'Active Jobs Analyzed',
            val: data.totalActiveJobs,
            icon: Briefcase,
            cardBg: 'bg-gradient-to-br from-blue-500/10 via-transparent to-transparent border-blue-500/20',
            iconClass: 'bg-blue-500/20 text-blue-400 border-blue-400/30',
          },
          {
            label: 'Excellent Matches (90%+)',
            val: data.stats?.excellentCount || 0,
            icon: Star,
            cardBg: 'bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent border-emerald-500/20',
            iconClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-400/30',
          },
          {
            label: 'Strong Matches (75%–89%)',
            val: data.stats?.strongCount || 0,
            icon: Zap,
            cardBg: 'bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent border-indigo-500/20',
            iconClass: 'bg-indigo-500/20 text-indigo-400 border-indigo-400/30',
          },
          {
            label: 'Saved Jobs',
            val: savedApps.length,
            icon: Bookmark,
            cardBg: 'bg-gradient-to-br from-purple-500/10 via-transparent to-transparent border-purple-500/20',
            iconClass: 'bg-purple-500/20 text-purple-400 border-purple-400/30',
          },
          {
            label: 'Tracked Applications',
            val: applications.length,
            icon: Layers,
            cardBg: 'bg-gradient-to-br from-violet-500/10 via-transparent to-transparent border-violet-500/20',
            iconClass: 'bg-violet-500/20 text-violet-400 border-violet-400/30',
          },
        ].map((st) => {
          const StIcon = st.icon;
          return (
            <Card key={st.label} className={`px-4 h-[84px] flex items-center gap-3.5 ${st.cardBg}`}>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${st.iconClass}`}>
                <StIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-black font-mono text-slate-900 dark:text-[#F4F6FC] leading-none">
                  {st.val}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-snug mt-1">{st.label}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Natural-Language Search & Filters */}
      <Card className="p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadAll();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Sparkles className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder='Ask AI: "Find remote React developer jobs for freshers requiring JavaScript and MongoDB"'
              className="pl-10 text-xs h-10"
            />
          </div>
          <Button
            type="submit"
            size="sm"
            className="h-10 px-5 text-xs gap-1.5 shrink-0 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white border-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>AI Search</span>
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              aria-label="Work Mode"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
            >
              <option value="">All Work Modes</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </select>

            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              aria-label="Experience Level"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
            >
              <option value="">All Experience Levels</option>
              <option value="fresher">Fresher</option>
              <option value="internship">Internship</option>
              <option value="junior">Junior</option>
              <option value="mid">Mid-Level</option>
              <option value="senior">Senior</option>
            </select>

            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              aria-label="Industry"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
            >
              <option value="">All Industries</option>
              <option value="engineering">Engineering</option>
              <option value="technology">Technology</option>
              <option value="fintech">FinTech</option>
              <option value="data">Data &amp; AI</option>
            </select>

            <select
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(e.target.value)}
              aria-label="Minimum Match Percentage"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
            >
              <option value="">Any Match %</option>
              <option value="75">75%+ Strong</option>
              <option value="60">60%+ Potential</option>
              <option value="40">40%+ Growth</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort By"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
            >
              <option value="matchScore">Sort: Match Score</option>
              <option value="latest">Sort: Latest</option>
              <option value="salary">Sort: Salary</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3 h-3" /> Clear All
              </button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMoreFilters((v) => !v)}
              className="h-8 gap-1.5 text-xs"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>More Filters</span>
            </Button>
          </div>
        </div>

        {showMoreFilters && (
          <div className="pt-3 border-t border-slate-200 dark:border-[#24324E] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Input
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by location (e.g. Bengaluru, USA)"
              className="h-8 text-xs"
            />
            <Input
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              placeholder="Filter by company (e.g. Razorpay, Zoho)"
              className="h-8 text-xs"
            />
            <label className="flex items-center gap-2 px-3 h-8 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={visaOnly}
                onChange={(e) => setVisaOnly(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Visa Sponsorship Only</span>
            </label>
          </div>
        )}
      </Card>

      {/* Wrapping Category Tabs (No Horizontal Scrolling) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              section === s.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-white dark:bg-[#11182B] border-slate-200 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6] hover:border-indigo-500/40'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Error State */}
      {errorMsg && (
        <Card className="p-4 border-rose-500/30 bg-rose-500/5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadAll} className="h-8 text-xs">
            Retry
          </Button>
        </Card>
      )}

      {/* Main List: Application Tracker / Skeleton Loading / Empty / Job Cards */}
      {section === 'tracker' ? (
        <div className="space-y-4">
          {/* Compact Career Analytics Summary */}
          {analytics?.observedFacts && (
            <Card className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-500" /> Career Analytics Summary
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {analytics.readinessIndicators?.note}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                {[
                  { label: 'Relevant Jobs', val: analytics.observedFacts.relevantJobs ?? 0 },
                  { label: 'Saved Jobs', val: analytics.observedFacts.savedJobs ?? 0 },
                  { label: 'Submitted', val: analytics.observedFacts.submittedApplications ?? 0 },
                  {
                    label: 'Response Rate',
                    val:
                      analytics.observedFacts.conversionRates?.applicationResponseRate?.rate !== null &&
                      analytics.observedFacts.conversionRates?.applicationResponseRate?.rate !== undefined
                        ? `${analytics.observedFacts.conversionRates.applicationResponseRate.rate}%`
                        : '—',
                  },
                  {
                    label: 'Interview Conv.',
                    val:
                      analytics.observedFacts.conversionRates?.interviewConversionRate?.rate !== null &&
                      analytics.observedFacts.conversionRates?.interviewConversionRate?.rate !== undefined
                        ? `${analytics.observedFacts.conversionRates.interviewConversionRate.rate}%`
                        : '—',
                  },
                  {
                    label: 'Offer Conv.',
                    val:
                      analytics.observedFacts.conversionRates?.offerConversionRate?.rate !== null &&
                      analytics.observedFacts.conversionRates?.offerConversionRate?.rate !== undefined
                        ? `${analytics.observedFacts.conversionRates.offerConversionRate.rate}%`
                        : '—',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]"
                  >
                    <span className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{stat.label}</span>
                    <p className="text-base font-bold font-mono text-slate-900 dark:text-[#F4F6FC]">{stat.val}</p>
                  </div>
                ))}
              </div>
              {analytics.recommendations?.weeklySummary && (
                <p className="text-xs text-slate-600 dark:text-[#B4BFD6]">{analytics.recommendations.weeklySummary}</p>
              )}
            </Card>
          )}

          {/* Application Tracker */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">Application Tracker</h2>
              {staleFollowUps.length > 0 && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                  {staleFollowUps.length} follow-up recommended
                </span>
              )}
            </div>
            {applications.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] py-8 text-center">
                No tracked applications yet. Save or apply to any job to track your pipeline here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {applications.map((app) => {
                  const isStale = staleFollowUps.some((s) => s.jobId === app.jobId);
                  return (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">
                            {app.jobTitle || app.jobId}
                          </p>
                          {isStale && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                              Stale
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                          {app.company}
                          {app.updatedAt ? ` · Updated ${new Date(app.updatedAt).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDraftApp(app)}
                          className="h-8 text-xs gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5" /> Draft Follow-Up
                        </Button>
                        <select
                          value={app.status}
                          onChange={async (e) => {
                            const next = await jobMatchingApi.upsertApplication({
                              jobId: app.jobId,
                              jobTitle: app.jobTitle,
                              company: app.company,
                              status: e.target.value,
                            });
                            if (next) {
                              setApplications((prev) => prev.map((x) => (x.id === next.id ? next : x)));
                              toast.success(`Status updated to ${e.target.value}`);
                            }
                          }}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-xs font-semibold"
                        >
                          {APP_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Compact Gmail & Calendar Integration Panel */}
          <Card className="p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-indigo-500" /> Gmail & Calendar Application Sync
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                  {gmailStatus?.configured
                    ? 'Google OAuth configured. Connect your account to classify interview/offer emails (requires approval before status updates).'
                    : gmailStatus?.setupInstructions ||
                      'Google OAuth is not configured on the server. Set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_OAUTH_REDIRECT_URI in server/.env.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!gmailStatus?.configured}
                  onClick={async () => {
                    const res = await jobMatchingApi.getGmailAuthUrl(true);
                    if (res?.authorizationUrl) {
                      window.open(res.authorizationUrl, '_blank', 'noopener,noreferrer');
                    } else {
                      toast.info('Google OAuth credentials are required on the server.');
                    }
                  }}
                  className="h-8 text-xs"
                >
                  {gmailStatus?.configured ? 'Connect Gmail' : 'OAuth Not Configured'}
                </Button>
                {gmailStatus?.configured && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await jobMatchingApi.disconnectGmail();
                      toast.success('Gmail disconnected');
                    }}
                    className="h-8 text-xs"
                  >
                    Disconnect
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="p-4 animate-pulse flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 md:w-1/3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-[#1E2A47]" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-[#1E2A47]" />
                  <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-[#1E2A47]" />
                </div>
              </div>
              <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-[#1E2A47]" />
              <div className="h-6 w-48 rounded bg-slate-200 dark:bg-[#1E2A47]" />
              <div className="h-8 w-40 rounded-lg bg-slate-200 dark:bg-[#1E2A47]" />
            </Card>
          ))}
        </div>
      ) : visibleMatches.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <Briefcase className="w-9 h-9 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">
            {data.requiresVerifiedResume || !hasSkills
              ? 'Upload a valid resume to unlock AI job matches'
              : 'No Suitable Jobs Found'}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6] max-w-md mx-auto">
            {data.requiresVerifiedResume || !hasSkills
              ? 'Upload a valid PDF, DOCX, or TXT resume to verify your skills before generating match percentages.'
              : 'No active jobs in this category match your verified profile. Try clearing filters or building in-demand skills with DSA Practice, Guided Projects, and Study Assistant.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
            <Button size="sm" onClick={() => setProfileModalOpen(true)}>
              Update Resume &amp; Preferences
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleMatches.map((m, idx) => {
            const eligStyle = ELIGIBILITY_STYLES[m.eligibilityStatus] || ELIGIBILITY_STYLES['Insufficient Information'];
            return (
              <motion.div
                key={m.jobId}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.2) }}
              >
                <Card className="p-4 hover:border-indigo-500/45 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Job Identity & Metadata */}
                  <div className="flex items-start gap-3.5 min-w-0 lg:w-[34%]">
                    <CompanyAvatar name={m.job.company} logoUrl={m.job.companyLogo} size="md" />
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC] leading-snug">
                        {m.job.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                        {m.job.company} · {m.job.location}
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-medium">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#151E35] border border-slate-200 dark:border-[#24324E] capitalize">
                          {m.job.employmentType}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#151E35] border border-slate-200 dark:border-[#24324E] capitalize">
                          {m.job.workMode}
                        </span>
                        {m.job.minExperience !== null && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#151E35] border border-slate-200 dark:border-[#24324E]">
                            {m.job.minExperience === 0 ? 'Fresher (0–1 yrs)' : `${m.job.minExperience}+ yrs`}
                          </span>
                        )}
                        {m.job.salaryText && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            {m.job.salaryText}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Match Percentage & Eligibility */}
                  <div className="flex lg:flex-col items-center justify-between gap-1.5 shrink-0 lg:w-[15%]">
                    <span className={`text-2xl font-black font-mono leading-none ${SCORE_COLORS(m.matchScore)}`}>
                      {m.matchScore}%
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                        {m.matchBand}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${eligStyle}`}>
                        {m.eligibilityStatus}
                      </span>
                    </div>
                  </div>

                  {/* Matched & Missing Skills */}
                  <div className="space-y-1.5 min-w-0 lg:flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mr-0.5">
                        Matched Skills:
                      </span>
                      {m.matchedSkills.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20"
                        >
                          {s}
                        </span>
                      ))}
                      {m.matchedSkills.length === 0 && (
                        <span className="text-[10px] text-slate-400">Add skills to profile</span>
                      )}
                    </div>
                    {m.missingMandatorySkills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mr-0.5">
                          Missing Skills:
                        </span>
                        {m.missingMandatorySkills.slice(0, 3).map((s) => (
                          <span
                            key={s}
                            className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-500 dark:text-[#94A3B8] truncate">
                      {m.resumeOptimization?.suggestedSkillsToAdd?.length > 0
                        ? `AI Suggestion: Learn & add ${m.resumeOptimization.suggestedSkillsToAdd.slice(0, 2).map((s) => s.skill).join(', ')} (+${m.resumeOptimization.projectedBoostPct || 0}% potential match)`
                        : m.reasons?.[0] || 'Strong role & skill alignment'}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 justify-end">
                    <button
                      type="button"
                      onClick={() => handleDismissJob(m)}
                      title="Dismiss job"
                      aria-label={`Dismiss ${m.job.title}`}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#24324E] text-slate-400 hover:text-rose-500 hover:border-rose-500/40 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTrackApplication(m, 'Saved')}
                      title="Save job"
                      aria-label={`Save ${m.job.title}`}
                      className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        savedSet.has(m.jobId)
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500'
                          : 'border-slate-200 dark:border-[#24324E] text-slate-400 hover:text-indigo-500'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedMatch(m);
                        jobMatchingApi.recordFeedback({ jobId: m.jobId, company: m.job.company, action: 'view' }).catch(() => {});
                      }}
                      className="h-9 px-3.5 gap-1.5 text-xs rounded-xl border-slate-200 dark:border-[#24324E] bg-white/80 dark:bg-[#151E35] hover:border-indigo-500/50 transition-all"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>View Analysis</span>
                    </Button>
                    {m.job.applicationUrl ? (
                      <a
                        href={m.job.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (!m.job.originalApplyUrl && /hiredoor\.in/i.test(m.job.applicationUrl)) {
                            toast.info('HireDoor subscription or login may be required on HireDoor.');
                          }
                        }}
                        title={m.job.applicationUrlStatus === 'verified' ? 'Verified company application link' : 'Open job listing'}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-[0_4px_14px_rgba(99,102,241,0.3)] transition-all"
                      >
                        <span>Apply Now</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center h-9 px-3 rounded-xl text-[11px] font-medium border border-slate-200 dark:border-[#24324E] text-slate-400">
                        Application Link Unavailable
                      </span>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <MatchAnalysisDrawer
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
        onTrackApplication={handleTrackApplication}
      />

      <ProfilePreferencesModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        initialProfile={data.candidate}
        initialPreferences={data.preferences}
        onSaved={() => loadAll()}
      />

      <FollowUpDraftModal
        open={Boolean(draftApp)}
        application={draftApp}
        onClose={() => setDraftApp(null)}
      />
    </div>
  );
};

export default JobMatchingPage;
