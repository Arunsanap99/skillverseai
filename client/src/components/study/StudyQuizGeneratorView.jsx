import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Bot,
  FileText,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

export const StudyQuizGeneratorView = ({
  documents = [],
  courses = [],
  quizzes = [],
  attempts = [],
  initialCourseId = '',
  initialTopic = '',
  onRefresh,
  onAskTutorContext,
}) => {
  const navigate = useNavigate();
  const readyDocs = documents.filter((d) => d.status === 'ready');

  const [documentId, setDocumentId] = useState('');
  const [courseId, setCourseId] = useState(initialCourseId || '');
  const [topic, setTopic] = useState(initialTopic || '');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [timerMinutes, setTimerMinutes] = useState(10);
  const [generating, setGenerating] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startTimeMs, setStartTimeMs] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState(null);

  useEffect(() => {
    if (initialCourseId) setCourseId(initialCourseId);
  }, [initialCourseId]);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (!activeQuiz || latestAttempt) return;
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [activeQuiz, latestAttempt, secondsLeft]);

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setLatestAttempt(null);
    setSecondsLeft((quiz.timerMinutes || 10) * 60);
    setStartTimeMs(Date.now());
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!documentId && !courseId && !topic.trim()) {
      toast.error('Select a document, course, or enter a topic');
      return;
    }
    try {
      setGenerating(true);
      const quiz = await studyStudioApi.generateQuiz({
        documentId,
        courseId,
        topic: topic.trim(),
        count: Number(count) || 5,
        difficulty,
        timerMinutes: Number(timerMinutes) || 10,
      });
      toast.success(`Generated ${quiz?.questions?.length || 0}-question quiz`);
      startQuiz(quiz);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeQuiz) return;
    try {
      setSubmitting(true);
      const spent = Math.max(1, Math.round((Date.now() - startTimeMs) / 1000));
      const attempt = await studyStudioApi.submitQuizAttempt(activeQuiz.id, {
        answers,
        timeSpentSeconds: spent,
      });
      setLatestAttempt(attempt);
      toast.success(`Quiz scored: ${attempt.score}/${attempt.total} (${attempt.percentage}%)`);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryWeakTopics = async (weakTopics = []) => {
    if (!weakTopics.length) return;
    setTopic(weakTopics.join(', '));
    setDifficulty('Medium');
    try {
      setGenerating(true);
      const quiz = await studyStudioApi.generateQuiz({
        documentId: activeQuiz?.documentId || documentId,
        courseId: activeQuiz?.courseId || courseId,
        topic: `Weak topics focus: ${weakTopics.join(', ')}`,
        count: 5,
        difficulty: 'Medium',
        timerMinutes: 10,
      });
      startQuiz(quiz);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to generate weak-topic retry quiz');
    } finally {
      setGenerating(false);
    }
  };

  const formatClock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-400" />
          <span>Quiz Generator</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
          PDF-grounded MCQ quizzes with timed attempts, explanations, and weak-topic retries
        </p>
      </div>

      {/* Generator Controls */}
      <Card className="p-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
        <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Document</label>
            <select
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              <option value="">Any / None</option>
              {readyDocs.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              <option value="">None</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. AVL Trees, Deadlocks"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="md:col-span-4 flex flex-wrap sm:flex-nowrap gap-2">
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              aria-label="Question count"
            >
              {[5, 10, 15, 20].map((n) => (
                <option key={n} value={n}>{n} Qs</option>
              ))}
            </select>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              aria-label="Difficulty"
            >
              {['Easy', 'Medium', 'Hard', 'Mixed'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={60}
              value={timerMinutes}
              onChange={(e) => setTimerMinutes(e.target.value)}
              className="w-16 px-2 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              title="Timer (minutes)"
            />
            <Button type="submit" variant="primary" size="sm" disabled={generating} className="rounded-xl flex-1">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              {generating ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Active Test / Results */}
        <div className="lg:col-span-8 space-y-4">
          {!activeQuiz ? (
            <Card className="p-10 text-center bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Generate or select a saved quiz</p>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-1">
                Correct answers stay hidden during active attempts and are graded securely on the server.
              </p>
            </Card>
          ) : latestAttempt ? (
            <Card className="p-5 space-y-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#24324E]">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Score: {latestAttempt.score}/{latestAttempt.total} ({latestAttempt.percentage}%)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Weak topics: {(latestAttempt.weakTopics || []).join(', ') || 'None'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(latestAttempt.weakTopics || []).length > 0 && (
                    <Button size="sm" variant="primary" onClick={() => handleRetryWeakTopics(latestAttempt.weakTopics)}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry Weak Topics
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => startQuiz(activeQuiz)}>
                    Retake
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {(latestAttempt.results || []).map((r, idx) => (
                  <div
                    key={r.questionId}
                    className={`p-4 rounded-xl border space-y-2 ${
                      r.isCorrect
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/30 bg-rose-500/5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-start gap-2">
                        {r.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span>Q{idx + 1}. {r.question}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutorContext?.({
                            contextType: 'quiz_question',
                            documentId: activeQuiz.documentId || '',
                            question: `Why is "${r.options?.[r.correctIndex]}" correct for "${r.question}"${!r.isCorrect ? ` and why is "${r.options?.[r.selectedIndex] || 'my answer'}" wrong` : ''}?`,
                            contextPayload: r,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        <Bot className="w-3 h-3" /> Ask Tutor
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-300 space-y-1">
                      <div>Your answer: <span className="font-semibold">{r.selectedIndex >= 0 ? r.options[r.selectedIndex] : 'Unanswered'}</span></div>
                      <div>Correct answer: <span className="font-semibold text-emerald-400">{r.options[r.correctIndex]}</span></div>
                      <div className="text-slate-400">{r.explanation}</div>
                    </div>
                    {(r.sourcePages || []).length > 0 && activeQuiz.documentId && (
                      <div className="flex gap-1.5">
                        {r.sourcePages.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => navigate(`/app/learning/study-assistant/${activeQuiz.documentId}?page=${p}`)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] cursor-pointer"
                          >
                            <FileText className="w-2.5 h-2.5" /> Source Page {p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="p-5 space-y-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#24324E]">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{activeQuiz.title}</h2>
                  <p className="text-xs text-slate-400">{activeQuiz.questions?.length || 0} questions</p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/15 text-indigo-300 text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" /> {formatClock(secondsLeft)}
                </div>
              </div>

              <div className="space-y-4">
                {(activeQuiz.questions || []).map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] space-y-2.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Q{idx + 1}. {q.question}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt, oIdx) => {
                        const selected = answers[q.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                                : 'bg-white dark:bg-[#11182B] text-slate-700 dark:text-[#CBD5E1] border-slate-200 dark:border-[#303C50]'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" onClick={handleSubmit} disabled={submitting} className="rounded-xl">
                  {submitting ? 'Grading...' : 'Submit Quiz'}
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right: Saved Quizzes & Recent Attempts */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-4 space-y-2.5 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Saved Quizzes ({quizzes.length})</div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {quizzes.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => startQuiz(q)}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] hover:border-indigo-500/40 cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{q.title}</div>
                  <div className="text-[10px] text-slate-400">{q.questions?.length || 0} questions • {q.difficulty}</div>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4 space-y-2.5 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Attempts ({attempts.length})</div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {attempts.map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{a.quizTitle}</div>
                    <div className="text-[10px] text-slate-400">{new Date(a.createdAt).toLocaleDateString()}</div>
                  </div>
                  <span className="text-xs font-bold text-indigo-400 shrink-0">{a.percentage}%</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
