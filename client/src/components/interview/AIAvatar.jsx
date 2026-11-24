import React from 'react';
import { Bot, Mic, Volume2, Sparkles } from 'lucide-react';

/**
 * AIAvatar
 * Executive AI Interviewer representation with live state telemetry.
 */
export const AIAvatar = ({
  state = 'idle',
  personaId = 'alex',
  interviewerName = 'AI Interviewer',
  interviewerTitle = 'Technical Lead & System Architect',
  className = '',
}) => {
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 bg-[#0C1017] border border-white/[0.08] rounded-2xl text-center relative overflow-hidden shadow-2xl ${className}`}
    >
      {/* Background ambient radial glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.06),transparent_65%)]" />

      {/* Avatar Halo & Icon Ring */}
      <div className="relative mb-3 flex items-center justify-center">
        {/* Animated aura during active states */}
        {isSpeaking && (
          <div className="absolute inset-0 -m-3 rounded-full bg-emerald-500/20 blur-md animate-pulse" />
        )}
        {isListening && (
          <div className="absolute inset-0 -m-3 rounded-full bg-cyan-500/20 blur-md animate-ping duration-1000" />
        )}
        {isThinking && (
          <div className="absolute inset-0 -m-3 rounded-full bg-amber-500/15 blur-md animate-pulse" />
        )}

        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center text-lg font-bold transition-all relative z-10 ${
            isSpeaking
              ? 'bg-emerald-500/15 border-2 border-emerald-400 text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
              : isListening
              ? 'bg-cyan-500/15 border-2 border-cyan-400 text-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.35)]'
              : isThinking
              ? 'bg-amber-500/15 border-2 border-amber-400 text-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.35)]'
              : 'bg-white/[0.04] border border-white/[0.12] text-slate-300'
          }`}
        >
          {isSpeaking ? (
            <Volume2 className="w-7 h-7 text-emerald-400 animate-pulse" />
          ) : isListening ? (
            <Mic className="w-7 h-7 text-cyan-400 animate-bounce" />
          ) : isThinking ? (
            <Sparkles className="w-7 h-7 text-amber-400 animate-spin" />
          ) : (
            <Bot className="w-7 h-7 text-slate-400" />
          )}
        </div>
      </div>

      {/* Interviewer Identity */}
      <div className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5 z-10">
        <span>{interviewerName}</span>
        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
          AI
        </span>
      </div>
      <div className="text-[11px] text-slate-400 mt-0.5 z-10">{interviewerTitle}</div>

      {/* Dynamic Audio Visualizer Bar when speaking */}
      {isSpeaking && (
        <div className="flex items-center gap-1 my-2.5 z-10">
          <span className="w-1 h-3 rounded-full bg-emerald-400 animate-pulse" />
          <span className="w-1 h-5 rounded-full bg-emerald-400 animate-pulse delay-75" />
          <span className="w-1 h-6 rounded-full bg-emerald-400 animate-pulse delay-150" />
          <span className="w-1 h-4 rounded-full bg-emerald-400 animate-pulse delay-100" />
          <span className="w-1 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </div>
      )}

      {/* Status telemetry pill */}
      <div
        className={`mt-3 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold tracking-wider uppercase z-10 border ${
          isSpeaking
            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
            : isListening
            ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
            : isThinking
            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            : 'bg-white/[0.04] text-slate-400 border-white/[0.08]'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isSpeaking
              ? 'bg-emerald-400 animate-ping'
              : isListening
              ? 'bg-cyan-400 animate-ping'
              : isThinking
              ? 'bg-amber-400 animate-ping'
              : 'bg-slate-500'
          }`}
        />
        <span>{state}</span>
      </div>
    </div>
  );
};

export default AIAvatar;
