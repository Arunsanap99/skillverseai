import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Upload,
  FileCheck,
  FileText,
  X,
  AlertCircle,
  Plus,
  RefreshCw,
  Edit3,
  Check,
  Briefcase,
  FolderGit2,
  GraduationCap,
  Code2,
  Database,
  Gauge,
  Clock,
  HelpCircle,
  Globe2,
  MessageSquarePlus,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { parseResumeText } from '../../utils/resumeParser';
import { QuestionSourceSelector } from './QuestionSourceSelector';
import {
  InterviewConfigShell,
  ConfigSectionCard,
  DifficultySelector,
  InterviewPreferencesCard,
  SessionOverviewCard,
  MobileStickyContinueBar,
  computeDynamicEstimate,
  normalizeDifficultyValue,
  normalizeDurationValue,
  LANGUAGE_OPTIONS,
} from './InterviewConfigPrimitives';

const extractFlatSkills = (parsedSkills = []) => {
  if (!Array.isArray(parsedSkills)) return [];
  const flattened = parsedSkills.flatMap((entry) => {
    if (typeof entry === 'string') return [entry];
    if (entry && Array.isArray(entry.skills)) return entry.skills;
    return [];
  });
  return Array.from(new Set(flattened.map((s) => String(s).trim()).filter(Boolean)));
};

const normalizeListItems = (arr = []) => {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const parts = [
          item.title || item.role || item.name || item.degree,
          item.company || item.institution,
          item.description || item.summary,
        ].filter(Boolean);
        return parts.join(' — ').trim();
      }
      return '';
    })
    .filter(Boolean);
};

export const ResumeBasedConfiguration = () => {
  const {
    config = {},
    updateConfig,
    setStage,
    setResumeUpload,
    clearResumeUpload,
  } = useInterviewStore();

  const fileInputRef = useRef(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState(config.resumeText || '');
  const [showPreview, setShowPreview] = useState(false);
  const [editInsightsMode, setEditInsightsMode] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [isNavigating, setIsNavigating] = useState(false);

  // Enforce no coding challenges on Resume-Based interviews
  useEffect(() => {
    if (config.codingRound) {
      updateConfig({ codingRound: false });
    }
  }, [config.codingRound, updateConfig]);

  const insights = useMemo(() => {
    if (config.resumeInsights && typeof config.resumeInsights === 'object') {
      return config.resumeInsights;
    }
    const parsed = config.resumeParsedData;
    if (!parsed) return null;
    return {
      skills: extractFlatSkills(parsed.skills),
      projects: normalizeListItems(parsed.projects),
      experience: normalizeListItems(parsed.experience),
      education: [
        ...normalizeListItems(parsed.education),
        ...normalizeListItems(parsed.certifications),
      ],
      achievements: normalizeListItems(parsed.achievements),
      experienceLevel:
        parsed.experienceLevel ||
        (Array.isArray(parsed.experience) && parsed.experience.length > 0
          ? `${parsed.experience.length} ${parsed.experience.length === 1 ? 'role' : 'roles'} detected`
          : 'Fresher / Entry-Level'),
    };
  }, [config.resumeInsights, config.resumeParsedData]);

  const hasResume = Boolean(config.resumeFileName || config.resumeText);

  const runResumeAnalysis = (fileName, rawText) => {
    setUploadError('');
    setIsAnalyzing(true);
    setUploadProgress(40);

    setTimeout(() => {
      try {
        const cleaned = String(rawText || '')
          .replace(/[^\x20-\x7E\r\n\t]+/g, ' ')
          .replace(/\s{3,}/g, '\n')
          .trim();

        const isPdfBinaryFallback = fileName.toLowerCase().endsWith('.pdf') && cleaned.length < 10;
        const textForParse = isPdfBinaryFallback
          ? `Uploaded Resume PDF: ${fileName}\nSkills: Problem Solving, Software Engineering`
          : cleaned;

        if (!textForParse || textForParse.length < 10) {
          throw new Error('Could not extract readable text. Try another file or paste your resume text.');
        }

        setUploadProgress(80);
        const parsed = parseResumeText(textForParse);
        const extracted = {
          skills: extractFlatSkills(parsed?.skills),
          projects: normalizeListItems(parsed?.projects),
          experience: normalizeListItems(parsed?.experience),
          education: [
            ...normalizeListItems(parsed?.education),
            ...normalizeListItems(parsed?.certifications),
          ],
          achievements: normalizeListItems(parsed?.achievements),
          experienceLevel:
            Array.isArray(parsed?.experience) && parsed.experience.length > 0
              ? `${parsed.experience.length} ${parsed.experience.length === 1 ? 'role' : 'roles'} detected`
              : 'Fresher / Entry-Level',
        };

        setResumeUpload({
          fileName,
          text: textForParse,
          parsedData: parsed,
        });

        updateConfig({
          resumeInsights: extracted,
          selectedTechnologies: extracted.skills,
          resumeConfirmed: true,
          codingRound: false,
        });
        setUploadProgress(100);
      } catch (err) {
        setUploadError(err.message || 'Resume parsing failed. Please paste your resume text instead.');
        setUploadProgress(0);
      } finally {
        setIsAnalyzing(false);
      }
    }, 180);
  };

  const processFile = (file) => {
    if (!file || isAnalyzing) return;
    setUploadError('');

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds the 10 MB size limit. Please upload a smaller document.');
      return;
    }

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setUploadError('Invalid file type. Supported formats: PDF, DOCX, or TXT.');
      return;
    }

    setIsAnalyzing(true);
    setUploadProgress(15);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = typeof event.target?.result === 'string' ? event.target.result : '';
      runResumeAnalysis(file.name, content);
    };
    reader.onerror = () => {
      setUploadError('Failed to read file. Please retry or paste your resume text.');
      setIsAnalyzing(false);
      setUploadProgress(0);
    };
    reader.readAsText(file);
  };

  const handleRemoveResume = () => {
    clearResumeUpload();
    setPasteText('');
    setUploadProgress(0);
    setUploadError('');
    setShowPreview(false);
    setEditInsightsMode(false);
    updateConfig({
      resumeInsights: null,
      resumeConfirmed: false,
      selectedTechnologies: [],
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApplyPastedText = () => {
    const trimmed = pasteText.trim();
    if (!trimmed) return;
    setShowPasteBox(false);
    runResumeAnalysis(config.resumeFileName || 'Pasted_Resume.txt', trimmed);
  };

  const updateInsightsField = (field, value) => {
    if (!insights) return;
    const updated = { ...insights, [field]: value };
    updateConfig({
      resumeInsights: updated,
      selectedTechnologies: field === 'skills' ? value : updated.skills,
      resumeConfirmed: true,
    });
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    const clean = newSkillInput.trim();
    if (!clean || !insights) return;
    if (!insights.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      updateInsightsField('skills', [...insights.skills, clean]);
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    if (!insights) return;
    updateInsightsField('skills', insights.skills.filter((s) => s !== skill));
  };

  const difficulty = normalizeDifficultyValue(config.difficulty);
  const language = LANGUAGE_OPTIONS.includes(config.language) ? config.language : 'English';
  const duration = normalizeDurationValue(config.duration || 40);
  const followUpsEnabled = config.adaptiveFollowUps !== undefined ? Boolean(config.adaptiveFollowUps) : true;
  const questionSource = config.questionSource || 'ai-generated';

  const estimate = useMemo(
    () =>
      computeDynamicEstimate({
        durationMinutes: duration,
        codingEnabled: false,
        followUpsEnabled,
      }),
    [duration, followUpsEnabled]
  );

  useEffect(() => {
    if (config.questionCount !== estimate.totalQuestions) {
      updateConfig({ questionCount: estimate.totalQuestions });
    }
  }, [estimate.totalQuestions, config.questionCount, updateConfig]);

  const validationHint = useMemo(() => {
    if (!hasResume) return 'Upload or paste your resume to continue.';
    if (isAnalyzing) return 'Analyzing your resume...';
    return '';
  }, [hasResume, isAnalyzing]);

  const canContinue = !validationHint && !isNavigating;

  const handleNext = () => {
    if (!canContinue) return;
    setIsNavigating(true);
    updateConfig({
      track: 'resume',
      interviewType: 'Technical',
      codingRound: false,
      questionSource,
      difficulty,
      language,
      duration: estimate.durationMinutes,
      adaptiveFollowUps: followUpsEnabled,
      questionCount: estimate.totalQuestions,
      selectedTechnologies: insights?.skills || [],
      resumeConfirmed: true,
      deduplicateQuestions: true,
    });
    setStage('interviewer-select');
  };

  const summaryRows = [
    {
      label: 'Resume File',
      value: hasResume ? config.resumeFileName || 'Resume Text' : 'Pending upload',
      icon: FileText,
    },
    {
      label: 'Key Skills',
      value: insights?.skills?.length ? `${insights.skills.length} detected` : '—',
      chips: insights?.skills || [],
      icon: Code2,
    },
    {
      label: 'Question Source',
      value: questionSource === 'ai-generated' ? 'AI Generated' : 'Question Bank',
      icon: Database,
    },
    { label: 'Difficulty Level', value: difficulty, icon: Gauge },
    { label: 'Duration', value: `${estimate.durationMinutes} min`, icon: Clock },
    { label: 'Estimated Questions', value: String(estimate.totalQuestions), icon: HelpCircle },
    { label: 'Language', value: language, icon: Globe2 },
    { label: 'Follow-ups', value: followUpsEnabled ? 'Enabled' : 'Disabled', icon: MessageSquarePlus },
  ];

  const leftColumn = (
    <>
      {/* 01. RESUME UPLOAD & INSIGHTS */}
      <ConfigSectionCard
        step="01"
        title="Resume Upload & Insights"
        subtitle="Upload your PDF, DOCX, or TXT resume to personalize questions around your projects and skills."
        rightSlot={
          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="min-h-[38px] px-3 rounded-lg border border-blue-200 dark:border-blue-500/35 bg-blue-50/75 dark:bg-blue-500/15 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100/80 transition-colors cursor-pointer"
          >
            {showPasteBox ? 'Hide paste box' : 'Paste resume text'}
          </button>
        }
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => processFile(e.target.files?.[0])}
          className="hidden"
        />

        {!hasResume ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              processFile(e.dataTransfer?.files?.[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-5 sm:p-6 text-center space-y-2.5 transition-colors ${
              isDragging
                ? 'border-blue-500 dark:border-[#6685FF] bg-blue-50/70 dark:bg-[#192234]'
                : 'border-slate-300/90 dark:border-[#303C50] bg-slate-50/70 dark:bg-[#192234]/50 hover:border-blue-400/70 dark:hover:border-[#526B99]/70'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#151C2C] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center mx-auto text-blue-600 dark:text-[#6685FF]">
              <Upload className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">
                {isAnalyzing ? 'Analyzing your resume...' : 'Drag and drop your resume here, or browse'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                Supports PDF, DOCX, and TXT up to 10 MB
              </p>
            </div>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 bg-[#5064F5] hover:bg-[#4054E8] dark:bg-[#5064F5] dark:hover:bg-[#4054E8] text-white dark:text-[#F4F6FC] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Browse File</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Uploaded File Bar */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/80 dark:bg-[#192234]/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <FileCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {config.resumeFileName || 'Resume Text'}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    {isAnalyzing ? 'Extracting skills & projects...' : 'Uploaded & Analyzed'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400/60 cursor-pointer"
                >
                  {showPreview ? 'Hide Preview' : 'Preview'}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#151C2C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400/60 cursor-pointer"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleRemoveResume}
                  aria-label="Remove uploaded resume"
                  className="min-h-[38px] px-3 rounded-lg border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100/80 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>

            {showPreview && config.resumeText && (
              <pre className="p-3 rounded-xl bg-[#F5F7FB] dark:bg-[#0E1422] border border-[#DCE3EE] dark:border-[#303C50] text-xs text-slate-700 dark:text-[#A8B5CA] max-h-40 overflow-y-auto whitespace-pre-wrap font-sans">
                {config.resumeText}
              </pre>
            )}

            {/* Extracted Insights Summary */}
            {insights && !isAnalyzing && (
              <div className="p-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422]/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B4BFD6]">
                    Resume Insights
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditInsightsMode((v) => !v)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-xs font-semibold text-blue-600 dark:text-blue-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {editInsightsMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                    <span>{editInsightsMode ? 'Done Editing' : 'Edit Insights'}</span>
                  </button>
                </div>

                {/* Skills Chips */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Skills ({insights.skills.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {insights.skills.length === 0 ? (
                      <span className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                        No skills extracted automatically — add skills below.
                      </span>
                    ) : (
                      insights.skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-200 border border-blue-200/80 dark:border-blue-400/25"
                        >
                          <span>{skill}</span>
                          {editInsightsMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSkill(skill)}
                              aria-label={`Remove ${skill}`}
                              className="p-0.5 rounded-full hover:bg-blue-200/60 dark:hover:bg-blue-400/20 cursor-pointer"
                            >
                              <X className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </span>
                      ))
                    )}
                  </div>

                  {editInsightsMode && (
                    <form onSubmit={handleAddSkill} className="flex gap-2 pt-1 max-w-sm">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        placeholder="Add skill from resume..."
                        aria-label="Add skill from resume"
                        className="flex-1 min-h-[40px] px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      />
                      <button
                        type="submit"
                        disabled={!newSkillInput.trim()}
                        className="min-h-[40px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Projects & Experience Summary or Edit Boxes */}
                {!editInsightsMode ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="flex items-start gap-2 text-[#64748B] dark:text-[#A8B5CA]">
                      <FolderGit2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Projects: </span>
                        <span className="break-words">
                          {insights.projects?.length > 0
                            ? `${insights.projects.length} project${insights.projects.length > 1 ? 's' : ''} — ${insights.projects[0]}`
                            : 'Derived from resume highlights'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-[#64748B] dark:text-[#A8B5CA]">
                      <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Experience: </span>
                        <span className="break-words">
                          {insights.experience?.length > 0
                            ? insights.experience[0]
                            : insights.experienceLevel || 'Entry-Level / Academic'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {[
                      { key: 'projects', label: 'Projects (one per line)', Icon: FolderGit2 },
                      { key: 'experience', label: 'Experience / Internships', Icon: Briefcase },
                      { key: 'education', label: 'Education & Certifications', Icon: GraduationCap },
                    ].map(({ key, label, Icon }) => {
                      const list = Array.isArray(insights[key]) ? insights[key] : [];
                      return (
                        <div key={key} className="space-y-1">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            <span>{label}</span>
                          </label>
                          <textarea
                            rows={3}
                            value={list.join('\n')}
                            onChange={(e) =>
                              updateInsightsField(
                                key,
                                e.target.value
                                  .split('\n')
                                  .map((l) => l.trim())
                                  .filter(Boolean)
                              )
                            }
                            className="w-full p-2.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#192234] text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Analysis Progress Bar */}
        {(isAnalyzing || (uploadProgress > 0 && uploadProgress < 100)) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-[#B4BFD6]">
              <span>Analyzing resume content...</span>
              <span className="tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-[width] duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Paste Text Box */}
        {showPasteBox && (
          <div className="p-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/80 dark:bg-[#192234]/65 space-y-3">
            <label htmlFor="resume-paste-input" className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
              Paste Resume Content
            </label>
            <textarea
              id="resume-paste-input"
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste your skills, projects, work experience, and education..."
              className="w-full p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="min-h-[40px] px-3.5 rounded-lg text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-200/60 dark:hover:bg-[#202C42] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!pasteText.trim() || isAnalyzing}
                onClick={handleApplyPastedText}
                className="min-h-[40px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                Analyze Resume
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="p-3 rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/25 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </ConfigSectionCard>

      {/* 02. QUESTION SOURCE */}
      <QuestionSourceSelector
        stepNumber="02"
        value={questionSource}
        onChange={(val) => updateConfig({ questionSource: val })}
        subtitle="Tailor personalized resume questions with Gemini AI or match from our bank."
      />

      {/* 03. DIFFICULTY LEVEL */}
      <DifficultySelector
        stepNumber="03"
        value={difficulty}
        onChange={(val) => updateConfig({ difficulty: val })}
      />

      {/* 04. INTERVIEW PREFERENCES (NO Coding Toggle in Resume-Based) */}
      <InterviewPreferencesCard
        stepNumber="04"
        title="Interview Preferences"
        subtitle="Set session duration, interview language, and follow-up probing across fundamentals, projects, and architecture."
        duration={duration}
        onDurationChange={(mins) => updateConfig({ duration: mins })}
        language={language}
        onLanguageChange={(lang) => updateConfig({ language: lang })}
        followUpsEnabled={followUpsEnabled}
        onFollowUpsChange={(next) => updateConfig({ adaptiveFollowUps: next })}
        showCodingToggle={false}
      />
    </>
  );

  const overviewCard = (
    <SessionOverviewCard
      trackLabel="Resume-Based"
      rows={summaryRows}
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      codingEnabled={false}
      validationHint={validationHint}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  const mobileStickyAction = (
    <MobileStickyContinueBar
      durationMinutes={estimate.durationMinutes}
      estimatedQuestions={estimate.totalQuestions}
      validationHint={validationHint}
      canContinue={canContinue}
      isBusy={isNavigating}
      onContinue={handleNext}
    />
  );

  return (
    <InterviewConfigShell
      title="Resume-Based Interview Configuration"
      subtitle="Upload your resume to get personalized questions aligned with your skills, projects, and experience."
      trackBadge="Resume-Based"
      backLabel="Back"
      onBack={() => setStage('dashboard')}
      leftColumn={leftColumn}
      overviewCard={overviewCard}
      mobileStickyAction={mobileStickyAction}
    />
  );
};

export default ResumeBasedConfiguration;
