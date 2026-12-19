import React from 'react';
import { CalendarClock, Globe2, Presentation, Sparkles, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

const PREVIEWS = {
  planner: {
    title: 'AI Study Planner',
    icon: CalendarClock,
    phase: 'Phase 3',
    summary: 'Adaptive daily schedules built from your course deadlines, weak quiz topics, and flashcard due dates.',
    highlights: [
      'Auto-scheduled spaced repetition blocks synced with Flashcard intervals',
      'Weak-topic quiz drills prioritized before exam dates',
      'Daily study-hour targets with Learning Analytics tracking',
    ],
  },
  research: {
    title: 'Deep Research Studio',
    icon: Globe2,
    phase: 'Phase 3',
    summary: 'Multi-source academic search combining OpenAlex, arXiv preprints, and your uploaded PDF library.',
    highlights: [
      'Cross-paper synthesis with verifiable DOI/arXiv & page citations',
      'Save synthesized briefs directly into Smart Notes & Courses',
      'Zero fabricated citations — strict source attribution',
    ],
  },
  whiteboard: {
    title: 'AI Whiteboard Teacher',
    icon: Presentation,
    phase: 'Phase 3',
    summary: 'Animated step-by-step whiteboard video lessons rendered with Remotion, KaTeX, Manim, and Piper TTS.',
    highlights: [
      'Renders chapters from your AI Course Builder into MP4 lessons',
      'Hand-drawn diagrams, equations, and synchronized English/Hindi narration',
      'Interactive pause-and-ask AI Tutor checkpoints mid-lesson',
    ],
  },
};

export const StudyPhase3PreviewView = ({ viewId = 'whiteboard', onSwitchView }) => {
  const cfg = PREVIEWS[viewId] || PREVIEWS.whiteboard;
  const Icon = cfg.icon;

  return (
    <Card className="p-6 md:p-8 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] space-y-5 max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 text-[10px] font-bold uppercase">
              <Sparkles className="w-3 h-3" /> Scheduled for {cfg.phase}
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">{cfg.title}</h1>
          </div>
        </div>
      </div>

      <p className="text-sm text-slate-600 dark:text-[#CBD5E1]">{cfg.summary}</p>

      <div className="space-y-2">
        {cfg.highlights.map((h) => (
          <div
            key={h}
            className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-700 dark:text-[#CBD5E1]"
          >
            {h}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <Button size="sm" variant="primary" onClick={() => onSwitchView?.('courses')}>
          Open AI Course Builder <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Button>
        <Button size="sm" variant="outline" onClick={() => onSwitchView?.('videos')}>
          Open Video Learning
        </Button>
      </div>
    </Card>
  );
};
