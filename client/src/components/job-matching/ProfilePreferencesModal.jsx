import React, { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Upload, FileText, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { jobMatchingApi } from '../../services/jobMatchingService';
import { toast } from 'sonner';

export const ProfilePreferencesModal = ({
  open,
  onClose,
  initialProfile,
  initialPreferences,
  onSaved,
}) => {
  const opener = React.useRef(null);
  const [tab, setTab] = useState('profile'); // 'profile' | 'preferences'
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [skillsText, setSkillsText] = useState('');
  const [summary, setSummary] = useState('');
  const [currentRole, setCurrentRole] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [projectsCount, setProjectsCount] = useState(1);

  const [preferredRolesText, setPreferredRolesText] = useState('');
  const [preferredLocationsText, setPreferredLocationsText] = useState('');
  const [workModes, setWorkModes] = useState([]);
  const [employmentTypes, setEmploymentTypes] = useState([]);
  const [requiresVisaSponsorship, setRequiresVisaSponsorship] = useState(false);
  const [strictWorkMode, setStrictWorkMode] = useState(false);

  useEffect(() => {
    if (initialProfile) {
      setSkillsText((initialProfile.skills || []).join(', '));
      setSummary(initialProfile.summary || '');
      setCurrentRole(initialProfile.currentRole || '');
      setYearsOfExperience(Number(initialProfile.yearsOfExperience || 0));
      setProjectsCount((initialProfile.projects || []).length);
    }
    if (initialPreferences) {
      setPreferredRolesText((initialPreferences.preferredRoles || []).join(', '));
      setPreferredLocationsText((initialPreferences.preferredLocations || []).join(', '));
      setWorkModes(initialPreferences.workModes || []);
      setEmploymentTypes(initialPreferences.employmentTypes || []);
      setRequiresVisaSponsorship(Boolean(initialPreferences.requiresVisaSponsorship));
      setStrictWorkMode(Boolean(initialPreferences.strictFilters?.workMode));
    }
  }, [initialProfile, initialPreferences, open]);

  if (!open) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds 5MB limit.');
      return;
    }
    const lowerName = file.name.toLowerCase();
    const inferredMime =
      file.type ||
      (lowerName.endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : lowerName.endsWith('.txt')
          ? 'text/plain'
          : 'application/pdf');
    setParsing(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = String(reader.result || '').split(',')[1] || '';
          const parsed = await jobMatchingApi.parseResume({
            fileName: file.name,
            mimeType: inferredMime,
            fileBase64: base64,
          });
          if (parsed && parsed.isValidResume !== false && ((parsed.explicitSkills || []).length > 0 || parsed.summary)) {
            const skills = parsed.explicitSkills || [];
            const role = parsed.suitableRoles?.[0] || parsed.currentRole || '';
            const exp = Number(parsed.yearsOfExperience || 0);
            const projLen = (parsed.projects || []).length;
            setSkillsText(skills.join(', '));
            setSummary(parsed.summary || '');
            setCurrentRole(role);
            setYearsOfExperience(exp);
            setProjectsCount(projLen > 0 ? projLen : 1);
            if (!preferredRolesText && (parsed.suitableRoles || []).length > 0) {
              setPreferredRolesText(parsed.suitableRoles.join(', '));
            }
            toast.success(
              `Resume parsed (${skills.length} skills)! Fields autofilled — click Confirm & Match Jobs.`
            );
          } else {
            toast.error(parsed?.rejectionReason || parsed?.extractionNotice || 'Invalid document. Upload a valid resume.');
          }
        } catch (err) {
          toast.error(err?.message || 'Failed to parse resume');
        } finally {
          setParsing(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setParsing(false);
    }
  };

  const handleImportResumeBuilder = async () => {
    setParsing(true);
    try {
      const imported = await jobMatchingApi.importSkillVerseResume();
      if (imported?.found) {
        setSkillsText((imported.explicitSkills || []).join(', '));
        setSummary(imported.summary || '');
        setCurrentRole(imported.currentRole || '');
        setYearsOfExperience(Number(imported.yearsOfExperience || 0));
        setProjectsCount((imported.projects || []).length);
        toast.success('Imported from SkillVerse Resume Builder! Review and save.');
        return;
      }

      // Check local Resume Builder drafts in browser storage if cloud Firestore had none
      const localRaw =
        localStorage.getItem('skillverse_resume_draft') ||
        localStorage.getItem('resumeBuilderDraft') ||
        localStorage.getItem('resumes');
      if (localRaw) {
        const parsedLocal = JSON.parse(localRaw);
        const doc = Array.isArray(parsedLocal) ? parsedLocal[0] : parsedLocal;
        if (doc && (doc.skills || doc.summary || doc.experience || doc.projects)) {
          const skills = Array.isArray(doc.skills)
            ? doc.skills
            : typeof doc.skills === 'string'
            ? doc.skills.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
          setSkillsText(skills.join(', '));
          setSummary(doc.summary || doc.personalInfo?.summary || '');
          setCurrentRole(doc.targetRole || doc.experience?.[0]?.title || '');
          setYearsOfExperience(Array.isArray(doc.experience) ? doc.experience.length : 0);
          setProjectsCount(Array.isArray(doc.projects) ? doc.projects.length : 0);
          toast.success('Imported from local Resume Builder draft! Review and save.');
          return;
        }
      }

      toast.info(imported?.message || 'No saved resume found in Resume Builder. Upload a PDF/DOCX or enter skills manually.');
    } catch (err) {
      toast.error(err?.message || 'Could not check Resume Builder.');
    } finally {
      setParsing(false);
    }
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const projects = Array.from({ length: Math.max(0, Number(projectsCount || 0)) }, (_, i) => ({
        title: `Project ${i + 1}`,
        technologies: skills.slice(0, 4),
      }));

      const [savedProfile, savedPrefs] = await Promise.all([
        jobMatchingApi.saveProfile({
          summary,
          explicitSkills: skills,
          currentRole,
          yearsOfExperience: Number(yearsOfExperience || 0),
          projects,
          confirmedByUser: true,
        }),
        jobMatchingApi.savePreferences({
          preferredRoles: preferredRolesText.split(',').map((s) => s.trim()).filter(Boolean),
          preferredLocations: preferredLocationsText.split(',').map((s) => s.trim()).filter(Boolean),
          workModes,
          employmentTypes,
          requiresVisaSponsorship,
          strictFilters: { workMode: strictWorkMode },
        }),
      ]);
      toast.success('Profile & preferences saved! Refreshing AI job matches...');
      onSaved?.({ profile: savedProfile, preferences: savedPrefs });
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleItem = (arr, setArr, val) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/60" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => { opener.current = document.activeElement; }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
          className="fixed inset-0 m-auto z-[1101] w-[calc(100%-1.5rem)] max-w-2xl h-fit max-h-[calc(100dvh-2rem)] rounded-2xl bg-app-card text-app-text flex flex-col shadow-xl overflow-hidden"
        >
        <div className="px-4 py-2 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-primary" />
            <Dialog.Title className="text-lg font-semibold tracking-tight">Resume &amp; preferences</Dialog.Title>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 sm:px-5 pt-2 flex gap-2 border-b border-slate-200 dark:border-[#24324E]">
          {[
            { id: 'profile', label: 'Resume & Skills' },
            { id: 'preferences', label: 'Job Preferences' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-indigo-500 text-indigo-600 dark:text-[#8DA2FF]'
                  : 'border-transparent text-slate-500 dark:text-[#B4BFD6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form id="match-profile" onSubmit={handleSaveAll} className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {tab === 'profile' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/5 hover:bg-indigo-500/10 text-xs font-semibold text-indigo-600 dark:text-[#8DA2FF] cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500">
                  {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>Upload PDF / DOCX</span>
                  <input type="file" accept=".pdf,.docx,.txt,.png,.jpg,.jpeg" className="sr-only" onChange={handleFileUpload} />
                </label>

                <button
                  type="button"
                  onClick={handleImportResumeBuilder}
                  disabled={parsing}
                  className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] hover:border-indigo-500/40 text-xs font-semibold text-slate-700 dark:text-[#F4F6FC] cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>Import SkillVerse Resume</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <Input
                  label="Verified Skills (comma-separated)"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, Node.js, JavaScript, MongoDB, SQL..."
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Input
                    label="Target / Current Role"
                    value={currentRole}
                    onChange={(e) => setCurrentRole(e.target.value)}
                    placeholder="Frontend Developer"
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Input
                    label="Years of Experience"
                    type="number"
                    min={0}
                    max={40}
                    step="0.5"
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Input
                    label="Projects Built"
                    type="number"
                    min={0}
                    max={20}
                    value={projectsCount}
                    onChange={(e) => setProjectsCount(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200" htmlFor="match-summary">Professional Summary</label>
                <textarea id="match-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Briefly describe your technical background, projects, and goals..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Input
                  label="Preferred Roles"
                  value={preferredRolesText}
                  onChange={(e) => setPreferredRolesText(e.target.value)}
                  placeholder="Full Stack Developer, Software Engineer, React Developer"
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Input
                  label="Preferred Locations"
                  value={preferredLocationsText}
                  onChange={(e) => setPreferredLocationsText(e.target.value)}
                  placeholder="Bengaluru, Pune, Hyderabad, Remote"
                  className="text-xs"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Work Modes</label>
                <div className="flex flex-wrap gap-2">
                  {['remote', 'hybrid', 'onsite'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleItem(workModes, setWorkModes, m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                        workModes.includes(m)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Employment Types</label>
                <div className="flex flex-wrap gap-2">
                  {['full-time', 'internship', 'part-time', 'contract', 'freelance'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleItem(employmentTypes, setEmploymentTypes, t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                        employmentTypes.includes(t)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strictWorkMode}
                    onChange={(e) => setStrictWorkMode(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Treat Work Mode as strict requirement
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresVisaSponsorship}
                    onChange={(e) => setRequiresVisaSponsorship(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Require Visa Sponsorship (International)
                </label>
              </div>
            </>
          )}

        </form>
        <div className="shrink-0 p-3 sm:p-5 border-t border-app-border flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="match-profile" size="sm" disabled={saving || parsing} className="gap-1.5">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Confirm &amp; Match Jobs</span>
            </Button>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
