import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Trash2,
  ListPlus,
  X,
  Wand2,
  ChevronDown,
  Bold,
  Italic,
} from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import { requestAiAssistance } from '../../../services/resumeAiService';
import { AiReviewModal } from '../AiReviewModal';
import {
  getEditorInputClasses,
  getEditorTextareaClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import {
  BULLET_STYLE_OPTIONS,
  getBulletSymbol,
  wrapTextareaSelection,
} from '../../../utils/resumeRichText';
import { cn } from '../../../utils/cn';

export const ExperienceSection = ({ onMoveUp, onMoveDown }) => {
  const {
    resume,
    addExperience,
    updateExperience,
    deleteExperience,
    addExperienceBullet,
    updateExperienceBullet,
    deleteExperienceBullet,
    toggleSectionVisibility,
  } = useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const experiences = resume.experience || [];
  const isVisible = resume.sectionVisibility?.experience ?? true;

  const [newBulletInput, setNewBulletInput] = useState({});
  const [newTechInput, setNewTechInput] = useState({});
  const [expandedIds, setExpandedIds] = useState(() =>
    experiences.length > 0 ? [experiences[0].id] : []
  );

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((x) => x !== id));
  };

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiData, setAiData] = useState({
    expId: null,
    improvedText: '',
    explanation: '',
    isLoading: false,
    error: null,
  });

  const handleAiPolishBullets = async (exp) => {
    const rawBullets = (exp.responsibilities || []).join('\n');
    setIsAiModalOpen(true);
    setAiData({
      expId: exp.id,
      improvedText: '',
      explanation: '',
      isLoading: true,
      error: null,
    });

    try {
      const res = await requestAiAssistance({
        actionType: 'rewrite-experience',
        currentText: rawBullets || 'Developed software features, maintained code repository, and assisted senior developers.',
        context: {
          position: exp.position,
          company: exp.company,
          technologies: exp.technologies,
        },
      });

      setAiData((prev) => ({
        ...prev,
        improvedText: res.improvedText,
        explanation: res.explanation,
        isLoading: false,
        error: null,
      }));
    } catch (err) {
      setAiData((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Could not connect to AI assistant.',
      }));
    }
  };

  const handleAddBullet = (expId) => {
    const text = newBulletInput[expId]?.trim();
    if (!text) return;
    addExperienceBullet(expId, text);
    setNewBulletInput((prev) => ({ ...prev, [expId]: '' }));
  };

  const handleAddTech = (expId, currentTechs = []) => {
    const text = newTechInput[expId]?.trim();
    if (!text) return;
    if (!currentTechs.includes(text)) {
      updateExperience(expId, { technologies: [...currentTechs, text] });
    }
    setNewTechInput((prev) => ({ ...prev, [expId]: '' }));
  };

  const handleRemoveTech = (expId, currentTechs = [], techToRemove) => {
    updateExperience(expId, {
      technologies: currentTechs.filter((t) => t !== techToRemove),
    });
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="experience"
      title="Work & Internship Experience"
      subtitle="Full-time roles, internships, and student fellowships with measurable impact."
      icon={Briefcase}
      count={experiences.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('experience')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {experiences.map((exp, index) => {
          const isExpanded = expandedIds.includes(exp.id);
          return (
            <div
              key={exp.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              {/* Header: Click to Open, Double Click to Close */}
              <div
                onClick={() => toggleExpand(exp.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(exp.id);
                }}
                className={cn(
                  'p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
                  isRetro
                    ? 'hover:bg-amber-50/20 dark:hover:bg-[#222E45]'
                    : 'hover:bg-slate-50/80 dark:hover:bg-[#222E45]'
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-[10px] font-mono font-bold px-2 py-0.5',
                        isRetro
                          ? 'border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]'
                          : 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-500/10 rounded-md border border-violet-200/50 dark:border-violet-500/20'
                      )}
                    >
                      #{index + 1}
                    </span>
                    <h4
                      className={cn(
                        'text-xs sm:text-sm font-bold truncate',
                        isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC] uppercase' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                      )}
                    >
                      {exp.position || 'Untitled Position'}
                    </h4>
                    {exp.company && (
                      <span className="text-xs text-slate-500 truncate hidden sm:inline">
                        • {exp.company}
                      </span>
                    )}
                  </div>
                  {!isExpanded && (exp.location || exp.startDate) && (
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {[exp.location, exp.startDate ? `${exp.startDate} – ${exp.currentlyWorking ? 'Present' : exp.endDate || ''}` : null].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>

                <div
                  className="flex items-center gap-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => deleteExperience(exp.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete experience entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div
                    onClick={() => toggleExpand(exp.id)}
                    title={isExpanded ? 'Collapse entry' : 'Expand entry'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 transition-transform duration-200',
                        isExpanded
                          ? isRetro
                            ? 'rotate-180 text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'rotate-180 text-violet-600 dark:text-violet-400'
                          : 'text-slate-400'
                      )}
                    />
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div
                  className={cn(
                    'p-4 pt-3 space-y-4 animate-in fade-in duration-150',
                    isRetro
                      ? 'border-t-2 border-slate-900 dark:border-white bg-amber-50/10 dark:bg-[#0E1422]/40'
                      : 'border-t border-slate-200/70 dark:border-[#303C50]'
                  )}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Position */}
                    <div>
                      <label className={labelClasses}>
                        Position / Job Title <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={exp.position || ''}
                        onChange={(e) => updateExperience(exp.id, { position: e.target.value })}
                        placeholder="e.g. Software Engineering Intern"
                        className={inputClasses}
                      />
                    </div>

                    {/* Company */}
                    <div>
                      <label className={labelClasses}>
                        Company / Organization <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={exp.company || ''}
                        onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                        placeholder="e.g. Razorpay Tech Labs"
                        className={inputClasses}
                      />
                    </div>

                    {/* Location */}
                    <div>
                      <label className={labelClasses}>
                        Location / Work Mode
                      </label>
                      <input
                        type="text"
                        value={exp.location || ''}
                        onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                        placeholder="e.g. Bengaluru, India (Hybrid)"
                        className={inputClasses}
                      />
                    </div>

                    {/* Employment Type */}
                    <div>
                      <label className={labelClasses}>
                        Employment Type
                      </label>
                      <select
                        value={exp.employmentType || 'Full-time'}
                        onChange={(e) => updateExperience(exp.id, { employmentType: e.target.value })}
                        className={cn(
                          'w-full cursor-pointer font-medium',
                          isRetro
                            ? 'bg-white dark:bg-[#161D2E] border-2 border-slate-900 dark:border-white shadow-[2px_2px_0px_0px_#0f172a] rounded-none h-9 px-3 text-xs sm:text-[13px] font-mono text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'bg-slate-50/70 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] hover:border-slate-300 dark:hover:border-white/[0.18] focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-lg h-9 px-3 text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F8FAFC]'
                        )}
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Internship">Internship</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Freelance">Freelance</option>
                        <option value="Research">Research Fellowship</option>
                      </select>
                    </div>

                    {/* Start Date */}
                    <div>
                      <label className={labelClasses}>
                        Start Date
                      </label>
                      <input
                        type="text"
                        value={exp.startDate || ''}
                        onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                        placeholder="e.g. May 2025"
                        className={inputClasses}
                      />
                    </div>

                    {/* End Date & Currently Working */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className={labelClasses}>
                          End Date
                        </label>
                        <label className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={exp.currentlyWorking || false}
                            onChange={(e) => {
                              const isCurrent = e.target.checked;
                              updateExperience(exp.id, {
                                currentlyWorking: isCurrent,
                                endDate: isCurrent ? 'Present' : '',
                              });
                            }}
                            className={cn(
                              'cursor-pointer',
                              isRetro ? 'w-4 h-4 rounded-none accent-indigo-600' : 'w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500'
                            )}
                          />
                          <span className={isRetro ? 'font-mono text-[10px]' : ''}>Present</span>
                        </label>
                      </div>
                      <input
                        type="text"
                        disabled={exp.currentlyWorking}
                        value={exp.currentlyWorking ? 'Present' : exp.endDate || ''}
                        onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                        placeholder="e.g. Aug 2025"
                        className={cn(inputClasses, exp.currentlyWorking && 'opacity-60 cursor-not-allowed')}
                      />
                    </div>
                  </div>

                  {/* Responsibilities & Achievements Bullets */}
                  <div
                    className={cn(
                      'space-y-3 pt-3',
                      isRetro ? 'border-t-2 border-slate-900/40 dark:border-white/30' : 'border-t border-slate-200/60 dark:border-[#303C50]'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-[#A8B5CA]">
                      <span className={isRetro ? 'font-mono text-[11px] uppercase tracking-wider' : ''}>
                        Key Responsibilities & Measurable Outcomes
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Bullet style"
                          title="Choose bullet style"
                          value={exp.bulletStyle || 'disc'}
                          onChange={(e) => updateExperience(exp.id, { bulletStyle: e.target.value })}
                          className="h-7 px-2 rounded-md border border-slate-200 dark:border-[#26334A] bg-white dark:bg-[#0B1222] text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:border-indigo-500"
                        >
                          {BULLET_STYLE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <span
                          className={cn(
                            'font-mono',
                            isRetro
                              ? 'text-[10px] border border-slate-900 bg-amber-200 text-slate-900 px-1 py-0.2 shadow-[1px_1px_0px_0px_#0f172a]'
                              : 'text-[11px] text-slate-400'
                          )}
                        >
                          {(exp.responsibilities || []).length} bullets
                        </span>
                        <Button
                          variant={isRetro ? 'retro' : 'ghost'}
                          size="xs"
                          onClick={() => handleAiPolishBullets(exp)}
                          leftIcon={<Wand2 className="w-3 h-3 text-indigo-500" />}
                        >
                          Refine
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(exp.responsibilities || []).map((bullet, bIdx) => {
                        const bulletSymbol = getBulletSymbol(exp.bulletStyle || 'disc');
                        const bulletId = `exp-bullet-${exp.id}-${bIdx}`;
                        return (
                          <div key={bIdx} className="space-y-1 group/bullet">
                            <div className="flex items-start gap-2">
                              {bulletSymbol ? (
                                <span className="mt-2.5 w-3 text-center text-sm font-bold text-indigo-500 flex-shrink-0 leading-none select-none">
                                  {bulletSymbol}
                                </span>
                              ) : (
                                <span className="mt-2.5 w-3 flex-shrink-0" />
                              )}
                              <textarea
                                id={bulletId}
                                rows={2}
                                value={bullet}
                                onChange={(e) => updateExperienceBullet(exp.id, bIdx, e.target.value)}
                                className={cn('flex-1 leading-relaxed', textareaClasses)}
                              />
                              <div className="flex flex-col gap-1 mt-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    wrapTextareaSelection(
                                      document.getElementById(bulletId),
                                      bullet,
                                      '**',
                                      (next) => updateExperienceBullet(exp.id, bIdx, next)
                                    )
                                  }
                                  title="Bold selected text (**word**)"
                                  className="w-6 h-6 rounded-md border border-slate-200 dark:border-[#26334A] flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 cursor-pointer"
                                >
                                  <Bold className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    wrapTextareaSelection(
                                      document.getElementById(bulletId),
                                      bullet,
                                      '*',
                                      (next) => updateExperienceBullet(exp.id, bIdx, next)
                                    )
                                  }
                                  title="Italic selected text (*word*)"
                                  className="w-6 h-6 rounded-md border border-slate-200 dark:border-[#26334A] flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 cursor-pointer"
                                >
                                  <Italic className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteExperienceBullet(exp.id, bIdx)}
                                  className={cn(
                                    'w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer',
                                    isRetro
                                      ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                                      : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                                  )}
                                  title="Remove bullet"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Bullet Input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={newBulletInput[exp.id] || ''}
                        onChange={(e) =>
                          setNewBulletInput((prev) => ({ ...prev, [exp.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddBullet(exp.id);
                          }
                        }}
                        placeholder="Add bullet point with metrics (e.g. Reduced latency by 34% using Redis)"
                        className={inputClasses}
                      />
                      <Button
                        variant={isRetro ? 'retro' : 'secondary'}
                        size="sm"
                        onClick={() => handleAddBullet(exp.id)}
                        leftIcon={<ListPlus className="w-3.5 h-3.5 text-indigo-500" />}
                      >
                        Add Bullet
                      </Button>
                    </div>
                  </div>

                  {/* Technologies Used Strip */}
                  <div
                    className={cn(
                      'space-y-2 pt-2',
                      isRetro ? 'border-t-2 border-slate-900/40 dark:border-white/30' : 'border-t border-slate-200/60 dark:border-[#303C50]'
                    )}
                  >
                    <label className={labelClasses}>
                      Technologies Used
                    </label>

                    <div className="flex flex-wrap gap-1.5 items-center">
                      {(exp.technologies || []).map((tech, tIdx) => (
                        <span
                          key={tIdx}
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold',
                            isRetro
                              ? 'border-2 border-slate-900 dark:border-white bg-amber-100 dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[1px_1px_0px_0px_#0f172a]'
                              : 'rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/25'
                          )}
                        >
                          <span>{tech}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTech(exp.id, exp.technologies, tech)}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}

                      <input
                        type="text"
                        value={newTechInput[exp.id] || ''}
                        onChange={(e) =>
                          setNewTechInput((prev) => ({ ...prev, [exp.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTech(exp.id, exp.technologies);
                          }
                        }}
                        placeholder="+ Tech (press Enter)"
                        className={cn(
                          'bg-transparent text-[11px] px-2 py-1 w-36 focus:outline-none transition-colors',
                          isRetro
                            ? 'border-b-2 border-slate-900 dark:border-white font-mono text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400'
                            : 'border-b border-slate-300 dark:border-[#303C50] hover:border-indigo-500 focus:border-indigo-500 text-[#0F172A] dark:text-[#F8FAFC]'
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Add Experience Button */}
        <Button
          type="button"
          onClick={() => addExperience()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Work / Internship Experience
        </Button>
      </div>

      {/* AI Review Modal */}
      <AiReviewModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        actionTitle="Polish Work Experience Bullets"
        originalText={
          aiData.expId
            ? (experiences.find((e) => e.id === aiData.expId)?.responsibilities || []).join('\n')
            : ''
        }
        improvedText={aiData.improvedText}
        explanation={aiData.explanation}
        isLoading={aiData.isLoading}
        error={aiData.error}
        onApply={(newText) => {
          if (aiData.expId) {
            const cleanBullets = newText
              .split('\n')
              .map((l) => l.replace(/^[•\-\*\s]+/, '').trim())
              .filter(Boolean);
            updateExperience(aiData.expId, { responsibilities: cleanBullets });
          }
        }}
      />
    </SectionContainer>
  );
};
