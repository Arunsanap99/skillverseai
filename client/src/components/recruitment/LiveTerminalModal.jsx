import React, { useEffect, useRef, useState } from 'react';
import { Copy, Terminal, X, Pause, Play, Square } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { toast } from 'sonner';

export const LiveTerminalModal = ({ isOpen, scan, onClose, onPause, onResume, onCancel }) => {
  const [autoScroll, setAutoScroll] = useState(true);
  const logEndRef = useRef(null);
  const logs = Array.isArray(scan?.logs) ? scan.logs : [];

  useEffect(() => {
    if (autoScroll && isOpen) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs.length, autoScroll, isOpen]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(logs.join('\n')).then(() => toast.success('Logs copied'));
  };

  const statusUpper = String(scan?.status || 'idle').toUpperCase();
  const total = Number(scan?.total || 0);
  const processed = Number(scan?.processed || 0);
  const pct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : statusUpper === 'COMPLETED' ? 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-700/80 bg-[#0B101D] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* macOS-style Terminal Header */}
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0F1629] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <Terminal className="w-4 h-4 text-emerald-400 shrink-0 ml-1" />
            <span className="text-xs font-mono text-slate-300 truncate">
              global-ats-scraper@skillverse:~
            </span>
            <Badge
              className={`text-[10px] font-mono ${
                statusUpper === 'COMPLETED'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : statusUpper === 'RUNNING'
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    : 'bg-slate-700 text-slate-200'
              }`}
            >
              {statusUpper}
            </Badge>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {statusUpper === 'RUNNING' && onPause && (
              <Button size="sm" variant="outline" onClick={() => onPause(scan.scanId)} className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800 gap-1">
                <Pause className="w-3 h-3" /> Pause
              </Button>
            )}
            {statusUpper === 'PAUSED' && onResume && (
              <Button size="sm" variant="outline" onClick={() => onResume(scan.scanId)} className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900 text-emerald-300 hover:bg-slate-800 gap-1">
                <Play className="w-3 h-3" /> Resume
              </Button>
            )}
            {(statusUpper === 'RUNNING' || statusUpper === 'PAUSED') && onCancel && (
              <Button size="sm" variant="outline" onClick={() => onCancel(scan.scanId)} className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900 text-rose-300 hover:bg-slate-800 gap-1">
                <Square className="w-3 h-3" /> Stop
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={handleCopy} className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-1">
              <Copy className="w-3 h-3" /> Copy
            </Button>
            <Button size="sm" variant="outline" onClick={onClose} className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-1">
              <X className="w-3 h-3" /> Close
            </Button>
          </div>
        </div>

        {(statusUpper === 'RUNNING' || statusUpper === 'PAUSED' || total > 0) && (
          <div className="px-4 py-1.5 bg-[#0D1323] border-b border-slate-800/70 flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">{pct}%</span>
          </div>
        )}

        {/* 5 Live Stat Boxes */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-4 border-b border-slate-800/80 bg-[#0D1323]">
          {[
            { label: 'COMPANIES / TARGET', value: scan?.total || 0, color: 'text-slate-100' },
            { label: 'PROCESSED', value: scan?.processed || 0, color: 'text-sky-400' },
            { label: 'JOBS SAVED', value: scan?.inserted || 0, color: 'text-emerald-400' },
            { label: 'DUPLICATES SKIPPED', value: scan?.duplicates || 0, color: 'text-amber-400' },
            { label: 'ERRORS / UNREACHABLE', value: scan?.failed || 0, color: 'text-rose-400' },
          ].map((stat) => (
            <div key={stat.label} className="p-2.5 rounded-xl border border-slate-800 bg-[#11182C]">
              <p className="text-[10px] font-mono text-slate-400 truncate">{stat.label}</p>
              <p className={`text-lg font-bold font-mono mt-0.5 ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Scrolling Log Output */}
        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed space-y-1 bg-[#080C16] min-h-[240px]">
          {logs.length === 0 ? (
            <p className="text-slate-500">Waiting for worker log stream...</p>
          ) : (
            logs.map((line, idx) => (
              <div
                key={idx}
                className={
                  line.includes('[Error]')
                    ? 'text-rose-400'
                    : line.includes('===') || line.includes('[Saved]') || line.includes('[Logo Found]')
                      ? 'text-emerald-400'
                      : 'text-slate-300'
                }
              >
                {line}
              </div>
            ))
          )}
          <div ref={logEndRef} />
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0F1629] flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
            <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
            Auto-scroll
          </label>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-mono">{logs.length} entries recorded</span>
            <Button size="sm" variant="outline" onClick={onClose} className="h-7 px-3 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800">
              Close Terminal
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
