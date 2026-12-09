import React from 'react';
import { Search, MapPin, Building2, Code2, RotateCcw } from 'lucide-react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

export const JobFiltersBar = ({
  filters,
  onChange,
  onReset,
  hideExperience = false,
  hideWorkMode = false,
  hideEmploymentType = false,
}) => {
  const update = (key, value) => onChange({ ...filters, [key]: value, page: 1 });

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-4 space-y-3 mb-5 shadow-2xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={filters.q || ''}
            onChange={(e) => update('q', e.target.value)}
            placeholder="Job title or keyword..."
            className="pl-9"
          />
        </div>
        <div className="relative">
          <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={filters.company || ''}
            onChange={(e) => update('company', e.target.value)}
            placeholder="Company name..."
            className="pl-9"
          />
        </div>
        <div className="relative">
          <Code2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={filters.skill || ''}
            onChange={(e) => update('skill', e.target.value)}
            placeholder="Skill (React, Python...)"
            className="pl-9"
          />
        </div>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={filters.location || ''}
            onChange={(e) => update('location', e.target.value)}
            placeholder="City or country..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {!hideExperience && (
          <select
            aria-label="Experience level"
            value={filters.experienceLevel || 'all'}
            onChange={(e) => update('experienceLevel', e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Experience</option>
            <option value="fresher">Fresher (0–1 yr)</option>
            <option value="internship">Internship</option>
            <option value="junior">Junior (1–3 yrs)</option>
            <option value="experienced">Experienced (3+ yrs)</option>
            <option value="senior">Senior / Lead</option>
          </select>
        )}

        {!hideWorkMode && (
          <select
            aria-label="Work mode"
            value={filters.workMode || 'all'}
            onChange={(e) => update('workMode', e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        )}

        {!hideEmploymentType && (
          <select
            aria-label="Employment type"
            value={filters.employmentType || 'all'}
            onChange={(e) => update('employmentType', e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Types</option>
            <option value="full-time">Full-Time</option>
            <option value="internship">Internship</option>
            <option value="contract">Contract</option>
            <option value="part-time">Part-Time</option>
          </select>
        )}

        <select
          aria-label="Posted within"
          value={filters.postedWithin || 'all'}
          onChange={(e) => update('postedWithin', e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="all">Any Time</option>
          <option value="today">Today</option>
          <option value="24h">Last 24 Hours</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
        </select>

        <select
          aria-label="Graduation batch"
          value={filters.graduationBatch || 'all'}
          onChange={(e) => update('graduationBatch', e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="all">All Batches</option>
          <option value="2024">2024 Batch</option>
          <option value="2025">2025 Batch</option>
          <option value="2026">2026 Batch</option>
          <option value="2027">2027 Batch</option>
        </select>

        <select
          aria-label="Sort jobs"
          value={filters.sort || 'newest'}
          onChange={(e) => update('sort', e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="newest">Sort: Most Recent</option>
          <option value="salary_desc">Sort: Highest Salary</option>
          <option value="title_asc">Sort: Title A–Z</option>
        </select>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="h-9 text-xs gap-1.5 ml-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </Button>
      </div>
    </div>
  );
};
