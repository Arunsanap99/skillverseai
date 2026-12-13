import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  X,
  RefreshCw,
  Copy,
  Download,
  FileText,
  Sparkles,
  CheckCircle2,
  Mic,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { jobMatchingApi } from '../../services/jobMatchingService';

export const CoverLetterModal = ({ open, job, onClose }) => {
  const [tone, setTone] = useState('professional');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');
  const [groundedSkills, setGroundedSkills] = useState([]);

  const generate = useCallback(async () => {
    if (!job) return;
    setLoading(true);
    setError('');
    try {
      const res = await jobMatchingApi.generateCoverLetter({
        job,
        tone,
        jobTitle: job.title,
        company: job.company || job.companyName,
      });
      const text = res?.coverLetter || res?.draft || res?.text || '';
      setContent(text);
      setGroundedSkills(
        Array.isArray(res?.groundedSkills)
          ? res.groundedSkills
          : Array.isArray(res?.keyHighlights)
            ? res.keyHighlights
            : []
      );
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Failed to generate cover letter.');
    } finally {
      setLoading(false);
    }
  }, [job, tone]);

  useEffect(() => {
    if (open && job) generate();
  }, [open, job, generate]);

  if (!open || !job) return null;

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard?.writeText(content);
    toast.success('Cover letter copied to clipboard');
  };

  const handleDownload = () => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cover_Letter_${String(job.company || 'Company').replace(/[^a-z0-9]+/gi, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1010] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cover Letter Generator"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[88vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              Grounded Cover Letter
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {job.title} · {job.company || job.companyName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cover letter modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Tone:</span>
              {['professional', 'enthusiastic', 'concise'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-2.5 py-1 rounded-lg capitalize font-medium cursor-pointer border ${
                    tone === t
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={generate} disabled={loading} className="gap-1.5 text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <textarea
            value={loading ? 'Generating grounded cover letter from your verified resume...' : content}
            onChange={(e) => setContent(e.target.value)}
            disabled={loading}
            rows={12}
            className="w-full rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#0D1323] p-3.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />

          {groundedSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">Grounded skills used:</span>
              {groundedSkills.map((sk) => (
                <Badge key={sk} variant="outline" className="text-[10px]">
                  {sk}
                </Badge>
              ))}
            </div>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Review and edit before applying. SkillVerse AI never sends emails or submits applications automatically.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] flex items-center justify-end gap-2 bg-slate-50/80 dark:bg-[#0E1629]">
          <Button size="sm" variant="outline" onClick={handleCopy} disabled={!content || loading} className="gap-1.5 text-xs">
            <Copy className="w-3.5 h-3.5" /> Copy
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={!content || loading} className="gap-1.5 text-xs">
            <Download className="w-3.5 h-3.5" /> Export .txt
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const InterviewPrepModal = ({ open, job, onClose }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [brief, setBrief] = useState(null);

  useEffect(() => {
    if (!open || !job) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    jobMatchingApi
      .getInterviewPrepBrief({ job })
      .then((res) => {
        if (!cancelled) setBrief(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.response?.data?.error?.message || err?.message || 'Failed to load interview plan.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, job]);

  if (!open || !job) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1010] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Job-Specific Interview Prep"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[88vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                Job-Specific Interview Prep
              </h3>
              {brief?.interviewMode && (
                <Badge variant="outline" className="text-[10px] capitalize">
                  {brief.interviewMode} · {brief.difficultyLevel}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {job.title} · {job.company || job.companyName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interview prep modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Building personalized interview preparation plan...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          ) : brief ? (
            <>
              {/* Technical Topics */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] space-y-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Recommended Focus Topics</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...(brief.technicalTopics?.languages || []),
                    ...(brief.technicalTopics?.frameworks || []),
                    ...(brief.technicalTopics?.databases || []),
                    ...(brief.technicalTopics?.dsaConcepts || []).slice(0, 3),
                  ].map((topic) => (
                    <Badge key={topic} variant="outline" className="text-[10px]">
                      {topic}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Project Discussion */}
              {brief.projectDiscussionTopics?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Grounded Resume & Project Questions
                  </p>
                  {brief.projectDiscussionTopics.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{p.prompt}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Gap & HR Questions */}
              {(brief.gapFocusQuestions?.length > 0 || brief.hrAndBehavioralQuestions?.length > 0) && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Skill Gap & Behavioral Practice
                  </p>
                  {[...(brief.gapFocusQuestions || []), ...(brief.hrAndBehavioralQuestions || [])]
                    .slice(0, 5)
                    .map((q, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-[#24324E] text-xs text-slate-600 dark:text-slate-300"
                      >
                        <span className="font-semibold text-indigo-600 dark:text-[#8DA2FF] mr-1.5">
                          [{q.topic || q.focus || 'Practice'}]
                        </span>
                        {q.question}
                      </div>
                    ))}
                </div>
              )}

              {brief.companySpecificPrep?.note && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {brief.companySpecificPrep.note}
                </p>
              )}
            </>
          ) : null}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-[#0E1629]">
          <Button size="sm" variant="outline" onClick={onClose} className="text-xs">
            Close
          </Button>
          <Button
            size="sm"
            disabled={!brief}
            onClick={() => {
              onClose?.();
              navigate('/app/career/mock-interviews', {
                state: { jobContext: brief?.mockInterviewLaunchContext || { role: job.title, company: job.company } },
              });
            }}
            className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Mic className="w-3.5 h-3.5" /> Start AI Mock Interview
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const FollowUpDraftModal = ({ open, application, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !application) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    jobMatchingApi
      .generateFollowUpDraft(application.jobId, {
        company: application.company,
        jobTitle: application.jobTitle,
      })
      .then((res) => {
        if (!cancelled) {
          setSubject(res?.subject || '');
          setBody(res?.body || '');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to generate follow-up draft');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, application]);

  if (!open || !application) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1010] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Follow-Up Email Draft"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-500" />
              Follow-Up Email Draft
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {application.jobTitle || application.jobId} · {application.company}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close follow-up draft modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {error && <p className="text-xs text-rose-500">{error}</p>}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Subject</label>
            <input
              type="text"
              value={loading ? 'Generating...' : subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#0D1323] px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Email Body</label>
            <textarea
              rows={9}
              value={loading ? 'Drafting personalized follow-up...' : body}
              onChange={(e) => setBody(e.target.value)}
              disabled={loading}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#0D1323] p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200"
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Explicit user approval required before sending. Copy and send from your email client when ready.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#24324E] flex items-center justify-end gap-2 bg-slate-50/80 dark:bg-[#0E1629]">
          <Button size="sm" variant="outline" onClick={onClose} className="text-xs">
            Close
          </Button>
          <Button
            size="sm"
            disabled={loading || !body}
            onClick={() => {
              navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`);
              toast.success('Follow-up email copied');
            }}
            className="gap-1.5 text-xs"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Draft
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
