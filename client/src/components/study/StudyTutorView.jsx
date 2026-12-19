import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  Square,
  Copy,
  Check,
  BookmarkPlus,
  Bot,
  FileText,
  Globe2,
  Layers,
  History,
  Sparkles,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { StudyMarkdownRenderer } from './StudyMarkdownRenderer';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

const TUTOR_MODES = [
  { id: 'general', title: 'Chat Tutor', desc: 'Ask any doubt or topic', icon: Bot },
  { id: 'document', title: 'Learn from PDF', desc: 'Upload & study with AI', icon: FileText },
  { id: 'research', title: 'Web Research', desc: 'Get latest & trusted info', icon: Globe2 },
  { id: 'explorer', title: 'Topic Explorer', desc: 'Browse subjects & topics', icon: Layers },
  { id: 'sessions', title: 'My Sessions', desc: 'History & saved chats', icon: History },
];

export const StudyTutorView = ({
  documents = [],
  workspaces = [],
  subjects = [],
  initialDocumentId = '',
  initialWorkspaceId = '',
  initialSelectedText = '',
  initialContext = null,
  onSaveToNote,
  onSwitchView,
}) => {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState(initialDocumentId || initialContext?.documentId ? 'document' : 'general');
  const [language, setLanguage] = useState('english');
  const [responseStyle, setResponseStyle] = useState('Detailed');
  const [explanationLevel, setExplanationLevel] = useState('Step by Step');
  const [addExamples, setAddExamples] = useState(true);

  const [selectedDocId, setSelectedDocId] = useState(initialContext?.documentId || initialDocumentId);
  const [selectedSubject, setSelectedSubject] = useState(subjects[0]?.name || 'Operating Systems');
  const [topicInput, setTopicInput] = useState('');

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(initialContext?.question || '');
  const [activeContext, setActiveContext] = useState(initialContext || null);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    studyStudioApi.getConversations().then(setConversations).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialContext) {
      setActiveContext(initialContext);
      if (initialContext.documentId) {
        setSelectedDocId(initialContext.documentId);
        setSubTab('document');
      }
      if (initialContext.question) setInput(initialContext.question);
    }
  }, [initialContext]);

  const readyDocs = documents.filter((d) => d.status === 'ready');

  const askQuestion = async (questionText, overrideMode = null) => {
    const q = String(questionText || input).trim();
    if (!q || loading) return;
    const apiMode =
      overrideMode || (subTab === 'document' ? 'document' : initialSelectedText ? 'selection' : 'general');
    const userMsg = { sender: 'user', text: q, ts: new Date().toISOString() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const targetDoc = documents.find((d) => d.id === selectedDocId);
      const styledQuestion = `${q} (Style: ${responseStyle}, Level: ${explanationLevel}${addExamples ? ', include real-life examples' : ''})`;
      const data = await studyStudioApi.askTutor(
        {
          question: styledQuestion,
          mode: apiMode,
          language,
          documentId: apiMode === 'document' ? selectedDocId : '',
          workspaceId: initialWorkspaceId || '',
          documentTitle: targetDoc?.title || '',
          selectedText: apiMode === 'selection' ? initialSelectedText : '',
          contextType: activeContext?.contextType || '',
          contextPayload: activeContext?.contextPayload || null,
          history: nextHistory.slice(-8),
        },
        controller.signal
      );

      const aiMsg = {
        sender: 'assistant',
        text: data?.reply || 'No response received.',
        citations: Array.isArray(data?.citations) ? data.citations : [],
        grounded: Boolean(data?.grounded),
        offerGeneralFallback: Boolean(data?.offerGeneralFallback),
        originalQuestion: q,
        ts: new Date().toISOString(),
      };
      const finalMsgs = [...nextHistory, aiMsg];
      setMessages(finalMsgs);

      studyStudioApi
        .saveConversation({
          title: q.slice(0, 60),
          mode: apiMode,
          documentId: selectedDocId,
          messages: finalMsgs,
        })
        .then(() => studyStudioApi.getConversations().then(setConversations))
        .catch(() => {});
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.name !== 'AbortError') {
        toast.error(err?.message || 'AI Tutor request failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[#E6E8F5] dark:border-[#24324E] bg-gradient-to-r from-[#F5F3FF] via-[#EFEAFF] to-[#E9E4FF] dark:from-[#12192E] dark:to-[#192040] p-5 sm:p-6 flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="space-y-2.5 max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] dark:bg-[#6D4AFF]/20 text-[#6D4AFF] text-xs font-bold">
            <Bot className="w-3.5 h-3.5" /> AI Tutor
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-white">
            Your Personal AI Study Tutor ✨
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#B4BFD6]">
            Learn any topic, solve doubts, explore from PDFs or the web, and get step-by-step explanations.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {['Explain', 'Practice', 'Research', 'Summarize'].map((b) => (
              <span key={b} className="px-3 py-1 rounded-full bg-white/90 dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#303C50] text-[11px] font-bold text-[#374151] dark:text-[#CBD5E1]">
                {b}
              </span>
            ))}
          </div>
        </div>

        <div className="hidden lg:flex items-center justify-center shrink-0">
          <svg width="190" height="125" viewBox="0 0 190 125" fill="none" aria-hidden="true">
            <rect x="44" y="18" width="112" height="72" rx="10" fill="#1E1B4B" stroke="#8B5CF6" strokeWidth="3" />
            <circle cx="88" cy="52" r="6" fill="#A5F3FC" />
            <circle cx="112" cy="52" r="6" fill="#A5F3FC" />
            <path d="M90 66Q100 72 110 66" stroke="#A5F3FC" strokeWidth="3" strokeLinecap="round" />
            <path d="M30 94H170L158 108H42L30 94Z" fill="#DDD6FE" />
            <rect x="14" y="54" width="32" height="10" rx="3" fill="#818CF8" />
            <rect x="12" y="66" width="36" height="10" rx="3" fill="#C4B5FD" />
          </svg>
        </div>
      </div>

      {/* 5 Mode Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {TUTOR_MODES.map((m) => {
          const Icon = m.icon;
          const active = subTab === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                if (m.id === 'research') {
                  onSwitchView?.('research');
                } else {
                  setSubTab(m.id);
                }
              }}
              className={`text-left rounded-2xl p-3 border transition-all cursor-pointer flex items-center gap-3 ${
                active
                  ? 'bg-white dark:bg-[#11182B] border-[#6D4AFF] shadow-[0_6px_18px_-6px_rgba(109,74,255,0.28)]'
                  : 'bg-white dark:bg-[#11182B] border-[#E6E8F5] dark:border-[#24324E] hover:border-[#6D4AFF]/40'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-[#6D4AFF] text-white' : 'bg-[#F5F6FC] dark:bg-[#161E32] text-[#6D4AFF]'}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111827] dark:text-white truncate">{m.title}</div>
                <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] truncate">{m.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Choose Topic + Quick Actions */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-3">
            <div className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#6D4AFF]" /> Choose Topic
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#6B7280]">Subject / Document</label>
              {subTab === 'document' ? (
                <select value={selectedDocId} onChange={(e) => setSelectedDocId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white">
                  <option value="">Select Ready PDF...</option>
                  {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              ) : (
                <input type="text" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white" />
              )}
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#6B7280]">Topic</label>
              <input type="text" value={topicInput} onChange={(e) => setTopicInput(e.target.value)} placeholder="e.g. Process Scheduling" className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white" />
            </div>
            <button
              type="button"
              onClick={() => askQuestion(`Teach me ${topicInput || selectedSubject} step by step.`)}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Start Learning</span> <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#6D4AFF]" /> Quick Actions
            </div>
            <div className="grid grid-cols-2 gap-2">
              {['Explain Concept', 'Solve Questions', 'Give Examples', 'Create Notes'].map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => askQuestion(`${act} for ${topicInput || selectedSubject}`)}
                  className="p-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer text-left"
                >
                  {act}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Center: Main AI Tutor Chat */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 flex flex-col h-[580px]">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF8] dark:border-[#24324E]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#111827] dark:text-white">AI Tutor</span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">● Online</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#F5F6FC] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#303C50] text-[10px] font-bold text-[#6D4AFF]">
              Gemini 2.5
            </span>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
            {subTab === 'sessions' ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#111827] dark:text-white">Saved Sessions ({conversations.length})</div>
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setMessages(c.messages || []); setSubTab('general'); }}
                    className="w-full text-left p-3 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[#F5F6FC] dark:bg-[#161E32] text-xs text-[#1F2937] dark:text-[#E2E8F0]">
                  <div className="font-bold mb-1">👋 Hi! I&apos;m your AI Tutor.</div>
                  Ask a question, select a PDF, or choose a topic to start learning.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    'Explain with example',
                    'Solve a problem',
                    'Summarize a topic',
                    'Create study notes',
                    'Compare concepts',
                    'Give practice questions',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => askQuestion(`${chip}: ${topicInput || selectedSubject}`)}
                      className="px-2.5 py-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-[11px] font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer text-left"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs ${
                      m.sender === 'user'
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F5F6FC] dark:bg-[#161E32] text-[#111827] dark:text-[#E2E8F0]'
                    }`}
                  >
                    {m.sender === 'assistant' ? <StudyMarkdownRenderer content={m.text} /> : m.text}
                    {m.offerGeneralFallback && (
                      <button
                        type="button"
                        onClick={() => askQuestion(m.originalQuestion, 'general')}
                        className="mt-2 px-3 py-1 rounded-lg bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Answer in General Mode
                      </button>
                    )}
                    {Array.isArray(m.citations) && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {m.citations.map((c, cIdx) => (
                          <button
                            key={cIdx}
                            type="button"
                            onClick={() => navigate(`/app/learning/study-assistant/${c.documentId}?page=${c.page || 1}`)}
                            className="px-2 py-0.5 rounded bg-[#EDE9FE] text-[#6D4AFF] text-[10px] font-bold cursor-pointer"
                          >
                            {c.title} • p.{c.page}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {m.sender === 'assistant' && (
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-[#6B7280]">
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard.writeText(m.text); setCopiedIdx(idx); setTimeout(() => setCopiedIdx(null), 1500); }}
                        className="inline-flex items-center gap-1 hover:text-[#6D4AFF] cursor-pointer"
                      >
                        {copiedIdx === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copy
                      </button>
                      {onSaveToNote && (
                        <button
                          type="button"
                          onClick={() => onSaveToNote({ title: m.originalQuestion || 'AI Tutor Note', content: m.text, documentId: selectedDocId })}
                          className="inline-flex items-center gap-1 hover:text-[#6D4AFF] cursor-pointer"
                        >
                          <BookmarkPlus className="w-3 h-3" /> Save to Notes
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); askQuestion(); }}
            className="pt-3 border-t border-[#ECEEF8] dark:border-[#24324E] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about your topic..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white"
            />
            {loading ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="p-2.5 rounded-xl bg-rose-500 text-white cursor-pointer">
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" disabled={!input.trim()} className="p-2.5 rounded-xl bg-[#6D4AFF] text-white cursor-pointer disabled:opacity-50">
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {/* Right: Suggested Prompts + Learning Controls */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#6D4AFF]" /> Suggested Prompts
            </div>
            {[
              'Explain key algorithms step by step',
              'Compare time and space complexity',
              'Why is this concept important?',
              'Give real-life examples',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => askQuestion(p)}
                className="w-full text-left px-3 py-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#6D4AFF] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">{p}</span>
                <ArrowRight className="w-3 h-3 text-[#6D4AFF] shrink-0" />
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-3">
            <div className="text-xs font-bold text-[#111827] dark:text-white">Learning Controls</div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-[#6B7280]">Response Style</label>
              <select value={responseStyle} onChange={(e) => setResponseStyle(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white">
                <option value="Detailed">Detailed</option>
                <option value="Concise">Concise</option>
                <option value="Exam-Ready">Exam-Ready</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-[#6B7280]">Explanation Level</label>
              <select value={explanationLevel} onChange={(e) => setExplanationLevel(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white">
                <option value="Step by Step">Step by Step</option>
                <option value="Beginner">Beginner</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-[#6B7280]">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#303C50] bg-[#FAF9FF] dark:bg-[#161E32] text-xs text-[#111827] dark:text-white">
                <option value="english">English</option>
                <option value="hindi">Hindi (हिन्दी)</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>
            <label className="flex items-center justify-between text-xs font-medium text-[#374151] dark:text-[#CBD5E1] cursor-pointer">
              <span>Add Examples</span>
              <input type="checkbox" checked={addExamples} onChange={(e) => setAddExamples(e.target.checked)} className="accent-[#6D4AFF]" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
