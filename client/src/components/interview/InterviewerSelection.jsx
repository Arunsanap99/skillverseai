import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Check,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { INTERVIEWER_PERSONAS } from '../../data/interviewerPersonas';

/**
 * SkillVerse AI — Screen 4: Choose Your Interviewer
 *
 * Implements a studio-grade executive video interview card gallery matching
 * high-fidelity video assessment platforms (HireVue, LiveKit Studio):
 * - Large vertical video portrait cards with photographic realism (Marcus Vance & Sarah Jenkins)
 * - Authentic executive roles (Staff Systems Architect, Principal Engineering Director)
 * - Integrated live Web Speech voice preview
 * - Seamless synchronization with useInterviewStore
 */
export const InterviewerSelection = () => {
  const { config = {}, updateConfig, setStage, setInterviewerPersona } = useInterviewStore();

  const selectedId = config.interviewerPersona || config.avatarId || 'marcus';
  const [playingVoiceId, setPlayingVoiceId] = useState(null);
  const [activeTab, setActiveTab] = useState('executive'); // 'executive' | 'all'

  // Clean up speech synthesis on unmount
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

    const utterance = new SpeechSynthesisUtterance(persona.introMessage || 'Hello, I am ready for our interview.');
    utterance.rate = 1.0;
    utterance.pitch = persona.gender === 'Female' ? 1.05 : 0.95;

    // Pick an appropriate natural voice if available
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

    utterance.onend = () => {
      setPlayingVoiceId(null);
    };

    utterance.onerror = () => {
      setPlayingVoiceId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-[#070A11]">
      <div className="max-w-[1020px] mx-auto space-y-7">
        {/* Top Navigation Row: Back, AI Mock Interview, Exit */}
        <div className="flex items-center justify-between text-xs font-[500] text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setStage('configure')}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <span className="text-[11px] uppercase tracking-wider font-[600] text-slate-400 dark:text-slate-500">
            AI Mock Interview
          </span>

          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>

        {/* Step Progression Bar: Step 1 (Done), Step 2 (Active), Step 3 (Pending) */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-[550]">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Configuration</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">—</span>
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-[600]">
            <span>02</span>
            <span>Interviewer</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">—</span>
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-[500]">
            <span>03</span>
            <span>Device Check</span>
          </div>
        </div>

        {/* Page Heading & Description */}
        <div className="space-y-1">
          <h1 className="text-[26px] sm:text-[30px] font-[650] tracking-tight text-slate-900 dark:text-white leading-snug">
            Choose Your Interviewer
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
            Select the AI interviewer for your practice session.
          </p>
        </div>

        {/* Studio Cards Grid: 2 Large Side-by-Side Video Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-7">
          {INTERVIEWER_PERSONAS.slice(0, activeTab === 'executive' ? 2 : 4).map((persona) => {
            const isSelected = selectedId === persona.id;
            const isPlaying = playingVoiceId === persona.id;

            return (
              <div
                key={persona.id}
                onClick={() => handleSelectInterviewer(persona.id)}
                className={`group relative flex flex-col rounded-[14px] overflow-hidden border transition-all duration-200 cursor-pointer bg-white dark:bg-[#0D121F] ${
                  isSelected
                    ? 'border-slate-900 dark:border-white shadow-md ring-1 ring-slate-900 dark:ring-white'
                    : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.18] hover:shadow-xs'
                }`}
              >
                {/* Photographic Studio Video Window */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={persona.avatarUrl}
                    alt={persona.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    loading="eager"
                  />

                  {/* Top-Right Status Badge */}
                  {isSelected ? (
                    <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/95 dark:bg-white text-white dark:text-slate-950 text-[11px] font-[650] shadow-sm backdrop-blur-sm">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Selected</span>
                    </div>
                  ) : (
                    <div className="absolute top-3.5 right-3.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/40 text-white/90 text-[11px] font-medium backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Click to Select</span>
                    </div>
                  )}
                </div>

                {/* Card Details: Name, Role, Style, and Audio Preview */}
                <div className="p-5 sm:p-6 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    {/* Name & Gender Badge */}
                    <div className="flex items-center justify-between">
                      <h2 className="text-[17px] sm:text-[18px] font-[650] text-slate-900 dark:text-white">
                        {persona.name}
                      </h2>
                      <span className="text-[11px] font-[550] text-slate-400 dark:text-slate-500">
                        {persona.gender}
                      </span>
                    </div>

                    {/* Executive Title */}
                    <div className="text-[12px] sm:text-[13px] font-[550] text-slate-500 dark:text-slate-400">
                      {persona.title}
                    </div>

                    {/* Conversational Bio / Evaluation Style */}
                    <p className="text-[12px] sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {persona.style}
                    </p>
                  </div>

                  {/* Action Bar: Preview Voice button and Selection State */}
                  <div className="pt-3.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => handlePreviewVoice(e, persona)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-[600] border transition-colors cursor-pointer ${
                        isPlaying
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>Stop Preview</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Preview Voice</span>
                        </>
                      )}
                    </button>

                    <span
                      className={`text-[12px] font-[600] ${
                        isSelected
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {isSelected ? 'Ready' : 'Choose'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Secondary Switch: View Additional Interviewers */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setActiveTab((prev) => (prev === 'executive' ? 'all' : 'executive'))}
            className="text-xs font-[550] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
          >
            {activeTab === 'executive'
              ? 'View more AI interviewers (Alex Mercer, Emma Rodriguez)'
              : 'Show primary studio interviewers (Marcus Vance & Sarah Jenkins)'}
          </button>
        </div>

        {/* Bottom Actions: Back and Continue to Device Check */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStage('configure')}
            className="h-[44px] px-5 rounded-[10px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-[13px] sm:text-[14px] font-[600] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            ← Back to Configuration
          </button>

          <button
            type="button"
            onClick={() => setStage('device-check')}
            className="inline-flex items-center justify-center gap-2 h-[46px] px-6 sm:px-7 rounded-[10px] bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 text-white text-[13px] sm:text-[14px] font-[600] shadow-sm hover:shadow transition-all duration-150 cursor-pointer active:scale-[0.99]"
          >
            <span>Continue to Device Check</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewerSelection;
