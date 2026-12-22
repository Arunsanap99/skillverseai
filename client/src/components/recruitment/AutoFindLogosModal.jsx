import React, { useState } from 'react';
import { Sparkles, Play, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '0-9', 'All'];

export const AutoFindLogosModal = ({ isOpen, onClose, onStart }) => {
  const [alphabet, setAlphabet] = useState('A');
  const [batchSize, setBatchSize] = useState(50);
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [prioritizeWebp, setPrioritizeWebp] = useState(true);
  const [cascadeToJobs, setCascadeToJobs] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-900 dark:text-[#F4F6FC] shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-[#24324E] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold">Auto-Find Company Logos</h2>
                <Badge className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30">
                  WEBP PRIORITY
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Automated crawler to resolve official company logos and brand colors by domain.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Select Alphabet / Starting Letter:</span>
              <span className="text-indigo-500 font-medium">
                {alphabet === 'All' ? 'All Companies' : `Starts with "${alphabet}"`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {LETTERS.map((l) => {
                const active = alphabet === l;
                const isAll = l === 'All';
                return (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setAlphabet(l)}
                    className={`inline-flex items-center justify-center h-8 rounded-full border text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0 ${
                      isAll ? 'px-4' : 'w-8 p-0'
                    } ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-[#5064F5] dark:bg-[#5064F5] dark:text-[#F4F6FC] shadow-[0_2px_10px_rgba(80,100,245,0.4)]'
                        : 'border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold block">Batch Size / Max Companies to Search:</label>
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#0D1322] text-xs font-medium"
            >
              <option value={25}>25 companies</option>
              <option value={50}>50 companies (Recommended)</option>
              <option value={100}>100 companies</option>
            </select>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#2A3752] bg-slate-50 dark:bg-[#0D1322] space-y-2.5 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="mt-0.5" />
              <div>
                <p className="font-semibold">Only search companies missing a logo (Recommended)</p>
                <p className="text-slate-500 text-[11px]">Skips companies that already have an existing logo URL.</p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={prioritizeWebp} onChange={(e) => setPrioritizeWebp(e.target.checked)} className="mt-0.5" />
              <div>
                <p className="font-semibold">Prioritize WebP format logos (.webp)</p>
                <p className="text-slate-500 text-[11px]">Falls back cleanly to SVG/PNG/favicon when WebP is unavailable.</p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={cascadeToJobs} onChange={(e) => setCascadeToJobs(e.target.checked)} className="mt-0.5" />
              <div>
                <p className="font-semibold">Cascade new logo to all active job listings</p>
                <p className="text-slate-500 text-[11px]">Automatically updates the logo on all job cards for each company.</p>
              </div>
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onStart({ alphabet, batchSize, onlyMissing, prioritizeWebp, cascadeToJobs })}
            className="gap-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
          >
            <Play className="w-3.5 h-3.5" /> Start Automation &amp; Open Terminal
          </Button>
        </div>
      </div>
    </div>
  );
};
