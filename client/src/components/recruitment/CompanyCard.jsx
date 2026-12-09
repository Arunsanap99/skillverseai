import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Briefcase, CheckCircle2, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';

export const CompanyCard = ({ company }) => {
  const companyId = company.companyId || company.id || '';
  const accent = company.primaryColor || getDeterministicBrandColor(company.name);

  return (
    <Link to={companyId ? `/app/recruitment/companies/${encodeURIComponent(companyId)}` : '/app/recruitment/companies'} className="block h-full">
      <Card
        variant="interactive"
        className="h-full rounded-xl flex flex-col justify-between overflow-hidden group relative border-slate-300/90 dark:border-[#2A3B5C]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-10 dark:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse 85% 60% at 85% 15%, ${accent}20 0%, transparent 65%)`,
          }}
          aria-hidden="true"
        />
        <div className="h-[2px] w-full shrink-0 relative z-10" style={{ backgroundColor: accent }} aria-hidden="true" />
        <div className="p-3 flex-1 flex flex-col gap-1.5 relative z-10">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <CompanyAvatar
                name={company.name}
                logoUrl={company.logoUrl}
                primaryColor={accent}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-[#F4F6FC] truncate">
                    {company.name}
                  </h3>
                  {company.verified && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {company.domain || company.industry || 'Technology'}
                </p>
              </div>
            </div>
            {company.atsProvider && (
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 uppercase shrink-0">
                {company.atsProvider}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            {company.industry && (
              <span className="inline-flex items-center gap-1 truncate max-w-[130px]">
                <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{company.industry}</span>
              </span>
            )}
            {company.country && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate max-w-[90px]">{company.country}</span>
              </span>
            )}
          </div>
        </div>

        <div className="px-3 py-2 border-t border-slate-200/80 dark:border-[#2A3B5C] flex items-center justify-between text-[11px] bg-slate-50/70 dark:bg-[#11182B]/80 relative z-10">
          <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-[#748BFF]">
            <Briefcase className="w-3 h-3" />
            {Number(company.activeJobs || 0)} open roles
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-[#B4BFD6] group-hover:text-indigo-500 dark:group-hover:text-[#748BFF] transition-colors">
            Profile <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Card>
    </Link>
  );
};
