import React from 'react';
import { Database, PlusCircle, Sparkles, ArrowRight, Layers, FileSpreadsheet } from 'lucide-react';

/**
 * SkillVerse AI — Interview Dataset Empty State Component
 *
 * Appears gracefully when the interview questions dataset has not been imported yet.
 * Never displays dummy or simulated questions.
 *
 * Developed by Arun Sanap.
 */
export const DatasetEmptyState = ({ onConfigure, roleTitle, difficulty }) => {
  return (
    <div className="w-full max-w-xl mx-auto my-8 p-8 bg-white dark:bg-[#111622] rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-sm text-center animate-in fade-in duration-300">
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-xs">
        <Database className="w-7 h-7" />
      </div>

      <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 text-xs font-medium">
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>Ready for Dataset Import</span>
      </div>

      <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
        Interview Question Dataset Pending
      </h3>

      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
        The AI Mock Interview module is configured and ready. Once you provide and import your new interview question dataset, live questions for{' '}
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {roleTitle || 'your selected role'}
        </span>{' '}
        ({difficulty || 'All levels'}) will appear here automatically.
      </p>

      {/* Dataset Architecture Specs */}
      <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-[#0A0D14] border border-slate-200/60 dark:border-white/[0.05] text-left text-xs space-y-2">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
          <Layers className="w-4 h-4 text-indigo-500" />
          <span>Supported Dataset Schema</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-slate-500 dark:text-slate-400 pt-1">
          <div>• Role-based classification</div>
          <div>• Technical & HR modes</div>
          <div>• Difficulty categorization</div>
          <div>• English & Hindi support</div>
        </div>
      </div>

      {onConfigure && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onConfigure}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <span>Change Interview Settings</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default DatasetEmptyState;
