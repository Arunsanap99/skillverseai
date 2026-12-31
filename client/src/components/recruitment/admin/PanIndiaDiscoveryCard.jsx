import React, { useEffect, useState, useCallback } from 'react';
import { Globe, Play, RefreshCw, Sparkles } from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import api from '../../../services/api';
import { toast } from 'sonner';

export function PanIndiaDiscoveryCard() {
  const [status, setStatus] = useState(null);
  const [running, setRunning] = useState(false);
  const [stateFilter, setStateFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/recruitment/admin/prn/status');
      setStatus(res.data?.status || null);
    } catch {
      // silent if offline
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runBatch = async (mode = 'all') => {
    setRunning(true);
    try {
      const res = await api.post('/recruitment/admin/prn/run', {
        maxDistricts: stateFilter || districtFilter ? 4 : 4,
        stateFilter: stateFilter.trim(),
        districtFilter: districtFilter.trim(),
        mode,
      });
      setStatus(res.data?.status || null);
      const b = res.data?.batch || {};
      toast.success(`PRN batch done: ${b.companies || 0} companies, ${b.startups || 0} startups, ${b.jobsInserted || 0} jobs`);
    } catch {
      toast.error('PRN discovery batch failed');
    } finally {
      setRunning(false);
    }
  };

  const metrics = [
    { label: 'States / UTs', value: status?.statesTotal ?? 36 },
    { label: 'Districts', value: status?.districtsTotal ?? 0 },
    { label: 'Scanned', value: status?.districtsScanned ?? 0 },
    { label: 'Pending', value: status?.pendingDistricts ?? 0 },
    { label: 'Companies', value: status?.companiesDiscovered ?? 0 },
    { label: 'Startups', value: status?.startupsDiscovered ?? 0 },
    { label: 'Domains Verified', value: status?.domainsVerified ?? 0 },
    { label: 'ATS Boards', value: status?.newAtsBoards ?? 0 },
  ];

  return (
    <Card className="p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-indigo-500" />
          <div>
            <h3 className="text-sm font-semibold">PRN — PAN India Discovery Engine</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Internal district-level startup, IT company, career page & ATS discovery across all 28 states and 8 UTs.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={load} className="h-7 px-2.5 text-[11px] gap-1">
          <RefreshCw className="w-3 h-3" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {metrics.map((m) => (
          <div key={m.label} className="p-2 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] text-center">
            <p className="text-[10px] text-slate-500">{m.label}</p>
            <p className="text-sm font-bold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="State filter (e.g. Maharashtra)"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="h-8 text-xs max-w-[200px]"
        />
        <Input
          placeholder="District filter (e.g. Nashik)"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-8 text-xs max-w-[200px]"
        />
        <Button size="sm" disabled={running} onClick={() => runBatch('all')} className="h-8 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white">
          <Play className="w-3 h-3" /> {running ? 'Scanning...' : 'Start PAN India Discovery'}
        </Button>
        <Button size="sm" variant="outline" disabled={running} onClick={() => runBatch('startups')} className="h-8 text-xs gap-1.5">
          <Sparkles className="w-3 h-3" /> Discover Startups
        </Button>
      </div>

      {Array.isArray(status?.logs) && status.logs.length > 0 && (
        <div className="border border-slate-200 dark:border-[#24324D] rounded-lg p-2.5 max-h-28 overflow-y-auto bg-slate-50/50 dark:bg-[#0B1120] font-mono text-[10px] space-y-0.5 text-slate-600 dark:text-slate-300">
          {status.logs.slice(0, 12).map((line, idx) => (
            <div key={idx}>{line}</div>
          ))}
        </div>
      )}
    </Card>
  );
}
