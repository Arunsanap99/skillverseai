import React from 'react';
import {
  Wand2,
  CheckCircle2,
  Check,
  X,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '../ui/Button';

export const AiReviewModal = ({
  isOpen,
  onClose,
  actionTitle = 'AI Resume Enhancement',
  originalText = '',
  improvedText = '',
  explanation = '',
  isLoading = false,
  error = null,
  onApply,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-app-card border border-app-border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-app-border bg-app-bg/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-app-text">{actionTitle}</h3>
              <p className="text-[11px] text-app-muted">Review proposed enhancements before applying</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <p className="text-xs font-semibold text-app-text">Generating grounded professional optimization...</p>
              <p className="text-[11px] text-app-muted max-w-xs">
                Refining action verbs and technical positioning without adding unbacked claims.
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Optimization Notice</p>
                <p className="text-[11px] mt-0.5 opacity-90">{error}</p>
              </div>
            </div>
          ) : (
            <>
              {/* Grounding Notice */}
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 text-[11px]">
                <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
                <span>
                  <strong>Integrity Rule:</strong> AI suggestions rephrase and polish your existing input. Verify that all statements truthfully reflect your accomplishments before applying.
                </span>
              </div>

              {/* Comparison Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Original Content */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-app-muted uppercase tracking-wider block">
                    Current Version
                  </label>
                  <div className="p-3.5 rounded-xl bg-app-input/50 border border-app-border text-xs text-app-muted font-normal whitespace-pre-wrap leading-relaxed min-h-[140px] max-h-[220px] overflow-y-auto">
                    {originalText || <span className="italic text-app-muted/60">No content provided</span>}
                  </div>
                </div>

                {/* AI Proposed Content */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Proposed Version
                  </label>
                  <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/40 text-xs text-app-text font-medium whitespace-pre-wrap leading-relaxed min-h-[140px] max-h-[220px] overflow-y-auto ring-1 ring-emerald-500/20">
                    {improvedText}
                  </div>
                </div>
              </div>

              {/* Explanation */}
              {explanation && (
                <div className="p-3 rounded-xl bg-app-bg border border-app-border text-[11px] text-app-muted space-y-1">
                  <span className="font-bold text-app-text block">Recruiter & ATS Impact:</span>
                  <p className="leading-relaxed">{explanation}</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-app-border bg-app-bg/50">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            Discard
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isLoading || !improvedText}
            onClick={() => {
              if (onApply) onApply(improvedText);
              onClose();
            }}
            leftIcon={<Check className="w-3.5 h-3.5" />}
          >
            Apply to Resume
          </Button>
        </div>
      </div>
    </div>
  );
};

