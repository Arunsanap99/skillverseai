import React from 'react';
import { Search, MapPin, Building2, Code2, RotateCcw, ChevronDown } from 'lucide-react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

const SelectField = ({ label, value, onChange, children, isActive = false }) => (
  <div className="relative">
    <select
      aria-label={label}
      value={value}
      onChange={onChange}
      className={`h-9 appearance-none rounded-lg border pl-3 pr-8 text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
        isActive
          ? 'border-indigo-500/50 bg-indigo-50/70 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:text-indigo-300'
          : 'border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-[#24324E] dark:bg-[#151E35] dark:text-slate-200 dark:hover:border-slate-600'
      }`}
    >
      {children}
    </select>
    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
);

export const JobFiltersBar = ({
  filters,
  onChange,
  onReset,
  hideExperience = false,
  hideWorkMode = false,
  hideEmploymentType = false,
}) => {
  const update = (key, value) => onChange({ ...filters, [key]: value, page: 1 });

  const activeCount = [
    filters.q,
    filters.company,
    filters.skill,
    filters.location,
    !hideExperience && filters.experienceLevel && filters.experienceLevel !== 'all' ? filters.experienceLevel : '',
    !hideWorkMode && filters.workMode && filters.workMode !== 'all' ? filters.workMode : '',
    !hideEmploymentType && filters.employmentType && filters.employmentType !== 'all' ? filters.employmentType : '',
    filters.postedWithin && filters.postedWithin !== 'all' ? filters.postedWithin : '',
    filters.graduationBatch && filters.graduationBatch !== 'all' ? filters.graduationBatch : '',
  ].filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 space-y-3 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <Input
            value={filters.q || ''}
            onChange={(e) => update('q', e.target.value)}
            placeholder="Job title or keyword..."
            className="h-10 pl-9 text-[13px] rounded-xl border-slate-200/90 dark:border-[#24324E] bg-slate-50/60 dark:bg-[#0D1426] focus:bg-white dark:focus:bg-[#11182B]"
          />
        </div>
        <div className="relative">
          <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <Input
            value={filters.company || ''}
            onChange={(e) => update('company', e.target.value)}
            placeholder="Company name..."
            className="h-10 pl-9 text-[13px] rounded-xl border-slate-200/90 dark:border-[#24324E] bg-slate-50/60 dark:bg-[#0D1426] focus:bg-white dark:focus:bg-[#11182B]"
          />
        </div>
        <div className="relative">
          <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <Input
            value={filters.skill || ''}
            onChange={(e) => update('skill', e.target.value)}
            placeholder="Skill (React, Python...)"
            className="h-10 pl-9 text-[13px] rounded-xl border-slate-200/90 dark:border-[#24324E] bg-slate-50/60 dark:bg-[#0D1426] focus:bg-white dark:focus:bg-[#11182B]"
          />
        </div>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <Input
            value={filters.location || ''}
            onChange={(e) => update('location', e.target.value)}
            placeholder="City or country..."
            className="h-10 pl-9 text-[13px] rounded-xl border-slate-200/90 dark:border-[#24324E] bg-slate-50/60 dark:bg-[#0D1426] focus:bg-white dark:focus:bg-[#11182B]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1E2B45]">
        {!hideExperience && (
          <SelectField
            label="Experience level"
            value={filters.experienceLevel || 'all'}
            onChange={(e) => update('experienceLevel', e.target.value)}
            isActive={Boolean(filters.experienceLevel && filters.experienceLevel !== 'all')}
          >
            <option value="all">All Experience</option>
            <option value="fresher">Fresher (0–1 yr)</option>
            <option value="internship">Internship</option>
            <option value="junior">Junior (1–3 yrs)</option>
            <option value="experienced">Experienced (3+ yrs)</option>
            <option value="senior">Senior / Lead</option>
          </SelectField>
        )}

        {!hideWorkMode && (
          <SelectField
            label="Work mode"
            value={filters.workMode || 'all'}
            onChange={(e) => update('workMode', e.target.value)}
            isActive={Boolean(filters.workMode && filters.workMode !== 'all')}
          >
            <option value="all">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </SelectField>
        )}

        {!hideEmploymentType && (
          <SelectField
            label="Employment type"
            value={filters.employmentType || 'all'}
            onChange={(e) => update('employmentType', e.target.value)}
            isActive={Boolean(filters.employmentType && filters.employmentType !== 'all')}
          >
            <option value="all">All Types</option>
            <option value="full-time">Full-Time</option>
            <option value="internship">Internship</option>
            <option value="contract">Contract</option>
            <option value="part-time">Part-Time</option>
          </SelectField>
        )}

        <SelectField
          label="Posted within"
          value={filters.postedWithin || 'all'}
          onChange={(e) => update('postedWithin', e.target.value)}
          isActive={Boolean(filters.postedWithin && filters.postedWithin !== 'all')}
        >
          <option value="all">Any Time</option>
          <option value="today">Today</option>
          <option value="24h">Last 24 Hours</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
        </SelectField>

        <SelectField
          label="Graduation batch"
          value={filters.graduationBatch || 'all'}
          onChange={(e) => update('graduationBatch', e.target.value)}
          isActive={Boolean(filters.graduationBatch && filters.graduationBatch !== 'all')}
        >
          <option value="all">All Batches</option>
          <option value="2024">2024 Batch</option>
          <option value="2025">2025 Batch</option>
          <option value="2026">2026 Batch</option>
          <option value="2027">2027 Batch</option>
        </SelectField>

        <div className="flex items-center gap-2 ml-auto">
          <SelectField
            label="Sort jobs"
            value={filters.sort || 'newest'}
            onChange={(e) => update('sort', e.target.value)}
          >
            <option value="pay_listed">Salary listed first</option>
            <option value="newest">Sort: Most Recent</option>
            <option value="salary_desc">Sort: Highest Salary</option>
            <option value="title_asc">Sort: Title A–Z</option>
          </SelectField>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={activeCount === 0}
            className="h-9 px-3 text-xs gap-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151E35] disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
            {activeCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-semibold">
                {activeCount}
              </span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
