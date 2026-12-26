/**
 * SkillVerse AI — Portfolio Management Page (Phase 3)
 *
 * Lists saved, draft, and published portfolios with Edit, Preview, Duplicate,
 * Publish, Unpublish, and Delete actions. Requires confirmation for destructive
 * operations. Shows publication status and last updated timestamps.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePortfolioStore } from '../stores/usePortfolioStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';
import { CopyCheck, ExternalLink, Eye, Edit2, Trash2, Plus, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../utils/cn';

export const PortfolioManagementPage = () => {
  const {
    portfolios,
    publishedPortfolios,
    fetchPortfolios,
    fetchPublishedPortfolios,
    deletePortfolio,
    publishPortfolio,
    unpublishPortfolio,
    duplicatePortfolio,
    loadPortfolio,
  } = usePortfolioStore();

  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    fetchPortfolios();
    fetchPublishedPortfolios();
  }, [fetchPortfolios, fetchPublishedPortfolios]);

  const filtered = portfolios.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const name = (p.name || '').toLowerCase();
    const slug = (p.publicSlug || '').toLowerCase();
    return name.includes(q) || slug.includes(q);
  });

  const handleDelete = async (id) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await deletePortfolio(deleteConfirmId);
      toast.success('Portfolio deleted.');
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const handlePublish = async (id) => {
    try {
      await publishPortfolio(id);
      toast.success('Portfolio published.');
    } catch (err) {
      toast.error(err.message || 'Publish failed.');
    }
  };

  const handleUnpublish = async (id) => {
    try {
      await unpublishPortfolio(id);
      toast.success('Portfolio unpublished.');
    } catch (err) {
      toast.error(err.message || 'Unpublish failed.');
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await duplicatePortfolio(id);
      toast.success('Portfolio duplicated.');
    } catch (err) {
      toast.error(err.message || 'Duplicate failed.');
    }
  };

  const publicUrl = (slug) => (slug ? `${window.location.origin}/p/${slug}` : '');

  if (portfolios.length === 0 && publishedPortfolios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-6">
        <EmptyState
          icon={<AlertTriangle className="h-8 w-8 text-slate-400" />}
          title="No portfolios yet"
          description="Create your first portfolio in the visual editor."
          actionLabel="Build a portfolio"
          onAction={() => navigate('/app/career/portfolio-builder')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">My Portfolios</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage your saved, draft, and published portfolios.</p>
        </div>
        <Link to="/app/career/portfolio-builder">
          <Button variant="primary">
            <Plus className="h-4 w-4 mr-1.5" /> New Portfolio
          </Button>
        </Link>
      </div>

      <div className="relative w-full sm:w-96">
        <Input
          placeholder="Search portfolios..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Clock className="h-4 w-4" />}
          className="pl-10"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="h-6 w-6 text-slate-400" />}
            title="No matching portfolios"
            description="Try a different search term."
          />
        ) : (
          filtered.map((portfolio) => (
            <Card
              key={portfolio.id}
              className="p-4 hover:shadow-md transition-shadow h-full flex flex-col"
              variant={portfolio.isPublished ? 'glow' : 'default'}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                    {portfolio.name || 'Untitled'}
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    {portfolio.isPublished ? 'Published' : 'Draft'}
                    {portfolio.publicSlug ? ` · /p/${portfolio.publicSlug}` : ''}
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium',
                    portfolio.isPublished
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 border border-emerald-100/50 dark:border-emerald-500/30'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800/50 dark:text-slate-400 border border-slate-200/50 dark:border-slate-700'
                  )}
                >
                  {portfolio.isPublished ? <CheckCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                </span>
              </div>

              {portfolio.content?.personalInfo?.headline && (
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">
                  {portfolio.content.personalInfo.headline}
                </p>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-auto">
                <span>
                  <Clock className="h-3 w-3 mr-1" />
                  {portfolio.updatedAt ? new Date(portfolio.updatedAt).toLocaleDateString() : '—'}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`/app/career/portfolio-builder?edit=${portfolio.id}`}>
                  <Button size="sm" className="flex-1 min-w-[auto]">
                    <Edit2 className="h-3 w-3 mr-1.5" /> Edit
                  </Button>
                </Link>
                {portfolio.isPublished && portfolio.publicSlug && (
                  <a
                    href={publicUrl(portfolio.publicSlug)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-w-[auto]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button size="sm" variant="outline" className="flex-1 min-w-[auto]">
                      <Eye className="h-3 w-3 mr-1.5" /> Preview
                    </Button>
                  </a>
                )}
                {!portfolio.isPublished && (
                  <Button
                    size="sm"
                    onClick={() => handlePublish(portfolio.id)}
                    className="flex-1 min-w-[auto] bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => handleDuplicate(portfolio.id)}
                  variant="outline"
                  className="flex-1 min-w-[auto]"
                >
                  <CopyCheck className="h-3 w-3 mr-1.5" /> Dup
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDelete(portfolio.id)}
                  className="flex-1 min-w-[auto] text-[10px] px-2"
                  disabled={deleteConfirmId !== null && deleteConfirmId !== portfolio.id}
                >
                  {deleteConfirmId === portfolio.id ? 'Sure?' : 'Delete'}
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <Card className="p-6 max-w-md w-full relative">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Delete portfolio?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
              This action cannot be undone. All draft content will be removed.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => setDeleteConfirmId(null)} variant="outline">
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete}>
                Delete
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PortfolioManagementPage;
