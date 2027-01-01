import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FolderOpen,
  FileText,
  Layers,
  UploadCloud,
  Plus,
  Sparkles,
  Send,
  BookmarkPlus,
  Trash2,
  Loader2,
  Search,
  BookOpen,
  Video,
  Lightbulb,
  Square,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import { studyStudioApi, savePdfBlob } from '../../services/studyAssistantService';
import { StudyMarkdownRenderer } from './StudyMarkdownRenderer';
import { PdfDocumentViewer } from './PdfDocumentViewer';
import { registerScreenDataProvider, unregisterScreenDataProvider } from '../../services/skillioCapabilityRegistry';
import './PdfWorkspace.css';
import { toast } from 'sonner';

const CLIENT_MARKER_RE = /(?:```(?:json)?\s*)?<<<\s*FOLLOW[-_\s]?UPS\s*>>>[\s\S]*?(?:<<<\s*END[-_\s]?FOLLOW[-_\s]?UPS\s*>>>(?:\s*```)?|```|$)/gi;
const CLIENT_STRAY_RE = /<<<\s*(?:END[-_\s]?)?F[O0-9A-Z_\-\s>]*[\s\S]*$/i;
const stripClientMarkers = (raw = '') =>
  String(raw || '').replace(CLIENT_MARKER_RE, '').replace(CLIENT_STRAY_RE, '').trimEnd();

const normalizeQKey = (q = '') =>
  String(q || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

export const StudyPdfWorkspaceView = ({
  workspaces = [],
  documents = [],
  onRefresh,
  onSaveTutorNote,
  onSwitchView,
}) => {
  const fileInputRef = useRef(null);
  const viewerRef = useRef(null);
  const streamAbortRef = useRef(null);
  const chatEndRef = useRef(null);

  const [selectedWsId, setSelectedWsId] = useState('');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [deletedDocIds, setDeletedDocIds] = useState(() => new Set());
  const [docSearch, setDocSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [showDocInfo, setShowDocInfo] = useState(false);

  // Workspace creation modal
  const [showNewWs, setShowNewWs] = useState(false);
  const [newWsName, setNewWsName] = useState('');

  // Document-scoped AI conversation & streaming state
  const [threadsByDoc, setThreadsByDoc] = useState({});
  const [followUpsByDoc, setFollowUpsByDoc] = useState({});
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('english');
  const [mode, setMode] = useState('document');
  const [asking, setAsking] = useState(false);
  const [lastFailedReq, setLastFailedReq] = useState(null);

  const visibleDocs = documents.filter((d) => !deletedDocIds.has(d.id));
  const filteredDocs = visibleDocs.filter((d) => {
    const wsOk = selectedWsId ? d.workspaceId === selectedWsId : true;
    const qOk = docSearch.trim()
      ? String(d.title || '').toLowerCase().includes(docSearch.trim().toLowerCase())
      : true;
    return wsOk && qOk;
  });

  useEffect(() => {
    if (!selectedDocId && filteredDocs.length > 0) {
      setSelectedDocId(filteredDocs[0].id);
      setCurrentPage(1);
    }
  }, [filteredDocs, selectedDocId]);

  const activeDoc = visibleDocs.find((d) => d.id === selectedDocId) || filteredDocs[0] || null;
  const activeDocKey = activeDoc?.id || '__global__';
  const [pane, setPane] = useState(activeDoc ? 'PDF' : 'Documents');
  useEffect(() => {
    if (!activeDoc) return;
    registerScreenDataProvider('pdf_workspace', () => ({
      title: activeDoc.title || activeDoc.fileName || 'Document',
      currentPage,
      status: activeDoc.status,
      text: activeDoc.pages?.find?.(p => Number(p.page) === currentPage)?.text?.slice(0, 4000) || '',
    }));
    return () => unregisterScreenDataProvider('pdf_workspace');
  }, [activeDoc, currentPage]);
  const messages = threadsByDoc[activeDocKey] || [];
  const followUps = followUpsByDoc[activeDocKey] || [];

  // Restore saved reading position & document-scoped conversation memory
  useEffect(() => {
    if (!activeDoc?.id) return;
    let cancelled = false;

    studyStudioApi
      .getReadingProgress(activeDoc.id)
      .then((prog) => {
        if (!cancelled && prog?.lastPage && prog.lastPage >= 1) {
          setCurrentPage(Math.min(activeDoc.pageCount || prog.lastPage, prog.lastPage));
        }
      })
      .catch(() => {});

    if (!threadsByDoc[activeDoc.id]) {
      studyStudioApi
        .getConversations()
        .then((convs) => {
          if (cancelled) return;
          const match = (convs || []).find((c) => c.documentId === activeDoc.id);
          if (match && Array.isArray(match.messages) && match.messages.length > 0) {
            setThreadsByDoc((prev) => ({ ...prev, [activeDoc.id]: match.messages }));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [activeDoc?.id]);

  // Persist reading position (debounced)
  useEffect(() => {
    if (!activeDoc?.id) return;
    const timer = setTimeout(() => {
      studyStudioApi
        .saveReadingProgress({
          documentId: activeDoc.id,
          documentTitle: activeDoc.title,
          lastPage: currentPage,
          studySecondsDelta: 5,
        })
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [activeDoc?.id, activeDoc?.title, currentPage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, asking]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    try {
      setUploading(true);
      setUploadStage('Uploading...');
      const res = await studyStudioApi.uploadDocument(file, {
        workspaceId: selectedWsId,
        subject: 'General',
      });
      const doc = res?.document;
      const job = res?.job;
      if (doc?.id && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || ''))) {
        await savePdfBlob(doc.id, file).catch(() => {});
      }
      if (doc?.id) {
        setSelectedDocId(doc.id);
        setPane('PDF');
        setCurrentPage(1);
        await onRefresh?.();
      }
      if (job?.id) {
        for (let i = 0; i < 60; i++) {
          await new Promise((r) => setTimeout(r, 1200));
          const st = await studyStudioApi.getJobStatus(job.id);
          setUploadStage(`${st?.stage || 'processing'} (${st?.progress || 0}%)`);
          if (st?.status === 'ready' || st?.status === 'failed') break;
        }
      }
      toast.success(`${file.name} ready in workspace`);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadStage('');
    }
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    const ws = await studyStudioApi.createWorkspace({ name: newWsName.trim(), subjectName: 'General' });
    setNewWsName('');
    setShowNewWs(false);
    if (ws?.id) setSelectedWsId(ws.id);
    toast.success('Workspace created');
    await onRefresh?.();
  };

  const persistThread = useCallback(
    (docObj, nextMessages) => {
      if (!docObj?.id || nextMessages.length === 0) return;
      studyStudioApi
        .saveConversation({
          id: `conv_doc_${docObj.id}`,
          documentId: docObj.id,
          title: `${docObj.title} — Study Chat`,
          messages: nextMessages.slice(-24),
        })
        .catch(() => {});
    },
    []
  );

  const runAssistantStream = useCallback(
    async ({
      question,
      action = 'ask',
      selectedText = '',
      page = currentPage,
      overrideMode = mode,
      overrideLang = language,
    }) => {
      const q = String(question || '').trim();
      if (!q || asking) return;

      const docKey = activeDoc?.id || '__global__';
      const targetDoc = activeDoc;
      setLastFailedReq(null);
      setAsking(true);

      const userMsg = { id: `u_${Date.now()}`, sender: 'user', text: q, page };
      const assistantId = `a_${Date.now()}`;
      const placeholderMsg = {
        id: assistantId,
        sender: 'assistant',
        text: '',
        streaming: true,
        citations: [],
      };

      const prevMsgs = threadsByDoc[docKey] || [];
      const baseHistory = prevMsgs.slice(-6).map((m) => ({ sender: m.sender, text: m.text }));

      setThreadsByDoc((prev) => ({
        ...prev,
        [docKey]: [...(prev[docKey] || []), userMsg, placeholderMsg],
      }));

      // Capture visual page snapshot when explaining page/diagram or when extracted text is sparse
      const pageObj = Array.isArray(targetDoc?.pages)
        ? targetDoc.pages.find((p) => Number(p.page) === Number(page))
        : null;
      const sparseText = !pageObj?.text || String(pageObj.text).trim().length < 240;
      const shouldCaptureVisual =
        Boolean(targetDoc?.id) &&
        (sparseText || ['explain_page', 'explain_diagram', 'summarize_page'].includes(action));
      const pageImageBase64 = shouldCaptureVisual
        ? viewerRef.current?.capturePageSnapshot?.(page) || ''
        : '';
      const clientPageText = !pageObj?.text
        ? (await viewerRef.current?.getPageText?.(page).catch(() => '')) || ''
        : '';

      const controller = new AbortController();
      streamAbortRef.current = controller;
      let streamedText = '';
      let streamMeta = { citations: [], grounded: false };

      try {
        const doneData = await studyStudioApi.askTutorStream(
          {
            question: q,
            mode: selectedText ? 'selection' : targetDoc ? overrideMode : 'general',
            action,
            language: overrideLang,
            documentId: targetDoc?.id || '',
            workspaceId: selectedWsId,
            documentTitle: targetDoc?.title || '',
            selectedText,
            page,
            clientPageText,
            pageImageBase64,
            history: baseHistory,
          },
          {
            onMeta: (meta) => {
              streamMeta = meta || streamMeta;
              setThreadsByDoc((prev) => ({
                ...prev,
                [docKey]: (prev[docKey] || []).map((m) =>
                  m.id === assistantId ? { ...m, citations: meta?.citations || [], grounded: meta?.grounded } : m
                ),
              }));
            },
            onChunk: (delta) => {
              streamedText += delta;
              const safeDisplay = stripClientMarkers(streamedText);
              setThreadsByDoc((prev) => ({
                ...prev,
                [docKey]: (prev[docKey] || []).map((m) =>
                  m.id === assistantId ? { ...m, text: safeDisplay } : m
                ),
              }));
            },
            onError: (err) => {
              throw new Error(err?.message || 'AI Tutor stream error');
            },
          },
          controller.signal
        );

        const finalText = stripClientMarkers(doneData?.reply || streamedText || 'No response generated.');
        const askedKeys = new Set(
          [...prevMsgs, userMsg]
            .filter((m) => m.sender === 'user')
            .map((m) => normalizeQKey(m.text))
            .filter(Boolean)
        );
        const finalFollowUps = (Array.isArray(doneData?.followUps) ? doneData.followUps : [])
          .map((item) => String(item || '').trim())
          .filter((item) => {
            if (!item || /<<<|>>>/.test(item)) return false;
            const k = normalizeQKey(item);
            if (!k || askedKeys.has(k)) return false;
            askedKeys.add(k);
            return true;
          })
          .slice(0, 3);

        setFollowUpsByDoc((prev) => ({ ...prev, [docKey]: finalFollowUps }));

        setThreadsByDoc((prev) => {
          const updated = (prev[docKey] || []).map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: finalText,
                  streaming: false,
                  citations: doneData?.citations || streamMeta.citations || [],
                  grounded: doneData?.grounded ?? streamMeta.grounded,
                  ttftMs: doneData?.ttftMs,
                  totalMs: doneData?.totalMs,
                  provider: doneData?.provider,
                }
              : m
          );
          persistThread(targetDoc, updated);
          return { ...prev, [docKey]: updated };
        });
      } catch (err) {
        if (err?.name === 'AbortError') {
          setThreadsByDoc((prev) => ({
            ...prev,
            [docKey]: (prev[docKey] || []).map((m) =>
              m.id === assistantId ? { ...m, text: streamedText || 'Generation stopped.', streaming: false } : m
            ),
          }));
        } else {
          const msg = err?.message || 'Unable to reach AI Assistant. Please retry.';
          setLastFailedReq({ question: q, action, selectedText, page, overrideMode, overrideLang });
          setThreadsByDoc((prev) => ({
            ...prev,
            [docKey]: (prev[docKey] || []).map((m) =>
              m.id === assistantId ? { ...m, text: msg, error: true, streaming: false } : m
            ),
          }));
          toast.error(msg);
        }
      } finally {
        streamAbortRef.current = null;
        setAsking(false);
      }
    },
    [activeDoc, asking, currentPage, language, mode, persistThread, selectedWsId, threadsByDoc]
  );

  const handleStopStream = () => {
    streamAbortRef.current?.abort();
  };

  const handleContextualAction = ({ action, selectedText, page }) => {
    setPane('Ask AI');
    const promptMap = {
      explain_selection: `Explain this selected passage from Page ${page}:\n"${selectedText.slice(0, 600)}"`,
      simplify: `Explain this in simple, easy-to-understand terms (Page ${page}):\n"${selectedText.slice(0, 600)}"`,
      summarize_selection: `Summarize this selected passage concisely (Page ${page}):\n"${selectedText.slice(0, 600)}"`,
      short_notes: `Create clean, exam-ready short notes from this selection (Page ${page}):\n"${selectedText.slice(0, 600)}"`,
      give_example: `Give a concrete real-world example for this concept (Page ${page}):\n"${selectedText.slice(0, 600)}"`,
    };
    runAssistantStream({
      question: promptMap[action] || selectedText,
      action,
      selectedText,
      page,
    });
  };

  const handleQuickCard = (cardId) => {
    if (cardId === 'flashcards') {
      onSwitchView?.('quiz_flashcards');
      return;
    }
    if (cardId === 'video') {
      onSwitchView?.('videos');
      return;
    }
    const prompts = {
      explain_page: `Explain Page ${currentPage} of "${activeDoc?.title || 'this document'}" clearly step by step.`,
      summarize_page: `Summarize the key points on Page ${currentPage} of "${activeDoc?.title || 'this document'}".`,
      key_concepts: `Extract and explain the key concepts and terms on Page ${currentPage}.`,
      short_notes: `Generate structured short notes from Page ${currentPage} of "${activeDoc?.title || 'this document'}".`,
    };
    runAssistantStream({
      question: prompts[cardId] || `Explain Page ${currentPage}`,
      action: cardId,
      page: currentPage,
    });
  };

  const handleDownloadFile = async () => {
    if (!activeDoc) return;
    const url = await studyStudioApi.fetchFileBlobUrl(activeDoc.id, Boolean(activeDoc.hasPreviewPdf));
    const a = document.createElement('a');
    a.href = url;
    a.download = activeDoc.fileName || activeDoc.title || 'document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleDeleteDocument = async (docObj) => {
    if (!docObj?.id) return;
    const targetId = docObj.id;
    setDeletedDocIds((prev) => new Set([...prev, targetId]));
    if (selectedDocId === targetId) {
      setSelectedDocId('');
      setCurrentPage(1);
    }
    try {
      await studyStudioApi.deleteDocument(targetId);
      toast.success(`Deleted "${docObj.title || 'PDF'}"`);
      await onRefresh?.();
    } catch (err) {
      setDeletedDocIds((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
      toast.error(err?.message || 'Failed to delete PDF');
    }
  };

  const quickActionCards = [
    { id: 'explain_page', label: 'Explain Page', icon: FileText },
    { id: 'summarize_page', label: 'Summarize', icon: BookOpen },
    { id: 'key_concepts', label: 'Key Concepts', icon: Layers },
    { id: 'short_notes', label: 'Short Notes', icon: Lightbulb },
    { id: 'flashcards', label: 'Flashcards', icon: Sparkles },
    { id: 'video', label: 'Video Lesson', icon: Video },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2">
      <div className="flex lg:hidden gap-1 rounded-xl bg-app-border/40 p-1">
        {['Documents', 'PDF', 'Ask AI'].map(label => (
          <button key={label} type="button" aria-pressed={pane === label} onClick={() => setPane(label)}
            className="flex-1 rounded-lg py-2 text-xs font-semibold aria-pressed:bg-indigo-600 aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      <div className="pdf-panes grid gap-2 flex-1 min-h-0" data-pane={pane}>
        {/* LEFT COLUMN: Documents & Workspaces */}
        <div className="lg:col-span-3 min-w-0 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827] dark:text-white">
              <FileText className="w-4 h-4 text-[#6D4AFF]" />
              <span>Documents</span>
            </div>
            <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
              {visibleDocs.length} total
            </span>
          </div>

          {/* Upload Document Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
            }}
            className="space-y-1.5"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleFileUpload(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold shadow-[0_6px_18px_-6px_rgba(109,74,255,0.55)] hover:opacity-95 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              <span>{uploading ? 'Processing...' : 'Upload Document'}</span>
            </button>
            <p className="text-[10px] text-center text-[#6B7280] dark:text-[#94A3B8]">
              {uploadStage || 'PDF, DOCX, PPTX, TXT, MD (Max 25 MB)'}
            </p>
          </div>

          {/* My Workspaces */}
          <div className="space-y-2 pt-2 border-t border-[#ECEEF8] dark:border-[#24324E]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-[#6D4AFF]" /> My Workspaces
              </span>
              <button
                type="button"
                onClick={() => setShowNewWs((s) => !s)}
                className="w-6 h-6 rounded-lg bg-[#F5F6FC] dark:bg-[#161E32] text-[#6D4AFF] flex items-center justify-center cursor-pointer"
                title="New Workspace"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewWs && (
              <form onSubmit={handleCreateWorkspace} className="flex gap-1.5">
                <input
                  type="text"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="Workspace name..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-white dark:bg-[#161E32] text-xs text-[#111827] dark:text-white outline-none"
                />
                <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer">
                  Add
                </button>
              </form>
            )}

            <div className="space-y-1 max-h-40 overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedWsId('')}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  !selectedWsId
                    ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-white'
                    : 'hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] text-[#374151] dark:text-[#B4BFD6]'
                }`}
              >
                <span>All Documents</span>
                <span className="text-[10px] opacity-75 tabular-nums">{visibleDocs.length}</span>
              </button>
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  onClick={() => setSelectedWsId(ws.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                    selectedWsId === ws.id
                      ? 'bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-white'
                      : 'hover:bg-[#F5F6FC] dark:hover:bg-[#161E32] text-[#374151] dark:text-[#B4BFD6]'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] opacity-75 tabular-nums">
                      {visibleDocs.filter((d) => d.workspaceId === ws.id).length}
                    </span>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await studyStudioApi.deleteWorkspace(ws.id);
                        if (selectedWsId === ws.id) setSelectedWsId('');
                        toast.success('Workspace deleted');
                        onRefresh?.();
                      }}
                      className="opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer p-0.5"
                      title="Delete workspace"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Document Library */}
          <div className="space-y-2 pt-2 border-t border-[#ECEEF8] dark:border-[#24324E] flex-1 flex flex-col min-h-0">
            <div className="text-xs font-bold text-[#111827] dark:text-white">Document Library</div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white outline-none"
              />
            </div>

            <div className="space-y-1.5 flex-1 min-h-0 max-h-56 lg:max-h-none overflow-y-auto pr-0.5">
              {filteredDocs.length === 0 ? (
                <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] py-4 text-center">
                  No documents found. Upload a PDF to begin.
                </p>
              ) : (
                filteredDocs.map((d) => {
                  const isActive = activeDoc?.id === d.id;
                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedDocId(d.id);
                        setPane('PDF');
                        setCurrentPage(1);
                      }}
                      className={`p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors border ${
                        isActive
                          ? 'bg-[#EDE9FE]/70 dark:bg-[#6D4AFF]/20 border-[#6D4AFF]/50 text-[#111827] dark:text-white'
                          : 'bg-[#FAF9FF] dark:bg-[#161E32] border-transparent hover:border-[#DCE0F2] dark:hover:border-[#24324E] text-[#374151] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-1.5 py-1 rounded-md bg-rose-500/15 text-rose-500 text-[9px] font-extrabold shrink-0">
                          {d.fileType || 'PDF'}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{d.title || d.fileName || 'Untitled document'}</div>
                          <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                            {d.pageCount || 1} {d.pageCount === 1 ? 'page' : 'pages'} • {d.status || 'ready'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDocument(d);
                        }}
                        className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0 p-1"
                        title="Delete document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: Original PDF.js Viewer + Annotations (Single Compact Toolbar) */}
        <div className="lg:col-span-5 min-w-0 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] overflow-hidden flex flex-col min-h-0">
          <PdfDocumentViewer
            ref={viewerRef}
            doc={activeDoc}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onContextualAction={handleContextualAction}
            onSaveSelectionToNotes={onSaveTutorNote}
            onDownload={handleDownloadFile}
            onUpload={() => fileInputRef.current?.click()}
            onDeleteDocument={handleDeleteDocument}
          />
        </div>

        {/* RIGHT COLUMN: Skillo Study AI */}
        <div className="lg:col-span-4 min-w-0 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3 flex flex-col min-h-[480px] lg:min-h-0 overflow-hidden">
          {/* Compact Header */}
          <div className="flex items-center justify-between pb-2 border-b border-[#ECEEF8] dark:border-[#24324E] gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#A78BFA] flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111827] dark:text-white truncate">Skillo Study AI</div>
                <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                  Document-grounded PDF assistant
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    setThreadsByDoc((prev) => ({ ...prev, [activeDocKey]: [] }));
                    setFollowUpsByDoc((prev) => ({ ...prev, [activeDocKey]: [] }));
                    if (activeDoc?.id) {
                      await studyStudioApi.deleteConversation(`conv_doc_${activeDoc.id}`).catch(() => {});
                    }
                    toast.success('Chat cleared');
                  }}
                  className="p-1 rounded-lg text-[#6B7280] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  title="Clear chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="px-2 py-0.5 rounded-full bg-[#F5F6FC] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#303C50] text-[10px] font-bold text-[#6D4AFF]">
                Gemini
              </span>
            </div>
          </div>

          {/* Compact Action Buttons */}
          <div className="flex flex-wrap gap-1.5 py-2 border-b border-[#ECEEF8] dark:border-[#24324E] shrink-0">
            {quickActionCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={asking}
                  onClick={() => handleQuickCard(card.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF]/50 hover:text-[#6D4AFF] dark:hover:text-white transition-colors inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-55"
                >
                  <Icon className="w-3 h-3 text-[#6D4AFF] dark:text-[#A78BFA]" />
                  <span>{card.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Chat Thread + Real Follow-ups */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 py-2.5 pr-1">
            {messages.length === 0 ? (
              <div className="p-3 rounded-xl bg-[#F5F6FC] dark:bg-[#161E32] text-[13px] text-[#4B5563] dark:text-[#B4BFD6] leading-relaxed">
                Select text in the PDF or click <strong>Explain Page</strong> / <strong>Summarize</strong> for grounded explanations.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[94%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#6D4AFF] text-white'
                        : m.error
                          ? 'bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-300'
                          : 'bg-[#F5F6FC] dark:bg-[#161E32] text-[#111827] dark:text-[#E2E8F0]'
                    }`}
                  >
                    {m.sender === 'assistant' ? (
                      <>
                        {m.text ? (
                          <StudyMarkdownRenderer content={stripClientMarkers(m.text)} compact />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#6B7280] dark:text-[#94A3B8]">
                            <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                          </span>
                        )}
                      </>
                    ) : (
                      m.text
                    )}
                  </div>

                  {/* Citations + Save to Notes + Real Latency */}
                  {m.sender === 'assistant' && !m.streaming && !m.error && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {(m.citations || []).length === 1 && (
                        <button
                          type="button"
                          onClick={() => viewerRef.current?.jumpToPage?.(m.citations[0].page)}
                          className="px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] text-[10px] font-semibold cursor-pointer hover:underline"
                        >
                          Source: Page {m.citations[0].page}
                        </button>
                      )}
                      {(m.citations || []).length > 1 && (
                        <span className="inline-flex flex-wrap items-center gap-1">
                          <span className="text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">Sources:</span>
                          {m.citations.slice(0, 4).map((c, cIdx) => (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => viewerRef.current?.jumpToPage?.(c.page)}
                              className="px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-[#C4B5FD] text-[10px] font-semibold cursor-pointer hover:underline"
                            >
                              Page {c.page}
                            </button>
                          ))}
                        </span>
                      )}
                      {onSaveTutorNote && m.text && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveTutorNote({
                              title: `${activeDoc?.title || 'PDF'} — Page ${currentPage}`,
                              content: m.text,
                              documentId: activeDoc?.id || '',
                            })
                          }
                          className="text-[10px] text-[#6D4AFF] dark:text-[#A78BFA] hover:underline inline-flex items-center gap-1 cursor-pointer ml-1"
                        >
                          <BookmarkPlus className="w-3 h-3" /> Save to Notes
                        </button>
                      )}
                      {m.ttftMs != null && (
                        <span className="text-[10px] text-[#9CA3AF] tabular-nums ml-1">
                          {(m.ttftMs / 1000).toFixed(1)}s TTFT
                        </span>
                      )}
                    </div>
                  )}

                  {m.error && lastFailedReq && (
                    <button
                      type="button"
                      onClick={() => runAssistantStream(lastFailedReq)}
                      className="mt-1 text-[11px] font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Retry
                    </button>
                  )}
                </div>
              ))
            )}
            {/* Real Gemini Suggested Follow-ups (shown only when returned) */}
            {followUps.length > 0 && !asking && (
              <div className="pt-1 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8] flex items-center gap-1">
                  <Lightbulb className="w-3 h-3 text-[#6D4AFF]" /> Follow-ups
                </div>
                {followUps.slice(0, 3).map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => runAssistantStream({ question: q, action: 'follow_up', page: currentPage })}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[11px] leading-snug text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF]/50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="line-clamp-2">{q}</span>
                    <ChevronRight className="w-3 h-3 text-[#9CA3AF] shrink-0" />
                  </button>
                ))}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Pinned Bottom Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              const q = input.trim();
              setInput('');
              runAssistantStream({ question: q, action: 'ask', page: currentPage });
            }}
            className="pt-2.5 border-t border-[#ECEEF8] dark:border-[#24324E] space-y-1.5 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about this document..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white outline-none focus:border-[#6D4AFF]"
              />
              {asking ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  className="p-2 rounded-xl bg-rose-500 text-white cursor-pointer"
                  title="Stop generation"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="p-2 rounded-xl bg-[#6D4AFF] text-white cursor-pointer disabled:opacity-45"
                  title="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#6B7280] dark:text-[#94A3B8]">
              <div className="flex items-center gap-2">
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="bg-transparent font-semibold text-[#374151] dark:text-[#CBD5E1] outline-none cursor-pointer"
                >
                  <option value="document" className="bg-white text-[#111827] dark:bg-[#11182B] dark:text-white">Document Grounded</option>
                  <option value="general" className="bg-white text-[#111827] dark:bg-[#11182B] dark:text-white">General Tutor</option>
                </select>
                <span>•</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-transparent font-semibold text-[#374151] dark:text-[#CBD5E1] outline-none cursor-pointer"
                >
                  <option value="english" className="bg-white text-[#111827] dark:bg-[#11182B] dark:text-white">English</option>
                  <option value="hindi" className="bg-white text-[#111827] dark:bg-[#11182B] dark:text-white">Hindi</option>
                  <option value="hinglish" className="bg-white text-[#111827] dark:bg-[#11182B] dark:text-white">Hinglish</option>
                </select>
              </div>
              <span className="tabular-nums">Page {currentPage}</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
