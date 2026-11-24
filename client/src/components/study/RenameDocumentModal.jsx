import React, { useState, useEffect } from 'react';
import { X, Edit3, Tag, Check } from 'lucide-react';
import { Button } from '../ui/Button';
import { SUBJECT_OPTIONS } from '../../services/studyAssistantService';

export const RenameDocumentModal = ({ isOpen, onClose, document, onRename }) => {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (document) {
      setName(document.name.replace(/\.pdf$/i, ''));
      setSubject(document.subject || 'Computer Science');
    }
  }, [document]);

  if (!isOpen || !document) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await onRename(document.id, name.trim(), subject);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-app-card border border-app-border shadow-2xl overflow-hidden p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-app-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-app-text">Edit Document Details</h3>
              <p className="text-xs text-app-muted">Update document title and academic subject</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-app-text">Document Title</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Operating Systems Chapter 3"
                required
                className="flex-1 bg-app-input border border-app-border rounded-xl px-3.5 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
              />
              <span className="text-xs font-mono text-app-muted bg-app-input px-2.5 py-2 rounded-xl border border-app-border">
                .pdf
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-app-text flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-400" />
              Academic Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-app-input border border-app-border rounded-xl px-3.5 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            >
              {SUBJECT_OPTIONS.filter((s) => s !== 'All Subjects').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              icon={<Check className="w-3.5 h-3.5" />}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

