import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Loader2, AlertCircle, Printer, Copy, Check } from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { db } from '../../services/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

/**
 * Format inline code spans (`code`) and bold text (**bold**)
 */
const formatInlineText = (text) => {
  if (!text) return '';
  const tokens = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.08] font-mono text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-white/[0.1] print:bg-slate-100 print:text-slate-900"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white print:text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return tok;
  });
};

/**
 * Accessible code snippet block with subtle Copy Code utility
 */
const CodeSnippetBlock = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (_) {}
  };

  return (
    <div className="relative group my-3">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Code copied' : 'Copy code snippet'}
        className="print:hidden absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#131926] border border-slate-200 dark:border-white/[0.1] text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-2xs transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
      <pre className="bg-slate-50 dark:bg-[#070A11] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 rounded-xl p-4 pr-20 font-mono text-xs overflow-x-auto leading-relaxed print:bg-slate-50 print:text-slate-900 print:border-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
};

/**
 * Renders detailed database answer with paragraphs, ordered/bulleted lists, and code blocks
 */
const FormattedDetailedAnswer = ({ content, codeSnippet }) => {
  if (!content && !codeSnippet) {
    return <p className="text-slate-500 dark:text-slate-400 italic text-sm">Answer not available.</p>;
  }

  const rawText = String(content || '').trim();
  const parts = rawText ? rawText.split(/(```[\s\S]*?```)/g) : [];

  return (
    <div className="space-y-3 text-sm text-slate-800 dark:text-slate-200 print:text-slate-900 leading-relaxed font-normal max-w-[72ch]">
      {parts.map((part, index) => {
        if (!part.trim()) return null;

        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const firstLine = lines[0].trim();
          const hasLang = firstLine && !firstLine.includes(' ') && !firstLine.includes(';');
          const codeBody = (hasLang ? lines.slice(1).join('\n') : lines.join('\n')).trim();

          return <CodeSnippetBlock key={index} code={codeBody} />;
        }

        const paragraphs = part.split(/\n\s*\n/);

        return (
          <div key={index} className="space-y-2.5">
            {paragraphs.map((p, pIdx) => {
              const lines = p.split('\n').filter((l) => l.trim().length > 0);
              const isNumberedList = lines.length > 0 && lines.every((l) => /^\s*\d+\.\s+/.test(l));
              const isBulletList = lines.some((l) => /^\s*[*\-•]\s+/.test(l));

              if (isNumberedList) {
                return (
                  <ol key={pIdx} className="space-y-1.5 pl-5 list-decimal marker:text-slate-500 dark:marker:text-slate-400 marker:font-medium">
                    {lines.map((line, lIdx) => {
                      const trimmed = line.replace(/^\s*\d+\.\s+/, '').trim();
                      if (!trimmed) return null;
                      return <li key={lIdx}>{formatInlineText(trimmed)}</li>;
                    })}
                  </ol>
                );
              }

              if (isBulletList) {
                return (
                  <ul key={pIdx} className="space-y-1.5 pl-5 list-disc marker:text-slate-400 dark:marker:text-slate-500">
                    {lines.map((line, lIdx) => {
                      const trimmed = line.replace(/^\s*([*\-•]|\d+\.)\s+/, '').trim();
                      if (!trimmed) return null;
                      return <li key={lIdx}>{formatInlineText(trimmed)}</li>;
                    })}
                  </ul>
                );
              }

              return (
                <p key={pIdx} className="whitespace-pre-wrap">
                  {formatInlineText(p.trim())}
                </p>
              );
            })}
          </div>
        );
      })}

      {codeSnippet && !rawText.includes(codeSnippet.trim()) && (
        <CodeSnippetBlock code={codeSnippet.trim()} />
      )}
    </div>
  );
};

/**
 * Renders candidate's actual user response preserving multiline text and code
 */
const FormattedUserAnswer = ({ answer, codeAnswer }) => {
  const trimmedText = (answer || '').trim();
  const trimmedCode = (codeAnswer || '').trim();

  const isSkipped =
    (!trimmedText && !trimmedCode) ||
    trimmedText.toLowerCase() === 'not answered' ||
    trimmedText.toLowerCase() === 'not answered.' ||
    (trimmedText === 'Verbal answer provided during live session.' && !trimmedCode);

  if (isSkipped) {
    return <p className="text-slate-500 dark:text-slate-400 italic text-sm">Not answered.</p>;
  }

  return (
    <div className="space-y-2 max-w-[72ch]">
      {trimmedText && trimmedText !== 'Code submitted via embedded sandbox.' && (
        <p className="text-sm text-slate-800 dark:text-slate-200 print:text-slate-900 leading-relaxed whitespace-pre-wrap">
          {trimmedText}
        </p>
      )}
      {trimmedCode && <CodeSnippetBlock code={trimmedCode} />}
    </div>
  );
};

/**
 * SkillVerse AI — Simplified Mock Interview Performance Report
 *
 * Strictly preserves the clean minimal white Q&A report structure:
 * - Header: Interview Role, Interview Date, Interview Duration, Back to Dashboard, Print
 * - Chronological list of questions asked during the completed interview
 * - Candidate's actual saved answer ("Not answered." if skipped)
 * - Detailed database answer ("Answer not available." if missing)
 * - Zero fake scores, recommendations, progress bars, or analytics
 */
export const InterviewReportView = () => {
  const { activeReport, activeSession, setStage } = useInterviewStore();

  const questionsAsked = useMemo(() => {
    if (activeReport?.questions && Array.isArray(activeReport.questions) && activeReport.questions.length > 0) {
      return activeReport.questions;
    }
    if (activeSession?.questions && Array.isArray(activeSession.questions) && activeSession.questions.length > 0) {
      return activeSession.questions;
    }
    if (activeReport?.transcripts && Array.isArray(activeReport.transcripts) && activeReport.transcripts.length > 0) {
      return activeReport.transcripts.map((t, idx) => ({
        id: t.questionId || `q_${idx + 1}`,
        questionId: t.questionId || `q_${idx + 1}`,
        question: t.questionText || `Question ${idx + 1}`,
      }));
    }
    return [];
  }, [activeReport, activeSession]);

  const transcripts = useMemo(() => {
    return activeReport?.transcripts || activeSession?.transcripts || [];
  }, [activeReport, activeSession]);

  const [databaseAnswers, setDatabaseAnswers] = useState({});
  const [isLoadingAnswers, setIsLoadingAnswers] = useState(true);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchDetailedAnswers = async () => {
      if (!questionsAsked || questionsAsked.length === 0) {
        setIsLoadingAnswers(false);
        return;
      }

      setIsLoadingAnswers(true);
      setDbError(null);
      const answersMap = {};
      let hadLookupError = false;

      try {
        await Promise.all(
          questionsAsked.map(async (q, idx) => {
            const qId = q.id || q.questionId || `q_${idx + 1}`;

            if (q.detailedAnswer || q.detailedExplanation || q.expectedAnswer) {
              answersMap[qId] = {
                detailedAnswer: q.detailedAnswer || q.detailedExplanation || q.expectedAnswer,
                codeSnippet: q.codeSnippet || q.codingSnippet || q.codeStarter || null,
              };
              return;
            }

            if (db) {
              try {
                const docRef = doc(db, 'interviewQuestions', qId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                  const data = docSnap.data();
                  answersMap[qId] = {
                    detailedAnswer:
                      data.detailedAnswer || data.detailedExplanation || data.expectedAnswer || data.answer || null,
                    codeSnippet: data.codeSnippet || data.codingSnippet || data.codeStarter || null,
                  };
                  return;
                }

                const qRef = collection(db, 'interviewQuestions');
                const qQuery = query(qRef, where('questionId', '==', qId));
                const querySnap = await getDocs(qQuery);

                if (!querySnap.empty) {
                  const data = querySnap.docs[0].data();
                  answersMap[qId] = {
                    detailedAnswer:
                      data.detailedAnswer || data.detailedExplanation || data.expectedAnswer || data.answer || null,
                    codeSnippet: data.codeSnippet || data.codingSnippet || data.codeStarter || null,
                  };
                  return;
                }
              } catch (dbErr) {
                hadLookupError = true;
                console.warn(`[ReportView] Notice querying Firestore for question ID "${qId}":`, dbErr.message);
              }
            }

            answersMap[qId] = {
              detailedAnswer: null,
              codeSnippet: null,
            };
          })
        );

        if (isMounted) {
          setDatabaseAnswers(answersMap);
          if (hadLookupError) {
            setDbError('Some database answers could not be loaded right now. Available session records are shown below.');
          }
          setIsLoadingAnswers(false);
        }
      } catch (err) {
        console.warn('[ReportView] Error retrieving question answers from database:', err);
        if (isMounted) {
          setDbError('Unable to reach the question database. Showing saved session responses.');
          setIsLoadingAnswers(false);
        }
      }
    };

    fetchDetailedAnswers();

    return () => {
      isMounted = false;
    };
  }, [questionsAsked]);

  if (!activeReport && !activeSession) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-slate-50/50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center mx-auto text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/[0.1]">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">No Interview Report Available</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Complete an interview session or select a past session from the dashboard to review questions and answers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const config = activeReport?.config || activeSession?.config || {};
  const roleTitle = config.roleTitle || config.role || 'Software Developer';
  const durationMinutes = activeReport?.durationMinutes || config.duration || 30;

  const rawDate = activeReport?.completedAt || activeSession?.createdAt || null;
  const formattedDate = rawDate
    ? new Date(rawDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recent session';

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-slate-50/50 dark:bg-[#07090E] sm:py-8 sm:px-6 print:bg-white print:text-slate-900 print:py-0 print:px-0 font-sans antialiased text-slate-900 dark:text-slate-100">
      <main className="max-w-3xl mx-auto bg-white dark:bg-[#0B0F17] sm:rounded-2xl sm:border sm:border-slate-200/90 dark:sm:border-white/[0.08] sm:shadow-2xs py-8 px-4 sm:px-10 print:bg-white print:text-slate-900 print:border-0 print:shadow-none print:p-0">
        {/* Top Header */}
        <header className="border-b border-slate-200 dark:border-white/[0.08] print:border-slate-200 pb-7">
          <div className="flex items-center justify-between gap-4 mb-6 print:hidden">
            <button
              type="button"
              onClick={() => setStage('dashboard')}
              className="inline-flex items-center gap-1.5 py-1.5 px-2 -ml-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white print:text-slate-900 tracking-[-0.02em]">
            Interview Performance Report
          </h1>

          <dl className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 print:text-slate-600">
            <div className="flex items-center gap-1.5">
              <dt className="font-medium text-slate-500 dark:text-slate-400">Interview Role:</dt>
              <dd className="font-semibold text-slate-900 dark:text-white print:text-slate-900">{roleTitle}</dd>
            </div>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">•</span>
            <div className="flex items-center gap-1.5">
              <dt className="font-medium text-slate-500 dark:text-slate-400">Interview Date:</dt>
              <dd className="font-semibold text-slate-900 dark:text-white print:text-slate-900">{formattedDate}</dd>
            </div>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">•</span>
            <div className="flex items-center gap-1.5">
              <dt className="font-medium text-slate-500 dark:text-slate-400">Interview Duration:</dt>
              <dd className="font-semibold text-slate-900 dark:text-white print:text-slate-900 tabular-nums">{durationMinutes} minutes</dd>
            </div>
          </dl>
        </header>

        {/* Non-blocking Database Notice */}
        {dbError && (
          <div
            role="status"
            className="mt-6 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dbError}</span>
          </div>
        )}

        {/* Loading State */}
        {isLoadingAnswers && (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Loading detailed answers from database...</span>
          </div>
        )}

        {/* Empty State */}
        {!isLoadingAnswers && questionsAsked.length === 0 && (
          <div className="py-16 text-center text-slate-600 dark:text-slate-400 text-sm">
            No questions were recorded for this interview session.
          </div>
        )}

        {/* Questions and Answers Stream */}
        {!isLoadingAnswers && questionsAsked.length > 0 && (
          <div className="py-8 space-y-10">
            {questionsAsked.map((questionItem, index) => {
              const qId = questionItem.id || questionItem.questionId || `q_${index + 1}`;
              const questionText =
                questionItem.question || questionItem.title || questionItem.questionText || '';

              const userTurn =
                transcripts.find(
                  (t) =>
                    t.questionId &&
                    (t.questionId === qId ||
                      t.questionId === questionItem.id ||
                      t.questionId === questionItem.questionId)
                ) || transcripts[index];

              const userAnswer = userTurn?.candidateAnswer || '';
              const userCodeAnswer = userTurn?.codeAnswer || null;

              const dbRecord = databaseAnswers[qId] || {};
              const detailedAnswer =
                dbRecord.detailedAnswer ||
                questionItem.detailedAnswer ||
                questionItem.detailedExplanation ||
                questionItem.expectedAnswer ||
                null;
              const codeSnippet =
                dbRecord.codeSnippet || questionItem.codeSnippet || questionItem.codeStarter || null;

              return (
                <article key={qId} className="space-y-5">
                  <div>
                    <span className="text-xs font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400 font-mono">
                      Question {index + 1}
                    </span>
                    <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white print:text-slate-900 mt-1 leading-snug max-w-[72ch]">
                      {questionText}
                    </h2>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Your Answer:
                    </h3>
                    <FormattedUserAnswer answer={userAnswer} codeAnswer={userCodeAnswer} />
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Detailed Answer:
                    </h3>
                    <FormattedDetailedAnswer content={detailedAnswer} codeSnippet={codeSnippet} />
                  </div>

                  {index < questionsAsked.length - 1 && (
                    <hr className="border-t border-slate-200 dark:border-white/[0.08] print:border-slate-200 pt-2" />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default InterviewReportView;
