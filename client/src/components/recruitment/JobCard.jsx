import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  Clock,
  Bookmark,
  ExternalLink,
  CheckCircle2,
  Banknote,
  Share2,
  GraduationCap,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';
import { toast } from 'sonner';

const formatPostedDate = (value) => {
  if (!value) return 'Recently';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfPosted = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfPosted) / 86400000);
  const dateLabel = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (diffDays <= 0) return `Today · ${dateLabel}`;
  if (diffDays === 1) return `1d ago · ${dateLabel}`;
  if (diffDays < 30) return `${diffDays}d ago · ${dateLabel}`;
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatSalary = (job) => {
  if (job.salaryText) return job.salaryText;
  if (job.salaryMin && job.salaryMax) {
    const cur = job.currency || 'USD';
    return `${cur} ${Number(job.salaryMin).toLocaleString()}–${Number(job.salaryMax).toLocaleString()}`;
  }
  if (job.salaryMin) {
    return `${job.currency || 'USD'} ${Number(job.salaryMin).toLocaleString()}+`;
  }
  return null;
};

export const JobCard = ({
  job,
  isSaved = false,
  onToggleSave,
  matchScore = null,
}) => {
  const jobId = job.jobId || job.id;
  const accent = job.primaryColor || getDeterministicBrandColor(job.companyName || job.companyId);
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const salaryLabel = formatSalary(job);
  const expLabel =
    job.experienceMin !== undefined && job.experienceMax !== undefined
      ? `${job.experienceMin}–${job.experienceMax}y`
      : job.experienceLevel || null;
  const batches = Array.isArray(job.eligibleBatches) ? job.eligibleBatches : [];
  const postedDt = new Date(job.postedAt || job.firstSeenAt || 0);
  const isNew = !Number.isNaN(postedDt.getTime()) && (Date.now() - postedDt.getTime()) <= 48 * 3600000;
  const isSpecificUrl = (u) => {
    if (!u || !/^https?:\/\//i.test(u)) return false;
    try {
      const parsed = new URL(u);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      // Block known aggregator / job-board intermediary hosts
      const AGGREGATOR_HOSTS = new Set([
        'hiredoor.in', 'hiredoor.io', 'naukri.com', 'linkedin.com', 'in.linkedin.com',
        'indeed.com', 'in.indeed.com', 'internshala.com', 'unstop.com', 'foundit.in',
        'shine.com', 'timesjobs.com', 'glassdoor.com', 'remotive.com', 'remoteok.com',
        'arbeitnow.com', 'himalayas.app', 'jobicy.com', 'weworkremotely.com', 'adzuna.in',
        'adzuna.com', 'jooble.org', 'careerjet.co.in', 'simplyhired.com', 'talent.com',
        'facebook.com', 'twitter.com', 'x.com', 'instagram.com', 'youtube.com', 'youtu.be',
        'whatsapp.com', 'wa.me', 't.me', 'telegram.me', 'discord.gg', 'discord.com',
        'play.google.com', 'apps.apple.com',
      ]);
      if (AGGREGATOR_HOSTS.has(host)) return false;
      if ((!parsed.pathname || parsed.pathname === '/') && !parsed.search) return false;
      if (
        /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:company\/)?(?:careers?|jobs?|join-us|openings?|work-with-us)\/?$/i.test(
          parsed.pathname || ''
        ) &&
        !/[?&](?:gh_jid|jobId|ashby_jid|lever)=/i.test(parsed.search || '')
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };
  const candidateUrl =
    [job.originalApplyUrl, job.directApplyUrl, job.companyApplyUrl, job.applyUrl].find(isSpecificUrl) ||
    job.applyUrl ||
    job.careersUrl ||
    job.sourceUrl ||
    job.officialWebsite ||
    '';
  const directApplyUrl = /^https?:\/\//i.test(candidateUrl) ? candidateUrl : '';

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = job.applyUrl || `${window.location.origin}/app/recruitment/jobs/${encodeURIComponent(jobId)}`;
    if (navigator.share) {
      navigator.share({ title: `${job.title} at ${job.companyName || job.companyId}`, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success('Job link copied');
    }
  };

  return (
    <Card
      variant="interactive"
      className="h-full rounded-xl flex flex-col justify-between overflow-hidden group relative border-slate-300/90 dark:border-[#2A3B5C]"
    >
      {/* Subtle brand aurora glow (crisp white in light mode, rich glow in dark mode) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-10 dark:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(ellipse 85% 60% at 85% 15%, ${accent}24 0%, transparent 65%), radial-gradient(ellipse 70% 50% at 20% 95%, ${accent}14 0%, transparent 65%)`,
        }}
        aria-hidden="true"
      />

      <div className="h-[2px] w-full shrink-0 relative z-10" style={{ backgroundColor: accent }} aria-hidden="true" />

      <div className="p-3.5 sm:p-3 flex-1 flex flex-col gap-2 sm:gap-1.5 relative z-10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CompanyAvatar
              name={job.companyName || job.companyId}
              logoUrl={job.logoUrl}
              primaryColor={accent}
              size="sm"
            />
            <div className="min-w-0">
              <Link
                to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
                title={job.title}
                className="block font-semibold text-sm sm:text-[13px] text-slate-900 dark:text-[#F4F6FC] hover:text-indigo-600 dark:hover:text-[#748BFF] transition-colors line-clamp-1 leading-snug"
              >
                {job.title}
              </Link>
              <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">
                <Link
                  to={`/app/recruitment/companies/${encodeURIComponent(job.companyId || '')}`}
                  className="font-medium text-slate-700 dark:text-slate-200 hover:underline truncate"
                >
                  {job.companyName || job.companyId}
                </Link>
                {job.companyVerified && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 dark:text-[#748BFF] shrink-0" title="Verified Company" />
                )}
                {job.source && job.source !== 'manual' && (
                  <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400 dark:text-[#B4BFD6]/80 shrink-0">
                    {String(job.source).replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share job"
              className="p-2.5 sm:p-1.5 rounded-md border border-slate-200 dark:border-[#24324E] text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleSave?.(job);
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
              className={`p-2.5 sm:p-1.5 rounded-md border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-500/20 dark:border-indigo-400/40 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-[#24324E] text-slate-400 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
          {(job.location || job.country) && (
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{job.location || job.country}</span>
            </span>
          )}
          {expLabel && (
            <span className="inline-flex items-center gap-1 capitalize">
              <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{expLabel}</span>
            </span>
          )}
          {salaryLabel && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <Banknote className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[110px]">{salaryLabel}</span>
            </span>
          )}
          {batches.length > 0 && (
            <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
              <GraduationCap className="w-3 h-3 shrink-0" />
              <span>{batches.slice(0, 2).join(', ')}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {isNew && (
            <Badge className="text-[10px] px-1.5 py-0 bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30">
              New
            </Badge>
          )}
          {job.workMode && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
              {job.workMode}
            </Badge>
          )}
          {job.employmentType && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
              {job.employmentType}
            </Badge>
          )}
          {typeof matchScore === 'number' && (
            <Badge className="text-[10px] px-1.5 py-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
              {matchScore}%
            </Badge>
          )}
          {skills.slice(0, 2).map((skill) => (
            <Badge
              key={skill}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 bg-slate-100 dark:bg-[#1A2540] text-slate-700 dark:text-slate-200"
            >
              {skill}
            </Badge>
          ))}
          {skills.length > 2 && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              +{skills.length - 2}
            </span>
          )}
        </div>
      </div>

      <div className="px-3 py-2 border-t border-slate-200/80 dark:border-[#2A3B5C] flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#11182B]/80 relative z-10">
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-[#B4BFD6]">
          <Clock className="w-3 h-3" />
          {formatPostedDate(job.postedAt || job.firstSeenAt)}
        </span>

        <div className="flex items-center gap-2">
          <Link
            to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
            className="text-xs sm:text-[11px] font-medium text-slate-600 dark:text-[#B4BFD6] hover:text-indigo-600 dark:hover:text-[#748BFF] px-2.5 py-2 sm:px-1.5 sm:py-1"
          >
            Details
          </Link>
          {directApplyUrl ? (
            <a
              href={directApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button size="sm" className="h-9 sm:h-7 px-3.5 sm:px-3 text-xs sm:text-[11px] gap-1.5 sm:gap-1 bg-indigo-600 hover:bg-indigo-500 dark:bg-[#5064F5] dark:hover:bg-[#748BFF] text-white rounded-lg">
                <span>Apply Now</span>
                <ExternalLink className="w-3 h-3" />
              </Button>
            </a>
          ) : (
            <span className="text-[10px] font-medium text-slate-400 px-1.5 py-1">
              Application Link Unavailable
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};
