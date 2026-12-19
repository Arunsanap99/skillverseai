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
  idle: 'Open Skillio assistant (Ctrl+Shift+K)',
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

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {!isOpen && (
          <motion.div className="skillio-fab-dock flex">
            <motion.button
              type="button"
              onClick={onToggleOpen}
              whileTap={{ scale: 0.97 }}
              className="relative h-9 w-9 sm:w-auto sm:px-3 flex items-center justify-center gap-2 rounded-lg text-purple-primary bg-app-hover hover:bg-indigo-500/15 transition-colors"
              title={ariaLabel}
              aria-label={ariaLabel}
              data-voice-state={buttonState}
            >
              <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
                {buttonState === 'processing' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[2px] rounded-lg border-2 border-transparent border-t-current border-r-current animate-spin"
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
                        className="w-[2px] h-3.5 rounded-full bg-current origin-center"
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
                  <SkillioBrandMark className="w-5 h-5" />
                )}
              </span>
              <span className="hidden sm:inline text-[13px] font-semibold">Skillio</span>
              {buttonState !== 'idle' && (
                <span aria-hidden="true" className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${dotClass}`} />
              )}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
});

export default SkillioFloatingButton;
