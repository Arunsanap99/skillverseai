import { StudyCopyButton } from './StudyCopyButton';
import { ResearchQuiz } from './ResearchQuiz';
import { renderResearchList } from './ResearchResults';
import { studyIntent, imageSubject, existingDocumentRequest } from './studyIntent';
import './DeepResearchHome.css';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUp,
  AudioLines,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  PanelLeftOpen,
  Paperclip,
  Pencil,
  PlaySquare,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  StickyNote,
  Trash2,
  Wand2,
  Wrench,
  X,
  Zap,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import { StudyMarkdownRenderer } from './StudyMarkdownRenderer';
import { DeepResearchLogo } from './DeepResearchLogo';
import { DeepResearchVoiceModal } from './DeepResearchVoiceModal';
import { studyStudioApi } from '../../services/studyAssistantService';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from 'sonner';

const RESEARCH_BACKUP_PREFIX = 'skillverse_research_backup_';
const MAX_BACKUP_SESSIONS = 15;

function getBackupKey(uid) {
  return `${RESEARCH_BACKUP_PREFIX}${String(uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

function readResearchBackup(uid) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getBackupKey(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => s?.id && (!s.userId || s.userId === uid)) : [];
  } catch {
    return [];
  }
}

function writeResearchBackup(uid, list) {
  if (typeof window === 'undefined') return;
  try {
    const keep = (Array.isArray(list) ? list : [])
      .filter((s) => s?.id && (!s.userId || s.userId === uid))
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
      .slice(0, MAX_BACKUP_SESSIONS);
    window.localStorage.setItem(getBackupKey(uid), JSON.stringify(keep));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeResearchSessions(localList = [], incomingList = []) {
  const map = new Map();
  const safeLocal = Array.isArray(localList) ? localList : [];
  const safeIncoming = Array.isArray(incomingList) ? incomingList : [];
  // Never wipe non-empty local state when API returns empty array
  if (safeIncoming.length === 0 && safeLocal.length > 0) return safeLocal;
  for (const s of safeIncoming) {
    if (s?.id) map.set(s.id, s);
  }
  for (const local of safeLocal) {
    if (!local?.id) continue;
    const remote = map.get(local.id);
    if (!remote) {
      // Preserve local/unsynced sessions so stale server refreshes never wipe active chats
      map.set(local.id, local);
      continue;
    }
    const localTurns = Array.isArray(local.conversation) ? local.conversation.length : 0;
    const remoteTurns = Array.isArray(remote.conversation) ? remote.conversation.length : 0;
    const localTs = new Date(local.updatedAt || local.createdAt || 0).getTime();
    const remoteTs = new Date(remote.updatedAt || remote.createdAt || 0).getTime();
    if (localTurns > remoteTurns || (localTurns === remoteTurns && localTs > remoteTs)) {
      map.set(local.id, local);
    }
  }
  return [...map.values()].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
}

const MODE_OPTIONS = [
  { id: 'auto', label: 'Auto', desc: 'Chat or research based on your question', icon: Sparkles },
  { id: 'quick', label: 'Quick Search', desc: 'Fast synthesis, limited searches', icon: Zap },
  { id: 'deep', label: 'Deep Research', desc: 'Iterative multi-source report', icon: Globe2 },
  { id: 'academic', label: 'Academic Research', desc: 'Papers, DOIs & citations', icon: GraduationCap },
];

const SOURCE_SCOPE_OPTIONS = [
  { id: 'all', label: 'All Sources' },
  { id: 'web', label: 'Web Search' },
  { id: 'academic', label: 'Academic Papers' },
  { id: 'uploaded', label: 'Uploaded Files' },
];

const TOOL_OPTIONS = [
  { id: 'auto', label: 'Create' },
  { id: 'image_search', label: 'Find images' },
  { id: 'image_generation', label: 'Generate image' },
  { id: 'charts', label: 'Chart' },
  ...Object.entries({ pdf: 'PDF', docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint' })
    .map(([format, label]) => ({ id: 'document_generation_' + format, format, label })),
];

const PIPELINE_STAGES = [
  { id: 'planning', label: 'Plan' },
  { id: 'discovering', label: 'Search' },
  { id: 'reading', label: 'Read' },
  { id: 'analyzing', label: 'Verify' },
  { id: 'synthesizing', label: 'Write' },
  { id: 'validating', label: 'Cite' },
];

function ChatReply({ message, answerProps }) {
  if (message.type === 'prompt') return (
    <div className="study-prompt-block not-prose">
      <div className="flex items-center justify-between px-4 py-2 text-xs font-semibold">
        Prompt
        <button type="button" className="rounded-md px-2 py-1 hover:bg-app-hover" onClick={async () => {
          try { await navigator.clipboard.writeText(message.content); toast.success('Prompt copied'); }
          catch { toast.error('Select the prompt to copy it manually.'); }
        }}>Copy</button>
      </div>
      <pre className="m-0 whitespace-pre-wrap break-words p-4 text-sm leading-relaxed">{message.content}</pre>
    </div>
  );
  if (message.type === 'quiz') {
    const [questions, answers] = message.content.split('---ANSWERS---');
    return <>
      <ResearchQuiz questions={questions} answers={answers} />
      {answers?.trim() && <details className="mt-4 rounded-xl border border-app-border p-3">
        <summary className="cursor-pointer font-semibold text-purple-primary">Show answers and explanations</summary>
        <ResearchAnswer text={answers} />
      </details>}
    </>;
  }
  return <ResearchAnswer text={message.content} {...answerProps} />;
}

function fitResearchMenu(menu) {
  const bounds = menu.closest('.research-home, .research-workspace').getBoundingClientRect();
  const trigger = menu.previousElementSibling.getBoundingClientRect();
  const parent = menu.offsetParent.getBoundingClientRect();
  const above = trigger.top - bounds.top - 16;
  const below = bounds.bottom - trigger.bottom - 16;
  const up = below < Math.max(menu.scrollHeight, menu.classList.contains('w-80') ? 400 : 0) && above > below;
  const left = Math.max(bounds.left + 8, Math.min(trigger.left, bounds.right - menu.offsetWidth - 8));
  Object.assign(menu.style, {
    left: (left - parent.left) + 'px',
    top: up ? 'auto' : (trigger.bottom - parent.top + 6) + 'px',
    bottom: up ? (parent.bottom - trigger.top + 6) + 'px' : 'auto',
    maxHeight: Math.max(0, up ? above : below) + 'px',
  });
}

function ResearchAnswer({ text, sources, onChoose, disabled }) {
  return String(text || '').split(/(\x60{3}chart\s*\n[\s\S]*?\x60{3})/g).map((part, index) => {
    if (index % 2) {
      try {
        const { title, labels, values } = JSON.parse(part.slice(8, -3));
        if (typeof title === 'string' && Array.isArray(labels) && Array.isArray(values) &&
          values.length && values.length <= 30 && labels.length === values.length &&
          values.every(Number.isFinite) && labels.every(l => typeof l === 'string')) {
          const bound = Math.max(...values.map(Math.abs)) || 1;
          const signed = values.some(v => v < 0);
          return <figure key={index} className="my-4 space-y-2 text-xs">
            <figcaption className="font-semibold">{title}</figcaption>
            {values.map((v, i) => <div key={i} className="grid grid-cols-[30%_1fr_auto] items-center gap-2">
              <span className="break-words">{labels[i]}</span>
              <div className="relative h-3 rounded bg-app-hover">
                <div className="absolute h-full rounded bg-indigo-500" style={{ left: (signed ? 50 + Math.min(v, 0) * 50 / bound : 0) + '%', width: Math.abs(v) * (signed ? 50 : 100) / bound + '%' }} />
              </div><span>{v.toLocaleString(undefined, { maximumSignificantDigits: 12 })}</span>
            </div>)}
          </figure>;
        }
      } catch { /* Keep malformed chart blocks readable as code. */ }
    }
    return <StudyMarkdownRenderer key={index} className="research-markdown"
      content={makeCitationsClickable(part, sources)}
      renderList={list => renderResearchList(list, sources?.length ? onChoose : undefined, disabled)} />;
  });
}

function makeCitationsClickable(md = '', sources = []) {
  const domains = new Map(sources.map(source => [Number(source.citationNumber), source.domain || source.url?.split('/')[2]]));
  return String(md || '').split(/(\x60{3}[\s\S]*?\x60{3}|\x60[^\n\x60]*\x60)/g)
    .map((part, i) => i % 2 ? part : part.replace(/(?<!\w)\[(\d{1,3})\](?!\()/g, (_, n) => {
      const domain = domains.get(Number(n))?.replace(/^www\./, '');
      const label = /^[\w.-]+$/.test(domain || '') ? domain : '\\[' + n + '\\]';
      return '[' + label + '](#cite-' + n + ')';
    })).join('');
}

function groupSessionsByDate(list = []) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - 7 * 86400000;

  const groups = { today: [], yesterday: [], week: [], older: [] };
  for (const s of list) {
    const ts = new Date(s.updatedAt || s.createdAt || 0).getTime();
    if (ts >= startOfToday) groups.today.push(s);
    else if (ts >= startOfYesterday) groups.yesterday.push(s);
    else if (ts >= startOfWeek) groups.week.push(s);
    else groups.older.push(s);
  }
  return [
    { key: 'today', label: 'TODAY', items: groups.today },
    { key: 'yesterday', label: 'YESTERDAY', items: groups.yesterday },
    { key: 'week', label: 'PREVIOUS 7 DAYS', items: groups.week },
    { key: 'older', label: 'OLDER', items: groups.older },
  ].filter((g) => g.items.length > 0);
}

export const StudyDeepResearchView = ({
  documents = [],
  workspaces = [],
  sessions: initialSessions = [],
  onRefresh,
  onAskTutorContext,
  onOpenQuizForTopic,
  onOpenFlashcardsForTopic,
  onOpenVideoFromNote,
}) => {
  const navigate = useNavigate();
  const currentUid = useAuthStore((s) => s.user?.uid || 'guest');
  const readyDocs = useMemo(() => documents.filter((d) => d.status === 'ready'), [documents]);

  const [sessions, setSessions] = useState(() => mergeResearchSessions(readResearchBackup(currentUid), initialSessions));
  const [activeId, setActiveId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('report'); // 'report' | 'activity' | 'sources'
  const [highlightedCite, setHighlightedCite] = useState(null);
  const [historySearch, setHistorySearch] = useState('');
  const [providerInfo, setProviderInfo] = useState(null);
  const [showProviders, setShowProviders] = useState(false);

  // Dynamic model catalog
  const [modelCatalog, setModelCatalog] = useState({ models: [], groups: [], imageModel: null });
  const [modelSearch, setModelSearch] = useState('');

  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModel, setSelectedModel] = useState('auto');
  const [selectedTool, setSelectedTool] = useState('auto');

  // Multimodal results in-chat
  const [imageResults, setImageResults] = useState([]);
  const [generatedImages, setGeneratedImages] = useState([]);
  const [imageLoading, setImageLoading] = useState(null);
  const imageRequest = useRef(null);
  const [greeting, setGreeting] = useState(null);
  const imageEnd = useRef(null);
  function clearImages() {
    imageRequest.current = null;
    setGreeting(null);
    setImageLoading(null);
    setGeneratedImages([]);
    setImageResults([]);
  }

  // Composer controls
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('auto');
  const [streamText, setStreamText] = useState('');
  const streamTextRef = useRef('');
  const followStream = useRef(true);
  const [chatSites, setChatSites] = useState([]);
  const [pendingChat, setPendingChat] = useState('');
  const pendingPromptRef = useRef('');
  const chatRequest = useRef(0);
  const [sourceScopes, setSourceScopes] = useState(['all']);
  const [options, setOptions] = useState({
    depth: 'standard',
    reportLength: 'detailed',
    language: 'auto',
    dateRange: 'any',
    customDateFrom: '',
    customDateTo: '',
    reportFormat: 'standard',
    outputFormat: 'auto',
    planMode: 'auto',
  });
  const [attachments, setAttachments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');

  // Composer popovers
  const menuRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(''); // '' | 'attach' | 'mode' | 'sources' | 'tools' | 'actions'
  React.useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const update = () => { if (menu.isConnected) fitResearchMenu(menu); };
    const dismiss = e => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !menu.parentElement?.contains(e.target)) setOpenMenu('');
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(menu.closest('.research-home, .research-workspace'));
    observer.observe(menu.previousElementSibling);
    observer.observe(menu);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, [openMenu, sidebarOpen]);
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploadingAtt, setUploadingAtt] = useState(false);

  // Execution & live state
  const [running, setRunning] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [liveProgress, setLiveProgress] = useState(null);
  const [discoveredPreview, setDiscoveredPreview] = useState([]);
  const [activityItems, setActivityItems] = useState([]);
  const [activityExpanded, setActivityExpanded] = useState(false);
  const [liveReport, setLiveReport] = useState('');
  const [editingPlan, setEditingPlan] = useState(null);
  const [newSubtopic, setNewSubtopic] = useState('');
  const [newQuery, setNewQuery] = useState('');

  // Generated files displayed inside chat
  const [generatedDocs, setGeneratedDocs] = useState({}); // sessionId -> [{ kind, name, url, createdAt }]
  const [exportingKind, setExportingKind] = useState('');
  const [editingMsgId, setEditingMsgId] = useState('');
  const [editingMsgText, setEditingMsgText] = useState('');
  const [previewPdfUrl, setPreviewPdfUrl] = useState('');
  const [dictating, setDictating] = useState(false);
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const dictationRef = useRef(null);

  // Rename / Delete confirm
  const [renamingId, setRenamingId] = useState('');
  const [renameText, setRenameText] = useState('');
  const [historyMenuId, setHistoryMenuId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fileInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const abortRef = useRef(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const prevUidRef = useRef(currentUid);
  useEffect(() => {
    if (prevUidRef.current !== currentUid) {
      // Strictly isolate session state when switching authenticated accounts
      prevUidRef.current = currentUid;
      chatRequest.current++;
      abortRef.current?.abort();
      abortRef.current = null;
      streamTextRef.current = '';
      pendingPromptRef.current = '';
      setPendingChat('');
      setStreamText('');
      setActiveId('');
      setSessions(mergeResearchSessions(readResearchBackup(currentUid), initialSessions));
      return;
    }
    setSessions((prev) => mergeResearchSessions(prev, initialSessions));
  }, [initialSessions, currentUid]);

  useEffect(() => {
    writeResearchBackup(currentUid, sessions);
  }, [sessions, currentUid]);

  useEffect(() => {
    studyStudioApi.getResearchProviders().then(setProviderInfo).catch(() => {});
    setLoadingModels(true);
    studyStudioApi.getResearchModels(false)
      .then((data) => {
        if (data?.models?.some((m) => m.researchEligible)) {
          setModelCatalog(data);
        } else {
          return studyStudioApi.getResearchModels(true).then(setModelCatalog);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingModels(false));
  }, []);

  const refreshModelCatalog = async () => {
    try {
      setLoadingModels(true);
      const data = await studyStudioApi.getResearchModels(true);
      setModelCatalog(data);
      const diffTxt = data.diff && (data.diff.added || data.diff.removed)
        ? ` (+${data.diff.added} new, -${data.diff.removed} deprecated)`
        : '';
      toast.success(`Loaded ${data.models?.filter(m => m.researchEligible).length || 0} eligible models${diffTxt}`);
    } catch {
      toast.error('Could not refresh model catalog');
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    let desktop;
    const onResize = () => {
      const wide = window.innerWidth >= 1024;
      if (wide !== desktop) setSidebarOpen(wide);
      desktop = wide;
    };
    onResize();
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSidebarOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleNewResearch();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const activeSession = useMemo(() => sessions.find((s) => s.id === activeId) || null, [sessions, activeId]);

  const filteredGroups = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const filtered = q ? sessions.filter((s) => `${s.title || ''} ${s.question || ''}`.toLowerCase().includes(q)) : sessions;
    return groupSessionsByDate(filtered);
  }, [sessions, historySearch]);

  const activeSources = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.sources?.length ? activeSession.sources : activeSession.externalCitations || [];
  }, [activeSession]);

  const docCitations = activeSession?.documentCitations || [];
  const timeline = activityItems.length > 0 ? activityItems : (activeSession?.activityLog || []);

  const upsertSession = (updated) => {
    if (!updated?.id) return;
    setSessions((prev) => {
      const idx = prev.findIndex((s) => s.id === updated.id);
      if (idx === -1) return [updated, ...prev];
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  };

  const handleNewResearch = () => {
    chatRequest.current++;
    streamTextRef.current = '';
    pendingPromptRef.current = '';
    setPendingChat('');
    setStreamText('');
    setMode('auto');
    clearImages();
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (window.innerWidth < 1024) setSidebarOpen(false);
    setSelectedModel('auto');
    setSourceScopes(['all']);
    setSelectedTool('auto');
    setOptions(o => ({ ...o, outputFormat: 'auto' }));
    setActiveId('');
    setActiveTab('report');
    setInput('');
    setAttachments([]);
    setSelectedDocId('');
    setEditingPlan(null);
    setLiveProgress(null);
    setDiscoveredPreview([]);
    setActivityItems([]);
    setActivityExpanded(false);
    setLiveReport('');
    setOpenMenu('');
    setRunning(false);
    setPlanning(false);
  };

  const toggleSourceScope = (id) => {
    if (id === 'all') {
      setSourceScopes(['all']);
      return;
    }
    setSourceScopes((prev) => {
      const base = prev.filter((x) => x !== 'all');
      const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
      return next.length ? next : ['all'];
    });
  };

  const handleFileAttach = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setOpenMenu('');
    try {
      setUploadingAtt(true);
      const att = await studyStudioApi.parseResearchAttachmentFile(file);
      if (att) {
        setAttachments((prev) => [...prev.slice(0, 7), att]);
        toast.success(`Attached ${att.name}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Failed to parse file');
    } finally {
      setUploadingAtt(false);
    }
  };

  const handleUrlAttach = async (e) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return;
    try {
      setUploadingAtt(true);
      const att = await studyStudioApi.parseResearchAttachmentUrl(clean);
      if (att) {
        setAttachments((prev) => [...prev.slice(0, 7), att]);
        setUrlInput('');
        setShowUrlModal(false);
        toast.success('Website URL attached');
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Invalid or blocked URL');
    } finally {
      setUploadingAtt(false);
    }
  };

  const generateDocument = async (sessionObj, kind = 'pdf') => {
    if (!sessionObj?.id || exportingKind) return;
    setActiveTab('report');
    try {
      setExportingKind(kind);
      const blob = await studyStudioApi.exportResearchArtifactBlob(sessionObj.id, kind);
      const url = URL.createObjectURL(blob);
      const fileName = `${String(sessionObj.title || 'research_report').replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_').slice(0, 60)}.${kind}`;
      setGeneratedDocs((prev) => ({
        ...prev,
        [sessionObj.id]: [
          ...(prev[sessionObj.id] || []).filter((f) => f.kind !== kind),
          { kind, name: fileName, url, createdAt: new Date().toISOString() },
        ],
      }));
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ block: 'nearest' }));
      toast.success(`${kind.toUpperCase()} ready in chat`);
    } catch (err) {
      toast.error(err?.message || `${kind.toUpperCase()} generation failed`);
    } finally {
      setExportingKind('');
    }
  };

  const startStreamRun = async (sessionId, overridePlan = null, requestedOutput = 'auto') => {
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setActiveTab('report');
    setDiscoveredPreview([]);
    setActivityItems([]);
    setActivityExpanded(true);
    setLiveReport('');
    setLiveProgress({
      stage: 'planning',
      completedStages: [],
      message: 'Starting research…',
      discoveredCount: 0,
      extractedCount: 0,
      providersUsed: [],
    });

    try {
      await studyStudioApi.runResearchStream(sessionId, {
        plan: overridePlan,
        signal: controller.signal,
        onEvent: (evt) => {
          if (controller.signal.aborted) return;
          if (evt.type === 'stage' || evt.type === 'progress') {
            setLiveProgress((prev) => ({
              ...(prev || {}),
              stage: evt.stage || prev?.stage,
              message: evt.message || prev?.message,
              completedStages: evt.completedStages || prev?.completedStages || [],
              discoveredCount: evt.discoveredCount ?? prev?.discoveredCount ?? 0,
              extractedCount: evt.extractedCount ?? prev?.extractedCount ?? 0,
              providersUsed: evt.providersUsed || prev?.providersUsed || [],
            }));
          } else if (evt.type === 'plan' && evt.plan) {
            setEditingPlan(evt.plan);
          } else if (evt.type === 'activity' && evt.activity) {
            setActivityItems((prev) => {
              const idx = prev.findIndex((a) => a.id === evt.activity.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = { ...next[idx], ...evt.activity };
                return next;
              }
              return [...prev, evt.activity].slice(-80);
            });
          } else if (evt.type === 'report_chunk' && typeof evt.chunk === 'string') {
            setLiveReport((prev) => evt.reset ? evt.chunk : prev + evt.chunk);
          } else if (evt.type === 'sources_preview' && Array.isArray(evt.recent)) {
            setDiscoveredPreview((prev) => {
              const seen = new Set(prev.map((x) => x.url));
              return [...evt.recent.filter((x) => x.url && !seen.has(x.url)), ...prev].slice(0, 10);
            });
            setLiveProgress((prev) => ({ ...(prev || {}), discoveredCount: evt.count ?? prev?.discoveredCount ?? 0 }));
          } else if (evt.type === 'notice' && evt.message) {
            toast.info(evt.message);
          } else if (evt.type === 'completed' && evt.session) {
            upsertSession(evt.session);
            setLiveProgress(evt.session.progress);
            setActivityItems(evt.session.activityLog || []);
            setActivityExpanded(false);
            setLiveReport('');
            if (evt.session.sourcesOnly) toast.info('Sources collected. No cited report available.');
            else toast.success('Research report completed');
            onRefresh?.();
            const fmt = requestedOutput !== 'auto' ? requestedOutput : evt.session.options?.outputFormat;
            if (!evt.session.sourcesOnly && ['pdf', 'docx', 'xlsx', 'pptx', 'csv'].includes(fmt)) {
              generateDocument(evt.session, fmt);
            }
          } else if (evt.type === 'cancelled') {
            toast.info('Research stopped');
          } else if (evt.type === 'error') {
            toast.error(evt.message || 'Research encountered an error');
          }
        },
      });
    } catch (err) {
      if (err?.name !== 'AbortError') toast.error(err?.message || 'Research stream failed');
    } finally {
      if (abortRef.current === controller) {
        setRunning(false);
        abortRef.current = null;
      }
      studyStudioApi.getResearchSession(sessionId).then((s) => s && upsertSession(s)).catch(() => {});
    }
  };

  const handleSubmit = async (e, message = input, category = false) => {
    e?.preventDefault?.();
    const text = message.trim();
    if (!text || running || pendingChat || planning || followUpLoading || imageLoading) return;
    setOpenMenu('');

    const salutation = text.toLowerCase().replace(/[!.,?\s]+$/g, '');
    if (/^(hi|hey|hello|hello there|good (morning|evening|afternoon)|namaste|namaskar|\u0928\u092e\u0938\u094d\u0924\u0947|\u0928\u092e\u0938\u094d\u0915\u093e\u0930)$/.test(salutation) && !attachments.length && !selectedDocId) {
      clearImages();
      setGreeting({ text, reply: /^\u0928/.test(text) ? '\u0928\u092e\u0938\u094d\u0924\u0947! \u0906\u092a \u0915\u094d\u092f\u093e \u091c\u093e\u0928\u0928\u093e \u091a\u093e\u0939\u0924\u0947 \u0939\u0948\u0902?' :
        /^nam/.test(salutation) ? 'Namaste! Aap kya jaanna chahte hain?' : 'Hi! What would you like to explore?' });
      setActiveTab('report');
      setSelectedTool('auto');
      setInput('');
      return;
    }
    const kind = category ? 'research' : studyIntent(text, selectedTool);
    const tool = category ? 'auto' : kind.startsWith('image_') ? kind : selectedTool.startsWith('image_') ? 'auto' : selectedTool;
    setGreeting(null);
    if (sourceScopes.length === 1 && sourceScopes[0] === 'uploaded' && !selectedDocId && !attachments.some(a => a.kind === 'file') && !activeSession?.documentCitations?.length) {
      toast.error('Attach a file or select a library document first.');
      return;
    }
    if (tool.startsWith('image_') && sourceScopes.length === 1 && sourceScopes[0] === 'uploaded') {
      toast.error('Choose web sources to use image tools.');
      return;
    }
    if (tool === 'image_search' || tool === 'image_generation') {
      const subject = tool === 'image_generation' ? imageSubject(text, activeSession) : text;
      if (!subject) {
        setGreeting({ text, reply: 'What should the image show? Describe the subject and any style you want.' });
        setSelectedTool('image_generation');
        setInput('');
        setActiveTab('report');
        return;
      }
      const request = { tool, text };
      imageRequest.current = request;
      setSelectedTool('auto');
      setImageLoading(request);
      setInput('');
      setActiveTab('report');
      try {
        if (tool === 'image_search') {
          const imgs = await studyStudioApi.searchResearchImages(text, { limit: 6 });
          if (imageRequest.current !== request) return;
          setImageResults(imgs);
          if (!imgs.length) toast.info('No matching open-license images found');
        } else {
          const img = await studyStudioApi.generateResearchImage(subject);
          if (imageRequest.current !== request) return;
          if (!img?.dataUrl) throw new Error('No image returned. Please retry.');
          setGeneratedImages(prev => [...prev, img].slice(-8));
          if (img.quota?.remaining === 0) toast.info('Daily image quota exhausted (10/10). Resets at midnight IST.');
        }
      } catch (err) {
        if (imageRequest.current !== request) return;
        setInput(draft => draft || text);
        toast.error(err?.response?.data?.error?.message || err?.message || 'Image request failed');
      } finally {
        if (imageRequest.current === request) setImageLoading(null);
      }
      return;
    }

    clearImages();
    const quickWeb = kind === 'research' && !/\b(?:report|deep research|research paper|detailed|pdf|pptx?|docx|xlsx|excel|spreadsheet|presentation|slides|powerpoint|word document)\b|\u092a\u0940\u0921\u0940\u090f\u092b|\u092a\u0940\u092a\u0940\u091f\u0940|\u092a\u094d\u0930\u0947\u091c\u0947\u0902\u091f\u0947\u0936\u0928|\u092a\u093e\u0935\u0930\u092a\u0949\u0907\u0902\u091f/i.test(text);
    const direct = category ? activeSession?.mode === 'chat' : mode === 'auto' && tool === 'auto' && options.outputFormat === 'auto' &&
      sourceScopes.includes('all') && !attachments.length && !selectedDocId && (kind !== 'research' || quickWeb) &&
      (!activeSession?.report || kind === 'prompt' || kind === 'quiz');
    if (direct) {
      const request = ++chatRequest.current;
      const reqId = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const remoteSessionId = activeSession?.id && !String(activeSession.id).startsWith('res_local_')
        ? activeSession.id
        : undefined;
      if (!category) setInput('');
      const controller = new AbortController();
      abortRef.current = controller;
      followStream.current = true;
      streamTextRef.current = '';
      pendingPromptRef.current = text;
      setStreamText('');
      setChatSites([]);
      setPendingChat(text);
      setSelectedTool('auto');
      setActiveTab('report');
      try {
        const session = await studyStudioApi.answerStudyChat({
          question: text,
          sessionId: remoteSessionId,
          kind: category || quickWeb ? 'web' : kind,
          selectedModel,
          requestId: reqId,
        }, (delta, reset) => {
          if (request !== chatRequest.current) return;
          streamTextRef.current = reset ? delta : streamTextRef.current + delta;
          setStreamText(streamTextRef.current);
        }, controller.signal, act => {
          if (request !== chatRequest.current) return;
          setChatSites(prev => [...prev.filter(a => a.id !== act.id), act].slice(-6));
        });
        if (!session?.id) throw new Error('No answer received. Please try again.');
        if (activeSession?.id && String(activeSession.id).startsWith('res_local_') && activeSession.id !== session.id) {
          // Promote local draft (stopped first turn) cleanly into the server-assigned session
          setSessions((prev) => prev.filter((s) => s.id !== activeSession.id));
        }
        upsertSession(session);
        if (request === chatRequest.current) {
          setActiveId(session.id);
          setActivityItems(session.activityLog || []);
          setActivityExpanded(false);
          if (followStream.current) requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ block: 'nearest' }));
        }
      } catch (err) {
        if (request === chatRequest.current && !controller.signal.aborted) {
          setInput(draft => draft || text);
          const nowIso = new Date().toISOString();
          const targetId = activeSession?.id || `res_local_${Date.now()}`;
          const prevConv = Array.isArray(activeSession?.conversation) ? activeSession.conversation : [];
          const errMsg = err?.message || 'Could not answer. Please retry.';
          const partial = streamTextRef.current.trim();
          upsertSession({
            ...(activeSession || {
              id: targetId,
              userId: currentUid,
              title: text.slice(0, 64),
              question: text,
              mode: 'chat',
              status: 'completed',
              createdAt: nowIso,
              report: '',
              sources: [],
            }),
            id: targetId,
            userId: currentUid,
            updatedAt: nowIso,
            _unsynced: true,
            conversation: [
              ...prevConv,
              { id: `${reqId}_u`, role: 'user', content: text, createdAt: nowIso, requestId: reqId },
              { id: `${reqId}_a`, role: 'assistant', type: 'chat', content: partial, status: 'failed', errorMessage: errMsg, createdAt: nowIso, requestId: reqId },
            ],
          });
          setActiveId(targetId);
          toast.error(errMsg);
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        if (request === chatRequest.current) {
          streamTextRef.current = '';
          pendingPromptRef.current = '';
          setPendingChat('');
          setStreamText('');
        }
      }
      return;
    }
    if (category) return handleFollowUp(text, 'followup', true);
    const existingFormat = existingDocumentRequest(text);
    const wantsDocument = /\b(?:pdf|pptx?|powerpoint|presentation|slides)\b|पीडीएफ|पीपीटी|प्रेजेंटेशन|पावरपॉइंट/i.test(text);
    if (existingFormat && activeSession?.status === 'completed' && !attachments.length && !selectedDocId) {
      setInput('');
      await generateDocument(activeSession, existingFormat);
      return;
    }
    // Follow-up mode on a completed session
    if (!wantsDocument && activeSession?.mode !== 'chat' && activeSession && activeSession.status === 'completed' && !attachments.length && !selectedDocId && selectedTool !== 'charts') {
      const wantsDocx = /\b(docx|word doc|word document)\b/i.test(text);
      const wantsXlsx = /\b(xlsx|excel|spreadsheet)\b/i.test(text);
      const wantsCsv = /\b(csv|dataset)\b/i.test(text);
      if (/^(export|save|download|convert|make|generate|create|give|as|pdf|docx|xlsx|pptx?|csv|word|excel|powerpoint)\b/i.test(text) && text.length < 60 && (wantsDocx || wantsXlsx || wantsCsv)) {
        const fmt = wantsDocx ? 'docx' : wantsXlsx ? 'xlsx' : 'csv';
        setInput('');
        await generateDocument(activeSession, fmt);
        return;
      }
      await handleFollowUp(text, 'followup');
      return;
    }

    try {
      setPlanning(true);
      const res = await studyStudioApi.createResearchPlan({
        question: selectedTool === 'charts' && activeSession ? text + '\nTopic: ' + activeSession.question : text,
        mode: mode === 'auto' ? 'deep' : mode,
        language: options.language,
        documentId: selectedDocId,
        workspaceId: workspaces[0]?.id || '',
        attachments,
        options: { ...options, sourceScopes, selectedModel, selectedTool },
      });
      if (!res?.session) throw new Error('Could not create research session');
      upsertSession(res.session);
      setActiveId(res.session.id);
      setActiveTab('report');
      setEditingPlan(res.plan || res.session.plan);
      setInput('');
      setAttachments([]);
      setSelectedDocId('');

      setSelectedTool('auto');
      setOptions(o => ({ ...o, outputFormat: 'auto' }));
      const shouldAutoStart = mode === 'quick' || options.planMode === 'auto';
      if (shouldAutoStart) {
        setPlanning(false);
        await startStreamRun(res.session.id, res.plan, res.session.options?.outputFormat || options.outputFormat);
      } else {
        toast.success('Research plan ready — review or click Start Research');
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Failed to plan research');
    } finally {
      setPlanning(false);
    }
  };

  const handleStop = async () => {
    if (pendingChat) {
      const prompt = (pendingPromptRef.current || pendingChat).trim();
      const partial = (streamTextRef.current || streamText || '').trim();
      chatRequest.current++;
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      if (prompt) {
        const nowIso = new Date().toISOString();
        const targetId = activeSession?.id || `res_local_${Date.now()}`;
        const prevConv = Array.isArray(activeSession?.conversation) ? activeSession.conversation : [];
        const turnKey = `stop_${Date.now()}`;
        upsertSession({
          ...(activeSession || {
            id: targetId,
            userId: currentUid,
            title: prompt.slice(0, 64),
            question: prompt,
            mode: 'chat',
            status: 'completed',
            createdAt: nowIso,
            report: '',
            sources: [],
          }),
          id: targetId,
          userId: currentUid,
          updatedAt: nowIso,
          _unsynced: true,
          conversation: [
            ...prevConv,
            { id: `${turnKey}_u`, role: 'user', content: prompt, createdAt: nowIso },
            { id: `${turnKey}_a`, role: 'assistant', type: 'chat', content: partial, status: 'stopped', createdAt: nowIso },
          ],
        });
        setActiveId(targetId);
      }
      streamTextRef.current = '';
      pendingPromptRef.current = '';
      setPendingChat('');
      setStreamText('');
      toast.info('Generation stopped — you can continue chatting below.');
      return;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (activeSession?.id) {
      await studyStudioApi.stopResearchRun(activeSession.id).catch(() => {});
    }
    setRunning(false);
  };

  const handleFollowUp = async (promptText, action = 'followup', keepDraft = false) => {
    if (!activeSession?.id) return;
    try {
      setFollowUpLoading(true);
      const res = await studyStudioApi.runResearchFollowUp(activeSession.id, { prompt: promptText, action, selectedModel, mode, sourceScopes });
      if (res?.session) {
        upsertSession(res.session);
        if (action === 'followup' && !keepDraft) setInput('');
        setActiveTab('report');
        if (res.newSourcesAdded > 0) toast.success(`Added ${res.newSourcesAdded} new source(s)`);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 120);
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Follow-up failed');
    } finally {
      setFollowUpLoading(false);
    }
  };

  const handleSaveToNotes = async () => {
    if (!activeSession?.report) return;
    try {
      await studyStudioApi.createNote({
        title: `Research: ${activeSession.title.slice(0, 65)}`,
        content: activeSession.report,
        documentId: activeSession.documentId || '',
      });
      toast.success('Saved to Smart Notes');
      onRefresh?.();
    } catch {
      toast.error('Could not save note');
    }
  };

  const handleExportMd = () => {
    if (!activeSession?.report) return;
    const refs = activeSources.length
      ? `\n\n## References\n${activeSources.map((s) => `${s.citationNumber}. [${s.title}](${s.url}) — ${s.provider || s.domain || ''}`).join('\n')}`
      : '';
    const blob = new Blob([`${activeSession.report}${refs}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeSession.title || 'research_report').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 50)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRenameSave = async (id) => {
    const clean = renameText.trim();
    if (!clean) { setRenamingId(''); return; }
    try {
      const updated = await studyStudioApi.updateResearchSession(id, { title: clean });
      if (updated) upsertSession(updated);
      setRenamingId('');
    } catch {
      toast.error('Rename failed');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await studyStudioApi.deleteResearchSession(deleteTarget.id);
      setSessions((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      if (activeId === deleteTarget.id) handleNewResearch();
      setDeleteTarget(null);
      toast.success('Research deleted');
      onRefresh?.();
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleReportClick = (e) => {
    const anchor = e.target.closest?.('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('#cite-')) {
      e.preventDefault();
      const num = Number(href.replace('#cite-', ''));
      setHighlightedCite(num);
      setActiveTab('sources');
    }
  };

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) || MODE_OPTIONS[1];
  const sourceLabel = sourceScopes.includes('all') ? 'Sources' : sourceScopes.length > 1 ? `${sourceScopes.length} sources` : SOURCE_SCOPE_OPTIONS.find(o => sourceScopes.includes(o.id))?.label || 'Sources';
  const activeProvidersCount = providerInfo?.providers?.filter((p) => p.available).length || 0;
  const liveSites = running ? [...new Map([...timeline, ...discoveredPreview]
    .filter(site => /^https?:\/\//i.test(site.url))
    .map(site => [site.url, site])).values()].slice(-12) : [];
  const sessionFiles = activeSession ? (generatedDocs[activeSession.id] || []) : [];
  const answerProps = {
    sources: activeSources,
    onChoose: sourceScopes.length === 1 && sourceScopes[0] === 'uploaded' ? undefined :
      choice => handleSubmit(null, 'Research the best ' + choice, true),
    disabled: Boolean(pendingChat || followUpLoading || running || planning || imageLoading),
  };

  const imageMode = selectedTool === 'image_generation';
  const imageModel = modelCatalog.imageModel?.modelId?.split('/').pop();
  const modelLabel = imageMode ? imageModel || 'Image model' : selectedModel === 'auto' ? 'Auto Model'
    : modelCatalog.models?.find(m => m.id === selectedModel)?.label || selectedModel;
  const modelQuery = modelSearch.trim().toLowerCase();
  const matchingModels = (modelCatalog.models || []).filter(m => m.researchEligible &&
    [m.provider, m.label, m.modelId].join(' ').toLowerCase().includes(modelQuery));
  function trackReading(e) {
    const pane = e.currentTarget;
    followStream.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 70;
  }
  React.useLayoutEffect(() => {
    if (streamText && followStream.current) imageEnd.current?.scrollIntoView({ block: 'end' });
  }, [streamText]);

  const imagePanel = pendingChat ? (
    <div className="mx-auto max-w-4xl space-y-4" ref={imageEnd}>
      <p className="research-question">{pendingChat}</p>
      {chatSites.length > 0 && <div className="flex flex-wrap gap-2 text-xs text-app-muted" role="status">
        {chatSites.filter(a => /^https?:\/\//i.test(a.url)).map(a => <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-app-border px-2 py-1"><Globe2 size={13}/>{a.url.split('/')[2]}</a>)}
      </div>}
      {streamText ? <div className="study-chat-answer" aria-busy="true"><StudyMarkdownRenderer className="research-markdown" content={streamText} renderList={list => renderResearchList(list)} /></div> :
        <div role="status" className="flex items-center gap-2 text-sm text-app-muted"><DeepResearchLogo animated size={22} /> {chatSites.at(-1)?.label || 'Thinking…'}</div>}
    </div>
  ) : greeting ? (
    <div className="mx-auto max-w-4xl space-y-4" role="status" ref={imageEnd}>
      {editingMsgId === '__greeting__' ? (
        <div className="ml-auto w-full max-w-md rounded-xl border border-indigo-500/40 bg-app-card dark:bg-[#161D31] px-3 py-2 space-y-1.5">
          <textarea
            autoFocus
            rows={1}
            value={editingMsgText}
            onChange={(e) => setEditingMsgText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const updated = editingMsgText.trim();
                if (!updated) return;
                setEditingMsgId('');
                setEditingMsgText('');
                handleSubmit(null, updated);
              }
            }}
            className="w-full resize-none bg-transparent text-[13.5px] leading-snug text-app-text focus:outline-none"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => { setEditingMsgId(''); setEditingMsgText(''); }}
              className="px-2.5 h-6 rounded-md border border-app-border text-[11px] font-medium text-app-muted hover:text-app-text cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!editingMsgText.trim() || Boolean(pendingChat)}
              onClick={async () => {
                const updated = editingMsgText.trim();
                setEditingMsgId('');
                setEditingMsgText('');
                if (!updated) return;
                await handleSubmit(null, updated);
              }}
              className="px-2.5 h-6 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-medium disabled:opacity-40 cursor-pointer"
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        <div className="group flex items-center justify-end gap-1">
          <button
            type="button"
            title="Edit message"
            aria-label="Edit message"
            onClick={() => { setEditingMsgId('__greeting__'); setEditingMsgText(greeting.text || ''); }}
            className="p-1 rounded-md text-app-muted hover:text-app-text hover:bg-app-hover opacity-45 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
          >
            <Pencil className="w-3 h-3" />
          </button>
          <div className="max-w-[75%] rounded-2xl bg-app-card text-app-text border border-app-border px-4 py-2 text-[15px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            {greeting.text}
          </div>
        </div>
      )}
      <p className="text-sm text-app-text">{greeting.reply}</p><StudyCopyButton text={greeting.reply} />
    </div>
  ) : (imageLoading || generatedImages.length > 0 || imageResults.length > 0) && (
              <section className="research-images w-full max-w-4xl mx-auto space-y-4" aria-label="Image responses">
                {generatedImages.length > 0 && (
                  <div className="space-y-1.5">
                    {generatedImages.map(img => (
                      <div key={img.id} className="space-y-3 pb-4">
                        <p className="research-question">{img.prompt}</p>
                        <figure className="research-result">
                          <img src={img.dataUrl} alt={img.prompt} className="w-full object-contain rounded-xl" />
                          <figcaption className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-app-muted">
                            <span>{img.model?.split('/').pop() || 'Generated image'}</span>
                            <a href={img.dataUrl} download={img.id + (img.dataUrl.startsWith('data:image/png') ? '.png' : '.jpg')} className="inline-flex items-center gap-1 text-purple-primary"><Download size={15} /> Download</a>
                          </figcaption>
                        </figure>
                      </div>
                    ))}
                  </div>
                )}
                {imageResults.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-app-muted">Retrieved Photographs (Open-License)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {imageResults.map((img, i) => (
                        <a key={i} href={img.originalUrl || img.url} target="_blank" rel="noreferrer" className="rounded-xl border border-app-border bg-app-bg/50 overflow-hidden hover:border-purple-primary/50">
                          <img src={img.thumbnail || img.url} alt={img.title} className="w-full h-32 object-cover" />
                          <div className="p-1.5 text-[10px]">
                            <div className="truncate font-medium text-app-text">{img.title}</div>
                            <div className="truncate text-app-muted">{img.source} • {img.license}</div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {imageLoading && (
                  <div role="status" className="space-y-3">
                    <p className="research-question">{imageLoading.text}</p>
                    <div className="research-image-pending">
                      <DeepResearchLogo size={44} animated />
                      {imageLoading.tool === 'image_generation' ? 'Generating your image…' : 'Searching for images…'}
                    </div>
                  </div>
                )}
                {generatedImages.at(-1)?.quota && <p className="text-xs text-app-muted">{generatedImages.at(-1).quota.remaining} of 10 images remaining today · Resets at midnight IST</p>}
                <div ref={imageEnd} />
              </section>
            );

  React.useLayoutEffect(() => {
    const field = textareaRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 'px';
  }, [input, activeId, Boolean(imagePanel)]);

  React.useLayoutEffect(() => {
    if (!imageEnd.current) return;
    imageEnd.current.scrollIntoView({ block: 'nearest' });
    textareaRef.current?.focus({ preventScroll: true });
  }, [imageLoading, generatedImages, imageResults, greeting, pendingChat]);

  const composerEl = (isCentered) => (
    <form
      onSubmit={handleSubmit}
      className={`relative w-full rounded-2xl border border-app-border bg-app-card shadow-sm transition-colors focus-within:border-indigo-500/50 ${
        isCentered ? 'research-prompt p-3 sm:p-4' : 'max-w-4xl mx-auto p-2.5 sm:p-3'
      }`}
    >
      {(planning || followUpLoading) && <div role="status" className="mb-2 flex items-center gap-2 text-xs text-app-muted"><DeepResearchLogo animated size={22} />{planning ? 'Planning research…' : 'Reviewing the evidence…'}</div>}
      {/* Compact Inline Voice Mode Bar (keeps chat, activity, diagrams & scrolling visible) */}
      <DeepResearchVoiceModal
        open={voiceModeOpen}
        onClose={() => setVoiceModeOpen(false)}
        language={options.language}
        onAskVoice={async (spoken) => {
          setPendingChat(spoken);
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
          try {
            if (activeSession?.id && activeSession.status === 'completed') {
              setFollowUpLoading(true);
              const res = await studyStudioApi.runResearchFollowUp(activeSession.id, {
                prompt: spoken,
                action: 'followup',
                selectedModel,
                mode,
                sourceScopes,
              });
              if (res?.session) upsertSession(res.session);
              setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
              return res?.message?.content || '';
            }
            const planned = await studyStudioApi.createResearchPlan({
              question: spoken,
              mode: mode === 'chat' || mode === 'auto' ? 'quick' : mode,
              language: options.language,
              options: { ...options, sourceScopes, selectedModel, planMode: 'auto' },
            });
            if (!planned?.session?.id) return '';
            upsertSession(planned.session);
            setActiveId(planned.session.id);
            let finalAnswer = '';
            await studyStudioApi.runResearchStream(planned.session.id, {
              plan: planned.plan,
              onEvent: (evt) => {
                if (evt.type === 'completed' && evt.session) {
                  upsertSession(evt.session);
                  finalAnswer = evt.session.report || '';
                }
              },
            });
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
            return finalAnswer;
          } finally {
            setPendingChat('');
            setFollowUpLoading(false);
          }
        }}
      />
      {/* Attachment chips */}
      {(attachments.length > 0 || selectedDocId) && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedDocId && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[11px] font-medium">
              <FileText className="w-3 h-3" />
              {readyDocs.find((d) => d.id === selectedDocId)?.title || 'Library PDF'}
              <button type="button" onClick={() => setSelectedDocId('')} className="cursor-pointer"><X className="w-3 h-3" /></button>
            </span>
          )}
          {attachments.map((att) => (
            <span key={att.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-primary/10 text-purple-primary text-[11px] font-medium max-w-[220px]">
              {att.kind === 'url' ? <Link2 className="w-3 h-3 shrink-0" /> : <FileText className="w-3 h-3 shrink-0" />}
              <span className="truncate">{att.name}</span>
              <button type="button" onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))} className="cursor-pointer shrink-0"><X className="w-3 h-3" /></button>
            </span>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={isCentered ? 2 : 1}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            handleSubmit();
          }
        }}
        placeholder={
          selectedTool === 'image_generation'
            ? 'Describe the image you want to generate...'
            : selectedTool === 'image_search'
              ? 'Search real photographs, diagrams, or illustrations...'
              : activeSession?.mode === 'chat' ? 'Message SkillVerse…' : activeSession?.status === 'completed'
                ? 'Ask a follow-up, expand findings, or request a PDF/DOCX/XLSX/PPTX...'
                : 'Ask a question or enter a topic'
        }
        className="w-full resize-none bg-transparent text-sm text-app-text placeholder:text-app-muted focus:outline-none max-h-40 px-1"
      />

      <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleFileAttach} />

      <div className="research-controls flex items-center justify-between gap-2 pt-2.5 mt-1 border-t border-app-border/60">
        <div className="flex flex-wrap items-center gap-1.5 relative">
          {/* ATTACHMENTS */}
          <div className="relative">
            <button
              type="button"
              disabled={uploadingAtt}
              aria-label="Attachment" aria-expanded={openMenu === 'attach'} onClick={() => setOpenMenu((m) => (m === 'attach' ? '' : 'attach'))}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-app-border bg-app-bg/50 text-[11px] font-medium text-app-text hover:bg-app-hover cursor-pointer"
            >
              {uploadingAtt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
              <span>Attachment</span>
            </button>
            {openMenu === 'attach' && (
              <div ref={menuRef} className={`research-menu absolute w-52 rounded-xl border border-app-border bg-app-card shadow-xl py-1 z-40 text-xs`}>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><FileText className="w-3.5 h-3.5 text-purple-primary" /> Upload PDF / DOCX / TXT</button>
                <button type="button" onClick={() => { setOpenMenu(''); setShowUrlModal(true); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Link2 className="w-3.5 h-3.5 text-indigo-500" /> Add Website URL</button>
                {readyDocs.length > 0 && (
                  <div className="border-t border-app-border mt-1 pt-1 px-2">
                    <div className="text-[10px] text-app-muted px-1 mb-1">Library PDFs</div>
                    <div className="max-h-28 overflow-y-auto space-y-0.5">
                      {readyDocs.map((d) => (
                        <button key={d.id} type="button" onClick={() => { setSelectedDocId(d.id); setOpenMenu(''); }} className="w-full px-2 py-1 text-left rounded hover:bg-app-hover text-[11px] truncate text-app-text cursor-pointer">{d.title}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* MODEL SELECTOR (Dynamic Gemini / Groq / OpenRouter) */}
          <div className="relative">
            <button
              type="button"
              aria-label="Model" aria-expanded={openMenu === 'model'} onClick={() => { setModelSearch(''); setOpenMenu((m) => (m === 'model' ? '' : 'model')); }}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-app-border bg-app-bg/50 text-[11px] font-medium text-app-text hover:bg-app-hover cursor-pointer max-w-[140px]"
            >
              <Cpu className="w-3.5 h-3.5 text-purple-primary shrink-0" />
              <span className="truncate" title={modelLabel}>{modelLabel}</span>
              <ChevronDown className="w-3 h-3 text-app-muted shrink-0" />
            </button>
            {openMenu === 'model' && imageMode && (
              <div ref={menuRef} className="research-menu absolute w-60 rounded-xl border border-app-border bg-app-card p-3 shadow-xl z-40 text-xs">
                <strong>{imageModel || 'Image generation'}</strong>
                <p className="mt-1 text-app-muted">Cloudflare Workers AI · {modelCatalog.imageModel?.configured ? 'Configured' : 'Unavailable'}</p>
                <button type="button" className="mt-3 text-purple-primary" onClick={() => { setSelectedTool('auto'); setOptions(o => ({ ...o, outputFormat: 'auto' })); }}>Switch to research models</button>
              </div>
            )}
            {openMenu === 'model' && !imageMode && (
              <div ref={menuRef} className={`research-menu research-model-menu absolute w-80 rounded-xl border border-app-border bg-app-card shadow-xl p-2.5 z-40 text-xs space-y-2`}>
                <div className="flex items-center gap-1.5">
                  <input
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Search models..."
                    className="min-w-0 flex-1 h-7 px-2 rounded-lg border border-app-border bg-app-bg/60 text-[11px] text-app-text"
                  />

                  <button type="button" onClick={refreshModelCatalog} disabled={loadingModels} title="Refresh models" className="h-7 w-7 rounded-lg border border-app-border flex items-center justify-center hover:bg-app-hover cursor-pointer">
                    <RefreshCw className={`w-3 h-3 ${loadingModels ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedModel('auto'); setOpenMenu(''); }}
                  className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-app-hover cursor-pointer ${selectedModel === 'auto' ? 'bg-purple-primary/10 text-purple-primary font-semibold' : 'text-app-text'}`}
                >
                  <span>Auto · Free tier</span>
                  {selectedModel === 'auto' && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="max-h-56 overflow-y-auto space-y-2">
                  {!matchingModels.length && <p role="status" className="p-2 text-app-muted">{loadingModels ? 'Loading models…' : modelQuery ? 'No matching models' : 'No eligible models. Refresh or check provider access.'}</p>}
                  {(modelCatalog.groups || []).filter((g) => g.configured).map((group) => {
                    const list = matchingModels.filter(m => m.provider === group.id);
                    if (!list.length) return null;
                    return (
                      <div key={group.id} className="space-y-0.5">
                        <div className="px-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-app-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${group.accessStatus === 'ready' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            {group.label} ({list.length})
                          </span>
                        </div>
                        {list.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => { setSelectedModel(m.id); setOpenMenu(''); }}
                            className={`w-full px-2 py-1.5 rounded-lg text-left hover:bg-app-hover cursor-pointer ${selectedModel === m.id ? 'bg-purple-primary/10' : ''}`}
                          >
                            <span className="flex items-center justify-between gap-2 text-xs text-app-text">
                              <span className="break-words min-w-0">{m.label || m.modelId}</span>
                              {selectedModel === m.id && <Check size={15} className="shrink-0 text-purple-primary" />}
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RESEARCH MODE */}
          {(
            <div className="relative">
              <button
                type="button"
                aria-label="Research" aria-expanded={openMenu === 'mode'} onClick={() => setOpenMenu((m) => (m === 'mode' ? '' : 'mode'))}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-purple-primary/35 bg-purple-primary/10 text-[11px] font-medium text-app-text hover:bg-purple-primary/15 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-purple-primary" />

                <span>{activeModeMeta.label}</span>
                <ChevronDown className="w-3 h-3 text-app-muted" />
              </button>
              {openMenu === 'mode' && (
                <div ref={menuRef} className={`research-menu absolute w-60 rounded-xl border border-app-border bg-app-card shadow-xl py-1 z-40 text-xs`}>
                  {MODE_OPTIONS.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => { setMode(m.id); setOpenMenu(''); }}
                        className="w-full px-3 py-2 flex items-start gap-2.5 hover:bg-app-hover text-left cursor-pointer"
                      >
                        <Icon className="w-4 h-4 text-purple-primary mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-app-text flex items-center justify-between">
                            {m.label}
                            {mode === m.id && <Check className="w-3.5 h-3.5 text-purple-primary" />}
                          </div>
                          <div className="text-[10px] text-app-muted">{m.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SOURCES MULTI-SELECT */}
          {(
            <div className="relative">
              <button
                type="button"
                aria-label="Sources" aria-expanded={openMenu === 'sources'} onClick={() => setOpenMenu((m) => (m === 'sources' ? '' : 'sources'))}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-app-border bg-app-bg/50 text-[11px] font-medium text-app-text hover:bg-app-hover cursor-pointer"
              >
                <Globe2 className="w-3.5 h-3.5 text-app-muted" />
                <span>{sourceLabel}</span>
                <ChevronDown className="w-3 h-3 text-app-muted" />
              </button>
              {openMenu === 'sources' && (
                <div ref={menuRef} className={`research-menu absolute w-56 rounded-xl border border-app-border bg-app-card shadow-xl p-1.5 z-40 text-xs space-y-0.5`}>
                  {SOURCE_SCOPE_OPTIONS.map((opt) => {
                    const checked = sourceScopes.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleSourceScope(opt.id)}
                        className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-app-hover text-app-text cursor-pointer"
                      >
                        <span>{opt.label}</span>
                        {checked && <Check className="w-3.5 h-3.5 text-purple-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CREATE */}
          <div className="relative">
            <button
              type="button"
              aria-label="Create" aria-expanded={openMenu === 'tools'} onClick={() => setOpenMenu((m) => (m === 'tools' ? '' : 'tools'))}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-app-border bg-app-bg/50 text-[11px] font-medium text-app-text hover:bg-app-hover cursor-pointer"
            >
              {selectedTool === 'image_generation' ? <Wand2 className="w-3.5 h-3.5 text-purple-primary" /> : selectedTool === 'image_search' ? <ImageIcon className="w-3.5 h-3.5 text-purple-primary" /> : <Wrench className="w-3.5 h-3.5 text-app-muted" />}
              <span>{TOOL_OPTIONS.find(t => t.id === selectedTool)?.label || 'Create'}</span>
              <ChevronDown className="w-3 h-3 text-app-muted" />
            </button>
            {openMenu === 'tools' && (
              <div ref={menuRef} className={`research-menu absolute w-60 rounded-xl border border-app-border bg-app-card shadow-xl p-1.5 z-40 text-xs max-h-64 overflow-y-auto space-y-0.5`}>
                {TOOL_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setOpenMenu('');
                      if (t.format && (activeSession?.report || (activeSession?.mode === 'chat' && ['pdf', 'pptx'].includes(t.format))) && !input.trim()) { generateDocument(activeSession, t.format); return; }
                      setSelectedTool(t.id);
                      setOptions(o => ({ ...o, outputFormat: t.format || 'auto' })); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-app-hover text-app-text cursor-pointer ${selectedTool === t.id ? 'bg-purple-primary/10 font-semibold text-purple-primary' : ''}`}
                  >
                    <span>{t.label}</span>
                    {selectedTool === t.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* SUBMIT / STOP + DICTATION + VOICE MODE */}
        <div className="flex items-center gap-1.5">
          {!running && !pendingChat && !voiceModeOpen && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (dictating) {
                    try { dictationRef.current?.stop?.(); } catch {}
                    dictationRef.current = null;
                    setDictating(false);
                    return;
                  }
                  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
                  if (!SR) { toast.error('Microphone dictation is not supported in this browser.'); return; }
                  const rec = new SR();
                  rec.lang = options.language === 'hindi' ? 'hi-IN' : options.language === 'marathi' ? 'mr-IN' : 'en-IN';
                  rec.interimResults = false;
                  rec.continuous = false;
                  rec.onresult = (ev) => {
                    const text = ev.results?.[0]?.[0]?.transcript || '';
                    if (text) setInput((prev) => `${prev ? `${prev} ` : ''}${text}`);
                  };
                  rec.onerror = () => { setDictating(false); dictationRef.current = null; };
                  rec.onend = () => { setDictating(false); dictationRef.current = null; };
                  dictationRef.current = rec;
                  setDictating(true);
                  try { rec.start(); } catch { setDictating(false); }
                }}
                aria-label={dictating ? 'Stop dictation' : 'Dictate prompt'}
                title={dictating ? 'Stop dictation' : 'Dictate prompt'}
                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${dictating ? 'bg-rose-500/15 border-rose-500/40 text-rose-500' : 'border-app-border text-app-muted hover:text-app-text hover:bg-app-hover'}`}
              >
                {dictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (dictating) {
                    try { dictationRef.current?.stop?.(); } catch {}
                    dictationRef.current = null;
                    setDictating(false);
                  }
                  setVoiceModeOpen(true);
                }}
                aria-label="Open Deep Research Voice Mode"
                title="Voice Mode"
                className="w-8 h-8 rounded-full border border-app-border text-app-muted hover:text-purple-primary hover:bg-app-hover flex items-center justify-center transition-colors cursor-pointer"
              >
                <AudioLines className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {running || pendingChat ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || Boolean(pendingChat) || planning || followUpLoading || imageLoading || uploadingAtt}
              aria-label="Send" title="Send"
              className="w-9 h-9 rounded-full bg-purple-primary hover:opacity-90 disabled:opacity-35 text-white flex items-center justify-center transition-opacity cursor-pointer shadow-sm"
            >
              {planning || followUpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
    </form>
  );

  return (
    <div className="relative flex research-workspace flex-1 min-h-0 w-full overflow-hidden rounded-2xl border border-app-border bg-app-bg">
      {/* ─── COLLAPSIBLE LEFT SIDEBAR (DATE-WISE HISTORY) ─────────────── */}
      <aside
        className={`${
          sidebarOpen ? 'w-[clamp(15rem,20vw,18rem)] translate-x-0' : 'w-0 -translate-x-full'
        } shrink-0 border-r border-app-border bg-app-sidebar transition-all duration-200 flex flex-col overflow-hidden z-20 max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:shadow-xl`}
      >
        <div className="p-2.5 space-y-2 min-w-[15rem]">
          <button
            type="button"
            onClick={handleNewResearch}
            className="research-new w-full flex items-center justify-between h-10 px-3 rounded-xl text-[13px] font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-app-muted" />
              New chat
            </span>
            <kbd className="text-[9.5px] text-app-muted/70 font-mono">Ctrl+N</kbd>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-app-muted/70 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search chats…"
              className="w-full h-8 pl-8 pr-11 rounded-lg border border-app-border/60 bg-transparent text-[12px] text-app-text placeholder:text-app-muted/70 focus:outline-none focus:border-app-border"
            />
            <kbd className="text-[9px] text-app-muted/60 font-mono absolute right-2 top-1/2 -translate-y-1/2">Ctrl+K</kbd>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 pb-2 space-y-2.5 min-w-[15rem]">
          {filteredGroups.length === 0 ? (
            <div className="px-3 py-10 text-center text-[11px] text-app-muted">
              {historySearch ? 'No matching chats' : 'No saved chats yet'}
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.key} className="space-y-0.5">
                <div className="px-2.5 pt-2 pb-1 text-[10.5px] font-medium tracking-[0.04em] text-app-muted/55">
                  {group.label}
                </div>
                {group.items.map((s) => {
                  const isSelected = activeSession?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        if (renamingId === s.id) return;
                        if (running || pendingChat || planning || followUpLoading) return toast.info('Finish or stop the current research first.');
                        setInput('');
                        setAttachments([]);
                        setSelectedDocId('');
                        clearImages();
                        setActiveId(s.id);
                        setSourceScopes(s.options?.sourceScopes || ['all']);
                        setMode('auto');
                        setSelectedModel('auto');
                        setSelectedTool('auto');
                        setOptions(o => ({ ...o, outputFormat: 'auto' }));
                        setActiveTab('report');
                        setEditingPlan(s.plan || null);
                        setLiveProgress(s.progress || null);
                        setActivityItems(s.activityLog || []);
                        setActivityExpanded(false);
                        setLiveReport('');
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                      className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-slate-200/75 dark:bg-white/[0.08] text-slate-950 dark:text-white font-medium'
                          : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {s.mode === 'academic' ? (
                          <GraduationCap className="w-3.5 h-3.5 shrink-0 stroke-[1.6] text-app-muted/55" />
                        ) : s.mode === 'deep' ? (
                          <Search className="w-3.5 h-3.5 shrink-0 stroke-[1.6] text-app-muted/55" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 shrink-0 stroke-[1.6] text-app-muted/55" />
                        )}
                        {renamingId === s.id ? (
                          <div className="flex items-center gap-1 flex-1" onClick={(e) => e.stopPropagation()}>
                            <input
                              autoFocus
                              value={renameText}
                              onChange={(e) => setRenameText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRenameSave(s.id);
                                if (e.key === 'Escape') setRenamingId('');
                              }}
                              className="w-full h-6 px-1.5 text-xs rounded border border-indigo-500/60 bg-app-card text-app-text focus:outline-none"
                            />
                            <button type="button" onClick={() => handleRenameSave(s.id)} className="text-emerald-500 cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
                          </div>
                        ) : (
                          <span className="text-[13px] font-normal leading-5 tracking-[-0.005em] truncate">{s.title || s.question}</span>
                        )}
                      </div>
                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Options"
                          aria-label="Chat options"
                          onClick={() => setHistoryMenuId((id) => (id === s.id ? '' : s.id))}
                          className={`p-1 rounded-md text-app-muted hover:text-app-text hover:bg-app-card cursor-pointer transition-opacity ${historyMenuId === s.id || isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>
                        {historyMenuId === s.id && (
                          <div
                            onMouseLeave={() => setHistoryMenuId('')}
                            className="absolute right-0 top-full mt-1 w-32 rounded-xl border border-app-border bg-app-card shadow-xl py-1 z-40 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => { setHistoryMenuId(''); setRenamingId(s.id); setRenameText(s.title || s.question || ''); }}
                              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"
                            >
                              <Pencil className="w-3 h-3 text-app-muted" /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => { setHistoryMenuId(''); setDeleteTarget(s); }}
                              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer: Provider Status + Collapse button */}
        <div className="p-2.5 border-t border-app-border min-w-[16rem] space-y-1.5">
          {showProviders && providerInfo && (
            <div className="p-2 rounded-xl border border-app-border bg-app-card max-h-40 overflow-y-auto space-y-1 text-[10px]">
              {providerInfo.providers.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <span className="text-app-text truncate">{p.label}</span>
                  <span className={p.available ? 'text-emerald-500' : 'text-app-muted'}>{p.available ? 'Ready' : p.optional ? 'No key' : 'Paused'}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => setShowProviders((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] text-app-muted hover:text-app-text cursor-pointer"
            >
              <span className={`w-2 h-2 rounded-full ${activeProvidersCount > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span>{activeProvidersCount || '—'} Sources Ready</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Collapse sidebar"
              className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── MAIN AREA ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Compact Header */}
        <header className={`${!activeSession && sidebarOpen ? "hidden" : "flex"} h-12 px-3 sm:px-4 border-b border-app-border items-center justify-between gap-2 shrink-0`}>
          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <button type="button" onClick={() => setSidebarOpen(true)} title="Open history" className="p-1.5 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover cursor-pointer">
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <DeepResearchLogo size={20} animated={running} />
            <h1 className="text-sm font-semibold text-app-text truncate">
              {activeSession ? activeSession.title : 'Deep Research Studio'}
            </h1>
            {activeSession && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-primary/10 text-purple-primary capitalize shrink-0">
                {activeSession.mode || 'deep'}
              </span>
            )}
          </div>

          {activeSession && (activeSession.mode !== 'chat' || activeSources.length > 0) && (
            <div className="flex items-center gap-2 shrink-0">
              {/* Clean Segmented Tabs */}
              <div className="hidden sm:inline-flex items-center rounded-xl border border-app-border/80 p-0.5 bg-app-bg/60 dark:bg-[#0D1224] text-[11px]">
                <button type="button" onClick={() => setActiveTab('report')} className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${activeTab === 'report' ? 'bg-slate-900 text-white dark:bg-white/12 dark:text-white shadow-sm' : 'text-app-muted hover:text-app-text'}`}>Report</button>
                <button type="button" onClick={() => setActiveTab('activity')} className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${activeTab === 'activity' ? 'bg-slate-900 text-white dark:bg-white/12 dark:text-white shadow-sm' : 'text-app-muted hover:text-app-text'}`}>Activity <span className="opacity-65">{timeline.length}</span></button>
                <button type="button" onClick={() => setActiveTab('sources')} className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${activeTab === 'sources' ? 'bg-slate-900 text-white dark:bg-white/12 dark:text-white shadow-sm' : 'text-app-muted hover:text-app-text'}`}>Sources <span className="opacity-65">{activeSources.length + docCitations.length}</span></button>
              </div>

              {activeSession.report && !running && (
                <div className="relative">
                  <button
                    type="button"
                    title="Report actions & exports"
                    onClick={() => setOpenMenu((m) => (m === 'actions' ? '' : 'actions'))}
                    className="h-8 w-8 rounded-xl border border-app-border/80 flex items-center justify-center text-app-muted hover:text-app-text hover:bg-app-hover cursor-pointer transition-colors"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {openMenu === 'actions' && (
                    <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-app-border bg-app-card shadow-xl py-1 z-40 text-xs">
                      <button type="button" onClick={() => { setOpenMenu(''); handleFollowUp('', 'expand'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Expand report</button>
                      <button type="button" onClick={() => { setOpenMenu(''); handleFollowUp('', 'simplify'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Zap className="w-3.5 h-3.5 text-amber-400" /> Simplify</button>
                      <button type="button" onClick={() => { setOpenMenu(''); handleFollowUp(activeSession.question, 'add_sources'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Search className="w-3.5 h-3.5 text-emerald-400" /> Find more sources</button>
                      <button type="button" onClick={() => { setOpenMenu(''); startStreamRun(activeSession.id, activeSession.plan); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /> Regenerate</button>
                      <div className="my-1 border-t border-app-border" />
                      <button type="button" onClick={() => { setOpenMenu(''); generateDocument(activeSession, 'pdf'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Download className="w-3.5 h-3.5" /> Export PDF</button>
                      <button type="button" onClick={() => { setOpenMenu(''); generateDocument(activeSession, 'docx'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><FileText className="w-3.5 h-3.5" /> Export DOCX</button>
                      <button type="button" onClick={() => { setOpenMenu(''); generateDocument(activeSession, 'xlsx'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><FileText className="w-3.5 h-3.5" /> Export XLSX</button>
                      <button type="button" onClick={() => { setOpenMenu(''); generateDocument(activeSession, 'pptx'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><FileText className="w-3.5 h-3.5" /> Export PPTX</button>
                      <button type="button" onClick={() => { setOpenMenu(''); generateDocument(activeSession, 'csv'); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><FileText className="w-3.5 h-3.5" /> Export CSV</button>
                      <button type="button" onClick={() => { setOpenMenu(''); handleExportMd(); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Download className="w-3.5 h-3.5" /> Export Markdown</button>
                      <div className="my-1 border-t border-app-border" />
                      <button type="button" onClick={() => { setOpenMenu(''); handleSaveToNotes(); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><StickyNote className="w-3.5 h-3.5" /> Save to Smart Notes</button>
                      <button type="button" onClick={() => { setOpenMenu(''); onOpenVideoFromNote?.({ title: activeSession.title, content: activeSession.report }); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><PlaySquare className="w-3.5 h-3.5" /> AI Video Teacher</button>
                      <button type="button" onClick={() => { setOpenMenu(''); onOpenQuizForTopic?.(activeSession.title); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Sparkles className="w-3.5 h-3.5" /> Generate Quiz</button>
                      <button type="button" onClick={() => { setOpenMenu(''); onOpenFlashcardsForTopic?.({ topic: activeSession.title }); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Layers className="w-3.5 h-3.5" /> Flashcards</button>
                      <button type="button" onClick={() => { setOpenMenu(''); onAskTutorContext?.({ contextType: 'research', question: `Discuss: ${activeSession.title}`, contextPayload: { report: activeSession.report?.slice(0, 1200) } }); }} className="w-full px-3 py-2 flex items-center gap-2 hover:bg-app-hover text-app-text cursor-pointer"><Bot className="w-3.5 h-3.5" /> Ask Skillio</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Centered Initial State (Matches Reference Image) */}
        {!activeSession && imagePanel ? (
          <>
            <div onScroll={trackReading} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">{imagePanel}</div>
            <div className="research-dock p-2 border-t border-app-border shrink-0">{composerEl(false)}</div>
          </>
        ) : !activeSession ? (
          <div className="research-home flex-1 flex flex-col items-center overflow-y-auto">
            <div className="flex flex-col items-center text-center mb-5 space-y-1.5">
              <svg className={`research-mark ${planning || imageLoading ? "research-thinking" : ""}`} viewBox="0 0 160 120" aria-hidden="true">
                <defs><linearGradient id="research-orbit"><stop stopColor="#be74ff"/><stop offset=".5" stopColor="#79edff"/><stop offset="1" stopColor="#8784ff"/></linearGradient></defs>
                {[-30,30,90].map(angle => <ellipse key={angle} cx="80" cy="60" rx="54" ry="21" transform={`rotate(${angle} 80 60)`} stroke="url(#research-orbit)" strokeWidth="2.7" fill="none"/>)}
                <text x="80" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">AI</text>
              </svg>
              <h2 className="text-2xl sm:text-3xl font-bold text-app-text tracking-tight">
                <span className="sm:hidden">What would you like to explore?</span>
                <span className="hidden sm:inline">Deep Research <span className="text-purple-primary">Studio</span></span>
              </h2>
              <p className="hidden sm:block text-sm text-app-muted">
                Ask a question, create a quiz, or research a topic.
              </p>
            </div>

            {composerEl(true)}

          </div>
        ) : (
          <>
            {/* Mobile tabs */}
            <div className={activeSession.mode === 'chat' && !activeSources.length ? 'hidden' : 'sm:hidden flex border-b border-app-border text-xs'}>
              <button type="button" onClick={() => setActiveTab('report')} className={`flex-1 py-2 font-medium ${activeTab === 'report' ? 'border-b-2 border-purple-primary text-purple-primary' : 'text-app-muted'}`}>Report</button>
              <button type="button" onClick={() => setActiveTab('activity')} className={`flex-1 py-2 font-medium ${activeTab === 'activity' ? 'border-b-2 border-purple-primary text-purple-primary' : 'text-app-muted'}`}>Activity ({timeline.length})</button>
              <button type="button" onClick={() => setActiveTab('sources')} className={`flex-1 py-2 font-medium ${activeTab === 'sources' ? 'border-b-2 border-purple-primary text-purple-primary' : 'text-app-muted'}`}>Sources ({activeSources.length + docCitations.length})</button>
            </div>

            <div onScroll={trackReading} className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-5 pb-12 scroll-smooth">
              <div className="max-w-4xl mx-auto space-y-5">
                {/* ─── ACTIVITY TAB ─── */}
                {activeTab === 'activity' && (
                  <div className="space-y-3">
                    {timeline.length === 0 ? (
                      <div className="py-12 text-center text-xs text-app-muted">No browsing activity recorded yet.</div>
                    ) : (
                      timeline.map((act) => {
                        const isWorking = ['searching', 'opening', 'reading', 'analyzing'].includes(act.status);
                        const isFailed = act.status === 'failed';
                        return (
                          <div key={act.id} className="flex items-start gap-3 p-3 rounded-xl border border-app-border bg-app-bg/40 text-xs">
                            <span className="mt-0.5 shrink-0">
                              {isWorking ? <DeepResearchLogo size={16} animated /> : isFailed ? <AlertTriangle className="w-4 h-4 text-rose-500" /> : act.favicon ? <img src={act.favicon} alt="" className="w-4 h-4 rounded-sm" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-app-card border border-app-border font-mono text-[10px] text-app-muted">{act.tool}</span>
                                {act.url ? (
                                  <a href={act.url} target="_blank" rel="noreferrer" className="font-semibold text-app-text hover:text-purple-primary truncate max-w-md">{act.title || act.domain}</a>
                                ) : (
                                  <span className="font-semibold text-app-text">{act.label}</span>
                                )}
                                <span className={`text-[10px] capitalize ${isFailed ? 'text-rose-500' : isWorking ? 'text-purple-primary' : 'text-emerald-500'}`}>{act.status}</span>
                              </div>
                              {act.url && <div className="text-[10px] text-app-muted truncate mt-0.5">{act.url}</div>}
                              {act.detail && <div className="text-[11px] text-app-muted mt-0.5">{act.detail}</div>}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* ─── SOURCES TAB ─── */}
                {activeTab === 'sources' && (
                  <div className="space-y-3">
                    {docCitations.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">Uploaded Document Evidence</div>
                        {docCitations.map((c, idx) => (
                          <button key={idx} type="button" onClick={() => c.documentId && navigate(`/app/learning/study-assistant/${c.documentId}?page=${c.page || 1}`)} className="w-full text-left p-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 text-xs hover:border-emerald-500/50 cursor-pointer">
                            <div className="font-semibold text-app-text flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-500" /> {c.title} (Page {c.page})</div>
                            <p className="text-[11px] text-app-muted mt-1 line-clamp-2">{c.excerpt}</p>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activeSources.map((s) => {
                        const isHi = highlightedCite === Number(s.citationNumber);
                        return (
                          <a
                            key={s.id || s.url}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`block p-3 rounded-xl border text-xs transition-colors ${isHi ? 'border-purple-primary bg-purple-primary/10' : 'border-app-border bg-app-bg/40 hover:border-purple-primary/40'}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-semibold text-app-text line-clamp-2">
                                {s.favicon && <img src={s.favicon} alt="" className="inline w-3.5 h-3.5 rounded-sm mr-1.5 -mt-0.5" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                                <span className="text-purple-primary mr-1">[{s.citationNumber}]</span>
                                {s.title}
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-app-muted shrink-0" />
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-app-muted">
                              <span>{s.domain || s.provider}</span>
                              {s.year && <span>• {s.year}</span>}
                              {s.extractor && <span>• {s.extractor}</span>}
                              {s.credibilityScore && <span>• {s.credibilityScore}/100</span>}
                              {s.doiVerified && <span className="text-emerald-500 font-medium inline-flex items-center gap-0.5"><CheckCircle2 className="w-2.5 h-2.5" /> DOI</span>}
                            </div>
                            {s.snippet && <p className="text-[11px] text-app-muted line-clamp-2 mt-1">{s.snippet}</p>}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ─── REPORT TAB (CONVERSATION) ─── */}
                {activeTab === 'report' && (
                  <>
                    <div className="flex justify-end">
                      <div className="research-question">
                        {activeSession.question}
                      </div>
                    </div>

                    {/* Editable Plan */}
                    {activeSession.status === 'planned' && !running && editingPlan && (
                      <div className="rounded-2xl border border-app-border bg-app-bg/40 p-4 sm:p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-purple-primary">Editable Research Plan</div>
                            <p className="text-xs text-app-muted mt-0.5">{editingPlan.objective}</p>
                          </div>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-app-card border border-app-border text-app-muted capitalize">{activeSession.mode}</span>
                        </div>
                        <div className="space-y-1">
                          {(editingPlan.subtopics || []).map((st, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs bg-app-card border border-app-border rounded-lg px-2.5 py-1.5">
                              <span className="text-purple-primary font-semibold">{idx + 1}.</span>
                              <span className="flex-1 text-app-text">{st}</span>
                              <button type="button" onClick={() => setEditingPlan((p) => ({ ...p, subtopics: p.subtopics.filter((_, i) => i !== idx) }))} className="text-app-muted hover:text-rose-500 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          ))}
                          <div className="flex gap-1.5 pt-1">
                            <input value={newSubtopic} onChange={(e) => setNewSubtopic(e.target.value)} placeholder="Add subtopic..." className="flex-1 h-8 px-2.5 rounded-lg border border-app-border bg-app-card text-xs text-app-text" />
                            <button type="button" onClick={() => { if (!newSubtopic.trim()) return; setEditingPlan((p) => ({ ...p, subtopics: [...(p.subtopics || []), newSubtopic.trim()] })); setNewSubtopic(''); }} className="px-3 h-8 rounded-lg border border-app-border text-xs font-medium hover:bg-app-hover cursor-pointer">Add</button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(editingPlan.searchQueries || []).map((sq, idx) => (
                            <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-app-card border border-app-border text-[11px] text-app-text">
                              <Search className="w-3 h-3 text-app-muted" /> {sq}
                              <button type="button" onClick={() => setEditingPlan((p) => ({ ...p, searchQueries: p.searchQueries.filter((_, i) => i !== idx) }))} className="text-app-muted hover:text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-1.5">
                          <input value={newQuery} onChange={(e) => setNewQuery(e.target.value)} placeholder="Add search query..." className="flex-1 h-8 px-2.5 rounded-lg border border-app-border bg-app-card text-xs text-app-text" />
                          <button type="button" onClick={() => { if (!newQuery.trim()) return; setEditingPlan((p) => ({ ...p, searchQueries: [...(p.searchQueries || []), newQuery.trim()] })); setNewQuery(''); }} className="px-3 h-8 rounded-lg border border-app-border text-xs font-medium hover:bg-app-hover cursor-pointer">Add</button>
                        </div>
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await studyStudioApi.updateResearchSession(activeSession.id, { plan: editingPlan });
                              await startStreamRun(activeSession.id, editingPlan, activeSession.options?.outputFormat || 'auto');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-purple-primary text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Start Research
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Collapsible In-Chat Activity Card with Animated Orbital Logo */}
                    {!running && activeSession.sourcesOnly && (
                      <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-app-text">
                        Sources collected. A cited report is still unavailable.
                        <button type="button" className="rounded-lg bg-purple-primary px-3 py-2 text-white" onClick={() => startStreamRun(activeSession.id, activeSession.plan)}>Retry report</button>
                      </div>
                    )}
                    {(timeline.length > 0 || running || activeSession.status === 'cancelled' || activeSession.status === 'error') && (() => {
                      const completedStageCount = (liveProgress?.completedStages || activeSession.progress?.completedStages || []).length;
                      const pct = running ? Math.min(100, Math.round((completedStageCount / PIPELINE_STAGES.length) * 100)) : 100;
                      const siteMap = new Map();
                      [...activeSources, ...liveSites, ...timeline].forEach((item) => {
                        const rawUrl = String(item?.url || '').trim();
                        if (!/^https?:\/\//i.test(rawUrl)) return;
                        const d = item?.domain || rawUrl.split('/')[2]?.replace(/^www\./, '') || '';
                        const fav = item?.favicon || (d ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=32` : '');
                        if (d && !siteMap.has(rawUrl)) {
                          siteMap.set(rawUrl, {
                            url: rawUrl,
                            domain: d,
                            title: item?.title || d,
                            favicon: fav,
                            status: item?.status || 'completed',
                          });
                        }
                      });
                      const allSites = [...siteMap.values()];
                      const domainFavMap = new Map();
                      allSites.forEach((s) => { if (s.domain && s.favicon && !domainFavMap.has(s.domain)) domainFavMap.set(s.domain, s.favicon); });
                      const uniqueFavicons = [...domainFavMap.entries()].slice(0, 5);
                      const sourceCount = Math.max(activeSources.length, liveProgress?.discoveredCount || 0, activeSession.progress?.discoveredCount || 0, allSites.length);
                      return (
                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => setActivityExpanded((v) => !v)}
                            className="group inline-flex flex-wrap items-center gap-2.5 py-1 text-left cursor-pointer"
                          >
                            <DeepResearchLogo size={18} animated={running} />
                            <span className="text-[13.5px] font-medium text-app-text/90 group-hover:text-app-text transition-colors">
                              {running
                                ? (liveProgress?.message || 'Searching sources…')
                                : activeSession.status === 'cancelled'
                                  ? 'Research stopped'
                                  : activeSession.status === 'error'
                                    ? 'Research interrupted'
                                    : `Researched ${sourceCount} source${sourceCount === 1 ? '' : 's'}`}
                            </span>
                            {uniqueFavicons.length > 0 && (
                              <span className="inline-flex items-center gap-1.5">
                                <span className="flex -space-x-1.5">
                                  {uniqueFavicons.map(([domain, fav]) => (
                                    <img
                                      key={domain}
                                      src={fav}
                                      alt={domain}
                                      className="w-4 h-4 rounded-full bg-white ring-1 ring-app-border object-cover"
                                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    />
                                  ))}
                                </span>
                                <span className="text-xs text-app-muted tabular-nums">{sourceCount}</span>
                              </span>
                            )}
                            {!running && (activeSession.status === 'cancelled' || activeSession.status === 'error') && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => { e.stopPropagation(); startStreamRun(activeSession.id, activeSession.plan); }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-medium cursor-pointer"
                              >
                                <RefreshCw className="w-2.5 h-2.5" /> Retry
                              </span>
                            )}
                            {activityExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-app-muted" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-app-muted group-hover:translate-x-0.5 transition-transform" />
                            )}
                          </button>

                          {running && (
                            <div className="h-[1.5px] max-w-xs w-full bg-app-border/40 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-500/80 transition-all duration-300 ease-out"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}

                          {activityExpanded && (
                            <div className="pl-3.5 border-l-2 border-app-border/70 space-y-3 py-1">
                              {/* Clean Websites Dropdown List */}
                              {allSites.length > 0 && (
                                <div aria-label={running ? "Live websites" : "Research websites"} className="space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px] font-medium text-app-muted">
                                    <span>Websites ({allSites.length})</span>
                                    <button
                                      type="button"
                                      onClick={() => setActiveTab('sources')}
                                      className="text-indigo-500 hover:underline cursor-pointer"
                                    >
                                      Open all sources
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                                    {allSites.slice(0, 16).map((site) => (
                                      <a
                                        key={site.url}
                                        href={site.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex items-center gap-2 px-2.5 py-2 rounded-xl border border-app-border/80 bg-white dark:bg-[#161D31] hover:border-indigo-500/50 transition-colors min-w-0"
                                      >
                                        <img
                                          src={site.favicon}
                                          alt=""
                                          className="w-4 h-4 rounded-sm shrink-0"
                                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="text-[11.5px] font-medium text-app-text truncate">{site.title}</div>
                                          <div className="text-[10px] text-app-muted truncate">{site.domain}</div>
                                        </div>
                                        <ExternalLink className="w-3 h-3 text-app-muted opacity-0 group-hover:opacity-100 shrink-0" />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Collapsible Technical Activity Log */}
                              <details className="group">
                                <summary className="text-[11px] font-medium text-app-muted hover:text-app-text cursor-pointer select-none list-none inline-flex items-center gap-1">
                                  <ChevronRight className="w-3 h-3 transition-transform group-open:rotate-90" />
                                  Technical activity log ({timeline.length})
                                </summary>
                                <div className="mt-2 space-y-2">
                                  <div className="flex flex-wrap gap-1.5">
                                    {PIPELINE_STAGES.map((st) => {
                                      const completed = (liveProgress?.completedStages || activeSession.progress?.completedStages || []).includes(st.id);
                                      const isCurr = (liveProgress?.stage || activeSession.progress?.stage) === st.id && running;
                                      return (
                                        <span key={st.id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : isCurr ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400' : 'bg-app-bg border-app-border text-app-muted'}`}>
                                          {completed && <CheckCircle2 className="w-2.5 h-2.5" />}
                                          {st.label}
                                        </span>
                                      );
                                    })}
                                  </div>
                                  {timeline.length > 0 && (
                                    <div className="max-h-44 overflow-y-auto space-y-1">
                                      {timeline.slice(-24).map((act) => (
                                        <div key={act.id} className="flex items-center gap-2 text-[11px] py-0.5">
                                          {act.favicon ? <img src={act.favicon} alt="" className="w-3.5 h-3.5 rounded-sm shrink-0" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <Globe2 className="w-3 h-3 text-app-muted shrink-0" />}
                                          <span className="px-1 rounded bg-app-bg border border-app-border font-mono text-[9px] text-app-muted shrink-0">{act.tool}</span>
                                          {act.url ? (
                                            <a href={act.url} target="_blank" rel="noreferrer" className="truncate text-app-text hover:text-indigo-500">{act.title || act.domain}</a>
                                          ) : (
                                            <span className="truncate text-app-text">{act.label}</span>
                                          )}
                                          <span className={`text-[9px] capitalize ml-auto shrink-0 ${act.status === 'failed' ? 'text-rose-500' : ['searching', 'opening', 'reading', 'analyzing'].includes(act.status) ? 'text-indigo-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{act.status}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </details>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Live streaming report */}
                    {running && liveReport && (
                      <article onClick={handleReportClick} className="prose prose-sm dark:prose-invert max-w-none">
                        <ResearchAnswer text={liveReport} />
                      </article>
                    )}

                    {/* Saved Report */}
                    {activeSession.report && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-app-muted">
                          <span className="inline-flex items-center gap-1 text-emerald-500 font-medium"><ShieldCheck className="w-3.5 h-3.5" /> {activeSources.length} retrieved sources</span>
                          {activeSession.citationCheck && <span>• {activeSession.citationCheck.citedCount} cited inline</span>}
                          {activeSession.language && <span className="capitalize">• {activeSession.language}</span>}
                        </div>

                        {activeSession.contradictions?.length > 0 && (
                          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs text-amber-600 dark:text-amber-300 space-y-1">
                            <div className="font-semibold flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Noted Nuances &amp; Contradictory Evidence</div>
                            <ul className="list-disc pl-5 space-y-0.5">{activeSession.contradictions.map((c, i) => <li key={i}>{c}</li>)}</ul>
                          </div>
                        )}

                        <article onClick={handleReportClick} className="prose prose-sm dark:prose-invert max-w-none">
                          <ResearchAnswer text={activeSession.report} {...answerProps} />
                          <div className="mt-3 pt-2 border-t border-app-border/40 flex items-center gap-2 not-prose">
                            <StudyCopyButton text={activeSession.report} label="Copy report" />
                          </div>
                        </article>

                        {/* Compact inline Sources section with favicons, titles, descriptions & direct links */}
                        {activeSources.length > 0 && (
                          <div className="pt-3 border-t border-app-border/60 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-app-text">Sources ({activeSources.length})</span>
                              {activeSources.length > 6 && (
                                <button type="button" onClick={() => setActiveTab('sources')} className="text-[11px] font-medium text-indigo-500 hover:underline cursor-pointer">
                                  View all
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {activeSources.slice(0, 6).map((s) => (
                                <a
                                  key={s.id || s.url}
                                  href={s.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group p-2.5 rounded-xl border border-app-border/80 bg-app-card/60 hover:border-indigo-500/50 transition-colors flex flex-col gap-1 min-w-0"
                                >
                                  <div className="flex items-center gap-1.5 text-[10px] text-app-muted min-w-0">
                                    {s.favicon && <img src={s.favicon} alt="" className="w-3.5 h-3.5 rounded-sm shrink-0" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                                    <span className="truncate font-medium">{s.domain || s.provider}</span>
                                    {s.year && <span className="shrink-0">• {s.year}</span>}
                                    <ExternalLink className="w-2.5 h-2.5 ml-auto opacity-0 group-hover:opacity-100 shrink-0" />
                                  </div>
                                  <div className="text-xs font-medium text-app-text line-clamp-1">
                                    <span className="text-indigo-500 mr-1">[{s.citationNumber}]</span>
                                    {s.title}
                                  </div>
                                  {s.snippet && <p className="text-[11px] text-app-muted line-clamp-2 m-0">{s.snippet}</p>}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Follow-up turns */}
                    {(activeSession.conversation || []).slice(1).filter((m) => m.type !== 'report').map((msg) => (
                      <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : ''}>
                        {msg.role === 'user' ? (
                          editingMsgId === msg.id ? (
                            <div className="w-full max-w-md rounded-xl border border-indigo-500/40 bg-app-card dark:bg-[#161D31] px-3 py-2 space-y-1.5">
                              <textarea
                                autoFocus
                                rows={1}
                                value={editingMsgText}
                                onChange={(e) => setEditingMsgText(e.target.value)}
                                className="w-full resize-none bg-transparent text-[13.5px] leading-snug text-app-text focus:outline-none"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => { setEditingMsgId(''); setEditingMsgText(''); }}
                                  className="px-2.5 h-6 rounded-md border border-app-border text-[11px] font-medium text-app-muted hover:text-app-text cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={!editingMsgText.trim() || followUpLoading || Boolean(pendingChat)}
                                  onClick={async () => {
                                    const updatedText = editingMsgText.trim();
                                    setEditingMsgId('');
                                    setEditingMsgText('');
                                    if (!updatedText) return;
                                    await handleSubmit(null, updatedText);
                                  }}
                                  className="px-2.5 h-6 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-medium disabled:opacity-40 cursor-pointer"
                                >
                                  Send
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="group flex items-center gap-1 max-w-[75%]">
                              <button
                                type="button"
                                title="Edit message"
                                aria-label="Edit message"
                                onClick={() => { setEditingMsgId(msg.id); setEditingMsgText(msg.content || ''); }}
                                className="p-1 rounded-md text-app-muted hover:text-app-text hover:bg-app-hover opacity-45 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <div className="research-question">
                                {msg.content}
                              </div>
                            </div>
                          )
                        ) : (
                          <div onClick={handleReportClick} className="study-chat-answer">
                            {msg.content ? (
                              <ChatReply message={msg} answerProps={answerProps} />
                            ) : msg.status === 'failed' ? (
                              <p className="text-sm text-rose-500">{msg.errorMessage || 'Response failed. Please retry.'}</p>
                            ) : msg.status === 'stopped' ? (
                              <p className="text-sm italic text-app-muted">Response stopped before any text was generated.</p>
                            ) : null}
                            {(msg.status === 'stopped' || msg.status === 'failed') && (
                              <div className="mt-1.5 flex items-center gap-2 text-[11px] not-prose">
                                <span className={`px-2 py-0.5 rounded-full border font-medium ${msg.status === 'failed' ? 'border-rose-500/30 bg-rose-500/10 text-rose-500' : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'}`}>
                                  {msg.status === 'failed' ? 'Failed' : 'Stopped'}
                                </span>
                                {msg.status === 'failed' && msg.content && msg.errorMessage && (
                                  <span className="text-rose-500/80">{msg.errorMessage}</span>
                                )}
                              </div>
                            )}
                            {msg.model && <span className="study-model-used">{msg.model.split(':').slice(1).join(':') || msg.model}</span>}
                            {msg.type !== 'prompt' && (
                              <div className="study-reply-actions mt-2 flex items-center gap-2 not-prose">
                                {msg.content && <StudyCopyButton text={msg.content.replace('---ANSWERS---', 'Answers')} />}
                                <button
                                  type="button"
                                  disabled={Boolean(pendingChat) || followUpLoading || running}
                                  title="Regenerate response"
                                  onClick={async () => {
                                    const conv = activeSession.conversation || [];
                                    const msgIdx = conv.findIndex((m) => m.id === msg.id);
                                    const prevUser = msgIdx > 0 ? conv.slice(0, msgIdx).reverse().find((m) => m.role === 'user') : null;
                                    const q = prevUser?.content || activeSession.question;
                                    if (!q) return;
                                    await handleSubmit(null, q);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-app-muted hover:text-app-text hover:bg-app-hover disabled:opacity-40 cursor-pointer"
                                >
                                  <RefreshCw className="w-3 h-3" /> {msg.status === 'failed' ? 'Retry' : 'Regenerate'}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}

                    {followUpLoading && (
                      <div className="flex items-center gap-2 text-xs text-app-muted">
                        <DeepResearchLogo size={18} animated />
                        Thinking using collected evidence...
                      </div>
                    )}
                    {imagePanel}
                    {/* In-chat generated document cards (only after real generation) */}
                    {(sessionFiles.length > 0 || exportingKind) && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {exportingKind && (
                          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-app-border bg-app-bg/50 text-xs text-app-muted">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-primary" /> Generating {exportingKind.toUpperCase()}...
                          </div>
                        )}
                        {sessionFiles.map((file) => (
                          <div key={file.name} className="inline-flex max-w-full min-w-0 items-center gap-2 px-3 py-1.5 rounded-xl border border-app-border bg-app-card text-xs">
                            <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span className="font-medium text-app-text max-w-[170px] truncate">{file.name.replace(/\.[^.]+$/, '')}</span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/12 text-indigo-400 font-mono text-[9px] font-semibold uppercase shrink-0">{file.kind}</span>
                            {file.kind === 'pdf' && (
                              <button type="button" onClick={() => setPreviewPdfUrl(file.url)} className="text-app-muted hover:text-app-text cursor-pointer" title="Preview PDF"><Eye className="w-3.5 h-3.5" /></button>
                            )}
                            <a href={file.url} download={file.name} className="text-indigo-400 hover:opacity-80" title="Download" aria-label={`Download ${file.name}`}><Download className="w-3.5 h-3.5" /></a>
                          </div>
                        ))}
                      </div>
                    )}

                    <div ref={bottomRef} />
                  </>
                )}
              </div>
            </div>

            {/* Bottom Docked Composer */}
            <div className="research-dock p-2 border-t border-app-border bg-app-bg shrink-0">
              {composerEl(false)}
            </div>
          </>
        )}
      </div>

      {/* URL Modal */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setShowUrlModal(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleUrlAttach} className="w-full max-w-md rounded-2xl border border-app-border bg-app-card p-5 space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-app-text">Attach Website URL</h3>
            <input autoFocus type="url" required value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://example.com/article" className="w-full h-10 px-3 rounded-xl border border-app-border bg-app-bg/50 text-xs text-app-text" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowUrlModal(false)} className="px-3 h-8 rounded-lg border border-app-border text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={uploadingAtt} className="px-3 h-8 rounded-lg bg-purple-primary text-white text-xs font-semibold cursor-pointer">{uploadingAtt ? 'Extracting...' : 'Attach URL'}</button>
            </div>
          </form>
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewPdfUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPreviewPdfUrl('')}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-4xl h-[85vh] rounded-2xl border border-app-border bg-app-card overflow-hidden flex flex-col shadow-2xl">
            <div className="h-11 px-4 border-b border-app-border flex items-center justify-between">
              <span className="text-xs font-semibold text-app-text">PDF Preview</span>
              <button type="button" onClick={() => setPreviewPdfUrl('')} className="p-1 rounded hover:bg-app-hover cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <iframe src={previewPdfUrl} title="Research PDF Preview" className="flex-1 w-full bg-white" />
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-app-border bg-app-card p-5 space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-app-text">Delete research session?</h3>
            <p className="text-xs text-app-muted line-clamp-2">&quot;{deleteTarget.title || deleteTarget.question}&quot; will be permanently removed.</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setDeleteTarget(null)} className="px-3 h-8 rounded-lg border border-app-border text-xs cursor-pointer">Cancel</button>
              <button type="button" onClick={handleDeleteConfirm} className="px-3 h-8 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
