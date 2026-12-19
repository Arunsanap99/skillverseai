import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Search,
  Highlighter,
  BookmarkPlus,
  Bot,
  Sparkles,
  Download,
  Send,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  FileText,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { LoadingState } from '../components/common/LoadingState';
import { StudyMarkdownRenderer } from '../components/study/StudyMarkdownRenderer';
import { studyStudioApi } from '../services/studyAssistantService';
import { toast } from 'sonner';

export const DocumentWorkspacePage = () => {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPageParam = Number(searchParams.get('page') || 0);

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fileUrl, setFileUrl] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [fitMode, setFitMode] = useState('width'); // 'width' | 'page'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState('reader'); // 'reader' | 'tutor' | 'notes'
  const [rightTab, setRightTab] = useState('tutor'); // 'tutor' | 'highlights'

  // Contextual AI Tutor
  const [language, setLanguage] = useState('english');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  const readerContainerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke = '';
    const load = async () => {
      try {
        setLoading(true);
        const [d, hl, prog] = await Promise.all([
          studyStudioApi.getDocument(documentId),
          studyStudioApi.getHighlights(documentId).catch(() => []),
          studyStudioApi.getReadingProgress(documentId).catch(() => ({ lastPage: 1 })),
        ]);
        if (!active) return;
        setDoc(d);
        setHighlights(hl);
        setCurrentPage(initialPageParam > 0 ? initialPageParam : prog?.lastPage || 1);

        if (d?.fileType === 'PDF' || d?.hasPreviewPdf || ['PNG', 'JPG', 'JPEG'].includes(d?.fileType)) {
          const url = await studyStudioApi.fetchFileBlobUrl(documentId, Boolean(d?.hasPreviewPdf));
          if (active) {
            objectUrlToRevoke = url;
            setFileUrl(url);
          } else {
            URL.revokeObjectURL(url);
          }
        }
      } catch (err) {
        toast.error(err?.response?.data?.error?.message || 'Failed to load document');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [documentId]);

  useEffect(() => {
    if (initialPageParam > 0) setCurrentPage(initialPageParam);
  }, [initialPageParam]);

  // Persist reading position & study time every 15s
  useEffect(() => {
    if (!doc?.id) return undefined;
    studyStudioApi.saveReadingProgress({ documentId: doc.id, lastPage: currentPage, addSeconds: 0 }).catch(() => {});
    const timer = setInterval(() => {
      studyStudioApi.saveReadingProgress({ documentId: doc.id, lastPage: currentPage, addSeconds: 15 }).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [doc?.id, currentPage]);

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 3) setSelectedText(sel.slice(0, 1500));
  };

  const handleSaveHighlight = async () => {
    if (!selectedText) return;
    const created = await studyStudioApi.createHighlight({
      documentId: doc.id,
      page: currentPage,
      text: selectedText,
      color: 'indigo',
    });
    setHighlights((prev) => [created, ...prev]);
    toast.success(`Highlighted on Page ${currentPage}`);
  };

  const handleSaveSelectionToNote = async () => {
    if (!selectedText) return;
    await studyStudioApi.createNote({
      title: `${doc.title} (Page ${currentPage})`,
      content: `> ${selectedText}\n\n`,
      documentId: doc.id,
      subject: doc.subject || 'General',
      workspaceId: doc.workspaceId || '',
      sourcePage: currentPage,
    });
    toast.success('Saved selection to Smart Notes');
  };

  const handleAskTutor = async (question, mode = 'document') => {
    const q = String(question || chatInput).trim();
    if (!q || asking || !doc) return;
    setChatMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setChatInput('');
    setAsking(true);
    try {
      const res = await studyStudioApi.askTutor({
        question: q,
        mode,
        language,
        documentId: doc.id,
        documentTitle: doc.title,
        selectedText: mode === 'selection' ? selectedText : '',
        page: currentPage,
        history: chatMessages.slice(-6),
      });
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: res?.reply || '',
          citations: res?.citations || [],
          offerGeneralFallback: res?.offerGeneralFallback,
          originalQuestion: q,
        },
      ]);
    } catch (err) {
      toast.error(err?.message || 'AI Tutor request failed');
    } finally {
      setAsking(false);
    }
  };

  const handleDownloadOriginal = async () => {
    const url = await studyStudioApi.fetchFileBlobUrl(doc.id, false);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName || doc.title || 'document';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && readerContainerRef.current?.requestFullscreen) {
      readerContainerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  if (loading) return <LoadingState fullPage message="Opening Smart Document Reader..." />;
  if (!doc) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm font-bold text-slate-900 dark:text-white">Document not found</p>
        <Button variant="primary" size="sm" onClick={() => navigate('/app/learning/study-assistant')}>
          Back to Study Studio
        </Button>
      </Card>
    );
  }

  const pages = Array.isArray(doc.pages) && doc.pages.length > 0 ? doc.pages : [{ page: 1, heading: doc.title, text: '' }];
  const activePageData = pages.find((p) => p.page === currentPage) || pages[0];
  const isPdfView = doc.fileType === 'PDF' || doc.hasPreviewPdf;
  const isImageView = ['PNG', 'JPG', 'JPEG'].includes(doc.fileType);

  return (
    <div ref={readerContainerRef} className="space-y-3 pb-12">
      {/* Top Reader Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/app/learning/study-assistant')}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-500 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.title}</h1>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
              {doc.subject || 'General'} · Page {currentPage} of {pages.length}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLeftOpen((o) => !o)}
              aria-label="Toggle page navigation"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
            >
              {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono px-2 text-slate-700 dark:text-slate-200">
            {currentPage}/{pages.length}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(pages.length, p + 1))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(60, z - 15))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-500">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(200, z + 15))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setFitMode((m) => (m === 'width' ? 'page' : 'width'))}
            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] text-[11px] font-semibold text-slate-500 dark:text-slate-300 cursor-pointer"
          >
            {fitMode === 'width' ? 'Fit Width' : 'Fit Page'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleDownloadOriginal}
            title="Download original file"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <div className="hidden lg:flex items-center">
            <button
              type="button"
              onClick={() => setRightOpen((o) => !o)}
              aria-label="Toggle AI Tutor panel"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
            >
              {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher (Reader | Tutor | Notes) */}
      <div className="grid grid-cols-3 gap-1.5 lg:hidden">
        {[
          { id: 'reader', label: 'Reader' },
          { id: 'tutor', label: 'AI Tutor' },
          { id: 'notes', label: 'Notes & Highlights' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMobileTab(t.id)}
            className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              mobileTab === t.id
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-[#11182B] text-slate-500 dark:text-[#B4BFD6] border-slate-200 dark:border-[#24324E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Selected Text Action Bar */}
      {selectedText && (
        <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-indigo-200 truncate max-w-md">
            Selected: &ldquo;{selectedText}&rdquo;
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={handleSaveHighlight} className="rounded-lg text-xs">
              <Highlighter className="w-3.5 h-3.5 mr-1" /> Highlight
            </Button>
            <Button variant="outline" size="sm" onClick={handleSaveSelectionToNote} className="rounded-lg text-xs">
              <BookmarkPlus className="w-3.5 h-3.5 mr-1" /> Save Note
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setRightOpen(true);
                setMobileTab('tutor');
                setRightTab('tutor');
                handleAskTutor(`Explain this selected passage clearly:\n${selectedText}`, 'selection');
              }}
              className="rounded-lg text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Explain Selection
            </Button>
          </div>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Page Thumbnails / Search */}
        {leftOpen && (
          <Card className="hidden lg:flex lg:col-span-2 flex-col h-[680px] p-3 space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Find in pages..."
                className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {pages
                .filter((p) => !searchText.trim() || String(p.text || '').toLowerCase().includes(searchText.toLowerCase()))
                .map((p) => (
                  <button
                    key={p.page}
                    type="button"
                    onClick={() => setCurrentPage(p.page)}
                    className={`w-full p-2 rounded-lg border text-left text-xs cursor-pointer ${
                      currentPage === p.page
                        ? 'border-indigo-500 bg-indigo-500/15 text-white'
                        : 'border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] text-slate-400'
                    }`}
                  >
                    <div className="font-bold">Page {p.page}</div>
                    <div className="text-[10px] truncate">{p.heading || 'Content'}</div>
                  </button>
                ))}
            </div>
          </Card>
        )}

        {/* Center: Document Reader */}
        <Card
          onMouseUp={handleTextSelection}
          className={`${
            mobileTab === 'reader' ? 'flex' : 'hidden lg:flex'
          } ${
            leftOpen && rightOpen ? 'lg:col-span-6' : leftOpen || rightOpen ? 'lg:col-span-8' : 'lg:col-span-12'
          } flex-col h-[680px] bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] overflow-hidden`}
        >
          {isPdfView && fileUrl ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <iframe
                key={`${fileUrl}#page=${currentPage}`}
                src={`${fileUrl}#page=${currentPage}&zoom=${fitMode === 'width' ? 'page-width' : zoom}`}
                title={doc.title}
                className="w-full flex-1 bg-slate-950"
              />
              {activePageData?.text && (
                <details className="border-t border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#161E32] p-2.5 max-h-40 overflow-y-auto">
                  <summary className="text-xs font-semibold text-indigo-400 cursor-pointer">
                    Extracted Text (Page {currentPage}) — Select text to Highlight or Ask AI
                  </summary>
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-2 whitespace-pre-wrap">{activePageData.text}</p>
                </details>
              )}
            </div>
          ) : isImageView && fileUrl ? (
            <div className="flex-1 overflow-auto p-4 flex flex-col items-center gap-4">
              <img src={fileUrl} alt={doc.title} style={{ width: `${zoom}%` }} className="rounded-xl max-w-none" />
              {activePageData?.text && (
                <div className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] text-xs whitespace-pre-wrap">
                  {activePageData.text}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-5" style={{ fontSize: `${Math.max(12, Math.round((zoom / 100) * 14))}px` }}>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Page {currentPage}{activePageData?.heading ? ` — ${activePageData.heading}` : ''}
              </h2>
              <div className="whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-[#CBD5E1]">
                {activePageData?.text || 'No extracted text available for this page.'}
              </div>
            </div>
          )}
        </Card>

        {/* Right: Contextual AI Tutor & Highlights */}
        {(rightOpen || mobileTab !== 'reader') && (
          <Card
            className={`${
              mobileTab !== 'reader' ? 'flex' : 'hidden lg:flex'
            } ${
              leftOpen ? 'lg:col-span-4' : 'lg:col-span-4'
            } flex-col h-[680px] bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] overflow-hidden`}
          >
            <div className="px-3 py-2 border-b border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRightTab('tutor')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    (mobileTab === 'tutor' || (mobileTab === 'reader' && rightTab === 'tutor'))
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  AI Tutor
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('highlights')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    (mobileTab === 'notes' || (mobileTab === 'reader' && rightTab === 'highlights'))
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  Highlights ({highlights.length})
                </button>
              </div>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-[11px] text-slate-900 dark:text-white"
              >
                <option value="english">EN</option>
                <option value="hindi">HI</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>

            {(mobileTab === 'notes' || (mobileTab === 'reader' && rightTab === 'highlights')) ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {highlights.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6] p-4 text-center">
                    Select text in the reader and click Highlight to save passages.
                  </p>
                ) : (
                  highlights.map((h) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] text-indigo-400 font-semibold">
                        <button type="button" onClick={() => setCurrentPage(h.page || 1)} className="cursor-pointer hover:underline">
                          Page {h.page || 1}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await studyStudioApi.deleteHighlight(h.id);
                            setHighlights((prev) => prev.filter((x) => x.id !== h.id));
                          }}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200">&ldquo;{h.text}&rdquo;</p>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <>
                <div className="px-3 py-2 border-b border-slate-100 dark:border-[#24324E] flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAskTutor(`Summarize Page ${currentPage} of "${doc.title}".`, 'document')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 text-[11px] font-semibold cursor-pointer"
                  >
                    Summarize Page {currentPage}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {chatMessages.map((m, idx) => (
                    <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[92%] rounded-xl p-3 text-xs space-y-2 ${
                          m.sender === 'user'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-50 dark:bg-[#161E32] border border-slate-200 dark:border-[#29354D]'
                        }`}
                      >
                        {m.sender === 'user' ? (
                          <p>{m.text}</p>
                        ) : (
                          <>
                            <StudyMarkdownRenderer content={m.text} />
                            {m.offerGeneralFallback && m.originalQuestion && (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleAskTutor(m.originalQuestion, 'general')}
                                className="rounded-lg text-[11px]"
                              >
                                Switch to General Mode
                              </Button>
                            )}
                            {Array.isArray(m.citations) && m.citations.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {m.citations.map((c, ci) => (
                                  <button
                                    key={ci}
                                    type="button"
                                    onClick={() => setCurrentPage(c.page || 1)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] font-semibold cursor-pointer"
                                  >
                                    <FileText className="w-3 h-3" /> p.{c.page}
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => { e.preventDefault(); handleAskTutor(); }}
                  className="p-2.5 border-t border-slate-100 dark:border-[#24324E] flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about this document..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={asking || !chatInput.trim()} className="rounded-xl">
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </>
            )}
          </Card>
        )}
      </div>
    </div>
  );
};

export default DocumentWorkspacePage;
