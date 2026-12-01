import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Check,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { INTERVIEWER_PERSONAS } from '../../data/interviewerPersonas';
import { InterviewFlowHeader } from './InterviewFlowHeader';

/**
 * Portrait wrapper with deterministic initials fallback when a photo URL is offline or unreachable.
 */
const InterviewerPortrait = ({ persona, isSelected }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = (persona?.name || 'AI')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
      {!imgFailed && persona.avatarUrl ? (
        <img
          src={persona.avatarUrl}
          alt={`${persona.name}, ${persona.title}`}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 gap-2">
          <div className="w-16 h-16 rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-600/20 flex items-center justify-center text-xl font-bold text-indigo-700 dark:text-indigo-300">
            {initials}
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {persona.type}
          </span>
        </div>
      )}

      {/* Subtle Specialty Pill */}
      {persona.badge && (
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-[11px] font-medium backdrop-blur-sm border border-white/10">
          {persona.badge}
        </div>
      )}

      {/* Selection Status Badge */}
      {isSelected ? (
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-semibold shadow-sm">
          <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          <span>Selected</span>
        </div>
      ) : (
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/60 text-white text-[11px] font-medium backdrop-blur-sm opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
          <span>Select</span>
        </div>
      )}
    </div>
  );
};

/**
 * SkillVerse AI — Screen 4: Choose Your Interviewer
 *
 * Accessible keyboard-navigable gallery with live Web Speech voice preview,
 * resilient portrait fallbacks, and primary CTA aligned with the setup flow.
 */
export const InterviewerSelection = () => {
  const { config = {}, updateConfig, setStage, setInterviewerPersona } = useInterviewStore();

  const selectedId = config.interviewerPersona || config.avatarId || 'marcus';
  const [playingVoiceId, setPlayingVoiceId] = useState(null);
  const [rosterView, setRosterView] = useState('studio'); // 'studio' | 'all'

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSelectInterviewer = (personaId) => {
    if (setInterviewerPersona) {
      setInterviewerPersona(personaId);
    } else {
      updateConfig({
        interviewerPersona: personaId,
        avatarId: personaId,
      });
    }
  };

  const handlePreviewVoice = (e, persona) => {
    e.stopPropagation();

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }

    if (playingVoiceId === persona.id) {
      window.speechSynthesis.cancel();
      setPlayingVoiceId(null);
      return;
    }

    window.speechSynthesis.cancel();
    setPlayingVoiceId(persona.id);

    const utterance = new SpeechSynthesisUtterance(
      persona.introMessage || 'Hello, I am ready for our interview.'
    );
    utterance.rate = 1.0;
    utterance.pitch = persona.gender === 'Female' ? 1.05 : 0.95;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (persona.gender === 'Female'
            ? /female|woman|zira|samantha/i.test(v.name)
            : /male|man|david|alex/i.test(v.name))
      );
      if (preferred) {
        utterance.voice = preferred;
      }
    }

    utterance.onend = () => setPlayingVoiceId(null);
    utterance.onerror = () => setPlayingVoiceId(null);

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.speak(utterance);
  };

  // Deduplicate studio view cleanly (Marcus & Sarah first; full panel skips duplicate local files if needed or shows all specialists)
  const visiblePersonas =
    rosterView === 'studio'
      ? INTERVIEWER_PERSONAS.slice(0, 2)
      : INTERVIEWER_PERSONAS.filter((p) => p.id !== 'alex' && p.id !== 'emma');

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1080px] mx-auto space-y-7">
        {/* Shared Header & Progression Bar */}
        <InterviewFlowHeader
          currentStep={2}
          backLabel="Back"
          onBack={() => setStage('configure')}
          onNavigateStage={(targetStage) => setStage(targetStage)}
          onExit={() => setStage('dashboard')}
        />

        {/* Heading & View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug">
              Choose Your Interviewer
            </h1>
            <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
              Select the AI interviewer persona and tone for your practice session.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Interviewer roster view"
            className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={rosterView === 'studio'}
              onClick={() => setRosterView('studio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                rosterView === 'studio'
                  ? 'bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Primary Hosts (2)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rosterView === 'all'}
              onClick={() => setRosterView('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                rosterView === 'all'
                  ? 'bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Specialists ({INTERVIEWER_PERSONAS.length - 2})
            </button>
          </div>
        </div>

        {/* Accessible Interviewer Cards Grid */}
        <div
          role="radiogroup"
          aria-label="AI Interviewer selection"
          className={`grid gap-6 ${
            rosterView === 'studio'
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {visiblePersonas.map((persona) => {
            const isSelected = selectedId === persona.id;
            const isPlaying = playingVoiceId === persona.id;

            return (
              <div
                key={persona.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => handleSelectInterviewer(persona.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectInterviewer(persona.id);
                  }
                }}
                className={`group relative flex flex-col rounded-2xl overflow-hidden border transition-all duration-150 cursor-pointer bg-white dark:bg-[#0B0F17] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isSelected
                    ? 'border-indigo-600 dark:border-indigo-500 ring-1 ring-indigo-600/20 dark:ring-indigo-500/30 shadow-sm'
                    : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.18] shadow-2xs'
                }`}
              >
                <InterviewerPortrait persona={persona} isSelected={isSelected} />

                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[17px] font-semibold text-slate-900 dark:text-white">
                        {persona.name}
                      </h2>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {persona.gender}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {persona.title}
                    </div>

                    <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {persona.style}
                    </p>
                  </div>

                  {/* Preview Voice & Status Row */}
                  <div className="pt-3.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => handlePreviewVoice(e, persona)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isPlaying
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-white/[0.1] bg-slate-50/80 dark:bg-white/[0.03] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Stop Preview</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Preview Voice</span>
                        </>
                      )}
                    </button>

                    <span
                      className={`text-xs font-semibold ${
                        isSelected
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Choose'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Actions */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStage('configure')}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Configuration</span>
          </button>

          <button
            type="button"
            onClick={() => setStage('device-check')}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 sm:px-7 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition-all duration-150 cursor-pointer active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span>Continue to Device Check</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewerSelection;
