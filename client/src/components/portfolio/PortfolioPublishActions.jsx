/**
 * SkillVerse AI — Portfolio Publish Actions (Phase 3)
 *
 * Publish, unpublish, and preview buttons for a portfolio in the editor.
 * Shows publication status, public URL, and requires confirmation for unpublish.
 */

import React, { useState } from 'react';
import { usePortfolioStore } from '../../stores/usePortfolioStore';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { ExternalLink, Eye, AlertCircle, CheckCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../utils/cn';

export const PortfolioPublishActions = ({ portfolioId }) => {
  const {
    isPublished,
    isDraft,
    publicSlug,
    isPublishing,
    publishError,
    publishPortfolio,
    unpublishPortfolio,
    content,
    design,
    name,
    save,
    isSaving,
    saveStatus,
  } = usePortfolioStore();

  const [slugInput, setSlugInput] = useState(publicSlug || '');
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);

  const publicUrl = publicSlug ? `${window.location.origin}/p/${publicSlug}` : '';

  const handlePublish = async () => {
    const slug = slugInput.trim() || undefined;
    try {
      await publishPortfolio(portfolioId, { slug });
      toast.success('Portfolio published successfully.');
    } catch (err) {
      toast.error(err.message || 'Publish failed.');
    }
  };

  const handleUnpublish = async () => {
    if (!confirmUnpublish) {
      setConfirmUnpublish(true);
      toast.warning('Click again to confirm unpublish.');
      return;
    }
    try {
      await unpublishPortfolio(portfolioId);
      setConfirmUnpublish(false);
      toast.success('Portfolio unpublished.');
    } catch (err) {
      setConfirmUnpublish(false);
      toast.error(err.message || 'Unpublish failed.');
    }
  };

  const handleCopyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl).then(() => {
      toast.success('Public link copied.');
    });
  };

  if (!portfolioId) return null;

  const isPublishedState = isPublished || false;

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Publish Portfolio</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Make your portfolio publicly viewable at a shareable URL.
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
            isPublishedState
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border border-emerald-100/50 dark:border-emerald-500/30'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800/50 dark:text-slate-400 border border-slate-200/50 dark:border-slate-700'
          )}
        >
          {isPublishedState ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
          {isPublishedState ? 'Published' : 'Draft'}
        </span>
      </div>

      {publishError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {publishError}
        </div>
      )}

      {!isPublishedState ? (
        <div className="space-y-3">
          <Input
            label="Public URL slug"
            placeholder="my-portfolio"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value)}
            disabled={isPublishing}
          />
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Your portfolio will be at <code className="font-mono text-indigo-600 dark:text-indigo-400">{window.location.origin}/p/&lt;slug&gt;</code>
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handlePublish}
              disabled={isPublishing || !content?.personalInfo?.fullName}
              className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isPublishing ? <Save className="h-4 w-4" animate-spin /> : null}
              {isPublishing ? 'Publishing...' : 'Publish'}
            </Button>
          </div>
          {!content?.personalInfo?.fullName && (
            <p className="text-[10px] text-rose-500 dark:text-rose-400">
              Add your full name in the editor before publishing.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            <Eye className="h-4 w-4 text-slate-500" />
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Public link</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <input
                  type="text"
                  value={publicUrl}
                  readOnly
                  className="flex-1 bg-transparent text-xs text-slate-500 dark:text-slate-400 font-mono border-0 focus:ring-0"
                />
                <button
                  onClick={handleCopyLink}
                  className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  title="Copy link"
                >
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => window.open(publicUrl, '_blank')}
              className="flex-1"
            >
              <Eye className="h-4 w-4 mr-2" /> Preview
            </Button>
            <Button
              variant="destructive"
              onClick={handleUnpublish}
              disabled={isPublishing}
              className="flex-1"
            >
              {confirmUnpublish ? 'Confirm' : 'Unpublish'}
            </Button>
          </div>
          {confirmUnpublish && (
            <p className="text-[10px] text-rose-600 dark:text-rose-400">
              Unpublishing removes your portfolio from public view. Your draft is preserved.
            </p>
          )}
        </div>
      )}
    </Card>
  );
};

export default PortfolioPublishActions;
