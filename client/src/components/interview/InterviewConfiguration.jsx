import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Clock,
  Check,
  Search,
  Upload,
  FileCheck,
  X,
  AlertCircle,
  Code2,
  FileText,
  ChevronDown,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import {
  PRIMARY_ROLES,
  INTERVIEW_SECTORS,
} from '../../data/interviewCatalogData';
import { parseResumeText } from '../../utils/resumeParser';
import { calculateSessionPlan } from '../../utils/interviewTimingEngine';
import { InterviewFlowHeader } from './InterviewFlowHeader';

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

const POPULAR_TECHNOLOGIES = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL',
  'React', 'Next.js', 'Node.js', 'Express.js', 'Spring Boot', 'Django', 'FastAPI', 'NestJS',
  'PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'Firebase',
  'Docker', 'Kubernetes', 'AWS', 'Git', 'Linux', 'REST APIs', 'GraphQL', 'Tailwind CSS',
  'Kafka', 'Microservices', 'Jest', 'Playwright', 'CI/CD Pipelines',
];

const extractFlatSkills = (parsedSkills = []) => {
  if (!Array.isArray(parsedSkills)) return [];
  const flattened = parsedSkills.flatMap((entry) => {
    if (typeof entry === 'string') return [entry];
    if (entry && Array.isArray(entry.skills)) return entry.skills;
    return [];
  });
  return Array.from(new Set(flattened.filter(Boolean)));
};

const RoleSelectDropdown = ({ value, onChange, selectedRole }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [roleQuery, setRoleQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const filteredSectors = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    return INTERVIEW_SECTORS.map((sector) => {
      const roles = PRIMARY_ROLES.filter((r) => {
        if (r.sectorId !== sector.id) return false;
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          sector.name.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
        );
      });
      return { ...sector, roles };
    }).filter((s) => s.roles.length > 0);
  }, [roleQuery]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        id="target-job-role-select"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white text-sm font-medium flex items-center justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 hover:border-slate-300 dark:hover:border-white/[0.2] transition-colors cursor-pointer shadow-2xs"
      >
        <span className="truncate">{selectedRole?.name || 'Select Target Job Role'}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-indigo-500' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby="target-job-role-label"
          className="absolute left-0 right-0 top-full mt-2 z-40 rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#0D121E] shadow-xl overflow-hidden"
        >
          <div className="p-2 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02]">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={roleQuery}
                onChange={(e) => setRoleQuery(e.target.value)}
                placeholder="Search target role or engineering field..."
                aria-label="Filter job roles"
                className="w-full h-9 pl-8.5 pr-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#070A11] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5 space-y-2">
            {filteredSectors.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No roles matched &ldquo;{roleQuery}&rdquo;
              </p>
            ) : (
              filteredSectors.map((sector) => (
                <div key={sector.id} className="space-y-0.5">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {sector.name}
                  </div>
                  {sector.roles.map((role) => {
                    const isSelected = role.id === value;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(role);
                          setIsOpen(false);
                          setRoleQuery('');
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] font-medium'
                        }`}
                      >
                        <span className="truncate">{role.name}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * SkillVerse AI — Screen 3: Unified Interview Configuration Suite
 *
 * 2-column desktop layout pairing focused configuration controls
 * with a live sticky Session Blueprint powered by calculateSessionPlan.
 */
export const InterviewConfiguration = () => {
  const { config = {}, updateConfig, setStage, setResumeUpload, clearResumeUpload } =
    useInterviewStore();

  const track = config.track || 'role';

  // Role-based state
  const selectedRoleObj = useMemo(() => {
    return PRIMARY_ROLES.find((r) => r.id === config.role) || PRIMARY_ROLES[0];
  }, [config.role]);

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

  useEffect(() => {
    if (track === 'role' && (!config.selectedTechnologies || config.selectedTechnologies.length === 0)) {
      if (availableRoleSkills.length > 0) {
        updateConfig({ selectedTechnologies: availableRoleSkills.slice(0, 6) });
      }
    }
  }, [track, selectedRoleObj, availableRoleSkills]);

  // Skill-based search
  const [skillSearch, setSkillSearch] = useState('');
  const filteredSkills = useMemo(() => {
    if (!skillSearch.trim()) return POPULAR_TECHNOLOGIES;
    return POPULAR_TECHNOLOGIES.filter((s) =>
      s.toLowerCase().includes(skillSearch.toLowerCase())
    );
  }, [skillSearch]);

  // Resume-based upload & paste fallback state
  const fileInputRef = useRef(null);
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [resumeError, setResumeError] = useState(null);
  const [showPasteResume, setShowPasteResume] = useState(false);
  const [pastedResumeText, setPastedResumeText] = useState(config.resumeText || '');

  const processResumeFile = (file) => {
    if (!file) return;

    setResumeError(null);
    if (file.size > 10 * 1024 * 1024) {
      setResumeError('File size exceeds the 10 MB limit. Please upload a smaller document.');
      return;
    }

    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx') && !name.endsWith('.txt')) {
      setResumeError('Supported formats: PDF, DOCX, or TXT documents.');
      return;
    }

    setIsParsingResume(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const rawContent = typeof event.target?.result === 'string' ? event.target.result : '';
      // Strip non-printable binary bytes from PDF/DOCX streams while retaining readable ASCII runs
      const cleanedText = rawContent
        .replace(/[^\x20-\x7E\r\n\t]+/g, ' ')
        .replace(/\s{3,}/g, '\n')
        .trim();

      try {
        const parsed = parseResumeText(cleanedText);
        const flatSkills = extractFlatSkills(parsed?.skills);

        setResumeUpload({
          fileName: file.name,
          text: cleanedText || `Uploaded resume: ${file.name}`,
          parsedData: parsed,
        });

        if (flatSkills.length > 0) {
          updateConfig({ selectedTechnologies: flatSkills.slice(0, 10) });
        }
      } catch (err) {
        console.warn('Resume parse notice:', err);
        setResumeUpload({
          fileName: file.name,
          text: `Uploaded resume: ${file.name}`,
          parsedData: { skills: [{ category: 'Core Stack', skills: ['Software Engineering'] }] },
        });
      } finally {
        setIsParsingResume(false);
      }
    };

    reader.onerror = () => {
      setResumeError('Could not read the uploaded file. Try another file or paste your summary below.');
      setIsParsingResume(false);
    };

    reader.readAsText(file);
  };

  const handleFileUpload = (e) => {
    processResumeFile(e.target.files?.[0]);
  };

  const handleDropFile = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) {
      processResumeFile(dropped);
    }
  };

  const handleRemoveResume = () => {
    clearResumeUpload();
    setPastedResumeText('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleApplyPastedResume = () => {
    const trimmed = pastedResumeText.trim();
    if (!trimmed) return;
    const parsed = parseResumeText(trimmed);
    const flatSkills = extractFlatSkills(parsed?.skills);
    setResumeUpload({
      fileName: config.resumeFileName || 'Pasted Resume Summary',
      text: trimmed,
      parsedData: parsed,
    });
    if (flatSkills.length > 0) {
      updateConfig({ selectedTechnologies: flatSkills.slice(0, 10) });
    }
    setShowPasteResume(false);
  };

  // Shared timing & validation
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

  const validationHint = useMemo(() => {
    if (track === 'role' && (!config.selectedTechnologies || config.selectedTechnologies.length === 0)) {
      return 'Select at least 1 skill to continue.';
    }
    if (track === 'skill' && (!config.selectedTechnologies || config.selectedTechnologies.length === 0)) {
      return 'Select at least 1 technology to continue.';
    }
    if (track === 'core' && (!config.selectedCoreSubjects || config.selectedCoreSubjects.length === 0)) {
      return 'Select at least 1 computer science subject to continue.';
    }
    if (track === 'resume' && !config.resumeFileName && !config.resumeText) {
      return 'Upload a resume or paste your background summary to continue.';
    }
    return '';
  }, [track, config]);

  const canContinue = !validationHint;

  const handleToggleSkill = (skill) => {
    const current = Array.isArray(config.selectedTechnologies) ? config.selectedTechnologies : [];
    const exists = current.includes(skill);
    const updated = exists ? current.filter((s) => s !== skill) : [...current, skill];
    updateConfig({ selectedTechnologies: updated });
  };

  const handleToggleSubject = (subjectId) => {
    const current = Array.isArray(config.selectedCoreSubjects) ? config.selectedCoreSubjects : [];
    const exists = current.includes(subjectId);
    const updated = exists ? current.filter((s) => s !== subjectId) : [...current, subjectId];
    updateConfig({ selectedCoreSubjects: updated });
  };

  const trackLabel =
    track === 'skill'
      ? 'Skill-Based'
      : track === 'core'
      ? 'Core CS'
      : track === 'resume'
      ? 'Resume-Based'
      : 'Role-Based';

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1080px] mx-auto space-y-7">
        {/* Shared Header & Progression Bar */}
        <InterviewFlowHeader
          currentStep={1}
          backLabel="Choose Different Type"
          onBack={() => setStage('type-select')}
          onExit={() => setStage('dashboard')}
        />

        {/* Page Heading & Description */}
        <div className="space-y-1.5">
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug">
            {track === 'role' && 'Configure Your Role-Based Interview'}
            {track === 'skill' && 'Configure Your Skill-Based Interview'}
            {track === 'core' && 'Configure Your Core Subject Interview'}
            {track === 'resume' && 'Interview Based on Your Resume'}
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
            {track === 'role' && 'Choose your target role, relevant skills, and interview preferences.'}
            {track === 'skill' && 'Select specific languages, frameworks, and technical stacks to focus on.'}
            {track === 'core' && 'Select foundational computer science disciplines and question intensity.'}
            {track === 'resume' && 'Upload your resume or summary to generate personalized round questions.'}
          </p>
        </div>

        {/* 2-Column Configuration Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left 8 Columns: Controls */}
          <div className="lg:col-span-8 space-y-7">
            {/* TRACK A: ROLE-BASED */}
            {track === 'role' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label
                    id="target-job-role-label"
                    htmlFor="target-job-role-select"
                    className="text-sm font-semibold text-slate-900 dark:text-white block"
                  >
                    Target Job Role
                  </label>
                  <RoleSelectDropdown
                    value={config.role || 'software-developer'}
                    selectedRole={selectedRoleObj}
                    onChange={(found) => {
                      updateConfig({
                        role: found.id,
                        roleTitle: found.name,
                        selectedTechnologies: [],
                      });
                    }}
                  />
                  {selectedRoleObj && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {selectedRoleObj.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Relevant Skills for {selectedRoleObj?.name}
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {config.selectedTechnologies?.length || 0} selected
                      </span>
                      {availableRoleSkills.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig({
                              selectedTechnologies:
                                (config.selectedTechnologies?.length || 0) > 0
                                  ? []
                                  : availableRoleSkills.slice(0, 6),
                            })
                          }
                          className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline cursor-pointer"
                        >
                          {(config.selectedTechnologies?.length || 0) > 0 ? 'Clear' : 'Select top 6'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17]">
                    {availableRoleSkills.map((skill) => {
                      const isSelected = config.selectedTechnologies?.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          aria-pressed={Boolean(isSelected)}
                          onClick={() => handleToggleSkill(skill)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08]'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                          <span>{skill}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TRACK B: SKILL-BASED */}
            {track === 'skill' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label htmlFor="skill-search-input" className="text-sm font-semibold text-slate-900 dark:text-white">
                    Select Technologies & Skills
                  </label>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {config.selectedTechnologies?.length || 0} selected
                    </span>
                    {(config.selectedTechnologies?.length || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ selectedTechnologies: [] })}
                        className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" aria-hidden="true" />
                  <input
                    id="skill-search-input"
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter technologies (e.g. React, Python, Docker, AWS)..."
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-white text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shadow-2xs"
                  />
                  {skillSearch && (
                    <button
                      type="button"
                      onClick={() => setSkillSearch('')}
                      aria-label="Clear technology search"
                      className="absolute right-3 top-3 p-0.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="p-4 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17]">
                  {filteredSkills.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No technologies match &ldquo;{skillSearch}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSkillSearch('')}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Show all technologies
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {filteredSkills.map((skill) => {
                        const isSelected = config.selectedTechnologies?.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            aria-pressed={Boolean(isSelected)}
                            onClick={() => handleToggleSkill(skill)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/[0.08]'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                            <span>{skill}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TRACK C: CORE SUBJECT */}
            {track === 'core' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Select Computer Science Subjects
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {config.selectedCoreSubjects?.length || 0} selected
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig({
                          selectedCoreSubjects:
                            (config.selectedCoreSubjects?.length || 0) > 0
                              ? []
                              : ['dsa', 'dbms', 'os'],
                        })
                      }
                      className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline cursor-pointer"
                    >
                      {(config.selectedCoreSubjects?.length || 0) > 0 ? 'Clear' : 'Select core 3'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CANONICAL_CORE_SUBJECTS.map((subject) => {
                    const isSelected = config.selectedCoreSubjects?.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        aria-pressed={Boolean(isSelected)}
                        onClick={() => handleToggleSubject(subject.id)}
                        className={`p-3.5 text-left rounded-xl border transition-all duration-150 cursor-pointer flex items-start gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30 shadow-2xs'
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
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {subject.name}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                            {subject.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TRACK D: RESUME-BASED */}
            {track === 'resume' && (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Upload Resume (PDF, DOCX, TXT)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPasteResume((prev) => !prev)}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      {showPasteResume ? 'Hide text input' : 'Or paste resume text'}
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    id="resume-upload-input"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />

                  {!config.resumeFileName ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={() => setIsDraggingFile(false)}
                      onDrop={handleDropFile}
                      className={`p-7 rounded-2xl border-2 border-dashed transition-colors duration-150 cursor-pointer text-center space-y-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        isDraggingFile
                          ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20'
                          : 'border-slate-300 dark:border-white/[0.15] bg-white dark:bg-[#0B0F17] hover:bg-slate-50/80 dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="w-10 h-10 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        <Upload className="w-5 h-5 stroke-[2]" aria-hidden="true" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                          {isParsingResume ? 'Reading document...' : 'Click to upload resume'}
                        </span>
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {' '}or drag and drop here
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Supports PDF, DOCX, and TXT up to 10 MB
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <FileCheck className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {config.resumeFileName}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mt-0.5">
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Ready for personalized 3-round questions</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.1] cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveResume}
                          aria-label="Remove uploaded resume"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {showPasteResume && (
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-3">
                      <label htmlFor="paste-resume-textarea" className="text-xs font-semibold text-slate-900 dark:text-white block">
                        Paste resume summary, skills, or project highlights
                      </label>
                      <textarea
                        id="paste-resume-textarea"
                        rows={4}
                        value={pastedResumeText}
                        onChange={(e) => setPastedResumeText(e.target.value)}
                        placeholder="e.g. Full Stack Engineer with React, Node.js, PostgreSQL. Built a distributed cache engine..."
                        className="w-full p-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50/70 dark:bg-black/30 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 resize-y"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPasteResume(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyPastedResume}
                          disabled={!pastedResumeText.trim()}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          Save Resume Text
                        </button>
                      </div>
                    </div>
                  )}

                  {resumeError && (
                    <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{resumeError}</span>
                    </p>
                  )}
                </div>

                {/* Language Selector */}
                <div className="space-y-2.5">
                  <span id="resume-language-label" className="text-sm font-semibold text-slate-900 dark:text-white block">
                    Interview Language
                  </span>
                  <div role="radiogroup" aria-labelledby="resume-language-label" className="grid grid-cols-3 gap-2.5 max-w-md">
                    {['English', 'Hindi', 'Hinglish'].map((lang) => {
                      const isSelected = language === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => updateConfig({ language: lang })}
                          className={`h-11 rounded-xl text-sm font-semibold border transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                              : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                          }`}
                        >
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Three Continuous Rounds Structure */}
                <div className="space-y-2.5">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                    Three Continuous Rounds
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {timingPlan.resumeRounds?.map((r) => (
                      <div
                        key={r.roundNumber}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            Round {r.roundNumber}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {r.difficulty}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {r.title.replace(/^Round \d+ — /, '')}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                          {r.focus}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SHARED: Difficulty & Duration & Coding Sandbox Toggle */}
            <div className="space-y-6 pt-2 border-t border-slate-200/80 dark:border-white/[0.06]">
              {track !== 'resume' && (
                <div className="space-y-2.5">
                  <span id="difficulty-label" className="text-sm font-semibold text-slate-900 dark:text-white block">
                    Difficulty Level
                  </span>
                  <div role="radiogroup" aria-labelledby="difficulty-label" className="grid grid-cols-3 gap-2.5 max-w-md">
                    {['Easy', 'Medium', 'Advanced'].map((diff) => {
                      const isSelected = difficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => updateConfig({ difficulty: diff })}
                          className={`h-11 rounded-xl text-sm font-semibold border transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span id="duration-label" className="text-sm font-semibold text-slate-900 dark:text-white">
                    Interview Duration
                  </span>
                  {track === 'resume' && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Minimum 30 minutes for 3-round resume coverage
                    </span>
                  )}
                </div>
                <div
                  role="radiogroup"
                  aria-labelledby="duration-label"
                  className={`grid gap-2.5 max-w-lg ${
                    track === 'resume' ? 'grid-cols-3 max-w-md' : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {(track === 'resume' ? [30, 45, 60] : [15, 30, 45, 60]).map((mins) => {
                    const isSelected = duration === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => updateConfig({ duration: mins })}
                        className={`h-11 rounded-xl text-sm font-semibold border transition-all duration-150 cursor-pointer tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                            : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        {mins} Min
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Coding Sandbox Toggle */}
              {track !== 'resume' && (
                <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] cursor-pointer hover:border-slate-300 dark:hover:border-white/[0.15] transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Code2 className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                        Prioritize Live Coding Problems
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400 block">
                        Allocate ~6 min per algorithmic challenge inside the Monaco code workspace.
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(config.codingRound)}
                    onChange={(e) => updateConfig({ codingRound: e.target.checked })}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Live Session Blueprint Summary (Surfaces calculateSessionPlan) */}
          <aside
            aria-label="Session Blueprint"
            className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] p-5 sm:p-6 space-y-5 shadow-2xs"
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-white/[0.06]">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Session Blueprint
              </h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300">
                {trackLabel}
              </span>
            </div>

            <dl className="space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Target Focus</dt>
                <dd className="font-semibold text-slate-900 dark:text-white text-right max-w-[180px] truncate">
                  {track === 'role'
                    ? selectedRoleObj?.name
                    : track === 'resume'
                    ? config.resumeFileName || 'Pending upload'
                    : track === 'core'
                    ? `${config.selectedCoreSubjects?.length || 0} CS Subjects`
                    : `${config.selectedTechnologies?.length || 0} Technologies`}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Difficulty Tier</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {track === 'resume' ? 'Progressive (3 Tiers)' : difficulty}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Duration</dt>
                <dd className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {timingPlan.durationMinutes} Minutes
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Planned Questions</dt>
                <dd className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  ~{timingPlan.totalQuestions} Questions
                </dd>
              </div>
            </dl>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{timingPlan.summaryText}</span>
            </div>

            {track === 'resume' && config.resumeText && (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Resume context indexed</span>
              </div>
            )}
          </aside>
        </div>

        {/* Bottom Navigation Actions */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStage('type-select')}
            className="h-11 px-5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer self-start sm:self-auto"
          >
            Back
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {validationHint && (
              <span role="status" className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {validationHint}
              </span>
            )}
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => setStage('device-check')}
              className={`inline-flex items-center justify-center gap-2 h-11 px-7 rounded-xl text-sm font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                canContinue
                  ? 'bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white shadow-sm cursor-pointer active:scale-[0.99]'
                  : 'bg-slate-200 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>Continue to Device Check</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewConfiguration;
