import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Send,
  Sparkles,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  Layers,
  Copy,
  Check,
  Tag,
  ExternalLink,
  MessageSquare,
  Award,
  BookMarked,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuthStore } from '../stores/useAuthStore';
import {
  fetchStudentDocuments,
  askDocumentQuestion,
  generateDocumentNotes,
  generateDocumentFlashcards,
  generateDocumentQuiz,
  getPdfBlob,
  getCachedDocuments,
} from '../services/studyAssistantService';
import { toast } from 'sonner';

export const DocumentWorkspacePage = () => {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryTab = searchParams.get('tab');

  const authUser = useAuthStore((state) => state.user);
  const userId = authUser?.id || authUser?.uid || 'usr_student_alpha';

  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(
    ['chat', 'notes', 'flashcards', 'quiz'].includes(queryTab) ? queryTab : 'chat'
  );
  const [mobileView, setMobileView] = useState('both'); // 'viewer' | 'ai' | 'both'

  // Sync tab with query param changes
  useEffect(() => {
    if (queryTab && ['chat', 'notes', 'flashcards', 'quiz'].includes(queryTab)) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  // Viewer Controls State
  const [zoomLevel, setZoomLevel] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewerSearch, setViewerSearch] = useState('');

  // Chat State
  const [inputQuery, setInputQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const chatBottomRef = useRef(null);

  // Notes & Tools State
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [activeFlashcardIndex, setActiveFlashcardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [showQuizScore, setShowQuizScore] = useState(false);

  // Load document
  useEffect(() => {
    let isMounted = true;
    const loadDoc = async () => {
      setLoading(true);
      const docs = await fetchStudentDocuments(userId);
      let found = docs.find((d) => d.id === documentId);
      if (!found) {
        const cached = getCachedDocuments(userId);
        found = cached.find((d) => d.id === documentId);
      }
      if (found) {
        if (!found.fileUrl) {
          const blob = await getPdfBlob(found.id);
          if (blob) {
            found = { ...found, fileUrl: URL.createObjectURL(blob) };
          }
        }
        if (isMounted) setDocument(found);
      } else {
        toast.error('Document not found');
        navigate('/app/learning/study-assistant');
      }
      if (isMounted) setLoading(false);
    };

    loadDoc();
    return () => {
      isMounted = false;
    };
  }, [documentId, userId, navigate]);

  // Auto-generate tool content if navigated with a specific tab
  useEffect(() => {
    if (!document) return;
    if (activeTab === 'notes' && !document.savedNotes && !isGeneratingNotes) {
      handleGenerateNotes();
    } else if (
      activeTab === 'flashcards' &&
      (!document.savedFlashcards || document.savedFlashcards.length === 0)
    ) {
      handleGenerateFlashcards();
    } else if (
      activeTab === 'quiz' &&
      (!document.savedQuiz || document.savedQuiz.length === 0)
    ) {
      handleGenerateQuiz();
    }
  }, [document?.id, activeTab]);

  // Scroll chat to bottom when new message arrives
  useEffect(() => {
    if (activeTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [document?.chatHistory, activeTab]);

  const handleSendQuestion = async (textToSend) => {
    const q = textToSend || inputQuery;
    if (!q.trim() || isAsking || !document) return;

    setInputQuery('');
    setIsAsking(true);

    try {
      const result = await askDocumentQuestion({
        userId,
        document,
        question: q.trim(),
        history: document.chatHistory || [],
      });

      setDocument((prev) => ({
        ...prev,
        chatHistory: result.history,
        questionsCount: (prev.questionsCount || 0) + 1,
      }));
    } catch (err) {
      toast.error('Failed to get answer. Please try again.');
    } finally {
      setIsAsking(false);
    }
  };

  const handleGenerateNotes = async () => {
    if (!document || isGeneratingNotes) return;
    setIsGeneratingNotes(true);
    try {
      const notes = await generateDocumentNotes({ userId, document });
      setDocument((prev) => ({ ...prev, savedNotes: notes, notesCount: (prev.notesCount || 0) + 1 }));
      toast.success('Study notes generated!');
    } catch (err) {
      toast.error('Failed to generate notes');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!document) return;
    try {
      const cards = await generateDocumentFlashcards({ userId, document });
      setDocument((prev) => ({ ...prev, savedFlashcards: cards }));
      setActiveFlashcardIndex(0);
      setIsCardFlipped(false);
      toast.success('Flashcard deck created!');
    } catch (err) {
      toast.error('Failed to generate flashcards');
    }
  };

  const handleGenerateQuiz = async () => {
    if (!document) return;
    try {
      const quiz = await generateDocumentQuiz({ userId, document });
      setDocument((prev) => ({ ...prev, savedQuiz: quiz }));
      setQuizAnswers({});
      setShowQuizScore(false);
      toast.success('Practice quiz ready!');
    } catch (err) {
      toast.error('Failed to generate quiz');
    }
  };

  const handleCopyText = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        <p className="text-xs text-app-muted">Opening document workspace...</p>
      </div>
    );
  }

  if (!document) return null;

  const chatHistory = document.chatHistory || [];
  const notes = document.savedNotes;
  const flashcards = document.savedFlashcards || [];
  const quiz = document.savedQuiz || [];

  const suggestedQuestions = [
    `Summarize the key concepts of ${document.name.replace(/\.pdf$/i, '')}`,
    `What are the most important formulas & equations in this document?`,
    `What are high-probability exam questions from this material?`,
    `Explain the main trade-offs discussed in this chapter`,
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8 animate-in fade-in duration-200 bg-app-bg select-none">
      {/* Top Workspace Header Bar */}
      <header className="h-14 border-b border-app-border bg-app-card px-4 sm:px-6 flex items-center justify-between flex-shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/app/learning/study-assistant')}
            icon={<ArrowLeft className="w-4 h-4" />}
            title="Back to Study Assistant"
          >
            <span className="hidden sm:inline">Library</span>
          </Button>

          <div className="w-px h-5 bg-app-border" />

          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-app-text truncate max-w-[180px] sm:max-w-md">
              {document.name}
            </span>
            <Badge variant="brand" size="sm" className="hidden md:inline-flex">
              {document.subject || 'General'}
            </Badge>
          </div>
        </div>

        {/* View Toggle on Mobile & Tab Toggles */}
        <div className="flex items-center gap-2">
          {/* Mobile switcher: PDF vs AI */}
          <div className="lg:hidden flex items-center p-0.5 rounded-lg bg-app-input border border-app-border text-[11px]">
            <button
              type="button"
              onClick={() => setMobileView('viewer')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                mobileView === 'viewer'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => setMobileView('ai')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                mobileView === 'ai'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              AI Study
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-lg bg-app-input border border-app-border text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-xs'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('notes');
                if (!notes) handleGenerateNotes();
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-xs'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>Notes</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('flashcards');
                if (flashcards.length === 0) handleGenerateFlashcards();
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'flashcards'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-xs'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Flashcards</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('quiz');
                if (quiz.length === 0) handleGenerateQuiz();
              }}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'quiz'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-xs'
                  : 'text-app-muted hover:text-app-text'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Quiz</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Workspace Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* ============================================================ */}
        {/* LEFT PANEL: PDF Viewer & Document Controls */}
        {/* ============================================================ */}
        <div
          className={`flex-1 flex flex-col border-r border-app-border bg-slate-900/40 relative ${
            mobileView === 'ai' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* PDF Viewer Control Toolbar */}
          <div className="h-10 px-4 border-b border-app-border bg-app-card/90 flex items-center justify-between text-xs text-app-muted flex-shrink-0">
            {/* Page Navigation */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1 rounded hover:bg-app-hover text-app-text disabled:opacity-40 cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-[11px] text-app-text">
                Page {currentPage} of {document.pageCount || 14}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => p + 1)}
                className="p-1 rounded hover:bg-app-hover text-app-text cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Keyword Search in PDF */}
            <div className="hidden sm:flex items-center gap-1.5 bg-app-input border border-app-border rounded-lg px-2 py-0.5 max-w-[180px]">
              <Search className="w-3 h-3 text-app-muted" />
              <input
                type="text"
                value={viewerSearch}
                onChange={(e) => setViewerSearch(e.target.value)}
                placeholder="Find in doc..."
                className="w-full bg-transparent text-[11px] text-app-text focus:outline-none"
              />
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                className="p-1 rounded hover:bg-app-hover text-app-text cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] text-app-text w-9 text-center">
                {zoomLevel}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(200, z + 10))}
                className="p-1 rounded hover:bg-app-hover text-app-text cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(100)}
                className="p-1 rounded hover:bg-app-hover text-app-muted hover:text-app-text cursor-pointer"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Actual Embedded PDF Document Viewer */}
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-[#0d131f]/60 relative">
            {document.fileUrl ? (
              <div
                className="w-full h-full flex flex-col items-center justify-start transition-transform duration-150 origin-top"
                style={{ transform: `scale(${zoomLevel / 100})` }}
              >
                <iframe
                  src={`${document.fileUrl}#page=${currentPage}`}
                  title={document.name}
                  className="w-full h-full min-h-[550px] rounded-xl border border-white/10 shadow-2xl bg-white"
                />
              </div>
            ) : (
              <div className="max-w-md p-8 text-center space-y-3 rounded-2xl bg-app-card border border-app-border">
                <FileText className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="text-sm font-bold text-app-text">PDF Ready for Review</h4>
                <p className="text-xs text-app-muted leading-relaxed">
                  Document has been processed and indexed into your AI study workspace. You can ask detailed questions, generate chapter summaries, and practice quizzes in the side panel.
                </p>
                <Badge variant="success" size="sm">
                  Embeddings & Citations Ready
                </Badge>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT PANEL: AI Study Companion (Chat, Notes, Cards, Quiz) */}
        {/* ============================================================ */}
        <div
          className={`w-full lg:w-[480px] xl:w-[520px] flex flex-col bg-app-card border-t lg:border-t-0 border-app-border overflow-hidden select-text ${
            mobileView === 'viewer' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* TAB 1: AI DOCUMENT CHAT */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Chat Messages Stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatHistory.length === 0 ? (
                  <div className="space-y-4 py-4">
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                        <Sparkles className="w-4 h-4" />
                        <span>AI Study Assistant Active</span>
                      </div>
                      <p className="text-xs text-app-text leading-relaxed">
                        I am your personal study companion for <span className="font-semibold text-emerald-400">"{document.name}"</span>. Ask me to break down difficult formulas, clarify concepts, or give you exam-focused key points with source citations.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-app-muted block px-1">
                        Suggested Prompts
                      </span>
                      <div className="space-y-1.5">
                        {suggestedQuestions.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => handleSendQuestion(prompt)}
                            disabled={isAsking}
                            className="w-full text-left p-2.5 rounded-xl bg-app-input border border-app-border hover:border-emerald-500/40 hover:bg-app-hover text-xs text-app-text transition-colors flex items-center justify-between cursor-pointer group"
                          >
                            <span className="line-clamp-1">{prompt}</span>
                            <Send className="w-3 h-3 text-app-muted group-hover:text-emerald-400 flex-shrink-0 ml-2" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  chatHistory.map((msg, idx) => (
                    <div
                      key={msg.id || idx}
                      className={`flex flex-col ${
                        msg.sender === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl p-3.5 text-xs leading-relaxed space-y-2 ${
                          msg.sender === 'user'
                            ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-none'
                            : 'bg-app-input border border-app-border text-app-text rounded-bl-none'
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.text}</div>

                        {/* Citations Pill on AI Responses */}
                        {msg.citations && msg.citations.length > 0 && (
                          <div className="pt-2 border-t border-app-border/40 space-y-1">
                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                              Source Citations:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.citations.map((c, cIdx) => (
                                <span
                                  key={cIdx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-400 font-mono"
                                >
                                  Page {c.page}: {c.text}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {msg.sender === 'ai' && (
                        <div className="flex items-center gap-2 mt-1 px-1">
                          <button
                            type="button"
                            onClick={() => handleCopyText(msg.text, idx)}
                            className="text-[10px] text-app-muted hover:text-app-text flex items-center gap-1 transition-colors"
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}

                {isAsking && (
                  <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-app-input border border-app-border text-xs text-app-muted max-w-[80%] animate-pulse">
                    <Sparkles className="w-4 h-4 text-emerald-400 animate-spin" />
                    <span>Analyzing document & formulating answer...</span>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 border-t border-app-border bg-app-card/95">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendQuestion();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={inputQuery}
                    onChange={(e) => setInputQuery(e.target.value)}
                    placeholder="Ask a question about this document..."
                    disabled={isAsking}
                    className="flex-1 bg-app-input border border-app-border rounded-xl px-3.5 py-2.5 text-xs text-app-text placeholder:text-app-muted focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!inputQuery.trim() || isAsking}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    Ask
                  </Button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: AI NOTES & SUMMARY */}
          {activeTab === 'notes' && (
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-app-border">
                <div>
                  <h4 className="text-sm font-bold text-app-text">AI Revision Notes</h4>
                  <p className="text-xs text-app-muted">High-yield revision summary</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleGenerateNotes}
                  isLoading={isGeneratingNotes}
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Regenerate
                </Button>
              </div>

              {notes ? (
                <div className="space-y-4 text-xs leading-relaxed text-app-text">
                  {notes.sections.map((sec, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-app-input border border-app-border space-y-2">
                      <h5 className="font-bold text-emerald-400 text-xs">{sec.heading}</h5>
                      <p className="whitespace-pre-line text-app-text">{sec.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center space-y-3">
                  <BookMarked className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-xs text-app-muted">No notes generated yet for this document.</p>
                  <Button variant="primary" size="sm" onClick={handleGenerateNotes} isLoading={isGeneratingNotes}>
                    Generate Study Notes
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FLASHCARDS */}
          {activeTab === 'flashcards' && (
            <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-app-border">
                  <div>
                    <h4 className="text-sm font-bold text-app-text">Spaced Flashcards</h4>
                    <p className="text-xs text-app-muted">Mastery & formula recall</p>
                  </div>
                  {flashcards.length > 0 && (
                    <span className="text-xs font-mono text-emerald-400">
                      Card {activeFlashcardIndex + 1} of {flashcards.length}
                    </span>
                  )}
                </div>

                {flashcards.length > 0 ? (
                  <div
                    onClick={() => setIsCardFlipped((prev) => !prev)}
                    className="min-h-[220px] p-6 rounded-2xl bg-app-input border-2 border-emerald-500/30 hover:border-emerald-500/60 shadow-lg cursor-pointer flex flex-col justify-between transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-wider">
                        {isCardFlipped ? 'Answer & Explanation' : 'Question / Concept'}
                      </span>
                      <span className="text-[10px] text-app-muted">Click to flip ↷</span>
                    </div>

                    <div className="py-4 text-center">
                      <p className="text-sm sm:text-base font-bold text-app-text leading-relaxed">
                        {isCardFlipped
                          ? flashcards[activeFlashcardIndex].answer
                          : flashcards[activeFlashcardIndex].question}
                      </p>
                    </div>

                    <div className="text-right">
                      <Badge variant="secondary" size="sm">
                        {flashcards[activeFlashcardIndex].category}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center space-y-3">
                    <Layers className="w-8 h-8 text-emerald-400 mx-auto" />
                    <p className="text-xs text-app-muted">No flashcard deck ready yet.</p>
                    <Button variant="primary" size="sm" onClick={handleGenerateFlashcards}>
                      Generate Flashcards
                    </Button>
                  </div>
                )}
              </div>

              {flashcards.length > 0 && (
                <div className="pt-4 flex items-center justify-between border-t border-app-border">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={activeFlashcardIndex === 0}
                    onClick={() => {
                      setActiveFlashcardIndex((i) => Math.max(0, i - 1));
                      setIsCardFlipped(false);
                    }}
                    icon={<ChevronLeft className="w-4 h-4" />}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={activeFlashcardIndex >= flashcards.length - 1}
                    onClick={() => {
                      setActiveFlashcardIndex((i) => Math.min(flashcards.length - 1, i + 1));
                      setIsCardFlipped(false);
                    }}
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                  >
                    Next Card
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PRACTICE QUIZ */}
          {activeTab === 'quiz' && (
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-app-border">
                <div>
                  <h4 className="text-sm font-bold text-app-text">Practice Assessment</h4>
                  <p className="text-xs text-app-muted">Check your comprehension</p>
                </div>
                {quiz.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleGenerateQuiz}
                    icon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Reset
                  </Button>
                )}
              </div>

              {quiz.length > 0 ? (
                <div className="space-y-4">
                  {quiz.map((item, qIdx) => {
                    const selected = quizAnswers[item.id];
                    const isAnswered = selected !== undefined;
                    const isCorrect = selected === item.correctIndex;

                    return (
                      <div key={item.id} className="p-4 rounded-xl bg-app-input border border-app-border space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="font-semibold text-xs text-app-text">
                            {qIdx + 1}. {item.question}
                          </h5>
                          {isAnswered && (
                            <Badge variant={isCorrect ? 'success' : 'danger'} size="sm">
                              {isCorrect ? 'Correct' : 'Incorrect'}
                            </Badge>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          {item.options.map((opt, optIdx) => {
                            const isChosen = selected === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() =>
                                  setQuizAnswers((prev) => ({ ...prev, [item.id]: optIdx }))
                                }
                                className={`w-full text-left p-2.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                                  isChosen
                                    ? isAnswered
                                      ? isCorrect
                                        ? 'bg-emerald-500 text-slate-950 font-bold'
                                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                      : 'bg-emerald-500 text-slate-950 font-bold'
                                    : 'bg-app-card hover:bg-app-hover text-app-text border border-app-border'
                                }`}
                              >
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        {isAnswered && (
                          <div className="mt-2 pt-2 border-t border-app-border text-[11px] text-app-muted">
                            <span className="font-bold text-emerald-400">Explanation: </span>
                            {item.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center space-y-3">
                  <Award className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-xs text-app-muted">No quiz generated yet.</p>
                  <Button variant="primary" size="sm" onClick={handleGenerateQuiz}>
                    Generate Diagnostic Quiz
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentWorkspacePage;

