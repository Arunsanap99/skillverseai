import React, { useState } from 'react';
import { Briefcase, Calendar, GraduationCap, Play, RefreshCw, X } from 'lucide-react';
import { Button } from '../ui/Button';

const POSTED_OPTIONS = [
  { value: '2d', label: 'Last 2 Days (Recommended)' },
  { value: '7d', label: 'Last 1 Week' },
  { value: '14d', label: 'Last 2 Weeks' },
  { value: '30d', label: 'Last 1 Month' },
  { value: 'all', label: 'All Available Roles' },
];

export function SyncCompanyJobsModal({ isOpen, company, onClose, onStart }) {
  const [postedWithin, setPostedWithin] = useState('14d');
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !company) return null;

  const handleStart = async () => {
    setSubmitting(true);
    try {
      await onStart({
        postedWithin,
        experienceLevel,
        category,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Sync Jobs: ${company.name}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#F4F6FC] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RefreshCw className="w-4 h-4 text-blue-500 shrink-0" />
            <h2 className="text-base font-bold truncate">Sync Jobs: {company.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sync Jobs modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Choose the filter parameters to crawl and parse postings from{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">{company.name}</span>{' '}
            ({company.atsProvider || 'scraped'}):
          </p>

          {/* Jobs Posted Within */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              <span>Jobs Posted Within:</span>
            </label>
            <div className="space-y-1.5">
              {POSTED_OPTIONS.map((opt) => {
                const selected = postedWithin === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPostedWithin(opt.value)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/40'
                        : 'border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#131C31] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-[#3B4E75]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Experience Level */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
              <span>Experience Level:</span>
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#131C31] text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Experience Levels</option>
              <option value="fresher">Fresher (0-1 Yrs)</option>
              <option value="internship">Internship</option>
              <option value="junior">Junior (1-3 Yrs)</option>
              <option value="experienced">Experienced (3+ Yrs)</option>
            </select>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Briefcase className="w-3.5 h-3.5 text-amber-500" />
              <span>Category:</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#131C31] text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles (Tech &amp; Non-Tech)</option>
              <option value="tech">Tech &amp; Engineering</option>
              <option value="non-tech">Non-Tech &amp; Business</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1222] flex items-center justify-end gap-2.5">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleStart}
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {submitting ? 'Starting...' : 'Start Scrape'}
          </Button>
        </div>
      </div>
    </div>
  );
}
