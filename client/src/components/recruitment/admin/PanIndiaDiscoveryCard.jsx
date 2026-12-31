import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Globe, Play, Pause, Square, RotateCcw, RefreshCw, Sparkles,
  Link2, CalendarClock, Building2, CheckCircle2, AlertCircle, Power,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import api from '../../../services/api';
import { toast } from 'sonner';

const fmtTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export function PanIndiaDiscoveryCard() {
  const [status, setStatus] = useState(null);
  const [directory, setDirectory] = useState([]);
  const [busy, setBusy] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [showStates, setShowStates] = useState(false);

  const load = useCallback(async () => {
    try {
      const [stRes, dirRes] = await Promise.all([
        api.get('/recruitment/admin/prn/status'),
        directory.length ? Promise.resolve(null) : api.get('/recruitment/admin/prn/districts'),
      ]);
      setStatus(stRes?.status || stRes?.data?.status || null);
      const statesList = dirRes?.states || dirRes?.data?.states;
      if (Array.isArray(statesList)) setDirectory(statesList);
    } catch {
      // silent if offline
    }
  }, [directory.length]);

  useEffect(() => {
    load();
  }, [load]);

  const districtsForState = useMemo(() => {
    const found = directory.find((s) => s.state === selectedState);
    return found ? found.districts : [];
  }, [directory, selectedState]);

  const runBatch = async ({ mode = 'all', stateFilter = '', districtFilter = '', maxDistricts = 4, label = 'PRN scan' }) => {
    setBusy(label);
    try {
      const res = await api.post('/recruitment/admin/prn/run', { maxDistricts, stateFilter, districtFilter, mode });
      if (res?.status || res?.data?.status) setStatus(res?.status || res?.data?.status);
      const b = res?.batch || res?.data?.batch || {};
      toast.success(`${label}: ${b.companies || 0} companies, ${b.startups || 0} startups, ${b.jobsInserted || 0} jobs`);
    } catch {
      toast.error(`${label} failed`);
    } finally {
      setBusy('');
    }
  };

  const control = async (action, label, extra = {}) => {
    setBusy(label);
    try {
      const res = await api.post('/recruitment/admin/prn/control', { action, ...extra });
      if (res?.status || res?.data?.status) setStatus(res?.status || res?.data?.status);
      toast.success(`${label} complete`);
    } catch {
      toast.error(`${label} failed`);
    } finally {
      setBusy('');
    }
  };

  const scrollToSchedule = () => {
    const el = document.querySelector('[data-section="auto-schedule"]') || document.getElementById('auto-schedule-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else toast.info('Use the Auto Discovery Schedule card below to customize PRN timing.');
  };

  const pct = Number(status?.progressPct || 0);
  const autoOn = status?.autoEnabled !== false;
  const paused = Boolean(status?.paused);

  const metrics = [
    { label: 'Total Districts', value: status?.districtsTotal ?? 727 },
    { label: 'Completed', value: status?.districtsScanned ?? 0, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Pending', value: status?.pendingDistricts ?? 0 },
    { label: 'Failed', value: status?.districtsFailed ?? 0, tone: status?.districtsFailed ? 'text-rose-500' : '' },
    { label: 'Companies', value: status?.companiesDiscovered ?? 0 },
    { label: 'Startups', value: status?.startupsDiscovered ?? 0 },
    { label: 'Careers Scanned', value: status?.careersPagesScanned ?? 0 },
    { label: 'ATS Boards', value: status?.newAtsBoards ?? 0 },
    { label: 'Jobs Today', value: status?.jobsCollectedToday ?? 0, tone: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Internships', value: status?.internshipsCount ?? 0 },
    { label: 'Fresher Jobs', value: status?.fresherCount ?? 0 },
    { label: 'Direct URLs', value: status?.directUrlCount ?? 0 },
    { label: 'LinkedIn Fallback', value: status?.linkedinFallbackCount ?? 0 },
    { label: 'Logos Resolved', value: status?.logosResolved ?? 0 },
  ];

  return (
    <Card className="p-4 sm:p-5 space-y-4" data-section="pan-india-discovery">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold">PAN India Discovery</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                paused ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : autoOn ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-500/15 text-slate-600 dark:text-slate-400'
              }`}>
                {paused ? 'Paused' : autoOn ? 'Auto ON' : 'Auto OFF'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {status?.statesTotal ?? 36} States & UTs • {pct}% covered
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              PRN internal engine discovering startups, IT firms, MSMEs, official careers pages, ATS boards & direct vacancies across every Indian district.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={scrollToSchedule} className="h-7 px-2.5 text-[11px] gap-1">
            <CalendarClock className="w-3 h-3" /> Edit Schedule
          </Button>
          <Button size="sm" variant="outline" onClick={load} className="h-7 px-2.5 text-[11px] gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </Button>
        </div>
      </div>

      {/* Progress bar & timestamps */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>District coverage: <strong className="text-slate-700 dark:text-slate-200">{status?.districtsScanned ?? 0} / {status?.districtsTotal ?? 727}</strong> ({pct}%)</span>
          <span>Last run: <strong className="text-slate-700 dark:text-slate-200">{fmtTime(status?.lastRunAt)}</strong> • Next: <strong className="text-slate-700 dark:text-slate-200">{fmtTime(status?.nextRunAt)}</strong></span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
          <div className="h-full bg-indigo-600 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
        </div>
      </div>

      {/* Live metrics grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
        {metrics.map((m) => (
          <div key={m.label} className="p-2 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] text-center">
            <p className="text-[10px] text-slate-500 truncate">{m.label}</p>
            <p className={`text-sm font-bold ${m.tone || ''}`}>{m.value}</p>
          </div>
        ))}
      </div>

      {/* Primary controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={Boolean(busy)} onClick={() => runBatch({ mode: 'all', maxDistricts: 6, label: 'All-India Discovery' })} className="h-8 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white">
          <Play className="w-3 h-3" /> {busy === 'All-India Discovery' ? 'Scanning...' : 'Start All India Discovery'}
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => runBatch({ mode: 'all', maxDistricts: 2, label: 'Run Now' })} className="h-8 text-xs gap-1">
          <Play className="w-3 h-3" /> Run Now
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('toggle_auto', 'Auto toggle', { autoEnabled: !autoOn })} className="h-8 text-xs gap-1">
          <Power className="w-3 h-3" /> {autoOn ? 'Auto Discovery ON' : 'Auto Discovery OFF'}
        </Button>
        {!paused ? (
          <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('pause', 'Pause PRN')} className="h-8 text-xs gap-1">
            <Pause className="w-3 h-3" /> Pause
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('resume', 'Resume PRN')} className="h-8 text-xs gap-1">
            <Play className="w-3 h-3" /> Resume
          </Button>
        )}
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('stop', 'Stop PRN')} className="h-8 text-xs gap-1">
          <Square className="w-3 h-3" /> Stop
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('retry_failed', 'Retry Failed')} className="h-8 text-xs gap-1">
          <RotateCcw className="w-3 h-3" /> Retry Failed Districts
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => runBatch({ mode: 'startups', maxDistricts: 4, label: 'Discover Startups' })} className="h-8 text-xs gap-1">
          <Sparkles className="w-3 h-3" /> Discover Startups
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('crawl_careers', 'Crawl Careers Pages')} className="h-8 text-xs gap-1">
          <Building2 className="w-3 h-3" /> Crawl Careers ({status?.savedCareersCount ?? 0})
        </Button>
        <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => control('resolve_urls', 'Resolve Missing URLs')} className="h-8 text-xs gap-1">
          <Link2 className="w-3 h-3" /> Resolve Missing URLs
        </Button>
      </div>

      {/* State & District selectors */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedState}
          onChange={(e) => { setSelectedState(e.target.value); setSelectedDistrict(''); }}
          className="h-8 px-2.5 text-xs rounded-md border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#0B1120] min-w-[180px]"
        >
          <option value="">Select State / UT</option>
          {directory.map((s) => (
            <option key={s.state} value={s.state}>{s.state} ({s.districts.length})</option>
          ))}
        </select>
        <select
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
          disabled={!selectedState}
          className="h-8 px-2.5 text-xs rounded-md border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#0B1120] min-w-[180px] disabled:opacity-50"
        >
          <option value="">Select District (All)</option>
          {districtsForState.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <Button
          size="sm"
          variant="outline"
          disabled={Boolean(busy) || !selectedState}
          onClick={() => runBatch({ mode: 'all', stateFilter: selectedState, districtFilter: selectedDistrict, maxDistricts: selectedDistrict ? 1 : 4, label: 'Scan Selected Location' })}
          className="h-8 text-xs gap-1"
        >
          <Globe className="w-3 h-3" /> Scan Selected Location
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setShowStates((v) => !v)} className="h-8 text-xs ml-auto">
          {showStates ? 'Hide State Progress' : 'Show State Progress'}
        </Button>
      </div>

      {/* State-wise progress breakdown */}
      {showStates && Array.isArray(status?.stateProgress) && status.stateProgress.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto border border-slate-200 dark:border-[#24324D] rounded-lg p-2.5 bg-slate-50/40 dark:bg-[#0B1120]">
          {status.stateProgress.map((sp) => (
            <div key={sp.state} className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-white/70 dark:bg-[#11192C] border border-slate-100 dark:border-[#1E293B]">
              <span className="truncate pr-2 font-medium">{sp.state}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" /> {sp.completed}/{sp.total}
                </span>
                {sp.failed > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-rose-500">
                    <AlertCircle className="w-3 h-3" /> {sp.failed}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Live execution logs */}
      {Array.isArray(status?.logs) && status.logs.length > 0 && (
        <div className="border border-slate-200 dark:border-[#24324D] rounded-lg p-2.5 max-h-32 overflow-y-auto bg-slate-50/50 dark:bg-[#0B1120] font-mono text-[10px] space-y-0.5 text-slate-600 dark:text-slate-300">
          {status.logs.slice(0, 18).map((line, idx) => (
            <div key={idx}>{line}</div>
          ))}
        </div>
      )}
    </Card>
  );
}
