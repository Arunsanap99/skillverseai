import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  Globe,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';

const safeHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
};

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
  const activeJobs = Number(company.activeJobs || 0);

  return (
    <Card
      variant="interactive"
      className="h-full rounded-2xl flex flex-col justify-between overflow-hidden group relative border-slate-200/90 dark:border-[#253352] bg-white dark:bg-[#0F172A]/95 shadow-sm hover:shadow-md hover:border-indigo-300/80 dark:hover:border-indigo-500/40 transition-all duration-200"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-10 dark:opacity-90 transition-opacity duration-300"
        style={{
          background: `radial-gradient(ellipse 85% 55% at 88% 10%, ${accent}22 0%, transparent 65%)`,
        }}
        aria-hidden="true"
      />
      <div
        className="h-[3px] w-full shrink-0 relative z-10"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 relative z-10">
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
                <h3 className="font-semibold text-sm leading-snug text-slate-900 dark:text-[#F4F6FC] group-hover/title:text-indigo-600 dark:group-hover/title:text-[#869BFF] transition-colors truncate">
                  {company.name}
                </h3>
                {isVerified && (
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                    title="Verified Official Company"
                  />
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {domainLabel || company.industry || 'Technology'}
              </p>
            </div>
          </Link>

          {company.atsProvider && company.atsProvider !== 'custom' ? (
            <Badge
              variant="outline"
              className="text-[9px] px-1.5 py-0.5 uppercase tracking-wide shrink-0 border-slate-200 dark:border-[#2C3C5E] bg-slate-50/80 dark:bg-[#151F38]"
            >
              {company.atsProvider}
            </Badge>
          ) : isVerified ? (
            <Badge
              variant="outline"
              className="text-[9px] px-1.5 py-0.5 shrink-0 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10"
            >
              Verified
            </Badge>
          ) : null}
        </div>

        {/* Compact Single-Row Meta: Industry + Country */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 min-w-0">
          {company.industry && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-[#162038] border border-slate-200/70 dark:border-[#243250] truncate max-w-[140px]">
              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{company.industry}</span>
            </span>
          )}
          {locationLabel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-[#162038] border border-slate-200/70 dark:border-[#243250] truncate max-w-[110px]">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{locationLabel}</span>
            </span>
          )}
        </div>

        {/* Single-Line Primary Contact (only when email or phone exists) */}
        {(primaryEmail || primaryPhone) && (
          <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300 min-w-0 truncate">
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

        {/* Direct Official Apply / Careers & Website Links (single row) */}
        <div className="flex items-center gap-1.5 pt-0.5">
          {careersUrl ? (
            <a
              href={careersUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:text-[#96A8FF] border border-indigo-200/80 dark:border-indigo-500/30 transition-colors"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              Apply / Careers
            </a>
          ) : activeJobs > 0 ? (
            <Link
              to={profilePath}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:text-[#96A8FF] border border-indigo-200/80 dark:border-indigo-500/30 transition-colors"
            >
              <Briefcase className="w-3 h-3 shrink-0" />
              Apply ({activeJobs} Jobs)
            </Link>
          ) : null}
          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-[#162038] dark:hover:bg-indigo-500/15 dark:text-slate-200 dark:hover:text-[#869BFF] border border-slate-200/80 dark:border-[#263556] transition-colors"
            >
              <Globe className="w-3 h-3 shrink-0" />
              Website
            </a>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-3.5 py-2 border-t border-slate-200/80 dark:border-[#22304E] flex items-center justify-between text-[11px] bg-slate-50/75 dark:bg-[#11192E]/90 relative z-10">
        <span
          className={`inline-flex items-center gap-1 font-medium ${
            activeJobs > 0
              ? 'text-indigo-600 dark:text-[#7F94FF]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Briefcase className="w-3 h-3 shrink-0" />
          {activeJobs} {activeJobs === 1 ? 'open role' : 'open roles'}
        </span>
        <Link
          to={profilePath}
          className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-[#B4BFD6] hover:text-indigo-600 dark:hover:text-[#869BFF] transition-colors"
        >
          View Profile
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </Card>
  );
};
