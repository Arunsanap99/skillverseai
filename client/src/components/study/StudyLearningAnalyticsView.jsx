import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  BookOpen,
  HelpCircle,
  Layers,
  PlaySquare,
  AlertTriangle,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

export const StudyLearningAnalyticsView = ({ tracker = {}, onSwitchView, onStartWeakQuiz }) => {
  const m = tracker.metrics || {};
  const completedTopics = tracker.completedTopics || [];
  const remainingLessons = tracker.remainingLessons || [];
  const weakTopics = tracker.weakTopics || [];
  const continueLearning = tracker.continueLearning || [];

  const kpis = [
    {
      label: 'Course Lessons',
      value: `${m.completedLessons || 0} / ${m.totalLessons || 0}`,
      sub: `${m.totalCourses || 0} active courses`,
      icon: BookOpen,
    },
    {
      label: 'Quiz Accuracy',
      value: `${m.quizAveragePct || 0}%`,
      sub: `${m.quizAttemptsCount || 0} attempts logged`,
      icon: HelpCircle,
    },
    {
      label: 'Flashcards Known',
      value: `${m.knownCards || 0} / ${m.totalCards || 0}`,
      sub: `${m.dueReviewCards || 0} due for review`,
      icon: Layers,
    },
    {
      label: 'Videos Watched',
      value: `${m.watchedVideos || 0} / ${m.totalSavedVideos || 0}`,
      sub: `${Math.round((m.totalStudySeconds || 0) / 60)}m doc reading`,
      icon: PlaySquare,
    },
  ];

  const completionPct = m.totalLessons > 0 ? Math.round(((m.completedLessons || 0) / m.totalLessons) * 100) : 0;
  const flashcardPct = m.totalCards > 0 ? Math.round(((m.knownCards || 0) / m.totalCards) * 100) : 0;
  const videoPct = m.totalSavedVideos > 0 ? Math.round(((m.watchedVideos || 0) / m.totalSavedVideos) * 100) : 0;
  const overallMastery = Math.round((completionPct + (m.quizAveragePct || 0) + flashcardPct + videoPct) / 4);

  const skillBars = [
    { label: 'Course Completion', pct: completionPct, detail: `${m.completedLessons || 0}/${m.totalLessons || 0} lessons` },
    { label: 'Quiz Accuracy', pct: m.quizAveragePct || 0, detail: `${m.quizAttemptsCount || 0} attempts` },
    { label: 'Flashcard Mastery', pct: flashcardPct, detail: `${m.knownCards || 0}/${m.totalCards || 0} cards` },
    { label: 'Video Lessons Watched', pct: videoPct, detail: `${m.watchedVideos || 0}/${m.totalSavedVideos || 0} videos` },
  ];

  return (
    <div className="space-y-3 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#6D4AFF] to-[#7C3AED] text-white flex items-center justify-center shadow-md shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] dark:text-white">
              Study Analytics
            </h1>
            <p className="text-xs text-[#4B5563] dark:text-[#B4BFD6]">
              Track your study time, quizzes and revision.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button size="sm" variant="outline" onClick={() => onSwitchView?.('videos')}>AI Video Teacher</Button>
          <Button size="sm" variant="primary" onClick={() => onSwitchView?.('quiz_flashcards')}>Practice Quiz</Button>
        </div>
      </div>

      {/* Mastery Ring + Skill Breakdown */}
      <Card className="p-3 sm:p-5 bg-white dark:bg-[#11182B] border-[#E6E8F5] dark:border-[#24324E] shadow-[0_6px_22px_-10px_rgba(109,74,255,0.08)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 items-center">
          <div className="lg:col-span-4 flex items-center gap-3">
            <div className="relative w-24 h-24 rounded-full flex items-center justify-center shrink-0" style={{ background: `conic-gradient(#6D4AFF ${overallMastery * 3.6}deg, rgba(109,74,255,0.14) 0deg)` }}>
              <div className="w-[76px] h-[76px] rounded-full bg-white dark:bg-[#11182B] flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-[#111827] dark:text-white">{overallMastery}%</span>
                <span className="text-[10px] text-[#6B7280] dark:text-[#94A3B8]">Mastery</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#111827] dark:text-white">Overall Study Progress</div>
              <div className="text-xs text-[#6B7280] dark:text-[#B4BFD6]">
                {Math.round((m.totalStudySeconds || 0) / 60)} min reading • {m.totalNotes || 0} notes
              </div>
              <div className="text-[11px] text-purple-primary font-semibold">
                {m.dueReviewCards || 0} flashcards due for review
              </div>
            </div>
          </div>
          <div className="lg:col-span-8 grid grid-cols-2 gap-2 sm:gap-3 max-sm:[&>div]:p-2.5 max-sm:[&>div>div:first-child]:flex-col max-sm:[&>div>div:first-child]:items-start">
            {skillBars.map((sb) => (
              <div key={sb.label} className="p-3 rounded-xl bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#111827] dark:text-white">{sb.label}</span>
                  <span className="font-bold text-purple-primary">{sb.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#E6E8F5] dark:bg-[#24324E] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED]" style={{ width: `${Math.min(100, sb.pct)}%` }} />
                </div>
                <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8]">{sb.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 max-sm:[&>div]:p-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-4 bg-white dark:bg-[#11182B] border-[#E6E8F5] dark:border-[#24324E] space-y-2 shadow-[0_6px_22px_-10px_rgba(109,74,255,0.08)]">
              <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#94A3B8]">
                <span>{k.label}</span>
                <Icon className="w-4 h-4 text-[#6D4AFF]" />
              </div>
              <div className="text-2xl font-extrabold text-[#111827] dark:text-white">{k.value}</div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">{k.sub}</div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Continue Learning */}
        <Card className="lg:col-span-6 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Continue Learning Recommendations</h2>
          {continueLearning.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              Start a course, quiz, or flashcard deck to populate personalized recommendations.
            </p>
          ) : (
            <div className="space-y-2">
              {continueLearning.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => (item.kind === 'quiz_retry' ? onStartWeakQuiz?.(item.topic) : onSwitchView?.(item.view))}
                  >
                    Resume <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Weak Topics */}
        <Card className="lg:col-span-6 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Weak Topics from Quizzes</span>
          </h2>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              No weak topics flagged yet. Complete quizzes to identify concepts needing practice.
            </p>
          ) : (
            <div className="space-y-2">
              {weakTopics.map((wt) => (
                <div
                  key={wt.topic}
                  className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{wt.topic}</div>
                    <div className="text-[10px] text-amber-300">{wt.misses} missed question(s)</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => onStartWeakQuiz?.(wt.topic)}>
                    Practice Topic
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Completed Topics ({completedTopics.length})
          </h2>
          {completedTopics.length === 0 ? (
            <p className="text-xs text-slate-400">No lessons marked completed yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {completedTopics.map((t) => (
                <div key={t.lessonId} className="text-xs text-slate-300 flex items-center justify-between py-1 border-b border-slate-800/60">
                  <span className="truncate">{t.title}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">{t.courseTitle}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" /> Remaining Lessons ({remainingLessons.length})
          </h2>
          {remainingLessons.length === 0 ? (
            <p className="text-xs text-slate-400">All course lessons completed or no courses generated yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {remainingLessons.map((l) => (
                <div key={l.lessonId} className="text-xs text-slate-300 flex items-center justify-between py-1 border-b border-slate-800/60">
                  <span className="truncate">{l.title}</span>
                  <span className="text-[10px] text-indigo-400 shrink-0">~{l.estimatedMinutes}m</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
