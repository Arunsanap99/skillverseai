import React, { useState } from 'react';
import {
  User,
  Camera,
  ChevronDown,
  ChevronUp,
  Linkedin,
  Github,
  Globe,
  Trash2,
} from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { Button } from '../../ui/Button';
import { useResumeStore } from '../../../stores/useResumeStore';
import { isPhotoTemplate } from '../../../services/resumeService';
import {
  getEditorInputClasses,
  getEditorLabelClasses,
  getEditorItemCardClasses,
} from '../../../utils/resumeEditorStyles';
import { cn } from '../../../utils/cn';

export const PersonalSection = ({ onMoveUp, onMoveDown }) => {
  const { resume, updatePersonal, toggleSectionVisibility } = useResumeStore();
  const editorStyle = useResumeStore((state) => state.editorStyle) || 'smooth';
  const isRetro = editorStyle === 'retro';

  const personal = resume.personal || {};
  const isVisible = resume.sectionVisibility?.personal ?? true;
  const currentTemplate = (resume.design?.template || 'ats').toLowerCase();

  const [showMoreDetails, setShowMoreDetails] = useState(
    Boolean(personal.linkedin || personal.github || personal.website)
  );

  const inputClasses = getEditorInputClasses(isRetro);
  const labelClasses = getEditorLabelClasses(isRetro);

  // Derive first and last name from fullName if not set
  const rawNames = (personal.fullName || '').trim().split(/\s+/);
  const firstName = personal.firstName !== undefined ? personal.firstName : rawNames[0] || '';
  const lastName = personal.lastName !== undefined ? personal.lastName : rawNames.slice(1).join(' ') || '';

  const handleFirstNameChange = (val) => {
    updatePersonal('firstName', val);
    const combined = `${val} ${lastName}`.trim();
    updatePersonal('fullName', combined);
  };

  const handleLastNameChange = (val) => {
    updatePersonal('lastName', val);
    const combined = `${firstName} ${val}`.trim();
    updatePersonal('fullName', combined);
  };

  const handleChange = (field, value) => {
    updatePersonal(field, value);
    if (field === 'cityState' || field === 'country' || field === 'address') {
      const parts = [
        field === 'cityState' ? value : personal.cityState,
        field === 'country' ? value : personal.country,
      ].filter(Boolean);
      updatePersonal('location', parts.join(', ') || personal.address || '');
    }
  };

  return (
    <SectionContainer
      id="personal"
      title="Personal Details"
      subtitle="Contact info, job title, and essential links"
      icon={User}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('personal')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {/* Profile Photo - Compact option (Only shown when active template supports photos) */}
        {isPhotoTemplate(currentTemplate) && (
          <div
            className={cn(
              'p-2 sm:p-2.5 flex items-center justify-between gap-3 transition-all',
              isRetro
                ? 'border-2 border-slate-900 dark:border-white shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff] rounded-none bg-amber-50/20 dark:bg-slate-900'
                : 'rounded-xl bg-slate-50/90 dark:bg-[#121827] border border-slate-200/90 dark:border-white/[0.1] shadow-2xs'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                {personal.photo ? (
                  <img
                    src={personal.photo}
                    alt="Profile Photo"
                    className={cn(
                      'w-8 h-8 object-cover',
                      isRetro
                        ? 'border-2 border-slate-900 dark:border-white rounded-none shadow-[1px_1px_0px_0px_#0f172a]'
                        : 'rounded-lg ring-1 ring-indigo-500/30 shadow-2xs'
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      'w-8 h-8 flex items-center justify-center text-slate-400 dark:text-slate-500',
                      isRetro
                        ? 'border-2 border-dashed border-slate-900 dark:border-white rounded-none bg-amber-50/30'
                        : 'rounded-lg bg-slate-200/70 dark:bg-white/[0.06] border border-dashed border-slate-300 dark:border-white/15'
                    )}
                  >
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={cn(
                      'text-xs font-semibold text-slate-900 dark:text-white',
                      isRetro && 'font-mono uppercase font-bold tracking-wider text-[11px]'
                    )}
                  >
                    Profile Photo
                  </span>
                  <span
                    className={cn(
                      'text-[9px] font-semibold px-1.5 py-0.5 capitalize',
                      isRetro
                        ? 'border border-slate-900 bg-amber-200 text-slate-950 font-mono shadow-[1px_1px_0px_0px_#0f172a]'
                        : 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 rounded border border-emerald-500/20 font-medium'
                    )}
                  >
                    Photo template: {currentTemplate}
                  </span>
                </div>
                <p
                  className={cn(
                    'text-[10px] text-slate-400 truncate',
                    isRetro && 'font-mono text-[9px]'
                  )}
                >
                  JPG / PNG &lt; 3MB • Auto-formatted for template
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <label
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold cursor-pointer select-none transition-all',
                  isRetro
                    ? 'border-2 border-slate-900 dark:border-white bg-indigo-500 hover:bg-indigo-400 text-white font-mono shadow-[2px_2px_0px_0px_#0f172a] active:translate-x-[1px] active:translate-y-[1px]'
                    : 'rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-2xs active:scale-95'
                )}
              >
                <Camera className="w-3 h-3" />
                <span>{personal.photo ? 'Change' : 'Add Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 3 * 1024 * 1024) {
                      alert('Photo must be under 3MB');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      if (event.target?.result) {
                        updatePersonal('photo', event.target.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {personal.photo && (
                <Button
                  type="button"
                  size="xs"
                  variant={isRetro ? 'retro' : 'ghost'}
                  onClick={() => updatePersonal('photo', '')}
                  className={cn(
                    "text-rose-500 hover:text-rose-600 dark:text-rose-400",
                    !isRetro && "hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  )}
                >
                  <Trash2 className="w-3 h-3 sm:hidden" />
                  <span className="hidden sm:inline">Remove</span>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Row 1: Job Target Full-Width */}
        <div>
          <label className={labelClasses}>
            Job Target / Professional Title
          </label>
          <input
            type="text"
            value={personal.headline || personal.jobTarget || ''}
            onChange={(e) => {
              handleChange('headline', e.target.value);
              handleChange('jobTarget', e.target.value);
            }}
            placeholder="e.g. Full-Stack Developer & Distributed Systems Engineer"
            className={inputClasses}
          />
        </div>

        {/* Row 2: First Name | Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelClasses}>
              First Name <span className="text-indigo-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => handleFirstNameChange(e.target.value)}
              placeholder="e.g. Arun"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>
              Last Name <span className="text-indigo-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => handleLastNameChange(e.target.value)}
              placeholder="e.g. Doe"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Row 3: Email* | Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelClasses}>
              Email Address <span className="text-indigo-500 font-bold">*</span>
            </label>
            <input
              type="email"
              value={personal.email || ''}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="e.g. john.doe@example.com"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>
              Phone Number
            </label>
            <input
              type="tel"
              value={personal.phone || ''}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="e.g. +1 (555) 000-0000"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Row 4: Location (City, State / Region | Country) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelClasses}>
              City, State / Region
            </label>
            <input
              type="text"
              value={personal.cityState || personal.address || ''}
              onChange={(e) => {
                handleChange('cityState', e.target.value);
                handleChange('address', e.target.value);
              }}
              placeholder="e.g. Bengaluru, Karnataka"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>
              Country
            </label>
            <input
              type="text"
              value={personal.country || ''}
              onChange={(e) => handleChange('country', e.target.value)}
              placeholder="e.g. India"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Expandable "Add professional links" */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowMoreDetails(!showMoreDetails)}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1.5 py-1 cursor-pointer transition-colors"
          >
            <span>{showMoreDetails ? 'Hide professional links' : '+ Add LinkedIn, GitHub & Portfolio'}</span>
            {showMoreDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showMoreDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 animate-in fade-in duration-150">
              {/* LinkedIn */}
              <div>
                <label className={cn(labelClasses, 'flex items-center gap-1.5')}>
                  <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                  <span>LinkedIn Profile</span>
                </label>
                <input
                  type="url"
                  value={personal.linkedin || ''}
                  onChange={(e) => handleChange('linkedin', e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className={inputClasses}
                />
              </div>

              {/* GitHub */}
              <div>
                <label className={cn(labelClasses, 'flex items-center gap-1.5')}>
                  <Github className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
                  <span>GitHub Profile</span>
                </label>
                <input
                  type="url"
                  value={personal.github || ''}
                  onChange={(e) => handleChange('github', e.target.value)}
                  placeholder="https://github.com/username"
                  className={inputClasses}
                />
              </div>

              {/* Website */}
              <div>
                <label className={cn(labelClasses, 'flex items-center gap-1.5')}>
                  <Globe className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Portfolio Website</span>
                </label>
                <input
                  type="url"
                  value={personal.website || ''}
                  onChange={(e) => handleChange('website', e.target.value)}
                  placeholder="https://yourportfolio.dev"
                  className={inputClasses}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </SectionContainer>
  );
};
