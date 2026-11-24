import React from 'react';
import { Volume2, Mic, Sparkles, Video, CheckCircle2 } from 'lucide-react';
import { getInterviewerPersona } from '../../data/interviewerPersonas';

/**
 * AIAvatar — 21st.dev Executive Live Video Interviewer Card
 *
 * Renders the actual photographic studio video stream of the AI Interviewer
 * (Marcus Vance, Sarah Jenkins, etc.) with real-time conversational state telemetry.
 */
export const AIAvatar = ({
  state = 'idle',
  personaId = 'marcus',
  interviewerName = '',
  interviewerTitle = '',
  className = '',
}) => {
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';

  const persona = getInterviewerPersona(personaId);
  const displayName = interviewerName || persona?.name || 'Marcus Vance';
  const displayTitle = interviewerTitle || persona?.title || 'Staff Systems Architect & Tech Lead';
  const avatarImage = persona?.avatarUrl || '/avatars/marcus-tech.jpg';

  return (
    <div
      className={`relative w-full h-full min-h-[260px] sm:min-h-[290px] rounded-[14px] overflow-hidden border border-slate-200/80 dark:border-white/[0.1] bg-slate-950 shadow-sm flex flex-col justify-between ${className}`}
    >
      {/* High-Fidelity Studio Portrait Video Feed */}
      <img
        src={avatarImage}
        alt={displayName}
        className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ${
          isSpeaking ? 'scale-[1.02]' : 'scale-100'
        }`}
      />

      {/* Subtle Cinematic Vignette Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-slate-950/40 pointer-events-none" />

      {/* Top Telemetry Header */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-[11px] font-mono font-medium text-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Studio Feed • 1080p</span>
        </div>

        {/* State Telemetry Pill */}
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md border transition-all ${
            isSpeaking
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              : isListening
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
              : isThinking
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              : 'bg-slate-900/80 text-slate-300 border-white/10'
          }`}
        >
          {isSpeaking && <Volume2 className="w-3 h-3 text-emerald-400 animate-pulse" />}
          {isListening && <Mic className="w-3 h-3 text-cyan-400 animate-bounce" />}
          {isThinking && <Sparkles className="w-3 h-3 text-amber-400 animate-spin" />}
          <span className="capitalize">
            {isSpeaking ? 'Speaking' : isListening ? 'Listening' : isThinking ? 'Analyzing' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Bottom Identity & Active Waveform HUD */}
      <div className="relative z-10 p-3.5 sm:p-4 space-y-2">
        {/* Animated Sound Waveform when Speaking or Listening */}
        {isSpeaking && (
          <div className="flex items-center gap-1 py-1">
            <span className="w-1 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <span className="w-1 h-5 rounded-full bg-emerald-400 animate-pulse delay-75" />
            <span className="w-1 h-6 rounded-full bg-emerald-400 animate-pulse delay-150" />
            <span className="w-1 h-4 rounded-full bg-emerald-400 animate-pulse delay-100" />
            <span className="w-1 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-[650] text-white tracking-tight">{displayName}</h3>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                AI Host
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-medium truncate max-w-[220px]">
              {displayTitle}
            </p>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-slate-400 bg-black/40 px-2 py-1 rounded-md backdrop-blur-xs border border-white/5">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>LiveKit</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAvatar;
