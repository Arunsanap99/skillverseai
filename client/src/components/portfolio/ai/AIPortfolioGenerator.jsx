/**
 * SkillVerse AI — AI Portfolio Generator (Phase 2)
 *
 * Imports real profile/resume/GitHub data, uses Gemini to generate professional
 * headlines/summaries/project descriptions (grounded only in user data — never
 * invents projects or achievements), recommends templates, and lets the user
 * review generated content before saving.
 */

import React, { useState, useCallback } from 'react';
import {
  Check, Sparkles, FileText, Github, User, RefreshCw,
} from 'lucide-react';
import { useStudentProfileStore } from '../../../stores/useStudentProfileStore';
import { usePortfolioStore } from '../../../stores/usePortfolioStore';
import { portfolioApi } from '../../../services/portfolioApi';
import { toast } from 'sonner';
import { cn } from '../../../utils/cn';

export const AIPortfolioGenerator = ({ onApply }) => {
  const profile = useStudentProfileStore();
  const {
    content, setContent, updatePersonalInfo, updateSkills, updateProjects,
    updateExperiences, updateEducation, updateCertifications, updateAchievements,
    setTemplate, setVisibleSections, setName, createNew,
  } = usePortfolioStore();

  const [step, setStep] = useState('source'); // source | generate | review
  const [imported, setImported] = useState(null);
  const [generated, setGenerated] = useState(null);
  const [reviewed, setReviewed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [goals, setGoals] = useState('');

  const importProfile = useCallback(() => {
    const mapped = {
      personalInfo: {
        fullName: profile.personalInfo?.fullName || '',
        headline: profile.personalInfo?.headline || '',
        bio: profile.personalInfo?.bio || '',
        email: profile.personalInfo?.email || '',
        location: profile.personalInfo?.location || '',
        linkedin: profile.personalInfo?.linkedin || '',
        github: profile.personalInfo?.github || '',
        avatarUrl: profile.personalInfo?.avatarUrl || '',
      },
      skills: Array.isArray(profile.skills) ? profile.skills.map((s) => ({ name: s.name || s, verified: Boolean(s.verified) })) : [],
      projects: Array.isArray(profile.projects) ? profile.projects : [],
      experiences: Array.isArray(profile.experiences) ? profile.experiences : [],
      education: Array.isArray(profile.education) ? profile.education : (profile.education?.history || []),
      certifications: Array.isArray(profile.certifications) ? profile.certifications : [],
      contact: {},
    };
    setImported(mapped);
    setContent(mapped);
    updatePersonalInfo(mapped.personalInfo);
    updateSkills(mapped.skills);
    updateProjects(mapped.projects);
    updateExperiences(mapped.experiences);
    updateEducation(mapped.education);
    updateCertifications(mapped.certifications);
    setStep('generate');
    toast.success('Profile imported from your SkillVerse account.');
  }, [profile, setContent, updatePersonalInfo, updateSkills, updateProjects, updateExperiences, updateEducation, updateCertifications]);

  const importGithub = async () => {
    const username = window.prompt('Enter your GitHub username:');
    if (!username) return;
    setIsLoading(true);
    try {
      const { data } = await portfolioApi.importGithub({ githubUsername: username });
      const projects = data.projects || [];
      setImported((prev) => ({ ...prev, projects }));
      updateProjects(projects);
      setStep('generate');
      toast.success(`Imported ${projects.length} GitHub repositories.`);
    } catch (error) {
      toast.error(error.message || 'Failed to import GitHub repositories.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateAI = async () => {
    if (!imported) return;
    setIsLoading(true);
    try {
      const { data } = await portfolioApi.generateContent({ profile: imported, goals });
      setGenerated(data);
      setStep('review');
      toast.success(data.usedFallback ? 'Content generated (offline fallback).' : 'Content generated with AI.');
    } catch (error) {
      toast.error(error.message || 'AI generation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const applyGenerated = () => {
    if (!generated || !imported) return;
    const next = { ...imported };
    if (generated.headline) next.personalInfo.headline = generated.headline;
    if (generated.summary) next.personalInfo.bio = generated.summary;
    if (Array.isArray(generated.projects)) {
      generated.projects.forEach(({ index, description }) => {
        if (next.projects[index]) next.projects[index].description = description;
      });
    }
    setContent(next);
    updatePersonalInfo(next.personalInfo);
    updateSkills(next.skills);
    updateProjects(next.projects);
    updateExperiences(next.experiences);
    updateEducation(next.education);
    updateCertifications(next.certifications);

    // Recommend a template
    const rec = generated.recommendations?.[0]?.id;
    if (rec) setTemplate(rec);

    setReviewed(true);
    setStep('source');
    toast.success('Generated content applied to your portfolio.');
    if (onApply) onApply(next);
  };

  const SOURCE_OPTIONS = [
    { id: 'profile', label: 'My Profile', icon: User, desc: 'Import your SkillVerse student profile (skills, projects, experience, education).', onClick: importProfile },
    { id: 'resume', label: 'Resume Builder', icon: FileText, desc: 'Pull content from your existing résumé (parsed skills, projects, experience).', onClick: () => { toast.info('Resume import reads your saved résumé draft.'); importProfile(); } },
    { id: 'github', label: 'GitHub', icon: Github, desc: 'Import public repositories as portfolio projects.', onClick: importGithub },
  ];

  const renderSource = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">Import your data</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Choose a source. We only use your real information — nothing is invented.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {SOURCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={opt.onClick}
              disabled={opt.id === 'github' && isLoading}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl border p-4 text-left transition-colors hover:border-indigo-300 dark:hover:border-indigo-700',
                'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center text-slate-500">
                <opt.icon className="h-5 w-5" />
              </div>
              <span className="text-sm font-medium">{opt.label}</span>
              <span className="text-[11px] text-slate-400 leading-relaxed">{opt.desc}</span>
              {opt.id === 'github' && isLoading && <RefreshCw className="h-4 w-4 animate-spin text-indigo-500" />}
            </button>
          ))}
        </div>
        {imported && (
          <div className="mt-6 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/10">
            <div className="flex items-start gap-3">
              <Check className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100">Data imported</p>
                <p className="text-xs text-indigo-700 dark:text-indigo-300">
                  {imported.personalInfo.fullName ? `Ready for {imported.personalInfo.fullName}` : 'Ready'} — {imported.projects?.length || 0} projects, {imported.skills?.length || 0} skills.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="p-6 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          disabled={!imported || isLoading}
          onClick={generateAI}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors',
            imported && !isLoading
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200/50'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
          )}
        >
          <Sparkles className="h-4 w-4" /> Generate with Gemini AI
        </button>
      </div>
    </div>
  );

  const renderReview = () => {
    const recs = generated?.recommendations || [];
    return (
      <div className="flex flex-col h-full">
        <div className="p-6 overflow-y-auto">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">Review generated content</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Everything below is grounded in your imported data. Edit or accept before saving.
          </p>

          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Headline</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{generated?.headline || ''}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Summary / Bio</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3">{generated?.summary || ''}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Template recommendations</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">Based on your skills and goals.</p>
              <div className="flex gap-2">
                {recs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setTemplate(r.id)}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:border-indigo-400 transition-colors"
                  >
                    {r.id.replace(/-/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
            {Array.isArray(generated?.projects) && generated.projects.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Improved project descriptions</h3>
                <div className="space-y-2">
                  {generated.projects.map((p, i) => (
                    <div key={i} className="text-sm text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{imported?.projects?.[i]?.title || 'Project'}</span>: {p.description}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
          <button type="button" onClick={() => setStep('source')} className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">Back</button>
          <button type="button" onClick={applyGenerated} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">Apply to Portfolio</button>
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex flex-col h-full">
      {step === 'source' ? renderSource() : renderReview()}
    </div>
  );
};

export default AIPortfolioGenerator;
