import React, { useState, useEffect } from 'react';
import {
  Presentation,
  Sparkles,
  Play,
  Pause,
  XCircle,
  RotateCcw,
  Layers,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

export const StudyWhiteboardTeacherView = ({
  documents = [],
  courses = [],
  videoLessons = [],
  videoJobs = [],
  onRefresh,
  onOpenVideoPlayer,
}) => {
  const readyDocs = documents.filter((d) => d.status === 'ready');
  const [voices, setVoices] = useState([]);

  const [documentId, setDocumentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topic, setTopic] = useState('');
  const [selectedPages, setSelectedPages] = useState('');
  const [customConcept, setCustomConcept] = useState('');

  const [level, setLevel] = useState('Intermediate');
  const [language, setLanguage] = useState('English');
  const [style, setStyle] = useState('Step-by-Step');
  const [targetDuration, setTargetDuration] = useState('3');
  const [voiceId, setVoiceId] = useState('gemini:Kore');
  const [batchScope, setBatchScope] = useState('complete');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    studyStudioApi.getWhiteboardVoices().then((v) => {
      setVoices(v);
      if (v[0]?.id) setVoiceId(v[0].id);
    }).catch(() => {});
  }, []);

  // Poll active render jobs
  const hasActiveJobs = videoJobs.some((j) =>
    ['queued', 'preparing_source', 'generating_plan', 'generating_script', 'planning_scenes', 'generating_narration', 'rendering_animations', 'composing_video', 'encoding_mp4', 'validating_output'].includes(j.status)
    || j.status === 'processing'
  );

  useEffect(() => {
    if (!hasActiveJobs) return;
    const t = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      onRefresh?.();
    }, 12000);
    return () => clearInterval(t);
  }, [hasActiveJobs, onRefresh]);

  const selectedCourse = courses.find((c) => c.id === courseId) || null;
  const chapters = selectedCourse?.chapters || [];

  const handleGenerateSingle = async (e) => {
    e.preventDefault();
    if (!documentId && !courseId && !topic.trim() && !customConcept.trim()) {
      toast.error('Select a PDF, course, topic, or enter a custom concept');
      return;
    }
    try {
      setSubmitting(true);
      await studyStudioApi.generateWhiteboardVideo({
        documentId,
        courseId,
        chapterId,
        topic: topic.trim(),
        selectedPages: selectedPages.trim(),
        customConcept: customConcept.trim(),
        level,
        language,
        style,
        targetDuration,
        voiceId,
      });
      toast.success('Whiteboard lesson queued for rendering');
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to queue whiteboard lesson');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateCourseBatch = async () => {
    if (!documentId && !courseId) {
      toast.error('Select a PDF or existing AI course to generate a complete video course');
      return;
    }
    try {
      setSubmitting(true);
      const res = await studyStudioApi.generateVideoCourse({
        documentId,
        courseId,
        chapterId,
        scope: batchScope,
        level,
        language,
        style,
        voiceId,
      });
      toast.success(`Queued ${res?.jobs?.length || 0} video lesson(s) for course`);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to queue video course');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJobAction = async (jobId, action) => {
    try {
      await studyStudioApi.controlVideoJob(jobId, action);
      toast.success(`Job ${action}ed`);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Job action failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Presentation className="w-5 h-5 text-indigo-400" />
          <span>AI Whiteboard Teacher</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
          Generate narrated, step-by-step animated whiteboard MP4 lessons and complete video courses from PDFs
        </p>
      </div>

      {/* Generator Controls */}
      <Card className="p-5 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] space-y-4">
        <form onSubmit={handleGenerateSingle} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Uploaded PDF / Document</label>
              <select
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Optional Ready Document...</option>
                {readyDocs.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Existing AI Course</label>
              <select
                value={courseId}
                onChange={(e) => { setCourseId(e.target.value); setChapterId(''); }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Optional Course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Chapter (optional)</label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                disabled={!chapters.length}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white disabled:opacity-50"
              >
                <option value="">All Chapters</option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>{ch.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Topic / Lesson Title</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. CPU Scheduling & Gantt Charts"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Selected PDF Pages</label>
              <input
                type="text"
                value={selectedPages}
                onChange={(e) => setSelectedPages(e.target.value)}
                placeholder="e.g. 1-3, 5"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Custom Concept / Question</label>
              <input
                type="text"
                value={customConcept}
                onChange={(e) => setCustomConcept(e.target.value)}
                placeholder="e.g. Compare FCFS vs SJF with example"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Level</label>
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Teaching Style</label>
              <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
                <option value="Conceptual">Conceptual</option>
                <option value="Step-by-Step">Step-by-Step</option>
                <option value="Exam Preparation">Exam Preparation</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Target Duration</label>
              <select value={targetDuration} onChange={(e) => setTargetDuration(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
                <option value="3">3 minutes</option>
                <option value="5">5 minutes</option>
                <option value="10">10 minutes</option>
                <option value="15">15 minutes</option>
                <option value="auto">Auto</option>
              </select>
            </div>
            <div className="space-y-1 col-span-2 md:col-span-1">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Licensed Voice</label>
              <select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-[#24324E]">
            <div className="flex items-center gap-2">
              <select
                value={batchScope}
                onChange={(e) => setBatchScope(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              >
                <option value="overview">Overview Only</option>
                <option value="chapter">Selected Chapter</option>
                <option value="complete">Complete Course</option>
              </select>
              <Button type="button" variant="outline" size="sm" disabled={submitting} onClick={handleGenerateCourseBatch}>
                <Layers className="w-3.5 h-3.5 mr-1" /> Generate Complete Video Course
              </Button>
            </div>

            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              {submitting ? 'Queueing...' : 'Generate Video'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Render Queue & Completed Lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-6 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Render Queue ({videoJobs.length})
          </div>
          {videoJobs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">No video render jobs yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {videoJobs.map((j) => {
                const isDone = j.status === 'ready';
                const isFailed = j.status === 'failed' || j.status === 'cancelled';
                const isRunning = !isDone && !isFailed && j.status !== 'paused';
                return (
                  <div key={j.id} className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{j.lessonTitle}</div>
                        <div className="text-[10px] text-slate-400 capitalize flex items-center gap-1.5">
                          {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                          {isFailed && <AlertCircle className="w-3 h-3 text-rose-400" />}
                          {isRunning && <Loader2 className="w-3 h-3 text-indigo-400 animate-spin" />}
                          <span>{String(j.stage || j.status).replace(/_/g, ' ')} • {j.progress || 0}%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isRunning && (
                          <>
                            <button type="button" onClick={() => handleJobAction(j.id, 'pause')} title="Pause" className="p-1 text-slate-400 hover:text-white cursor-pointer">
                              <Pause className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => handleJobAction(j.id, 'cancel')} title="Cancel" className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer">
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {(isFailed || j.status === 'paused') && (
                          <button type="button" onClick={() => handleJobAction(j.id, 'retry')} title="Retry / Resume" className="p-1 text-slate-400 hover:text-indigo-400 cursor-pointer">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#0B1020] overflow-hidden">
                      <div className={`h-full transition-all ${isFailed ? 'bg-rose-500' : isDone ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${j.progress || 0}%` }} />
                    </div>
                    {j.error && <p className="text-[10px] text-rose-400">{j.error}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6 p-4 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Rendered Whiteboard Videos ({videoLessons.length})
          </div>
          {videoLessons.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Completed MP4 lessons will appear here.</p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {videoLessons.map((v) => (
                <div key={v.id} className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{v.title}</div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {Math.round(v.durationSec || 0)}s</span>
                      <span>{v.resolution || '1280x720'}</span>
                      <span>{v.language}</span>
                    </div>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => onOpenVideoPlayer?.(v.id)}>
                    <Play className="w-3.5 h-3.5 mr-1" /> Play
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
