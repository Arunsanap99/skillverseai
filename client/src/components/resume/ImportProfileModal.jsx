import React, { useState } from 'react';
import {
  X,
  Upload,
  User,
  GraduationCap,
  Code2,
  Briefcase,
  Layers,
  Award,
  Trophy,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useResumeStore } from '../../stores/useResumeStore';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { toast } from 'sonner';

export const ImportProfileModal = ({ isOpen, onClose }) => {
  const importFromStudentProfile = useResumeStore((state) => state.importFromStudentProfile);
  const profile = useStudentProfileStore();

  const [selectedSections, setSelectedSections] = useState({
    personal: true,
    education: true,
    skills: true,
    experience: true,
    projects: true,
    certifications: true,
    achievements: true,
  });

  const [importMode, setImportMode] = useState('merge'); // 'merge' | 'replace'

  if (!isOpen) return null;

  const toggleSection = (key) => {
    setSelectedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSelectAll = (select) => {
    setSelectedSections({
      personal: select,
      education: select,
      skills: select,
      experience: select,
      projects: select,
      certifications: select,
      achievements: select,
    });
  };

  const handleImportSubmit = () => {
    const hasSelection = Object.values(selectedSections).some(Boolean);
    if (!hasSelection) {
      toast.error('Please select at least one section to import.');
      return;
    }

    importFromStudentProfile(selectedSections, importMode);
    toast.success('Successfully imported data from Student Profile!');
    onClose();
  };

  const availableSections = [
    {
      id: 'personal',
      label: 'Personal Information & Summary',
      icon: User,
      detail: profile.personalInfo?.fullName || 'Alex Chen',
    },
    {
      id: 'education',
      label: 'Education History',
      icon: GraduationCap,
      detail: `${profile.education?.history?.length || 2} educational records`,
    },
    {
      id: 'skills',
      label: 'Skills & Tech Stack',
      icon: Code2,
      detail: `${profile.skills?.length || 12} verified skills`,
    },
    {
      id: 'experience',
      label: 'Work & Internship Experience',
      icon: Briefcase,
      detail: `${profile.experiences?.length || 2} professional roles`,
    },
    {
      id: 'projects',
      label: 'Featured Projects',
      icon: Layers,
      detail: `${profile.projects?.length || 3} portfolio projects`,
    },
    {
      id: 'certifications',
      label: 'Certifications & Honors',
      icon: Award,
      detail: `${profile.certifications?.length || 2} credentials`,
    },
    {
      id: 'achievements',
      label: 'Achievements & Milestones',
      icon: Trophy,
      detail: `${profile.achievements?.length || 2} items`,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-app-card border border-app-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-app-border bg-app-navbar/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-app-text">Import from Student Profile</h2>
              <p className="text-xs text-app-muted">
                Sync verified records into your resume builder
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between text-xs pb-1">
            <span className="font-semibold text-app-text">Select Sections to Import</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="text-emerald-400 hover:underline cursor-pointer font-medium text-[11px]"
              >
                Select All
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="text-app-muted hover:underline cursor-pointer font-medium text-[11px]"
              >
                Clear
              </button>
            </div>
          </div>

          {/* List of Sections with Checkboxes */}
          <div className="space-y-2">
            {availableSections.map((sec) => {
              const Icon = sec.icon;
              const isChecked = selectedSections[sec.id];
              return (
                <label
                  key={sec.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${isChecked
                    ? 'bg-emerald-500/5 border-emerald-500/30 text-app-text'
                    : 'bg-app-bg hover:bg-app-hover border-app-border/70 text-app-muted'
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSection(sec.id)}
                      className="w-4 h-4 rounded text-emerald-400 focus:ring-emerald-500/40 cursor-pointer"
                    />
                    <div className="w-7 h-7 rounded-lg bg-app-input flex items-center justify-center flex-shrink-0 text-emerald-400">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{sec.label}</p>
                      <p className="text-[11px] text-app-muted truncate">{sec.detail}</p>
                    </div>
                  </div>
                  {isChecked && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                </label>
              );
            })}
          </div>

          {/* Import Strategy Option */}
          <div className="pt-2 border-t border-app-border space-y-2">
            <label className="text-xs font-semibold text-app-text block">
              Import Strategy
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${importMode === 'merge'
                  ? 'bg-emerald-500/10 border-emerald-500 text-app-text font-bold shadow-xs'
                  : 'bg-app-bg border-app-border text-app-muted hover:text-app-text'
                  }`}
              >
                <div className="font-bold">Merge (Recommended)</div>
                <div className="text-[10px] text-app-muted mt-0.5">
                  Appends & updates without erasing other entries
                </div>
              </button>

              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${importMode === 'replace'
                  ? 'bg-emerald-500/10 border-emerald-500 text-app-text font-bold shadow-xs'
                  : 'bg-app-bg border-app-border text-app-muted hover:text-app-text'
                  }`}
              >
                <div className="font-bold">Replace Section Data</div>
                <div className="text-[10px] text-app-muted mt-0.5">
                  Overwrites selected sections with profile data
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200">
            <AlertCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-app-muted">
              Importing will not modify your live student profile. You can undo this action anytime using the Undo button.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-app-border bg-app-navbar/30 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleImportSubmit} leftIcon={<Upload className="w-3.5 h-3.5" />}>
            Confirm & Import
          </Button>
        </div>
      </div>
    </div>
  );
};

