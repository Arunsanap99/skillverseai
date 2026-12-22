/**
 * SkillVerse AI — Portfolio Builder Hub (Phase 1)
 *
 * Entry point at /app/career/portfolio-builder.
 * - Header: "Build a new portfolio" with subtitle.
 * - Two primary CTAs: "Generate with AI" (amber) and "Open Visual Editor".
 * - Category filter pills + live search.
 * - Template gallery (cards with Live Preview / Use Template).
 * - Templates switch live inside the editor — no dummy content.
 */

import React, { useMemo, useState, useEffect } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuthStore } from '../stores/useAuthStore';
import { usePortfolioStore } from '../stores/usePortfolioStore';
import { useSkillioCapabilities } from '../services/skillioCapabilityRegistry';
import { portfolioService } from '../services/portfolioService';
import { PORTFOLIO_CATEGORIES } from '../data/portfolioTemplates';
import { TemplateGallery } from '../components/portfolio/TemplateGallery';
import { AIPortfolioGenerator } from '../components/portfolio/ai/AIPortfolioGenerator';
import { PortfolioEditorPage } from '../components/portfolio/editor/PortfolioEditorPage';
import { PortfolioAnalytics } from '../components/portfolio/PortfolioAnalytics';
import { StudioLayout } from '../components/portfolio/v2/StudioLayout';
import { DualOnboardingPanel } from '../components/portfolio/v2/DualOnboardingPanel';
import { Sparkles, Wand2, Plus, Monitor, Eye, Clock } from 'lucide-react';
import { useSearchParams, useParams } from 'react-router-dom';
import { toast } from 'sonner';

// Deterministic brief -> template suggestion (keyword based).
const BRIEF_RULES = [
  { match: /ai|ml|machine|data|research|model/i, ids: ['aiml-dark-premium', 'aiml-bento-metrics', 'aiml-editorial', 'aiml-model-card'] },
  { match: /full.?stack|node|backend|api|system/i, ids: ['fullstack-split-aside', 'fullstack-timeline', 'fullstack-tabbed', 'fullstack-stack-split'] },
  { match: /developer|code|programming|sde|software/i, ids: ['modern-developer-terminal', 'modern-developer-bento', 'modern-developer-masonry', 'terminal-ansi-retro'] },
  { match: /design|ux|ui|creative|framer|visual/i, ids: ['creative-designer-fullbleed', 'creative-horizontal-scroll', 'creative-bento', 'creative-canvas-grid'] },
  { match: /student|fresher|graduate|intern|first/i, ids: ['student-fresher-clean', 'student-fresher-timeline'] },
  { match: /dark|neon|premium|night/i, ids: ['dark-premium-neon', 'dark-premium-aside', 'aiml-dark-premium'] },
  { match: /editorial|magazine|writing|article|serif/i, ids: ['minimal-professional-editorial', 'editorial-magazine', 'editorial-full-bleed-quote', 'aiml-editorial'] },
  { match: /interactive|motion|animate|command|particle/i, ids: ['interactive-particles', 'interactive-command'] },
];

const suggestTemplates = (brief) => {
  const text = String(brief || '');
  for (const rule of BRIEF_RULES) {
    if (rule.match.test(text)) return rule.ids;
  }
  return ['minimal-professional-classic', 'modern-developer-terminal'];
};

export const PortfolioBuilderPage = () => {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = Boolean(user);

  const [tab, setTab] = useState('hub'); // hub | ai | editor | analytics | v2_onboarding | v2_studio
  const [v2InitialDoc, setV2InitialDoc] = useState(null);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [brief, setBrief] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  const implemented = useMemo(() => portfolioService.getImplemented(), []);
  const [searchParams] = useSearchParams();
  const { portfolioId } = useParams();
  const editId = searchParams.get('edit') || portfolioId;
  const { loadPortfolio, activePortfolioId, switchTemplate } = usePortfolioStore();

  useEffect(() => {
    if (editId) {
      loadPortfolio(editId).then(() => setTab('editor')).catch(() => {});
    }
  }, [editId, loadPortfolio]);

  const handleSuggest = () => {
    if (!brief.trim()) {
      toast.error('Describe what you want (e.g. "AI/ML developer portfolio").');
      return;
    }
    setAiLoading(true);
    setTimeout(() => {
      setSuggestions(suggestTemplates(brief));
      setAiLoading(false);
    }, 400);
  };

  const handlePreview = (template) => {
    switchTemplate(template.id);
    setTab('editor');
    toast.success(`Template "${template.name}" selected — opening live editor.`);
  };

  const handleUse = (template) => {
    switchTemplate(template.id);
    setTab('editor');
    toast.success(`Template "${template.name}" applied to the live editor.`);
  };

  useSkillioCapabilities('portfolio', {
    toggle_publish: () => {
      toast.info('Publishing is handled inside the live editor.');
      return true;
    },
    copy_portfolio_link: () => {
      toast.info('Public portfolio links are handled inside the live editor.');
      return true;
    },
  });

  if (tab === 'v2_onboarding') {
    return (
      <DualOnboardingPanel
        onBack={() => setTab('hub')}
        onStartStudio={(doc) => {
          setV2InitialDoc(doc);
          setTab('v2_studio');
        }}
      />
    );
  }

  if (tab === 'v2_studio') {
    return (
      <StudioLayout
        initialDoc={v2InitialDoc}
        onBack={() => setTab('hub')}
      />
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Build a new portfolio"
        subtitle="Import your real profile, résumé, or GitHub data, generate copy with AI, then refine in the visual editor."
      >
        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'hub' && (
            <Button
              onClick={() => setTab('hub')}
              variant="outline"
              className="px-3 py-2 text-sm font-medium"
            >
              Back to Hub
            </Button>
          )}
          <Button onClick={() => setTab('ai')} className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 text-sm font-medium transition-colors">
            <Sparkles className="h-4 w-4 mr-2" /> Generate with AI
          </Button>
          <Button onClick={() => setTab('editor')} className="flex items-center gap-2 rounded-lg border border-indigo-500 bg-indigo-50 text-indigo-700 px-3 py-2 text-sm font-medium hover:bg-indigo-100 transition-colors dark:border-indigo-400 dark:bg-indigo-950 dark:text-indigo-300">
            <Monitor className="h-3.5 w-3.5" /> Open Visual Editor
          </Button>
          {activePortfolioId && (
            <Button
              onClick={() => setTab('analytics')}
              className="flex items-center gap-2 rounded-lg border border-app-border bg-app-card text-app-text px-3 py-2 text-sm font-medium hover:bg-app-hover transition-colors"
            >
              <Clock className="h-3.5 w-3.5" /> Analytics
            </Button>
          )}
        </div>
      </PageHeader>

      {tab === 'hub' ? (
        <>
          {/* AI generation entry */}
          <Card className="space-y-3 p-4 sm:p-5 border-sky-500/30 bg-sky-500/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  <h2 className="text-sm font-bold">Canva-Style Portfolio Studio V2.0</h2>
                </div>
                <p className="text-xs text-app-muted mt-0.5">
                  Upload a PDF/DOCX resume for instant Gemini population, or customize 20 zero-loss templates with per-card styling.
                </p>
              </div>
              <Button onClick={() => setTab('v2_onboarding')}>
                <Sparkles className="h-4 w-4" /> Launch V2.0 Studio
              </Button>
            </div>
          </Card>

          <Card className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Wand2 className="h-4 w-4 text-purple-primary" />
              <h2 className="text-sm font-bold">Create portfolio with AI</h2>
            </div>
            <p className="text-xs text-app-muted">
              Describe your focus and we will suggest matching templates, then open them in the live editor.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="e.g. Dark AI/ML developer portfolio with research projects"
                className="flex-1"
                onKeyDown={(e) => e.key === 'Enter' && handleSuggest()}
              />
              <Button onClick={handleSuggest} isLoading={aiLoading}>
                <Sparkles className="h-4 w-4" /> Suggest templates
              </Button>
            </div>
            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.map((id) => {
                  const t = portfolioService.getTemplate(id);
                  if (!t || !t.implemented) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handlePreview(t)}
                      className="flex items-center gap-1.5 rounded-lg border border-app-border px-2.5 py-1.5 text-xs font-medium hover:bg-app-hover transition-colors"
                    >
                      <span className={`h-2 w-2 rounded-full ${t.accent === 'dark' ? 'bg-slate-700' : 'bg-indigo-500'}`} />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {isAuthenticated && (
            <Card className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Plus className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold">Start from a template</h2>
              </div>
              <p className="text-xs text-app-muted">
                Browse the template gallery, preview live, then open your choice in the visual editor.
              </p>
            </Card>
          )}

          {/* Template gallery */}
          <TemplateGallery
            templates={implemented}
            categories={PORTFOLIO_CATEGORIES}
            query={query}
            setQuery={setQuery}
            category={category}
            setCategory={setCategory}
            selectedId={null}
            onUseTemplate={handleUse}
          />
        </>
      ) : tab === 'ai' ? (
        <AIPortfolioGenerator
          onApply={(data) => {
            setTab('editor');
            toast.success('Generated content loaded into the live editor.');
          }}
        />
      ) : tab === 'analytics' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={() => setTab('editor')}>
              <Clock className="h-3 w-3 mr-1.5" /> Back to Editor
            </Button>
          </div>
          <PortfolioAnalytics portfolioId={activePortfolioId} />
        </div>
      ) : (
        <PortfolioEditorPage />
      )}
    </div>
  );
};

export default PortfolioBuilderPage;
