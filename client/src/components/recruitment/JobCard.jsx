import { checkedAt, decodeHtmlEntities, employerLink, resolveApplyTarget, salaryLabel as formatSalary } from './jobDisplay';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  Bookmark,
  ExternalLink,
  BadgeCheck,
  Banknote,
  Share2,
  GraduationCap,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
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

export const JobCard = ({
  job,
  isSaved = false,
  onToggleSave,
  matchScore = null,
}) => {
  const jobId = job.jobId || job.id;
  const accent = job.primaryColor || getDeterministicBrandColor(job.companyName || job.companyId);
  const detailsUrl = `/app/recruitment/jobs/${encodeURIComponent(jobId)}`;
  const salaryLabel = formatSalary(job);
  const expLabel =
    job.experienceMin != null && job.experienceMax != null
      ? `${job.experienceMin}–${job.experienceMax}y`
      : job.experienceLevel || null;
  const batches = Array.isArray(job.eligibleBatches) ? job.eligibleBatches : [];
  const postedDt = new Date(job.postedAt || job.firstSeenAt || 0);
  const isNew = !Number.isNaN(postedDt.getTime()) && (Date.now() - postedDt.getTime()) <= 48 * 3600000;
  const applyTarget = resolveApplyTarget(job);
  const directApplyUrl = applyTarget.url;

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = directApplyUrl || `${window.location.origin}/app/recruitment/jobs/${encodeURIComponent(jobId)}`;
    if (navigator.share) {
      navigator.share({ title: `${job.title} at ${job.companyName || job.companyId}`, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success('Job link copied');
    }
  };

  return (
    <Card
      className="action-card flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#dce3ee] bg-white shadow-[0_2px_5px_rgba(15,23,42,0.04)] dark:bg-[#121b2e] dark:border-[#2b3953] dark:shadow-none"
    >
      <div className="flex flex-1 flex-col gap-2 px-3.5 pt-3 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <CompanyAvatar
              name={job.companyName || job.companyId}
              logoUrl={job.logoUrl}
              primaryColor={accent}
              size="sm" className="!size-10 !rounded-xl"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-sm">
                <Link
                  to={`/app/recruitment/companies/${encodeURIComponent(job.companyId || '')}`}
                  className="font-semibold text-slate-800 dark:text-slate-100 hover:underline truncate"
                >
                  {decodeHtmlEntities(job.companyName || job.companyId)}
                </Link>
                {job.companyVerified && (
                  <BadgeCheck className="size-3.5 fill-indigo-500 text-white dark:fill-indigo-400 dark:text-[#0d1424] shrink-0" title="Verified Company" />
                )}
              </div>
              {job.source && job.source !== 'manual' && (
                <span className="mt-0.5 block truncate text-xs capitalize text-slate-500 dark:text-slate-400 leading-4">
                  {String(job.source).replace(/_/g, ' ')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share job"
              className="p-2 rounded-lg border border-slate-200 dark:border-[#32405b] text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleSave?.(job);
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-500/20 dark:border-indigo-400/40 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-[#32405b] text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <Link to={detailsUrl} title={decodeHtmlEntities(job.title)}
          className="line-clamp-2 break-words text-[15px] font-semibold leading-5 tracking-tight text-slate-950 dark:text-slate-50 hover:text-purple-primary">
          {decodeHtmlEntities(job.title)}
        </Link>
        <div className={`flex items-center gap-x-3 gap-y-1 text-[13px] leading-5 text-slate-600 dark:text-slate-300 ${batches.length ? "flex-wrap" : ""}`}>
          {(job.location || job.country) && (
            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
              <MapPin className="size-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span title={decodeHtmlEntities(job.location || job.country)} className="truncate">{decodeHtmlEntities(job.location || job.country)}</span>
            </span>
          )}
          {expLabel && (
            <span className="inline-flex items-center gap-1 shrink-0 capitalize">
              <Briefcase className="size-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>{expLabel}</span>
            </span>
          )}
          {batches.length > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0 text-indigo-600 dark:text-indigo-400 font-medium">
              <GraduationCap className="w-3 h-3 shrink-0" />
              <span>{batches.slice(0, 2).join(', ')}</span>
            </span>
          )}
        </div>

        <div className="flex items-start gap-1.5 text-[13px] font-semibold leading-5 tabular-nums">
          <Banknote className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
          {salaryLabel === 'Not disclosed' ? (
            <span className="font-normal text-app-muted">Salary not listed</span>
          ) : (
            <Link to={detailsUrl} title={job.salaryText || salaryLabel}
              className="break-words text-emerald-800 dark:text-emerald-300 hover:underline underline-offset-4">
              {job.salaryText?.includes(' · ') ? 'View regional pay ranges' : salaryLabel}
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 empty:hidden">
          {isNew && (
            <Badge className="text-xs px-2 py-0.5 bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30">
              New
            </Badge>
          )}
          {job.workMode && (
            <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize bg-slate-50 text-slate-700 border-slate-200 dark:border-[#303f5b] dark:bg-[#1b2840] dark:text-slate-200">
              {job.workMode}
            </Badge>
          )}
          {job.employmentType && (
            <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize bg-slate-50 text-slate-700 border-slate-200 dark:border-[#303f5b] dark:bg-[#1b2840] dark:text-slate-200">
              {job.employmentType.replace(/^(full|part)[-_ ]?time$/i, '$1-Time')}
            </Badge>
          )}
          {typeof matchScore === 'number' && (
            <Badge className="text-xs px-2 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
              {matchScore}%
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-2 text-xs text-slate-600 dark:text-app-muted">
        <span title={checkedAt(job)}>{job.postedAt ? 'Posted ' + formatPostedDate(job.postedAt) : checkedAt(job) && 'Seen ' + checkedAt(job)}</span>
        {employerLink(job.officialWebsite) && <a href={employerLink(job.officialWebsite)} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium hover:text-purple-primary hover:underline">Company site <ExternalLink className="size-3" /></a>}
      </div>
      <div className="border-t border-app-border bg-slate-50/60 px-3.5 py-2 dark:bg-[#10192a]">
        <div className="flex items-center justify-between gap-2">
          <Link to={detailsUrl} className="text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline">View details</Link>
          {directApplyUrl && applyTarget.isDirect ? (
            <a
              href={directApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Apply directly on official employer / ATS site"
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >Apply Now <ExternalLink className="size-3.5" /></a>
          ) : directApplyUrl ? (
            <a
              href={directApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Direct application unavailable — opens original job listing"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-app-border bg-app-card px-2.5 text-xs font-semibold text-app-text hover:bg-app-hover transition-colors"
            >Original Job Listing <ExternalLink className="size-3" /></a>
          ) : (
            <span className="text-[11px] font-medium text-app-muted px-1.5 py-0.5">
              Direct Application Unavailable
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};
