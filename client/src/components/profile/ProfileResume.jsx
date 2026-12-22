import React, { useEffect, useState } from 'react';
import { FileText, CloudUpload, Download, Trash2, Plus } from 'lucide-react';

async function resumeFile(uid, file) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open('skillverse-profile-files', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('resumes');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('resumes', file === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('resumes');
      const request = file === undefined ? store.get(uid) : file ? store.put(file, uid) : store.delete(uid);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function ProfileResume({ uid }) {
  const [resume, setResume] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let cancelled = false;
    resumeFile(uid).then(file => {
      if (!cancelled) setResume(file);
    }).catch(() => setError('Cannot access browser storage.')).finally(() => setBusy(false));
    return () => { cancelled = true; };
  }, [uid]);

  async function save(file) {
    if (file && (!/\.(pdf|docx|txt)$/i.test(file.name) || !file.size || file.size > 10 * 1024 * 1024)) {
      setError('Choose a PDF, DOCX or TXT file up to 10 MB.');
      return;
    }
    setBusy(true);
    try {
      await resumeFile(uid, file);
      setResume(file);
      setError('');
    } catch {
      setError('Could not save changes. Check browser storage.');
    } finally {
      setBusy(false);
    }
  }

  const [dragging, setDragging] = useState(false);

  return (
    <section className="rounded-2xl border border-app-border bg-app-card p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-purple-primary flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-app-text">Résumé</h2>
          <p className="text-[11px] text-app-muted">Stored locally in this browser</p>
        </div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file && !busy) save(file);
        }}
        className={`rounded-xl border border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-app-border bg-app-bg/50 hover:border-indigo-400/50'
        }`}
      >
        {resume ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-left min-w-0 rounded-lg border border-app-border bg-app-card px-3 py-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-purple-primary flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-app-text truncate" title={resume.name}>
                  {resume.name}
                </p>
                <p className="text-[11px] text-app-muted tabular-nums">
                  {(resume.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label className="relative inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-app-border bg-app-input hover:bg-app-hover text-app-text text-xs font-medium px-3 py-1.5 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-purple-primary">
                <Plus className="w-3.5 h-3.5" />
                <span>Replace</span>
                <input className="absolute inset-0 w-full opacity-0 cursor-pointer" type="file" accept=".pdf,.docx,.txt" disabled={busy}
                  onChange={e => { const file = e.target.files[0]; e.target.value = ''; if (file) save(file); }} />
              </label>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-app-border bg-app-input hover:bg-app-hover text-app-text text-xs font-medium px-3 py-1.5 transition-colors"
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = URL.createObjectURL(resume);
                  link.download = resume.name;
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => save(null)}
                className="inline-flex items-center gap-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium px-2.5 py-1.5 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <CloudUpload className="w-6 h-6 text-app-muted mb-0.5" />
            <p className="text-xs font-semibold text-app-text">Upload PDF, DOCX or TXT (up to 10 MB)</p>
            <p className="text-[11px] text-app-muted">Drag &amp; drop or browse files</p>
            <label className="relative mt-2.5 inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-app-border bg-app-input/80 hover:border-indigo-400/60 hover:bg-app-hover text-app-text text-xs font-medium px-3.5 py-1.5 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-purple-primary">
              <Plus className="w-3.5 h-3.5" />
              <span>Upload Résumé</span>
              <input className="absolute inset-0 w-full opacity-0 cursor-pointer" type="file" accept=".pdf,.docx,.txt" disabled={busy}
                onChange={e => { const file = e.target.files[0]; e.target.value = ''; if (file) save(file); }} />
            </label>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </section>
  );
}
