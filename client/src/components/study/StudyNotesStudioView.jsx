import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen,
  Sparkles,
  FileText,
  PenLine,
  FolderOpen,
  Save,
  Download,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Edit3,
  X,
  Bot,
  Send,
  Loader2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Square,
  HelpCircle,
  Layers,
  Video,
  MoreHorizontal,
  FolderPlus,
  Printer,
  PanelLeft,
} from 'lucide-react';
import { PaginatedA4NotesViewer } from './PaginatedA4NotesViewer';
import { SkillVerseKnowledgeOrb } from './SkillVerseKnowledgeOrb';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

const PRINTED_PRESETS = {
  'Classic Academic': { bodyFont: "'Noto Sans', 'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: 'Georgia, Cambria, serif', ink: '#1E293B', accent: '#6D4AFF', headingBg: '#EDE9FE' },
  'Modern Textbook': { bodyFont: "'Inter', 'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Inter', 'Segoe UI', sans-serif", ink: '#0F172A', accent: '#4F46E5', headingBg: '#EEF2FF' },
  'Editorial Serif': { bodyFont: "Georgia, 'Times New Roman', 'Nirmala UI', serif", headingFont: 'Georgia, Cambria, serif', ink: '#111827', accent: '#312E81', headingBg: '#F3F4F6' },
  'Technical Mono': { bodyFont: "'Segoe UI', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Consolas', 'Segoe UI', monospace", ink: '#0F172A', accent: '#0284C7', headingBg: '#E0F2FE' },
  'Minimalist Slate': { bodyFont: "'Noto Sans', 'Nirmala UI', system-ui, sans-serif", headingFont: "'Noto Sans', system-ui, sans-serif", ink: '#1E293B', accent: '#334155', headingBg: '#F1F5F9' },
};

const HANDWRITING_PRESETS = {
  'Neat Student Pen': { font: "'Segoe Print', 'Caveat', 'Nirmala UI', cursive, sans-serif", ink: '#1E3A8A' },
  'Classic Cursive': { font: "'Caveat', 'Brush Script MT', 'Segoe Print', cursive", ink: '#1E3A8A' },
  'Clean Notebook Print': { font: "'Patrick Hand', 'Comic Sans MS', 'Nirmala UI', sans-serif", ink: '#1E293B' },
  'Exam Revision Script': { font: "'Kalam', 'Segoe Print', 'Nirmala UI', cursive", ink: '#1E3A8A' },
  'Architectural Felt': { font: "'Architects Daughter', 'Segoe Print', sans-serif", ink: '#0F172A' },
  'Indigo Gel Pen': { font: "'Indie Flower', 'Segoe Print', cursive", ink: '#1D4ED8' },
  'Fine Liner Ink': { font: "'Shadows Into Light', 'Segoe Print', cursive", ink: '#0F172A' },
  'Lecture Hall Note': { font: "'Gloria Hallelujah', 'Comic Sans MS', cursive", ink: '#1E3A8A' },
  'Compact Margin Ink': { font: "'Nanum Pen Script', 'Segoe Print', cursive", ink: '#1E293B' },
  'Devanagari Notebook': { font: "'Kalam', 'Nirmala UI', 'Segoe Print', sans-serif", ink: '#1E3A8A' },
};

const STAGE_ORDER = [
  { id: 'analyzing', label: 'Topic Analysis' },
  { id: 'researching', label: 'Website Research & Verification' },
  { id: 'planning', label: 'Academic Outline & Chapters' },
  { id: 'generating', label: 'Writing Sections & Examples' },
  { id: 'visuals', label: 'Diagrams & Visuals' },
  { id: 'reviewing', label: 'Independent Quality Review' },
  { id: 'formatting', label: 'A4 Formatting & Pagination' },
];

export const StudyNotesStudioView = ({
  notes = [],
  subjects = [],
  workspaces = [],
  documents = [],
  onRefresh,
  onOpenQuizForTopic,
  onOpenFlashcardsForTopic,
  onOpenVideoFromNote,
}) => {
  const readyDocs = useMemo(() => documents.filter((d) => d.status === 'ready'), [documents]);

  // Core note state
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [topicInput, setTopicInput] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('General');
  const [noteLang, setNoteLang] = useState('English');
  const [markdownContent, setMarkdownContent] = useState('');
  const [citations, setCitations] = useState([]);
  const [dirty, setDirty] = useState(false);

  // Style & Viewer controls
  const [noteStyle, setNoteStyle] = useState('printed'); // 'printed' | 'handwritten'
  const [printedStyle, setPrintedStyle] = useState('Classic Academic');
  const [handwritingStyle, setHandwritingStyle] = useState('Neat Student Pen');
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [notesFormatLabel, setNotesFormatLabel] = useState('');
  const [fitMode, setFitMode] = useState('width'); // 'width' | 'page'
  const [zoomPct, setZoomPct] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Optional Import Reference
  const [showRefMenu, setShowRefMenu] = useState(false);
  const [refDocId, setRefDocId] = useState('');
  const uploadInputRef = useRef(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Generation & SSE Progress state
  const [generating, setGenerating] = useState(false);
  const [activeStage, setActiveStage] = useState('');
  const [stageDetail, setStageDetail] = useState('');
  const [genError, setGenError] = useState('');
  const abortRef = useRef(null);

  // Save / Export / Audio
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const audioRef = useRef(null);

  // Docked Right Sidebar (My Notes | Ask AI, 310px, open by default on desktop >=1024px, closed on mobile)
  const [myNotesOpen, setMyNotesOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('sv_smart_notes_sidebar_open');
    if (saved !== null) return saved === 'true';
    return window.innerWidth >= 1024;
  });
  const [rightPanelTab, setRightPanelTab] = useState('notes'); // 'notes' | 'ask'
  const toggleMyNotes = (next) => {
    setMyNotesOpen((prev) => {
      const val = typeof next === 'boolean' ? next : !prev;
      try { window.localStorage.setItem('sv_smart_notes_sidebar_open', String(val)); } catch {}
      return val;
    });
  };
  const openSidebarTab = (tab) => {
    if (myNotesOpen && rightPanelTab === tab) {
      toggleMyNotes(false);
    } else {
      setRightPanelTab(tab);
      toggleMyNotes(true);
    }
  };
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [scrollRequest, setScrollRequest] = useState(null);
  const [editing, setEditing] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const reading = Boolean(markdownContent && !generating);
  const [searchQuery, setSearchQuery] = useState('');
  const [notesTab, setNotesTab] = useState('all'); // 'all' | 'favorites'
  const [activeFolder, setActiveFolder] = useState('all');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'title'
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Docked Ask AI State
  const [askInput, setAskInput] = useState('');
  const [askMessages, setAskMessages] = useState([]);
  const [askLoading, setAskLoading] = useState(false);
  const [transforming, setTransforming] = useState('');

  const viewerContainerRef = useRef(null);

  const goToPage = (pg) => {
    const clamped = Math.max(1, Math.min(totalPages, pg));
    setCurrentPage(clamped);
    setScrollRequest({ page: clamped });
  };

  const toggleFullscreen = () => {
    const el = viewerContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleGenerateNotes = async (overrideTopic = '') => {
    const topic = String(overrideTopic || topicInput || '').trim();
    if (!topic) {
      toast.error('Enter an academic topic to generate notes');
      return;
    }

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setGenerating(true);
    setGenError('');
    setActiveStage('analyzing');
    setStageDetail(`Analyzing "${topic}"...`);

    try {
      const res = await studyStudioApi.streamGenerateNotesAI(
        {
          topic,
          format: 'Detailed Academic Notes',
          language: noteLang,
          documentId: refDocId || '',
          workspaceId: workspaces[0]?.id || '',
          options: { examples: true, diagrams: true, definitions: true, formulas: true, code: true },
        },
        {
          signal: ac.signal,
          onProgress: (stage, detail) => {
            if (stage) setActiveStage(stage);
            if (detail) setStageDetail(detail);
          },
          onChunk: () => {},
        }
      );

      if (ac.signal.aborted) return;

      const content = res?.content || '';
      if (!content.trim()) {
        throw new Error('Generation returned empty content. Please retry.');
      }

      const nextTitle = res?.title || topic;
      const nextSubject = res?.subjectDomain || subject || 'General';
      setTitle(nextTitle);
      setSubject(nextSubject);
      setNotesFormatLabel(res?.format || 'Detailed Academic Notes');
      setMarkdownContent(content);
      setEditing(false);
      setScrollRequest({ page: 1 });
      setCitations(res?.citations || []);
      setCurrentPage(1);

      // Persist to Firebase via studyStudioApi without blocking display if quota/network is busy
      try {
        const created = await studyStudioApi.createNote({
          title: nextTitle,
          content,
          subject: nextSubject,
          language: noteLang,
          noteStyle,
          printedStyle,
          handwritingStyle,
          documentId: refDocId || '',
          workspaceId: workspaces[0]?.id || '',
        });
        if (created?.id) setSelectedNoteId(created.id);
        setDirty(false);
        await onRefresh?.();
      } catch (saveErr) {
        setDirty(true);
        console.warn('Auto-save to My Notes skipped:', saveErr?.message);
      }
      setActiveStage('success');
      setStageDetail('Your academic notes are ready.');
      await new Promise((r) => setTimeout(r, 650));
      toast.success(`Generated verified ${nextSubject} notes`);
    } catch (err) {
      setActiveStage('failed');
      if (err?.name === 'AbortError' || ac.signal.aborted) {
        setGenError('Generation cancelled.');
      } else {
        setGenError(err?.message || 'Failed to generate notes.');
        toast.error(err?.message || 'Notes generation failed');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleCancelGeneration = () => {
    abortRef.current?.abort();
    setActiveStage('failed');
    setGenerating(false);
    setGenError('Generation cancelled by user.');
  };

  const handleSaveNote = async () => {
    if (!markdownContent.trim()) {
      toast.error('Generate or open a note first');
      return;
    }
    try {
      setSaving(true);
      if (selectedNoteId) {
        try {
          await studyStudioApi.updateNote(selectedNoteId, {
            title: title || topicInput || 'Study Notes',
            content: markdownContent,
            subject,
            language: noteLang,
            noteStyle,
            printedStyle,
            handwritingStyle,
          });
        } catch (updateErr) {
          const st = updateErr?.response?.status;
          if (st === 403 || st === 404 || /forbidden|not found/i.test(updateErr?.message || '')) {
            const created = await studyStudioApi.createNote({
              title: title || topicInput || 'Study Notes',
              content: markdownContent,
              subject,
              language: noteLang,
              noteStyle,
              printedStyle,
              handwritingStyle,
              documentId: refDocId || '',
              workspaceId: workspaces[0]?.id || '',
            });
            if (created?.id) setSelectedNoteId(created.id);
          } else {
            throw updateErr;
          }
        }
      } else {
        const created = await studyStudioApi.createNote({
          title: title || topicInput || 'Study Notes',
          content: markdownContent,
          subject,
          language: noteLang,
          noteStyle,
          printedStyle,
          handwritingStyle,
          documentId: refDocId || '',
          workspaceId: workspaces[0]?.id || '',
        });
        if (created?.id) setSelectedNoteId(created.id);
      }
      setDirty(false);
      await onRefresh?.();
      toast.success('Saved to My Notes');
    } catch (err) {
      toast.error(err?.message || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!markdownContent.trim()) {
      toast.error('Generate or open a note before exporting PDF');
      return;
    }
    try {
      setExportingPdf(true);
      await studyStudioApi.exportNotesPdf({
        title: title || topicInput || 'Study Notes',
        content: markdownContent,
        style: noteStyle,
        printedStyle,
        handwritingStyle,
        formatLabel: notesFormatLabel,
        subject,
      });
      toast.success(`Downloaded ${noteStyle === 'handwritten' ? 'Handwritten' : 'Printed'} A4 PDF`);
    } catch (err) {
      toast.error(err?.message || 'PDF export failed');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleUploadReference = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingDoc(true);
      const res = await studyStudioApi.uploadDocument(file, { workspaceId: workspaces[0]?.id || '', subject });
      if (res?.document?.id) setRefDocId(res.document.id);
      await onRefresh?.();
      toast.success(`Imported reference "${file.name}"`);
    } catch (err) {
      toast.error(err?.message || 'Reference import failed');
    } finally {
      setUploadingDoc(false);
      setShowRefMenu(false);
    }
  };

  const handleAskTransform = async (action, customInstruction = '') => {
    if (!markdownContent.trim()) return;
    const expanding = ['expand', 'add_example', 'add_diagram', 'add_exam_questions'].includes(action) || /\b(expand|more detail|add example|add diagram)\b/i.test(customInstruction);
    if (totalPages >= 50 && expanding) {
      toast.error('Maximum 50 A4 pages reached. Condense notes before expanding.');
      return;
    }
    try {
      setTransforming(action || 'custom');
      const res = await studyStudioApi.transformNoteAI({
        action,
        customInstruction,
        content: markdownContent,
        noteTitle: title || topicInput,
        language: noteLang,
        documentId: refDocId || '',
      });
      if (res?.content) {
        const nextMd = ['add_example', 'add_diagram', 'add_exam_questions'].includes(action)
          ? `${markdownContent}\n\n${res.content}`
          : res.content;
        setMarkdownContent(nextMd);
        setDirty(true);
        toast.success('Notes updated');
      }
    } catch (err) {
      toast.error(err?.message || 'AI update failed');
    } finally {
      setTransforming('');
    }
  };

  const handleAskQuestion = async (e) => {
    e?.preventDefault();
    const q = askInput.trim();
    if (!q) return;
    const next = [...askMessages, { role: 'user', content: q }];
    setAskMessages(next);
    setAskInput('');
    setAskLoading(true);
    try {
      const res = await studyStudioApi.askTutor({
        question: `Using these study notes on "${title || topicInput}", answer clearly in ${noteLang}:\n\n${markdownContent.slice(0, 3500)}\n\nQuestion: ${q}`,
        documentId: refDocId || '',
        workspaceId: workspaces[0]?.id || '',
        language: noteLang.toLowerCase(),
      });
      setAskMessages([...next, { role: 'assistant', content: res?.reply || res?.answer || res?.response || 'No response.' }]);
    } catch (err) {
      setAskMessages([...next, { role: 'assistant', content: err?.message || 'Ask AI failed.' }]);
    } finally {
      setAskLoading(false);
    }
  };

  const handleReadAloud = async () => {
    if (ttsPlaying && audioRef.current) {
      audioRef.current.pause();
      setTtsPlaying(false);
      return;
    }
    if (!markdownContent.trim()) return;
    try {
      setTtsLoading(true);
      const url = await studyStudioApi.synthesizeNoteAudio({
        text: markdownContent.slice(0, 1800),
        language: noteLang,
      });
      if (audioRef.current) {
        audioRef.current.src = url;
        await audioRef.current.play();
        setTtsPlaying(true);
      }
    } catch (err) {
      toast.error(err?.message || 'Audio playback failed');
    } finally {
      setTtsLoading(false);
    }
  };

  // My Notes filtering & management (excludes any API Test artifacts)
  const cleanNotes = useMemo(
    () => notes.filter((n) => !/^api test/i.test(String(n.subject || '')) && !/^api test/i.test(String(n.title || ''))),
    [notes]
  );

  const subjectFolders = useMemo(() => {
    const map = new Map();
    for (const s of subjects) {
      if (s?.name && !/^api test/i.test(s.name)) map.set(s.name, 0);
    }
    for (const n of cleanNotes) {
      const k = n.subject || 'General';
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [subjects, cleanNotes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cleanNotes.filter((n) => {
      if (notesTab === 'favorites' && !n.favorite) return false;
      if (activeFolder !== 'all' && (n.subject || 'General') !== activeFolder) return false;
      if (!q) return true;
      return String(n.title || '').toLowerCase().includes(q) || String(n.subject || '').toLowerCase().includes(q);
    });
    return [...list].sort((a, b) =>
      sortBy === 'title'
        ? String(a.title || '').localeCompare(String(b.title || ''))
        : String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))
    );
  }, [cleanNotes, searchQuery, notesTab, activeFolder, sortBy]);

  const handleCreateFolder = async (e) => {
    e?.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    try {
      await studyStudioApi.createSubject({ name: clean });
      setNewFolderName('');
      setCreatingFolder(false);
      await onRefresh?.();
      toast.success(`Folder "${clean}" created`);
    } catch (err) {
      toast.error(err?.message || 'Failed to create folder');
    }
  };

  const openSavedNote = (n) => {
    setEditing(false);
    setScrollRequest({ page: 1 });
    setSelectedNoteId(n.id);
    setTitle(n.title || 'Study Notes');
    setTopicInput(n.title || '');
    setSubject(n.subject || 'General');
    setNoteLang(n.language || 'English');
    if (n.noteStyle) setNoteStyle(n.noteStyle);
    if (n.printedStyle && PRINTED_PRESETS[n.printedStyle]) setPrintedStyle(n.printedStyle);
    if (n.handwritingStyle && HANDWRITING_PRESETS[n.handwritingStyle]) setHandwritingStyle(n.handwritingStyle);
    setMarkdownContent(n.content || '');
    setDirty(false);
    setCurrentPage(1);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      toggleMyNotes(false);
    }
  };

  return (
    <div ref={viewerContainerRef} data-reading={reading} data-editing={editing} className="notes-reader relative flex flex-col gap-2 h-[calc(100dvh-12rem-env(safe-area-inset-bottom))] lg:h-[calc(100vh-112px)] min-h-[26rem] lg:min-h-[35rem]">
      <audio ref={audioRef} onEnded={() => setTtsPlaying(false)} className="hidden" />
      {reading && (
        <div className="flex items-center gap-2 shrink-0 lg:hidden [&>button]:min-h-11">
          <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}
            className="rounded-lg border border-app-border bg-app-card px-3 text-xs font-semibold">
            {editing ? 'Done' : 'Edit'}
          </button>
          <button type="button" onClick={() => openSidebarTab('notes')} className="flex-1 min-w-0 flex items-center justify-center gap-1 text-xs font-medium">
            <FolderOpen className="size-4" /> My Notes
          </button>
          <button type="button" disabled={exportingPdf} onClick={handleDownloadPdf} className="rounded-lg bg-primary px-3 text-xs font-semibold text-white">
            {exportingPdf ? 'Exporting…' : 'Download PDF'}
          </button>
        </div>
      )}

      {/* Compact Single-Row Top Toolbar Matching Finalized Design */}
      <div className="notes-tools rounded-xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-2 mr-1">
          <BookOpen className="w-4 h-4 text-[#6D4AFF]" />
          <span className="text-sm font-bold text-[#111827] dark:text-white whitespace-nowrap">AI Smart Notes</span>
        </div>

        {/* Topic Input + Small Optional Import Reference */}
        <div className="notes-topic relative flex-1 min-w-0 sm:min-w-[200px] flex items-center gap-1.5">
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !generating) handleGenerateNotes(); }}
            placeholder="Enter a topic"
            aria-label="Academic Topic"
            className="w-full px-3 py-1.5 rounded-lg bg-[#FAF9FF] dark:bg-[#161E32] text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#94A3B8] text-xs font-medium border border-[#DCE0F2] dark:border-[#2D3A54] focus:outline-none focus:border-[#6D4AFF] focus:ring-1 focus:ring-[#6D4AFF]"
          />
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRefMenu((v) => !v)}
              title="Import Reference Document (Optional)"
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                refDocId
                  ? 'border-[#6D4AFF] bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD]'
                  : 'border-[#DCE0F2] dark:border-[#2D3A54] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{refDocId ? 'Ref Linked' : 'Ref'}</span>
            </button>
            {showRefMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-64 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#2D3A54] shadow-xl p-2.5 z-40 space-y-2">
                <div className="text-[11px] font-bold text-[#111827] dark:text-white">Optional Reference Document</div>
                <select
                  value={refDocId}
                  onChange={(e) => { setRefDocId(e.target.value); setShowRefMenu(false); }}
                  aria-label="Select Reference Document"
                  className="w-full px-2 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#0F172A] text-xs text-[#111827] dark:text-white"
                >
                  <option value="">None (Topic + Web Research)</option>
                  {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
                <input ref={uploadInputRef} type="file" accept=".pdf,.docx,.pptx,.txt,.md" onChange={handleUploadReference} className="hidden" />
                <button
                  type="button"
                  disabled={uploadingDoc}
                  onClick={() => uploadInputRef.current?.click()}
                  className="w-full py-1.5 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] text-xs font-semibold cursor-pointer"
                >
                  {uploadingDoc ? 'Uploading...' : '+ Upload Reference File'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Generate Button */}
        <button
          type="button"
          disabled={generating}
          onClick={() => handleGenerateNotes()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
        >
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{generating ? 'Generating...' : 'Generate'}</span>
        </button>

        {/* Printed | Handwritten Toggle + Compact Style Selector with Live Previews */}
        <div className="choice-buttons inline-flex">
          <button
            type="button"
            onClick={() => setNoteStyle('printed')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              noteStyle === 'printed' ? 'bg-[#6D4AFF] text-white' : 'text-[#4B5563] dark:text-[#CBD5E1]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Printed
          </button>
          <button
            type="button"
            onClick={() => setNoteStyle('handwritten')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              noteStyle === 'handwritten' ? 'bg-[#6D4AFF] text-white' : 'text-[#4B5563] dark:text-[#CBD5E1]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" /> Handwritten
          </button>
        </div>

        <div className="notes-style relative">
          <button
            type="button"
            onClick={() => setShowStyleMenu((v) => !v)}
            aria-label="Select Presentation Style"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] cursor-pointer"
          >
            <span>Style:</span>
            <span className="text-[#6D4AFF] dark:text-[#C4B5FD] max-w-[110px] truncate">
              {noteStyle === 'handwritten' ? handwritingStyle : printedStyle}
            </span>
          </button>

          {showStyleMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-72 rounded-xl bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#2D3A54] shadow-2xl p-2 z-50 space-y-1 max-h-80 overflow-y-auto">
              <div className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
                {noteStyle === 'handwritten' ? '10 Handwriting Styles (Live Preview)' : 'Printed Typography Presets'}
              </div>
              {noteStyle === 'handwritten'
                ? Object.entries(HANDWRITING_PRESETS).map(([name, cfg]) => {
                    const active = handwritingStyle === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setHandwritingStyle(name);
                          setDirty(true);
                          setShowStyleMenu(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#6D4AFF] bg-[#EDE9FE] dark:bg-[#6D4AFF]/20'
                            : 'border-transparent hover:bg-[#FAF9FF] dark:hover:bg-[#1E293B]'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-[#111827] dark:text-white">{name}</div>
                        <div
                          className="text-xs truncate bg-white px-1.5 py-0.5 rounded mt-0.5 border border-[#E2E8F0]"
                          style={{ fontFamily: cfg.font, color: cfg.ink }}
                        >
                          Abc 123 — Concept &amp; Example
                        </div>
                      </button>
                    );
                  })
                : Object.entries(PRINTED_PRESETS).map(([name, cfg]) => {
                    const active = printedStyle === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setPrintedStyle(name);
                          setDirty(true);
                          setShowStyleMenu(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#6D4AFF] bg-[#EDE9FE] dark:bg-[#6D4AFF]/20'
                            : 'border-transparent hover:bg-[#FAF9FF] dark:hover:bg-[#1E293B]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#111827] dark:text-white">
                          <span>{name}</span>
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cfg.accent }} />
                        </div>
                        <div
                          className="text-xs truncate bg-white px-1.5 py-0.5 rounded mt-0.5 border border-[#E2E8F0]"
                          style={{ fontFamily: cfg.bodyFont, color: cfg.ink }}
                        >
                          Heading &amp; Academic Body
                        </div>
                      </button>
                    );
                  })}
            </div>
          )}
        </div>

        {/* My Notes, Save, Download PDF */}
        <button
          type="button"
          onClick={() => openSidebarTab('notes')}
          className={`notes-library inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
            myNotesOpen && rightPanelTab === 'notes'
              ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
              : 'border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[#111827] dark:text-white hover:border-[#6D4AFF]'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>My Notes{cleanNotes.length ? ` (${cleanNotes.length})` : ''}</span>
        </button>

        {markdownContent && <>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveNote}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : dirty ? 'Save*' : 'Save'}</span>
        </button>

        <button
          type="button"
          disabled={exportingPdf || !markdownContent}
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          <span>Download PDF</span>
        </button>
        </>}
      </div>

      {/* Main Workspace Area: Document Viewer + Docked 310px Collapsible Right Sidebar */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2 overflow-hidden">
      <div className={`flex-1 min-w-0 min-h-0 rounded-2xl bg-white dark:bg-[#0D1323] border border-[#E6E8F5] dark:border-[#24324E] flex flex-col overflow-hidden relative ${myNotesOpen ? 'max-lg:hidden' : ''}`}>
        {/* Sub-toolbar when note is loaded */}
        {markdownContent && !generating && (
          <div data-reader-controls={toolsOpen} role="group" aria-label="Page and zoom controls" className="px-2.5 py-1 border-b border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#11182B] flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowThumbnails((v) => !v)}
                title="Toggle Page Thumbnails"
                aria-label="Toggle Page Thumbnails"
                className={`p-1 rounded border cursor-pointer ${showThumbnails ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF]' : 'border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1]'}`}
              >
                <PanelLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous Page"
                className="p-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 py-0.5 rounded-md bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#2D3A54] text-xs font-semibold text-[#111827] dark:text-white">
                <span className="hidden sm:inline">Page </span>{currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Next Page"
                className="p-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {totalPages >= 50 && (
                <span className="ml-2 text-[11px] font-semibold text-amber-500">50-page limit</span>
              )}
            </div>

            <button type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen(!toolsOpen)}
              className="lg:hidden text-xs font-semibold text-purple-primary px-1">
              {toolsOpen ? 'Less' : 'Tools'}
            </button>
            <div className="flex items-center gap-2">
              <select
                value={fitMode}
                onChange={(e) => { setFitMode(e.target.value); setZoomPct(100); goToPage(currentPage); }}
                aria-label="Page Fit Mode"
                className="px-2 py-1 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
              >
                <option value="page">Fit to Page</option>
                <option value="width">Fit to Width</option>
              </select>

              <div className="inline-flex items-center rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#161E32]">
                <button
                  type="button"
                  onClick={() => { setZoomPct((z) => Math.max(70, z - 10)); goToPage(currentPage); }}
                  aria-label="Zoom Out"
                  className="p-1 text-[#374151] dark:text-[#CBD5E1] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-semibold text-[#111827] dark:text-white">{zoomPct}%</span>
                <button
                  type="button"
                  onClick={() => { setZoomPct((z) => Math.min(250, z + 10)); goToPage(currentPage); }}
                  aria-label="Zoom In"
                  className="p-1 text-[#374151] dark:text-[#CBD5E1] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleReadAloud}
                disabled={ttsLoading}
                title="Listen to Notes"
                className="p-1.5 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
              >
                {ttsPlaying ? <Square className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print Notes"
                aria-label="Print Notes"
                className="p-1.5 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle Fullscreen"
                className="p-1.5 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => handleGenerateNotes(title || topicInput)}
                title="Regenerate Notes"
                aria-label="Regenerate Notes"
                className="p-1.5 rounded-md border border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => openSidebarTab('ask')}
                title="Open Ask AI Sidebar"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                  myNotesOpen && rightPanelTab === 'ask'
                    ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                    : 'border-[#DCE0F2] dark:border-[#2D3A54] text-[#6D4AFF] dark:text-[#C4B5FD] hover:border-[#6D4AFF]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>
            </div>
          </div>
        )}

        {/* Content Body: Empty State | Generating Progress | Rendered A4 Pages */}
        {generating ? (
          <div className="notes-progress min-h-0 flex-1 flex flex-col items-center justify-center gap-2 p-2 sm:p-3 text-center">
            <SkillVerseKnowledgeOrb stage={activeStage} statusDetail={stageDetail} size={140} />

            <div role="region" aria-label="Generation steps" tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain w-full max-w-md space-y-1.5 text-left">
              {STAGE_ORDER.map((st, idx) => {
                const curIdx = STAGE_ORDER.findIndex((s) => s.id === activeStage);
                const done = idx < curIdx;
                const active = idx === curIdx;
                return (
                  <div key={st.id} className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-[#FAF9FF] dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E]">
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#6D4AFF] animate-spin shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-[#94A3B8] shrink-0" />
                    )}
                    <span className={active ? 'font-bold text-[#6D4AFF] dark:text-[#C4B5FD]' : done ? 'text-[#111827] dark:text-white' : 'text-[#94A3B8]'}>
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCancelGeneration}
              className="shrink-0 px-4 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
            >
              Cancel Generation
            </button>
          </div>
        ) : !markdownContent ? (
          <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 text-center overflow-y-auto [@media(max-height:700px)]:py-1">
            <div className="shrink-0 [@media(max-height:700px)]:[&_svg]:max-h-14 [@media(max-height:700px)]:[&_svg]:mb-0">
              <SkillVerseKnowledgeOrb stage="idle" size={88} hideText />
            </div>
            <h3 className="text-base font-bold text-[#111827] dark:text-white">Create study notes</h3>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] max-w-md mt-1 mb-4 [@media(max-height:700px)]:mb-2">
              Enter a topic, choose a style and tap <strong>Generate</strong>.
            </p>
            {genError && (
              <div className="mb-4 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                <AlertCircle className="w-4 h-4" />
                <span>{genError}</span>
                <button type="button" onClick={() => handleGenerateNotes()} className="underline font-bold cursor-pointer">Retry</button>
              </div>
            )}
            <div role="group" aria-label="Note language" className="inline-flex flex-wrap justify-center items-center gap-2 text-xs text-[#6B7280] dark:text-[#94A3B8]">
              <span className="hidden sm:inline">Language</span>
              {['English', 'Hindi', 'Hinglish'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setNoteLang(lang)}
                  className={`px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                    noteLang === lang
                      ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                      : 'border-[#DCE0F2] dark:border-[#2D3A54] text-[#374151] dark:text-[#CBD5E1]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <PaginatedA4NotesViewer
            content={markdownContent}
            subject={subject}
            noteStyle={noteStyle}
            printedConfig={PRINTED_PRESETS[printedStyle] || PRINTED_PRESETS['Classic Academic']}
            handwritingFont={(HANDWRITING_PRESETS[handwritingStyle] || HANDWRITING_PRESETS['Neat Student Pen']).font}
            handwritingInk={(HANDWRITING_PRESETS[handwritingStyle] || HANDWRITING_PRESETS['Neat Student Pen']).ink}
            formatLabel={notesFormatLabel}
            citations={citations}
            fitMode={fitMode}
            zoomPct={zoomPct}
            showThumbnails={showThumbnails}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onTotalPagesChange={setTotalPages}
            scrollRequest={scrollRequest}
          />
        )}
      </div>

      {/* Docked 320px Collapsible Right Sidebar: My Notes & Ask AI Tabs */}
      {myNotesOpen && (
        <div className="no-print w-full max-lg:h-full lg:w-[320px] shrink-0 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] flex flex-col p-2.5 space-y-2 overflow-hidden">
          <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-[#E6E8F5] dark:border-[#24324E]">
            <div className="choice-buttons inline-flex">
              <button
                type="button"
                onClick={() => setRightPanelTab('notes')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  rightPanelTab === 'notes' ? 'bg-[#6D4AFF] text-white' : 'text-[#4B5563] dark:text-[#CBD5E1]'
                }`}
              >
                My Notes
              </button>
              <button
                type="button"
                disabled={!markdownContent}
                onClick={() => setRightPanelTab('ask')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer disabled:opacity-40 ${
                  rightPanelTab === 'ask' ? 'bg-[#6D4AFF] text-white' : 'text-[#4B5563] dark:text-[#CBD5E1]'
                }`}
              >
                <Sparkles className="w-3 h-3" /> Ask AI
              </button>
            </div>
            <button type="button" onClick={() => toggleMyNotes(false)} aria-label="Close Sidebar" className="text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {rightPanelTab === 'ask' && markdownContent ? (
            <div className="flex-1 min-h-0 flex flex-col space-y-2.5 overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#111827] dark:text-white">Ask AI &amp; Refine Notes</span>
                <select
                  value={noteLang}
                  onChange={(e) => setNoteLang(e.target.value)}
                  aria-label="Notes Language"
                  className="px-1.5 py-0.5 rounded border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[10.5px] text-[#111827] dark:text-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Hinglish">Hinglish</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'expand', label: 'Detailed' },
                  { id: 'shorten', label: 'Shorter' },
                  { id: 'add_example', label: '+ Example' },
                  { id: 'add_diagram', label: '+ Diagram' },
                  { id: 'add_exam_questions', label: '+ Exam Q&A' },
                  { id: 'regenerate_section', label: 'Regenerate' },
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    disabled={Boolean(transforming)}
                    onClick={() => handleAskTransform(act.id)}
                    className="px-2 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[10.5px] font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] hover:bg-[#6D4AFF]/10 transition-colors cursor-pointer disabled:opacity-50 truncate text-center"
                  >
                    {transforming === act.id ? '...' : act.label}
                  </button>
                ))}
              </div>

              {(onOpenQuizForTopic || onOpenFlashcardsForTopic || onOpenVideoFromNote) && (
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E6E8F5] dark:border-[#24324E]">
                  {onOpenQuizForTopic && (
                    <button type="button" onClick={() => onOpenQuizForTopic(title || topicInput)} className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#6D4AFF]/25 bg-[#6D4AFF]/10 hover:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] text-[10.5px] font-bold transition-colors cursor-pointer">
                      <HelpCircle className="w-3 h-3 shrink-0" /> <span className="truncate">Quiz</span>
                    </button>
                  )}
                  {onOpenFlashcardsForTopic && (
                    <button type="button" onClick={() => onOpenFlashcardsForTopic(title || topicInput)} className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#6D4AFF]/25 bg-[#6D4AFF]/10 hover:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] text-[10.5px] font-bold transition-colors cursor-pointer">
                      <Layers className="w-3 h-3 shrink-0" /> <span className="truncate">Cards</span>
                    </button>
                  )}
                  {onOpenVideoFromNote && (
                    <button type="button" onClick={() => onOpenVideoFromNote({ title: title || topicInput, content: markdownContent })} className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#6D4AFF]/25 bg-[#6D4AFF]/10 hover:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] text-[10.5px] font-bold transition-colors cursor-pointer">
                      <Video className="w-3 h-3 shrink-0" /> <span className="truncate">Video</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-y-auto space-y-2 py-1 pr-1">
                {askMessages.length === 0 && (
                  <div className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] py-4 px-3 rounded-xl border border-dashed border-[#DCE0F2] dark:border-[#24324E] text-center leading-relaxed">
                    Ask a question about these notes or enter an instruction below to refine them.
                  </div>
                )}
                {askMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`px-3 py-2 rounded-xl text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#6D4AFF] text-white ml-6'
                        : 'bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[#111827] dark:text-[#E2E8F0] mr-3'
                    }`}
                  >
                    {m.content}
                  </div>
                ))}
                {askLoading && <div className="text-[11px] text-[#94A3B8] px-1">Thinking...</div>}
              </div>

              <form onSubmit={handleAskQuestion} className="flex gap-1.5 pt-1.5 pb-24 border-t border-[#E6E8F5] dark:border-[#24324E]">
                <input
                  type="text"
                  value={askInput}
                  onChange={(e) => setAskInput(e.target.value)}
                  placeholder="Ask or refine..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
                />
                <button
                  type="button"
                  disabled={Boolean(transforming) || !askInput.trim()}
                  onClick={async () => {
                    const inst = askInput.trim();
                    if (!inst) return;
                    await handleAskTransform('custom', inst);
                    setAskInput('');
                  }}
                  title="Refine Notes with Instruction"
                  className="px-2 py-1.5 rounded-lg border border-[#6D4AFF] text-[#6D4AFF] dark:text-[#C4B5FD] text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {transforming === 'custom' ? '...' : 'Refine'}
                </button>
                <button
                  type="submit"
                  disabled={askLoading || !askInput.trim()}
                  title="Ask Question"
                  className="px-2.5 py-1.5 rounded-lg bg-[#6D4AFF] text-white cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col space-y-2 overflow-hidden">

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes in My Notes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#6D4AFF]"
              />
            </div>
            <button
              type="button"
              onClick={() => setCreatingFolder((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Folder</span>
            </button>
          </div>

          {creatingFolder && (
            <form onSubmit={handleCreateFolder} className="flex gap-1.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Subject folder name..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#6D4AFF] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer">Add</button>
            </form>
          )}

          {/* All Notes | Favorites Tabs + Sort */}
          <div className="flex items-center justify-between border-b border-[#E6E8F5] dark:border-[#24324E] pb-2 text-xs">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setNotesTab('all')}
                className={`pb-1 font-bold cursor-pointer border-b-2 transition-colors ${
                  notesTab === 'all'
                    ? 'text-[#6D4AFF] dark:text-white border-[#6D4AFF]'
                    : 'text-[#6B7280] dark:text-[#94A3B8] border-transparent'
                }`}
              >
                All Notes
              </button>
              <button
                type="button"
                onClick={() => setNotesTab('favorites')}
                className={`inline-flex items-center gap-1 pb-1 font-semibold cursor-pointer border-b-2 transition-colors ${
                  notesTab === 'favorites'
                    ? 'text-[#6D4AFF] dark:text-white border-[#6D4AFF]'
                    : 'text-[#6B7280] dark:text-[#94A3B8] border-transparent'
                }`}
              >
                <Star className="w-3.5 h-3.5" /> Favorites
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort Notes"
              className="bg-transparent text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8] focus:outline-none cursor-pointer"
            >
              <option value="recent" className="bg-white dark:bg-[#11182B]">Sort: Recently updated</option>
              <option value="title" className="bg-white dark:bg-[#11182B]">Sort: Title A–Z</option>
            </select>
          </div>

          {/* Subject Folder Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveFolder('all')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                activeFolder === 'all'
                  ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-white'
                  : 'border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[#4B5563] dark:text-[#CBD5E1]'
              }`}
            >
              <FolderOpen className="w-3 h-3" /> All subjects
            </button>
            {subjectFolders.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => setActiveFolder(f.name)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  activeFolder === f.name
                    ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-white'
                    : 'border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[#4B5563] dark:text-[#CBD5E1]'
                }`}
              >
                <FolderOpen className="w-3 h-3" /> {f.name}
              </button>
            ))}
          </div>

          {/* Saved Notes List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredNotes.length === 0 ? (
              <div className="text-xs text-[#6B7280] dark:text-[#94A3B8] text-center py-10">No saved notes match your filter.</div>
            ) : (
              filteredNotes.map((n) => {
                const isSelected = selectedNoteId === n.id;
                const estPages = Math.max(1, Math.min(50, Math.ceil(String(n.content || '').length / 1900)));
                const dateStr = n.updatedAt || n.createdAt ? new Date(n.updatedAt || n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
                return (
                  <div
                    key={n.id}
                    className={`relative p-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#6D4AFF] bg-[#F5F3FF] dark:bg-[#181E38]'
                        : 'border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] hover:border-[#6D4AFF]/50'
                    }`}
                  >
                    {renamingId === n.id ? (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="flex-1 px-2 py-1 rounded border border-[#6D4AFF] bg-white dark:bg-[#0F172A] text-xs text-[#111827] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await studyStudioApi.updateNote(n.id, { title: renameText });
                            setRenamingId(null);
                            await onRefresh?.();
                          }}
                          className="px-2.5 py-1 rounded bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openSavedNote(n)}
                          className="w-9 h-10 rounded-lg bg-[#6D4AFF]/15 border border-[#6D4AFF]/30 flex flex-col items-center justify-center shrink-0 cursor-pointer"
                          title="Open Note"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#6D4AFF]" />
                          <span className="text-[8px] font-extrabold text-[#6D4AFF] leading-none mt-0.5">PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openSavedNote(n)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{n.title || 'Untitled Note'}</div>
                          <div className="text-[10.5px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                            {estPages} {estPages === 1 ? 'page' : 'pages'} • {n.language || 'English'}
                          </div>
                          {dateStr && (
                            <div className="text-[10px] text-[#94A3B8] truncate">Updated on {dateStr}</div>
                          )}
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await studyStudioApi.updateNote(n.id, { favorite: !n.favorite });
                              await onRefresh?.();
                            }}
                            aria-label="Favorite"
                            className={`p-1 cursor-pointer ${n.favorite ? 'text-amber-400' : 'text-[#94A3B8] hover:text-amber-400'}`}
                          >
                            <Star className={`w-3.5 h-3.5 ${n.favorite ? 'fill-current' : ''}`} />
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setMenuOpenId((cur) => (cur === n.id ? null : n.id))}
                              aria-label="Note Actions"
                              className="p-1 rounded text-[#94A3B8] hover:text-[#111827] dark:hover:text-white cursor-pointer"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                            {menuOpenId === n.id && (
                              <div className="absolute right-0 top-full mt-1 w-36 rounded-xl bg-white dark:bg-[#1B2238] border border-[#DCE0F2] dark:border-[#2D3A54] shadow-xl py-1 z-30 text-xs">
                                <button
                                  type="button"
                                  onClick={() => { setMenuOpenId(null); openSavedNote(n); }}
                                  className="w-full px-3 py-1.5 text-left text-[#111827] dark:text-white hover:bg-[#FAF9FF] dark:hover:bg-[#242D49] flex items-center gap-2 cursor-pointer"
                                >
                                  <FolderOpen className="w-3.5 h-3.5" /> Open
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setMenuOpenId(null); setRenamingId(n.id); setRenameText(n.title || ''); }}
                                  className="w-full px-3 py-1.5 text-left text-[#111827] dark:text-white hover:bg-[#FAF9FF] dark:hover:bg-[#242D49] flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" /> Rename
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setMenuOpenId(null);
                                    await studyStudioApi.exportNotesPdf({ title: n.title, content: n.content, style: noteStyle, subject: n.subject });
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-[#111827] dark:text-white hover:bg-[#FAF9FF] dark:hover:bg-[#242D49] flex items-center gap-2 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" /> Download PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setMenuOpenId(null);
                                    if (!window.confirm(`Delete "${n.title || 'this note'}" permanently?`)) return;
                                    await studyStudioApi.deleteNote(n.id);
                                    if (selectedNoteId === n.id) { setSelectedNoteId(null); setMarkdownContent(''); }
                                    await onRefresh?.();
                                    toast.success('Deleted note');
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete "${n.title || 'this note'}" permanently?`)) return;
                              await studyStudioApi.deleteNote(n.id);
                              if (selectedNoteId === n.id) { setSelectedNoteId(null); setMarkdownContent(''); }
                              await onRefresh?.();
                              toast.success('Deleted note');
                            }}
                            aria-label="Delete"
                            className="p-1 text-[#94A3B8] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
export default StudyNotesStudioView;
