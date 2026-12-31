import React, { useEffect, useState, useCallback } from 'react';
import { Clock, Play, RefreshCw, CheckCircle2, XCircle, PauseCircle } from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import api from '../../../services/api';
import { toast } from 'sonner';

const formatIst = (iso) => {
  if (!iso) return 'Never';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatCountdown = (iso) => {
  if (!iso) return '—';
  const diff = Date.parse(iso) - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return 'Due now';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `in ${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `in ${hrs}h ${remM}m`;
};

export function AutoScheduleCard() {
  const [schedules, setSchedules] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [runningId, setRunningId] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/recruitment/admin/schedules');
      const scheds = res?.schedules || res?.data?.schedules;
      const hist = res?.history || res?.data?.history;
      setSchedules(Array.isArray(scheds) ? scheds : []);
      setHistory(Array.isArray(hist) ? hist : []);
    } catch {
      // silent if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const toggleEnabled = async (item) => {
    try {
      await api.patch(`/recruitment/admin/schedules/${encodeURIComponent(item.id)}`, { enabled: !item.enabled });
      toast.success(`${item.label} auto-discovery ${!item.enabled ? 'enabled' : 'paused'}`);
      load();
    } catch {
      toast.error('Failed to update schedule');
    }
  };

  const runNow = async (item) => {
    setRunningId(item.id);
    try {
      await api.post(`/recruitment/admin/schedules/${encodeURIComponent(item.id)}/run`);
      toast.success(`Triggered ${item.label}`);
      load();
    } catch {
      toast.error(`Failed to run ${item.label}`);
    } finally {
      setRunningId('');
    }
  };

  const updateInterval = async (item, minutes) => {
    const val = Number(minutes);
    if (!Number.isFinite(val) || val < 5) return;
    try {
      await api.patch(`/recruitment/admin/schedules/${encodeURIComponent(item.id)}`, { intervalMinutes: val });
      toast.success(`${item.label} updated to every ${val}m`);
      load();
    } catch {
      toast.error('Failed to update interval');
    }
  };

  return (
    <Card className="p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-500" />
          <div>
            <h3 className="text-sm font-semibold">Auto Discovery Schedule (Asia/Kolkata IST)</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Staggered Firestore-checkpointed schedules across all supported sources.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setShowHistory((v) => !v)} className="h-7 px-2.5 text-[11px]">
            {showHistory ? 'Hide History' : `History (${history.length})`}
          </Button>
          <Button size="sm" variant="outline" onClick={load} className="h-7 px-2.5 text-[11px] gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500 py-4 text-center">Loading schedules...</p>
      ) : (
        <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 dark:border-[#24324D] rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400 sticky top-0">
              <tr>
                <th className="py-2 px-3 font-medium">Source</th>
                <th className="py-2 px-2 font-medium">Schedule</th>
                <th className="py-2 px-2 font-medium">Last Scan (IST)</th>
                <th className="py-2 px-2 font-medium">Next Run</th>
                <th className="py-2 px-2 font-medium text-right">Today</th>
                <th className="py-2 px-2 font-medium">Status</th>
                <th className="py-2 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#24324D]">
              {schedules.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-[#141E33]">
                  <td className="py-2 px-3 font-medium">{s.label}</td>
                  <td className="py-2 px-2 text-slate-500 dark:text-slate-400">
                    {s.dailyTimeIst ? (
                      `Daily ${s.dailyTimeIst} IST`
                    ) : (
                      <select
                        value={s.intervalMinutes || 60}
                        onChange={(e) => updateInterval(s, e.target.value)}
                        className="bg-transparent border border-slate-200 dark:border-[#24324D] rounded px-1.5 py-0.5 text-[11px]"
                      >
                        <option value={15}>Every 15m</option>
                        <option value={30}>Every 30m</option>
                        <option value={60}>Every 1h</option>
                        <option value={120}>Every 2h</option>
                        <option value={180}>Every 3h</option>
                        <option value={360}>Every 6h</option>
                      </select>
                    )}
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap">{formatIst(s.lastRun)}</td>
                  <td className="py-2 px-2 whitespace-nowrap text-indigo-600 dark:text-indigo-400">
                    {s.enabled ? formatCountdown(s.nextRun) : 'Paused'}
                  </td>
                  <td className="py-2 px-2 text-right font-semibold">{s.jobsAddedToday || 0}</td>
                  <td className="py-2 px-2">
                    {s.status === 'failed' ? (
                      <span className="inline-flex items-center gap-1 text-rose-500" title={s.failureReason}>
                        <XCircle className="w-3.5 h-3.5" /> Failed
                      </span>
                    ) : s.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" /> OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <PauseCircle className="w-3.5 h-3.5" /> {s.status || 'idle'}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap space-x-1.5">
                    <Button size="sm" variant="outline" onClick={() => toggleEnabled(s)} className="h-6 px-2 text-[10px]">
                      {s.enabled ? 'ON' : 'OFF'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={runningId === s.id || s.status === 'running'}
                      onClick={() => runNow(s)}
                      className="h-6 px-2 text-[10px] gap-1"
                    >
                      <Play className="w-2.5 h-2.5" /> {s.status === 'failed' ? 'Retry' : 'Run'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showHistory && (
        <div className="border border-slate-200 dark:border-[#24324D] rounded-xl p-3 max-h-48 overflow-y-auto text-[11px] space-y-1.5">
          {history.length === 0 ? (
            <p className="text-slate-500">No automatic execution history recorded yet.</p>
          ) : (
            history.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/50 dark:border-[#24324D]/50 last:border-0">
                <span className="font-medium">{h.label}</span>
                <span className="text-slate-500">{formatIst(h.at)} · {h.trigger}</span>
                <span className={h.status === 'failed' ? 'text-rose-500' : 'text-emerald-500'}>
                  {h.status} (+{h.jobsAdded || 0}, {h.durationMs || 0}ms)
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </Card>
  );
}
