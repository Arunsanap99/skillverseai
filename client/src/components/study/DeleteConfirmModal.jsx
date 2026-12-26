import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Button } from '../ui/Button';

export const DeleteConfirmModal = ({ isOpen, onClose, document, onConfirm }) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !document) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirm(document.id);
      onClose();
    } finally {
      setIsDeleting(false);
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
        className="w-full max-w-sm rounded-2xl bg-app-card border border-app-border shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </div>

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-app-text">Delete Study Document?</h3>
          <p className="text-xs text-app-muted leading-relaxed">
            Are you sure you want to delete <span className="font-semibold text-app-text">&quot;{document.name}&quot;</span>? All associated notes and chat history will be permanently removed.
          </p>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isDeleting}
            onClick={handleDelete}
            icon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete Document
          </Button>
        </div>
      </div>
    </div>
  );
};

