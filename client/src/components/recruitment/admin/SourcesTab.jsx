import React, { useMemo, useState } from 'react';
import {
  Layers,
  CheckCircle2,
  PauseCircle,
  Download,
  RefreshCw,
  Search,
  FlaskConical,
  Settings,
  Play,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

export function SourcesTab({
  sources = [],
  stats = {},
  scans = [],
  offline = false,
  errorMessage = '',
  onToggleSource,
  onTestSource,
  onScanSource,
  onScanAll,
  onConfigure,
  onRefresh,
}) {
  const [catTab, setCatTab] = useState('ready'); // 'ready' | 'all' | 'ats' | 'platform' | 'chromium' | 'needs_key'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyAction, setBusyAction] = useState('');

  const isChromiumSource = (s) =>
    s.collectionMethod === 'chromium_authorized' ||
    s.collectionMethod === 'chromium_public' ||
    s.id === 'hiredoor' ||
    s.id === 'devsunite';

  const activeCount = sources.filter((s) => s.enabled).length;
  const disabledCount = sources.filter((s) => !s.enabled).length;
  const atsCount = sources.filter((s) => s.category === 'ATS Provider').length;
  const platformCount = sources.filter((s) => s.category !== 'ATS Provider').length;
  const chromiumCount = sources.filter(isChromiumSource).length;
  const readyCount = sources.filter((s) => !s.authRequired || s.configured).length;
  const latestScanTime = scans[0]?.startedAt ? new Date(scans[0].startedAt).toLocaleString() : '—';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sources.filter((s) => {
      if (catTab === 'ready' && s.authRequired && !s.configured) return false;
      if (catTab === 'ats' && s.category !== 'ATS Provider') return false;
      if (catTab === 'platform' && s.category === 'ATS Provider') return false;
      if (catTab === 'chromium' && !isChromiumSource(s)) return false;
      if (catTab === 'needs_key' && (!s.authRequired || s.configured)) return false;
      if (statusFilter === 'enabled' && !s.enabled) return false;
      if (statusFilter === 'disabled' && s.enabled) return false;
      if (q && !`${s.name} ${s.id} ${s.category} ${s.collectionMethod || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [sources, catTab, search, statusFilter]);

  return (
    <div className="space-y-4">
      {(offline || errorMessage) && sources.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
          <span>
            <strong>Could not load sources:</strong> {errorMessage || 'Backend API did not respond or requires Admin authentication.'}
          </span>
          {onRefresh && (
            <Button size="sm" variant="outline" onClick={onRefresh}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
            </Button>
          )}
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Sources</p>
            <p className="text-xl font-bold">{sources.length}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Active Sources</p>
            <p className="text-xl font-bold text-emerald-500">{activeCount}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <PauseCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Disabled / Keyed</p>
            <p className="text-xl font-bold text-amber-500">{disabledCount}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Jobs Imported</p>
            <p className="text-xl font-bold">{Number(stats.totalJobs || 0).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Last Global Scan</p>
            <p className="text-xs font-semibold truncate mt-0.5">{latestScanTime}</p>
          </div>
        </Card>
      </div>

      {/* Category Pills + Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="choice-buttons inline-flex flex-wrap">
          {[
            { id: 'ready', label: `Active / Ready (${readyCount})` },
            { id: 'chromium', label: `Chromium (${chromiumCount})` },
            { id: 'all', label: `All Sources (${sources.length})` },
            { id: 'ats', label: `ATS Providers (${atsCount})` },
            { id: 'platform', label: `Job Platforms (${platformCount})` },
            { id: 'needs_key', label: 'Needs Key / Permission' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCatTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                catTab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onScanAll && (
            <Button size="sm" onClick={onScanAll} className="h-8 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white">
              <Play className="w-3.5 h-3.5 fill-current" /> Scan All Sources
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onConfigure} className="h-8 text-xs gap-1.5">
            <Settings className="w-3.5 h-3.5" /> API &amp; Scraper Settings
          </Button>
          <Button size="sm" variant="outline" onClick={onRefresh} className="h-8 text-xs gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      <Card className="p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by provider name..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
        >
          <option value="all">Status: All</option>
          <option value="enabled">Enabled</option>
          <option value="disabled">Disabled</option>
        </select>
      </Card>

      {/* Sources Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#24324D] text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 pr-3">Provider</th>
                <th className="py-3 pr-3">Type</th>
                <th className="py-3 pr-3">Connection Status</th>
                <th className="py-3 pr-3">Toggle</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
              {filtered.map((src, idx) => (
                <tr key={src.id} className="hover:bg-slate-50/80 dark:hover:bg-[#162038]/60">
                  <td className="py-2.5 pl-4 pr-2 text-slate-500">{idx + 1}</td>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-[#F4F6FC]">{src.name}</p>
                    <p className="text-[11px] text-slate-500">{src.authRequired ? (src.configured ? 'Key Configured' : src.disabledReason || 'Requires API Key') : 'Public Endpoint'}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">{src.category}</Badge>
                      {isChromiumSource(src) && (
                        <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-400 bg-indigo-500/10">Chromium</Badge>
                      )}
                      {src.collectionMethod === 'public_api' && (
                        <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-400 bg-emerald-500/10">API</Badge>
                      )}
                      {src.collectionMethod === 'rss_feed' && (
                        <Badge variant="outline" className="text-[10px] border-sky-500/40 text-sky-400 bg-sky-500/10">RSS</Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                        src.enabled
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${src.enabled ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {src.enabled ? 'Enabled' : src.accessStatus || (src.authRequired && !src.configured ? 'Needs Key' : 'Disabled')}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      disabled={src.authRequired && !src.configured}
                      onClick={() => onToggleSource(src)}
                      aria-label={`Toggle ${src.name}`}
                      className={`w-9 h-5 rounded-full transition-colors p-0.5 ${
                        src.authRequired && !src.configured ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      } ${src.enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${src.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right space-x-1.5 whitespace-nowrap">
                    {onScanSource && (
                      <Button
                        size="sm"
                        disabled={!src.enabled || busyAction === `scan:${src.id}`}
                        onClick={async () => {
                          setBusyAction(`scan:${src.id}`);
                          try { await onScanSource(src); } finally { setBusyAction(''); }
                        }}
                        className="h-7 px-2.5 text-[11px] gap-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                      >
                        <Play className="w-3 h-3 fill-current" /> {busyAction === `scan:${src.id}` ? 'Scanning...' : 'Scan'}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!src.enabled || busyAction === `test:${src.id}`}
                      onClick={async () => {
                        setBusyAction(`test:${src.id}`);
                        try { await onTestSource(src); } finally { setBusyAction(''); }
                      }}
                      className="h-7 px-2.5 text-[11px] gap-1"
                    >
                      <FlaskConical className="w-3 h-3" /> {busyAction === `test:${src.id}` ? 'Testing...' : 'Test'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={onConfigure} className="h-7 px-2.5 text-[11px] gap-1">
                      <Settings className="w-3 h-3" /> Configure
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
