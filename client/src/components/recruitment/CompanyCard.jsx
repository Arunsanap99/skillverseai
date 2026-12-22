import { salaryLabel, checkedAt, employerLink as safeHttpUrl } from './jobDisplay';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Briefcase,
  ArrowRight,
  Globe,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';


const toEmailString = (item) => {
  if (!item) return '';
  if (typeof item === 'string') return item.trim();
  return String(item.email || item.address || '').trim();
};

const toPhonePair = (item) => {
  if (!item) return { display: '', dial: '' };
  if (typeof item === 'string') {
    const clean = item.trim();
    return { display: clean, dial: clean.replace(/[^\d+]/g, '') };
  }
  const display = String(item.display || item.phone || '').trim();
  const dial = String(item.phone || item.display || '').replace(/[^\d+]/g, '');
  return { display, dial };
};

const cleanDomainLabel = (company) => {
  const raw = company.officialDomain || company.domain || '';
  if (raw) return raw.replace(/^www\./i, '');
  const site = safeHttpUrl(company.officialWebsite || company.website);
  if (!site) return '';
  try {
    return new URL(site).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
};

export const CompanyCard = ({ company }) => {
  const companyId = company.companyId || company.id || '';
  const profilePath = companyId
    ? `/app/recruitment/companies/${encodeURIComponent(companyId)}`
    : '/app/recruitment/companies';
  const accent = company.primaryColor || getDeterministicBrandColor(company.name);

  const websiteUrl = safeHttpUrl(company.officialWebsite || company.website);
  const boardUrl = safeHttpUrl(company.careerBoards?.[0]?.careerUrl);
  const careersUrl = safeHttpUrl(company.careersUrl || company.careerUrl || boardUrl);
  const directApplyTarget = careersUrl || websiteUrl;
  const isVerified = Boolean(
    (company.verified ||
      company.verificationStatus === 'verified' ||
      company.verificationStatus === 'verified_official') &&
      directApplyTarget
  );

  const recruitmentEmails = Array.isArray(company.recruitmentEmails)
    ? company.recruitmentEmails.map(toEmailString).filter(Boolean)
    : [];
  const publicEmails = Array.isArray(company.publicEmails)
    ? company.publicEmails.map(toEmailString).filter(Boolean)
    : [];
  const primaryEmail = [...new Set([...recruitmentEmails, ...publicEmails])][0] || '';

  const phonePairs = Array.isArray(company.publicPhoneNumbers)
    ? company.publicPhoneNumbers.map(toPhonePair).filter((p) => p.display && p.dial)
    : [];
  const primaryPhone = phonePairs[0] || null;

  const locationLabel = company.country || '';
  const domainLabel = cleanDomainLabel(company);
  const opening = company.featuredJob;
  const salary = opening && salaryLabel(opening);
  const lastSeen = opening && checkedAt(opening);
  const directLink = safeHttpUrl(opening?.directApplyUrl);
  const activeJobs = Number(company.activeJobs || 0);

  return (
    <Card
      variant="interactive"
      className="action-card h-full rounded-2xl flex flex-col justify-between overflow-hidden group relative border-slate-200/90 dark:border-[#263550] bg-white dark:bg-[#111A2E] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-400/70 dark:hover:border-indigo-500/50 hover:shadow-md dark:hover:shadow-black/30 transition-all duration-200"
    >
      <div className="p-4 pb-3 flex-1 flex flex-col gap-2.5 relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <Link to={profilePath} className="flex items-center gap-2.5 min-w-0 group/title">
            <CompanyAvatar
              name={company.name}
              logoUrl={company.logoUrl}
              primaryColor={accent}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="font-semibold text-base tracking-tight leading-snug text-slate-900 dark:text-[#F4F6FC] group-hover/title:text-indigo-600 dark:group-hover/title:text-[#869BFF] transition-colors truncate">
                  {company.name}
                </h3>

              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {domainLabel || company.industry}
              </p>
            </div>
          </Link>

          {isVerified && (
            <Badge
              variant="outline"
              className="shrink-0 text-[11px] font-medium border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              Verified
            </Badge>
          )}
        </div>

        {/* Compact Single-Row Meta: Industry + Country */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-app-muted empty:hidden">
          {company.industry && (
            <span className="inline-flex min-w-0 items-center gap-1" title={company.industry}>
              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{company.industry}</span>
            </span>
          )}
          {locationLabel && (
            <span className="inline-flex min-w-0 items-center gap-1" title={locationLabel}>
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{locationLabel}</span>
            </span>
          )}
        </div>

        {/* Single-Line Primary Contact (only when email or phone exists) */}
        {(primaryEmail || primaryPhone) && (
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 min-w-0 truncate">
            {primaryEmail ? (
              <a
                href={`mailto:${primaryEmail}`}
                onClick={(e) => e.stopPropagation()}
                title={primaryEmail}
                className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-[#869BFF] truncate min-w-0"
              >
                <Mail className="w-3 h-3 text-indigo-500 shrink-0" />
                <span className="truncate">{primaryEmail}</span>
              </a>
            ) : (
              <a
                href={`tel:${primaryPhone.dial}`}
                onClick={(e) => e.stopPropagation()}
                title={primaryPhone.display}
                className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-[#869BFF] truncate min-w-0"
              >
                <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className="truncate">{primaryPhone.display}</span>
              </a>
            )}
          </div>
        )}

        {opening && (
          <div className="space-y-1 border-t border-app-border pt-2">
            <Link to={`/app/recruitment/jobs/${encodeURIComponent(opening.jobId)}`}
              title={opening.title} className="line-clamp-2 break-words text-[15px] font-semibold leading-5 hover:text-purple-primary">{opening.title}</Link>
            {opening.location && <p className="break-words text-xs text-app-muted">{opening.location}</p>}
            {salary === 'Not disclosed'
              ? <p className="text-xs text-app-muted">Salary not listed</p>
              : <p className="break-words text-[13px] font-semibold leading-5 tabular-nums text-emerald-800 dark:text-emerald-300">{salary}</p>}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 text-xs font-medium text-purple-primary empty:hidden">
          {websiteUrl && <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 hover:underline">
            <Globe className="size-4" /> Company site
          </a>}
          {careersUrl && careersUrl !== websiteUrl && <a href={careersUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 hover:underline">
            Careers <ExternalLink className="size-3.5" />
          </a>}
          {lastSeen && <span className="font-normal text-app-muted">Last seen {lastSeen}</span>}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 dark:border-[#24324E] bg-slate-50/80 dark:bg-[#0E1627] px-4 py-2.5">
        <Link to={profilePath} className="inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold tabular-nums text-indigo-600 dark:text-indigo-300 hover:underline">
          <Briefcase className="size-3.5" /> {activeJobs} {activeJobs === 1 ? 'role' : 'roles'} <ArrowRight className="size-3.5" />
        </Link>
        {directLink ? <a href={directLink} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${opening.title} at ${company.name}`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-indigo-600 dark:bg-[#5064F5] px-3 text-xs font-semibold text-white hover:bg-indigo-700 dark:hover:bg-indigo-500 transition-colors">
          Apply now <ExternalLink className="size-3.5" />
        </a> : <Link to={profilePath} className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 hover:underline">View profile</Link>}
      </div>
    </Card>
  );
};
