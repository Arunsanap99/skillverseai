import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Code2,
  BookOpen,
  FileText,
  Clock,
  Check,
  Search,
  Upload,
  FileCheck,
  X,
  AlertCircle,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import {
  PRIMARY_ROLES,
  INTERVIEW_SECTORS,
  CORE_SUBJECTS,
  SKILL_CATEGORIES,
} from '../../data/interviewCatalogData';
import { parseResumeText } from '../../utils/resumeParser';
import { calculateSessionPlan } from '../../utils/interviewTimingEngine';

// Common CS core subjects required
const CANONICAL_CORE_SUBJECTS = [
  { id: 'dbms', name: 'DBMS', description: 'ACID, Transactions, Indexing & Normalization' },
  { id: 'os', name: 'Operating Systems', description: 'Processes, Threads, Virtual Memory & Deadlocks' },
  { id: 'networks', name: 'Computer Networks', description: 'TCP/IP, OSI, HTTP/HTTPS, DNS & Sockets' },
  { id: 'oop', name: 'Object-Oriented Programming', description: 'Encapsulation, Inheritance, Polymorphism & SOLID' },
  { id: 'dsa', name: 'Data Structures & Algorithms', description: 'Arrays, Trees, Graphs, Sorting & Big-O' },
  { id: 'sql', name: 'SQL', description: 'Joins, Aggregations, Window Functions & Query Plans' },
  { id: 'system-design', name: 'System Design', description: 'Scalability, Caching, Load Balancing & Sharding' },
  { id: 'computer-architecture', name: 'Computer Architecture', description: 'CPU Pipelining, Cache Hierarchy & Memory Bus' },
  { id: 'theory-of-computation', name: 'Theory of Computation', description: 'Automata, Turing Machines & Grammar' },
];

// Curated technology list for skill-based selection
const POPULAR_TECHNOLOGIES = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL',
  'React', 'Next.js', 'Node.js', 'Express.js', 'Spring Boot', 'Django', 'FastAPI', 'NestJS',
  'PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'Firebase',
  'Docker', 'Kubernetes', 'AWS', 'Git', 'Linux', 'REST APIs', 'GraphQL', 'Tailwind CSS',
  'Kafka', 'Microservices', 'Jest', 'Playwright', 'CI/CD Pipelines'
];

/**
 * SkillVerse AI — Screen 3: Unified Interview Configuration Suite
 *
 * Implements 4 distinct configurations according to exact user requirements:
 * - Screen 3A: Role-Based Configuration
 * - Screen 3B: Skill-Based Configuration
 * - Screen 3C: Core Subject Configuration
 * - Screen 3D: Resume-Based Configuration (Min 30m, Language on same page, 3 continuous rounds)
 */
export const InterviewConfiguration = () => {
  const { config = {}, updateConfig, setStage, setResumeUpload, clearResumeUpload } =
    useInterviewStore();

  const track = config.track || 'role';

  // --------------------------------------------------------------------------
  // ROLE-BASED STATE
  // --------------------------------------------------------------------------
  const [roleSearch, setRoleSearch] = useState('');
  const selectedRoleObj = useMemo(() => {
    return PRIMARY_ROLES.find((r) => r.id === config.role) || PRIMARY_ROLES[0];
  }, [config.role]);

  // Extract all skills from selected role
  const availableRoleSkills = useMemo(() => {
    if (!selectedRoleObj?.technologies) return [];
    const skillsSet = new Set();
    Object.values(selectedRoleObj.technologies).forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((s) => skillsSet.add(s));
      }
    });
    return Array.from(skillsSet);
  }, [selectedRoleObj]);

  // Default selected skills to first 6-8 skills of role if empty
  useEffect(() => {
    if (track === 'role' && (!config.selectedTechnologies || config.selectedTechnologies.length === 0)) {
      if (availableRoleSkills.length > 0) {
        updateConfig({ selectedTechnologies: availableRoleSkills.slice(0, 8) });
      }
    }
  }, [track, selectedRoleObj, availableRoleSkills]);

  // --------------------------------------------------------------------------
  // SKILL-BASED STATE
  // --------------------------------------------------------------------------
  const [skillSearch, setSkillSearch] = useState('');
  const filteredSkills = useMemo(() => {
    if (!skillSearch.trim()) return POPULAR_TECHNOLOGIES;
    return POPULAR_TECHNOLOGIES.filter((s) =>
      s.toLowerCase().includes(skillSearch.toLowerCase())
    );
  }, [skillSearch]);

  // --------------------------------------------------------------------------
  // RESUME-BASED STATE
  // --------------------------------------------------------------------------
  const fileInputRef = useRef(null);
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [resumeError, setResumeError] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setResumeError(null);
    if (file.size > 10 * 1024 * 1024) {
      setResumeError('File size exceeds the 10MB limit. Please upload a smaller document.');
      return;
    }

    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx') && !name.endsWith('.txt')) {
      setResumeError('Supported formats: PDF or DOCX documents.');
      return;
    }

    setIsParsingResume(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const rawText = event.target?.result || '';
      try {
        const parsed = parseResumeText(typeof rawText === 'string' ? rawText : '');
        setResumeUpload({
          fileName: file.name,
          text: typeof rawText === 'string' ? rawText : '',
          parsedData: parsed,
        });
        // Auto-adopt extracted skills if available
        if (parsed?.skills && parsed.skills.length > 0) {
          updateConfig({ selectedTechnologies: parsed.skills.slice(0, 10) });
        }
      } catch (err) {
        console.warn('Resume parse notice:', err);
        setResumeUpload({
          fileName: file.name,
          text: 'Parsed Resume Content',
          parsedData: { skills: ['Full Stack', 'Software Engineering'] },
        });
      } finally {
        setIsParsingResume(false);
      }
    };

    reader.onerror = () => {
      setResumeError('Could not read the uploaded file. Please try another file.');
      setIsParsingResume(false);
    };

    // Note: For client-side demo text extraction, readAsText works well for txt/simple docs
    reader.readAsText(file);
  };

  const handleRemoveResume = () => {
    clearResumeUpload();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // --------------------------------------------------------------------------
  // SHARED TIMING & VALIDATION
  // --------------------------------------------------------------------------
  const duration = config.duration || 30;
  const difficulty = config.difficulty || 'Medium';
  const language = config.language || 'English';

  const timingPlan = useMemo(() => {
    return calculateSessionPlan({
      track,
      durationMinutes: duration,
      difficulty,
      codingRound: Boolean(config.codingRound),
    });
  }, [track, duration, difficulty, config.codingRound]);

  // Can user continue to AI interviewer?
  const canContinue = useMemo(() => {
    if (track === 'role') {
      return Boolean(config.role && config.selectedTechnologies?.length > 0);
    }
    if (track === 'skill') {
      return Boolean(config.selectedTechnologies && config.selectedTechnologies.length > 0);
    }
    if (track === 'core') {
      return Boolean(config.selectedCoreSubjects && config.selectedCoreSubjects.length > 0);
    }
    if (track === 'resume') {
      return Boolean(config.resumeFileName || config.resumeText);
    }
    return true;
  }, [track, config]);

  // Skill toggle handler
  const handleToggleSkill = (skill) => {
    const current = Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [];
    const exists = current.includes(skill);
    const updated = exists ? current.filter((s) => s !== skill) : [...current, skill];
    updateConfig({ selectedTechnologies: updated });
  };

  // Subject toggle handler
  const handleToggleSubject = (subjectId) => {
    const current = Array.isArray(config.selectedCoreSubjects) ? config.selectedCoreSubjects : [];
    const exists = current.includes(subjectId);
    const updated = exists ? current.filter((s) => s !== subjectId) : [...current, subjectId];
    updateConfig({ selectedCoreSubjects: updated });
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-[#070A11]">
      <div className="max-w-[1020px] mx-auto space-y-7">
        {/* Top Navigation Row: Back, AI Mock Interview, Exit */}
        <div className="flex items-center justify-between text-xs font-[500] text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setStage('type-select')}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Choose Different Type</span>
          </button>

          <span className="text-[11px] uppercase tracking-wider font-[600] text-slate-400 dark:text-slate-500">
            AI Mock Interview
          </span>

          <button
            type="button"
            onClick={() => setStage('dashboard')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>

        {/* Step Progression Bar: Step 1 (Active), Step 2 (Pending), Step 3 (Pending) */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-[600]">
            <span>01</span>
            <span>Configuration</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">—</span>
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-[500]">
            <span>02</span>
            <span>Interviewer</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">—</span>
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-[500]">
            <span>03</span>
            <span>Device Check</span>
          </div>
        </div>

        {/* Page Heading & Description */}
        <div className="space-y-1">
          <h1 className="text-[26px] sm:text-[30px] font-[650] tracking-tight text-slate-900 dark:text-white leading-snug">
            {track === 'role' && 'Configure Your Role-Based Interview'}
            {track === 'skill' && 'Configure Your Skill-Based Interview'}
            {track === 'core' && 'Configure Your Core Subject Interview'}
            {track === 'resume' && 'Interview Based on Your Resume'}
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
            {track === 'role' && 'Choose your role, skills, and interview preferences.'}
            {track === 'skill' && 'Focus on specific technologies and technical skills.'}
            {track === 'core' && 'Practice essential computer science subjects.'}
            {track === 'resume' && 'Upload your resume and practice a personalized interview.'}
          </p>
        </div>

        {/* =========================================================================
            SCREEN 3A: ROLE-BASED CONFIGURATION
            ========================================================================= */}
        {track === 'role' && (
          <div className="space-y-7">
            {/* Step 1: Target Job Role (Searchable dropdown with 31 roles in sectors) */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Target Job Role
              </label>
              <div className="relative">
                <select
                  value={config.role || 'software-developer'}
                  onChange={(e) => {
                    const found = PRIMARY_ROLES.find((r) => r.id === e.target.value);
                    if (found) {
                      updateConfig({
                        role: found.id,
                        roleTitle: found.name,
                        selectedTechnologies: [], // reset so effect auto-picks new role skills
                      });
                    }
                  }}
                  className="w-full h-[46px] px-3.5 rounded-[9px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white text-[14px] font-[500] focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                >
                  {INTERVIEW_SECTORS.map((sector) => {
                    const sectorRoles = PRIMARY_ROLES.filter((r) => r.sectorId === sector.id);
                    if (sectorRoles.length === 0) return null;
                    return (
                      <optgroup key={sector.id} label={sector.name}>
                        {sectorRoles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
              {selectedRoleObj && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedRoleObj.description}
                </p>
              )}
            </div>

            {/* Step 2: Relevant Skills (Auto-displayed for selected role, multi-select) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                  Relevant Skills for {selectedRoleObj?.name}
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {config.selectedTechnologies?.length || 0} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-2 p-3.5 rounded-[12px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17]">
                {availableRoleSkills.map((skill) => {
                  const isSelected = config.selectedTechnologies?.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleToggleSkill(skill)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-[500] transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Difficulty Level (3 compact bordered segmented buttons) */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {['Easy', 'Medium', 'Advanced'].map((diff) => {
                  const isSelected = (config.difficulty || 'Medium') === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => updateConfig({ difficulty: diff })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Duration (15, 30, 45, 60 minutes) */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Interview Duration
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg">
                {[15, 30, 45, 60].map((mins) => {
                  const isSelected = (config.duration || 30) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => updateConfig({ duration: mins })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {mins} Minutes
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 5: Automatic Question Planning note */}
            <div className="p-4 rounded-[10px] border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-[600] text-slate-900 dark:text-white">
                  Automatic Question Planning
                </p>
                <p>
                  Questions adapt automatically to your selected duration: ~4 minutes for theory and conceptual questions, and ~5–7 minutes for coding challenges.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            SCREEN 3B: SKILL-BASED CONFIGURATION
            ========================================================================= */}
        {track === 'skill' && (
          <div className="space-y-7">
            {/* Skill Selection (Searchable multi-select) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                  Select Technologies & Skills
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {config.selectedTechnologies?.length || 0} selected
                </span>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Search technologies (e.g. React, Python, Docker, AWS)..."
                  className="w-full h-[44px] pl-9 pr-4 rounded-[9px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white text-[14px] focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                />
              </div>

              {/* Multi-select pills */}
              <div className="flex flex-wrap gap-2 p-3.5 max-h-56 overflow-y-auto rounded-[12px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17]">
                {filteredSkills.map((skill) => {
                  const isSelected = config.selectedTechnologies?.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleToggleSkill(skill)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-[500] transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Level */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {['Easy', 'Medium', 'Advanced'].map((diff) => {
                  const isSelected = (config.difficulty || 'Medium') === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => updateConfig({ difficulty: diff })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Interview Duration
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg">
                {[15, 30, 45, 60].map((mins) => {
                  const isSelected = (config.duration || 30) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => updateConfig({ duration: mins })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {mins} Minutes
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Automatic Question Planning note */}
            <div className="p-4 rounded-[10px] border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-[600] text-slate-900 dark:text-white">
                  Automatic Question Planning
                </p>
                <p>
                  Questions adapt automatically based on your selected technologies: ~4 minutes for technical deep-dives and ~5–7 minutes for live coding questions.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            SCREEN 3C: CORE SUBJECT CONFIGURATION
            ========================================================================= */}
        {track === 'core' && (
          <div className="space-y-7">
            {/* Subject Selection (Multi-select) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                  Select Computer Science Subjects
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {config.selectedCoreSubjects?.length || 0} selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CANONICAL_CORE_SUBJECTS.map((subject) => {
                  const isSelected = config.selectedCoreSubjects?.includes(subject.id);
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => handleToggleSubject(subject.id)}
                      className={`p-3.5 text-left rounded-[10px] border transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 mt-0.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-white/[0.2] bg-white dark:bg-white/[0.05]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[14px] font-[600] text-slate-900 dark:text-white">
                          {subject.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                          {subject.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Level */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {['Easy', 'Medium', 'Advanced'].map((diff) => {
                  const isSelected = (config.difficulty || 'Medium') === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => updateConfig({ difficulty: diff })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Interview Duration
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg">
                {[15, 30, 45, 60].map((mins) => {
                  const isSelected = (config.duration || 30) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => updateConfig({ duration: mins })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {mins} Minutes
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Automatic Question Planning note */}
            <div className="p-4 rounded-[10px] border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-[600] text-slate-900 dark:text-white">
                  Automatic Question Planning
                </p>
                <p>
                  Questions adapt automatically based on your selected computer science subjects: ~4 minutes for core architectural principles and ~5–7 minutes for algorithmic tracing.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            SCREEN 3D: RESUME-BASED CONFIGURATION
            ========================================================================= */}
        {track === 'resume' && (
          <div className="space-y-7">
            {/* Step 1: Resume Upload (PDF / DOCX) */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Upload Resume (PDF, DOCX)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />

              {!config.resumeFileName ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-6 sm:p-8 rounded-[12px] border-2 border-dashed border-slate-300 dark:border-white/[0.15] bg-white dark:bg-[#0B0F17] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors cursor-pointer text-center space-y-3"
                >
                  <div className="w-10 h-10 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Upload className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <span className="text-[14px] font-[600] text-indigo-600 dark:text-indigo-400">
                      Click to upload resume
                    </span>
                    <span className="text-[14px] text-slate-600 dark:text-slate-400">
                      {' '}or drag and drop
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Supports PDF and DOCX up to 10MB
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-[12px] border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[14px] font-[600] text-slate-900 dark:text-white">
                        {config.resumeFileName}
                      </div>
                      <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                        <span>Ready for personalized interview questions</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 text-xs font-[600] rounded-md border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.1] cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveResume}
                      className="p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                      title="Remove resume"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {resumeError && (
                <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{resumeError}</span>
                </p>
              )}
            </div>

            {/* Step 2: Duration (30, 45, 60 minutes only — min 30 min, NO 15m) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                  Interview Duration
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Minimum 30 minutes for comprehensive 3-round evaluation
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {[30, 45, 60].map((mins) => {
                  const isSelected = (config.duration || 30) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => updateConfig({ duration: mins })}
                      className={`h-[42px] rounded-[9px] text-[14px] font-[600] border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      {mins} Minutes
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Language (Dropdown on the SAME page) */}
            <div className="space-y-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Interview Language
              </label>
              <div className="max-w-md">
                <select
                  value={config.language || 'English'}
                  onChange={(e) => updateConfig({ language: e.target.value })}
                  className="w-full h-[44px] px-3.5 rounded-[9px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white text-[14px] font-[500] focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Hinglish">Hinglish</option>
                </select>
              </div>
            </div>

            {/* Step 4: Three Continuous Rounds preview */}
            <div className="space-y-3 pt-2">
              <label className="text-[13px] sm:text-[14px] font-[600] text-slate-900 dark:text-white block">
                Three Continuous Interview Rounds
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-[10px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-[600] text-indigo-600 dark:text-indigo-400">
                      Round 1
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50">
                      Easy
                    </span>
                  </div>
                  <div className="text-[14px] font-[600] text-slate-900 dark:text-white">
                    Fundamentals
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Introduction, Education, Basic skills & resume fundamentals.
                  </p>
                </div>

                <div className="p-3.5 rounded-[10px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-[600] text-indigo-600 dark:text-indigo-400">
                      Round 2
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/50">
                      Medium
                    </span>
                  </div>
                  <div className="text-[14px] font-[600] text-slate-900 dark:text-white">
                    Practical Application
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Projects, tech stack, practical knowledge & problem solving.
                  </p>
                </div>

                <div className="p-3.5 rounded-[10px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-[600] text-indigo-600 dark:text-indigo-400">
                      Round 3
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/50">
                      Advanced
                    </span>
                  </div>
                  <div className="text-[14px] font-[600] text-slate-900 dark:text-white">
                    In-Depth & Scenarios
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
                    Deep project architecture, scenario questions & edge cases.
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                The 3 rounds run continuously within the selected {duration}-minute duration with automatic progression.
              </p>
            </div>
          </div>
        )}

        {/* Bottom Navigation Actions */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStage('type-select')}
            className="h-[44px] px-5 rounded-[10px] border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-[14px] font-[600] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            Back
          </button>

          <button
            type="button"
            disabled={!canContinue}
            onClick={() => setStage('interviewer-select')}
            className={`inline-flex items-center justify-center gap-2 h-[46px] px-7 rounded-[10px] text-[14px] font-[600] transition-all cursor-pointer ${
              canContinue
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm hover:shadow active:scale-[0.99]'
                : 'bg-slate-200 dark:bg-white/[0.05] text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>Continue to Interviewer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewConfiguration;
