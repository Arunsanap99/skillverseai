import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderPlus,
  BookPlus,
  Search,
  Star,
  Archive,
  ArchiveRestore,
  Trash2,
  Edit3,
  FolderOpen,
  FileText,
  StickyNote,
  X,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { studyStudioApi } from '../../services/studyAssistantService';
import { toast } from 'sonner';

export const StudyWorkspacesView = ({
  subjects = [],
  workspaces = [],
  documents = [],
  notes = [],
  onRefresh,
  onOpenTutorForWorkspace,
}) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('active'); // 'active' | 'favorites' | 'archived'
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');

  // Subject & Workspace Modals
  const [subjectModal, setSubjectModal] = useState(null); // null | { mode: 'create'|'edit', item? }
  const [wsModal, setWsModal] = useState(null);
  const [openWs, setOpenWs] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredWorkspaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaces.filter((w) => {
      if (filterMode === 'archived' && !w.archived) return false;
      if (filterMode !== 'archived' && w.archived) return false;
      if (filterMode === 'favorites' && !w.favorite) return false;
      if (selectedSubjectFilter !== 'all' && w.subjectId !== selectedSubjectFilter) return false;
      if (!q) return true;
      return (
        String(w.name || '').toLowerCase().includes(q) ||
        String(w.subjectName || '').toLowerCase().includes(q) ||
        String(w.description || '').toLowerCase().includes(q)
      );
    });
  }, [workspaces, search, filterMode, selectedSubjectFilter]);

  const openCreateSubject = () => {
    setFormName('');
    setFormDesc('');
    setSubjectModal({ mode: 'create' });
  };

  const openEditSubject = (subj) => {
    setFormName(subj.name || '');
    setFormDesc(subj.description || '');
    setSubjectModal({ mode: 'edit', item: subj });
  };

  const openCreateWorkspace = () => {
    setFormName('');
    setFormDesc('');
    setFormSubjectId(subjects[0]?.id || '');
    setWsModal({ mode: 'create' });
  };

  const openEditWorkspace = (ws) => {
    setFormName(ws.name || '');
    setFormDesc(ws.description || '');
    setFormSubjectId(ws.subjectId || '');
    setWsModal({ mode: 'edit', item: ws });
  };

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    if (!formName.trim()) return;
    try {
      setSaving(true);
      if (subjectModal.mode === 'create') {
        await studyStudioApi.createSubject({ name: formName.trim(), description: formDesc.trim() });
        toast.success('Subject created');
      } else {
        await studyStudioApi.updateSubject(subjectModal.item.id, { name: formName.trim(), description: formDesc.trim() });
        toast.success('Subject updated');
      }
      setSubjectModal(null);
      await onRefresh();
    } catch (err) {
      toast.error(err?.message || 'Failed to save subject');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWorkspace = async (e) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const subj = subjects.find((s) => s.id === formSubjectId);
    try {
      setSaving(true);
      if (wsModal.mode === 'create') {
        await studyStudioApi.createWorkspace({
          name: formName.trim(),
          description: formDesc.trim(),
          subjectId: subj?.id || '',
          subjectName: subj?.name || 'General',
        });
        toast.success('Workspace created');
      } else {
        await studyStudioApi.updateWorkspace(wsModal.item.id, {
          name: formName.trim(),
          description: formDesc.trim(),
          subjectId: subj?.id || '',
          subjectName: subj?.name || 'General',
        });
        toast.success('Workspace updated');
      }
      setWsModal(null);
      await onRefresh();
    } catch (err) {
      toast.error(err?.message || 'Failed to save workspace');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (ws) => {
    await studyStudioApi.updateWorkspace(ws.id, { favorite: !ws.favorite });
    await onRefresh();
  };

  const handleToggleArchive = async (ws) => {
    await studyStudioApi.updateWorkspace(ws.id, { archived: !ws.archived });
    toast.success(ws.archived ? 'Workspace restored' : 'Workspace archived');
    await onRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'subject') {
        await studyStudioApi.deleteSubject(deleteTarget.id);
        toast.success('Subject deleted');
      } else {
        await studyStudioApi.deleteWorkspace(deleteTarget.id);
        if (openWs?.id === deleteTarget.id) setOpenWs(null);
        toast.success('Workspace deleted');
      }
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">My Subjects &amp; Workspaces</h1>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
            Organize courses, documents, notes, and AI tutor sessions
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={openCreateSubject} className="rounded-xl">
            <BookPlus className="w-4 h-4 mr-1.5" />
            New Subject
          </Button>
          <Button variant="primary" size="sm" onClick={openCreateWorkspace} className="rounded-xl">
            <FolderPlus className="w-4 h-4 mr-1.5" />
            New Workspace
          </Button>
        </div>
      </div>

      {/* Subjects Strip */}
      <Card className="p-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            Subjects ({subjects.length})
          </span>
        </div>
        {subjects.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
            No subjects yet. Click &ldquo;New Subject&rdquo; to create your first subject.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                selectedSubjectFilter === 'all'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-[#161E32] text-slate-600 dark:text-[#B4BFD6] border-slate-200 dark:border-[#303C50]'
              }`}
            >
              All Subjects
            </button>
            {subjects.map((subj) => (
              <div
                key={subj.id}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  selectedSubjectFilter === subj.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-[#161E32] text-slate-700 dark:text-[#CBD5E1] border-slate-200 dark:border-[#303C50]'
                }`}
              >
                <button type="button" onClick={() => setSelectedSubjectFilter(subj.id)} className="cursor-pointer">
                  {subj.name}
                </button>
                <button
                  type="button"
                  onClick={() => openEditSubject(subj)}
                  aria-label={`Rename ${subj.name}`}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ type: 'subject', id: subj.id, name: subj.name })}
                  aria-label={`Delete ${subj.name}`}
                  className="opacity-70 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspaces by name or subject..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { id: 'active', label: 'Active' },
            { id: 'favorites', label: 'Favorites' },
            { id: 'archived', label: 'Archived' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                filterMode === f.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-[#11182B] text-slate-600 dark:text-[#B4BFD6] border-slate-200 dark:border-[#303C50]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace Cards Grid */}
      {filteredWorkspaces.length === 0 ? (
        <Card className="p-10 text-center space-y-3 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]">
          <FolderOpen className="w-9 h-9 text-indigo-500 mx-auto opacity-80" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No workspaces match your filter</p>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
            Create a workspace to organize documents, highlights, and notes for a topic.
          </p>
          <Button variant="primary" size="sm" onClick={openCreateWorkspace} className="rounded-xl">
            Create Workspace
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkspaces.map((ws) => {
            const wsDocs = documents.filter((d) => d.workspaceId === ws.id);
            const wsNotes = notes.filter((n) => n.workspaceId === ws.id);
            return (
              <Card
                key={ws.id}
                className="p-5 flex flex-col justify-between gap-4 bg-white dark:bg-[#11182B] border-slate-200/90 dark:border-[#24324E]"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-[#93A3FF]">
                      {ws.subjectName || 'General'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(ws)}
                      aria-label="Toggle favorite workspace"
                      className="text-slate-400 hover:text-amber-400 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${ws.favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{ws.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6] line-clamp-2">
                    {ws.description || 'Workspace for study materials, AI tutor, and notes.'}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#24324E]">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    <span>{wsDocs.length} docs · {wsNotes.length} notes</span>
                    <span>{ws.updatedAt ? new Date(ws.updatedAt).toLocaleDateString() : ''}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="primary" size="sm" onClick={() => setOpenWs(ws)} className="flex-1 rounded-lg text-xs">
                      Open
                    </Button>
                    <button
                      type="button"
                      onClick={() => openEditWorkspace(ws)}
                      aria-label={`Rename ${ws.name}`}
                      className="p-2 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-500 hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleArchive(ws)}
                      aria-label={ws.archived ? 'Restore workspace' : 'Archive workspace'}
                      className="p-2 rounded-lg border border-slate-200 dark:border-[#303C50] text-slate-500 hover:text-white cursor-pointer"
                    >
                      {ws.archived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'workspace', id: ws.id, name: ws.name })}
                      aria-label={`Delete ${ws.name}`}
                      className="p-2 rounded-lg border border-slate-200 dark:border-[#303C50] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Open Workspace Detail Drawer / Panel */}
      {openWs && (
        <Card className="p-5 space-y-4 bg-white dark:bg-[#11182B] border-indigo-500/40">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {openWs.name} <span className="text-xs font-normal text-slate-400">({openWs.subjectName || 'General'})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Workspace documents &amp; notes</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => onOpenTutorForWorkspace(openWs)} className="rounded-lg text-xs">
                Ask AI Tutor in Workspace
              </Button>
              <button type="button" onClick={() => setOpenWs(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                <span>Documents ({documents.filter((d) => d.workspaceId === openWs.id).length})</span>
              </div>
              {documents.filter((d) => d.workspaceId === openWs.id).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => navigate(`/app/learning/study-assistant/${doc.id}`)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] text-left text-xs flex items-center justify-between cursor-pointer hover:border-indigo-500/40"
                >
                  <span className="truncate font-medium text-slate-900 dark:text-white">{doc.title}</span>
                  <span className="text-[10px] text-indigo-400 shrink-0 ml-2">Open →</span>
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-indigo-400" />
                <span>Notes ({notes.filter((n) => n.workspaceId === openWs.id).length})</span>
              </div>
              {notes.filter((n) => n.workspaceId === openWs.id).map((n) => (
                <div key={n.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-[#29354D] bg-slate-50 dark:bg-[#161E32] text-xs">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{n.title}</div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Subject Modal */}
      {subjectModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveSubject} className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {subjectModal.mode === 'create' ? 'Create Subject' : 'Rename Subject'}
            </h3>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Subject name (e.g. Operating Systems)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            />
            <textarea
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setSubjectModal(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </div>
          </form>
        </div>
      )}

      {/* Workspace Modal */}
      {wsModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveWorkspace} className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {wsModal.mode === 'create' ? 'Create Workspace' : 'Edit Workspace'}
            </h3>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Workspace name (e.g. Module 2: Deadlocks)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            />
            <select
              value={formSubjectId}
              onChange={(e) => setFormSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            >
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <textarea
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#303C50] bg-slate-50 dark:bg-[#161E32] text-sm text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setWsModal(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-[#303C50] bg-white dark:bg-[#11182B] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete {deleteTarget.type}?</h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              Are you sure you want to delete &ldquo;{deleteTarget.name}&rdquo;?
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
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

export default StudyWorkspacesView;
