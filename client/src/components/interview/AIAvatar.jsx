import React, { useState } from 'react';
import { Volume2, Mic, Sparkles, CheckCircle2 } from 'lucide-react';
import { getInterviewerPersona } from '../../data/interviewerPersonas';

/**
 * AIAvatar — Executive Live Video Interviewer Card
 *
 * Renders the studio portrait feed of the selected AI Interviewer
 * with clean conversational state telemetry and resilient image fallback.
 */
export const AIAvatar = ({
  state = 'idle',
  personaId = 'marcus',
  interviewerName = '',
  interviewerTitle = '',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';

  const persona = getInterviewerPersona(personaId);
  const displayName = interviewerName || persona?.name || 'Marcus Vance';
  const displayTitle = interviewerTitle || persona?.title || 'Staff Systems Architect & Tech Lead';
  const avatarImage = persona?.avatarUrl || '/avatars/marcus-tech.jpg';

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`relative w-full h-full min-h-[250px] sm:min-h-[280px] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/[0.1] bg-slate-950 shadow-xs flex flex-col justify-between ${className}`}
    >
      {/* Studio Portrait Video Feed with Initials Fallback */}
      {!imgFailed && avatarImage ? (
        <img
          src={avatarImage}
          alt={displayName}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 ease-out ${
            isSpeaking ? 'scale-[1.02]' : 'scale-100'
          }`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200">
          <div className="w-20 h-20 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-2xl font-bold">
            {initials}
          </div>
        </div>
      )}

      {/* Subtle Vignette Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-slate-950/40 pointer-events-none" />

      {/* Top Telemetry Header */}
      <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-[11px] font-mono font-medium text-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Studio Feed • HD</span>
        </div>

        {/* Conversational State Pill */}
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md border transition-colors duration-150 ${
            isSpeaking
              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/35'
              : isListening
              ? 'bg-indigo-500/25 text-indigo-100 border-indigo-400/35'
              : isThinking
              ? 'bg-amber-500/20 text-amber-200 border-amber-500/35'
              : 'bg-slate-900/80 text-slate-200 border-white/10'
          }`}
        >
          {isSpeaking && <Volume2 className="w-3 h-3 text-emerald-300 animate-pulse" aria-hidden="true" />}
          {isListening && <Mic className="w-3 h-3 text-indigo-300 animate-pulse" aria-hidden="true" />}
          {isThinking && <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" aria-hidden="true" />}
          <span>
            {isSpeaking ? 'Speaking' : isListening ? 'Listening' : isThinking ? 'Analyzing' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Bottom Identity & Calm Waveform HUD */}
      <div className="relative z-10 p-4 space-y-2">
        {isSpeaking && (
          <div aria-hidden="true" className="flex items-center gap-1 py-1">
            <span className="w-1 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <span className="w-1 h-5 rounded-full bg-emerald-400 animate-pulse delay-75" />
            <span className="w-1 h-6 rounded-full bg-emerald-400 animate-pulse delay-150" />
            <span className="w-1 h-4 rounded-full bg-emerald-400 animate-pulse delay-100" />
            <span className="w-1 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-white tracking-tight truncate">
                {displayName}
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15 shrink-0">
                AI Host
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-medium truncate">
              {displayTitle}
            </p>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-black/45 px-2 py-1 rounded-md backdrop-blur-xs border border-white/10 shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>Audio Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAvatar;
