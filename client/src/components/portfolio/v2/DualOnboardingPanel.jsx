import React, { useState } from 'react';
import { Upload, FileText, Sparkles, ArrowRight, LayoutTemplate, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiPost } from '../../../services/api';
import { TEMPLATE_LIST, buildSeedDocForTemplate } from './templates/registry';
import { createDefaultPortfolioV2 } from '../../../data/portfolioV2Schema';
import { TemplatePickerModal } from './TemplatePickerModal';

export function DualOnboardingPanel({ onStartStudio, onBack = null }) {
  const [mode, setMode] = useState('resume'); // 'resume' | 'guided'
  const [resumeText, setResumeText] = useState('');
  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('tpl_01_bento_neo');
  const [guided, setGuided] = useState({
    name: '',
    headline: '',
    bio: '',
    projectTitle: '',
    projectSummary: '',
    role: '',
    company: '',
    github: '',
    email: '',
  });

  const handleResumeParse = async (e) => {
    e.preventDefault();
    if (!file && !resumeText.trim()) {
      toast.error('Upload a PDF/DOCX resume or paste your resume text.');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      toast.error('Resume file must be under 5 MB.');
      return;
    }
    setParsing(true);
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('resume', file);
        res = await apiPost('/portfolio/parse-resume', formData, {
          headers: { 'Content-Type': undefined },
        });
      } else {
        res = await apiPost('/portfolio/parse-resume', { resumeText: resumeText.trim() });
      }
      const parsedDoc = res?.data?.portfolio;
      if (parsedDoc) {
        toast.success('Resume parsed! Opening Live Studio...');
        onStartStudio(parsedDoc);
      } else {
        toast.error('Could not parse resume. Try pasting text instead.');
      }
    } catch (err) {
      toast.error(err?.message || 'Resume parsing failed. Try paste-text mode.');
    } finally {
      setParsing(false);
    }
  };

  const handleGuidedStart = (e) => {
    e.preventDefault();
    const doc = createDefaultPortfolioV2({ templateId: selectedTemplateId });
    const hero = doc.sections.find((s) => s.type === 'hero');
    if (hero) {
      hero.data.name = guided.name || 'Your Name';
      hero.data.headline = guided.headline || 'Full-Stack & AI Engineer';
      hero.data.bio = guided.bio || hero.data.bio;
    }
    const projects = doc.sections.find((s) => s.type === 'projects');
    if (projects && guided.projectTitle) {
      projects.items[0].title = guided.projectTitle;
      projects.items[0].summary = guided.projectSummary || projects.items[0].summary;
    }
    const exp = doc.sections.find((s) => s.type === 'experience');
    if (exp && guided.role) {
      exp.items[0].role = guided.role;
      exp.items[0].company = guided.company || 'Company';
    }
    const contact = doc.sections.find((s) => s.type === 'contact');
    if (contact) {
      contact.data.email = guided.email || '';
      contact.data.github = guided.github || '';
    }
    onStartStudio(doc);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10 flex flex-col items-center">
      <div className="max-w-4xl w-full space-y-8">
        {onBack && (
          <div>
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300"
            >
              ← Back to Hub
            </button>
          </div>
        )}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" /> SkillVerse AI — Canva-Style Portfolio Studio V2.0
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Build & Publish Your Portfolio in Minutes
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Upload your resume for instant Gemini-powered population, or pick from 20 curated templates and edit live.
          </p>
        </div>

        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setMode('resume')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              mode === 'resume' ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 text-slate-300 border-slate-800'
            }`}
          >
            Path A: AI Resume Upload
          </button>
          <button
            type="button"
            onClick={() => setMode('guided')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              mode === 'guided' ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 text-slate-300 border-slate-800'
            }`}
          >
            Path B: Guided / Template Start
          </button>
        </div>

        {mode === 'resume' ? (
          <form onSubmit={handleResumeParse} className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-5">
            <label className="block border-2 border-dashed border-slate-700 hover:border-sky-500/60 rounded-xl p-6 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Upload className="w-7 h-7 text-sky-400 mx-auto mb-2" />
              <div className="text-sm font-medium text-white">
                {file ? file.name : 'Drop your PDF or DOCX resume here (max 5 MB)'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Preserves embedded GitHub, LinkedIn, and live demo hyperlink annotations
              </div>
            </label>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" /> Or paste resume text directly
              </div>
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume content here..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onStartStudio(buildSeedDocForTemplate('tpl_01_bento_neo'))}
                className="text-xs text-slate-400 hover:text-white underline"
              >
                Skip & start with realistic dummy data
              </button>
              <button
                type="submit"
                disabled={parsing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-semibold"
              >
                {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {parsing ? 'Parsing & Building Portfolio...' : 'Generate Live Portfolio'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleGuidedStart} className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <div className="font-semibold text-white">
                  Template: {TEMPLATE_LIST.find((t) => t.id === selectedTemplateId)?.name || 'Bento Neo'}
                </div>
                <div className="text-slate-400">20 curated templates available — switch anytime without data loss</div>
              </div>
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-medium"
              >
                <LayoutTemplate className="w-3.5 h-3.5" /> Browse 20 Templates
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={guided.name}
                onChange={(e) => setGuided((g) => ({ ...g, name: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="text"
                placeholder="Headline (e.g. Full-Stack Engineer)"
                value={guided.headline}
                onChange={(e) => setGuided((g) => ({ ...g, headline: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="text"
                placeholder="Featured Project Title"
                value={guided.projectTitle}
                onChange={(e) => setGuided((g) => ({ ...g, projectTitle: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="text"
                placeholder="Recent Role (e.g. SWE Intern)"
                value={guided.role}
                onChange={(e) => setGuided((g) => ({ ...g, role: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="email"
                placeholder="Contact Email"
                value={guided.email}
                onChange={(e) => setGuided((g) => ({ ...g, email: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="text"
                placeholder="GitHub URL or Username"
                value={guided.github}
                onChange={(e) => setGuided((g) => ({ ...g, github: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold"
              >
                Open Live Studio <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      <TemplatePickerModal
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        activeTemplateId={selectedTemplateId}
        onSelectTemplate={(id) => setSelectedTemplateId(id)}
      />
    </div>
  );
}
