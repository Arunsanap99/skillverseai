import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Terminal,
  Radar,
  Building2,
  Briefcase,
  Layers,
  AlertTriangle,
  Maximize2,
} from 'lucide-react';
import { AlphabetDirectory } from '../AlphabetDirectory';
import { AutoScheduleCard } from './AutoScheduleCard';
import { PanIndiaDiscoveryCard } from './PanIndiaDiscoveryCard';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function GlobalScannerTab({
  activeScan,
  scans = [],
  isOnline = true,
  unresolvedErrorsCount = 0,
  retryingFailed = false,
  onTriggerScan,
  onDiscover,
  onPauseScan,
  onResumeScan,
  onCancelScan,
  onRetryFailed,
  onOpenFullTerminal,
  onViewAllHistory,
}) {
  const [subTab, setSubTab] = useState('scanner');
  const [sourceMode, setSourceMode] = useState('all');
  const [country, setCountry] = useState('Worldwide');
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [postedWithin, setPostedWithin] = useState('2d');
  const [companySlug, setCompanySlug] = useState('');
  const [alphabet, setAlphabet] = useState('All');
  const [hireDoorCategory, setHireDoorCategory] = useState('all');
  const [hireDoorScanMode, setHireDoorScanMode] = useState('incremental');
  const [discoverSource, setDiscoverSource] = useState('ycombinator');
  const [autoScroll, setAutoScroll] = useState(true);
  const logContainerRef = useRef(null);

  const displayScan = activeScan || scans[0] || null;
  const displayLogs = Array.isArray(displayScan?.logs) ? displayScan.logs : [];

  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [displayLogs.length, autoScroll]);

  const handleStartScan = () => {
    if (companySlug.trim()) {
      onTriggerScan('company', { companyId: companySlug.trim(), postedWithin, experienceLevel });
      return;
    }
    if (sourceMode.startsWith('ats:')) {
      onTriggerScan('ats', { atsProvider: sourceMode.replace('ats:', ''), postedWithin, experienceLevel });
      return;
    }
    if (sourceMode.startsWith('platform:')) {
      const platform = sourceMode.replace('platform:', '');
      if (platform === 'hiredoor') {
        onTriggerScan('platform', { platform, category: hireDoorCategory, scanMode: hireDoorScanMode });
        return;
      }
      onTriggerScan('platform', { platform });
      return;
    }
    if (alphabet !== 'All') {
      onTriggerScan('letter', { alphabet, postedWithin, experienceLevel });
      return;
    }
    if (country !== 'Worldwide') {
      onTriggerScan('country', { country, postedWithin, experienceLevel });
      return;
    }
    if (experienceLevel === 'fresher') {
      onTriggerScan('fresher-global', { postedWithin, experienceLevel });
      return;
    }
    onTriggerScan('all', { postedWithin, experienceLevel });
  };

  const handleReset = () => {
    setSourceMode('all');
    setCountry('Worldwide');
    setExperienceLevel('all');
    setPostedWithin('2d');
    setCompanySlug('');
    setAlphabet('All');
  };

  const total = Number(displayScan?.total || 0);
  const processed = Number(displayScan?.processed || 0);
  const pct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : displayScan?.status === 'completed' ? 100 : 0;

  return (
    <div className="space-y-4">
      {/* Mode Switch Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="choice-buttons inline-flex">
          <button
            type="button"
            onClick={() => setSubTab('scanner')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'scanner'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" /> Job Scanner
          </button>
          <button
            type="button"
            onClick={() => setSubTab('discovery')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              subTab === 'discovery'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Company Discovery
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
            isOnline
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          {isOnline ? 'Scanner Service: Online' : 'Scanner Service: Offline'}
        </span>
      </div>

      {/* Configuration Card */}
      {subTab === 'scanner' ? (
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Scan Configuration</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Configure sources, filters and start a real-time job scan.</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={handleReset} className="h-8 gap-1.5 text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Data Source (ATS / Platform)</label>
              <select
                value={sourceMode}
                onChange={(e) => setSourceMode(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="all">All Authorized ATS Sources</option>
                <option value="ats:greenhouse">Greenhouse ATS</option>
                <option value="ats:lever">Lever (Global &amp; EU)</option>
                <option value="ats:ashby">Ashby ATS</option>
                <option value="ats:workable">Workable ATS</option>
                <option value="ats:smartrecruiters">SmartRecruiters ATS</option>
                <option value="ats:workday">Workday CXS</option>
                <option value="platform:remotive">Remotive</option>
                <option value="platform:remoteok">Remote OK</option>
                <option value="platform:arbeitnow">Arbeitnow</option>
                <option value="platform:himalayas">Himalayas</option>
                <option value="platform:jobicy">Jobicy</option>
                <option value="platform:weworkremotely">We Work Remotely</option>
                <option value="platform:workingnomads">Working Nomads</option>
                <option value="platform:hackernews">Hacker News Hiring</option>
                <option value="platform:hiredoor">HireDoor (Tech &amp; Non-Tech)</option>
                <option value="platform:devsunite">DevsUnite (Public Listings)</option>
              </select>
            </div>

            {sourceMode === 'platform:hiredoor' && (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">HireDoor Category</label>
                  <select
                    value={hireDoorCategory}
                    onChange={(e) => setHireDoorCategory(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
                  >
                    <option value="all">Both (Tech &amp; Non-Tech)</option>
                    <option value="tech">Tech Jobs</option>
                    <option value="non-tech">Non-Tech Jobs</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">HireDoor Scan Mode</label>
                  <select
                    value={hireDoorScanMode}
                    onChange={(e) => setHireDoorScanMode(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
                  >
                    <option value="incremental">Incremental (Fast)</option>
                    <option value="full">Full Scan</option>
                  </select>
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Target Country</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="Worldwide">Worldwide</option>
                <option value="India">India</option>
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="all">All Experience Levels</option>
                <option value="fresher">Fresher (0 – 1 Years)</option>
                <option value="internship">Internship</option>
                <option value="junior">Junior (1 – 3 Years)</option>
                <option value="experienced">Experienced (3+ Years)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Posted Within</label>
              <select
                value={postedWithin}
                onChange={(e) => setPostedWithin(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="2d">Last 2 Days</option>
                <option value="7d">Last 7 Days</option>
                <option value="14d">Last 14 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="all">All Available</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Company / Slug (Optional)</label>
              <Input
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value)}
                placeholder="e.g. stripe, airbnb, bosch"
                className="h-9 text-xs"
              />
            </div>

            <div className="lg:col-span-7 space-y-1.5">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Company Alphabet</label>
              <AlphabetDirectory selected={alphabet} onSelect={setAlphabet} />
            </div>

            <div className="lg:col-span-2 flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={handleStartScan}
                className="w-full h-9 bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 text-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Start Scan
              </Button>
            </div>
          </div>

          <div className="pt-3 border-t border-app-border flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-app-muted mr-1">Quick Live Scrape:</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onTriggerScan('platform', { platform: 'hiredoor', category: hireDoorCategory, scanMode: hireDoorScanMode })}
              className="h-8 text-xs gap-1.5 border-app-border hover:bg-app-hover"
            >
              <Play className="w-3 h-3 fill-current text-purple-primary" /> HireDoor
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onTriggerScan('platform', { platform: 'devsunite' })}
              className="h-8 text-xs gap-1.5 border-app-border hover:bg-app-hover"
            >
              <Play className="w-3 h-3 fill-current text-purple-primary" /> DevsUnite
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onTriggerScan('platform', { platform: 'linkedin' })}
              className="h-8 text-xs gap-1.5 border-app-border hover:bg-app-hover"
            >
              <Play className="w-3 h-3 fill-current text-purple-primary" /> LinkedIn
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Global Company Discovery</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Discover new companies worldwide with domain verification, ATS board probing, and automatic logo branding.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Registry Source</label>
              <select
                value={discoverSource}
                onChange={(e) => setDiscoverSource(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="ycombinator">Y Combinator (Public)</option>
                <option value="wikidata">Wikidata (Public)</option>
                <option value="gleif">GLEIF (Public)</option>
                <option value="companies_house">Companies House (Key)</option>
                <option value="opencorporates">OpenCorporates (Key)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Target Country</label>
              <Input value={country} onChange={(e) => setCountry(e.target.value)} className="h-9 text-xs" />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => onDiscover({ source: discoverSource, alphabet: alphabet === 'All' ? 'A' : alphabet, country, limit: 20 })}
              className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
            >
              <Radar className="w-3.5 h-3.5" /> Discover Companies
            </Button>
          </div>
        </Card>
      )}

      {/* Scan Activity Card */}
      <PanIndiaDiscoveryCard />
      <AutoScheduleCard />
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Radar className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-semibold">Scan Activity {displayScan?.mode ? `(${displayScan.mode})` : ''}</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                  displayScan?.status === 'running'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : displayScan?.status === 'paused'
                    ? 'bg-amber-500/15 text-amber-500'
                    : displayScan?.status === 'failed'
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-slate-200 dark:bg-[#1E293B] text-slate-600 dark:text-slate-300'
                }`}
              >
                {displayScan?.status || 'idle'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks live progress, pause/resume/cancel controls, and results for the current or latest scan.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {displayScan?.status === 'running' && (
              <Button size="sm" variant="outline" onClick={() => onPauseScan(displayScan.scanId)} className="h-7 px-2.5 text-[11px] gap-1">
                <Pause className="w-3 h-3" /> Pause
              </Button>
            )}
            {displayScan?.status === 'paused' && (
              <Button size="sm" variant="outline" onClick={() => onResumeScan(displayScan.scanId)} className="h-7 px-2.5 text-[11px] gap-1">
                <Play className="w-3 h-3" /> Resume
              </Button>
            )}
            {displayScan && ['running', 'paused'].includes(displayScan.status) && (
              <Button size="sm" variant="outline" onClick={() => onCancelScan(displayScan.scanId)} className="h-7 px-2.5 text-[11px] gap-1 text-rose-500">
                <Square className="w-3 h-3" /> Cancel
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={retryingFailed}
              onClick={onRetryFailed}
              className="h-7 px-2.5 text-[11px] gap-1"
            >
              <RotateCcw className={`w-3 h-3 ${retryingFailed ? 'animate-spin' : ''}`} />
              {retryingFailed
                ? 'Retrying…'
                : unresolvedErrorsCount > 0
                  ? `Retry Failed (${unresolvedErrorsCount})`
                  : 'Retry Failed'}
            </Button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              Scanning: {processed} / {total} targets
              {displayScan?.stopReason ? ` · Stop reason: ${displayScan.stopReason}` : ''}
            </span>
            <span>{pct}%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-indigo-500 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-500">Processed</p>
              <p className="text-base font-bold">{processed} / {total}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] flex items-center gap-2.5">
            <Briefcase className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-500">New Jobs Imported</p>
              <p className="text-base font-bold text-emerald-500">{displayScan?.inserted || 0}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-500">Duplicates Skipped</p>
              <p className="text-base font-bold text-amber-500">{displayScan?.duplicates || 0}</p>
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120] flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-500">Failed Requests</p>
              <p className="text-base font-bold text-rose-500">{displayScan?.failed || 0}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Bottom: Live Terminal + Scan History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-indigo-500" /> Live Terminal
            </h3>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
                Auto Scroll
              </label>
              <Button size="sm" variant="outline" onClick={onOpenFullTerminal} className="h-7 px-2 text-[11px] gap-1">
                <Maximize2 className="w-3 h-3" /> Expand
              </Button>
            </div>
          </div>
          <div ref={logContainerRef} className="h-48 overflow-y-auto rounded-xl bg-[#090D16] p-3 font-mono text-[11px] text-slate-300 space-y-1 border border-slate-800">
            {displayLogs.length === 0 ? (
              <p className="text-slate-500">&gt; Ready. Start a scan to stream real-time logs.</p>
            ) : (
              displayLogs.slice(-40).map((line, i) => (
                <p
                  key={i}
                  className={
                    line.includes('[Error]')
                      ? 'text-rose-400'
                      : line.includes('[Saved]') || line.includes('FINISHED')
                      ? 'text-emerald-400'
                      : 'text-slate-300'
                  }
                >
                  {line}
                </p>
              ))
            )}
          </div>
        </Card>

        <Card className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-semibold">Scan History</h3>
            <button
              type="button"
              onClick={onViewAllHistory}
              className="text-[11px] font-medium text-indigo-500 hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#24324D] text-left text-slate-500 uppercase">
                  <th className="py-2 pr-2">Mode</th>
                  <th className="py-2 pr-2">Result</th>
                  <th className="py-2 pr-2">Time</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {scans.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      {isOnline
                        ? 'No scans recorded yet. Click Start Scan above to begin.'
                        : 'Waiting for server connection to load scan history.'}
                    </td>
                  </tr>
                ) : scans.slice(0, 5).map((s) => (
                  <tr key={s.scanId}>
                    <td className="py-2 pr-2 font-medium capitalize">{s.mode}</td>
                    <td className="py-2 pr-2 text-slate-500">+{s.inserted || 0} new, {s.duplicates || 0} dup</td>
                    <td className="py-2 pr-2 text-slate-500 whitespace-nowrap">
                      {s.startedAt ? new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-2 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${
                          s.status === 'failed'
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-emerald-500/15 text-emerald-500'
                        }`}
                      >
                        {s.status || 'completed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
