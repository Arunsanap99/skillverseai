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
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';

const formatPostedDate = (value) => {
  if (!value) return 'Recently posted';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  const diffDays = Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const formatSalary = (job) => {
  if (job.salaryText) return job.salaryText;
  if (job.salaryMin && job.salaryMax) {
    const cur = job.currency || 'USD';
    return `${cur} ${Number(job.salaryMin).toLocaleString()} – ${Number(job.salaryMax).toLocaleString()}`;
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
      ? `${job.experienceMin}–${job.experienceMax} yrs`
      : job.experienceLevel || null;

  return (
    <Card
      variant="interactive"
      className="h-full flex flex-col justify-between overflow-hidden group"
    >
      <div
        className="h-1 w-full shrink-0"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />

      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <CompanyAvatar
              name={job.companyName || job.companyId}
              logoUrl={job.logoUrl}
              primaryColor={accent}
              size="md"
            />
            <div className="min-w-0">
              <Link
                to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
                className="block font-semibold text-sm sm:text-base text-slate-900 dark:text-[#F4F6FC] hover:text-indigo-600 dark:hover:text-[#748BFF] transition-colors line-clamp-2 leading-snug"
              >
                {job.title}
              </Link>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600 dark:text-slate-300 truncate">
                <Link
                  to={`/app/recruitment/companies/${encodeURIComponent(job.companyId || '')}`}
                  className="font-medium hover:underline truncate"
                >
                  {job.companyName || job.companyId}
                </Link>
                {job.companyVerified && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" title="Verified Company" />
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSave?.(job);
            }}
            aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
            className={`p-2 rounded-lg border transition-colors shrink-0 ${
              isSaved
                ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-500/20 dark:border-indigo-400/40 dark:text-indigo-300'
                : 'border-slate-200 dark:border-[#34435E] text-slate-400 hover:text-slate-700 dark:hover:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          {(job.location || job.country) && (
            <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{job.location || job.country}</span>
            </span>
          )}
          {expLabel && (
            <span className="inline-flex items-center gap-1 capitalize">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{expLabel}</span>
            </span>
          )}
          {salaryLabel && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span>{salaryLabel}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {job.workMode && (
            <Badge variant="outline" className="text-[11px] capitalize">
              {job.workMode}
            </Badge>
          )}
          {job.employmentType && (
            <Badge variant="outline" className="text-[11px] capitalize">
              {job.employmentType}
            </Badge>
          )}
          {typeof matchScore === 'number' && (
            <Badge className="text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
              {matchScore}% Match
            </Badge>
          )}
          {skills.slice(0, 3).map((skill) => (
            <Badge
              key={skill}
              variant="secondary"
              className="text-[11px] bg-slate-100 dark:bg-[#23314D] text-slate-700 dark:text-slate-200"
            >
              {skill}
            </Badge>
          ))}
          {skills.length > 3 && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              +{skills.length - 3}
            </span>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-[#26324B] flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-[#131A2B]">
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
          <Clock className="w-3 h-3" />
          {formatPostedDate(job.postedAt || job.firstSeenAt)}
        </span>

        <div className="flex items-center gap-2">
          <Link
            to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-[#748BFF] px-2 py-1"
          >
            Details
          </Link>
          {job.applyUrl ? (
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button size="sm" className="h-8 px-3 text-xs gap-1">
                <span>Apply Now</span>
                <ExternalLink className="w-3 h-3" />
              </Button>
            </a>
          ) : (
            <Link to={`/app/recruitment/jobs/${encodeURIComponent(jobId)}`}>
              <Button size="sm" variant="outline" className="h-8 px-3 text-xs">
                View Role
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
};
