import { useActiveJobs } from '../../hooks/useActiveJobs';
import { checkedAt, decodeHtmlEntities, resolveApplyTarget, salaryLabel } from '../../components/recruitment/jobDisplay';
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  MapPin,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Building2,
  Mail,
  Phone,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { CompanyAvatar, getDeterministicBrandColor } from '../../components/recruitment/CompanyAvatar';
import { recruitmentService } from '../../services/recruitmentService';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { toast } from 'sonner';

export default function JobDetailsPage() {
  const { jobId } = useParams();
  const [loading, setLoading] = useState(true);
  const [listing, setJob] = useState(null);
  const [job] = useActiveJobs(listing ? [listing] : []);
  const [company, setCompany] = useState(null);
  const [savedIds, setSavedIds] = useState(() => recruitmentService.getSavedJobIds());
  const profileSkills = useStudentProfileStore((s) => s.skills || s.profile?.skills || []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    recruitmentService.getJobById(jobId).then((res) => {
      if (!active) return;
      setJob(res.job);
      setCompany(res.company);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [jobId]);

  const matchAnalysis = useMemo(() => {
    if (!job || !Array.isArray(job.skills) || job.skills.length === 0) return null;
    const normalizedUser = new Set((profileSkills || []).map((s) => String(s).trim().toLowerCase()));
    const matching = [];
    const missing = [];
    for (const reqSkill of job.skills) {
      if (normalizedUser.has(String(reqSkill).trim().toLowerCase())) matching.push(reqSkill);
      else missing.push(reqSkill);
    }
    const pct = Math.round((matching.length / job.skills.length) * 100);
    return { pct, matching, missing };
  }, [job, profileSkills]);

  const handleToggleSave = async () => {
    if (!job) return;
    const res = await recruitmentService.toggleSaveJob(job);
    setSavedIds(new Set(res.items.map((j) => j.jobId || j.id)));
    toast.success(res.saved ? 'Job saved' : 'Removed from saved jobs');
  };

  const isSaved = job ? savedIds.has(job.jobId || job.id) : false;
  const accent = company?.primaryColor || job?.primaryColor || getDeterministicBrandColor(job?.companyName);

  return (
    <div className="space-y-6">
      <PageHeader
        title={decodeHtmlEntities(job?.title) || 'Job Details'}
        description={job ? `${decodeHtmlEntities(job.companyName || company?.name || '')} • ${decodeHtmlEntities(job.location || job.country || '')}` : ''}
        breadcrumbs={[
          { label: 'Recruitment', path: '/app/recruitment' },
          { label: 'Jobs', path: '/app/recruitment/jobs' },
          { label: decodeHtmlEntities(job?.title) || 'Details' },
        ]}
        actions={
          <Link to="/app/recruitment/jobs">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Jobs
            </Button>
          </Link>
        }
      />

      <RecruitmentNavTabs />

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading job details...</Card>
      ) : !job ? (
        <Card className="p-8 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">Job not found</h3>
          <Link to="/app/recruitment/jobs">
            <Button size="sm" variant="outline">Explore Jobs</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="overflow-hidden">
              <div className="h-2 w-full" style={{ backgroundColor: accent }} />
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <CompanyAvatar
                      name={job.companyName || company?.name}
                      logoUrl={job.logoUrl || company?.logoUrl}
                      primaryColor={accent}
                      size="lg"
                    />
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-[#F4F6FC]">{decodeHtmlEntities(job.title)}</h2>
                      <Link
                        to={`/app/recruitment/companies/${encodeURIComponent(job.companyId || '')}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-[#748BFF] hover:underline mt-1"
                      >
                        <Building2 className="w-4 h-4" />
                        {decodeHtmlEntities(job.companyName || company?.name || job.companyId)}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                  {job.location && (
                    <Badge variant="outline" className="gap-1"><MapPin className="w-3 h-3" /> {job.location}</Badge>
                  )}
                  {job.workMode && (
                    <Badge variant="outline" className="capitalize">{job.workMode}</Badge>
                  )}
                  {job.employmentType && (
                    <Badge variant="outline" className="capitalize">{job.employmentType}</Badge>
                  )}
                  {job.experienceLevel && (
                    <Badge variant="outline" className="capitalize gap-1"><Briefcase className="w-3 h-3" /> {job.experienceLevel}</Badge>
                  )}
                  {job.applicationDeadline && (
                    <Badge variant="outline" className="gap-1"><Calendar className="w-3 h-3" /> Deadline: {job.applicationDeadline}</Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-app-border pt-4 text-sm">
                  <strong className="font-semibold">Pay · {salaryLabel(job)}</strong>
                  {checkedAt(job) && <span className="text-app-muted">Last seen {checkedAt(job)}</span>}
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  {(() => {
                    const target = resolveApplyTarget(job);
                    if (target.url && target.isDirect) {
                      return (
                        <a
                          href={target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Apply directly on official employer / ATS site"
                        >
                          <Button className="gap-1.5">
                            Apply Now <ExternalLink className="w-4 h-4" />
                          </Button>
                        </a>
                      );
                    }
                    if (target.url) {
                      return (
                        <a
                          href={target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Direct application unavailable — opens original job listing"
                        >
                          <Button variant="outline" className="gap-1.5">
                            {target.label} <ExternalLink className="w-4 h-4" />
                          </Button>
                        </a>
                      );
                    }
                    return (
                      <Button variant="outline" disabled className="gap-1.5 opacity-70 cursor-not-allowed">
                        Direct Application Unavailable
                      </Button>
                    );
                  })()}
                  <Button variant="outline" onClick={handleToggleSave} className="gap-1.5">
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-indigo-600' : ''}`} />
                    {isSaved ? 'Saved' : 'Save Job'}
                  </Button>
                  {job.hrEmail && (
                    <a href={`mailto:${job.hrEmail}`} title={job.contactSourceUrl ? `Verified from ${job.contactSourceUrl}` : 'Verified recruitment email'}>
                      <Button variant="outline" className="gap-1.5">
                        <Mail className="w-4 h-4" /> Email HR
                      </Button>
                    </a>
                  )}
                  {job.hrPhone && (
                    <a href={`tel:${job.hrPhone.replace(/[^\d+]/g, '')}`} title={job.contactSourceUrl ? `Verified from ${job.contactSourceUrl}` : 'Verified HR phone'}>
                      <Button variant="outline" className="gap-1.5">
                        <Phone className="w-4 h-4" /> Call HR
                      </Button>
                    </a>
                  )}
                </div>
                {!job.hrEmail && !job.hrPhone && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">HR Contact: Contact unavailable</p>
                )}
              </div>
            </Card>

            <Card className="p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">Role Overview &amp; Requirements</h3>
              <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {job.description || 'View the official career page for complete role responsibilities.'}
              </div>
              {Array.isArray(job.requirements) && job.requirements.length > 0 && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {job.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            {matchAnalysis && (
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">Profile Skill Match</h3>
                  <Badge className="bg-indigo-600 text-white">{matchAnalysis.pct}%</Badge>
                </div>
                {matchAnalysis.matching.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Matching Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {matchAnalysis.matching.map((s) => (
                        <Badge key={s} className="text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {matchAnalysis.missing.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Skills to Build
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {matchAnalysis.missing.map((s) => (
                        <Badge key={s} variant="outline" className="text-[11px]">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                <Link to="/app/career/mock-interviews" className="block pt-1">
                  <Button size="sm" variant="outline" className="w-full">
                    Practice Role Interview
                  </Button>
                </Link>
              </Card>
            )}

            <Card className="p-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">Source &amp; Verification</h3>
              <p>Source: <span className="font-medium uppercase">{job.source || 'ATS'}</span></p>
              {job.eligibleBatches?.length > 0 && <p>Eligible Batches: {job.eligibleBatches.join(', ')}</p>}
              {job.eligibleDegrees?.length > 0 && <p>Degrees: {job.eligibleDegrees.join(', ')}</p>}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
