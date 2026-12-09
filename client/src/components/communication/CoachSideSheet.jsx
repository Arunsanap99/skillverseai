import React, { useState } from 'react';
import {
  X,
  History,
  TrendingUp,
  Brain,
  Sliders,
  Trash2,
  Plus,
  MessageSquare,
  CheckCircle2,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Upper Intermediate', 'Advanced'];
const SPEEDS = [0.75, 0.9, 1.0, 1.15, 1.3];

const TABS = [
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'history', label: 'History', icon: History },
  { id: 'memories', label: 'Memory', icon: Brain },
  { id: 'voice', label: 'Voice', icon: Sliders },
];

const ToggleSwitch = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
      checked
        ? 'bg-indigo-600 border-indigo-500'
        : 'bg-slate-200 dark:bg-[#0B1222] border-slate-300 dark:border-[#24324E]'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-4.5' : 'translate-x-0.5'
      }`}
    />
  </button>
);

const InspectorBody = ({
  activeTab,
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onCloseMobile,
  profile,
  memories,
  onAddMemory,
  onDeleteMemory,
  onClearMemories,
  onUpdateVoiceSettings,
}) => {
  const [newFact, setNewFact] = useState('');

  const voice = profile?.voiceSettings || {};
  const totalTurns = Number(profile?.totalTurns || 0);
  const correctTurns = Number(profile?.correctTurns || 0);
  const accuracy = totalTurns > 0 ? Math.round((correctTurns / totalTurns) * 100) : 100;
  const mistakeEntries = Object.entries(profile?.mistakeStats || {}).sort((a, b) => b[1] - a[1]);
  const currentLevel = profile?.proficiencyLevel || 'Beginner';
  const currentIdx = Math.max(0, LEVELS.indexOf(currentLevel));
  const levelProgressPct = Math.round(((currentIdx + 1) / LEVELS.length) * 100);

  if (activeTab === 'history') {
    return sessions.length === 0 ? (
      <div className="py-12 px-4 text-center space-y-2.5">
        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#151E35] border border-slate-200 dark:border-[#24324E] flex items-center justify-center mx-auto">
          <MessageSquare className="w-4 h-4 text-slate-400" />
        </div>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200">No saved conversations</p>
        <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">
          Start speaking or pick a topic to build your session history.
        </p>
      </div>
    ) : (
      <div className="space-y-2">
        {sessions.map((s) => {
          const isActive = activeSessionId && activeSessionId === s.id;
          return (
            <div
              key={s.id}
              className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-2 group ${
                isActive
                  ? 'border-indigo-500/60 bg-indigo-500/10'
                  : 'border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70 hover:border-indigo-500/35'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectSession(s.id);
                  onCloseMobile?.();
                }}
                className="text-left min-w-0 flex-1 cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate group-hover:text-indigo-600 dark:group-hover:text-[#748BFF]">
                  {s.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate mt-0.5">
                  {s.lastMessage || s.topic}
                </p>
                <p className="text-[10px] text-slate-400 mt-1.5 font-mono">
                  {s.messageCount || 0} msgs · {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : 'Today'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSession(s.id)}
                aria-label={`Delete ${s.title}`}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  if (activeTab === 'progress') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/12 via-indigo-500/5 to-emerald-500/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-600 dark:text-[#748BFF]">
              Current English Level
            </span>
            <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              Tier {currentIdx + 1}/{LEVELS.length}
            </span>
          </div>
          <p className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
            {currentLevel}
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#0B1222] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-[#B4BFD6]">
            Vocabulary and sentence complexity adapt automatically as you practice.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-[#B4BFD6]">
              Practiced
            </span>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-[#F4F6FC] mt-0.5">{totalTurns}</p>
          </div>
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-[#B4BFD6]">
              Accuracy
            </span>
            <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">{accuracy}%</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-[#B4BFD6]">
            Proficiency Path
          </p>
          <div className="space-y-1.5">
            {LEVELS.map((lvl, idx) => {
              const active = idx === currentIdx;
              const passed = idx < currentIdx;
              return (
                <div
                  key={lvl}
                  className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors ${
                    active
                      ? 'border-indigo-500/60 bg-indigo-500/12 text-indigo-700 dark:text-[#8DA2FF] font-semibold'
                      : passed
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-slate-200/70 dark:border-[#24324E]/80 text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  <span>
                    {idx + 1}. {lvl}
                  </span>
                  {(active || passed) && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-[#B4BFD6]">
            Grammar Focus Areas
          </p>
          {mistakeEntries.length === 0 ? (
            <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-[#24324E] text-[11px] text-slate-500 dark:text-[#B4BFD6]">
              No recurring mistakes tracked yet. Keep chatting!
            </div>
          ) : (
            <div className="space-y-1.5">
              {mistakeEntries.map(([cat, count]) => (
                <div
                  key={cat}
                  className="px-3 py-2 rounded-lg border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70 flex items-center justify-between text-xs"
                >
                  <span className="capitalize text-slate-700 dark:text-slate-200">{cat.replace(/-/g, ' ')}</span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 font-mono text-[11px] font-semibold text-rose-500">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'memories') {
    return (
      <div className="space-y-3.5">
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-[#B4BFD6]">
          Saved facts help SkillVerse Speak personalize your daily conversations and interview prep.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newFact.trim()) return;
            onAddMemory(newFact.trim());
            setNewFact('');
          }}
          className="flex gap-2"
        >
          <Input
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            placeholder="e.g. Preparing for TCS interview..."
            className="h-9 text-xs"
          />
          <Button type="submit" size="sm" className="h-9 px-3 shrink-0">
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </form>

        {memories.length === 0 ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-slate-200 dark:border-[#24324E] text-center space-y-1">
            <Brain className="w-5 h-5 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">No saved memories yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {memories.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70 flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-slate-800 dark:text-[#F4F6FC] leading-snug">{m.fact}</span>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(m.id)}
                  aria-label="Delete memory"
                  className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={onClearMemories}
              className="w-full text-xs text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
            >
              Clear All Memories
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70">
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC]">Auto-Speak Responses</p>
          <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">
            Speaks corrected sentence first, then AI reply
          </p>
        </div>
        <ToggleSwitch
          checked={voice.autoSpeak !== false}
          onChange={(val) => onUpdateVoiceSettings({ autoSpeak: val })}
          label="Auto-Speak Responses"
        />
      </div>

      <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70">
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC]">Prefer English (India)</p>
          <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">
            Uses en-IN voice when available
          </p>
        </div>
        <ToggleSwitch
          checked={voice.preferIndianEnglish !== false}
          onChange={(val) => onUpdateVoiceSettings({ preferIndianEnglish: val })}
          label="Prefer English (India) Voice"
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
          Playback Speed ({Number(voice.playbackRate || 1).toFixed(2)}x)
        </label>
        <div className="grid grid-cols-5 gap-1.5">
          {SPEEDS.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onUpdateVoiceSettings({ playbackRate: spd })}
              className={`py-2 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                Number(voice.playbackRate || 1) === spd
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-slate-50 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-700 dark:text-[#B4BFD6] hover:border-indigo-500/40'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC]">
            Confident Indian Voice Agent
          </p>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
            en-IN Neural
          </span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-[#B4BFD6]">
          Prioritizes natural Indian English neural voices with confident pacing.
        </p>
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          {[
            { id: 'neerja', label: 'Neerja (Female)' },
            { id: 'prabhat', label: 'Prabhat (Male)' },
          ].map((agent) => {
            const active = (voice.voicePersona || 'neerja') === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onUpdateVoiceSettings({ voicePersona: agent.id })}
                className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white/80 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-700 dark:text-[#B4BFD6] hover:border-indigo-500/40'
                }`}
              >
                {agent.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CoachSideSheet = ({
  inline = false,
  activeTab = 'progress',
  onTabChange,
  openPanel,
  onClose,
  sessions = [],
  activeSessionId = null,
  onSelectSession,
  onDeleteSession,
  profile,
  memories = [],
  onAddMemory,
  onDeleteMemory,
  onClearMemories,
  onUpdateVoiceSettings,
}) => {
  const currentTab = inline ? activeTab : openPanel || 'progress';

  const tabBar = (
    <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1222] border border-slate-200/80 dark:border-[#24324E]">
      {TABS.map((t) => {
        const TabIcon = t.icon;
        const active = currentTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onTabChange?.(t.id)}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
              active
                ? 'bg-white dark:bg-[#151E35] text-indigo-600 dark:text-[#8DA2FF] shadow-2xs border border-slate-200/70 dark:border-[#2A3B5C]'
                : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <TabIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.label}</span>
          </button>
        );
      })}
    </div>
  );

  const body = (
    <InspectorBody
      activeTab={currentTab}
      sessions={sessions}
      activeSessionId={activeSessionId}
      onSelectSession={onSelectSession}
      onDeleteSession={onDeleteSession}
      onCloseMobile={inline ? undefined : onClose}
      profile={profile}
      memories={memories}
      onAddMemory={onAddMemory}
      onDeleteMemory={onDeleteMemory}
      onClearMemories={onClearMemories}
      onUpdateVoiceSettings={onUpdateVoiceSettings}
    />
  );

  if (inline) {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="p-3 border-b border-slate-200/80 dark:border-[#24324E] shrink-0">
          {tabBar}
        </div>
        <div className="flex-1 overflow-y-auto p-4">{body}</div>
      </div>
    );
  }

  if (!openPanel) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center sm:justify-end bg-black/60 backdrop-blur-xs lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Coach Studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full sm:max-w-sm h-[84dvh] sm:h-full rounded-t-3xl sm:rounded-none bg-white dark:bg-[#11182B] border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-[#24324E] flex flex-col shadow-2xl pb-[env(safe-area-inset-bottom)]">
        {/* Android Material 3 drag handle on mobile */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-[#2A3B5C]" />
        </div>

        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 text-white flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">Coach Studio</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151E35] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-slate-200/80 dark:border-[#24324E]">{tabBar}</div>
        <div className="flex-1 overflow-y-auto p-4">{body}</div>
      </div>
    </div>
  );
};
