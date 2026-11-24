import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { useStudentProfileStore } from '../stores/useStudentProfileStore';
import { toast } from 'sonner';
import {
  Globe,
  Share2,
  Eye,
  Sliders,
  CheckCircle2,
  Lock,
  Sparkles,
  ExternalLink,
  Copy,
  Layers,
  Palette,
  Check,
  Award,
} from 'lucide-react';

export const PortfolioBuilderPage = () => {
  const { profile } = useStudentProfileStore();

  const [slug, setSlug] = useState(profile?.portfolioSlug || 'alex-chen-dev');
  const [isPublished, setIsPublished] = useState(profile?.portfolioPublished ?? true);
  const [themeAccent, setThemeAccent] = useState('indigo'); // 'indigo' | 'emerald' | 'cyan' | 'purple'
  const [sections, setSections] = useState({
    hero: true,
    skills: true,
    projects: true,
    experience: true,
    certifications: true,
    contact: true,
  });

  const portfolioUrl = `${window.location.origin}/p/${slug}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(portfolioUrl);
    toast.success('Public portfolio link copied to clipboard!');
  };

  const handleToggleSection = (key) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
    toast.info(`Updated portfolio sections`);
  };

  const handlePublish = () => {
    setIsPublished(!isPublished);
    toast.success(
      isPublished
        ? 'Portfolio unpublished (Now private)'
        : 'Portfolio published to public edge CDN!'
    );
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="Public Portfolio Builder"
        subtitle="Curate an eye-catching, recruiter-ready developer website showcasing verified badges, DSA stats, and projects."
      >
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopyLink}>
            <Copy className="w-3.5 h-3.5 mr-1" />
            Copy Link
          </Button>
          <Button
            variant={isPublished ? 'primary' : 'secondary'}
            size="sm"
            onClick={handlePublish}
          >
            {isPublished ? (
              <>
                <Globe className="w-4 h-4 mr-1.5 text-slate-950" />
                Live: Published
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 mr-1.5 text-amber-400" />
                Draft: Hidden
              </>
            )}
          </Button>
        </div>
      </PageHeader>

      {/* Main Grid: Customizer Sidebar + Live Preview Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Custom Slug & Domain Card */}
          <Card className="p-5 space-y-4">
            <h4 className="text-sm font-bold text-app-text flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              Public URL Slug
            </h4>

            <div className="space-y-2">
              <Input
                label="Custom Slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="your-name-dev"
              />
              <div className="text-[11px] text-app-muted truncate">
                Preview URL: <span className="text-emerald-400">{portfolioUrl}</span>
              </div>
            </div>
          </Card>

          {/* Theme & Palette Customizer */}
          <Card className="p-5 space-y-4">
            <h4 className="text-sm font-bold text-app-text flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-400" />
              Theme Accent
            </h4>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'indigo', name: 'Electric Indigo', color: 'bg-indigo-500' },
                { id: 'emerald', name: 'Obsidian Emerald', color: 'bg-emerald-500' },
                { id: 'cyan', name: 'Cyber Cyan', color: 'bg-cyan-500' },
                { id: 'purple', name: 'Royal Violet', color: 'bg-purple-500' },
              ].map((accent) => (
                <button
                  key={accent.id}
                  onClick={() => setThemeAccent(accent.id)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    themeAccent === accent.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-app-text'
                      : 'border-app-border bg-app-navbar text-app-muted hover:text-app-text'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${accent.color}`} />
                  {accent.name}
                </button>
              ))}
            </div>
          </Card>

          {/* Section Visibility Toggles */}
          <Card className="p-5 space-y-4">
            <h4 className="text-sm font-bold text-app-text flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Section Visibility
            </h4>

            <div className="space-y-2.5 text-xs">
              {[
                { key: 'hero', label: 'Hero Introduction & Avatar' },
                { key: 'skills', label: 'Verified Competency Badges' },
                { key: 'projects', label: 'Featured Engineering Projects' },
                { key: 'experience', label: 'Work & Internship History' },
                { key: 'certifications', label: 'Credentials & Licenses' },
                { key: 'contact', label: 'Contact Points & Socials' },
              ].map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-2 rounded-lg bg-app-navbar/60 hover:bg-app-navbar transition-colors"
                >
                  <span className="text-app-text">{label}</span>
                  <input
                    type="checkbox"
                    checked={sections[key]}
                    onChange={() => handleToggleSection(key)}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-0 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Live Portfolio Preview Canvas (Span 8) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between text-xs text-app-muted px-1">
            <span className="flex items-center gap-1 font-medium text-app-text">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              Interactive Canvas Preview
            </span>
            <span className="text-[11px]">Rendered at 100% scale</span>
          </div>

          {/* Simulated Browser Frame */}
          <div className="rounded-2xl border border-app-border bg-[#0B0F19] shadow-2xl overflow-hidden">
            {/* Window Topbar */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#121826] border-b border-app-border/80">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <div className="text-[11px] text-app-muted font-mono bg-black/40 px-3 py-1 rounded-md border border-white/5">
                https://skillverse.dev/p/{slug}
              </div>
              <div className="w-8" />
            </div>

            {/* Portfolio Body */}
            <div className="p-6 sm:p-8 space-y-8 max-h-[700px] overflow-y-auto">
              {/* 1. Hero Section */}
              {sections.hero && (
                <div className="text-center space-y-3 pb-6 border-b border-white/5">
                  <div className="w-20 h-20 rounded-full mx-auto bg-gradient-to-tr from-emerald-500 to-indigo-600 p-0.5 shadow-xl">
                    <img
                      src={profile?.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop'}
                      alt={profile?.name || 'Candidate'}
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>

                  <h2 className="text-2xl font-extrabold text-white tracking-tight">
                    {profile?.name || 'Alex Chen'}
                  </h2>
                  <p className="text-xs text-emerald-400 font-medium">
                    {profile?.headline || 'Full Stack Engineer & AI Systems Architect'}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    {profile?.bio || 'Building resilient distributed web systems, real-time voice duplex AI agents, and high-concurrency microservices.'}
                  </p>
                </div>
              )}

              {/* 2. Verified Skills */}
              {sections.skills && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Verified Competencies
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(profile?.skills || [
                      { name: 'React', level: 'Master' },
                      { name: 'Node.js', level: 'Advanced' },
                      { name: 'TypeScript', level: 'Advanced' },
                      { name: 'Tailwind CSS', level: 'Master' },
                      { name: 'Docker', level: 'Intermediate' },
                      { name: 'FastAPI', level: 'Advanced' },
                    ]).map((s, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        {s.name || s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Featured Projects */}
              {sections.projects && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Featured Engineering Work
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(profile?.projects || [
                      {
                        title: 'Distributed Edge Rate Limiter',
                        description: 'Sub-millisecond sliding window token bucket proxy built on Redis & Go.',
                        technologies: ['Go', 'Redis', 'Docker'],
                      },
                      {
                        title: 'Real-Time Voice AI Agent',
                        description: 'Ultra-low latency audio duplex room with LiveKit and multimodal Gemini.',
                        technologies: ['React', 'WebRTC', 'Python'],
                      },
                    ]).map((proj, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-[#141C2D] border border-white/5 space-y-2 hover:border-emerald-500/30 transition-colors"
                      >
                        <h4 className="text-sm font-bold text-white flex items-center justify-between">
                          {proj.title}
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {proj.description}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {(proj.technologies || []).map((t) => (
                            <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-slate-300">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Contact Footer */}
              {sections.contact && (
                <div className="pt-6 border-t border-white/5 text-center text-xs text-slate-400 space-y-2">
                  <div className="font-semibold text-white">Let’s connect and build together.</div>
                  <div className="flex items-center justify-center gap-4 text-xs text-emerald-400">
                    <span>{profile?.email || 'alex.chen@engineering.edu'}</span>
                    <span>•</span>
                    <span>{profile?.location || 'Bengaluru, India'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortfolioBuilderPage;

