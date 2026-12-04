import React, { useState } from 'react';
import {
  X,
  Save,
  Check,
  Plus,
  Briefcase,
  MapPin,
  Building,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';

const PRESET_ROLES = [
  'Software Development Engineer (SDE-1)',
  'Full-Stack Developer',
  'Frontend Developer',
  'Backend Systems Engineer',
  'AI/ML Engineer',
  'Data Scientist',
  'Data Analyst',
  'Cloud Engineer',
  'DevOps Engineer',
  'Cybersecurity Analyst',
  'UI/UX Designer',
];

const PRESET_LOCATIONS = ['Bengaluru', 'Hyderabad', 'Pune', 'Delhi-NCR', 'Mumbai', 'Remote'];

const PRESET_INDUSTRIES = [
  'FinTech & Payments',
  'Cloud Infrastructure & SaaS',
  'AI & Developer Platforms',
  'E-Commerce & Retail Tech',
  'EdTech & Learning Systems',
  'HealthTech & Biotech',
];

export const EditCareerPreferencesModal = () => {
  const {
    careerPreferences,
    isEditPreferencesOpen,
    closeEditPreferences,
    updateCareerPreferences,
  } = useCareerAdvisorStore();

  const [form, setForm] = useState({
    targetRoles: careerPreferences?.targetRoles || [],
    preferredLocations: careerPreferences?.preferredLocations || [],
    preferredIndustries: careerPreferences?.preferredIndustries || [],
    workMode: careerPreferences?.workMode || 'Hybrid / Remote',
    expectedCtc: careerPreferences?.expectedCtc || '₹18,00,000 - ₹28,00,000 / year (18-28 LPA)',
    availability: careerPreferences?.availability || 'June 2026 Batch',
    relocation: careerPreferences?.relocation ?? true,
  });

  const [customRoleInput, setCustomRoleInput] = useState('');

  if (!isEditPreferencesOpen) return null;

  const toggleTargetRole = (role) => {
    setForm((prev) => {
      const exists = prev.targetRoles.includes(role);
      const updated = exists
        ? prev.targetRoles.filter((r) => r !== role)
        : [...prev.targetRoles, role];
      return { ...prev, targetRoles: updated };
    });
  };

  const handleAddCustomRole = (e) => {
    e.preventDefault();
    if (customRoleInput.trim() && !form.targetRoles.includes(customRoleInput.trim())) {
      setForm((prev) => ({
        ...prev,
        targetRoles: [...prev.targetRoles, customRoleInput.trim()],
      }));
      setCustomRoleInput('');
    }
  };

  const toggleLocation = (loc) => {
    setForm((prev) => {
      const exists = prev.preferredLocations.includes(loc);
      const updated = exists
        ? prev.preferredLocations.filter((l) => l !== loc)
        : [...prev.preferredLocations, loc];
      return { ...prev, preferredLocations: updated };
    });
  };

  const toggleIndustry = (ind) => {
    setForm((prev) => {
      const exists = prev.preferredIndustries.includes(ind);
      const updated = exists
        ? prev.preferredIndustries.filter((i) => i !== ind)
        : [...prev.preferredIndustries, ind];
      return { ...prev, preferredIndustries: updated };
    });
  };

  const handleSave = () => {
    updateCareerPreferences(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#1C2639] border border-[#DCE3EE] dark:border-[#303C50] rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Edit Career Targets & Preferences</h3>
              <p className="text-xs text-slate-500 dark:text-app-muted">Calibrates role recommendations without modifying your academic profile</p>
            </div>
          </div>
          <button
            onClick={closeEditPreferences}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar text-xs">
          {/* 1. Target Roles Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">
              Desired Engineering Roles (Click to toggle) *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ROLES.map((role) => {
                const isSelected = form.targetRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleTargetRole(role)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                        : 'bg-slate-100 dark:bg-app-input text-slate-600 dark:text-app-muted hover:text-slate-900 dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50]/80'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {role}
                  </button>
                );
              })}
            </div>

            {/* Custom role input */}
            <form onSubmit={handleAddCustomRole} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                placeholder="Or type custom role and press enter..."
                className="flex-1 bg-slate-50 dark:bg-app-input border border-[#DCE3EE] dark:border-[#303C50] rounded-xl px-3 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-app-muted focus:outline-none focus:border-emerald-500"
              />
              <Button type="submit" variant="secondary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Add
              </Button>
            </form>
          </div>

          {/* 2. Preferred Locations */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">
              Preferred Placement Locations
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_LOCATIONS.map((loc) => {
                const isSelected = form.preferredLocations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => toggleLocation(loc)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                        : 'bg-slate-100 dark:bg-app-input text-slate-600 dark:text-app-muted hover:text-slate-900 dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50]/80'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Work Arrangement & Target CTC */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">Work Mode</label>
              <select
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                className="w-full bg-slate-50 dark:bg-app-input border border-[#DCE3EE] dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="Hybrid / Remote">Hybrid / Remote</option>
                <option value="Hybrid / Remote / On-Site">Hybrid / Remote / On-Site</option>
                <option value="Strictly Remote">Strictly Remote</option>
                <option value="On-Site Only">On-Site Only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">Expected Compensation (CTC)</label>
              <input
                type="text"
                value={form.expectedCtc}
                onChange={(e) => setForm({ ...form, expectedCtc: e.target.value })}
                placeholder="e.g. ₹18,00,000 - ₹28,00,000 / year (18-28 LPA)"
                className="w-full bg-slate-50 dark:bg-app-input border border-[#DCE3EE] dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* 4. Preferred Industries */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">Target Industries</label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_INDUSTRIES.map((ind) => {
                const isSelected = form.preferredIndustries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleIndustry(ind)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-app-input text-slate-600 dark:text-app-muted hover:text-slate-900 dark:hover:text-white border border-[#DCE3EE] dark:border-[#303C50]/80'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Availability */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 dark:text-[#F8FAFC] block">Availability Timeline</label>
            <input
              type="text"
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
              placeholder="e.g. June 2026 Batch (Available for 6-Month Internship from Jan 2026)"
              className="w-full bg-slate-50 dark:bg-app-input border border-[#DCE3EE] dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-[#1C2639]">
          <Button variant="ghost" size="sm" onClick={closeEditPreferences}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSave}
            leftIcon={<Save className="w-4 h-4" />}
            className="bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
          >
            Save Target Preferences
          </Button>
        </div>
      </div>
    </div>
  );
};
