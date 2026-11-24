import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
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
          className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-xs text-slate-900 border border-slate-200"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return tok;
  });
};

/**
 * Renders detailed database answer with proper paragraphs, bullet lists, and code blocks
 */
const FormattedDetailedAnswer = ({ content, codeSnippet }) => {
  if (!content && !codeSnippet) {
    return <p className="text-slate-500 italic text-sm">Answer not available.</p>;
  }

  const rawText = String(content || '').trim();
  const parts = rawText ? rawText.split(/(```[\s\S]*?```)/g) : [];

  return (
    <div className="space-y-3 text-sm text-slate-800 leading-relaxed font-normal">
      {parts.map((part, index) => {
        if (!part.trim()) return null;

        // Fenced code block (```lang ... ```)
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const firstLine = lines[0].trim();
          const hasLang = firstLine && !firstLine.includes(' ') && !firstLine.includes(';');
          const codeBody = hasLang ? lines.slice(1).join('\n') : lines.join('\n');

          return (
            <pre
              key={index}
              className="bg-slate-50 border border-slate-200 text-slate-900 rounded-lg p-4 font-mono text-xs overflow-x-auto my-3 leading-relaxed"
            >
              <code>{codeBody.trim()}</code>
            </pre>
          );
        }

        // Paragraphs and lists
        const paragraphs = part.split(/\n\s*\n/);

        return (
          <div key={index} className="space-y-2.5">
            {paragraphs.map((p, pIdx) => {
              const lines = p.split('\n').filter((l) => l.trim().length > 0);
              const isList = lines.some((l) => /^\s*([*\-•]|\d+\.)\s+/.test(l));

              if (isList) {
                return (
                  <ul key={pIdx} className="space-y-1.5 pl-5 list-disc marker:text-slate-400">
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

      {/* Standalone code snippet if provided in question record */}
      {codeSnippet && !rawText.includes(codeSnippet.trim()) && (
        <pre className="bg-slate-50 border border-slate-200 text-slate-900 rounded-lg p-4 font-mono text-xs overflow-x-auto my-3 leading-relaxed">
          <code>{codeSnippet.trim()}</code>
        </pre>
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
    return <p className="text-slate-500 italic text-sm">Not answered.</p>;
  }

  return (
    <div className="space-y-2">
      {trimmedText && trimmedText !== 'Code submitted via embedded sandbox.' && (
        <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
          {trimmedText}
        </p>
      )}
      {trimmedCode && (
        <pre className="bg-slate-50 border border-slate-200 text-slate-900 rounded-lg p-4 font-mono text-xs overflow-x-auto my-2 leading-relaxed">
          <code>{trimmedCode}</code>
        </pre>
      )}
    </div>
  );
};

/**
 * SkillVerse AI — Simplified Mock Interview Performance Report
 *
 * Requirements:
 * - Clean, minimal, professional white theme
 * - Header displays: Interview role, Interview date, Interview duration
 * - Questions asked in the interview, with Question Number, Your Answer, and Detailed Answer
 * - Detailed answers fetched directly from Firebase / existing question database
 * - No scores, no recommendations, no progress bars, no analytics
 */
export const InterviewReportView = () => {
  const { activeReport, activeSession, setStage } = useInterviewStore();

  // Combine questions from report or session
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

  // State for database detailed answers
  const [databaseAnswers, setDatabaseAnswers] = useState({});
  const [isLoadingAnswers, setIsLoadingAnswers] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchDetailedAnswers = async () => {
      if (!questionsAsked || questionsAsked.length === 0) {
        setIsLoadingAnswers(false);
        return;
      }

      setIsLoadingAnswers(true);
      const answersMap = {};

      try {
        await Promise.all(
          questionsAsked.map(async (q, idx) => {
            const qId = q.id || q.questionId || `q_${idx + 1}`;

            // 1. Check if the question object itself has a detailed answer from the question database
            if (q.detailedAnswer || q.detailedExplanation || q.expectedAnswer) {
              answersMap[qId] = {
                detailedAnswer: q.detailedAnswer || q.detailedExplanation || q.expectedAnswer,
                codeSnippet: q.codeSnippet || q.codingSnippet || q.codeStarter || null,
              };
              return;
            }

            // 2. Fetch directly from Firebase Cloud Firestore by unique question ID
            if (db) {
              try {
                const docRef = doc(db, 'interviewQuestions', qId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                  const data = docSnap.data();
                  answersMap[qId] = {
                    detailedAnswer: data.detailedAnswer || data.detailedExplanation || data.expectedAnswer || data.answer || null,
                    codeSnippet: data.codeSnippet || data.codingSnippet || data.codeStarter || null,
                  };
                  return;
                }

                // Query by questionId field if doc ID differs
                const qRef = collection(db, 'interviewQuestions');
                const qQuery = query(qRef, where('questionId', '==', qId));
                const querySnap = await getDocs(qQuery);

                if (!querySnap.empty) {
                  const data = querySnap.docs[0].data();
                  answersMap[qId] = {
                    detailedAnswer: data.detailedAnswer || data.detailedExplanation || data.expectedAnswer || data.answer || null,
                    codeSnippet: data.codeSnippet || data.codingSnippet || data.codeStarter || null,
                  };
                  return;
                }
              } catch (dbErr) {
                console.warn(`[ReportView] Notice querying Firestore for question ID "${qId}":`, dbErr.message);
              }
            }

            // If not found in database, mark unavailable
            answersMap[qId] = {
              detailedAnswer: null,
              codeSnippet: null,
            };
          })
        );

        if (isMounted) {
          setDatabaseAnswers(answersMap);
          setIsLoadingAnswers(false);
        }
      } catch (err) {
        console.warn('[ReportView] Error retrieving question answers from database:', err);
        if (isMounted) {
          setIsLoadingAnswers(false);
        }
      }
    };

    fetchDetailedAnswers();

    return () => {
      isMounted = false;
    };
  }, [questionsAsked]);

  // If no report or session exists
  if (!activeReport && !activeSession) {
    return (
      <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto text-slate-500 border border-slate-200">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">No Interview Report Available</h2>
            <p className="text-xs text-slate-500">
              Complete an interview session to view the recorded answers and detailed solutions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  // Header metadata
  const config = activeReport?.config || activeSession?.config || {};
  const roleTitle = config.roleTitle || config.role || 'Software Developer';
  const durationMinutes = activeReport?.durationMinutes || config.duration || 30;

  const rawDate = activeReport?.completedAt || new Date().toISOString();
  const formattedDate = new Date(rawDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="w-full min-h-screen bg-white text-slate-900 font-sans antialiased">
      <main className="max-w-3xl mx-auto py-10 px-4 sm:px-6">
        {/* Top Header Section */}
        <header className="border-b border-slate-200 pb-8">
          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Interview Performance Report
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
            <div>
              <span className="font-medium text-slate-500">Interview Role: </span>
              <span className="font-semibold text-slate-900">{roleTitle}</span>
            </div>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <div>
              <span className="font-medium text-slate-500">Interview Date: </span>
              <span className="font-semibold text-slate-900">{formattedDate}</span>
            </div>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <div>
              <span className="font-medium text-slate-500">Interview Duration: </span>
              <span className="font-semibold text-slate-900">{durationMinutes} minutes</span>
            </div>
          </div>
        </header>

        {/* Loading Indicator for Database Query */}
        {isLoadingAnswers && (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Retrieving detailed explanations from question database...</span>
          </div>
        )}

        {/* Questions and Answers List */}
        {!isLoadingAnswers && questionsAsked.length === 0 && (
          <div className="py-16 text-center text-slate-500 text-sm">
            No questions were recorded for this interview session.
          </div>
        )}

        {!isLoadingAnswers && questionsAsked.length > 0 && (
          <div className="py-8 space-y-12">
            {questionsAsked.map((questionItem, index) => {
              const qId = questionItem.id || questionItem.questionId || `q_${index + 1}`;
              const questionText =
                questionItem.question || questionItem.title || questionItem.questionText || '';

              // Retrieve user's actual answer from session transcripts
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

              // Retrieve detailed answer from database
              const dbRecord = databaseAnswers[qId] || {};
              const detailedAnswer =
                dbRecord.detailedAnswer ||
                questionItem.detailedAnswer ||
                questionItem.detailedExplanation ||
                questionItem.expectedAnswer ||
                null;
              const codeSnippet = dbRecord.codeSnippet || questionItem.codeSnippet || questionItem.codeStarter || null;

              return (
                <article key={qId} className="space-y-6">
                  {/* Question Header */}
                  <div>
                    <span className="text-xs font-semibold tracking-wider uppercase text-slate-500 font-mono">
                      Question {index + 1}
                    </span>
                    <h2 className="text-base sm:text-lg font-semibold text-slate-900 mt-1 leading-snug">
                      {questionText}
                    </h2>
                  </div>

                  {/* Candidate Answer */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Your Answer:
                    </h3>
                    <FormattedUserAnswer answer={userAnswer} codeAnswer={userCodeAnswer} />
                  </div>

                  {/* Database Detailed Answer */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Detailed Answer:
                    </h3>
                    <FormattedDetailedAnswer content={detailedAnswer} codeSnippet={codeSnippet} />
                  </div>

                  {/* Subtle Separator between questions */}
                  {index < questionsAsked.length - 1 && (
                    <hr className="border-t border-slate-200 mt-10" />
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
