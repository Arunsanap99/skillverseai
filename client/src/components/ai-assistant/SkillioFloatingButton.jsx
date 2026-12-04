import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { voiceAgentEngine } from '../../services/voiceAgentEngine';

/**
 * Derive compact button visual state from VoiceAgentEngine + chat loading + browser online status.
 * @param {string} voiceState
 * @param {boolean} isChatLoading
 * @param {boolean} isOnline
 * @returns {'idle'|'listening'|'processing'|'speaking'|'disconnected'}
 */
export function resolveSkillioButtonState(voiceState, isChatLoading = false, isOnline = true) {
  if (!isOnline || voiceState === 'error') return 'disconnected';
  if (voiceState === 'speaking') return 'speaking';
  if (voiceState === 'listening' || voiceState === 'user_speaking') return 'listening';
  if (
    voiceState === 'connecting' ||
    voiceState === 'thinking' ||
    voiceState === 'reconnecting' ||
    isChatLoading
  ) {
    return 'processing';
  }
  return 'idle';
}

/**
 * Unique, pixel-snapped Skillio AI acoustic-chat emblem (24x24 grid).
 * Crisp squircle chat silhouette framing 3 living harmonic voice bars & corner signal dot.
 * Uses currentColor for crisp rendering across amber-orange launcher and light/dark drawer surfaces.
 */
export const SkillioBrandMark = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 3.5C16.85 3.5 20.5 6.8 20.5 11.25C20.5 15.7 16.85 19 12 19C10.75 19 9.58 18.78 8.55 18.38L5 19.75L6.15 16.5C4.48 15.14 3.5 13.32 3.5 11.25C3.5 6.8 7.15 3.5 12 3.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {animated ? (
      <>
        <motion.line
          x1="9"
          y1="9.25"
          x2="9"
          y2="13.25"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          animate={{ scaleY: [0.8, 1.25, 0.8] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '9px 11.25px' }}
        />
        <motion.line
          x1="12"
          y1="7.75"
          x2="12"
          y2="14.75"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          animate={{ scaleY: [1.05, 0.72, 1.05] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
          style={{ transformOrigin: '12px 11.25px' }}
        />
        <motion.line
          x1="15"
          y1="9.25"
          x2="15"
          y2="13.25"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          animate={{ scaleY: [0.8, 1.2, 0.8] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          style={{ transformOrigin: '15px 11.25px' }}
        />
      </>
    ) : (
      <>
        <line x1="9" y1="9.25" x2="9" y2="13.25" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
        <line x1="12" y1="7.75" x2="12" y2="14.75" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
        <line x1="15" y1="9.25" x2="15" y2="13.25" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
      </>
    )}
    <circle cx="19" cy="5.5" r="1.5" fill="currentColor" />
  </svg>
);

const STATUS_DOT_MAP = {
  idle: 'bg-emerald-400',
  listening: 'bg-emerald-300',
  processing: 'bg-amber-300',
  speaking: 'bg-cyan-300',
  disconnected: 'bg-rose-400',
};

const STATE_LABEL_MAP = {
  idle: 'Open Skillio assistant (Ctrl+K)',
  listening: 'Skillio voice listening — click to open',
  processing: 'Skillio processing — click to open',
  speaking: 'Skillio speaking — click to open',
  disconnected: 'Skillio offline — click to open',
};

/**
 * Animated, audio-reactive floating launcher for Skillio AI.
 * GPU-composited motion (transform/opacity only), ambient specular sheen, and 60fps direct-DOM PCM waveform.
 */
export const SkillioFloatingButton = React.memo(function SkillioFloatingButton({
  isOpen,
  isChatLoading = false,
  onToggleOpen,
}) {
  const [voiceState, setVoiceState] = useState(() => voiceAgentEngine.getState() || 'idle');
  const [isMicMuted, setIsMicMuted] = useState(() => Boolean(voiceAgentEngine.isMicMuted));
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );

  const barRefs = useRef([]);
  const buttonState = resolveSkillioButtonState(voiceState, isChatLoading, isOnline);
  const buttonStateRef = useRef(buttonState);
  buttonStateRef.current = buttonState;

  useEffect(() => {
    const unsubState = voiceAgentEngine.on('state_change', ({ state }) => {
      setVoiceState(state || 'idle');
    });
    const unsubMute = voiceAgentEngine.on('mic_muted', (muted) => {
      setIsMicMuted(Boolean(muted));
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
    }

    return () => {
      unsubState();
      unsubMute();
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      }
    };
  }, []);

  // Direct DOM waveform updates while AI speaks — zero React state churn at 60fps
  useEffect(() => {
    if (buttonState !== 'speaking') {
      barRefs.current.forEach((el) => {
        if (el) el.style.transform = '';
      });
      return undefined;
    }

    const unsubLevel = voiceAgentEngine.on('audio_level', ({ level = 0, waveform = [] }) => {
      if (buttonStateRef.current !== 'speaking') return;
      const sampleIndices = [8, 11, 13, 16];
      for (let i = 0; i < 4; i++) {
        const el = barRefs.current[i];
        if (!el) continue;
        const bin = waveform[sampleIndices[i]] ?? level;
        const scale = Math.max(0.32, Math.min(1.18, 0.35 + bin * 1.15 + level * 0.45));
        el.style.transform = `scaleY(${scale.toFixed(3)})`;
      }
    });

    return () => {
      unsubLevel();
      barRefs.current.forEach((el) => {
        if (el) el.style.transform = '';
      });
    };
  }, [buttonState]);

  const showWaveform =
    (buttonState === 'listening' && !isMicMuted) || buttonState === 'speaking';
  const dotClass = STATUS_DOT_MAP[buttonState] || STATUS_DOT_MAP.idle;
  const ariaLabel = STATE_LABEL_MAP[buttonState] || STATE_LABEL_MAP.idle;
  const isLiveAudio = buttonState === 'listening' || buttonState === 'speaking';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!isOpen && (
          <motion.div
            key="skillio-fab-wrapper"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94, pointerEvents: 'none', transition: { duration: 0.15 } }}
            className="skillio-fab-dock fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 select-none overflow-hidden rounded-xl"
          >
            <motion.button
              type="button"
              onClick={onToggleOpen}
              animate={
                buttonState === 'idle'
                  ? {
                    y: [0, -1.5, 0],
                    scale: [1, 1.012, 1],
                    transition: {
                      y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
                      scale: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
                    },
                  }
                  : {
                    y: 0,
                    scale: 1,
                  }
              }
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className={`group relative h-10 pl-2 pr-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:via-indigo-400 hover:to-violet-500 text-white border transition-all duration-200 cursor-pointer flex items-center gap-2 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#161D2E] ${buttonState === 'speaking'
                ? 'border-indigo-300/60 shadow-[0_12px_32px_-6px_rgba(99,102,241,0.65),0_6px_16px_-4px_rgba(139,92,246,0.55)]'
                : buttonState === 'disconnected'
                  ? 'border-rose-400/50 opacity-90 shadow-[0_8px_20px_-6px_rgba(244,63,94,0.3)]'
                  : 'border-white/20 dark:border-indigo-400/30 shadow-[0_8px_24px_-6px_rgba(99,102,241,0.45),0_4px_12px_-4px_rgba(139,92,246,0.35)] hover:shadow-[0_12px_30px_-6px_rgba(99,102,241,0.6),0_6px_18px_-4px_rgba(139,92,246,0.5)]'
                }`}
              title={ariaLabel}
              aria-label={ariaLabel}
              data-voice-state={buttonState}
            >
              {/* GPU-composited warm specular sheen sweep */}
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-22deg] opacity-0 group-hover:opacity-100"
                animate={
                  buttonState === 'speaking' || buttonState === 'processing'
                    ? {
                      x: ['-120%', '360%'],
                      opacity: [0, 0.9, 0],
                      transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.8 },
                    }
                    : buttonState === 'idle'
                      ? {
                        x: ['-120%', '360%'],
                        opacity: [0, 0.9, 0],
                        transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.7 },
                      }
                      : buttonState === 'idle'
                        ? {
                          x: ['-120%', '360%'],
                          opacity: [0, 0.75, 0],
                          transition: { duration: 1.75, repeat: Infinity, ease: 'easeInOut', repeatDelay: 4.5 },
                        }
                        : undefined
                }
              />

              {/* Medallion with animated vector emblem, PCM waveform, or orbital spinner */}
              <span className="relative w-7 h-7 rounded-lg bg-white/15 dark:bg-white/10 text-white border border-white/20 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                {buttonState === 'processing' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[2px] rounded-lg border-2 border-transparent border-t-white border-r-indigo-200/80 animate-spin"
                  />
                )}

                {showWaveform ? (
                  <span className="flex items-center justify-center gap-[2.5px] h-3.5" aria-hidden="true">
                    {[0, 1, 2, 3].map((idx) => (
                      <motion.span
                        key={idx}
                        ref={(el) => {
                          barRefs.current[idx] = el;
                        }}
                        className="w-[2px] h-3.5 rounded-full bg-white origin-center"
                        animate={
                          buttonState === 'listening'
                            ? {
                              scaleY: [0.35, idx === 1 || idx === 2 ? 0.88 : 0.62, 0.35],
                              transition: {
                                duration: 0.95,
                                repeat: Infinity,
                                ease: 'easeInOut',
                                delay: idx * 0.12,
                              },
                            }
                            : undefined
                        }
                      />
                    ))}
                  </span>
                ) : buttonState === 'processing' ? (
                  <motion.span
                    className="flex items-center justify-center"
                    animate={{
                      scale: [0.94, 1.06, 0.94],
                      transition: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' },
                    }}
                  >
                    <SkillioBrandMark className="w-4 h-4" />
                  </motion.span>
                ) : (
                  <SkillioBrandMark className="w-4 h-4" animated />
                )}
              </span>

              {/* Brand Label */}
              <span className="relative text-xs font-semibold tracking-tight leading-none text-white">
                Skillio
              </span>

              {/* Live status indicator with rhythmic GPU halo */}
              <span className="relative flex items-center justify-center w-2.5 h-2.5 shrink-0" aria-hidden="true">
                {(isLiveAudio || buttonState === 'idle') && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-emerald-400"
                    animate={
                      isLiveAudio
                        ? {
                          scale: [1, 1.9],
                          opacity: [0.6, 0],
                          transition: { duration: 1.35, repeat: Infinity, ease: 'easeOut' },
                        }
                        : {
                          scale: [1, 1.75],
                          opacity: [0.42, 0],
                          transition: { duration: 2.6, repeat: Infinity, ease: 'easeOut' },
                        }
                    }
                  />
                )}
                <span className={`relative w-1.5 h-1.5 rounded-full ${dotClass}`} />
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
});

export default SkillioFloatingButton;
