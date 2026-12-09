import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Square, RotateCcw, CheckCircle2, Sparkles, User } from 'lucide-react';
import { computeWordDiff, joinSegmentsSpacing } from '../../utils/grammarDiff';

const EMOTION_BADGES = {
  happy: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  excited: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
  sad: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
  tired: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25',
  confused: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  warm: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  encouraging: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  curious: 'bg-indigo-500/10 text-indigo-600 dark:text-[#748BFF] border-indigo-500/25',
  empathetic: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
  celebratory: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
  calm: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25',
};

export const MessageBubble = ({
  message,
  isSpeakingThis = false,
  onPlayVoice,
  onStopVoice,
}) => {
  const isUser = message.role === 'user';
  const grammar = message.grammar;

  const diff = useMemo(() => {
    if (!isUser || !grammar?.hasMistakes || !grammar?.correctedText) return null;
    const result = computeWordDiff(message.content, grammar.correctedText);
    if (!result.hasChanges) return null;
    return {
      original: joinSegmentsSpacing(result.originalSegments),
      corrected: joinSegmentsSpacing(result.correctedSegments),
    };
  }, [isUser, grammar, message.content]);

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="flex justify-end"
      >
        <div className="max-w-[88%] sm:max-w-[75%] rounded-2xl rounded-tr-sm border border-indigo-500/30 bg-indigo-600/10 dark:bg-[#1A2540] px-4 py-3 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-end gap-1.5 text-[10px] font-medium text-indigo-600 dark:text-[#748BFF]">
            <span>You</span>
            <User className="w-3 h-3" />
          </div>

          {!diff ? (
            <p className="text-sm text-slate-900 dark:text-[#F4F6FC] leading-relaxed whitespace-pre-wrap">
              {message.content}
            </p>
          ) : (
            <div className="space-y-2.5">
              {/* Original sentence with incorrect words highlighted in red */}
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Your Sentence
                </span>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {diff.original.map((seg, idx) => (
                    <React.Fragment key={idx}>
                      {seg.prefixSpace && ' '}
                      {seg.type === 'removed' ? (
                        <span className="px-1 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 line-through decoration-rose-500/70 font-medium">
                          {seg.text}
                        </span>
                      ) : (
                        <span>{seg.text}</span>
                      )}
                    </React.Fragment>
                  ))}
                </p>
              </div>

              {/* Corrected sentence with fixed words highlighted in green */}
              <div className="pt-2 border-t border-slate-200/70 dark:border-[#2A3B5C] space-y-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  Better English
                </span>
                <p className="text-sm leading-relaxed text-slate-900 dark:text-[#F4F6FC]">
                  {diff.corrected.map((seg, idx) => (
                    <React.Fragment key={idx}>
                      {seg.prefixSpace && ' '}
                      {seg.type === 'added' ? (
                        <span className="px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                          {seg.text}
                        </span>
                      ) : (
                        <span>{seg.text}</span>
                      )}
                    </React.Fragment>
                  ))}
                </p>
                {grammar?.explanation && (
                  <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] pt-0.5">
                    {grammar.explanation}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  const emotion = message.emotion || 'warm';
  const emotionClass = EMOTION_BADGES[emotion] || EMOTION_BADGES.warm;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="flex justify-start"
    >
      <div className="max-w-[90%] sm:max-w-[78%] rounded-2xl rounded-tl-sm border border-slate-300/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] px-4 py-3 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 text-white flex items-center justify-center shadow-2xs">
              <Sparkles className="w-3 h-3" />
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-[#F4F6FC]">
              SkillVerse Speak
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize border ${emotionClass}`}>
              {emotion}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {isSpeakingThis ? (
              <button
                type="button"
                onClick={onStopVoice}
                aria-label="Stop speaking"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onPlayVoice?.(message)}
                aria-label="Play or replay AI response"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-[#B4BFD6] border border-slate-200 dark:border-[#24324E] hover:text-indigo-600 dark:hover:text-[#748BFF] transition-colors cursor-pointer"
              >
                {message.hasPlayedOnce ? (
                  <RotateCcw className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3 h-3" />
                )}
                <span>{message.hasPlayedOnce ? 'Replay' : 'Listen'}</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-slate-800 dark:text-[#F4F6FC] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    </motion.div>
  );
};
