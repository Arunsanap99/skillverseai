import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import '../components/study/StudyMobile.css';
import { useAuthStore } from '../stores/useAuthStore';
import { useAIAssistantStore } from '../stores/useAIAssistantStore';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';
import { studyStudioApi } from '../services/studyAssistantService';
import { StudyStudioTopNav, STUDY_STUDIO_TABS } from '../components/study/StudyStudioTopNav';
import { StudyDashboardView } from '../components/study/StudyDashboardView';
import { StudyPdfWorkspaceView } from '../components/study/StudyPdfWorkspaceView';
import { StudyVideoLearningView } from '../components/study/StudyVideoLearningView';
import { StudyNotesStudioView } from '../components/study/StudyNotesStudioView';
import { StudyQuizFlashcardsView } from '../components/study/StudyQuizFlashcardsView';
import { StudyPlannerView } from '../components/study/StudyPlannerView';
import { StudyLearningAnalyticsView } from '../components/study/StudyLearningAnalyticsView';
import { StudyDeepResearchView } from '../components/study/StudyDeepResearchView';
import { LoadingState } from '../components/common/LoadingState';
import { toast } from 'sonner';

const VALID_VIEWS = new Set(STUDY_STUDIO_TABS.map((i) => i.id));

export const StudyAssistantPage = () => {
  const authUser = useAuthStore((state) => state.user);
  const userName = authUser?.displayName || authUser?.name || 'Student';
  const [searchParams, setSearchParams] = useSearchParams();

  const rawView = searchParams.get('view');
  const mappedInitial = rawView === 'library' || rawView === 'workspaces' || rawView === 'subjects'
    ? 'workspace'
    : rawView === 'courses'
      ? 'dashboard'
      : rawView === 'quizzes' || rawView === 'flashcards'
        ? 'quiz_flashcards'
      : rawView === 'whiteboard'
        ? 'videos'
        : rawView;

  const activeView = VALID_VIEWS.has(mappedInitial) ? mappedInitial : 'dashboard';
  const [pendingVideoNotePayload, setPendingVideoNotePayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [failedModules, setFailedModules] = useState([]);
  const loadGenRef = useRef(0);

  const [dashboard, setDashboard] = useState({});
  const [subjects, setSubjects] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [quizData, setQuizData] = useState({ quizzes: [], attempts: [] });
  const [decks, setDecks] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [tracker, setTracker] = useState({});
  const [videoData, setVideoData] = useState({ lessons: [], jobs: [] });
  const [researchSessions, setResearchSessions] = useState([]);
  const [studyPlans, setStudyPlans] = useState([]);

  const [targetCourseId, setTargetCourseId] = useState('');
  const [targetQuizTopic, setTargetQuizTopic] = useState('');
  const [targetFlashcardContext, setTargetFlashcardContext] = useState(null);
  const [targetVideoLessonId, setTargetVideoLessonId] = useState('');

  const switchView = useCallback(
    (viewId) => {
      const normalized =
        viewId === 'library' || viewId === 'workspaces' || viewId === 'subjects'
          ? 'workspace'
          : viewId === 'quizzes' || viewId === 'flashcards'
            ? 'quiz_flashcards'
            : viewId === 'whiteboard'
              ? 'videos'
              : viewId;
      const next = VALID_VIEWS.has(normalized) ? normalized : 'dashboard';
      if (next !== activeView) setSearchParams(next === 'dashboard' ? {} : { view: next });
    },
    [activeView, setSearchParams]
  );

  const refreshVideos = useCallback(async () => {
    await Promise.all([
      studyStudioApi.getVideoLessonsAndJobs().then(setVideoData).catch(() => {}),
      studyStudioApi.getPlaylists().then(setPlaylists).catch(() => {}),
    ]);
  }, []);

  const refreshNotes = useCallback(async () => {
    const nts = await studyStudioApi.getNotes().catch(() => null);
    if (Array.isArray(nts)) {
      setNotes(nts);
      setDashboard((prev) => ({ ...(prev || {}), notes: nts }));
    }
  }, []);

  const refreshQuizFlashcards = useCallback(async () => {
    await Promise.all([
      studyStudioApi.getQuizzes().then((qz) => setQuizData(qz || { quizzes: [], attempts: [] })).catch(() => {}),
      studyStudioApi.getFlashcardDecks().then(setDecks).catch(() => {}),
    ]);
  }, []);

  const refreshPlans = useCallback(async () => {
    const pln = await studyStudioApi.getStudyPlans().catch(() => null);
    if (Array.isArray(pln)) setStudyPlans(pln);
  }, []);

  const refreshResearch = useCallback(async () => {
    const resS = await studyStudioApi.getResearchSessions().catch(() => null);
    if (Array.isArray(resS)) setResearchSessions(resS);
  }, []);

  const loadAll = useCallback(async () => {
    const gen = ++loadGenRef.current;
    const isCurrent = () => gen === loadGenRef.current;
    const failures = [];

    setSyncing(true);
    setFailedModules([]);

    const hydrate = (label, promise, onSuccess) =>
      promise
        .then((val) => {
          if (isCurrent()) onSuccess(val);
        })
        .catch(() => {
          if (isCurrent()) failures.push(label);
        });

    // Batch requests in small groups to avoid flooding Render free-tier RAM (was 13 parallel / 26 with CORS preflight)
    const dashPromise = hydrate('dashboard', studyStudioApi.getDashboard(), (dash) => {
      setDashboard((prev) => ({ ...(prev || {}), ...(dash || {}) }));
    }).finally(() => {
      if (isCurrent()) setLoading(false);
    });

    await Promise.allSettled([
      dashPromise,
      hydrate('workspaces', studyStudioApi.getWorkspaces(), (wss) => {
        setWorkspaces(wss);
        setDashboard((prev) => ({ ...(prev || {}), workspaces: wss }));
      }),
      hydrate('documents', studyStudioApi.getDocuments(), (docs) => {
        setDocuments(docs);
        setDashboard((prev) => ({ ...(prev || {}), documents: docs }));
      }),
    ]);

    if (!isCurrent()) return;

    await Promise.allSettled([
      hydrate('subjects', studyStudioApi.getSubjects(), (subjs) => {
        setSubjects(subjs);
        setDashboard((prev) => ({ ...(prev || {}), subjects: subjs }));
      }),
      hydrate('notes', studyStudioApi.getNotes(), (nts) => {
        setNotes(nts);
        setDashboard((prev) => ({ ...(prev || {}), notes: nts }));
      }),
      hydrate('courses', studyStudioApi.getCourses(), setCourses),
    ]);

    if (!isCurrent()) return;

    await Promise.allSettled([
      hydrate('quizzes', studyStudioApi.getQuizzes(), (qz) => setQuizData(qz || { quizzes: [], attempts: [] })),
      hydrate('flashcards', studyStudioApi.getFlashcardDecks(), setDecks),
      hydrate('playlists', studyStudioApi.getPlaylists(), setPlaylists),
    ]);

    if (!isCurrent()) return;

    await Promise.allSettled([
      hydrate('tracker', studyStudioApi.getTracker(), setTracker),
      hydrate('videos', studyStudioApi.getVideoLessonsAndJobs(), (vid) => setVideoData(vid || { lessons: [], jobs: [] })),
      hydrate('research', studyStudioApi.getResearchSessions(), setResearchSessions),
      hydrate('plans', studyStudioApi.getStudyPlans(), setStudyPlans),
    ]);

    if (isCurrent()) {
      setFailedModules(failures);
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    registerScreenDataProvider('study_assistant', () => ({
      activeView,
      subjectsCount: subjects.length,
      workspacesCount: workspaces.length,
      documentsCount: documents.length,
      readyDocuments: documents.filter((d) => d.status === 'ready').map((d) => d.title),
      notesCount: notes.length,
      coursesCount: courses.length,
      quizzesCount: (quizData.quizzes || []).length,
      flashcardDecksCount: decks.length,
      videoLessonsCount: (videoData.lessons || []).length,
    }));
    return () => unregisterScreenDataProvider('study_assistant');
  }, [activeView, subjects, workspaces, documents, notes, courses, quizData, decks, videoData]);

  useSkillioCapabilities('study_assistant', {
    select_tab: (tab) => {
      const q = String(tab || '').toLowerCase();
      const match = STUDY_STUDIO_TABS.find((t) => t.id === q || t.label.toLowerCase().includes(q));
      if (!match) return false;
      switchView(match.id);
      return true;
    },
    generate_notes: () => { switchView('notes'); return true; },
  });

  const handleSaveTutorNote = async ({ title, content, documentId }) => {
    await studyStudioApi.createNote({
      title: title || 'AI Tutor Note',
      content,
      documentId: documentId || '',
    });
    toast.success('Saved answer to Smart Notes');
    await loadAll();
  };

  const handleAskTutorContext = (ctx) => {
    if (ctx?.documentId) {
      switchView('workspace');
      return;
    }
    const store = useAIAssistantStore.getState();
    store.setIsOpen(true);
    if (ctx?.question) {
      store.sendMessage(ctx.question);
    }
  };

  if (loading) {
    return <div data-skillio-loading><LoadingState fullPage message="Loading AI Study Studio..." /></div>;
  }

  return (
    <div className={`study-page ${activeView === 'workspace' ? 'pdf-workspace-page' : activeView === 'research' ? 'research-page' : activeView === 'notes' ? 'pb-1' : 'lg:pb-16'} animate-in fade-in duration-200`}>
      <div>
        <StudyStudioTopNav
          activeView={activeView}
          onSelectView={switchView}
          onSync={loadAll}
          syncing={syncing}
        />

        {failedModules.length > 0 && (
          <div
            role="alert"
            className="mb-3 px-3.5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200"
          >
            <span>
              Some Study Studio data could not be loaded ({failedModules.slice(0, 4).join(', ')}
              {failedModules.length > 4 ? ` +${failedModules.length - 4} more` : ''}).
            </span>
            <button
              type="button"
              onClick={loadAll}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {activeView === 'dashboard' && (
          <StudyDashboardView
            userName={userName}
            dashboard={dashboard}
            courses={courses}
            tracker={tracker}
            plans={studyPlans}
            subjects={subjects}
            videoLessons={videoData.lessons || []}
            videoJobs={videoData.jobs || []}
            onSwitchView={switchView}
            onOpenVideoLesson={(lessonId) => {
              setTargetVideoLessonId(lessonId);
              switchView('videos');
            }}
            onTogglePlanTask={async (planId, task) => {
              await studyStudioApi.updateStudyPlanTask(planId, task.id, { completed: !task.completed });
              loadAll();
            }}
          />
        )}

        {activeView === 'workspace' && (
          <StudyPdfWorkspaceView
            subjects={subjects}
            workspaces={workspaces}
            documents={documents}
            tracker={tracker}
            onRefresh={loadAll}
            onSaveTutorNote={handleSaveTutorNote}
            onSwitchView={switchView}
          />
        )}

        {activeView === 'videos' && (
          <StudyVideoLearningView
            documents={documents}
            courses={courses}
            playlists={playlists}
            videoLessons={videoData.lessons || []}
            videoJobs={videoData.jobs || []}
            initialCourseId={targetCourseId}
            initialVideoLessonId={targetVideoLessonId}
            initialNotePayload={pendingVideoNotePayload}
            onClearInitialNotePayload={() => setPendingVideoNotePayload(null)}
            onRefresh={refreshVideos}
            onPoll={refreshVideos}
            onAskTutorContext={handleAskTutorContext}
            onOpenQuizForTopic={(tp) => {
              setTargetQuizTopic(tp);
              switchView('quiz_flashcards');
            }}
            onOpenFlashcardsForTopic={(ctx) => {
              const payload = typeof ctx === 'string' ? { topic: ctx } : (ctx || {});
              setTargetFlashcardContext({ ...payload, _ts: Date.now() });
              switchView('quiz_flashcards');
            }}
          />
        )}

        {activeView === 'notes' && (
          <StudyNotesStudioView
            notes={notes}
            subjects={subjects}
            workspaces={workspaces}
            documents={documents}
            onRefresh={refreshNotes}
            onAskTutorContext={handleAskTutorContext}
            onOpenQuizForTopic={(tp) => {
              setTargetQuizTopic(tp);
              switchView('quiz_flashcards');
            }}
            onOpenFlashcardsForTopic={(ctx) => {
              const payload = typeof ctx === 'string' ? { topic: ctx } : (ctx || {});
              setTargetFlashcardContext({ ...payload, _ts: Date.now() });
              switchView('quiz_flashcards');
            }}
            onOpenVideoFromNote={(notePayload) => {
              setPendingVideoNotePayload(notePayload);
              switchView('videos');
            }}
          />
        )}

        {activeView === 'quiz_flashcards' && (
          <StudyQuizFlashcardsView
            documents={documents}
            courses={courses}
            notes={notes}
            quizzes={quizData.quizzes || []}
            attempts={quizData.attempts || []}
            decks={decks}
            tracker={tracker}
            initialTopic={targetQuizTopic}
            initialFlashcardContext={targetFlashcardContext}
            onRefresh={refreshQuizFlashcards}
            onAskTutorContext={handleAskTutorContext}
          />
        )}

        {activeView === 'planner' && (
          <StudyPlannerView
            plans={studyPlans}
            subjects={subjects}
            documents={documents}
            notes={notes}
            onRefresh={refreshPlans}
            onNavigateView={(viewId, opts = {}) => {
              if (opts.topic && viewId === 'quiz_flashcards') setTargetQuizTopic(opts.topic);
              switchView(viewId);
            }}
          />
        )}

        {activeView === 'analytics' && (
          <StudyLearningAnalyticsView
            tracker={tracker}
            onSwitchView={switchView}
            onStartWeakQuiz={(tp) => {
              setTargetQuizTopic(tp);
              switchView('quiz_flashcards');
            }}
          />
        )}

        {activeView === 'research' && (
          <StudyDeepResearchView
            documents={documents}
            workspaces={workspaces}
            sessions={researchSessions}
            onRefresh={refreshResearch}
            onAskTutorContext={handleAskTutorContext}
            onOpenQuizForTopic={(tp) => {
              setTargetQuizTopic(tp);
              switchView('quiz_flashcards');
            }}
            onOpenFlashcardsForTopic={(ctx) => {
              const payload = typeof ctx === 'string' ? { topic: ctx } : (ctx || {});
              setTargetFlashcardContext({ ...payload, _ts: Date.now() });
              switchView('quiz_flashcards');
            }}
            onOpenVideoFromNote={(notePayload) => {
              setPendingVideoNotePayload(notePayload);
              switchView('videos');
            }}
          />
        )}
      </div>
    </div>
  );
};

export default StudyAssistantPage;
