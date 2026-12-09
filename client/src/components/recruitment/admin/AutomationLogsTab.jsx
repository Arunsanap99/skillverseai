import React, { useMemo, useState } from 'react';
import {
  Clock,
  History,
  AlertTriangle,
  Play,
  RotateCcw,
  Save,
  Download,
  Building2,
  Briefcase,
  Zap,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';

export function AutomationLogsTab({
  settings = {},
  stats = {},
  scans = [],
  errors = [],
  autoSyncCount = 0,
  totalCompaniesCount = 0,
  onSaveSettings,
  onRunManualScan,
  onRetryFailed,
  onOpenTerminal,
}) {
  const [subTab, setSubTab] = useState('scheduler'); // 'scheduler' | 'history' | 'errors'
  const [statusFilter, setStatusFilter] = useState('all');

  const cronToTime = (cron) => {
    const parts = String(cron || '0 3 * * *').trim().split(/\s+/);
    const m = String(Number(parts[0]) || 0).padStart(2, '0');
    const h = String(Number(parts[1]) || 0).padStart(2, '0');
    return /^\d{2}$/.test(h) && /^\d{2}$/.test(m) ? `${h}:${m}` : '03:00';
  };

  const [autoScan, setAutoScan] = useState(Boolean(settings.autoScan));
  const [execTime, setExecTime] = useState(cronToTime(settings.cron));
  const [timezone, setTimezone] = useState(settings.timezone || 'Asia/Kolkata');
  const [postedWithin, setPostedWithin] = useState(settings.defaultPostedWithin || '2d');
  const [experienceLevel, setExperienceLevel] = useState(settings.defaultExperienceLevel || 'fresher');

  const [hStr = '03', mStr = '00'] = String(execTime || '03:00').split(':');
  const cronExpr = `${Number(mStr) || 0} ${Number(hStr) || 0} * * *`;

  const filteredScans = useMemo(() => {
    if (statusFilter === 'all') return scans;
    return scans.filter((s) => s.status === statusFilter);
  }, [scans, statusFilter]);

  const latestScan = scans[0] || null;

  return (
    <div className="space-y-4">
      {/* Sub-tabs + Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#11192E] border border-slate-200 dark:border-[#24324D] gap-1">
          {[
            { id: 'scheduler', label: 'Scheduler', icon: Clock },
            { id: 'history', label: `Scan History (${scans.length})`, icon: History },
            { id: 'errors', label: `Error Logs (${errors.length})`, icon: AlertTriangle },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  subTab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              autoScan
                ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                : 'bg-slate-200 dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-[#2A3754]'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${autoScan ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            Automation: {autoScan ? 'Active' : 'Paused'}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onRunManualScan({ postedWithin, experienceLevel })}
            className="h-8 gap-1.5 text-xs"
          >
            <Play className="w-3.5 h-3.5" /> Run Manual Scan
          </Button>
        </div>
      </div>

      {subTab === 'scheduler' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Cron Scheduler Configuration */}
            <Card className="lg:col-span-7 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-500" /> Cron Scheduler Configuration
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Configure daily job &amp; HireDoor scans for auto-sync companies.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <button
                    type="button"
                    onClick={() => setAutoScan((v) => !v)}
                    className={`w-9 h-5 rounded-full transition-colors p-0.5 ${autoScan ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    aria-label="Enable Automation"
                  >
                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${autoScan ? 'translate-x-4' : 'translate-x-0'}`} />
                  </button>
                  <span>Enable Automation</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-500">Timezone</label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-500">Execution Time (24h)</label>
                  <input
                    type="time"
                    value={execTime}
                    onChange={(e) => setExecTime(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-500">Experience Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]"
                  >
                    <option value="fresher">Fresher / Internship (0 yr)</option>
                    <option value="internship">Internship Only</option>
                    <option value="junior">Junior (1-3 Yrs)</option>
                    <option value="all">All (Fresher + Experienced)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-500">Posted Within</label>
                  <select
                    value={postedWithin}
                    onChange={(e) => setPostedWithin(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]"
                  >
                    <option value="2d">Last 2 Days</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="14d">Last 14 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="all">All Available</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#24324D]">
                <span className="text-[11px] text-slate-500">
                  Cron Expression: <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1B243C] font-mono font-semibold text-indigo-500">{cronExpr}</code>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => { setExecTime('03:00'); setTimezone('Asia/Kolkata'); setPostedWithin('2d'); setExperienceLevel('fresher'); }}
                    className="h-8 text-xs gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onSaveSettings({ autoScan, cron: cronExpr, timezone, defaultPostedWithin: postedWithin, defaultExperienceLevel: experienceLevel })}
                    className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Schedule
                  </Button>
                </div>
              </div>
            </Card>

            {/* Schedule Status */}
            <Card className="lg:col-span-5 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold">Schedule Status</h3>
              <div className="divide-y divide-slate-100 dark:divide-[#1E293B] text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Scheduled Time</span>
                  <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 font-semibold">{execTime} ({timezone})</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Last Execution</span>
                  <span className="font-medium">{latestScan?.startedAt ? new Date(latestScan.startedAt).toLocaleString() : '—'}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Automation Status</span>
                  <span className={autoScan ? 'text-emerald-500 font-semibold' : 'text-slate-400 font-semibold'}>
                    {autoScan ? 'Active' : 'Paused'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Enabled Companies</span>
                  <span className="font-semibold">{autoSyncCount} / {totalCompaniesCount}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* 7 Mini Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {[
              { label: 'Companies', val: stats.totalCompanies || totalCompaniesCount, icon: Building2, cls: 'text-indigo-500' },
              { label: 'Active Jobs', val: stats.activeJobs || 0, icon: Briefcase, cls: 'text-blue-500' },
              { label: 'New Today', val: stats.newJobsToday || 0, icon: Zap, cls: 'text-violet-500' },
              { label: 'Scans', val: stats.successfulScans || 0, icon: CheckCircle2, cls: 'text-emerald-500' },
              { label: 'Duplicates', val: stats.duplicateJobs || 0, icon: Layers, cls: 'text-amber-500' },
              { label: 'Expired', val: stats.expiredJobs || 0, icon: Clock, cls: 'text-slate-400' },
              { label: 'Errors', val: stats.failedScans || errors.length, icon: AlertTriangle, cls: 'text-rose-500' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <Card key={m.label} className="p-3 flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${m.cls}`} />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 truncate">{m.label}</p>
                    <p className="text-base font-bold">{Number(m.val).toLocaleString()}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {(subTab === 'scheduler' || subTab === 'history') && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Scan History (Recent Runs)</h3>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="running">Running</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <a href="/api/v1/recruitment/admin/export?format=csv" target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </Button>
              </a>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#24324D] text-left text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Scan ID</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3">Started At</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Processed</th>
                  <th className="py-2 pr-3">Imported</th>
                  <th className="py-2 pr-3">Duplicates</th>
                  <th className="py-2 text-right">Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {filteredScans.map((s) => (
                  <tr key={s.scanId} className="hover:bg-slate-50/70 dark:hover:bg-[#162038]/50">
                    <td className="py-2 pr-3 font-mono text-[11px]">{s.scanId}</td>
                    <td className="py-2 pr-3 capitalize font-medium">{s.mode}</td>
                    <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">{s.startedAt ? new Date(s.startedAt).toLocaleString() : '—'}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${
                          s.status === 'failed'
                            ? 'bg-rose-500/15 text-rose-500'
                            : s.status === 'running'
                            ? 'bg-blue-500/15 text-blue-500'
                            : 'bg-emerald-500/15 text-emerald-500'
                        }`}
                      >
                        {s.status || 'completed'}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{s.processed || 0}</td>
                    <td className="py-2 pr-3 text-emerald-500 font-semibold">+{s.inserted || 0}</td>
                    <td className="py-2 pr-3 text-amber-500">{s.duplicates || 0}</td>
                    <td className="py-2 text-right text-rose-500">{s.failed || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {subTab === 'errors' && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Source Error Logs</h3>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={onOpenTerminal} className="h-8 text-xs">Open Terminal</Button>
              <Button size="sm" variant="outline" onClick={onRetryFailed} className="h-8 text-xs gap-1">
                <RotateCcw className="w-3.5 h-3.5" /> Retry Failed
              </Button>
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1E293B] text-xs">
            {errors.length === 0 ? (
              <p className="py-6 text-center text-slate-500">No unresolved scan errors.</p>
            ) : (
              errors.map((err, i) => (
                <div key={`${err.id || 'err'}-${i}`} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-rose-500">{err.source || err.companyId}: {err.message}</p>
                    <p className="text-[11px] text-slate-500">{err.createdAt}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
