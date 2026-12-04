import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Briefcase, CheckCircle2, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CompanyAvatar, getDeterministicBrandColor } from './CompanyAvatar';

export const CompanyCard = ({ company }) => {
  const companyId = company.companyId || company.id;
  const accent = company.primaryColor || getDeterministicBrandColor(company.name);

  return (
    <Link to={`/app/recruitment/companies/${encodeURIComponent(companyId)}`} className="block h-full">
      <Card variant="interactive" className="h-full flex flex-col justify-between overflow-hidden">
        <div className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} aria-hidden="true" />
        <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CompanyAvatar
                name={company.name}
                logoUrl={company.logoUrl}
                primaryColor={accent}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-[#F4F6FC] truncate">
                    {company.name}
                  </h3>
                  {company.verified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {company.domain || company.industry || 'Technology'}
                </p>
              </div>
            </div>
            {company.atsProvider && (
              <Badge variant="outline" className="text-[10px] uppercase shrink-0">
                {company.atsProvider}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            {company.industry && (
              <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{company.industry}</span>
              </span>
            )}
            {company.country && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{company.country}</span>
              </span>
            )}
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-[#26324B] flex items-center justify-between text-xs bg-slate-50/50 dark:bg-[#131A2B]">
          <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-[#748BFF]">
            <Briefcase className="w-3.5 h-3.5" />
            {Number(company.activeJobs || 0)} open roles
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            Profile <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </Card>
    </Link>
  );
};
