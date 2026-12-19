/**
 * SkillVerse AI — SEO Settings Panel (Phase 5)
 *
 * Meta title, description, favicon, OG image, and custom head HTML for
 * published portfolios. Updates the store; saved via the editor's autosave.
 */

import React, { useState, useEffect } from 'react';
import { usePortfolioStore } from '../../stores/usePortfolioStore';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ExternalLink, Image, Code2, Globe, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../utils/cn';

const GooglePreview = ({ title, description, url }) => (
  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm">
    <div className="flex items-center gap-2 mb-1">
      <Globe className="h-4 w-4 text-slate-400 shrink-0" />
      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">{url}</span>
    </div>
    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1 leading-snug">{title}</h3>
    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{description}</p>
    <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
      <ExternalLink className="h-3 w-3" />
      <span>skillverse.app</span>
    </div>
  </div>
);

export const SEOSettings = () => {
  const { seo, customHeadHtml, setSeo, setCustomHeadHtml } = usePortfolioStore();
  const [previewUrl, setPreviewUrl] = useState('skillverse.app/p/your-slug');

  const metaTitleMax = 60;
  const metaDescMax = 160;

  useEffect(() => {
    setPreviewUrl(`skillverse.app/p/${(window.location.pathname.match(/\/([a-z0-9-]+)$/) || ['', 'your-slug'])[1]}`);
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">SEO Settings</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Control how your published portfolio appears in search results and social shares.
        </p>
      </div>

      {/* Meta Title */}
      <div className="space-y-2">
        <Label>Meta Title</Label>
        <Input
          value={seo.metaTitle}
          onChange={(e) => setSeo({ metaTitle: e.target.value })}
          placeholder="e.g. Arun Sanap — Product Designer"
          maxLength={metaTitleMax}
          className="text-sm"
        />
        <div className="flex justify-between text-[10px]">
          <span className="text-slate-500">{seo.metaTitle.length}/{metaTitleMax} chars</span>
          <span className={cn('font-medium', seo.metaTitle.length > metaTitleMax ? 'text-rose-500' : 'text-emerald-500')}>
            {seo.metaTitle.length > metaTitleMax ? 'Too long' : 'Good'}
          </span>
        </div>
      </div>

      {/* Meta Description */}
      <div className="space-y-2">
        <Label>Meta Description</Label>
        <Textarea
          value={seo.metaDescription}
          onChange={(e) => setSeo({ metaDescription: e.target.value })}
          placeholder="A one-sentence summary of who you are and what you do."
          maxLength={metaDescMax}
          className="text-sm h-24"
        />
        <div className="flex justify-between text-[10px]">
          <span className="text-slate-500">{seo.metaDescription.length}/{metaDescMax} chars</span>
          <span className={cn('font-medium', seo.metaDescription.length > metaDescMax ? 'text-rose-500' : 'text-emerald-500')}>
            {seo.metaDescription.length > metaDescMax ? 'Too long' : 'Good'}
          </span>
        </div>
      </div>

      {/* OG Image & Favicon */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Open Graph Image</Label>
          <Input
            value={seo.ogImage}
            onChange={(e) => setSeo({ ogImage: e.target.value })}
            placeholder="https://cdn.example.com/og-image.png"
            className="text-sm"
          />
          <p className="text-[10px] text-slate-500">Image shown when shared on LinkedIn, X, etc.</p>
        </div>
        <div className="space-y-2">
          <Label>Favicon</Label>
          <Input
            value={seo.favicon}
            onChange={(e) => setSeo({ favicon: e.target.value })}
            placeholder="https://cdn.example.com/favicon.ico"
            className="text-sm"
          />
          <p className="text-[10px] text-slate-500">Browser tab icon.</p>
        </div>
      </div>

      {/* Google preview */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Image className="h-4 w-4 text-slate-400" />
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Google Search preview</h3>
        </div>
        <GooglePreview
          title={seo.metaTitle || 'Your Name — Portfolio'}
          description={seo.metaDescription || 'Professional portfolio built with SkillVerse AI.'}
          url={previewUrl}
        />
      </div>

      {/* Custom head HTML */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Custom <HeadHtmlTag /> Head HTML</Label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCustomHeadHtml('')}
            disabled={!customHeadHtml}
            className="text-[10px] px-2 py-1"
          >
            <RotateCcw className="h-3 w-3 mr-1" /> Reset
          </Button>
        </div>
        <Textarea
          value={customHeadHtml}
          onChange={(e) => setCustomHeadHtml(e.target.value)}
          placeholder='&lt;meta name="theme-color" content="#4F46E5"&gt;'
          className="text-sm font-mono text-[11px] h-32"
        />
        <p className="text-[10px] text-slate-500 dark:text-slate-400">
          Injected into the &lt;head&gt; of your published portfolio. Avoid inline event handlers (&lt;script&gt; is sanitized).
        </p>
      </div>

      <div className="pt-2">
        <Button variant="outline" size="sm" onClick={() => toast.info('SEO settings saved with your next autosave.')}>
          <RotateCcw className="h-3 w-3 mr-1.5" /> Apply SEO Settings
        </Button>
      </div>
    </div>
  );
};

const HeadHtmlTag = () => (
  <span className="font-mono text-[10px] text-slate-400">&lt;head&gt;</span>
);
