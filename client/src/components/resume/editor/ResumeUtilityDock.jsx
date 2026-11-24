import React, { useState } from 'react';
import { Wand2, ShieldCheck, Palette, X } from 'lucide-react';
import { AIResumeAssistant } from '../ai/AIResumeAssistant';
import { ATSAnalyzerTab } from '../ats/ATSAnalyzerTab';
import { ResumeDesignWorkspace } from '../ResumeDesignWorkspace';
import { cn } from '../../../utils/cn';

export const ResumeUtilityDock = ({ defaultTab = 'ai', onClose }) => {
  const [activeTab, setActiveTab] = useState(defaultTab);

  const TABS = [
    { id: 'ai', label: 'Assistant', icon: Wand2 },
    { id: 'ats', label: 'ATS Audit', icon: ShieldCheck },
    { id: 'design', label: 'Design', icon: Palette },
  ];

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0C101A] shadow-xs">
      {/* Dock Header Tabs */}
      <div className="px-3 pt-3 pb-2 border-b border-slate-200/80 dark:border-white/[0.06] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/[0.05] p-1 rounded-xl flex-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  isActive
                    ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                )}
              >
                <Icon
                  className={cn(
                    'w-3.5 h-3.5',
                    isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                  )}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dock Content Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'ai' && <AIResumeAssistant />}
        {activeTab === 'ats' && <ATSAnalyzerTab />}
        {activeTab === 'design' && <ResumeDesignWorkspace />}
      </div>
    </div>
  );
};

