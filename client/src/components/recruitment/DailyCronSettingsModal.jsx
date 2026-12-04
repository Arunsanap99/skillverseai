import React, { useEffect, useState } from 'react';
import { Clock, Play, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

function cronToTime(cron) {
  const parts = String(cron || '').trim().split(/\s+/);
  if (parts.length >= 2) {
    const m = String(Number(parts[0]) || 0).padStart(2, '0');
    const h = String(Number(parts[1]) || 0).padStart(2, '0');
    if (/^\d{2}$/.test(h) && /^\d{2}$/.test(m)) return `${h}:${m}`;
  }
  return '03:00';
}

function timeToCron(timeStr) {
  const [hStr = '03', mStr = '00'] = String(timeStr || '03:00').split(':');
  return `${Number(mStr) || 0} ${Number(hStr) || 0} * * *`;
}

export function DailyCronSettingsModal({ isOpen, settings, autoSyncCount = 0, onClose, onSaved, onRunNow }) {
  const [execTime, setExecTime] = useState('03:00');
  const [autoScan, setAutoScan] = useState(false);
  const [postedWithin, setPostedWithin] = useState('2d');
  const [experienceLevel, setExperienceLevel] = useState('fresher');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setExecTime(cronToTime(settings?.cron));
    setAutoScan(Boolean(settings?.autoScan));
    setPostedWithin(settings?.defaultPostedWithin || '2d');
    setExperienceLevel(settings?.defaultExperienceLevel || 'fresher');
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await recruitmentService.updateAdminSettings({
        autoScan,
        cron: timeToCron(execTime),
        timezone: 'Asia/Kolkata',
        defaultPostedWithin: postedWithin,
        defaultExperienceLevel: experienceLevel,
      });
      toast.success('Daily cron schedule saved');
      if (onSaved) await onSaved();
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Automated Daily Cron Job Settings"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#F4F6FC] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-blue-500" />
            <h2 className="text-base font-bold">Automated Daily Cron Job Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cron settings modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Configure the daily cron job that automatically crawls and fetches the latest jobs for all companies where{' '}
            <strong className="text-slate-800 dark:text-slate-200">Daily Auto-Sync</strong> is enabled.
          </p>

          {/* Daily Execution Time */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              <span>Daily Execution Time (24h format):</span>
            </label>
            <input
              type="time"
              value={execTime}
              onChange={(e) => setExecTime(e.target.value)}
              className="h-10 w-44 px-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#161F33] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-500">
              Runs automatically every day at this exact time (e.g. 03:00 AM IST).
            </p>
          </div>

          {/* Enable Cron Scheduler */}
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoScan}
              onChange={(e) => setAutoScan(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600"
            />
            <span className="text-xs sm:text-sm font-medium">Enable Cron Scheduler Active</span>
          </label>

          {/* Default Daily Scrape Filters */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#131C31] space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Default Daily Scrape Filters
            </p>
            <div className="space-y-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">Scrape Jobs Posted Within:</label>
              <select
                value={postedWithin}
                onChange={(e) => setPostedWithin(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-xs sm:text-sm"
              >
                <option value="2d">Last 2 Days (Recommended)</option>
                <option value="7d">Last 1 Week</option>
                <option value="14d">Last 2 Weeks</option>
                <option value="30d">Last 1 Month</option>
                <option value="all">All Available Roles</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-600 dark:text-slate-300">Experience Level:</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-xs sm:text-sm"
              >
                <option value="fresher">Fresher / Internship (0 yr)</option>
                <option value="internship">Internship Only</option>
                <option value="junior">Junior (1-3 Yrs)</option>
                <option value="all">All Experience Levels</option>
              </select>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-[#1E293B]" />

          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400">Companies currently enabled for auto-sync:</span>
            <span className="font-bold text-blue-500">{autoSyncCount}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1222] flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRunNow && onRunNow({ postedWithin, experienceLevel })}
            className="gap-1.5 text-xs"
          >
            <Play className="w-3.5 h-3.5" /> Run Now In Background
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Saving...' : 'Save Schedule'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
