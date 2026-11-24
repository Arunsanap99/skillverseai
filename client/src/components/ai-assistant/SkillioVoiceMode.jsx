import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  PhoneOff,
  MessageSquare,
  Sparkles,
  Radio,
  RotateCcw,
  UserCheck,
  ChevronDown,
  Play,
  Square,
  X,
  Check,
} from 'lucide-react';
import { voiceAgentEngine, INDIAN_VOICE_AGENTS } from '../../services/voiceAgentEngine';

/**
 * SkillVerse AI — Skillio Voice Mode Interactive Interface
 *
 * Provides a natural, immersive, full two-way conversational voice canvas:
 * - 4 Selectable Indian Voice Agents: Aarav, Ananya, Kabir, Meera
 * - Voice preview & instant switching without context breakage
 * - Fluid multi-layered reactive audio orb synced with AnalyserNode frequency data
 * - Real-time 32-bar dynamic equalizer waveform
 * - Real-time state transitions: Connecting → Listening → Thinking → Speaking
 * - Sub-150ms Barge-In interruption (tap or speak to interrupt immediately)
 * - Live real-time subtitle transcripts
 * - Ergonomic hardware controls: Mic Mute, Speaker Mute, End Session, Switch to Text
 */
export const SkillioVoiceMode = ({
  onCloseVoiceMode,
  onAppendMessage,
  getConversationHistory,
  activeContext,
}) => {
  const [voiceState, setVoiceState] = useState(voiceAgentEngine.getState() || 'connecting');
  const [audioLevel, setAudioLevel] = useState(0);
  const [waveformBars, setWaveformBars] = useState(() => new Array(32).fill(0.08));
  const [activeVoiceAgent, setActiveVoiceAgent] = useState(() => voiceAgentEngine.getVoiceAgent());
  const [isVoicePickerOpen, setIsVoicePickerOpen] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState(null);

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [proactivePrompts, setProactivePrompts] = useState(true);
  const [userTranscript, setUserTranscript] = useState('');
  const [aiTranscript, setAiTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [lastMetric, setLastMetric] = useState(null);

  const canvasRef = useRef(null);

  // Initialize and bind to VoiceAgentEngine
  useEffect(() => {
    // 1. Listen for state changes
    const unsubState = voiceAgentEngine.on('state_change', ({ state, error, interrupted }) => {
      setVoiceState(state);
      if (error) setErrorMessage(error);
      if (state === 'listening' && interrupted) {
        setAiTranscript((prev) => (prev ? `${prev} [Interrupted]` : ''));
      }
    });

    // 2. Audio level & 32-bar waveform updates
    const unsubLevel = voiceAgentEngine.on('audio_level', ({ level, waveform }) => {
      setAudioLevel(level);
      if (Array.isArray(waveform) && waveform.length > 0) {
        setWaveformBars(waveform);
      }
    });

    // 3. Live user subtitles
    const unsubUser = voiceAgentEngine.on('user_transcript', ({ text }) => {
      setUserTranscript(text);
      setErrorMessage(null);
    });

    // 4. Live AI subtitles
    const unsubAi = voiceAgentEngine.on('ai_transcript', ({ text }) => {
      setAiTranscript(text);
    });

    // 5. Active Voice Agent changes
    const unsubAgent = voiceAgentEngine.on('voice_agent_changed', ({ voiceAgent }) => {
      setActiveVoiceAgent(voiceAgent);
    });

    // 6. Voice preview state
    const unsubPrevStart = voiceAgentEngine.on('preview_started', ({ voiceAgentId }) => {
      setPreviewingVoiceId(voiceAgentId);
    });
    const unsubPrevEnd = voiceAgentEngine.on('preview_ended', () => {
      setPreviewingVoiceId(null);
    });

    // 7. Diagnostic metrics
    const unsubMetric = voiceAgentEngine.on('diagnostic_metric', ({ metric, ms }) => {
      setLastMetric(`${metric}: ${ms}ms`);
    });

    // 8. Start live session
    voiceAgentEngine.startSession({
      onTurnComplete: ({ role, content }) => {
        if (typeof onAppendMessage === 'function') {
          onAppendMessage(role, content);
        }
      },
      getConversationHistory,
      activeContext,
    });

    return () => {
      unsubState();
      unsubLevel();
      unsubUser();
      unsubAi();
      unsubAgent();
      unsubPrevStart();
      unsubPrevEnd();
      unsubMetric();
      voiceAgentEngine.stopSession();
    };
  }, []);

  // Handle Canvas Reactive Orb Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    let baseRadius = 56;
    let pulsePhase = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      pulsePhase += 0.04;

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Amplitude dynamic scale
      const dynamicScale = Math.min(1.8, 1 + audioLevel * 2.5);
      const currentRadius = baseRadius * dynamicScale;

      // Color palette based on voice state and active persona
      let color1 = 'rgba(99, 102, 241, '; // Indigo
      let color2 = 'rgba(139, 92, 246, '; // Purple

      if (voiceState === 'listening') {
        color1 = 'rgba(16, 185, 129, '; // Emerald
        color2 = 'rgba(6, 182, 212, ';   // Cyan
      } else if (voiceState === 'speaking') {
        color1 = 'rgba(168, 85, 247, '; // Purple
        color2 = 'rgba(236, 72, 153, '; // Pink
      } else if (voiceState === 'thinking') {
        color1 = 'rgba(99, 102, 241, ';
        color2 = 'rgba(168, 85, 247, ';
      }

      // Outer Breathing Aura Wave
      const auraGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        currentRadius * 0.4,
        centerX,
        centerY,
        currentRadius * 1.6
      );
      const waveAlpha = 0.25 + Math.sin(pulsePhase) * 0.1;
      auraGrad.addColorStop(0, color1 + `${waveAlpha})`);
      auraGrad.addColorStop(0.6, color2 + `${waveAlpha * 0.5})`);
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Middle Dynamic Ring with undulating ripples
      ctx.save();
      ctx.beginPath();
      const points = 16;
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const waveOffset = Math.sin(angle * 3 + pulsePhase * 2) * (audioLevel * 18);
        const r = currentRadius + waveOffset;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const ringGrad = ctx.createLinearGradient(
        centerX - currentRadius,
        centerY - currentRadius,
        centerX + currentRadius,
        centerY + currentRadius
      );
      ringGrad.addColorStop(0, color1 + '0.75)');
      ringGrad.addColorStop(1, color2 + '0.75)');
      ctx.fillStyle = ringGrad;
      ctx.fill();
      ctx.restore();

      // Core Solid Glowing Nucleus
      const coreGrad = ctx.createRadialGradient(
        centerX - 8,
        centerY - 8,
        0,
        centerX,
        centerY,
        currentRadius * 0.7
      );
      coreGrad.addColorStop(0, '#FFFFFF');
      coreGrad.addColorStop(0.3, color1 + '0.9)');
      coreGrad.addColorStop(1, color2 + '0.95)');

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [voiceState, audioLevel, activeVoiceAgent]);

  const handleOrbClick = () => {
    // If speaking, tapping the orb acts as instant barge-in
    if (voiceState === 'speaking') {
      voiceAgentEngine.handleBargeIn();
    } else if (voiceState === 'thinking') {
      // If stuck thinking, tapping immediately resets to listening
      voiceAgentEngine.resetToListening();
    } else if (voiceState === 'listening') {
      // If listening, tapping ensures audio context & speech recognition are primed
      voiceAgentEngine.resumeRecognitionSafely();
    }
  };

  const handleQuickAsk = (promptText) => {
    setUserTranscript(promptText);
    voiceAgentEngine.setState('thinking');
    voiceAgentEngine.lastCommittedUserQuery = promptText;
    const fallback = voiceAgentEngine.generateLocalFallback(promptText);
    voiceAgentEngine.enqueueSentenceChunk(fallback);
  };

  const handleToggleMic = () => {
    const next = !isMicMuted;
    setIsMicMuted(next);
    voiceAgentEngine.setMicMuted(next);
  };

  const handleToggleSpeaker = () => {
    const next = !isSpeakerMuted;
    setIsSpeakerMuted(next);
    voiceAgentEngine.setSpeakerMuted(next);
  };

  const handleEndCall = () => {
    voiceAgentEngine.stopSession();
    if (typeof onCloseVoiceMode === 'function') {
      onCloseVoiceMode();
    }
  };

  const handleSelectVoice = (agentId) => {
    voiceAgentEngine.setVoiceAgent(agentId);
    setActiveVoiceAgent(INDIAN_VOICE_AGENTS[agentId] || INDIAN_VOICE_AGENTS.aarav);
    setIsVoicePickerOpen(false);
  };

  const handleTogglePreview = (agentId, e) => {
    e.stopPropagation();
    if (previewingVoiceId === agentId) {
      voiceAgentEngine.stopSpeaking();
      setPreviewingVoiceId(null);
    } else {
      voiceAgentEngine.previewVoice(agentId);
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-4 sm:p-5 bg-gradient-to-b from-[#080B14] via-[#0D1220] to-[#060810] text-white select-none overflow-hidden animate-in fade-in duration-200">
      {/* Top Header Bar: Status Indicator & Voice Selector Trigger */}
      <div className="w-full flex items-center justify-between shrink-0 z-20">
        {/* Left: Connection & State Status Pill */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                voiceState === 'listening'
                  ? 'bg-emerald-400'
                  : voiceState === 'user_speaking'
                  ? 'bg-cyan-400'
                  : voiceState === 'speaking'
                  ? 'bg-purple-400'
                  : 'bg-indigo-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                voiceState === 'listening'
                  ? 'bg-emerald-500'
                  : voiceState === 'user_speaking'
                  ? 'bg-cyan-500'
                  : voiceState === 'speaking'
                  ? 'bg-purple-500'
                  : 'bg-indigo-500'
              }`}
            />
          </span>
          <span className="text-[11px] font-medium tracking-wide text-slate-200">
            {voiceState === 'listening'
              ? 'Listening...'
              : voiceState === 'user_speaking'
              ? 'Listening to you...'
              : voiceState === 'thinking'
              ? 'Skillio is thinking...'
              : voiceState === 'speaking'
              ? `${activeVoiceAgent?.name || 'Skillio'} is speaking`
              : voiceState === 'connecting'
              ? 'Connecting audio...'
              : 'Voice Mode'}
          </span>
          {lastMetric && (
            <span className="text-[9px] font-mono text-emerald-400/90 pl-1 border-l border-white/10 hidden sm:inline">
              {lastMetric}
            </span>
          )}
        </div>

        {/* Right: Voice Persona Selector Pill */}
        <button
          type="button"
          onClick={() => setIsVoicePickerOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-medium transition-all cursor-pointer hover:border-indigo-500/50"
          title="Select Indian Voice Agent"
        >
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="font-semibold">{activeVoiceAgent?.name}</span>
          <span className="text-[10px] text-indigo-400/80 hidden sm:inline">({activeVoiceAgent?.gender})</span>
          <ChevronDown className="w-3 h-3 text-indigo-400 opacity-70 ml-0.5" />
        </button>
      </div>

      {/* Central Interactive Orb & Waveform Canvas */}
      <div
        className="relative flex-1 w-full flex flex-col items-center justify-center my-auto cursor-pointer"
        onClick={handleOrbClick}
      >
        {/* Animated Canvas Orb */}
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          className="w-56 h-56 sm:w-64 sm:h-64 transition-transform hover:scale-105 active:scale-95 duration-200"
        />

        {/* Real-time 32-Bar Audio Equalizer Waveform */}
        <div className="w-56 sm:w-64 h-8 flex items-center justify-center gap-1 mt-1 px-2">
          {waveformBars.map((amp, idx) => {
            const heightPx = Math.max(
              3,
              voiceState === 'speaking' || voiceState === 'listening'
                ? amp * 28 + (voiceState === 'speaking' ? Math.sin(idx * 0.4) * 4 : 0)
                : voiceState === 'thinking'
                ? 4 + Math.sin(Date.now() * 0.005 + idx * 0.3) * 3
                : 3
            );
            return (
              <span
                key={idx}
                style={{ height: `${heightPx}px` }}
                className={`w-1 rounded-full transition-all duration-75 ${
                  voiceState === 'listening'
                    ? 'bg-emerald-400/70'
                    : voiceState === 'speaking'
                    ? 'bg-gradient-to-t from-purple-500 to-pink-400'
                    : voiceState === 'thinking'
                    ? 'bg-indigo-400/60'
                    : 'bg-slate-600/40'
                }`}
              />
            );
          })}
        </div>

        {/* State Hint */}
        <div className="mt-1 text-center">
          <p className="text-[11px] font-medium text-slate-300">
            {voiceState === 'listening' &&
              (isMicMuted ? 'Microphone muted. Tap mic to unmute.' : 'Speak naturally in Hindi, English, or Hinglish.')}
            {voiceState === 'speaking' && 'Tap orb or speak to interrupt (Instant Barge-In)'}
            {voiceState === 'thinking' && 'Analyzing context & reasoning... (Tap orb to reset)'}
            {voiceState === 'connecting' && 'Starting high-fidelity audio stream...'}
          </p>
        </div>

        {/* Real-time Subtitles / Floating User Input & Quick Questions */}
        <div className="w-full max-w-sm mt-3 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] backdrop-blur-md min-h-[48px] max-h-24 overflow-y-auto text-center flex flex-col items-center justify-center">
          {userTranscript && (
            <p className="text-xs text-indigo-200 italic line-clamp-2">
              "{userTranscript}"
            </p>
          )}
          {!userTranscript && !errorMessage && (
            <div className="flex items-center gap-1.5 flex-wrap justify-center text-[10px]">
              <button
                type="button"
                onClick={() => handleQuickAsk('Bhai, Python kya hai?')}
                className="px-2 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 border border-white/[0.08] transition-colors cursor-pointer"
              >
                "Bhai, Python kya hai?"
              </button>
              <button
                type="button"
                onClick={() => handleQuickAsk('Explain quicksort')}
                className="px-2 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 border border-white/[0.08] transition-colors cursor-pointer"
              >
                "Explain quicksort"
              </button>
            </div>
          )}
          {errorMessage && (
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-xs text-rose-400 font-medium">{errorMessage}</p>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  voiceAgentEngine.resumeRecognitionSafely();
                }}
                className="px-2.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 text-[10px] font-medium transition-colors cursor-pointer"
              >
                Tap to Retry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Controls */}
      <div className="w-full flex items-center justify-center gap-3 pt-2 z-10 shrink-0">
        {/* 1. Mute / Unmute Microphone */}
        <button
          type="button"
          onClick={handleToggleMic}
          className={`p-3 rounded-full border transition-all cursor-pointer shadow-lg active:scale-95 ${
            isMicMuted
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 hover:bg-rose-500/30'
              : 'bg-white/[0.08] border-white/[0.12] text-slate-200 hover:bg-white/[0.14] hover:text-white'
          }`}
          title={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        {/* 2. End Voice Call (Central Crimson Button) */}
        <button
          type="button"
          onClick={handleEndCall}
          className="p-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-[0_8px_25px_rgba(225,29,72,0.4)] transition-all cursor-pointer hover:scale-105 active:scale-95"
          title="End Voice Call"
        >
          <PhoneOff className="w-5 h-5" />
        </button>

        {/* 3. Mute / Unmute Speaker */}
        <button
          type="button"
          onClick={handleToggleSpeaker}
          className={`p-3 rounded-full border transition-all cursor-pointer shadow-lg active:scale-95 ${
            isSpeakerMuted
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 hover:bg-rose-500/30'
              : 'bg-white/[0.08] border-white/[0.12] text-slate-200 hover:bg-white/[0.14] hover:text-white'
          }`}
          title={isSpeakerMuted ? 'Unmute AI speaker' : 'Mute AI speaker'}
        >
          {isSpeakerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* 4. Switch Voice Agent Modal Trigger */}
        <button
          type="button"
          onClick={() => setIsVoicePickerOpen(true)}
          className="p-3 rounded-full bg-white/[0.08] border border-white/[0.12] text-slate-200 hover:bg-white/[0.14] hover:text-white transition-all cursor-pointer active:scale-95"
          title="Switch Voice Agent"
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
        </button>
      </div>

      {/* Voice Agent Selection Modal Overlay */}
      {isVoicePickerOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsVoicePickerOpen(false);
          }}
          className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="w-full max-w-sm bg-[#0E1424] border border-white/[0.12] rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-semibold text-white">Select Indian Voice Agent</h3>
                <p className="text-[11px] text-slate-400">Natural Indian accent • Switch anytime</p>
              </div>
              <button
                type="button"
                onClick={() => setIsVoicePickerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List of 4 Indian Voice Agents */}
            <div className="space-y-2">
              {Object.values(INDIAN_VOICE_AGENTS).map((agent) => {
                const isSelected = activeVoiceAgent?.id === agent.id;
                const isPreviewing = previewingVoiceId === agent.id;

                return (
                  <div
                    key={agent.id}
                    onClick={() => handleSelectVoice(agent.id)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                      isSelected
                        ? 'bg-indigo-600/25 border-indigo-500/80 shadow-md ring-1 ring-indigo-500/40'
                        : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Avatar Circle */}
                      <div
                        className={`w-9 h-9 rounded-full bg-gradient-to-br ${agent.avatarGradient} flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-xs`}
                      >
                        {agent.name[0]}
                      </div>
                      <div className="text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-white group-hover:text-indigo-200 transition-colors">
                            {agent.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/[0.08] text-slate-300 capitalize">
                            {agent.gender}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/30 text-indigo-300 font-medium">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{agent.tagline}</p>
                        <p className="text-[9px] text-indigo-400/80 font-mono">{agent.languages}</p>
                      </div>
                    </div>

                    {/* Action buttons: Play Preview & Select */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleTogglePreview(agent.id, e)}
                        className={`p-2 rounded-lg border transition-all cursor-pointer ${
                          isPreviewing
                            ? 'bg-indigo-600 text-white border-indigo-400 ring-2 ring-indigo-400/50'
                            : 'bg-white/[0.06] text-slate-300 border-white/[0.08] hover:bg-white/[0.14] hover:text-white'
                        }`}
                        title={isPreviewing ? 'Stop Preview' : 'Listen to Voice Sample'}
                      >
                        {isPreviewing ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectVoice(agent.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white/[0.08] text-slate-300 hover:bg-indigo-600 hover:text-white'
                        }`}
                      >
                        {isSelected ? '✓' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-white/[0.06] text-[11px] text-slate-400">
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-200 transition-colors">
                <input
                  type="checkbox"
                  checked={proactivePrompts}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setProactivePrompts(next);
                    voiceAgentEngine.setProactivePromptsEnabled(next);
                  }}
                  className="rounded border-white/20 text-indigo-600 focus:ring-0 cursor-pointer"
                />
                <span>Gentle Silence Nudge</span>
              </label>
              <button
                type="button"
                onClick={() => setIsVoicePickerOpen(false)}
                className="px-3 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ChatGPTVoiceMode = SkillioVoiceMode;
export default SkillioVoiceMode;
