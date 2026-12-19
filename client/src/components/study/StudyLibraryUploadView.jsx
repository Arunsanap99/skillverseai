import React, { useState, useRef, useMemo, useEffect } from 'react';
import { GlobalLoader } from '../common/GlobalLoader';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  Search,
  LayoutGrid,
  List,
  FileText,
  Trash2,
  Edit3,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  RefreshCw,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi, savePdfBlob } from '../../services/studyAssistantService';
import { toast } from 'sonner';

const ALLOWED_EXTS = ['.pdf', '.docx', '.pptx', '.txt', '.md', '.png', '.jpg', '.jpeg'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;

const STAGE_LABELS = {
  uploading: 'Uploading file...',
  validating: 'Validating document...',
  extracting_text: 'Extracting text & pages...',
  running_ocr: 'Running English/Hindi OCR...',
  chunking: 'Splitting into semantic chunks...',
  generating_embeddings: 'Generating MiniLM embeddings...',
  indexing: 'Indexing in ChromaDB...',
  ready: 'Ready for AI Tutor',
  failed: 'Processing failed',
};

function formatBytes(bytes = 0) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export const StudyLibraryUploadView = ({
  documents = [],
  subjects = [],
  workspaces = [],
  onRefresh,
  onOpenNotesWithSummary,
}) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSubjectId, setUploadSubjectId] = useState('');
  const [uploadWorkspaceId, setUploadWorkspaceId] = useState('');
  const [activeJobs, setActiveJobs] = useState([]); // [{ id, fileName, file, stage, progress, error, controller }]

  // Library Search, Filter, Sort, View
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date'); // 'date' | 'name' | 'size'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const [renameDoc, setRenameDoc] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [moveWorkspaceId, setMoveWorkspaceId] = useState('');
  const [deleteDoc, setDeleteDoc] = useState(null);

  // Poll active jobs for real backend stages
  useEffect(() => {
    const running = activeJobs.filter((j) => j.jobId && j.stage !== 'ready' && j.stage !== 'failed' && j.stage !== 'cancelled');
    if (running.length === 0) return undefined;
    const timer = setInterval(async () => {
      let anyFinished = false;
      const updates = await Promise.all(
        running.map(async (item) => {
          try {
            const job = await studyStudioApi.getJobStatus(item.jobId);
            if (job?.stage === 'ready' || job?.stage === 'failed') anyFinished = true;
            return { localId: item.localId, job };
          } catch {
            return null;
          }
        })
      );
      setActiveJobs((prev) =>
        prev.map((item) => {
          const hit = updates.find((u) => u && u.localId === item.localId);
          if (!hit?.job) return item;
          return {
            ...item,
            stage: hit.job.stage,
            progress: hit.job.progress ?? item.progress,
            error: hit.job.error || null,
          };
        })
      );
      if (anyFinished) {
        onRefresh?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeJobs, onRefresh]);

  const startSingleUpload = async (file, existingLocalId = null) => {
    const ext = '.' + String(file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      toast.error(`Unsupported file type (${ext}). Allowed: ${ALLOWED_EXTS.join(', ')}`);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error(`${file.name} exceeds 25 MB limit.`);
      return;
    }

    const localId = existingLocalId || `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const controller = new AbortController();
    const subj = subjects.find((s) => s.id === uploadSubjectId);
    const ws = workspaces.find((w) => w.id === uploadWorkspaceId);

    setActiveJobs((prev) => {
      const next = prev.filter((x) => x.localId !== localId);
      return [
        { localId, fileName: file.name, file, stage: 'uploading', progress: 5, error: null, controller, jobId: null },
        ...next,
      ];
    });

    try {
      const res = await studyStudioApi.uploadDocument(
        file,
        {
          subjectId: subj?.id || '',
          subject: subj?.name || 'General',
          workspaceId: ws?.id || '',
          workspaceName: ws?.name || '',
        },
        (evt) => {
          if (!evt.total) return;
          const pct = Math.min(20, Math.round((evt.loaded / evt.total) * 20));
          setActiveJobs((prev) => prev.map((x) => (x.localId === localId ? { ...x, progress: pct } : x)));
        },
        controller.signal
      );

      if (res?.document?.id && ext === '.pdf') {
        await savePdfBlob(res.document.id, file);
      }

      setActiveJobs((prev) =>
        prev.map((x) =>
          x.localId === localId
            ? { ...x, jobId: res?.job?.id || null, stage: res?.job?.stage || 'validating', progress: 15 }
            : x
        )
      );
      await onRefresh?.();
    } catch (err) {
      const cancelled = err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED';
      setActiveJobs((prev) =>
        prev.map((x) =>
          x.localId === localId
            ? {
                ...x,
                stage: cancelled ? 'cancelled' : 'failed',
                error: cancelled ? 'Cancelled by user' : err?.response?.data?.error?.message || err?.message || 'Upload failed',
              }
            : x
        )
      );
    }
  };

  const handleFilesSelected = (fileList) => {
    Array.from(fileList || []).forEach((f) => startSingleUpload(f));
  };

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = documents.filter((d) => {
      if (typeFilter !== 'all' && String(d.fileType || '').toLowerCase() !== typeFilter) return false;
      if (statusFilter !== 'all' && String(d.status || '').toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.subject || '').toLowerCase().includes(q) ||
        String(d.workspaceName || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return String(a.title || '').localeCompare(String(b.title || ''));
      if (sortBy === 'size') return (Number(b.fileSize) || 0) - (Number(a.fileSize) || 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [documents, search, typeFilter, statusFilter, sortBy]);

  const handleSaveRename = async (e) => {
    e.preventDefault();
    if (!renameDoc || !renameTitle.trim()) return;
    const ws = workspaces.find((w) => w.id === moveWorkspaceId);
    await studyStudioApi.updateDocument(renameDoc.id, {
      title: renameTitle.trim(),
      workspaceId: ws ? ws.id : renameDoc.workspaceId || '',
      workspaceName: ws ? ws.name : renameDoc.workspaceName || '',
    });
    toast.success('Document updated');
    setRenameDoc(null);
    await onRefresh?.();
  };

  const handleConfirmDelete = async () => {
    if (!deleteDoc) return;
    await studyStudioApi.deleteDocument(deleteDoc.id);
    toast.success('Document & indexed vectors deleted');
    setDeleteDoc(null);
    await onRefresh?.();
  };

  return (
    <div className="space-y-6">
      {/* Upload Dropzone Card */}
      <Card className="p-5 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Upload &amp; Process Study Material</h2>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              Supports PDF, DOCX, PPTX, TXT, Markdown, PNG/JPG/JPEG (English &amp; Hindi OCR, max 25 MB)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={uploadSubjectId}
              onChange={(e) => setUploadSubjectId(e.target.value)}
              aria-label="Select subject for upload"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              <option value="">Subject: General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              value={uploadWorkspaceId}
              onChange={(e) => setUploadWorkspaceId(e.target.value)}
              aria-label="Select workspace for upload"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-xs text-slate-900 dark:text-white"
            >
              <option value="">No Workspace</option>
              {workspaces.filter((w) => !w.archived).map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFilesSelected(e.dataTransfer.files); }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-500/10'
              : 'border-slate-300 dark:border-[#303C50] hover:border-indigo-500/50 bg-slate-50/50 dark:bg-[#161E32]/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg"
            onChange={(e) => { handleFilesSelected(e.target.files); e.target.value = ''; }}
            className="hidden"
          />
          <UploadCloud className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800 dark:text-white">
            Drag &amp; drop files here, or click to browse
          </p>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-1">
            Files are extracted, OCR-scanned if needed, chunked, and indexed into ChromaDB
          </p>
        </div>

        {/* Active Upload / Processing Timeline */}
        {activeJobs.length > 0 && (
          <div className="space-y-2">
            {activeJobs.map((job) => (
              <div
                key={job.localId}
                className="p-3 rounded-xl border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    {job.stage === 'ready' ? (
                      <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    ) : job.stage === 'failed' || job.stage === 'cancelled' ? (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <GlobalLoader variant="button" inline />
                    )}
                    <span className="truncate">{job.fileName}</span>
                    <span className="text-[11px] font-mono text-indigo-400 shrink-0">
                      {STAGE_LABELS[job.stage] || job.stage}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#24324E] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        job.stage === 'failed' ? 'bg-rose-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${job.stage === 'ready' ? 100 : job.progress || 10}%` }}
                    />
                  </div>
                  {job.error && <p className="text-[11px] text-rose-400">{job.error}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {job.stage === 'uploading' && (
                    <button
                      type="button"
                      onClick={() => job.controller?.abort()}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-[#303C50] text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  {(job.stage === 'failed' || job.stage === 'cancelled') && (
                    <button
                      type="button"
                      onClick={() => startSingleUpload(job.file, job.localId)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Retry
                    </button>
                  )}
                  {(job.stage === 'ready' || job.stage === 'failed' || job.stage === 'cancelled') && (
                    <button
                      type="button"
                      onClick={() => setActiveJobs((prev) => prev.filter((x) => x.localId !== job.localId))}
                      className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Document Library Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, subject, or workspace..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by file type"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Types</option>
            {['pdf', 'docx', 'pptx', 'txt', 'md', 'png', 'jpg', 'jpeg'].map((t) => (
              <option key={t} value={t}>{t.toUpperCase()}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs text-slate-900 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="ready">Ready</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort documents"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs text-slate-900 dark:text-white"
          >
            <option value="date">Sort: Newest</option>
            <option value="name">Sort: Name</option>
            <option value="size">Sort: Size</option>
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Documents Grid or List */}
      {filteredDocs.length === 0 ? (
        <Card className="p-10 text-center space-y-2 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <FileText className="w-8 h-8 text-indigo-500 mx-auto opacity-80" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No documents found</p>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Upload a document above or clear your filters.</p>
        </Card>
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {filteredDocs.map((doc) => (
            <Card
              key={doc.id}
              className={`p-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] ${
                viewMode === 'list' ? 'flex flex-col sm:flex-row sm:items-center justify-between gap-3' : 'flex flex-col justify-between gap-3'
              }`}
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-[#93A3FF]">
                    {doc.fileType || 'PDF'}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      doc.status === 'ready'
                        ? 'bg-indigo-500/10 text-indigo-400'
                        : doc.status === 'failed'
                          ? 'bg-rose-500/10 text-rose-400'
                          : 'bg-amber-500/10 text-amber-400'
                    }`}
                  >
                    {doc.status === 'ready' ? 'Ready' : doc.status === 'failed' ? 'Failed' : doc.processingStage || 'Processing'}
                  </span>
                  {doc.usedOcr && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-400">OCR</span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.title}</h3>
                <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">
                  {doc.subject || 'General'}
                  {doc.workspaceName ? ` · ${doc.workspaceName}` : ''}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-[#94A3B8]">
                  {formatBytes(doc.fileSize)}
                  {doc.pageCount ? ` · ${doc.pageCount} pages` : ''}
                  {doc.createdAt ? ` · ${new Date(doc.createdAt).toLocaleDateString()}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/app/learning/study-assistant/${doc.id}`)}
                  className="rounded-lg text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1" />
                  Open Reader
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenNotesWithSummary?.(doc)}
                  className="rounded-lg text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1" />
                  Summary
                </Button>
                <button
                  type="button"
                  onClick={() => { setRenameDoc(doc); setRenameTitle(doc.title || ''); setMoveWorkspaceId(doc.workspaceId || ''); }}
                  aria-label={`Rename or move ${doc.title}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-400 hover:text-white cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDoc(doc)}
                  aria-label={`Delete ${doc.title}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-[#303C50] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rename / Move Modal */}
      {renameDoc && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveRename} className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Rename / Move Document</h3>
            <input
              type="text"
              required
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            />
            <select
              value={moveWorkspaceId}
              onChange={(e) => setMoveWorkspaceId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            >
              <option value="">No Workspace</option>
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setRenameDoc(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save</Button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteDoc && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Document?</h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              This will permanently remove &ldquo;{deleteDoc.title}&rdquo;, its stored file, and ChromaDB embeddings.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setDeleteDoc(null)}>Cancel</Button>
              <Button type="button" variant="primary" size="sm" onClick={handleConfirmDelete} className="bg-rose-600 hover:bg-rose-500">
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudyLibraryUploadView;
