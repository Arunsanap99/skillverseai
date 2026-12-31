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
  Briefcase,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { SectionContainer } from './SectionContainer';
import { CustomLinkFields } from './CustomLinkFields';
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
    Boolean(
      (Array.isArray(personal.customLinks) && personal.customLinks.length > 0) ||
        personal.linkedin ||
        personal.github ||
        personal.website ||
        personal.portfolio
    )
  );

  // Derive custom link items from personal.customLinks or legacy social fields
  const derivedLinks = React.useMemo(() => {
    if (Array.isArray(personal.customLinks)) return personal.customLinks;
    const seed = [];
    if (personal.github) {
      seed.push({ id: 'lnk_github', label: personal.githubLabel || 'GitHub', url: personal.github, icon: personal.githubIcon ?? 'github' });
    }
    if (personal.linkedin) {
      seed.push({ id: 'lnk_linkedin', label: personal.linkedinLabel || 'LinkedIn', url: personal.linkedin, icon: personal.linkedinIcon ?? 'linkedin' });
    }
    const siteUrl = personal.portfolio || personal.website;
    if (siteUrl) {
      seed.push({ id: 'lnk_portfolio', label: personal.portfolioLabel || personal.websiteLabel || 'Portfolio', url: siteUrl, icon: personal.portfolioIcon ?? 'globe' });
    }
    return seed;
  }, [personal.customLinks, personal.github, personal.githubLabel, personal.githubIcon, personal.linkedin, personal.linkedinLabel, personal.linkedinIcon, personal.portfolio, personal.portfolioLabel, personal.portfolioIcon, personal.website, personal.websiteLabel]);

  const handleLinksChange = (nextLinks) => {
    updatePersonal('customLinks', nextLinks);
    // Keep legacy fields in sync for ATS checks & backwards compatibility
    const gh = nextLinks.find((l) => /github\.com/i.test(l.url || '') || l.icon === 'github');
    const li = nextLinks.find((l) => /linkedin\.com/i.test(l.url || '') || l.icon === 'linkedin');
    const web = nextLinks.find((l) => l !== gh && l !== li && (l.icon === 'globe' || /http/i.test(l.url || '')));
    updatePersonal('github', gh?.url || '');
    updatePersonal('linkedin', li?.url || '');
    updatePersonal('portfolio', web?.url || '');
    updatePersonal('website', web?.url || '');
  };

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
      subtitle="Users who added phone number and email received 64% more positive feedback from recruiters."
      icon={User}
      count={1}
      defaultOpen={true}
      isVisible={isVisible}
      onToggleVisibility={() => toggleSectionVisibility('personal')}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="space-y-4">
        {/* Row 1: Job Target + Inline Upload Photo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className={labelClasses}>Job Target</label>
            <input
              type="text"
              placeholder="The role you want"
              value={personal.headline || personal.jobTarget || ''}
              onChange={(e) => {
                handleChange('headline', e.target.value);
                handleChange('jobTarget', e.target.value);
              }}
              autoComplete="off"
              className={inputClasses}
            />
          </div>

          <div className="flex items-center gap-3 pb-0.5">
            {personal.photo ? (
              <img
                src={personal.photo}
                alt="Profile"
                className="w-11 h-11 rounded-md object-cover border border-[#DCE3EE] dark:border-[#303C50] shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-md bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center text-slate-400 dark:text-[#77869D] shrink-0">
                <User className="w-5 h-5" />
              </div>
            )}

            <div className="flex items-center gap-2 min-w-0">
              <label className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer select-none">
                <span>{personal.photo ? 'Change photo' : 'Upload photo'}</span>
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
                <button
                  type="button"
                  onClick={() => updatePersonal('photo', '')}
                  className="text-xs font-medium text-rose-500 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: First Name | Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClasses}>First Name</label>
            <input
              type="text"
              placeholder="e.g. John"
              value={firstName}
              onChange={(e) => handleFirstNameChange(e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>Last Name</label>
            <input
              type="text"
              placeholder="e.g. Doe"
              value={lastName}
              onChange={(e) => handleLastNameChange(e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Row 3: Email* | Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClasses}>Email*</label>
            <input
              type="email"
              placeholder="name@example.com"
              value={personal.email || ''}
              onChange={(e) => handleChange('email', e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>Phone</label>
            <input
              type="tel"
              placeholder="+91 98765 43210"
              value={personal.phone || ''}
              onChange={(e) => handleChange('phone', e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Row 4: Full-width Address */}
        <div>
          <label className={labelClasses}>Address</label>
          <input
            type="text"
            placeholder="Street address or locality (optional)"
            value={personal.address || ''}
            onChange={(e) => handleChange('address', e.target.value)}
            autoComplete="off"
            className={inputClasses}
          />
        </div>

        {/* Row 5: City, State | Country */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClasses}>City, State</label>
            <input
              type="text"
              placeholder="e.g. Nashik, Maharashtra"
              value={personal.cityState || ''}
              onChange={(e) => handleChange('cityState', e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>Country</label>
            <input
              type="text"
              placeholder="e.g. India"
              value={personal.country || ''}
              onChange={(e) => handleChange('country', e.target.value)}
              autoComplete="off"
              className={inputClasses}
            />
          </div>
        </div>

        {/* Expandable "Add more details" */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowMoreDetails(!showMoreDetails)}
            className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline flex items-center gap-1 py-1 cursor-pointer transition-colors"
          >
            <span>{showMoreDetails ? 'Hide more details' : 'Add more details'}</span>
            {showMoreDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showMoreDetails && (
            <div className="pt-2 animate-in fade-in duration-150">
              <CustomLinkFields
                items={derivedLinks}
                onChange={handleLinksChange}
                title="Custom fields"
                addLabel="Add field"
              />
            </div>
          )}
        </div>
      </div>
    </SectionContainer>
  );
};
