import React, { useState } from 'react';
import { Layers, Plus, Trash2, X, Wand2, ChevronDown } from 'lucide-react';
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
import { cn } from '../../../utils/cn';

export const ProjectsSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addProject, updateProject, deleteProject, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const projects = resume.projects || [];
  const isVisible = resume.sectionVisibility?.projects ?? true;

  const [expandedIds, setExpandedIds] = useState(() =>
    projects.length > 0 ? [projects[0].id] : []
  );

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((x) => x !== id));
  };

  const [newTechInput, setNewTechInput] = useState({});
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiData, setAiData] = useState({
    projId: null,
    improvedText: '',
    explanation: '',
    isLoading: false,
    error: null,
  });

  const handleAiPolishProject = async (proj) => {
    setIsAiModalOpen(true);
    setAiData({
      projId: proj.id,
      improvedText: '',
      explanation: '',
      isLoading: true,
      error: null,
    });

    try {
      const res = await requestAiAssistance({
        actionType: 'improve-project',
        currentText: proj.description || `${proj.title || 'Project'} using ${(proj.technologies || []).join(', ')}`,
        context: {
          title: proj.title,
          technologies: proj.technologies,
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

  const handleAddTech = (projId, currentTechs = []) => {
    const text = newTechInput[projId]?.trim();
    if (!text) return;
    if (!currentTechs.includes(text)) {
      updateProject(projId, { technologies: [...currentTechs, text] });
    }
    setNewTechInput((prev) => ({ ...prev, [projId]: '' }));
  };

  const handleRemoveTech = (projId, currentTechs = [], techToRemove) => {
    updateProject(projId, {
      technologies: currentTechs.filter((t) => t !== techToRemove),
    });
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const textareaClasses = getEditorTextareaClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="projects"
      title="Key Projects"
      subtitle="Showcase technical depth, open-source work, and scalable applications."
      icon={Layers}
      count={projects.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('projects')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {projects.map((proj, index) => {
          const isExpanded = expandedIds.includes(proj.id);
          return (
            <div
              key={proj.id}
              className={getEditorItemCardClasses(isRetro)}
            >
              {/* Header: Click to Open, Double Click to Close */}
              <div
                onClick={() => toggleExpand(proj.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  collapseItem(proj.id);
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
                          : 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 rounded-md border border-sky-200/50 dark:border-sky-500/20'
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
                      {proj.title || 'Untitled Project'}
                    </h4>
                  </div>
                  {!isExpanded && (proj.duration || (proj.technologies && proj.technologies.length > 0)) && (
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {[proj.duration, (proj.technologies || []).slice(0, 3).join(', ')].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>

                <div
                  className="flex items-center gap-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => deleteProject(proj.id)}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors cursor-pointer',
                      isRetro
                        ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                    )}
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div
                    onClick={() => toggleExpand(proj.id)}
                    title={isExpanded ? 'Collapse project' : 'Expand project'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 transition-transform duration-200',
                        isExpanded
                          ? isRetro
                            ? 'rotate-180 text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'rotate-180 text-sky-600 dark:text-sky-400'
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
                    {/* Title */}
                    <div>
                      <label className={labelClasses}>
                        Project Title <span className="text-indigo-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={proj.title || ''}
                        onChange={(e) => updateProject(proj.id, { title: e.target.value })}
                        placeholder="e.g. DistriCache — High Throughput Cache"
                        className={inputClasses}
                      />
                    </div>

                    {/* Duration */}
                    <div>
                      <label className={labelClasses}>
                        Duration / Date
                      </label>
                      <input
                        type="text"
                        value={proj.duration || ''}
                        onChange={(e) => updateProject(proj.id, { duration: e.target.value })}
                        placeholder="e.g. Mar 2025 - May 2025"
                        className={inputClasses}
                      />
                    </div>

                    {/* GitHub Link + Label */}
                    <div>
                      <label className={labelClasses}>
                        GitHub Repository
                      </label>
                      <input
                        type="url"
                        value={proj.github || ''}
                        onChange={(e) => updateProject(proj.id, { github: e.target.value })}
                        placeholder="https://github.com/username/project"
                        className={inputClasses}
                      />
                      <input
                        type="text"
                        value={proj.githubLabel || ''}
                        onChange={(e) => updateProject(proj.id, { githubLabel: e.target.value })}
                        placeholder="Display label (e.g. GitHub)"
                        className={cn(inputClasses, 'mt-1.5')}
                      />
                    </div>

                    {/* Live Demo Link + Label */}
                    <div>
                      <label className={labelClasses}>
                        Live Demo URL
                      </label>
                      <input
                        type="url"
                        value={proj.liveDemo || ''}
                        onChange={(e) => updateProject(proj.id, { liveDemo: e.target.value })}
                        placeholder="https://projectdemo.app"
                        className={inputClasses}
                      />
                      <input
                        type="text"
                        value={proj.liveDemoLabel || ''}
                        onChange={(e) => updateProject(proj.id, { liveDemoLabel: e.target.value })}
                        placeholder="Display label (e.g. Live Demo)"
                        className={cn(inputClasses, 'mt-1.5')}
                      />
                    </div>

                    {/* Description */}
                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-[#A8B5CA] mb-1.5">
                        <span className={isRetro ? 'font-mono text-[11px] uppercase tracking-wider' : ''}>
                          Project Description & Highlights
                        </span>
                        <Button
                          variant={isRetro ? 'retro' : 'ghost'}
                          size="xs"
                          onClick={() => handleAiPolishProject(proj)}
                          leftIcon={<Wand2 className="w-3 h-3 text-indigo-500" />}
                        >
                          Refine
                        </Button>
                      </div>
                      <textarea
                        rows={3}
                        value={proj.description || ''}
                        onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                        placeholder="Architected consistent hashing algorithms and sub-millisecond p99 benchmarks..."
                        className={textareaClasses}
                      />
                    </div>

                    {/* Technologies Used */}
                    <div
                      className={cn(
                        'sm:col-span-2 pt-2 space-y-2',
                        isRetro ? 'border-t-2 border-slate-900/40 dark:border-white/30' : 'border-t border-slate-200/60 dark:border-[#303C50]'
                      )}
                    >
                      <label className={labelClasses}>
                        Technologies Used
                      </label>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {(proj.technologies || []).map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold',
                              isRetro
                                ? 'border-2 border-slate-900 dark:border-white bg-amber-100 dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[1px_1px_0px_0px_#0f172a]'
                                : 'rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-500/25'
                            )}
                          >
                            <span>{tech}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTech(proj.id, proj.technologies, tech)}
                              className="text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}

                        <input
                          type="text"
                          value={newTechInput[proj.id] || ''}
                          onChange={(e) =>
                            setNewTechInput((prev) => ({ ...prev, [proj.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTech(proj.id, proj.technologies);
                            }
                          }}
                          placeholder="+ Add tech (press Enter)"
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
                </div>
              )}
            </div>
          );
        })}

        {/* Add Project Button */}
        <Button
          type="button"
          onClick={() => addProject()}
          variant={isRetro ? 'retro-indigo' : 'secondary'}
          size="sm"
          className="w-full"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Project
        </Button>
      </div>

      {/* AI Review Modal */}
      <AiReviewModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        actionTitle="Polish Project Description"
        originalText={
          aiData.projId
            ? projects.find((p) => p.id === aiData.projId)?.description || ''
            : ''
        }
        improvedText={aiData.improvedText}
        explanation={aiData.explanation}
        isLoading={aiData.isLoading}
        error={aiData.error}
        onApply={(newText) => {
          if (aiData.projId) {
            updateProject(aiData.projId, { description: newText });
          }
          setIsAiModalOpen(false);
        }}
      />
    </SectionContainer>
  );
};
