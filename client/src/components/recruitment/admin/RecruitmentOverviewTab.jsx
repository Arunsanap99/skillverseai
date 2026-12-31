import React from 'react';
import {
  Building2,
  Briefcase,
  GraduationCap,
  Layers,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  Plus,
  Download,
  Target,
  BarChart3,
  Zap,
  Clock,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';

export function RecruitmentOverviewTab({
  stats = {},
  analytics = null,
  scans = [],
  activeScan = null,
  onStartScan,
  onAddCompany,
  onAddJob,
}) {
  const okScans = Number(stats.successfulScans || 0);
  const failScans = Number(stats.failedScans || 0);
  const totalScans = okScans + failScans;
  const okPct = totalScans > 0 ? Math.round((okScans / totalScans) * 1000) / 10 : 100;
  const failPct = totalScans > 0 ? Math.round((failScans / totalScans) * 1000) / 10 : 0;

  const fresherCount = analytics?.fresherAndInternship?.fresherCount ?? 0;
  const internshipCount = analytics?.fresherAndInternship?.internshipCount ?? 0;
  const skills = Array.isArray(analytics?.trendingSkills) ? analytics.trendingSkills.slice(0, 5) : [];
  const maxSkillCount = Math.max(1, ...skills.map((s) => Number(s.count || 0)));

  const latestScan = activeScan || scans[0] || null;
  const scanIsFailed = latestScan?.status === 'failed' || Number(latestScan?.failed || 0) > 0;

  const kpiCards = [
    {
      label: 'Companies',
      value: stats.totalCompanies || 0,
      sub: `${stats.activeCompanies || 0} active in directory`,
      icon: Building2,
      iconBg: 'bg-indigo-500/15 text-indigo-500',
    },
    {
      label: 'Active Jobs',
      value: stats.activeJobs || 0,
      sub: `+${stats.newJobsToday || 0} added today`,
      icon: Briefcase,
      iconBg: 'bg-blue-500/15 text-blue-500',
    },
    {
      label: 'Fresher Jobs',
      value: fresherCount,
      sub: '0–1 yrs entry-level roles',
      icon: GraduationCap,
      iconBg: 'bg-emerald-500/15 text-emerald-500',
    },
    {
      label: 'Internships',
      value: internshipCount,
      sub: `${stats.totalJobs || 0} total indexed`,
      icon: Layers,
      iconBg: 'bg-amber-500/15 text-amber-500',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{k.label}</p>
                  <p className="text-2xl font-bold tracking-tight mt-0.5">{Number(k.value).toLocaleString()}</p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">{k.sub}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Scan Performance + Trending Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Target className="w-4 h-4 text-indigo-500" />
            <div>
              <h3 className="text-sm font-semibold">Scan Performance</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Job scanning results across all sources.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0F172A] flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Successful Scans</p>
                <p className="text-xl font-bold">{okScans.toLocaleString()}</p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0F172A] flex items-center gap-3">
              <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Failed Scans</p>
                <p className="text-xl font-bold">{failScans.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-[#1E293B] flex">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${okPct}%` }} />
              <div className="h-full bg-rose-500 transition-all" style={{ width: `${failPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{okPct}% Success</span>
              <span>{failPct}% Failed</span>
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            <div>
              <h3 className="text-sm font-semibold">Trending Skills</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Most in-demand skills from active job postings.</p>
            </div>
          </div>

          {skills.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No skill distribution data indexed yet.</p>
          ) : (
            <div className="space-y-3">
              {skills.map((s) => {
                const pct = Math.max(8, Math.round((Number(s.count || 0) / maxSkillCount) * 100));
                return (
                  <div key={s.skill} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-4 font-medium truncate">{s.skill}</span>
                    <div className="col-span-6 h-2.5 rounded-full bg-slate-100 dark:bg-[#1E293B] overflow-hidden">
                      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="col-span-2 text-right font-semibold text-slate-600 dark:text-slate-300">
                      {Number(s.count || 0).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Source-Wise & State-Wise Monitoring */}
      {(stats.bySource || stats.byState) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {stats.bySource && Object.keys(stats.bySource).length > 0 && (
            <Card className="p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold">Source-Wise Coverage</h3>
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/70 dark:divide-[#24324D] text-xs">
                {Object.entries(stats.bySource)
                  .sort((a, b) => (b[1]?.totalDiscovered || 0) - (a[1]?.totalDiscovered || 0))
                  .map(([src, row]) => (
                    <div key={src} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium capitalize">{src}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {row.totalDiscovered || 0} total · {row.verifiedDirectUrls || 0} direct · {row.logosResolved || 0} logos
                      </span>
                    </div>
                  ))}
              </div>
            </Card>
          )}
          {stats.byState && Object.keys(stats.byState).length > 0 && (
            <Card className="p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold">All-India State-Wise Coverage</h3>
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/70 dark:divide-[#24324D] text-xs">
                {Object.entries(stats.byState)
                  .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
                  .map(([stateName, count]) => (
                    <div key={stateName} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium">{stateName}</span>
                      <span className="font-semibold text-indigo-500">{Number(count || 0).toLocaleString()}</span>
                    </div>
                  ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Recent Scan + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          className={`p-4 sm:p-5 flex flex-col justify-between gap-3 ${
            scanIsFailed ? 'border-rose-500/40 bg-rose-500/5 dark:bg-rose-950/20' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {scanIsFailed ? (
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">Recent Scan</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {latestScan ? `Scan ${latestScan.scanId} (${latestScan.mode})` : 'No scans recorded yet'}
                </p>
              </div>
            </div>
            {latestScan && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize border shrink-0 ${
                  scanIsFailed
                    ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                    : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                }`}
              >
                {latestScan.status || 'completed'}
              </span>
            )}
          </div>

          {latestScan && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-[#24324D]">
              <span>
                {latestScan.processed || 0} processed · {latestScan.inserted || 0} imported · {latestScan.failed || 0} errors
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {latestScan.startedAt ? new Date(latestScan.startedAt).toLocaleString() : '—'}
              </span>
            </div>
          )}
        </Card>

        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-500" />
            <div>
              <h3 className="text-sm font-semibold">Quick Actions</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Common recruitment operations.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onStartScan}
              className="h-auto py-3 flex-col gap-1.5 text-xs"
            >
              <Play className="w-4 h-4 text-indigo-500" />
              <span>Start Scan</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onAddCompany}
              className="h-auto py-3 flex-col gap-1.5 text-xs"
            >
              <Building2 className="w-4 h-4 text-blue-500" />
              <span>Add Company</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onAddJob}
              className="h-auto py-3 flex-col gap-1.5 text-xs"
            >
              <Plus className="w-4 h-4 text-emerald-500" />
              <span>Add Job</span>
            </Button>
            <a href="/api/v1/recruitment/admin/export?format=csv" target="_blank" rel="noopener noreferrer" className="block">
              <Button
                type="button"
                variant="outline"
                className="w-full h-auto py-3 flex-col gap-1.5 text-xs"
              >
                <Download className="w-4 h-4 text-amber-500" />
                <span>Export Data</span>
              </Button>
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}
