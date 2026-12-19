import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe2,
  Search,
  ExternalLink,
  FileText,
  Download,
  BookmarkPlus,
  Bot,
  Trash2,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { StudyMarkdownRenderer } from './StudyMarkdownRenderer';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

export const StudyDeepResearchView = ({
  documents = [],
  workspaces = [],
  sessions = [],
  onRefresh,
  onAskTutorContext,
}) => {
  const navigate = useNavigate();
  const readyDocs = documents.filter((d) => d.status === 'ready');

  const [question, setQuestion] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [includeExternal, setIncludeExternal] = useState(true);
  const [running, setRunning] = useState(false);
  const [activeId, setActiveId] = useState(sessions[0]?.id || '');

  useEffect(() => {
    if (!activeId && sessions.length > 0) setActiveId(sessions[0].id);
  }, [sessions, activeId]);

  const active = sessions.find((s) => s.id === activeId) || sessions[0] || null;

  const handleResearch = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      toast.error('Enter a research question');
      return;
    }
    try {
      setRunning(true);
      const created = await studyStudioApi.runDeepResearch({
        question: question.trim(),
        documentId,
        workspaceId,
        includeExternal,
      });
      toast.success('Research report generated');
      setQuestion('');
      if (created?.id) setActiveId(created.id);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Research failed');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveToNotes = async () => {
    if (!active) return;
    await studyStudioApi.createNote({
      title: `Research: ${active.question.slice(0, 60)}`,
      content: active.report,
      documentId: active.documentId || '',
    });
    toast.success('Research saved to Smart Notes');
    await onRefresh?.();
  };

  const handleExportMd = () => {
    if (!active) return;
    const blob = new Blob([`# ${active.question}\n\n${active.report}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research_${active.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const suggestedTopics = [
    'Compare FCFS, SJF, and Round Robin CPU Scheduling with turnaround trade-offs',
    'Explain B+ Tree Indexing vs Hash Indexing for database range queries',
    'Analyze Deadlock Prevention vs Banker Algorithm Avoidance in OS',
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#6D4AFF] to-[#7C3AED] text-white flex items-center justify-center shadow-md shrink-0">
          <Globe2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] dark:text-white">
            Deep Research Studio
          </h1>
          <p className="text-xs text-[#4B5563] dark:text-[#B4BFD6]">
            Compare uploaded PDFs against verified OpenAlex &amp; arXiv academic literature with separated citations
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {suggestedTopics.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => setQuestion(prompt)}
            className="px-3 py-1.5 rounded-full border border-[#E6E8F5] dark:border-[#24324E] bg-white dark:bg-[#11182B] text-[11px] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      <Card className="p-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
        <form onSubmit={handleResearch} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Research Question</label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How do AVL trees compare to Red-Black trees for write-heavy workloads?"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Document</label>
            <select value={documentId} onChange={(e) => setDocumentId(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
              <option value="">All Docs</option>
              {readyDocs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">Workspace</label>
            <select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white">
              <option value="">Any Workspace</option>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer shrink-0">
              <input type="checkbox" checked={includeExternal} onChange={(e) => setIncludeExternal(e.target.checked)} />
              OpenAlex/arXiv
            </label>
            <Button type="submit" variant="primary" size="sm" disabled={running} className="flex-1 rounded-xl">
              <Search className="w-3.5 h-3.5 mr-1" />
              {running ? 'Researching...' : 'Research'}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 p-4 space-y-2.5 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Saved Sessions ({sessions.length})</div>
          <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
            {sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`p-3 rounded-xl border cursor-pointer flex items-start justify-between gap-2 ${
                  active?.id === s.id
                    ? 'border-indigo-500/60 bg-indigo-500/10'
                    : 'border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32]'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">{s.question}</div>
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    await studyStudioApi.deleteResearchSession(s.id);
                    if (activeId === s.id) setActiveId('');
                    onRefresh?.();
                  }}
                  className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-8 p-5 space-y-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          {!active ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Ask a research question above to generate a cited report.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#24324E]">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{active.question}</h2>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={handleSaveToNotes}><BookmarkPlus className="w-3.5 h-3.5 mr-1" /> Save Note</Button>
                  <Button size="sm" variant="outline" onClick={handleExportMd}><Download className="w-3.5 h-3.5 mr-1" /> .md</Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAskTutorContext?.({ contextType: 'research', documentId: active.documentId || '', question: `Discuss findings for: ${active.question}`, contextPayload: { report: active.report?.slice(0, 1200) } })}
                  >
                    <Bot className="w-3.5 h-3.5 mr-1" /> Tutor
                  </Button>
                </div>
              </div>

              <StudyMarkdownRenderer content={active.report} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-[#24324E]">
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Document Evidence ({active.documentCitations?.length || 0})
                  </div>
                  {(active.documentCitations || []).map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => navigate(`/app/learning/study-assistant/${c.documentId}?page=${c.page || 1}`)}
                      className="w-full text-left p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs cursor-pointer"
                    >
                      <div className="font-bold text-emerald-300 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {c.title} (Page {c.page})
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{c.excerpt}</p>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                    External Academic Sources ({active.externalCitations?.length || 0})
                  </div>
                  {(active.externalCitations || []).map((e, idx) => (
                    <a
                      key={idx}
                      href={e.url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="block p-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 text-xs hover:border-indigo-400/50"
                    >
                      <div className="font-bold text-indigo-300 flex items-center justify-between gap-1">
                        <span className="truncate">{e.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{e.source} {e.year ? `• ${e.year}` : ''}</div>
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
