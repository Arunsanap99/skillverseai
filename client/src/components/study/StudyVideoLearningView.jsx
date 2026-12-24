import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Sparkles,
  Play,
  Pause,
  Download,
  Bookmark,
  BookmarkCheck,
  Youtube,
  Search,
  Bot,
  FileText,
  X,
  Loader2,
  XCircle,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Trash2,
  Share2,
  RefreshCw,
  Film,
  Captions,
  Info,
  Send,
  StickyNote,
  HelpCircle,
} from 'lucide-react';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';
import VideoGenerationLoader from './VideoGenerationLoader';
import { GlobalLoader } from '../common/GlobalLoader';

const formatSec = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

const formatViews = (count) => {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K views`;
  return `${n} views`;
};

let ytApiPromise = null;
const loadYouTubeIframeApi = () => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        resolve(window.YT);
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      }
    });
  }
  return ytApiPromise;
};

function extractShortTopicKeywords(raw = '') {
  const spellingMap = [
    [/\bkadans?\b|\bkadanes?\b/gi, "Kadane's"],
    [/\balgoritm\b|\balgorithum\b|\balgorihm\b/gi, 'Algorithm'],
    [/\bbinry\b|\bbinery\b/gi, 'Binary'],
    [/\bserch\b|\bseach\b/gi, 'Search'],
    [/\bnormalizaton\b|\bnormalisation\b/gi, 'Normalization'],
    [/\bdifferentation\b|\bdiffrentiation\b/gi, 'Differentiation'],
    [/\bnewtons\b/gi, "Newton's"],
    [/\bdyanmic\b|\bdynamik\b/gi, 'Dynamic'],
    [/\bprograming\b/gi, 'Programming'],
    [/\bjavscript\b/gi, 'JavaScript'],
    [/\bpyhton\b/gi, 'Python'],
  ];
  let s = String(raw || '')
    .replace(/^(mastering|understanding|introduction to|complete guide to|learn)\s+/i, '')
    .split(/[:|—–]/)[0];
  for (const [rx, rep] of spellingMap) s = s.replace(rx, rep);
  const stop = new Set(['logic', 'optimization', 'complexity', 'analysis', 'intuition', 'deep', 'dive', 'overview', 'complete', 'guide', 'basics', 'for', 'the', 'and', 'with', 'from', 'to', 'in', 'of']);
  const words = s
    .replace(/[^\w\s'+#.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stop.has(w.toLowerCase()));
  const trimmed = words.slice(0, 4).join(' ').trim();
  if (/^kadane'?s$/i.test(trimmed)) return "Kadane's Algorithm";
  if (/^binary\s+search$/i.test(trimmed)) return 'Binary Search Algorithm';
  return trimmed || String(raw || '').trim().slice(0, 40);
}

export const StudyVideoLearningView = ({
  documents = [],
  courses = [],
  playlists = [],
  videoLessons = [],
  videoJobs = [],
  initialCourseId = '',
  initialVideoLessonId = '',
  onRefresh,
  onPoll = onRefresh,
  onAskTutorContext,
  onOpenQuizForTopic,
  initialNotePayload = null,
  onClearInitialNotePayload,
}) => {
  const navigate = useNavigate();
  const readyDocs = documents.filter((d) => d.status === 'ready');

  const [activeLessonId, setActiveLessonId] = useState(initialVideoLessonId || videoLessons[0]?.id || '');
  const [activeYtVideo, setActiveYtVideo] = useState(null);
  const [ytExpanded, setYtExpanded] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [hideLoaderForBg, setHideLoaderForBg] = useState(false);
  const [deletedLessonIds, setDeletedLessonIds] = useState(() => new Set());
  const [deletingLessonId, setDeletingLessonId] = useState('');
  const [activeTopicSession, setActiveTopicSession] = useState(null);
  const [pendingAutoPlayLessonId, setPendingAutoPlayLessonId] = useState('');
  const autoPlayNextRef = useRef(false);

  const [videoBlobUrl, setVideoBlobUrl] = useState('');
  const [vttBlobUrl, setVttBlobUrl] = useState('');
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [mediaRevision, setMediaRevision] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showAskVideoAi, setShowAskVideoAi] = useState(true);
  const [regenChapterIdx, setRegenChapterIdx] = useState(-1);
  const [videoAiInput, setVideoAiInput] = useState('');
  const [videoAiLoading, setVideoAiLoading] = useState(false);
  const [videoAiMessages, setVideoAiMessages] = useState([]);

  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const savedAiPositionsRef = useRef({});
  const [generating, setGenerating] = useState(false);
  const submittedNote = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);
  const fsHideTimerRef = useRef(null);

  const revealFsControls = useCallback(() => {
    setFsControlsVisible(true);
    if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    fsHideTimerRef.current = setTimeout(() => {
      setFsControlsVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const active = !!playerContainerRef.current && (document.fullscreenElement || document.webkitFullscreenElement) === playerContainerRef.current;
      setIsFullscreen(active);
      if (active) {
        revealFsControls();
        try {
          window.screen?.orientation?.lock?.('landscape')?.catch?.(() => { });
        } catch {
          // orientation lock unsupported on desktop/iOS
        }
      } else {
        if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
        setFsControlsVisible(true);
        try {
          window.screen?.orientation?.unlock?.();
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    };
  }, [revealFsControls]);

  // Interactive Checkpoint & Timestamped Notes/Bookmarks
  const [activeCheckpoint, setActiveCheckpoint] = useState(null);
  const [checkpointAnswer, setCheckpointAnswer] = useState('');
  const [checkpointShowHint, setCheckpointShowHint] = useState(false);
  const [checkpointFeedback, setCheckpointFeedback] = useState(null);
  const [showBookmarkPanel, setShowBookmarkPanel] = useState(false);
  const [tsNoteInput, setTsNoteInput] = useState('');
  const [tsNotesByLesson, setTsNotesByLesson] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('skillverse_video_ts_notes_v1') || '{}');
    } catch {
      return {};
    }
  });

  // Generate Lesson modal
  const [showGenModal, setShowGenModal] = useState(false);
  const [voices, setVoices] = useState([]);
  const [genDocId, setGenDocId] = useState('');
  const [genCourseId, setGenCourseId] = useState(initialCourseId || '');
  const [genTopic, setGenTopic] = useState('');
  const [genLevel, setGenLevel] = useState('Intermediate');
  const [genLang, setGenLang] = useState('English');
  const [genStyle, setGenStyle] = useState('Step-by-Step');
  const [genDur, setGenDur] = useState('auto');
  const [genVoice, setGenVoice] = useState('piper:en_US-amy-low');
  const [genPreset, setGenPreset] = useState('balanced');
  const [genProgLang, setGenProgLang] = useState('Java');
  const [submittingGen, setSubmittingGen] = useState(false);

  const filteredVoices = useMemo(() => {
    if (!voices.length) return [];
    const matching = voices.filter((v) => !Array.isArray(v.languages) || v.languages.includes(genLang));
    return matching.length > 0 ? matching : voices;
  }, [voices, genLang]);

  // YouTube related videos
  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState(null);
  const [searchingYt, setSearchingYt] = useState(false);
  const [ytError, setYtError] = useState('');
  const [showMoreYt, setShowMoreYt] = useState(false);

  useEffect(() => {
    studyStudioApi.getWhiteboardVoices().then((v) => {
      setVoices(v);
      const piperEn = v.find((x) => x.id === 'piper:en_US-amy-low');
      if (piperEn?.id) setGenVoice(piperEn.id);
      else if (v[0]?.id) setGenVoice(v[0].id);
    }).catch(() => { });
  }, []);

  useEffect(() => {
    if (!voices.length) return;
    if (genLang === 'Hindi' || genLang === 'Hinglish') {
      const geminiIn = voices.find((x) => x.id === 'gemini:Orus') || voices.find((x) => x.id === 'gemini:Aoede');
      const pratham = voices.find((x) => x.id === 'piper:hi_IN-pratham-medium');
      if (geminiIn?.id) setGenVoice(geminiIn.id);
      else if (pratham?.id) setGenVoice(pratham.id);
    } else if (genLang === 'English' && (genVoice === 'piper:hi_IN-pratham-medium' || genVoice === 'gemini:Orus')) {
      const amy = voices.find((x) => x.id === 'piper:en_US-amy-low');
      if (amy?.id) setGenVoice(amy.id);
    }
  }, [genLang, voices]);

  useEffect(() => {
    if (initialVideoLessonId) {
      setActiveLessonId(initialVideoLessonId);
      setActiveYtVideo(null);
    }
  }, [initialVideoLessonId]);

  const playableLessons = useMemo(() => {
    const seen = new Set();
    return videoLessons.filter((v) => {
      if (!v?.id || v.playable !== true || deletedLessonIds.has(v.id) || seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [videoLessons, deletedLessonIds]);

  const visibleLessons = useMemo(() => {
    if (showSavedOnly) {
      const q = savedSearch.trim().toLowerCase();
      if (!q) return playableLessons;
      return playableLessons.filter((v) =>
        `${v.title || ''} ${v.rootTopic || ''} ${v.topic || ''}`.toLowerCase().includes(q)
      );
    }
    if (activeTopicSession) {
      return playableLessons.filter(
        (v) =>
          (activeTopicSession.generationSessionId && v.generationSessionId === activeTopicSession.generationSessionId) ||
          activeTopicSession.lessonIds.includes(v.id)
      );
    }
    if (activeLessonId) {
      return playableLessons.filter((v) => v.id === activeLessonId);
    }
    return [];
  }, [playableLessons, showSavedOnly, savedSearch, activeTopicSession, activeLessonId]);

  const visibleJobs = useMemo(() => {
    if (showSavedOnly || !activeTopicSession) return [];
    const byId = new Map();
    for (const j of activeTopicSession?.optimisticJobs || []) {
      if (j?.id) byId.set(j.id, j);
    }
    for (const j of videoJobs) {
      if (j?.id) byId.set(j.id, j);
    }
    return [...byId.values()].filter(
      (j) =>
        j.status !== 'ready' &&
        ((activeTopicSession.generationSessionId && j.generationSessionId === activeTopicSession.generationSessionId) ||
          activeTopicSession.jobIds.includes(j.id))
    );
  }, [videoJobs, showSavedOnly, activeTopicSession]);

  const primaryVideoJob = useMemo(
    () => visibleJobs.find((j) => !['failed', 'cancelled', 'ready'].includes(j.status)) || visibleJobs[0] || null,
    [visibleJobs]
  );

  // Auto-play newly completed video from the active topic generation
  useEffect(() => {
    if (!pendingAutoPlayLessonId) return;
    const readyMatch = playableLessons.find((v) => v.id === pendingAutoPlayLessonId);
    if (readyMatch) {
      autoPlayNextRef.current = true;
      setActiveYtVideo(null);
      setActiveLessonId(readyMatch.id);
      setPendingAutoPlayLessonId('');
    }
  }, [playableLessons, pendingAutoPlayLessonId]);

  useEffect(() => {
    if (activeTopicSession && !showSavedOnly) {
      if (pendingAutoPlayLessonId) return; // Wait for the Overview lesson to open first
      const topicReady = playableLessons.filter((v) => activeTopicSession.lessonIds.includes(v.id));
      if (topicReady.length > 0 && !topicReady.some((v) => v.id === activeLessonId)) {
        setActiveLessonId(topicReady[0].id);
      }
      return;
    }
    if ((!activeLessonId || deletedLessonIds.has(activeLessonId)) && playableLessons.length > 0) {
      setActiveLessonId(playableLessons[0].id);
    } else if (playableLessons.length === 0) {
      setActiveLessonId('');
    }
  }, [playableLessons, activeLessonId, deletedLessonIds, activeTopicSession, showSavedOnly, pendingAutoPlayLessonId]);

  const hasActiveJobs = videoJobs.some((j) =>
    ['queued', 'preparing_source', 'generating_plan', 'planning_scenes', 'generating_narration', 'rendering_animations', 'composing_video', 'validating_output', 'processing'].includes(j.status)
  );
  useEffect(() => {
    if (!hasActiveJobs) return;
    let stopped = false;
    const poll = async () => {
      if (!document.hidden) await onPoll?.();
      if (!stopped) timer = setTimeout(poll, 3000);
    };
    let timer = setTimeout(poll, 3000);
    return () => { stopped = true; clearTimeout(timer); };
  }, [hasActiveJobs, onPoll]);

  const activeLesson = useMemo(() => {
    if (activeTopicSession && !showSavedOnly && !activeLessonId) return null;
    if (!activeTopicSession && !showSavedOnly && !activeLessonId) return null;
    return playableLessons.find((l) => l.id === activeLessonId) || null;
  }, [playableLessons, activeLessonId, activeTopicSession, showSavedOnly]);
  const activeLessonIndex = activeLesson ? visibleLessons.findIndex((l) => l.id === activeLesson.id) : -1;
  const ytPlaylist = playlists.find((p) => p.type === 'youtube') || null;
  const relatedVideos = ytResults ?? ytPlaylist?.items ?? [];
  const displayedRelated = showMoreYt ? relatedVideos : relatedVideos.slice(0, 5);
  const lastAutoYtIdRef = useRef('');
  const ytReqIdRef = useRef(0);
  const genSubmitSeqRef = useRef(0);

  const fetchRelatedYouTube = async ({ q, topic, level, language, maxResults = 6 }) => {
    const query = extractShortTopicKeywords(String(q || topic || '').trim());
    if (!query) return;
    const reqId = ++ytReqIdRef.current;
    try {
      setSearchingYt(true);
      setShowMoreYt(false);
      setYtResults([]);
      setYtError('');
      const vids = await studyStudioApi.searchYouTube({
        q: query,
        topic: extractShortTopicKeywords(topic || query),
        level: level || 'Intermediate',
        language: language || 'English',
        maxResults,
      });
      if (reqId !== ytReqIdRef.current) return; // Ignore stale YouTube response
      if (Array.isArray(vids)) setYtResults(vids);
    } catch (err) {
      if (reqId !== ytReqIdRef.current) return;
      const apiMsg = err?.response?.data?.error?.message || err?.message || 'Unable to load YouTube videos right now';
      setYtError(apiMsg);
    } finally {
      if (reqId === ytReqIdRef.current) setSearchingYt(false);
    }
  };

  useEffect(() => {
    const lessonId = activeLesson?.id;
    const rawTopic = String(activeLesson?.topic || activeLesson?.title || '').trim();
    if (!lessonId || !rawTopic || lastAutoYtIdRef.current === lessonId) return;
    lastAutoYtIdRef.current = lessonId;
    const shortTopic = extractShortTopicKeywords(rawTopic);
    setYtQuery(shortTopic);
    fetchRelatedYouTube({
      q: shortTopic,
      topic: shortTopic,
      level: activeLesson?.level || 'Intermediate',
      language: activeLesson?.language || 'English',
      maxResults: 6,
    });
  }, [activeLesson?.id, activeLesson?.topic, activeLesson?.title, activeLesson?.level, activeLesson?.language]);

  // Load authorized AI lesson MP4 + VTT when AI player is active
  useEffect(() => {
    setVideoBlobUrl('');
    setVttBlobUrl('');
    setIsPlaying(false);
    if (!activeLesson?.id || !activeLesson?.playable || activeYtVideo) {
      setLoadingMedia(false);
      return;
    }
    const controller = new AbortController();
    const urls = [];
    const load = async (kind, setUrl) => {
      const url = await studyStudioApi.fetchAuthorizedVideoBlobUrl(activeLesson.id, kind, controller.signal);
      if (controller.signal.aborted) return URL.revokeObjectURL(url);
      urls.push(url);
      setUrl(url);
    };
    setLoadingMedia(true);
    load('captions', setVttBlobUrl).catch(() => {});
    load('stream', setVideoBlobUrl)
      .catch(() => { if (!controller.signal.aborted) toast.error('Could not load this lesson. Please retry.'); })
      .finally(() => { if (!controller.signal.aborted) setLoadingMedia(false); });

    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [activeLesson?.id, activeLesson?.playable, activeYtVideo, mediaRevision]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate, videoBlobUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !vid.textTracks || vid.textTracks.length === 0) return;
    for (let i = 0; i < vid.textTracks.length; i++) {
      vid.textTracks[i].mode = captionsOn ? 'showing' : 'hidden';
    }
  }, [captionsOn, vttBlobUrl]);

  // Official YouTube IFrame Player API mount/cleanup (uses an imperative child node so YT.Player replacing the node never breaks React removeChild)
  useEffect(() => {
    const host = ytContainerRef.current;
    if (!activeYtVideo?.videoId || !host) {
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.destroy(); } catch (_) { }
        ytPlayerRef.current = null;
      }
      if (host) host.innerHTML = '';
      return;
    }
    let cancelled = false;
    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT?.Player || !ytContainerRef.current) return;
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.destroy(); } catch (_) { }
        ytPlayerRef.current = null;
      }
      const container = ytContainerRef.current;
      container.innerHTML = '';
      const playerNode = document.createElement('div');
      playerNode.style.width = '100%';
      playerNode.style.height = '100%';
      container.appendChild(playerNode);
      ytPlayerRef.current = new YT.Player(playerNode, {
        videoId: activeYtVideo.videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          modestbranding: 1,
          rel: 0,
          fs: 1,
          playsinline: 1,
        },
      });
    });
    return () => {
      cancelled = true;
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.destroy(); } catch (_) { }
        ytPlayerRef.current = null;
      }
      if (host) host.innerHTML = '';
    };
  }, [activeYtVideo?.videoId]);

  const openYouTubeVideo = (ytItem) => {
    // Pause AI video and preserve playback position before switching
    if (videoRef.current && activeLesson?.id) {
      savedAiPositionsRef.current[activeLesson.id] = videoRef.current.currentTime || 0;
      if (!videoRef.current.paused) videoRef.current.pause();
      setIsPlaying(false);
    }
    setActiveYtVideo(ytItem);
  };

  const closeYouTubeVideo = () => {
    setActiveYtVideo(null);
    setYtExpanded(false);
  };

  const togglePlayPause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {
        v.muted = true;
        setIsMuted(true);
        v.play().catch(() => setIsPlaying(false));
      });
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const seekTo = (sec) => {
    const v = videoRef.current;
    if (!v) return;
    const maxDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : (duration > 0 ? duration : Number(sec) || 0);
    const clamped = Math.max(0, Math.min(Number(sec) || 0, maxDur));
    v.currentTime = clamped;
    setCurrentTime(clamped);
    if (activeLesson?.id) savedAiPositionsRef.current[activeLesson.id] = clamped;
  };

  useEffect(() => {
    if (!initialNotePayload?.topic || submittedNote.current === initialNotePayload) return;
    submittedNote.current = initialNotePayload;
    const p = initialNotePayload;
    onClearInitialNotePayload?.();
    (async () => {
      try {
        setGenerating(true);
        const lang = p.language || 'English';
        const voice = lang === 'Hindi' || lang === 'Hinglish' ? 'gemini:Orus' : 'piper:en_US-amy-low';
        const job = await studyStudioApi.generateWhiteboardVideo({
          noteId: p.noteId || '',
          noteContent: p.noteContent || '',
          topic: p.topic,
          level: 'Intermediate',
          language: lang,
          style: 'Step-by-Step',
          targetDuration: 'Auto',
          voiceId: voice,
          renderPreset: 'balanced',
        });
        if (job?.id || job?.lessonId) {
          setActiveTopicSession({
            topic: p.topic,
            lessonIds: job.lessonId ? [job.lessonId] : [],
            jobIds: job.id ? [job.id] : [],
            optimisticJobs: [job],
          });
          if (job.lessonId) setPendingAutoPlayLessonId(job.lessonId);
          toast.success(`Generating video lesson from Smart Note: "${p.topic}"`);
          await onRefresh?.();
        }
      } catch (err) {
        toast.error(err?.message || 'Failed to generate video from Smart Note');
      } finally {
        setGenerating(false);
      }
    })();
  }, [initialNotePayload]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRegenerateChapter = async (chIdx, e) => {
    e?.stopPropagation?.();
    if (!activeLesson?.id || regenChapterIdx >= 0) return;
    try {
      setRegenChapterIdx(chIdx);
      await studyStudioApi.regenerateVideoChapter(activeLesson.id, chIdx, activeLesson.renderPreset || 'fast');
      toast.success(`Chapter ${chIdx + 1} regenerated`);
      await onRefresh?.();
      setMediaRevision(n => n + 1);
    } catch (err) {
      toast.error(err?.message || `Failed to regenerate chapter ${chIdx + 1}`);
    } finally {
      setRegenChapterIdx(-1);
    }
  };

  const toggleFullscreen = () => {
    const el = playerContainerRef.current;
    const videoEl = videoRef.current;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      return;
    }
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        if (videoEl?.webkitEnterFullscreen) videoEl.webkitEnterFullscreen();
      });
    } else if (el?.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    } else if (videoEl?.webkitEnterFullscreen) {
      videoEl.webkitEnterFullscreen();
    }
  };

  const chapters = useMemo(() => {
    const scenes = Array.isArray(activeLesson?.scenes) ? activeLesson.scenes : [];
    return scenes.map((sc, i) => ({
      index: i,
      heading: sc.heading || `Part ${i + 1}`,
      startSec: Number(sc.startSec || 0),
      endSec: Number(sc.endSec || 0),
    }));
  }, [activeLesson]);

  const activeChapterIdx = useMemo(() => {
    if (chapters.length === 0) return -1;
    const found = chapters.findIndex((c) => currentTime >= c.startSec && currentTime < (c.endSec || Infinity));
    return found >= 0 ? found : 0;
  }, [chapters, currentTime]);

  const activeScene = useMemo(() => {
    const scenes = Array.isArray(activeLesson?.scenes) ? activeLesson.scenes : [];
    return activeChapterIdx >= 0 ? scenes[activeChapterIdx] || null : null;
  }, [activeLesson, activeChapterIdx]);

  const activeLessonNotes = useMemo(
    () => (activeLesson?.id ? tsNotesByLesson[activeLesson.id] || [] : []),
    [tsNotesByLesson, activeLesson?.id]
  );

  const handleOpenCheckpoint = (sceneIdx = activeChapterIdx) => {
    const sc = activeLesson?.scenes?.[sceneIdx];
    if (!sc?.interactionCheckpoint?.prompt) return;
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    setActiveCheckpoint({ sceneIndex: sceneIdx, heading: sc.heading, checkpoint: sc.interactionCheckpoint });
    setCheckpointAnswer('');
    setCheckpointShowHint(false);
    setCheckpointFeedback(null);
  };

  const handleCheckCheckpointAnswer = () => {
    if (!activeCheckpoint?.checkpoint) return;
    const cp = activeCheckpoint.checkpoint;
    const normUser = String(checkpointAnswer || '').trim().toLowerCase();
    const normExpected = String(cp.correctAnswer || '').trim().toLowerCase();
    if (!normUser) return;
    const isCorrect = normExpected
      ? normUser === normExpected || normUser.includes(normExpected) || normExpected.includes(normUser)
      : true;
    setCheckpointFeedback({
      correct: isCorrect,
      message: isCorrect
        ? cp.explanation || 'Correct! Great understanding of this concept.'
        : `Expected: "${cp.correctAnswer}". ${cp.explanation || 'Review the step and try again or resume.'}`,
    });
  };

  const handleResumeFromCheckpoint = () => {
    setActiveCheckpoint(null);
    setCheckpointFeedback(null);
    if (videoRef.current) {
      videoRef.current.play().catch(() => { });
      setIsPlaying(true);
    }
  };

  const handleReplayCurrentStep = () => {
    const start = Number(activeScene?.startSec || 0);
    seekTo(start);
    if (videoRef.current) {
      videoRef.current.play().catch(() => { });
      setIsPlaying(true);
    }
  };

  const handleSaveTimestampNote = (isBookmarkOnly = false) => {
    if (!activeLesson?.id) return;
    const sec = Math.floor(getActiveTimestampSec());
    const text = isBookmarkOnly ? `Bookmark at ${formatSec(sec)}` : tsNoteInput.trim();
    if (!text) return;
    const entry = {
      id: `tsn_${Date.now()}`,
      timeSec: sec,
      note: text,
      isBookmark: isBookmarkOnly,
      createdAt: new Date().toISOString(),
    };
    setTsNotesByLesson((prev) => {
      const next = { ...prev, [activeLesson.id]: [entry, ...(prev[activeLesson.id] || [])].slice(0, 30) };
      try { localStorage.setItem('skillverse_video_ts_notes_v1', JSON.stringify(next)); } catch { }
      return next;
    });
    if (!isBookmarkOnly) setTsNoteInput('');
    toast.success(isBookmarkOnly ? `Bookmarked ${formatSec(sec)}` : `Saved note at ${formatSec(sec)}`);
  };

  const handleGenerateLesson = async (e, asBatch = false) => {
    if (e) e.preventDefault();
    if (submittingGen) return;
    if (!genDocId && !genCourseId && !genTopic.trim()) {
      toast.error('Select a PDF, course, or enter a topic');
      return;
    }
    const submitSeq = ++genSubmitSeqRef.current;
    const searchTopic =
      genTopic.trim() ||
      readyDocs.find((d) => d.id === genDocId)?.title ||
      courses.find((c) => c.id === genCourseId)?.title ||
      '';

    // Immediately stop & close previous AI/YouTube video and reset playback state
    try {
      videoRef.current?.pause?.();
      ytPlayerRef.current?.stopVideo?.();
    } catch (_) {}
    setShowGenModal(false);
    setShowSavedOnly(false);
    setHideLoaderForBg(false);
    setActiveYtVideo(null);
    setActiveLessonId('');
    setPendingAutoPlayLessonId('');
    setVideoBlobUrl('');
    setVttBlobUrl('');
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setShowAskVideoAi(false);
    setVideoAiMessages([]);
    setYtResults(null);
    lastAutoYtIdRef.current = '';

    // Immediately show VideoGenerationLoader while backend decomposes topic into overview & subtopics
    const pendingJobId = `__pending_job_${submitSeq}`;
    setActiveTopicSession({
      topic: searchTopic || 'New Lesson',
      lessonIds: ['__pending__'],
      jobIds: [pendingJobId],
      optimisticJobs: [{
        id: pendingJobId,
        lessonTitle: searchTopic || 'New Lesson',
        status: 'preparing_source',
        stage: 'preparing_source',
        progress: 4,
      }],
    });

    if (searchTopic) {
      setYtQuery(searchTopic);
      fetchRelatedYouTube({
        q: searchTopic,
        topic: searchTopic,
        level: genLevel,
        language: genLang,
        maxResults: 6,
      });
    }

    try {
      setSubmittingGen(true);
      if (asBatch) {
        const res = await studyStudioApi.generateVideoCourse({
          documentId: genDocId,
          courseId: genCourseId,
          scope: 'complete',
          level: genLevel,
          language: genLang,
          style: genStyle,
          voiceId: genVoice,
          renderPreset: genPreset,
        });
        if (submitSeq !== genSubmitSeqRef.current) return;
        const jobsList = Array.isArray(res?.jobs) ? res.jobs : [];
        setActiveTopicSession({
          topic: searchTopic || 'Course Lessons',
          lessonIds: jobsList.map((j) => j.lessonId).filter(Boolean),
          jobIds: jobsList.map((j) => j.id).filter(Boolean),
          optimisticJobs: jobsList,
        });
        if (jobsList[0]?.lessonId) setPendingAutoPlayLessonId(jobsList[0].lessonId);
        toast.success(`Queued ${jobsList.length} course lessons`);
      } else {
        const job = await studyStudioApi.generateWhiteboardVideo({
          documentId: genDocId,
          courseId: genCourseId,
          topic: genTopic.trim(),
          level: genLevel,
          language: genLang,
          style: genStyle,
          targetDuration: genDur,
          voiceId: genVoice,
          renderPreset: genPreset,
          programmingLanguage: genProgLang,
        });
        if (submitSeq !== genSubmitSeqRef.current) return;
        if (job?.id || job?.lessonId) {
          const jobsList = Array.isArray(job.jobs) && job.jobs.length ? job.jobs : [job];
          setActiveTopicSession({
            topic: searchTopic || job.lessonTitle || 'New Lesson',
            generationSessionId: job.generationSessionId || jobsList[0]?.generationSessionId || '',
            lessonIds: jobsList.map((j) => j.lessonId).filter(Boolean),
            jobIds: jobsList.map((j) => j.id).filter(Boolean),
            optimisticJobs: jobsList,
          });
          if (jobsList[0]?.lessonId) setPendingAutoPlayLessonId(jobsList[0].lessonId);
          toast.success(
            jobsList.length > 1
              ? `Queued overview + ${jobsList.length - 1} subtopic lessons`
              : 'Blackboard lesson queued for rendering'
          );
        }
      }
      await onRefresh?.();
    } catch (err) {
      if (submitSeq === genSubmitSeqRef.current) {
        setActiveTopicSession(null);
        toast.error(err?.message || 'Generation failed');
      }
    } finally {
      if (submitSeq === genSubmitSeqRef.current) setSubmittingGen(false);
    }
  };

  const handleRegenerateLesson = async () => {
    if (!activeLesson) return;
    try {
      await studyStudioApi.generateWhiteboardVideo({
        documentId: activeLesson.documentId || '',
        courseId: activeLesson.courseId || '',
        topic: activeLesson.title,
        level: activeLesson.level || 'Intermediate',
        language: activeLesson.language || 'English',
        style: activeLesson.style || 'Step-by-Step',
        targetDuration: String(Math.max(3, Math.round((activeLesson.durationSec || 180) / 60))),
        voiceId: genVoice,
        renderPreset: activeLesson.renderPreset || 'fast',
      });
      toast.success('Regenerating lesson in queue');
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Regenerate failed');
    }
  };

  const handleToggleSave = async () => {
    if (!activeLesson) return;
    try {
      const nextSaved = !activeLesson.saved;
      await studyStudioApi.updateVideoProgress(activeLesson.id, { saved: nextSaved });
      toast.success(nextSaved ? 'Saved to My Videos' : 'Removed from Saved');
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  const handleDeleteLesson = async (lessonToDelete = activeLesson) => {
    if (!lessonToDelete?.id || deletingLessonId) return;
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const ok = window.confirm(`Permanently delete "${lessonToDelete.title || 'this lesson'}"?`);
      if (!ok) return;
    }
    const targetId = lessonToDelete.id;
    setDeletingLessonId(targetId);
    setDeletedLessonIds((prev) => new Set(prev).add(targetId));
    try {
      await studyStudioApi.deleteVideoLesson(targetId);
      toast.success('Lesson deleted');
      if (activeLessonId === targetId) {
        const remaining = playableLessons.filter((v) => v.id !== targetId);
        setActiveLessonId(remaining[0]?.id || '');
      }
      await onRefresh?.();
    } catch (err) {
      setDeletedLessonIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      toast.error(err?.message || 'Delete failed');
    } finally {
      setDeletingLessonId('');
    }
  };

  const handleShare = async () => {
    const title = activeYtVideo?.title || activeLesson?.title || 'SkillVerse AI Lesson';
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(`${title} — ${url}`);
      toast.success('Lesson link copied');
    } catch (_) {
      toast.info(title);
    }
  };

  const handleControlJob = async (jobId, action) => {
    try {
      await studyStudioApi.controlVideoJob(jobId, action);
      const msg =
        action === 'retry'
          ? 'Video job re-queued'
          : action === 'dismiss'
            ? 'Job dismissed'
            : `Video job ${action}led`;
      toast.success(msg);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || `Failed to ${action} video job`);
    }
  };

  const activeVideoKey = activeYtVideo?.videoId
    ? `yt_${activeYtVideo.videoId}`
    : activeLesson?.id
      ? `ai_${activeLesson.id}`
      : '';

  useEffect(() => {
    setVideoAiMessages([]);
    setVideoAiInput('');
  }, [activeVideoKey]);

  const getActiveTimestampSec = () => {
    if (activeYtVideo && ytPlayerRef.current?.getCurrentTime) {
      return Math.floor(ytPlayerRef.current.getCurrentTime() || 0);
    }
    return Math.floor(videoRef.current?.currentTime || currentTime || 0);
  };

  const seekActiveVideo = (sec) => {
    const s = Math.max(0, Number(sec) || 0);
    if (activeYtVideo && ytPlayerRef.current?.seekTo) {
      ytPlayerRef.current.seekTo(s, true);
      return;
    }
    seekTo(s);
    if (videoRef.current?.paused) {
      videoRef.current.play().catch(() => { });
      setIsPlaying(true);
    }
  };

  const parseTimestampSec = (mmss) => {
    const parts = String(mmss).split(':').map((n) => parseInt(n, 10));
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return parts[0] * 60 + parts[1];
    }
    return 0;
  };

  const renderMessageWithTimestamps = (text) => {
    const parts = String(text || '').split(/(\[\d{1,2}:\d{2}\])/g);
    return parts.map((tok, i) => {
      const m = tok.match(/^\[(\d{1,2}:\d{2})\]$/);
      if (m) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => seekActiveVideo(parseTimestampSec(m[1]))}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] font-mono text-[10px] font-bold hover:bg-[#6D4AFF]/25 cursor-pointer"
          >
            {m[1]}
          </button>
        );
      }
      return <span key={i}>{tok}</span>;
    });
  };

  const handleAskVideoAi = async ({ action = 'ask', promptText = '', label = '' } = {}) => {
    if (!activeLesson && !activeYtVideo) return;
    if (videoAiLoading) return;
    const tsSec = getActiveTimestampSec();
    const userDisplay = promptText.trim() || label || 'Summarize this video';
    const nextHistory = [...videoAiMessages, { role: 'user', content: userDisplay }];
    setVideoAiMessages(nextHistory);
    setVideoAiInput('');
    setShowAskVideoAi(true);
    setVideoAiLoading(true);
    try {
      const res = await studyStudioApi.askVideoAi({
        videoId: activeYtVideo?.videoId || activeLesson?.id || '',
        source: activeYtVideo ? 'youtube' : 'ai_lesson',
        title: activeYtVideo?.title || activeLesson?.title || '',
        channelTitle: activeYtVideo?.channelTitle || '',
        description: activeYtVideo?.description || activeLesson?.introduction || '',
        timestampSec: tsSec,
        action,
        question: promptText.trim(),
        history: videoAiMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        documentId: activeLesson?.documentId || '',
      });
      setVideoAiMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: res?.answer || 'Unable to analyze this video right now.',
          sourceLabel: res?.sourceLabel || '',
          contentAvailable: res?.contentAvailable !== false,
          followUps: Array.isArray(res?.followUps) ? res.followUps : [],
        },
      ]);
    } catch (err) {
      setVideoAiMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: err?.message || 'Video AI request failed. Please retry.',
          contentAvailable: false,
          followUps: [],
        },
      ]);
    } finally {
      setVideoAiLoading(false);
    }
  };

  const handleSaveAiReplyToNotes = async (content) => {
    const title = activeYtVideo?.title || activeLesson?.title || 'Video Study Notes';
    await studyStudioApi.createNote({
      title: `Video Notes: ${title}`,
      content,
      documentId: activeLesson?.documentId || '',
    });
    toast.success('Saved to Smart Notes');
    await onRefresh?.();
  };

  const effectiveDuration = duration || activeLesson?.durationSec || 0;
  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <div className="space-y-3 sm:space-y-5 lg:pb-16">
      {generating && <p role="status">Submitting your note for video generation...</p>}
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#7C3AED] text-white flex items-center justify-center shadow-md shrink-0">
            <GraduationCap className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#111827] dark:text-white tracking-tight leading-tight">
              AI Video Teacher
            </h1>
            <p className="text-[11px] text-[#4B5563] dark:text-[#94A3B8]">
              Create narrated lessons on a digital blackboard.
            </p>
          </div>
        </div>

        <div className="grid w-full grid-cols-[1fr_1fr_1.15fr] gap-1.5 sm:flex sm:w-auto sm:gap-2 max-sm:[&>button]:justify-center max-sm:[&>button]:px-1 max-sm:[&>button]:min-h-11 max-[360px]:[&_svg]:hidden">
          <button
            type="button"
            onClick={() => { closeYouTubeVideo(); setShowSavedOnly(false); }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${!activeYtVideo && !showSavedOnly
                ? 'bg-[#6D4AFF]/15 border-[#6D4AFF]/50 text-[#6D4AFF] dark:text-white'
                : 'bg-white dark:bg-[#11182B] border-[#E6E8F5] dark:border-[#24324E] text-[#374151] dark:text-[#CBD5E1]'
              }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#6D4AFF]" />
            <span>AI Teacher</span>
          </button>

          <button
            type="button"
            onClick={() => { closeYouTubeVideo(); setShowSavedOnly(true); onRefresh?.(); }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${showSavedOnly
                ? 'bg-[#6D4AFF]/15 border-[#6D4AFF]/50 text-[#6D4AFF] dark:text-white'
                : 'bg-white dark:bg-[#11182B] border-[#E6E8F5] dark:border-[#24324E] text-[#374151] dark:text-[#CBD5E1]'
              }`}
          >
            <Film className="w-3.5 h-3.5 text-[#6D4AFF]" />
            <span>My Videos</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGenModal(true)}
            aria-label="Generate Lesson"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold shadow-[0_8px_18px_-6px_rgba(109,74,255,0.5)] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generate<span className="hidden min-[460px]:inline"> Lesson</span></span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout (compact balanced width so full-width 16:9 player + controls fit viewport) */}
      <div className={`w-full grid grid-cols-1 gap-3 lg:gap-5 items-start ${ytExpanded ? '' : 'md:grid-cols-[minmax(0,1fr)_34%]'}`}>
        {/* Left: Main Blackboard Video / Embedded YouTube Player + Chapters + Info/Actions */}
        <div className="min-w-0 space-y-2.5">
          <div
            className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-2.5 space-y-2 shadow-[0_6px_22px_-10px_rgba(109,74,255,0.08)]"
          >
            {/* Player Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] flex items-center justify-center shrink-0">
                  {activeYtVideo ? <Youtube className="w-3.5 h-3.5 text-rose-500" /> : <GraduationCap className="w-3.5 h-3.5" />}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-white truncate">
                  {activeYtVideo?.title || activeLesson?.title || 'AI Blackboard Lesson'}
                </span>
              </div>

              {activeYtVideo ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleShare}
                    title="Share video"
                    aria-label="Share video"
                    className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setYtExpanded((v) => !v)}
                    title={ytExpanded ? 'Collapse player' : 'Expand player'}
                    aria-label={ytExpanded ? 'Collapse player' : 'Expand player'}
                    className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                  >
                    {ytExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {activeLesson && (
                    <>
                      {activeLesson.playable && (
                        <button
                          type="button"
                          onClick={async () => {
                            const url = await studyStudioApi.fetchAuthorizedVideoBlobUrl(activeLesson.id, 'download');
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${activeLesson.title || 'lesson'}.mp4`;
                            a.click();
                          }}
                          title="Download MP4"
                          aria-label="Download MP4"
                          className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRegenerateLesson}
                        title="Regenerate lesson"
                        aria-label="Regenerate lesson"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleSave}
                        title={activeLesson.saved ? 'Saved' : 'Save lesson'}
                        aria-label={activeLesson.saved ? 'Saved' : 'Save lesson'}
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        {activeLesson.saved ? <BookmarkCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Bookmark className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(activeLesson)}
                        title="Delete lesson"
                        aria-label="Delete lesson"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-rose-500 hover:border-rose-500/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleShare}
                        title="Share lesson"
                        aria-label="Share lesson"
                        className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  {visibleLessons.length > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] font-semibold text-[#4B5563] dark:text-[#CBD5E1]">
                      {activeLessonIndex + 1} / {visibleLessons.length}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={activeLessonIndex <= 0}
                    onClick={() => activeLessonIndex > 0 && setActiveLessonId(visibleLessons[activeLessonIndex - 1].id)}
                    className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                    aria-label="Previous lesson"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={activeLessonIndex < 0 || activeLessonIndex >= visibleLessons.length - 1}
                    onClick={() => activeLessonIndex < visibleLessons.length - 1 && setActiveLessonId(visibleLessons[activeLessonIndex + 1].id)}
                    className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                    aria-label="Next lesson"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Video Stage */}
            {activeYtVideo ? (
              <div
                className={
                  isFullscreen || ytExpanded
                    ? 'w-full flex-1 min-h-0 aspect-video max-h-[82vh] mx-auto rounded-xl overflow-hidden bg-[#0B1120] border border-[#E6E8F5] dark:border-[#24324E]'
                    : 'w-full aspect-video lg:max-h-[54svh] rounded-xl overflow-hidden bg-[#0B1120] border border-[#E6E8F5] dark:border-[#24324E]'
                }
              >
                <div ref={ytContainerRef} className="w-full h-full" />
              </div>
            ) : activeLesson?.playable ? (
              loadingMedia ? (
                <div className="w-full aspect-video lg:max-h-[54svh] rounded-xl bg-[#0B1120] border border-[#24324E] flex flex-col items-center justify-center gap-2 text-xs text-white">
                  <GlobalLoader variant="section" showMessage={false} />
                  <span>Loading blackboard video...</span>
                </div>
              ) : !videoBlobUrl ? (
                <div className="grid aspect-video place-items-center rounded-xl bg-app-card">
                  <button type="button" className="rounded-lg border border-app-border px-4 py-2 text-sm text-app-text hover:bg-app-hover" onClick={() => setMediaRevision(n => n + 1)}>Retry video</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div
                    ref={playerContainerRef}
                    onMouseMove={() => { if (isFullscreen) revealFsControls(); }}
                    onTouchStart={() => { if (isFullscreen) revealFsControls(); }}
                    onClick={() => { if (isFullscreen) revealFsControls(); }}
                    className={
                      isFullscreen
                        ? 'fixed inset-0 z-[9999] w-screen h-screen bg-black flex items-center justify-center overflow-hidden select-none'
                        : 'w-full aspect-video lg:max-h-[54svh] rounded-xl overflow-hidden bg-[#0B1120] border border-[#E6E8F5] dark:border-[#24324E] relative'
                    }
                  >
                    <video
                      ref={videoRef}
                      key={videoBlobUrl}
                      src={videoBlobUrl}
                      preload="auto"
                      muted={isMuted}
                      playsInline
                      disablePictureInPicture
                      disableRemotePlayback
                      controlsList="nodownload noplaybackrate noremoteplayback nopictureinpicture"
                      onClick={togglePlayPause}
                      onLoadedMetadata={() => {
                        const v = videoRef.current;
                        if (!v) return;
                        setDuration(v.duration || activeLesson.durationSec || 0);
                        if (v.textTracks) {
                          for (let i = 0; i < v.textTracks.length; i++) {
                            v.textTracks[i].mode = captionsOn ? 'showing' : 'hidden';
                          }
                        }
                        const savedPos = savedAiPositionsRef.current[activeLesson.id] ?? activeLesson.lastPositionSec ?? 0;
                        if (savedPos > 0 && savedPos < (v.duration || Infinity)) {
                          v.currentTime = savedPos;
                          setCurrentTime(savedPos);
                        }
                        if (autoPlayNextRef.current) {
                          autoPlayNextRef.current = false;
                          v.play().catch(() => {
                            // Browser blocked unmuted autoplay after async render: start muted so video plays immediately
                            v.muted = true;
                            setIsMuted(true);
                            v.play().catch(() => setIsPlaying(false));
                          });
                        }
                      }}
                      onTimeUpdate={() => {
                        if (videoRef.current) {
                          setCurrentTime(videoRef.current.currentTime || 0);
                        }
                      }}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => {
                        setIsPlaying(false);
                        if (videoRef.current && activeLesson) {
                          const pos = Math.floor(videoRef.current.currentTime || 0);
                          savedAiPositionsRef.current[activeLesson.id] = videoRef.current.currentTime || 0;
                          studyStudioApi.updateVideoProgress(activeLesson.id, { lastPositionSec: pos }).catch(() => { });
                        }
                      }}
                      onEnded={() => {
                        setIsPlaying(false);
                        if (activeLesson) {
                          studyStudioApi.updateVideoProgress(activeLesson.id, { completed: true, lastPositionSec: 0 }).catch(() => { });
                        }
                      }}
                      className="w-full h-full cursor-pointer object-contain block"
                    >
                      {vttBlobUrl && captionsOn && <track kind="captions" src={vttBlobUrl} srcLang="en" label="Captions" default />}
                    </video>

                    {/* Interactive Checkpoint Overlay (paused player interaction backed by scene metadata) */}
                    {activeCheckpoint?.checkpoint && (
                      <div className="absolute inset-0 z-20 bg-[#0B1020]/90 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[#11182B] border border-[#6D4AFF]/50 p-4 space-y-3 text-white shadow-xl">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-[#6D4AFF]/25 text-[#C4B5FD] text-[10px] font-bold uppercase tracking-wide">
                              {activeCheckpoint.checkpoint.type?.replace(/_/g, ' ') || 'Checkpoint'}
                            </span>
                            <button
                              type="button"
                              onClick={handleResumeFromCheckpoint}
                              className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                            >
                              Skip &amp; Resume
                            </button>
                          </div>
                          <div className="text-xs font-bold leading-relaxed">{activeCheckpoint.checkpoint.prompt}</div>

                          {Array.isArray(activeCheckpoint.checkpoint.options) && activeCheckpoint.checkpoint.options.length > 0 ? (
                            <div className="grid grid-cols-1 gap-1.5">
                              {activeCheckpoint.checkpoint.options.map((opt, oi) => (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => setCheckpointAnswer(opt)}
                                  className={`text-left px-3 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                                    checkpointAnswer === opt
                                      ? 'border-[#6D4AFF] bg-[#6D4AFF]/25 text-white'
                                      : 'border-[#24324E] bg-[#161E32] text-[#CBD5E1] hover:border-[#6D4AFF]/50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={checkpointAnswer}
                              onChange={(e) => setCheckpointAnswer(e.target.value)}
                              placeholder="Type your answer or predicted output..."
                              className="w-full px-3 py-1.5 rounded-lg bg-[#161E32] border border-[#24324E] text-xs text-white"
                            />
                          )}

                          {checkpointShowHint && activeCheckpoint.checkpoint.hint && (
                            <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                              Hint: {activeCheckpoint.checkpoint.hint}
                            </div>
                          )}

                          {checkpointFeedback && (
                            <div
                              className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                                checkpointFeedback.correct
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                  : 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                              }`}
                            >
                              {checkpointFeedback.message}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            {activeCheckpoint.checkpoint.hint ? (
                              <button
                                type="button"
                                onClick={() => setCheckpointShowHint((v) => !v)}
                                className="text-[11px] font-semibold text-[#C4B5FD] hover:underline cursor-pointer"
                              >
                                {checkpointShowHint ? 'Hide Hint' : 'Show Hint'}
                              </button>
                            ) : <span />}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleCheckCheckpointAnswer}
                                disabled={!checkpointAnswer.trim()}
                                className="px-3 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                Check Answer
                              </button>
                              <button
                                type="button"
                                onClick={handleResumeFromCheckpoint}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                Resume
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {/* Fullscreen-only auto-hiding floating playback controls */}
                    {isFullscreen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className={`fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 sm:px-6 pt-10 pb-4 sm:pb-5 transition-opacity duration-250 ${
                          fsControlsVisible || !isPlaying ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-2.5 sm:gap-3 text-white">
                          <button
                            type="button"
                            onClick={togglePlayPause}
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                          >
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                          </button>
                          <button
                            type="button"
                            onClick={handleReplayCurrentStep}
                            aria-label="Replay current step"
                            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <span className="text-xs font-mono text-white/90 shrink-0">
                            {formatSec(currentTime)} / {formatSec(effectiveDuration)}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={Math.max(1, effectiveDuration)}
                            step={0.1}
                            value={currentTime}
                            onChange={(e) => seekTo(Number(e.target.value))}
                            aria-label="Seek video"
                            className="flex-1 min-w-24 h-1.5 rounded-full appearance-none cursor-pointer accent-indigo-500"
                            style={{
                              background: `linear-gradient(to right, #6366F1 ${progressPct}%, rgba(255,255,255,0.28) ${progressPct}%)`,
                            }}
                          />
                          <select
                            value={playbackRate}
                            onChange={(e) => setPlaybackRate(Number(e.target.value))}
                            aria-label="Playback speed"
                            className="px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white cursor-pointer"
                          >
                            {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                              <option key={r} value={r} className="text-slate-900">{r}x</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            aria-label={isMuted ? 'Unmute' : 'Mute'}
                            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                          >
                            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCaptionsOn((c) => !c)}
                            aria-label="Toggle captions"
                            className={`p-2 rounded-lg cursor-pointer ${captionsOn ? 'bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                          >
                            <Captions className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={toggleFullscreen}
                            aria-label="Exit fullscreen"
                            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                          >
                            <Minimize2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Custom Playback Controls Bar */}
                  <div className="flex flex-wrap items-center gap-2 px-1">
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="p-1.5 rounded-lg text-[#111827] dark:text-white hover:bg-[#6D4AFF]/15 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    </button>

                    <button
                      type="button"
                      onClick={handleReplayCurrentStep}
                      title="Replay current step"
                      aria-label="Replay current step"
                      className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#6D4AFF] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-xs font-mono text-[#4B5563] dark:text-[#CBD5E1] shrink-0">
                      {formatSec(currentTime)} / {formatSec(effectiveDuration)}
                    </span>

                    <div className="relative flex min-w-20 flex-1 items-center">
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, effectiveDuration)}
                        step={0.1}
                        value={currentTime}
                        onChange={(e) => seekTo(Number(e.target.value))}
                        aria-label="Seek video"
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#6D4AFF]"
                        style={{
                          background: `linear-gradient(to right, #7C3AED ${progressPct}%, rgba(148,163,184,0.28) ${progressPct}%)`,
                        }}
                      />
                    </div>

                    <select
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      aria-label="Playback speed"
                      className="px-2 py-1 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-xs font-bold text-[#111827] dark:text-white cursor-pointer"
                    >
                      {[0.75, 1, 1.25, 1.5, 2].map((r) => <option key={r} value={r}>{r}x</option>)}
                    </select>

                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#6D4AFF] cursor-pointer"
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    {activeScene?.interactionCheckpoint?.prompt && (
                      <button
                        type="button"
                        onClick={() => handleOpenCheckpoint(activeChapterIdx)}
                        className="px-2 py-1 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px] font-bold hover:bg-[#6D4AFF]/25 cursor-pointer shrink-0"
                      >
                        Checkpoint
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowBookmarkPanel((v) => !v)}
                      title="Timestamp bookmarks & notes"
                      aria-label="Timestamp bookmarks & notes"
                      className={`p-1.5 rounded-lg cursor-pointer ${showBookmarkPanel ? 'text-[#6D4AFF] bg-[#6D4AFF]/15' : 'text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#6D4AFF]'}`}
                    >
                      <StickyNote className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setCaptionsOn((c) => !c)}
                      aria-label="Toggle captions"
                      className={`p-1.5 rounded-lg cursor-pointer ${captionsOn ? 'text-[#6D4AFF] bg-[#6D4AFF]/15' : 'text-[#4B5563] dark:text-[#CBD5E1]'}`}
                    >
                      <Captions className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                      className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#6D4AFF] cursor-pointer"
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )
            ) : primaryVideoJob && !hideLoaderForBg ? (
              <VideoGenerationLoader
                job={primaryVideoJob}
                onCancel={() => handleControlJob(primaryVideoJob.id, 'cancel')}
                onRetry={() => handleControlJob(primaryVideoJob.id, 'retry')}
                onDismiss={() => handleControlJob(primaryVideoJob.id, 'dismiss')}
                onContinueBackground={() => {
                  setHideLoaderForBg(true);
                  setShowSavedOnly(true);
                }}
              />
            ) : (
              <div className="aspect-video min-h-40 sm:max-h-[225px] w-full rounded-xl bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] dark:from-[#161E32] dark:to-[#0F172A] border border-[#E6E8F5] dark:border-[#24324E] flex flex-col items-center justify-center text-center p-4 space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#6D4AFF]/15 text-[#6D4AFF] flex items-center justify-center">
                  <Play className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-[#111827] dark:text-white">Choose a lesson</div>
                <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] max-w-md">
                  Generate a lesson or select a video from the playlist or related videos.
                </p>
              </div>
            )}

            {/* Chapter Navigation Strip (AI Lesson) */}
            {!activeYtVideo && chapters.length > 0 && (
              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 2xl:grid-cols-4 max-h-[30vh] overflow-y-auto">
                {chapters.map((ch, idx) => {
                  const isCurrent = idx === activeChapterIdx;
                  return (
                    <button
                      key={`${ch.heading}-${idx}`}
                      type="button"
                      onClick={() => {
                        seekTo(ch.startSec);
                        if (videoRef.current?.paused) {
                          videoRef.current.play().catch(() => { });
                          setIsPlaying(true);
                        }
                      }}
                      className={`shrink-0 text-left px-3 py-2 rounded-xl border transition-all cursor-pointer min-w-0 ${isCurrent
                          ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/25 border-[#6D4AFF] text-[#6D4AFF] dark:text-white shadow-xs'
                          : 'bg-[#FAF9FF] dark:bg-[#161E32] border-[#E6E8F5] dark:border-[#24324E] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF]/50'
                        }`}
                    >
                      <div className="flex items-start gap-1.5 text-sm font-medium">
                        <Play className="w-3 h-3 shrink-0 mt-0.5" />
                        <span className="line-clamp-2 leading-tight whitespace-normal">{idx + 1}. {ch.heading}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 text-[10px] opacity-75 pl-4">
                        <span>{formatSec(ch.startSec)} – {formatSec(ch.endSec)}</span>
                        <span
                          role="button"
                          tabIndex={0}
                          title={`Regenerate Chapter ${idx + 1}`}
                          onClick={(e) => handleRegenerateChapter(ch.index, e)}
                          className="p-0.5 rounded hover:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD]"
                        >
                          <RefreshCw className={`w-2.5 h-2.5 ${regenChapterIdx === ch.index ? 'animate-spin' : ''}`} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Timestamped Bookmarks & Notes Panel */}
            {showBookmarkPanel && !activeYtVideo && activeLesson && (
              <div className="rounded-xl bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] p-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tsNoteInput}
                    onChange={(e) => setTsNoteInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTimestampNote(false); }}
                    placeholder={`Add timestamped note at ${formatSec(getActiveTimestampSec())}...`}
                    className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#11182B] border border-[#DCE0F2] dark:border-[#2D3A54] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveTimestampNote(false)}
                    disabled={!tsNoteInput.trim()}
                    className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Save Note
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveTimestampNote(true)}
                    className="px-2.5 py-1 rounded-lg border border-[#6D4AFF]/40 text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px] font-bold cursor-pointer"
                  >
                    + Bookmark
                  </button>
                </div>
                {activeLessonNotes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {activeLessonNotes.map((bn) => (
                      <button
                        key={bn.id}
                        type="button"
                        onClick={() => seekTo(bn.timeSec)}
                        className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] hover:border-[#6D4AFF] cursor-pointer flex items-center gap-1.5"
                      >
                        <span className="font-mono font-bold text-[#6D4AFF] dark:text-[#C4B5FD]">{formatSec(bn.timeSec)}</span>
                        <span className="truncate max-w-[200px] text-[#374151] dark:text-[#CBD5E1]">{bn.note}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {showAskVideoAi && (activeLesson || activeYtVideo) && (
            <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 space-y-2.5">
              {/* Top Mode Pills matching reference UI */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAskVideoAi(true)}
                    className="px-3 py-1 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-[11px] font-bold shadow-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" /> Ask AI
                  </button>
                  {[
                    { id: 'summarize', label: 'Summary' },
                    { id: 'key_concepts', label: 'Key Concepts' },
                    { id: 'explain_again', label: 'Explain Again' },
                    { id: 'simplify', label: 'Simplify' },
                    { id: 'give_example', label: 'Give Example' },
                    { id: 'generate_notes', label: 'Notes' },
                  ].map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      disabled={videoAiLoading}
                      onClick={() => handleAskVideoAi({ action: q.id, label: q.label })}
                      className="px-2.5 py-1 rounded-full bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer disabled:opacity-50"
                    >
                      {q.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onOpenQuizForTopic?.(activeYtVideo?.title || activeLesson?.title || '')}
                    className="px-2.5 py-1 rounded-full bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer inline-flex items-center gap-1"
                  >
                    <HelpCircle className="w-3 h-3" /> Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const t = activeYtVideo?.title || activeLesson?.title || '';
                      navigate(`/app/learning/study-assistant?view=quiz&mode=flashcards&topic=${encodeURIComponent(t)}`);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Flashcards
                  </button>
                  <button
                    type="button"
                    disabled={videoAiLoading}
                    onClick={() => handleAskVideoAi({ action: 'timestamp_help', label: `Explain at ${formatSec(getActiveTimestampSec())}` })}
                    className="px-2.5 py-1 rounded-full bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    Follow-up Questions
                  </button>
                </div>

                {videoAiMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setVideoAiMessages([])}
                    className="text-[11px] font-semibold text-[#6B7280] hover:text-[#111827] dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Inline Video AI Messages */}
              {videoAiMessages.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {videoAiMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl text-xs leading-relaxed ${msg.role === 'user'
                          ? 'bg-[#6D4AFF] text-white ml-8'
                          : 'bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[#111827] dark:text-[#E2E8F0] mr-4 space-y-1.5'
                        }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.role === 'assistant' ? renderMessageWithTimestamps(msg.content) : msg.content}</div>
                      {msg.role === 'assistant' && msg.contentAvailable && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E6E8F5]/70 dark:border-[#24324E]">
                          <span className="text-[10px] text-[#6B7280] dark:text-[#94A3B8]">
                            {msg.sourceLabel || 'Video Grounded'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSaveAiReplyToNotes(msg.content)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6D4AFF] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                          >
                            <StickyNote className="w-3 h-3" /> Save to Notes
                          </button>
                        </div>
                      )}
                      {msg.role === 'assistant' && Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {msg.followUps.map((fq, fIdx) => (
                            <button
                              key={fIdx}
                              type="button"
                              disabled={videoAiLoading}
                              onClick={() => handleAskVideoAi({ action: 'ask', promptText: fq })}
                              className="px-2 py-0.5 rounded-md bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] text-[10px] font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer text-left"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {videoAiLoading && (
                    <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#94A3B8] px-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6D4AFF]" /> Analyzing video context...
                    </div>
                  )}
                </div>
              )}

              {/* Inline Question Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (videoAiInput.trim()) handleAskVideoAi({ action: 'ask', promptText: videoAiInput });
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#6D4AFF] shrink-0" />
                <input
                  type="text"
                  value={videoAiInput}
                  onChange={(e) => setVideoAiInput(e.target.value)}
                  placeholder="Ask anything about this video..."
                  className="flex-1 bg-transparent text-xs text-[#111827] dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={videoAiLoading || !videoAiInput.trim()}
                  aria-label="Send video question"
                  className="w-7 h-7 rounded-lg bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {videoAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </form>

              {/* Suggested Questions Row */}
              {videoAiMessages.length === 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#94A3B8]">
                    Suggested Questions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      `Summarize key takeaways from this video`,
                      `Explain what is taught at ${formatSec(getActiveTimestampSec())}`,
                      `What are the most important concepts here?`,
                      `Give me a quick exam tip from this lesson`,
                    ].map((sq) => (
                      <button
                        key={sq}
                        type="button"
                        disabled={videoAiLoading}
                        onClick={() => handleAskVideoAi({ action: 'ask', promptText: sq })}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[10.5px] font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{sq}</span>
                        <ChevronRight className="w-3 h-3 opacity-60" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Lesson Playlist + Related Learning Videos (356-372px) */}
        {!ytExpanded && (
          <div className="space-y-3 lg:space-y-5 min-w-0">
            {/* Lesson Playlist */}
            <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#111827] dark:text-white">
                  {showSavedOnly ? `My Videos (${visibleLessons.length})` : `Lesson Playlist (${visibleLessons.length})`}
                </div>
                {activeYtVideo && activeLesson && (
                  <button
                    type="button"
                    onClick={closeYouTubeVideo}
                    className="px-2 py-0.5 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px] font-bold cursor-pointer"
                  >
                    AI Player
                  </button>
                )}
              </div>

              {showSavedOnly && (
                <input
                  type="text"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder="Search saved videos by topic..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs"
                />
              )}

              <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-0.5">
                {visibleLessons.length === 0 && visibleJobs.length === 0 && (
                  <div className="text-xs text-[#6B7280] dark:text-[#94A3B8] py-2.5 text-center">
                    {showSavedOnly ? 'No generated videos yet. Click "Generate Lesson" to create one.' : 'No AI lessons generated yet.'}
                  </div>
                )}

                {visibleLessons.map((v) => {
                  const active = !activeYtVideo && activeLesson?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => { setActiveLessonId(v.id); closeYouTubeVideo(); }}
                      className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${active
                          ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 border-[#6D4AFF] text-[#6D4AFF] dark:text-white'
                          : 'bg-[#FAF9FF] dark:bg-[#161E32] border-[#E6E8F5] dark:border-[#24324E] text-[#111827] dark:text-white hover:border-[#6D4AFF]/40'
                        }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center shrink-0">
                          <Play className="w-2.5 h-2.5 fill-current" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold truncate">{v.title}</div>
                          <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] flex items-center gap-1.5 flex-wrap">
                            {showSavedOnly && (v.rootTopic || v.topic) && (
                              <span className="px-1.5 py-0.2 rounded bg-[#6D4AFF]/10 text-[#6D4AFF] dark:text-[#C4B5FD] font-semibold truncate max-w-[110px]">
                                {v.rootTopic || v.topic}
                              </span>
                            )}
                            <span>{formatSec(v.durationSec)} • {v.language || 'English'} • {v.fps || 24} FPS</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleDeleteLesson(v); }}
                        aria-label={`Delete ${v.title}`}
                        className="p-1 rounded-lg text-[#94A3B8] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}

                {visibleJobs.map((j) => {
                  const isTerminal = ['failed', 'cancelled'].includes(j.status);
                  return (
                    <div key={j.id} className="p-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-semibold truncate text-[#111827] dark:text-white">{j.lessonTitle}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {!isTerminal ? (
                            <button type="button" onClick={() => handleControlJob(j.id, 'cancel')} title="Cancel job" aria-label="Cancel job" className="text-[#6B7280] hover:text-rose-500 cursor-pointer"><XCircle className="w-3.5 h-3.5" /></button>
                          ) : (
                            <>
                              <button type="button" onClick={() => handleControlJob(j.id, 'retry')} title="Retry job" aria-label="Retry job" className="text-[#6D4AFF] cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => handleControlJob(j.id, 'dismiss')} title="Dismiss job" aria-label="Dismiss job" className="text-[#94A3B8] hover:text-rose-500 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="h-1 rounded-full bg-[#E6E8F5] dark:bg-[#24324E] overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] transition-all" style={{ width: `${Math.min(100, Math.max(8, Number(j.progress || 10)))}%` }} />
                      </div>
                      <div className="text-[10px] text-[#6B7280] capitalize">{String(j.stage || j.status).replace(/_/g, ' ')} • {j.progress || 0}%</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Related Learning Videos (Embedded YouTube Player, 112x63px thumbnails) */}
            <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                  <Youtube className="w-4 h-4 text-rose-500" />
                  <span>Related Learning Videos</span>
                </div>
                {relatedVideos.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setShowMoreYt((s) => !s)}
                    className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                  >
                    {showMoreYt ? 'Show Less' : 'View All ›'}
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchRelatedYouTube({
                    q: ytQuery.trim(),
                    topic: ytQuery.trim(),
                    level: activeLesson?.level || 'Intermediate',
                    language: activeLesson?.language || 'English',
                    maxResults: 6,
                  });
                }}
                role="search"
                className="flex items-center gap-2 rounded-xl border border-app-border bg-app-input p-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20"
              >
                <Search className="ml-2 size-4 shrink-0 text-app-muted" />
                <input
                  type="search"
                  aria-label="Search YouTube lessons"
                  value={ytQuery}
                  onChange={(e) => setYtQuery(e.target.value)}
                  placeholder="Search YouTube lessons"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-app-text outline-none"
                />
                <button type="submit" aria-label="Search videos" disabled={searchingYt || !ytQuery.trim()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {searchingYt ? <Loader2 className="size-4 animate-spin" /> : 'Search'}
                </button>
              </form>

              <div className="space-y-1.5">
                {ytError && !searchingYt && displayedRelated.length === 0 && (
                  <div className="text-xs text-amber-600 dark:text-amber-400 py-2.5 px-2 text-center">
                    {ytError}
                  </div>
                )}
                {!ytError && displayedRelated.length === 0 && !searchingYt && (
                  <div className="text-xs text-[#6B7280] dark:text-[#94A3B8] py-3 text-center">
                    {ytResults ? 'No videos found. Try different keywords.' : 'Enter a topic to find related videos.'}
                  </div>
                )}

                {displayedRelated.map((v) => {
                  const isYtActive = activeYtVideo?.videoId === v.videoId;
                  const viewsLabel = formatViews(v.viewCount);
                  return (
                    <div
                      key={v.videoId}
                      onClick={() => openYouTubeVideo(v)}
                      className={`p-1.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${isYtActive
                          ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 border-[#6D4AFF]'
                          : 'bg-[#FAF9FF] dark:bg-[#161E32] border-[#E6E8F5] dark:border-[#24324E] hover:border-[#6D4AFF]/50'
                        }`}
                    >
                      <div className="relative w-[112px] h-[63px] rounded-lg overflow-hidden shrink-0 bg-[#0B1120]">
                        {v.thumbnail && <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover" />}
                        {v.durationFormatted && (
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[9px] font-bold text-white leading-none">
                            {v.durationFormatted}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[11.5px] font-semibold text-[#111827] dark:text-white line-clamp-2 leading-snug">{v.title}</div>
                        <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] truncate mt-0.5">
                          {v.channelTitle}
                        </div>
                        <div className="flex items-center justify-between gap-1 mt-0.5">
                          {viewsLabel ? (
                            <span className="text-[10px] text-[#6B7280] dark:text-[#94A3B8]">{viewsLabel}</span>
                          ) : <span />}
                          <button
                            type="button"
                            title="Generate AI Lesson on this topic"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGenTopic(extractShortTopicKeywords(v.title));
                              setShowGenModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#EDE9FE] dark:bg-[#6D4AFF]/25 text-[#6D4AFF] dark:text-[#C4B5FD] text-[9.5px] font-bold hover:bg-[#6D4AFF] hover:text-white transition-colors cursor-pointer shrink-0"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>AI Lesson</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {relatedVideos.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowMoreYt((s) => !s)}
                  className="w-full py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] text-xs font-semibold text-[#6D4AFF] dark:text-[#C4B5FD] hover:border-[#6D4AFF]/50 cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <span>{showMoreYt ? 'Show Fewer Videos' : 'See More Related Videos'}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreYt ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Generate Blackboard Lesson Modal */}
      {showGenModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#26334A] p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#26334A]">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F4F6FC]">Generate AI Blackboard Lesson</h3>
                <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">Choose a topic, voice, language, and render quality.</p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowGenModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] dark:text-[#B4BFD6] hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:text-[#111827] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => handleGenerateLesson(e, false)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Source PDF (optional)</span>
                  <select value={genDocId} onChange={(e) => setGenDocId(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option value="">Optional PDF...</option>
                    {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Course (optional)</span>
                  <select value={genCourseId} onChange={(e) => setGenCourseId(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option value="">Optional Course...</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Lesson Topic</span>
                <input type="text" value={genTopic} onChange={(e) => setGenTopic(e.target.value)} placeholder="e.g. Arrays in C, CPU Scheduling, Binary Search Trees" className="w-full h-10 px-3.5 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Difficulty</span>
                  <select value={genLevel} onChange={(e) => setGenLevel(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Language</span>
                  <select value={genLang} onChange={(e) => setGenLang(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option>English</option><option>Hindi</option><option>Hinglish</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Teaching Style</span>
                  <select value={genStyle} onChange={(e) => setGenStyle(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option>Step-by-Step</option><option>Conceptual</option><option>Exam Preparation</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Target Duration</span>
                  <select value={genDur} onChange={(e) => setGenDur(e.target.value)} aria-label="Target Duration" className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option value="auto">Auto (Concept-Based)</option>
                    <option value="3">3+ min</option>
                    <option value="5">5+ min</option>
                    <option value="10">10+ min</option>
                  </select>
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Narration Voice</span>
                  <select value={genVoice} onChange={(e) => setGenVoice(e.target.value)} aria-label="Narration Voice" className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    {filteredVoices.length > 0 ? (
                      filteredVoices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)
                    ) : genLang === 'Hindi' || genLang === 'Hinglish' ? (
                      <>
                        <option value="piper:hi_IN-pratham-medium">Pratham (Local Piper — Hindi / Hinglish)</option>
                        <option value="gemini:Kore">Kore (Gemini TTS — EN / HI / Hinglish)</option>
                      </>
                    ) : (
                      <>
                        <option value="piper:en_US-amy-low">Amy (Local Piper Offline — English)</option>
                        <option value="gemini:Kore">Kore (Gemini TTS — EN / HI / Hinglish)</option>
                      </>
                    )}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Video Quality</span>
                  <select value={genPreset} onChange={(e) => setGenPreset(e.target.value)} aria-label="Render Preset" className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option value="fast">Fast (480p • 15 FPS)</option>
                    <option value="balanced">Balanced (720p • 24 FPS)</option>
                    <option value="quality">High Quality (1080p • 30 FPS)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-[#B4BFD6]">Code Language</span>
                  <select value={genProgLang} onChange={(e) => setGenProgLang(e.target.value)} aria-label="Programming Language" className="w-full h-10 px-3 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-[#FAF9FF] dark:bg-[#151E35] text-xs sm:text-[13px] text-[#111827] dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
                    <option value="Java">Code: Java (Default)</option>
                    <option value="Python">Code: Python</option>
                    <option value="C++">Code: C++</option>
                    <option value="JavaScript">Code: JavaScript</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#26334A]">
                <button type="button" disabled={submittingGen} onClick={() => handleGenerateLesson(null, true)} className="h-10 px-4 rounded-xl border border-[#DCE0F2] dark:border-[#26334A] bg-white dark:bg-[#151E35] hover:bg-slate-50 dark:hover:bg-[#1A2540] text-xs font-bold text-[#111827] dark:text-[#F4F6FC] cursor-pointer transition-colors">
                  Generate Complete Course
                </button>
                <button type="submit" disabled={submittingGen} className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] hover:opacity-95 text-white text-xs font-bold cursor-pointer shadow-sm transition-opacity">
                  {submittingGen ? 'Queueing...' : 'Generate Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
