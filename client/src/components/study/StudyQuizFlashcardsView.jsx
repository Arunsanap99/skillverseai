import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Sparkles,
  Target,
  TrendingUp,
  Zap,
  Play,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Bot,
  Layers,
  Star,
  Copy,
  Trash2,
  Edit3,
  Maximize2,
  Minimize2,
  Bookmark,
  Lightbulb,
  Undo2,
  RefreshCw,
  Search,
  Check,
  X,
  HelpCircle,
  BookOpen,
  FileText,
  Volume2,
  VolumeX,
  Award,
  Mic,
  MicOff,
} from 'lucide-react';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';
import { FlashcardGenerationLoader } from './FlashcardGenerationLoader';
import { QuizGenerationLoader } from './QuizGenerationLoader';
import { FlashcardContentRenderer } from './FlashcardContentRenderer';
import { FlashcardVoiceToolbar } from './FlashcardVoiceToolbar';

const STUDY_MODES = [
  { id: 'daily', label: 'Daily Review' },
  { id: 'new', label: 'Learn New' },
  { id: 'quick', label: 'Quick Revision' },
  { id: 'exam', label: 'Exam Practice' },
  { id: 'weak', label: 'Weak Concepts' },
  { id: 'bookmarked', label: 'Bookmarked' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'focus', label: 'Focus' },
];

function playFeedbackTone(ok = true, enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = ok ? 587.33 : 246.94;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {}
}

export const StudyQuizFlashcardsView = ({
  documents = [],
  courses = [],
  notes = [],
  quizzes = [],
  attempts = [],
  decks = [],
  tracker = {},
  initialTopic = '',
  initialFlashcardContext = null,
  onRefresh,
  onAskTutorContext,
}) => {
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'quiz' | 'flashcards' | 'revision' | 'insights'
  const readyDocs = useMemo(() => documents.filter((d) => d.status === 'ready'), [documents]);

  // Quiz generator & active state
  const [quizSourceType, setQuizSourceType] = useState('topic'); // 'topic' | 'pdf' | 'notes' | 'video'
  const [documentId, setDocumentId] = useState('');
  const [quizNoteId, setQuizNoteId] = useState('');
  const [quizVideoTitle, setQuizVideoTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [topic, setTopic] = useState(initialTopic || '');
  const [difficulty, setDifficulty] = useState('Medium');
  const [count, setCount] = useState(5);
  const [timerMinutes, setTimerMinutes] = useState(15);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizStageId, setQuizStageId] = useState('topic_analysis');
  const [quizStageDetail, setQuizStageDetail] = useState('');
  const [quizGenError, setQuizGenError] = useState('');
  const quizAbortRef = useRef(null);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startMs, setStartMs] = useState(0);
  const [latestAttempt, setLatestAttempt] = useState(null);

  // Flashcards generation state
  const [fcSourceType, setFcSourceType] = useState('topic'); // 'topic' | 'pdf' | 'notes' | 'video'
  const [fcTopic, setFcTopic] = useState('');
  const [fcDocId, setFcDocId] = useState('');
  const [fcNoteId, setFcNoteId] = useState('');
  const [fcVideoTitle, setFcVideoTitle] = useState('');
  const [fcLang, setFcLang] = useState('English');
  const [fcDifficulty, setFcDifficulty] = useState('Mixed');
  const [fcObjective, setFcObjective] = useState('Concept Mastery');
  const [fcCount, setFcCount] = useState(10);
  const [fcRetention, setFcRetention] = useState(0.9);
  const [generatingFc, setGeneratingFc] = useState(false);
  const [fcGenStage, setFcGenStage] = useState('');
  const [fcGenError, setFcGenError] = useState('');
  const fcAbortRef = useRef(null);

  // Deck management & study session state
  const [activeDeckId, setActiveDeckId] = useState(decks[0]?.id || '');
  const [studyMode, setStudyMode] = useState('daily');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState(null);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [lastUserAnswer, setLastUserAnswer] = useState('');
  const [aiCardReply, setAiCardReply] = useState(null);
  const [aiCardLoading, setAiCardLoading] = useState(false);
  const [aiDoubtInput, setAiDoubtInput] = useState('');
  const [convertingQuiz, setConvertingQuiz] = useState(false);
  const [replaySignal, setReplaySignal] = useState(0);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [showAskPanel, setShowAskPanel] = useState(false);
  const ttsAudioRef = useRef(null);
  const studyStageRef = useRef(null);
  const touchStartXRef = useRef(null);

  // Deck filter/search/edit state
  const [deckSearch, setDeckSearch] = useState('');
  const [deckFilter, setDeckFilter] = useState('all'); // 'all' | 'favorites' | 'due'
  const [deckSort, setDeckSort] = useState('due'); // 'due' | 'recent' | 'title'
  const [renamingDeckId, setRenamingDeckId] = useState(null);
  const [renameDeckText, setRenameDeckText] = useState('');
  const [editingCardId, setEditingCardId] = useState(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [editHint, setEditHint] = useState('');
  const [regenCardId, setRegenCardId] = useState('');

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (!initialFlashcardContext) return;
    setSubTab('flashcards');
    if (initialFlashcardContext.topic) setFcTopic(initialFlashcardContext.topic);
    if (initialFlashcardContext.documentId) setFcDocId(initialFlashcardContext.documentId);
    if (initialFlashcardContext.noteId) setFcNoteId(initialFlashcardContext.noteId);
    if (initialFlashcardContext.language) setFcLang(initialFlashcardContext.language);
  }, [initialFlashcardContext]);

  useEffect(() => {
    if (!activeDeckId && decks.length > 0) setActiveDeckId(decks[0].id);
  }, [decks, activeDeckId]);

  useEffect(() => {
    if (!activeQuiz || latestAttempt || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [activeQuiz, latestAttempt, secondsLeft]);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) || decks[0] || null,
    [decks, activeDeckId]
  );

  // Build study queue according to selected mode (FSRS due-first, new, weak, bookmarked, quick, exam)
  const studyQueue = useMemo(() => {
    const rawCards = activeDeck?.cards || [];
    const nowMs = Date.now();
    const isDue = (c) => {
      const iso = c?.fsrs?.due || c?.nextReviewAt;
      return !iso || new Date(iso).getTime() <= nowMs;
    };

    let filtered = [...rawCards];
    if (studyMode === 'daily') {
      const dueCards = rawCards.filter(isDue);
      dueCards.sort((a, b) => new Date(a?.fsrs?.due || 0).getTime() - new Date(b?.fsrs?.due || 0).getTime());
      filtered = dueCards.length > 0 ? dueCards : rawCards;
    } else if (studyMode === 'new') {
      filtered = rawCards.filter((c) => !c.lastReviewedAt || c.status === 'new');
    } else if (studyMode === 'weak') {
      filtered = rawCards.filter((c) => Number(c.lapses || 0) > 0 || Number(c?.fsrs?.difficulty || 0) >= 6 || c.status === 'relearning');
    } else if (studyMode === 'bookmarked') {
      filtered = rawCards.filter((c) => c.bookmarked);
    } else if (studyMode === 'quick') {
      filtered = rawCards.slice(0, Math.min(8, rawCards.length));
    } else if (studyMode === 'exam') {
      const examTypes = new Set(['numerical', 'code', 'debug', 'output_prediction', 'scenario', 'comparison', 'formula']);
      const matched = rawCards.filter((c) => examTypes.has(c.type));
      filtered = matched.length > 0 ? matched : rawCards;
    } else if (studyMode === 'challenge') {
      const interactiveTypes = new Set(['mcq', 'true_false', 'cloze', 'fill_blank', 'matching', 'ordering', 'code', 'debug', 'output_prediction']);
      const matched = rawCards.filter((c) => interactiveTypes.has(c.type));
      filtered = matched.length > 0 ? matched : rawCards;
    }

    if (shuffledOrder && shuffledOrder.deckId === activeDeck?.id && shuffledOrder.mode === studyMode) {
      const byId = new Map(filtered.map((c) => [c.id, c]));
      const ordered = shuffledOrder.ids.map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length > 0) return ordered;
    }
    return filtered;
  }, [activeDeck, studyMode, shuffledOrder]);

  const safeIdx = Math.min(cardIdx, Math.max(0, studyQueue.length - 1));
  const currentCard = studyQueue[safeIdx] || null;

  // Filtered & sorted deck list
  const visibleDecks = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    const list = decks.filter((d) => {
      if (deckFilter === 'favorites' && !d.favorite) return false;
      if (deckFilter === 'due' && Number(d.dueCount || 0) === 0) return false;
      if (!q) return true;
      return String(d.title || '').toLowerCase().includes(q) || String(d.subject || '').toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (deckSort === 'due') return Number(b.dueCount || 0) - Number(a.dueCount || 0);
      if (deckSort === 'title') return String(a.title || '').localeCompare(String(b.title || ''));
      return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime();
    });
  }, [decks, deckSearch, deckFilter, deckSort]);

  // Real metrics (predicted retention separated from measured quiz accuracy)
  const avgAcc = tracker?.metrics?.quizAveragePct
    ?? (attempts.length ? Math.round(attempts.reduce((s, a) => s + Number(a.percentage || 0), 0) / attempts.length) : 0);
  const totalDueAll = useMemo(() => decks.reduce((s, d) => s + Number(d.dueCount ?? (d.cards || []).length), 0), [decks]);
  const totalMastered = useMemo(() => decks.reduce((s, d) => s + (d.cards || []).filter((c) => c.status === 'known').length, 0), [decks]);
  const totalCardsAll = useMemo(() => decks.reduce((s, d) => s + (d.cards || []).length, 0), [decks]);
  const predictedRetentionAvg = useMemo(() => {
    const vals = decks.map((d) => d.predictedRetention).filter((v) => typeof v === 'number');
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  }, [decks]);
  const weakTopics = tracker?.weakTopics || [];

  const handleCreateDeck = async (e) => {
    if (e) e.preventDefault();
    const useDocId = fcSourceType === 'pdf' ? fcDocId : '';
    const useNoteId = fcSourceType === 'notes' ? fcNoteId : '';
    const useVideo = fcSourceType === 'video' ? fcVideoTitle.trim() : '';
    const effTopic = fcSourceType === 'topic' ? (fcTopic || '').trim() : (useVideo || (fcTopic || '').trim());
    if (!useDocId && !useNoteId && !courseId && !effTopic) {
      toast.error('Enter a topic or select a PDF, note, or video source');
      return;
    }
    fcAbortRef.current?.abort();
    const ac = new AbortController();
    fcAbortRef.current = ac;
    setFcGenError('');
    setFcGenStage('Analyzing topic & retrieving grounded context…');
    try {
      setGeneratingFc(true);
      const t1 = setTimeout(() => setFcGenStage('Designing active-recall cards, formulas, code & diagrams…'), 2200);
      const t2 = setTimeout(() => setFcGenStage('Initializing FSRS scheduling & validating cards…'), 5200);
      const deck = await studyStudioApi.generateFlashcards(
        {
          documentId: useDocId,
          noteId: useNoteId,
          videoTitle: useVideo,
          courseId,
          topic: effTopic,
          language: fcLang,
          difficulty: fcDifficulty,
          objective: fcObjective,
          count: Number(fcCount) || 10,
          retention: Number(fcRetention) || 0.9,
        },
        ac.signal
      );
      clearTimeout(t1);
      clearTimeout(t2);
      if (deck?.id) setActiveDeckId(deck.id);
      setCardIdx(0);
      setFlipped(false);
      setShowHint(false);
      setShuffledOrder(null);
      setSubTab('flashcards');
      await onRefresh?.();
      toast.success(deck?.recall ? 'Recall cards ready. AI generation was unavailable.' : `Created ${deck?.cards?.length || fcCount} FSRS flashcards`);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || ac.signal.aborted) {
        setFcGenError('Generation cancelled.');
      } else {
        setFcGenError(err?.message || 'Failed to generate flashcards');
        toast.error(err?.message || 'Failed to generate flashcards');
      }
    } finally {
      setGeneratingFc(false);
    }
  };

  const handleReviewCard = useCallback(async (ratingKey) => {
    if (!activeDeck || !currentCard || !flipped || submittingReview) return;
    try {
      setSubmittingReview(true);
      const reviewEventId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await studyStudioApi.reviewFlashcard(activeDeck.id, currentCard.id, ratingKey, {
        retention: activeDeck.retention || fcRetention,
        reviewEventId,
      });
      setSessionReviewedCount((n) => n + 1);
      setFlipped(false);
      setShowHint(false);
      if (safeIdx < studyQueue.length - 1) {
        setCardIdx((i) => i + 1);
      } else {
        setCardIdx(0);
      }
      await onRefresh?.();
    } catch (err) {
      if (err?.status === 404 || err?.response?.status === 404 || /not found/i.test(String(err?.message || ''))) {
        toast.info('This flashcard deck expired after a server restart. Refreshing decks...');
        setFlipped(false);
        setShowHint(false);
        setCardIdx(0);
        setActiveDeckId('');
        await onRefresh?.();
      } else {
        toast.error(err?.message || 'Failed to save review');
      }
    } finally {
      setSubmittingReview(false);
    }
  }, [activeDeck, currentCard, flipped, submittingReview, fcRetention, safeIdx, studyQueue.length, onRefresh]);

  const handleUndoReview = useCallback(async () => {
    if (!activeDeck || !(activeDeck.reviewHistory?.length > 0)) return;
    try {
      await studyStudioApi.undoFlashcardReview(activeDeck.id);
      setSessionReviewedCount((n) => Math.max(0, n - 1));
      setFlipped(false);
      toast.success('Undid last FSRS review');
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Nothing to undo');
    }
  }, [activeDeck, onRefresh]);

  const handleToggleBookmark = useCallback(async () => {
    if (!activeDeck || !currentCard) return;
    try {
      await studyStudioApi.updateFlashcard(activeDeck.id, currentCard.id, { bookmarked: !currentCard.bookmarked });
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to update bookmark');
    }
  }, [activeDeck, currentCard, onRefresh]);

  const handleToggleFullscreen = useCallback(() => {
    const el = studyStageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => setIsFullscreen((v) => !v));
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => setIsFullscreen(false));
    }
  }, []);

  // Keyboard shortcuts: Space=flip, 1-4=Again/Hard/Good/Easy (only after reveal), H=hint, B=bookmark, Z=undo, F=fullscreen
  useEffect(() => {
    if (subTab !== 'flashcards' && !isFullscreen) return;
    const onKeyDown = (e) => {
      const tag = String(e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const map = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
        handleReviewCard(map[e.key]);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setCardIdx((i) => Math.min(Math.max(0, studyQueue.length - 1), i + 1));
        setFlipped(false);
        setAiCardReply(null);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setCardIdx((i) => Math.max(0, i - 1));
        setFlipped(false);
        setAiCardReply(null);
      } else if (e.key.toLowerCase() === 'h') {
        setShowHint((v) => !v);
      } else if (e.key.toLowerCase() === 'b') {
        handleToggleBookmark();
      } else if (e.key.toLowerCase() === 'z') {
        handleUndoReview();
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subTab, isFullscreen, flipped, handleReviewCard, handleToggleBookmark, handleUndoReview, handleToggleFullscreen]);

  const handleSpeakText = useCallback(async (txt, langHint = 'English') => {
    const clean = String(txt || '').replace(/\{\{c\d+::([^}]+)\}\}/g, '$1').replace(/[*_~#>|]+/g, ' ').trim();
    if (!clean || ttsLoading) return;
    try {
      setTtsLoading(true);
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current = null;
      }
      const isHiOrMr = /^(hindi|hinglish|marathi)$/i.test(String(langHint || '')) || /[\u0900-\u097F]/.test(clean);
      const { blobUrl } = await studyStudioApi.synthesizeFlashcardTts({
        text: clean,
        language: isHiOrMr ? 'Hindi' : (langHint || 'English'),
        voiceId: isHiOrMr ? 'gemini:Aoede' : 'gemini:Kore',
      });
      const audio = new Audio(blobUrl);
      ttsAudioRef.current = audio;
      audio.onended = () => {
        try { URL.revokeObjectURL(blobUrl); } catch {}
      };
      await audio.play();
    } catch {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(clean);
          const lh = String(langHint || '');
          utt.lang = /marathi/i.test(lh) ? 'mr-IN' : /^(hindi|hinglish)$/i.test(lh) ? 'hi-IN' : 'en-IN';
          window.speechSynthesis.speak(utt);
        } catch {}
      }
    } finally {
      setTtsLoading(false);
    }
  }, [ttsLoading]);

  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState(null);
  const speechRecRef = useRef(null);

  const handleVoiceAnswer = useCallback(() => {
    if (!currentCard) return;
    if (listeningVoice) {
      try { speechRecRef.current?.stop(); } catch { }
      setListeningVoice(false);
      return;
    }
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      toast.info('Voice recognition is not supported in this browser.');
      return;
    }
    try {
      const rec = new SpeechRec();
      speechRecRef.current = rec;
      rec.lang = /hindi|hinglish/i.test(String(activeDeck?.language || '')) ? 'en-IN' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListeningVoice(true);
      setVoiceTranscript(null);
      rec.onresult = (ev) => {
        const spoken = String(ev?.results?.[0]?.[0]?.transcript || '').trim();
        setListeningVoice(false);
        if (!spoken) return;
        const target = String(currentCard.correctAnswer || currentCard.back || '').toLowerCase();
        const words = spoken.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
        const matches = words.filter((w) => target.includes(w));
        const ok = words.length > 0 && (matches.length / words.length >= 0.45 || target.includes(spoken.toLowerCase()));
        setVoiceTranscript({ spoken, ok });
        setLastUserAnswer(spoken);
        playFeedbackTone(ok, soundOn);
        setFlipped(true);
        if (!ok) handleCardAiAction('why_wrong');
      };
      rec.onerror = () => setListeningVoice(false);
      rec.onend = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  }, [currentCard, listeningVoice, activeDeck?.language, soundOn]);

  useEffect(() => {
    setVoiceTranscript(null);
  }, [currentCard?.id]);

  const handleCardAiAction = useCallback(async (action, question = '') => {
    if (!currentCard || aiCardLoading) return;
    try {
      setAiCardLoading(true);
      const res = await studyStudioApi.assistFlashcardAi({
        deckId: activeDeck?.id || '',
        card: currentCard,
        action,
        language: activeDeck?.language || fcLang || 'English',
        userAnswer: lastUserAnswer,
        question,
      });
      setAiCardReply(res);
      if (action === 'generate_similar' && res?.newCards?.length > 0) {
        toast.success(`Added ${res.newCards.length} similar practice card(s) to deck`);
        await onRefresh?.();
      }
    } catch (err) {
      toast.error(err?.message || 'AI Teacher unavailable');
    } finally {
      setAiCardLoading(false);
    }
  }, [currentCard, aiCardLoading, activeDeck, fcLang, lastUserAnswer, onRefresh]);

  const handleConvertDeckToQuiz = useCallback(async () => {
    if (!activeDeck?.id || convertingQuiz) return;
    try {
      setConvertingQuiz(true);
      const qz = await studyStudioApi.convertDeckToQuiz(activeDeck.id);
      if (qz?.id) {
        setActiveQuiz(qz);
        setQIdx(0);
        setAnswers({});
        setLatestAttempt(null);
        setSecondsLeft((qz.timerMinutes || 10) * 60);
        setStartMs(Date.now());
        setSubTab('quiz');
        toast.success(`Converted "${activeDeck.title}" into a ${qz.questions?.length || 0}-question quiz!`);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to convert deck to quiz');
    } finally {
      setConvertingQuiz(false);
    }
  }, [activeDeck, convertingQuiz]);

  const handleStartQuiz = async (e, overrideTopic = '') => {
    if (e) e.preventDefault();
    const useDocId = !overrideTopic && quizSourceType === 'pdf' ? documentId : '';
    const useNoteId = !overrideTopic && quizSourceType === 'notes' ? quizNoteId : '';
    const useVideo = !overrideTopic && quizSourceType === 'video' ? quizVideoTitle.trim() : '';
    const useTopic = overrideTopic || (quizSourceType === 'video' ? useVideo : topic.trim());
    if (!useDocId && !useNoteId && !courseId && !useTopic) {
      toast.error('Enter a topic or select a PDF, note, or video source');
      return;
    }
    quizAbortRef.current?.abort();
    const ac = new AbortController();
    quizAbortRef.current = ac;
    setQuizGenError('');
    setQuizStageId('topic_analysis');
    setQuizStageDetail('Analyzing topic & difficulty parameters…');
    try {
      setGeneratingQuiz(true);
      const t1 = setTimeout(() => { setQuizStageId('concept_selection'); setQuizStageDetail('Selecting key concepts & source context…'); }, 1200);
      const t2 = setTimeout(() => { setQuizStageId('question_generation'); setQuizStageDetail('Generating targeted MCQs & distractors…'); }, 2800);
      const t3 = setTimeout(() => { setQuizStageId('answer_verification'); setQuizStageDetail('Verifying answer keys & explanations…'); }, 5200);
      const qz = await studyStudioApi.generateQuiz(
        {
          documentId: useDocId,
          noteId: useNoteId,
          courseId,
          topic: useTopic,
          difficulty,
          count: Number(count) || 5,
          timerMinutes: Number(timerMinutes) || 15,
        },
        ac.signal
      );
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setQuizStageId('quiz_preparation');
      setQuizStageDetail('Finalizing timed assessment…');
      setActiveQuiz(qz);
      setQIdx(0);
      setAnswers({});
      setLatestAttempt(null);
      setSecondsLeft((qz.timerMinutes || 15) * 60);
      setStartMs(Date.now());
      setSubTab('quiz');
      toast.success(qz.recall ? 'Recall quiz ready. AI generation was unavailable.' : 'Quiz ready!');
      await onRefresh?.();
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || ac.signal.aborted) {
        setQuizGenError('Quiz generation cancelled.');
      } else {
        setQuizGenError(err?.message || 'Failed to generate quiz');
        toast.error(err?.message || 'Failed to generate quiz');
      }
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    const spent = Math.max(1, Math.round((Date.now() - startMs) / 1000));
    const att = await studyStudioApi.submitQuizAttempt(activeQuiz.id, { answers, timeSpentSeconds: spent });
    setLatestAttempt(att);
    toast.success(`Scored ${att.score}/${att.total} (${att.percentage}%)`);
    await onRefresh?.();
  };

  const handleCreateMistakeDeck = async () => {
    if (!latestAttempt?.results?.length) return;
    try {
      const deck = await studyStudioApi.createDeckFromQuizMistakes({
        quizTitle: activeQuiz?.title || 'Quiz Revision',
        mistakes: latestAttempt.results,
        documentId: activeQuiz?.documentId || '',
      });
      if (deck?.id) setActiveDeckId(deck.id);
      setStudyMode('daily');
      setCardIdx(0);
      setFlipped(false);
      setSubTab('flashcards');
      toast.success(`Created ${deck?.cards?.length || 0} revision flashcards from mistakes`);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'No wrong answers to convert');
    }
  };

  const curQuestion = activeQuiz?.questions?.[qIdx] || null;
  const activeAcc = latestAttempt ? latestAttempt.percentage : avgAcc;
  const intervals = currentCard?.intervalPreviews || { again: '1m', hard: '6m', good: '10m', easy: '4d' };

  return (
    <div className="space-y-4">
      <style>{`
        .sv-fc-perspective { perspective: 1200px; }
        .sv-fc-inner { transform-style: preserve-3d; transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
        .sv-fc-inner.is-flipped { transform: rotateY(180deg); }
        .sv-fc-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .sv-fc-back { transform: rotateY(180deg); }
        @media (prefers-reduced-motion: reduce) {
          .sv-fc-inner { transition: none !important; }
        }
      `}</style>

      {/* Compact Modern Header + Real Telemetry Pills */}
      <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#6D4AFF]/15 text-[#6D4AFF] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[#111827] dark:text-white leading-tight">Quiz &amp; Flashcards</h1>
            <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">Practice quizzes and review due cards.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Due Today', val: totalDueAll, icon: Zap, cls: 'text-amber-500 bg-amber-50 dark:bg-amber-500/15' },
            { label: 'Mastered', val: `${totalMastered}/${totalCardsAll}`, icon: Target, cls: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15' },
            { label: 'Predicted Retention', val: predictedRetentionAvg !== null ? `${predictedRetentionAvg}%` : '—', icon: Sparkles, cls: 'text-violet-600 bg-violet-50 dark:bg-violet-500/15' },
            { label: 'Quiz Accuracy', val: `${activeAcc}%`, icon: TrendingUp, cls: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-xl bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] px-3 py-2 flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${k.cls}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#111827] dark:text-white leading-none">{k.val}</div>
                  <div className="text-[11px] leading-tight text-app-muted mt-0.5">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-sm:[&>button]:px-2.5">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'flashcards', label: `Flashcards (${decks.length})` },
          { id: 'quiz', label: 'Take Quiz' },
          { id: 'revision', label: 'Revision History' },
          { id: 'insights', label: 'Weak Concepts' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
              subTab === t.id
                ? 'bg-[#6D4AFF] text-white'
                : 'bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#B4BFD6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW: 2-Column Hero Generators (matching SkillVerse Quiz & Flashcards layout) + My Decks */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Card: Create flashcards (Purple) */}
            <form
              onSubmit={handleCreateDeck}
              className="rounded-2xl bg-gradient-to-br from-[#F5F3FF] via-white to-[#FAF5FF] dark:from-[#231542] dark:via-[#16132E] dark:to-[#11182B] border border-[#6D4AFF]/35 p-5 flex flex-col justify-between space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#6D4AFF]/15 border border-[#6D4AFF]/30 text-[#7C3AED] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#111827] dark:text-white leading-tight">Create flashcards</h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-0.5">Turn any topic, PDF or notes into focused flashcards.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'topic', label: 'Topic', icon: BookOpen },
                  { id: 'pdf', label: 'PDF', icon: FileText },
                  { id: 'notes', label: 'Notes', icon: Sparkles },
                  { id: 'video', label: 'Video', icon: Play },
                ].map((src) => {
                  const SIcon = src.icon;
                  const active = fcSourceType === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setFcSourceType(src.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#6D4AFF] text-white'
                          : 'bg-white/70 dark:bg-[#161E32]/80 border border-[#E6E8F5] dark:border-[#2A3754] text-[#4B5563] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <SIcon className="w-3.5 h-3.5" />
                      <span>{src.label}</span>
                    </button>
                  );
                })}
              </div>

              {fcSourceType === 'topic' && (
                <input
                  type="text"
                  value={fcTopic}
                  onChange={(e) => setFcTopic(e.target.value)}
                  placeholder="Topic, e.g. Binary Search"
                  aria-label="Flashcard Topic"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                />
              )}
              {fcSourceType === 'pdf' && (
                <select
                  value={fcDocId}
                  onChange={(e) => setFcDocId(e.target.value)}
                  aria-label="Flashcard Source PDF"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                >
                  <option value="">Select an uploaded PDF...</option>
                  {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              )}
              {fcSourceType === 'notes' && (
                <select
                  value={fcNoteId}
                  onChange={(e) => setFcNoteId(e.target.value)}
                  aria-label="Flashcard Source Note"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                >
                  <option value="">Select a Smart Note...</option>
                  {notes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
                </select>
              )}
              {fcSourceType === 'video' && (
                <input
                  type="text"
                  value={fcVideoTitle}
                  onChange={(e) => setFcVideoTitle(e.target.value)}
                  placeholder="Enter video lesson title or topic..."
                  aria-label="Flashcard Video Topic"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                />
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Language</label>
                  <select value={fcLang} onChange={(e) => setFcLang(e.target.value)} aria-label="Flashcard Language" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Hinglish">Hinglish</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Difficulty</label>
                  <select value={fcDifficulty} onChange={(e) => setFcDifficulty(e.target.value)} aria-label="Flashcard Difficulty" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    <option value="Mixed">Mixed</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Cards</label>
                  <select value={fcCount} onChange={(e) => setFcCount(Number(e.target.value))} aria-label="Card Count" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={generatingFc}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] hover:opacity-95 text-white text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generatingFc ? 'Building Deck...' : 'Generate Deck'}</span>
              </button>
            </form>

            {/* Right Card: Create quiz (Teal) */}
            <form
              onSubmit={handleStartQuiz}
              className="rounded-2xl bg-gradient-to-br from-[#ECFDF5] via-white to-[#F0FDFA] dark:from-[#0C2B2C] dark:via-[#0E202B] dark:to-[#11182B] border border-teal-500/35 p-5 flex flex-col justify-between space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <Play className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#111827] dark:text-white leading-tight">Create quiz</h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-0.5">Generate a timed quiz to test your understanding.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'topic', label: 'Topic', icon: BookOpen },
                  { id: 'pdf', label: 'PDF', icon: FileText },
                  { id: 'notes', label: 'Notes', icon: Sparkles },
                  { id: 'video', label: 'Video', icon: Play },
                ].map((src) => {
                  const SIcon = src.icon;
                  const active = quizSourceType === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setQuizSourceType(src.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-teal-600 dark:bg-teal-500 text-white'
                          : 'bg-white/70 dark:bg-[#161E32]/80 border border-[#E6E8F5] dark:border-[#2A3754] text-[#4B5563] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <SIcon className="w-3.5 h-3.5" />
                      <span>{src.label}</span>
                    </button>
                  );
                })}
              </div>

              {quizSourceType === 'topic' && (
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Enter a topic..."
                  aria-label="Quiz Topic"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                />
              )}
              {quizSourceType === 'pdf' && (
                <select
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  aria-label="Quiz Source PDF"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                >
                  <option value="">Select an uploaded PDF...</option>
                  {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              )}
              {quizSourceType === 'notes' && (
                <select
                  value={quizNoteId}
                  onChange={(e) => setQuizNoteId(e.target.value)}
                  aria-label="Quiz Source Note"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                >
                  <option value="">Select a Smart Note...</option>
                  {notes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
                </select>
              )}
              {quizSourceType === 'video' && (
                <input
                  type="text"
                  value={quizVideoTitle}
                  onChange={(e) => setQuizVideoTitle(e.target.value)}
                  placeholder="Enter video lesson title or topic..."
                  aria-label="Quiz Video Topic"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white"
                />
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Difficulty</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Quiz Difficulty" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    <option>Easy</option><option>Medium</option><option>Hard</option><option>Mixed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Questions</label>
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Question Count" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Timer</label>
                  <select value={timerMinutes} onChange={(e) => setTimerMinutes(Number(e.target.value))} aria-label="Quiz Timer" className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2E3A54] bg-white dark:bg-[#0F172A]/80 text-xs text-[#111827] dark:text-white">
                    {[5, 10, 15, 30].map((m) => <option key={m} value={m}>{m} min</option>)}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={generatingQuiz}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-[#0EA5A4] dark:hover:bg-[#14B8A6] text-white text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{generatingQuiz ? 'Generating Quiz...' : 'Start Quiz'}</span>
              </button>
            </form>
          </div>

          {(generatingFc || fcGenError) && (
            <FlashcardGenerationLoader
              topic={fcTopic || 'Active Recall Deck'}
              stage={fcGenStage}
              error={fcGenError}
              onCancel={() => {
                fcAbortRef.current?.abort();
                setGeneratingFc(false);
                setFcGenError('Generation cancelled.');
              }}
              onRetry={() => {
                setFcGenError('');
                handleCreateDeck();
              }}
            />
          )}

          {(generatingQuiz || quizGenError) && (
            <QuizGenerationLoader
              topic={topic || 'Assessment'}
              stageId={quizStageId}
              stageDetail={quizStageDetail}
              error={quizGenError}
              onCancel={() => {
                quizAbortRef.current?.abort();
                setGeneratingQuiz(false);
                setQuizGenError('Quiz generation cancelled.');
              }}
              onRetry={() => {
                setQuizGenError('');
                handleStartQuiz();
              }}
            />
          )}

          {/* Compact My Decks Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-extrabold text-[#111827] dark:text-white">My Decks</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[10.5px] font-bold text-[#6B7280] dark:text-[#94A3B8]">
                  {visibleDecks.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={deckSearch}
                    onChange={(e) => setDeckSearch(e.target.value)}
                    placeholder="Search decks..."
                    className="pl-8 pr-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
                  />
                </div>
                {['all', 'favorites', 'due'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setDeckFilter(f)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold capitalize cursor-pointer ${
                      deckFilter === f
                        ? 'bg-[#6D4AFF] text-white'
                        : 'border border-[#DCE0F2] dark:border-[#2D3A54] text-[#6B7280] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {visibleDecks.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {visibleDecks.slice(0, 6).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveDeckId(d.id);
                      setCardIdx(0);
                      setFlipped(false);
                      setSubTab('flashcards');
                    }}
                    className="text-left p-3 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] hover:border-[#6D4AFF]/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{d.title}</div>
                    <div className="text-[10.5px] text-[#6B7280] dark:text-[#94A3B8] mt-1 flex items-center justify-between">
                      <span>{(d.cards || []).length} cards • {d.dueCount ?? 0} due</span>
                      <span className="text-[#6D4AFF] font-semibold">Study →</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-[#6B7280] dark:text-[#94A3B8] py-2">
                No flashcard decks yet. Enter a topic above and click Generate Deck.
              </div>
            )}
          </div>
        </div>
      )}

      {/* FLASHCARDS STUDIO */}
      {subTab === 'flashcards' && (
        <div className="space-y-4">
          {/* Generate Flashcards Bar */}
          <form onSubmit={handleCreateDeck} className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#6D4AFF]" />
                <span>Generate FSRS Flashcards</span>
              </div>
              <span className="text-[10.5px] text-[#6B7280]">Space: Reveal • 1–4: Again / Hard / Good / Easy</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
              <input
                type="text"
                value={fcTopic}
                onChange={(e) => setFcTopic(e.target.value)}
                placeholder="Topic (e.g. Binary Search, DBMS, Thermodynamics)..."
                aria-label="Flashcard Topic"
                className="lg:col-span-2 px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
              />
              <select
                value={fcDocId ? `doc:${fcDocId}` : fcNoteId ? `note:${fcNoteId}` : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.startsWith('doc:')) {
                    setFcDocId(v.slice(4));
                    setFcNoteId('');
                  } else if (v.startsWith('note:')) {
                    setFcNoteId(v.slice(5));
                    setFcDocId('');
                  } else {
                    setFcDocId('');
                    setFcNoteId('');
                  }
                }}
                aria-label="Source Document"
                className="w-full max-w-full truncate px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]"
              >
                <option value="">Source: Any PDF/Note</option>
                {readyDocs.map((d) => {
                  const lbl = String(d.title || 'PDF');
                  return <option key={d.id} value={`doc:${d.id}`}>PDF: {lbl.length > 42 ? `${lbl.slice(0, 41)}…` : lbl}</option>;
                })}
                {notes.map((n) => {
                  const lbl = String(n.title || 'Note');
                  return <option key={n.id} value={`note:${n.id}`}>Note: {lbl.length > 42 ? `${lbl.slice(0, 41)}…` : lbl}</option>;
                })}
              </select>
              <select value={fcLang} onChange={(e) => setFcLang(e.target.value)} aria-label="Flashcard Language" className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
              <select value={fcDifficulty} onChange={(e) => setFcDifficulty(e.target.value)} aria-label="Flashcard Difficulty" className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                <option value="Mixed">Mixed Level</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select value={fcCount} onChange={(e) => setFcCount(Number(e.target.value))} aria-label="Card Count" className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} Cards</option>)}
              </select>
              <button
                type="submit"
                disabled={generatingFc}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {generatingFc ? 'Building...' : 'Generate Deck'}
              </button>
            </div>
          </form>

          {/* Branded 96x100px 3-Card Loader during AI Generation or Error */}
          {(generatingFc || fcGenError) && (
            <FlashcardGenerationLoader
              topic={fcTopic || 'Active Recall Deck'}
              stage={fcGenStage}
              error={fcGenError}
              onCancel={() => {
                fcAbortRef.current?.abort();
                setGeneratingFc(false);
                setFcGenError('Generation cancelled.');
              }}
              onRetry={() => {
                setFcGenError('');
                handleCreateDeck();
              }}
            />
          )}

          {/* Main Flashcards Workspace: Study Stage + My Decks */}
          {!generatingFc && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Interactive 3D Study Stage */}
              <div
                ref={studyStageRef}
                className={`${subTab === 'flashcards' && studyMode !== 'focus' ? 'lg:col-span-8' : 'lg:col-span-12'} rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 sm:p-4 flex flex-col space-y-2.5 self-start ${
                  isFullscreen ? 'min-h-screen overflow-y-auto' : ''
                }`}
              >
                {/* Top Workspace Header: Deck Pill + Compact Mode Dropdown + Card Counter + Icons */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {activeDeck && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#6D4AFF]/15 border border-[#6D4AFF]/30 text-xs font-bold text-[#6D4AFF] dark:text-[#C4B5FD] truncate max-w-[180px]">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{activeDeck.title}</span>
                      </span>
                    )}
                    <select
                      value={studyMode}
                      onChange={(e) => { setStudyMode(e.target.value); setCardIdx(0); setFlipped(false); setShowHint(false); }}
                      aria-label="Study Mode"
                      className="px-2.5 py-1 rounded-lg border border-[#6D4AFF]/35 bg-[#FAF9FF] dark:bg-[#191536] text-xs font-semibold text-[#111827] dark:text-[#E2E8F0] dark:[color-scheme:dark] cursor-pointer"
                    >
                      {STUDY_MODES.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                      ))}
                    </select>
                  </div>

                  {activeDeck && (
                    <div className="flex items-center gap-1.5">
                      {studyQueue.length > 0 && (
                        <span className="text-xs font-bold text-[#111827] dark:text-white mr-1">
                          Card {safeIdx + 1} of {studyQueue.length}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setStudyMode((m) => (m === 'focus' ? 'daily' : 'focus'))}
                        title={studyMode === 'focus' ? 'Exit Focus Mode' : 'Focus Mode'}
                        aria-label="Toggle Focus Mode"
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          studyMode === 'focus'
                            ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD]'
                            : 'border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF]'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleBookmark}
                        title="Bookmark (B)"
                        aria-label="Bookmark Card"
                        className={`p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] cursor-pointer ${currentCard?.bookmarked ? 'text-amber-500 border-amber-500/40' : 'text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF]'}`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${currentCard?.bookmarked ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const ids = [...studyQueue.map((c) => c.id)].sort(() => Math.random() - 0.5);
                          setShuffledOrder({ deckId: activeDeck.id, mode: studyMode, ids });
                          setCardIdx(0);
                          setFlipped(false);
                        }}
                        title="Shuffle queue"
                        aria-label="Shuffle queue"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!(activeDeck.reviewHistory?.length > 0)}
                        onClick={handleUndoReview}
                        title="Undo last review (Z)"
                        aria-label="Undo last review"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] disabled:opacity-40 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSoundOn((s) => !s)}
                        title={soundOn ? 'Mute feedback sound' : 'Enable feedback sound'}
                        aria-label="Toggle Sound"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        title="Fullscreen study (F)"
                        aria-label="Toggle Fullscreen Study"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Card Area */}
                {currentCard ? (
                  <div className="space-y-3">
                    {/* Progress Bar */}
                    <div className="w-full h-1.5 rounded-full bg-[#E6E8F5] dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#6D4AFF] to-[#14B8A6] transition-all duration-300"
                        style={{ width: `${Math.round(((safeIdx + 1) / Math.max(1, studyQueue.length)) * 100)}%` }}
                      />
                    </div>

                    {sessionReviewedCount >= studyQueue.length && studyQueue.length > 0 && (
                      <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                        <span className="inline-flex items-center gap-1.5 font-bold">
                          <Award className="w-4 h-4" /> Session Complete! You reviewed {sessionReviewedCount} cards.
                        </span>
                        <button
                          type="button"
                          onClick={handleConvertDeckToQuiz}
                          disabled={convertingQuiz}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {convertingQuiz ? 'Creating...' : 'Test in Quiz →'}
                        </button>
                      </div>
                    )}

                    {/* Card Metadata Bar */}
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] font-semibold uppercase text-[10px]">
                          {currentCard.type || 'concept'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            (currentCard.fsrs?.reps || 0) >= 3
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : (currentCard.fsrs?.reps || 0) > 0
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {(currentCard.fsrs?.reps || 0) >= 3 ? 'Mastered' : (currentCard.fsrs?.reps || 0) > 0 ? 'Learning' : 'New'}
                        </span>
                        {currentCard.sourcePage && (
                          <span className="px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#161E32] text-[10px]">
                            Page {currentCard.sourcePage}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <span>Reviewed: {sessionReviewedCount}</span>
                        {currentCard.hint && (
                          <button
                            type="button"
                            onClick={() => setShowHint((v) => !v)}
                            title="Show Hint (H)"
                            className={`p-1 rounded hover:bg-[#6D4AFF]/15 cursor-pointer ${showHint ? 'text-amber-500' : ''}`}
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCardId(currentCard.id);
                            setEditFront(currentCard.front || '');
                            setEditBack(currentCard.back || '');
                            setEditHint(currentCard.hint || '');
                          }}
                          title="Edit Card"
                          aria-label="Edit Card"
                          className="p-1 rounded hover:bg-[#6D4AFF]/15 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={regenCardId === currentCard.id}
                          onClick={async () => {
                            try {
                              setRegenCardId(currentCard.id);
                              await studyStudioApi.regenerateFlashcard(activeDeck.id, currentCard.id);
                              toast.success('Card regenerated');
                              await onRefresh?.();
                            } catch (err) {
                              toast.error(err?.message || 'Failed to regenerate card');
                            } finally {
                              setRegenCardId('');
                            }
                          }}
                          title="Regenerate Card with AI"
                          aria-label="Regenerate Card"
                          className="p-1 rounded hover:bg-[#6D4AFF]/15 cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${regenCardId === currentCard.id ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Inline Card Editor */}
                    {editingCardId === currentCard.id ? (
                      <div className="p-3 rounded-xl border border-[#6D4AFF] bg-[#FAF9FF] dark:bg-[#161E32] space-y-2">
                        <textarea value={editFront} onChange={(e) => setEditFront(e.target.value)} rows={2} placeholder="Front question..." className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-xs" />
                        <textarea value={editBack} onChange={(e) => setEditBack(e.target.value)} rows={2} placeholder="Back answer..." className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-xs" />
                        <input value={editHint} onChange={(e) => setEditHint(e.target.value)} placeholder="Optional hint..." className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-xs" />
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setEditingCardId(null)} className="px-2.5 py-1 rounded-lg border text-xs cursor-pointer">Cancel</button>
                          <button
                            type="button"
                            onClick={async () => {
                              await studyStudioApi.updateFlashcard(activeDeck.id, currentCard.id, { front: editFront, back: editBack, hint: editHint });
                              setEditingCardId(null);
                              toast.success('Card updated');
                              await onRefresh?.();
                            }}
                            className="px-3 py-1 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
                          >
                            Save Card
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Multilingual Voice Toolbar + 3D Flip Card Stage */
                      <div className="space-y-3 w-full">
                        <FlashcardVoiceToolbar
                          cardId={currentCard.id}
                          deckId={activeDeck?.id}
                          deckLanguage={activeDeck?.language || fcLang || 'English'}
                          questionText={currentCard.front || ''}
                          answerText={`${currentCard.back || ''}${currentCard.explanation ? `. ${currentCard.explanation}` : ''}`}
                          flipped={flipped}
                          active={subTab === 'flashcards'}
                        />
                        <div
                          className="sv-fc-perspective w-full"
                        onTouchStart={(e) => { touchStartXRef.current = e.changedTouches?.[0]?.clientX ?? null; }}
                        onTouchEnd={(e) => {
                          const startX = touchStartXRef.current;
                          const endX = e.changedTouches?.[0]?.clientX ?? null;
                          if (startX !== null && endX !== null) {
                            const dx = endX - startX;
                            if (dx < -50 && safeIdx < studyQueue.length - 1) { setCardIdx((i) => i + 1); setFlipped(false); }
                            else if (dx > 50 && safeIdx > 0) { setCardIdx((i) => i - 1); setFlipped(false); }
                          }
                          touchStartXRef.current = null;
                        }}
                      >
                        <div
                          onClick={() => setFlipped((f) => !f)}
                          role="button"
                          tabIndex={0}
                          aria-label={flipped ? 'Flashcard Back — Click to show question' : 'Flashcard Front — Click or press Space to reveal answer'}
                          data-testid="flashcard-stage-card"
                          className={`sv-fc-inner relative w-full min-h-[265px] sm:min-h-[295px] cursor-pointer ${flipped ? 'is-flipped' : ''}`}
                        >
                          {/* FRONT FACE */}
                          <div className="sv-fc-face absolute inset-0 rounded-2xl border border-[#6D4AFF]/45 bg-gradient-to-b from-[#F5F3FF] via-white to-[#FAF9FF] dark:from-[#211644] dark:via-[#15132E] dark:to-[#0F172A] p-5 flex flex-col items-center justify-between overflow-y-auto shadow-[0_0_32px_rgba(109,74,255,0.14)]">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D4AFF]/15 border border-[#6D4AFF]/35 text-[10.5px] font-bold uppercase tracking-wider text-[#6D4AFF] dark:text-[#C4B5FD]">
                              <Sparkles className="w-3 h-3" />
                              <span>{currentCard.badgeLabel || `${activeDeck?.subject || 'Concept'} / ${String(currentCard.interactionType || currentCard.type || 'card').replace(/_/g, ' ')}`}</span>
                            </span>

                            <div className="w-full my-auto py-2">
                              <FlashcardContentRenderer
                                card={currentCard}
                                text={currentCard.front}
                                codeSnippet={currentCard.codeSnippet}
                                mermaidChart={currentCard.mermaid}
                                isBack={false}
                                replaySignal={replaySignal}
                                onInteractiveResult={(ok, chosen) => {
                                  setLastUserAnswer(String(chosen || ''));
                                  playFeedbackTone(ok, soundOn);
                                  if (!ok) handleCardAiAction('why_wrong');
                                }}
                              />
                              {showHint && currentCard.hint && (
                                <div className="mt-2.5 mx-auto max-w-md px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                                  Hint: {currentCard.hint}
                                </div>
                              )}
                            </div>

                            <div onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center justify-center gap-4 pt-2 border-t border-[#E6E8F5]/70 dark:border-[#24324E]/80 w-full text-xs font-semibold text-[#6B7280] dark:text-[#CBD5E1]">
                              <button
                                type="button"
                                onClick={() => setReplaySignal((s) => s + 1)}
                                className="inline-flex items-center gap-1.5 hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Replay steps
                              </button>
                              <button
                                type="button"
                                onClick={() => { setShowAskPanel(true); handleCardAiAction('explain_simply'); }}
                                className="inline-flex items-center gap-1.5 hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" /> Ask AI
                              </button>
                              <button
                                type="button"
                                disabled={ttsLoading}
                                onClick={() => handleSpeakText(aiCardReply?.reply || `${currentCard.front}. ${flipped ? currentCard.back : ''}`, activeDeck?.language)}
                                className="inline-flex items-center gap-1.5 hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer disabled:opacity-50"
                              >
                                <Volume2 className="w-3.5 h-3.5" /> {ttsLoading ? 'Speaking...' : 'Listen'}
                              </button>
                              <button
                                type="button"
                                onClick={handleVoiceAnswer}
                                className={`inline-flex items-center gap-1.5 cursor-pointer ${
                                  listeningVoice ? 'text-rose-500 animate-pulse font-bold' : 'hover:text-[#6D4AFF] dark:hover:text-white'
                                }`}
                              >
                                {listeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                                <span>{listeningVoice ? 'Listening...' : 'Speak Answer'}</span>
                              </button>
                            </div>
                          </div>

                          {/* BACK FACE */}
                          <div className="sv-fc-face sv-fc-back absolute inset-0 rounded-2xl border-2 border-[#6D4AFF]/60 bg-white dark:bg-[#141B31] p-5 flex flex-col items-center justify-between overflow-y-auto">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase">
                              Answer
                            </span>
                            <div className="w-full my-auto py-2 flex flex-col items-center">
                              {voiceTranscript && (
                                <div
                                  className={`mb-2 px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                                    voiceTranscript.ok
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                                      : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-300'
                                  }`}
                                >
                                  You said: &ldquo;{voiceTranscript.spoken}&rdquo; ({voiceTranscript.ok ? 'Matched!' : 'Check answer'})
                                </div>
                              )}
                              <FlashcardContentRenderer card={currentCard} text={currentCard.back} isBack />
                              {currentCard.explanation && (
                                <p className="mt-3 text-xs text-[#4B5563] dark:text-[#CBD5E1] max-w-lg text-center border-t border-[#E6E8F5] dark:border-[#24324E] pt-2">
                                  {currentCard.explanation}
                                </p>
                              )}
                            </div>
                            <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center gap-4 pt-2 border-t border-[#E6E8F5]/70 dark:border-[#24324E]/80 w-full text-xs font-semibold text-[#6B7280] dark:text-[#CBD5E1]">
                              <button
                                type="button"
                                disabled={ttsLoading}
                                onClick={() => handleSpeakText(`${currentCard.back}. ${currentCard.explanation || ''}`, activeDeck?.language)}
                                className="inline-flex items-center gap-1.5 hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer disabled:opacity-50"
                              >
                                <Volume2 className="w-3.5 h-3.5" /> {ttsLoading ? 'Speaking...' : 'Listen Answer'}
                              </button>
                              <button
                                type="button"
                                onClick={() => { setShowAskPanel(true); handleCardAiAction('give_example'); }}
                                className="inline-flex items-center gap-1.5 hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" /> Example
                              </button>
                            </div>
                          </div>
                        </div>
                        </div>
                      </div>
                    )}

                    {/* Reveal OR 4 FSRS Rating Buttons (shown ONLY after revealing answer) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={safeIdx === 0} onClick={() => { setCardIdx((i) => i - 1); setFlipped(false); }} aria-label="Previous Card" className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] disabled:opacity-40 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                        <button type="button" disabled={safeIdx >= studyQueue.length - 1} onClick={() => { setCardIdx((i) => i + 1); setFlipped(false); }} aria-label="Next Card" className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] disabled:opacity-40 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
                      </div>

                      {!flipped ? (
                        <button
                          type="button"
                          onClick={() => setFlipped(true)}
                          className="px-5 py-2 rounded-xl bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
                        >
                          Show Answer (Space)
                        </button>
                      ) : (
                        <div className="grid grid-cols-4 gap-1.5 flex-1 max-w-md" data-testid="fsrs-rating-bar">
                          {[
                            { key: 'again', num: '1', label: 'Again', sub: intervals.again, cls: 'border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10' },
                            { key: 'hard', num: '2', label: 'Hard', sub: intervals.hard, cls: 'border-amber-300 dark:border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10' },
                            { key: 'good', num: '3', label: 'Good', sub: intervals.good, cls: 'border-[#6D4AFF] bg-[#6D4AFF]/10 text-[#6D4AFF] dark:text-[#C4B5FD] hover:bg-[#6D4AFF]/20' },
                            { key: 'easy', num: '4', label: 'Easy', sub: intervals.easy, cls: 'border-emerald-300 dark:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10' },
                          ].map((r) => (
                            <button
                              key={r.key}
                              type="button"
                              disabled={submittingReview}
                              onClick={() => handleReviewCard(r.key)}
                              className={`px-2 py-1.5 rounded-xl border text-center cursor-pointer transition-colors ${r.cls}`}
                            >
                              <div className="text-[11px] font-bold">{r.num}. {r.label}</div>
                              <div className="text-[10px] opacity-80">{r.sub}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-10 px-4 rounded-xl border border-dashed border-[#DCE0F2] dark:border-[#24324E] bg-[#FAF9FF]/60 dark:bg-[#0F172A]/50 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] flex items-center justify-center">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-[#111827] dark:text-white">
                        {activeDeck
                          ? `No cards in "${STUDY_MODES.find((m) => m.id === studyMode)?.label}"`
                          : 'No flashcard deck selected'}
                      </div>
                      <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] max-w-sm">
                        {activeDeck
                          ? 'Great job! Switch to another study mode or pick another deck from My Decks.'
                          : 'Enter a topic above and click Generate Deck to start active-recall practice.'}
                      </p>
                    </div>
                    {activeDeck && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {studyMode !== 'daily' && (
                          <button
                            type="button"
                            onClick={() => { setStudyMode('daily'); setCardIdx(0); setFlipped(false); }}
                            className="px-3 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
                          >
                            Switch to Daily Review
                          </button>
                        )}
                        {studyMode !== 'learn_new' && (
                          <button
                            type="button"
                            onClick={() => { setStudyMode('learn_new'); setCardIdx(0); setFlipped(false); }}
                            className="px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] cursor-pointer"
                          >
                            Learn New Cards
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Sidebar: My Decks + Contextual AI Assistant (hidden in Focus mode) */}
              {studyMode !== 'focus' && (
              <div className="lg:col-span-4 space-y-2.5 pb-16">
              <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 flex flex-col space-y-2 max-h-[280px]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#111827] dark:text-white">My Decks ({visibleDecks.length})</h3>
                  <select value={deckSort} onChange={(e) => setDeckSort(e.target.value)} aria-label="Sort Decks" className="px-2 py-1 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[10.5px] text-[#111827] dark:text-white dark:[color-scheme:dark]">
                    <option value="due">Most Due</option>
                    <option value="recent">Recent</option>
                    <option value="title">Title</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={deckSearch}
                      onChange={(e) => setDeckSearch(e.target.value)}
                      placeholder="Search decks..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs"
                    />
                  </div>
                  {['all', 'favorites', 'due'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDeckFilter(f)}
                      className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold capitalize cursor-pointer ${
                        deckFilter === f ? 'bg-[#6D4AFF] text-white' : 'border border-[#DCE0F2] dark:border-[#2D3A54] text-[#6B7280]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {visibleDecks.map((d) => {
                    const isSelected = d.id === activeDeck?.id;
                    const due = Number(d.dueCount ?? (d.cards || []).length);
                    return (
                      <div
                        key={d.id}
                        className={`p-2.5 rounded-xl border transition-colors ${
                          isSelected ? 'border-[#6D4AFF] bg-[#EDE9FE]/50 dark:bg-[#6D4AFF]/15' : 'border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32]'
                        }`}
                      >
                        {renamingDeckId === d.id ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              await studyStudioApi.updateFlashcardDeck(d.id, { title: renameDeckText });
                              setRenamingDeckId(null);
                              await onRefresh?.();
                            }}
                            className="flex gap-1"
                          >
                            <input value={renameDeckText} onChange={(e) => setRenameDeckText(e.target.value)} className="flex-1 px-2 py-1 rounded border border-[#6D4AFF] text-xs bg-white dark:bg-[#0F172A]" />
                            <button type="submit" className="p-1 text-emerald-500 cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => setRenamingDeckId(null)} className="p-1 text-[#94A3B8] cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                          </form>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => { setActiveDeckId(d.id); setCardIdx(0); setFlipped(false); setShuffledOrder(null); }}
                              className="flex-1 min-w-0 text-left cursor-pointer"
                            >
                              <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{d.title}</div>
                              <div className="text-[10px] text-[#6B7280] mt-0.5">
                                {(d.cards || []).length} cards • <span className={due > 0 ? 'text-amber-500 font-semibold' : ''}>{due} due</span>
                                {d.language ? ` • ${d.language}` : ''}
                              </div>
                            </button>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  await studyStudioApi.updateFlashcardDeck(d.id, { favorite: !d.favorite });
                                  await onRefresh?.();
                                }}
                                aria-label="Favorite Deck"
                                className={`p-1 cursor-pointer ${d.favorite ? 'text-amber-400' : 'text-[#94A3B8]'}`}
                              >
                                <Star className={`w-3.5 h-3.5 ${d.favorite ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => { setRenamingDeckId(d.id); setRenameDeckText(d.title || ''); }}
                                aria-label="Rename Deck"
                                className="p-1 text-[#94A3B8] hover:text-[#6D4AFF] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await studyStudioApi.duplicateFlashcardDeck(d.id);
                                  toast.success('Deck duplicated');
                                  await onRefresh?.();
                                }}
                                aria-label="Duplicate Deck"
                                className="p-1 text-[#94A3B8] hover:text-[#6D4AFF] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleStartQuiz(e, d.title)}
                                title="Generate Quiz from Deck"
                                aria-label="Generate Quiz from Deck"
                                className="p-1 text-[#94A3B8] hover:text-[#6D4AFF] cursor-pointer"
                              >
                                <HelpCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Delete deck "${d.title}" permanently?`)) return;
                                  await studyStudioApi.deleteFlashcardDeck(d.id);
                                  if (activeDeckId === d.id) setActiveDeckId('');
                                  toast.success('Deck deleted');
                                  await onRefresh?.();
                                }}
                                aria-label="Delete Deck"
                                className="p-1 text-[#94A3B8] hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Contextual AI Card (matching reference Memory trick / Try another panel) */}
              {currentCard && (
                <div className="rounded-2xl bg-gradient-to-b from-[#F5F3FF] to-white dark:from-[#1B1536] dark:to-[#11182B] border border-[#6D4AFF]/35 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D4AFF] dark:text-[#C4B5FD]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{aiCardReply ? aiCardReply.action?.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : 'Memory trick'}</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={convertingQuiz}
                        onClick={handleConvertDeckToQuiz}
                        className="px-2 py-0.5 rounded-md bg-teal-500/15 text-[10px] font-bold text-teal-600 dark:text-teal-300 cursor-pointer"
                      >
                        {convertingQuiz ? '...' : 'Deck → Quiz'}
                      </button>
                      {onAskTutorContext && (
                        <button
                          type="button"
                          onClick={() => onAskTutorContext(`Create a video lesson explaining: ${currentCard.front}`)}
                          className="px-2 py-0.5 rounded-md bg-[#6D4AFF]/15 text-[10px] font-bold text-[#6D4AFF] dark:text-[#C4B5FD] cursor-pointer"
                        >
                          Video
                        </button>
                      )}
                    </div>
                  </div>

                  {aiCardReply ? (
                    <div className="text-xs text-[#111827] dark:text-[#E2E8F0] space-y-1.5 text-left">
                      {aiCardReply.reply && <FlashcardContentRenderer text={aiCardReply.reply} isBack />}
                      {aiCardReply.mermaid && <FlashcardContentRenderer mermaidChart={aiCardReply.mermaid} />}
                    </div>
                  ) : (
                    <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] leading-relaxed">
                      {currentCard.hint || currentCard.explanation || 'Click any AI action below for a quick analogy, diagram, or memory trick.'}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'explain_simply', label: 'Explain' },
                      { id: 'visualize', label: 'Visualize' },
                      { id: 'give_example', label: 'Example' },
                      { id: 'memory_trick', label: 'Memory Trick' },
                      { id: 'why_wrong', label: 'Why Wrong' },
                      { id: 'generate_similar', label: '+ Similar' },
                    ].map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        disabled={aiCardLoading}
                        onClick={() => handleCardAiAction(act.id)}
                        className="px-2 py-1 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] bg-white/80 dark:bg-[#161E32] text-[10px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer disabled:opacity-50"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={aiCardLoading}
                    onClick={() => handleCardAiAction(aiCardReply?.action || 'memory_trick')}
                    className="w-full py-1.5 rounded-xl border border-[#DCE0F2] dark:border-[#34405E] bg-white dark:bg-[#161E32] text-xs font-bold text-[#111827] dark:text-white hover:border-[#6D4AFF] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${aiCardLoading ? 'animate-spin' : ''}`} />
                    <span>{aiCardLoading ? 'Thinking...' : 'Try another'}</span>
                  </button>

                  {showAskPanel && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!aiDoubtInput.trim()) return;
                        handleCardAiAction('ask_doubt', aiDoubtInput.trim());
                        setAiDoubtInput('');
                      }}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        type="text"
                        value={aiDoubtInput}
                        onChange={(e) => setAiDoubtInput(e.target.value)}
                        placeholder="Ask doubt..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={aiCardLoading || !aiDoubtInput.trim()}
                        className="px-2.5 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Ask
                      </button>
                    </form>
                  )}
                </div>
              )}
              </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* QUIZ GENERATOR & ACTIVE TEST */}
      {subTab === 'quiz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-12 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                  <HelpCircle className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-bold text-[#111827] dark:text-white leading-tight">Take a Timed Quiz</div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    Generate an adaptive assessment from any topic or uploaded PDF.
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                Auto-tracks accuracy &amp; weak concepts
              </span>
            </div>
            <form onSubmit={handleStartQuiz} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <select value={documentId} onChange={(e) => setDocumentId(e.target.value)} className="w-full max-w-full truncate px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                <option value="">Document (optional)</option>
                {readyDocs.map((d) => {
                  const lbl = String(d.title || 'Document');
                  return <option key={d.id} value={d.id}>{lbl.length > 42 ? `${lbl.slice(0, 41)}…` : lbl}</option>;
                })}
              </select>
              <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (e.g. Normalization)" className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white" />
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                <option>Easy</option><option>Medium</option><option>Hard</option><option>Mixed</option>
              </select>
              <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} Questions</option>)}
              </select>
              <select value={timerMinutes} onChange={(e) => setTimerMinutes(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white dark:[color-scheme:dark]">
                {[5, 10, 15, 30].map((m) => <option key={m} value={m}>{m} Minutes</option>)}
              </select>
              <button type="submit" disabled={generatingQuiz} className="py-2 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
                <Play className="w-3.5 h-3.5 fill-current" /> {generatingQuiz ? 'Generating...' : 'Start Quiz'}
              </button>
            </form>

            {(generatingQuiz || quizGenError) && (
              <QuizGenerationLoader
                topic={topic || 'Assessment'}
                stageId={quizStageId}
                stageDetail={quizStageDetail}
                error={quizGenError}
                onCancel={() => {
                  quizAbortRef.current?.abort();
                  setGeneratingQuiz(false);
                  setQuizGenError('Quiz generation cancelled.');
                }}
                onRetry={() => {
                  setQuizGenError('');
                  handleStartQuiz();
                }}
              />
            )}

            {!generatingQuiz && latestAttempt ? (
              <div className="space-y-3 pt-2 border-t border-[#E6E8F5] dark:border-[#24324E]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-[#111827] dark:text-white">
                    Quiz Result: {latestAttempt.score}/{latestAttempt.total} ({latestAttempt.percentage}%)
                  </div>
                  <div className="flex items-center gap-2">
                    {(latestAttempt.results || []).some((r) => !r.isCorrect) && (
                      <button
                        type="button"
                        onClick={handleCreateMistakeDeck}
                        className="px-3 py-1 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
                      >
                        Turn Wrong Answers into Revision Flashcards
                      </button>
                    )}
                    <button type="button" onClick={() => { setLatestAttempt(null); setAnswers({}); setQIdx(0); }} className="px-3 py-1 rounded-lg border border-[#E6E8F5] text-xs font-bold cursor-pointer">
                      Retake
                    </button>
                  </div>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(latestAttempt.results || []).map((r, i) => (
                    <div key={r.questionId} className={`p-3 rounded-xl border text-xs space-y-1 ${r.isCorrect ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50/50 dark:bg-rose-500/10'}`}>
                      <div className="font-bold flex items-center justify-between gap-2">
                        <span>Q{i + 1}. {r.question}</span>
                        <button type="button" onClick={() => onAskTutorContext?.({ contextType: 'quiz_question', documentId: activeQuiz.documentId || '', question: `Explain why "${r.options?.[r.correctIndex]}" is correct for "${r.question}".`, contextPayload: r })} className="text-[11px] text-[#6D4AFF] font-bold shrink-0 cursor-pointer">
                          <Bot className="w-3 h-3 inline mr-0.5" /> Tutor
                        </button>
                      </div>
                      <div className="text-[#4B5563] dark:text-[#CBD5E1]">Answer: <strong>{r.options?.[r.correctIndex]}</strong> — {r.explanation}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : !generatingQuiz && curQuestion ? (
              <div className="space-y-3 pt-2 border-t border-[#E6E8F5] dark:border-[#24324E]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#111827] dark:text-white">Question {qIdx + 1} of {activeQuiz.questions.length}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#6D4AFF]">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</span>
                    <button type="button" onClick={handleSubmitQuiz} className="px-3 py-1 rounded-lg bg-[#6D4AFF] text-white font-bold cursor-pointer">Submit Quiz</button>
                  </div>
                </div>
                <div className="text-sm font-bold text-[#111827] dark:text-white">{curQuestion.question}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(curQuestion.options || []).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [curQuestion.id]: idx }))}
                      className={`p-2.5 rounded-xl border text-left text-xs cursor-pointer ${
                        answers[curQuestion.id] === idx
                          ? 'border-[#6D4AFF] bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 font-bold'
                          : 'border-[#E6E8F5] dark:border-[#24324E]'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between pt-1">
                  <button type="button" disabled={qIdx === 0} onClick={() => setQIdx((i) => i - 1)} className="px-3 py-1 rounded-lg border border-[#E6E8F5] text-xs disabled:opacity-40 cursor-pointer">Previous</button>
                  <button type="button" disabled={qIdx >= activeQuiz.questions.length - 1} onClick={() => setQIdx((i) => i + 1)} className="px-3 py-1 rounded-lg border border-[#E6E8F5] text-xs disabled:opacity-40 cursor-pointer">Next</button>
                </div>
              </div>
            ) : !generatingQuiz && !quizGenError ? (
              <div className="py-8 px-4 rounded-xl border border-dashed border-[#DCE0F2] dark:border-[#24324E] bg-[#FAF9FF]/60 dark:bg-[#0F172A]/50 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#111827] dark:text-white">Ready to Test Your Understanding?</div>
                  <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] max-w-md">
                    Pick a quick topic below or enter your own topic above and click Start Quiz.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-xl">
                  {(decks.length > 0
                    ? decks.slice(0, 4).map((d) => d.title)
                    : ['Binary Search', 'DBMS Normalization', 'Java Arrays', 'Operating Systems']
                  ).map((presetTopic) => (
                    <button
                      key={presetTopic}
                      type="button"
                      onClick={() => setTopic(presetTopic)}
                      className="px-2.5 py-1 rounded-full border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#161E32] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer"
                    >
                      {presetTopic}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* REVISION HISTORY & WEAK CONCEPTS */}
      {(subTab === 'revision' || subTab === 'insights') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-2.5">
            <div className="text-sm font-bold text-[#111827] dark:text-white">Recent FSRS Revision History</div>
            {!(activeDeck?.reviewHistory?.length) ? (
              <p className="text-xs text-[#6B7280]">No review events recorded for the selected deck yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {[...(activeDeck.reviewHistory || [])].reverse().slice(0, 20).map((h, i) => (
                  <div key={h.reviewEventId || i} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-xs">
                    <span className="font-semibold capitalize">{h.rating || h.outcome}</span>
                    <span className="text-[11px] text-[#6B7280]">{new Date(h.reviewedAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-3">
            <div className="text-sm font-bold text-[#111827] dark:text-white">Weak Concepts</div>
            {weakTopics.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No weak concepts flagged yet. Complete quizzes or mark cards Again/Hard to surface them.</p>
            ) : (
              <div className="space-y-2.5">
                {weakTopics.slice(0, 5).map((w) => (
                  <div key={w.topic} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold truncate">{w.topic} ({w.misses} missed)</span>
                    <button
                      type="button"
                      onClick={() => { setFcTopic(w.topic); setSubTab('flashcards'); }}
                      className="px-2.5 py-1 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] font-bold shrink-0 cursor-pointer"
                    >
                      Practice Cards
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudyQuizFlashcardsView;
