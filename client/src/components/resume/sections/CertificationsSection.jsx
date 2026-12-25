import React, { useState } from 'react';
import {
  Award,
  Plus,
  Trash2,
  ChevronDown,
  Building2,
  Calendar,
  ShieldCheck,
} from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import {
  getEditorInputClasses,
  getEditorItemCardClasses,
  getEditorLabelClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

const PRESET_CERTIFICATIONS = [
  {
    name: 'AWS Certified Solutions Architect - Associate',
    issuer: 'Amazon Web Services',
    date: '2025',
  },
  {
    name: 'Meta Front-End Developer Professional Certificate',
    issuer: 'Meta (Coursera)',
    date: '2024',
  },
  {
    name: 'Google Cloud Professional Cloud Architect',
    issuer: 'Google Cloud',
    date: '2025',
  },
  {
    name: 'Certified Kubernetes Administrator (CKA)',
    issuer: 'Cloud Native Computing Foundation (CNCF)',
    date: '2025',
  },
];

export const CertificationsSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, addCertification, updateCertification, deleteCertification, toggleSectionVisibility } =
    useResumeStore();

  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const certifications = resume.certifications || [];
  const isVisible = resume.sectionVisibility?.certifications ?? true;
  const [expandedIds, setExpandedIds] = useState(() => certifications.map((c) => c.id));

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const collapseItem = (id) => {
    setExpandedIds((prev) => prev.filter((i) => i !== id));
  };

  const handleAddPreset = (preset) => {
    addCertification({
      name: preset.name,
      issuer: preset.issuer,
      issueDate: preset.date,
    });
  };

  const inputClasses = getEditorInputClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  return (
    <SectionContainer
      id="certifications"
      title="Certifications & Licenses"
      subtitle="Industry certifications, cloud badges, and verified credentials"
      icon={Award}
      count={certifications.length}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('certifications')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      defaultExpanded={false}
    >
      <div className="space-y-4">
        {/* Empty State with Quick Inspiration Presets */}
        {certifications.length === 0 ? (
          <div
            className={cn(
              'p-6 text-center space-y-4 transition-all',
              isRetro
                ? 'border-2 border-dashed border-slate-900 dark:border-white bg-amber-50/20'
                : 'rounded-2xl border border-dashed border-slate-300 dark:border-[#303C50] bg-slate-50/50 dark:bg-[#1B2436]'
            )}
          >
            <div
              className={cn(
                'w-12 h-12 flex items-center justify-center mx-auto shadow-2xs',
                isRetro
                  ? 'border-2 border-slate-900 bg-amber-200 text-slate-900'
                  : 'rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
              )}
            >
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="max-w-md mx-auto space-y-1">
              <h3 className={cn('text-sm font-bold', isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]')}>
                Add Industry-Recognized Certifications
              </h3>
              <p className={cn('text-xs leading-relaxed font-normal', isRetro ? 'font-mono text-[#64748B] dark:text-[#A8B5CA]' : 'text-slate-500 dark:text-[#B4BFD6]')}>
                Credentials validate your domain expertise and increase recruiter search match rates by up to 40%.
              </p>
            </div>

            {/* Quick Add Presets */}
            <div className="space-y-2 pt-1">
              <span className={cn('text-[11px] font-semibold uppercase tracking-wider block', isRetro ? 'font-mono text-[#0F172A] dark:text-[#F8FAFC]' : 'text-slate-400')}>
                Popular Credentials:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {PRESET_CERTIFICATIONS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer group transition-all',
                      isRetro
                        ? 'border-2 border-slate-900 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] font-mono shadow-[2px_2px_0px_0px_#0f172a] hover:bg-amber-100 active:translate-x-[1px] active:translate-y-[1px]'
                        : 'rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:border-indigo-300 text-slate-700 dark:text-[#A8B5CA] hover:text-indigo-600 shadow-2xs'
                    )}
                  >
                    <Plus className="w-3 h-3 text-indigo-500" />
                    <span>{preset.name.split('-')[0].trim()}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                onClick={() => addCertification()}
                variant={isRetro ? 'retro-indigo' : 'primary'}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add Custom Certification
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {certifications.map((cert, index) => {
              const isItemOpen = expandedIds.includes(cert.id);
              return (
                <div
                  key={cert.id}
                  className={getEditorItemCardClasses(isRetro)}
                >
                  <div
                    onClick={() => toggleExpand(cert.id)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      collapseItem(cert.id);
                    }}
                    className={cn(
                      'p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
                      isRetro
                        ? 'hover:bg-amber-50/20 dark:hover:bg-[#222E45]'
                        : 'hover:bg-slate-50/80 dark:hover:bg-[#222E45]'
                    )}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold flex-shrink-0',
                          isRetro
                            ? 'border border-slate-900 bg-amber-200 text-slate-950 shadow-[1px_1px_0px_0px_#0f172a]'
                            : 'rounded-md bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-500/20'
                        )}
                      >
                        <Award className="w-3 h-3 text-amber-500" />
                        <span>#{index + 1}</span>
                      </span>

                      <div className="min-w-0">
                        <span
                          className={cn(
                            'text-xs sm:text-sm font-bold block truncate',
                            isRetro ? 'font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
                          )}
                        >
                          {cert.name || `Certification #${index + 1}`}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-[#B4BFD6] mt-0.5 truncate">
                          {cert.issuer && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              <span className="truncate">{cert.issuer}</span>
                            </span>
                          )}
                          {cert.issuer && cert.issueDate && <span>•</span>}
                          {cert.issueDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{cert.issueDate}</span>
                            </span>
                          )}
                          {!cert.issuer && !cert.issueDate && (
                            <span>Click to edit details</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => deleteCertification(cert.id)}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors cursor-pointer',
                          isRetro
                            ? 'border border-slate-900 bg-white dark:bg-slate-800 text-rose-600 shadow-[1px_1px_0px_0px_#0f172a] hover:bg-rose-50'
                            : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10'
                        )}
                        title="Delete certification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div
                        onClick={() => toggleExpand(cert.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          className={cn(
                            'w-3.5 h-3.5 transition-transform duration-200',
                            isItemOpen
                              ? isRetro
                                ? 'rotate-180 text-[#0F172A] dark:text-[#F8FAFC]'
                                : 'rotate-180 text-indigo-600'
                              : 'text-slate-400'
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {isItemOpen && (
                    <div
                      className={cn(
                        'p-4 pt-3 space-y-3.5',
                        isRetro
                          ? 'border-t-2 border-slate-900 dark:border-white bg-amber-50/10 dark:bg-[#0E1422]/40'
                          : 'border-t border-slate-200/60 dark:border-[#303C50] bg-slate-50/40 dark:bg-[#161D2E]'
                      )}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                          <label className={labelClasses}>
                            Certification Name <span className="text-indigo-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            value={cert.name || ''}
                            onChange={(e) => updateCertification(cert.id, { name: e.target.value })}
                            placeholder="e.g. AWS Certified Solutions Architect / Meta Front-End"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Issuing Organization
                          </label>
                          <input
                            type="text"
                            value={cert.issuer || ''}
                            onChange={(e) => updateCertification(cert.id, { issuer: e.target.value })}
                            placeholder="e.g. Amazon Web Services / Coursera"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Issue Date
                          </label>
                          <input
                            type="text"
                            value={cert.issueDate || ''}
                            onChange={(e) => updateCertification(cert.id, { issueDate: e.target.value })}
                            placeholder="e.g. Jul 2025"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Credential ID
                          </label>
                          <input
                            type="text"
                            value={cert.credentialId || ''}
                            onChange={(e) => updateCertification(cert.id, { credentialId: e.target.value })}
                            placeholder="e.g. AWS-CCP-984210"
                            className={inputClasses}
                          />
                        </div>

                        <div>
                          <label className={labelClasses}>
                            Verification URL
                          </label>
                          <input
                            type="url"
                            value={cert.credentialUrl || ''}
                            onChange={(e) => updateCertification(cert.id, { credentialUrl: e.target.value })}
                            placeholder="https://aws.amazon.com/verification"
                            className={inputClasses}
                          />
                          <input
                            type="text"
                            value={cert.credentialLabel || ''}
                            onChange={(e) => updateCertification(cert.id, { credentialLabel: e.target.value })}
                            placeholder="Display label (e.g. Verify)"
                            className={cn(inputClasses, 'mt-1.5')}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Button
              type="button"
              onClick={() => addCertification()}
              variant={isRetro ? 'retro-indigo' : 'secondary'}
              size="sm"
              className="w-full"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Certification
            </Button>
          </div>
        )}
      </div>
    </SectionContainer>
  );
};
