import React, { useState, useEffect } from 'react';
import { X, Save, Check, User, GraduationCap, Link2, Target, Calendar } from 'lucide-react';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { Button } from '../ui/Button';

export const EditProfileModal = ({ isOpen, onClose, initialTab = 'personal' }) => {
  const {
    personalInfo,
    education,
    careerPreferences,
    updatePersonalInfo,
    updateEducation,
    updateCareerPreferences,
  } = useStudentProfileStore();

  const authUser = useAuthStore((state) => state.user);

  const [formData, setFormData] = useState({
    fullName: personalInfo.fullName || authUser?.displayName || '',
    email: personalInfo.email || authUser?.email || '',
    headline: personalInfo.headline || '',
    bio: personalInfo.bio || '',
    phone: personalInfo.phone || '',
    location: personalInfo.location || '',
    dob: personalInfo.dob || '2004-04-18',
    linkedin: personalInfo.linkedin || '',
    github: personalInfo.github || '',
    portfolio: personalInfo.portfolio || '',
    leetcode: personalInfo.leetcode || '',
    college: education.college || '',
    degree: education.degree || '',
    specialization: education.specialization || '',
    cgpa: education.cgpa ?? '',
    targetRoles: careerPreferences.targetRoles?.join(', ') || '',
    expectedCtc: careerPreferences.expectedCtc || '',
    preferredLocations: careerPreferences.preferredLocations?.join(', ') || '',
    workMode: careerPreferences.workMode || 'Hybrid / Remote / On-Site',
    availability: careerPreferences.availability || '',
    relocation: careerPreferences.relocation ?? true,
  });

  const [activeModalTab, setActiveModalTab] = useState(initialTab);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const effectiveName = personalInfo.fullName && personalInfo.fullName !== 'Alex Chen'
        ? personalInfo.fullName
        : authUser?.displayName || authUser?.name || personalInfo.fullName;

      setFormData({
        fullName: effectiveName,
        email: personalInfo.email || authUser?.email || '',
        headline: personalInfo.headline || '',
        bio: personalInfo.bio || '',
        phone: personalInfo.phone || '',
        location: personalInfo.location || '',
        dob: personalInfo.dob || '2004-04-18',
        linkedin: personalInfo.linkedin || '',
        github: personalInfo.github || '',
        portfolio: personalInfo.portfolio || '',
        leetcode: personalInfo.leetcode || '',
        college: education.college || '',
        degree: education.degree || '',
        specialization: education.specialization || '',
        cgpa: education.cgpa ?? '',
        targetRoles: careerPreferences.targetRoles?.join(', ') || '',
        expectedCtc: careerPreferences.expectedCtc || '',
        preferredLocations: careerPreferences.preferredLocations?.join(', ') || '',
        workMode: careerPreferences.workMode || 'Hybrid / Remote / On-Site',
        availability: careerPreferences.availability || '',
        relocation: careerPreferences.relocation ?? true,
      });
      setActiveModalTab(initialTab);
    }
  }, [isOpen, initialTab, personalInfo, education, careerPreferences, authUser]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();

    updatePersonalInfo({
      fullName: formData.fullName,
      email: formData.email,
      headline: formData.headline,
      bio: formData.bio,
      phone: formData.phone,
      location: formData.location,
      dob: formData.dob,
      linkedin: formData.linkedin,
      github: formData.github,
      portfolio: formData.portfolio,
      leetcode: formData.leetcode,
    });

    updateEducation({
      college: formData.college,
      degree: formData.degree,
      specialization: formData.specialization,
      cgpa: formData.cgpa === '' ? '' : Number(formData.cgpa),
    });

    updateCareerPreferences({
      targetRoles: formData.targetRoles.split(',').map((r) => r.trim()).filter(Boolean),
      expectedCtc: formData.expectedCtc,
      preferredLocations: formData.preferredLocations.split(',').map((l) => l.trim()).filter(Boolean),
      workMode: formData.workMode,
      availability: formData.availability,
      relocation: Boolean(formData.relocation),
    });

    // Keep auth user state updated across the entire app
    const currentAuthUser = useAuthStore.getState().user;
    if (currentAuthUser && formData.fullName) {
      useAuthStore.getState().setUser({
        ...currentAuthUser,
        displayName: formData.fullName,
        name: formData.fullName,
        email: formData.email || currentAuthUser.email,
      });
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-app-card border border-app-border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-app-border bg-app-card flex-shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-app-text">Edit Student Profile</h2>
            <p className="text-xs text-app-muted">Update your personal details, career targets, academics, and links.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Section Tabs */}
        <div className="flex items-center border-b border-app-border px-4 sm:px-6 bg-app-bg/40 text-xs font-semibold gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveModalTab('personal')}
            className={`py-3 px-3 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeModalTab === 'personal'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Personal & Contact</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModalTab('career')}
            className={`py-3 px-3 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeModalTab === 'career'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Career Targets</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModalTab('academics')}
            className={`py-3 px-3 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeModalTab === 'academics'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Academics Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModalTab('links')}
            className={`py-3 px-3 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeModalTab === 'links'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Portfolio & Links</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {/* 1. PERSONAL INFORMATION TAB (includes DOB) */}
          {activeModalTab === 'personal' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-emerald-400" />
                    <span>Date of Birth</span>
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Phone Number</label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Location / Base City</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru, Karnataka, India"
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Professional Headline</label>
                  <input
                    type="text"
                    name="headline"
                    value={formData.headline}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Bio & Career Summary</label>
                  <textarea
                    rows={3}
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. CAREER TARGETS TAB */}
          {activeModalTab === 'career' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Target Roles (comma-separated)</label>
                  <input
                    type="text"
                    name="targetRoles"
                    value={formData.targetRoles}
                    onChange={handleChange}
                    placeholder="e.g. SDE-1, Full-Stack Developer, Backend Systems Engineer"
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Expected Annual CTC Bracket</label>
                  <input
                    type="text"
                    name="expectedCtc"
                    value={formData.expectedCtc}
                    onChange={handleChange}
                    placeholder="e.g. ₹18,00,000 - ₹28,00,000 / year (18-28 LPA)"
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Work Mode</label>
                  <select
                    name="workMode"
                    value={formData.workMode}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Hybrid / Remote / On-Site">Hybrid / Remote / On-Site</option>
                    <option value="Remote">Remote Only</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-Site">On-Site</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Preferred Locations (comma-separated)</label>
                  <input
                    type="text"
                    name="preferredLocations"
                    value={formData.preferredLocations}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru, Hyderabad, Pune, Remote"
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">Immediate Availability & Batch</label>
                  <input
                    type="text"
                    name="availability"
                    value={formData.availability}
                    onChange={handleChange}
                    placeholder="e.g. June 2026 Batch (Available for 6-Month Internship from Jan 2026)"
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="relocationCheckbox"
                    name="relocation"
                    checked={formData.relocation}
                    onChange={handleChange}
                    className="w-4 h-4 rounded text-emerald-400 focus:ring-emerald-500 border-app-border bg-app-bg"
                  />
                  <label htmlFor="relocationCheckbox" className="text-xs text-app-text font-medium cursor-pointer">
                    Open to Relocation for full-time opportunities
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* 3. ACADEMICS OVERVIEW TAB */}
          {activeModalTab === 'academics' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-app-muted font-medium mb-1">College / University</label>
                  <input
                    type="text"
                    name="college"
                    value={formData.college}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Degree</label>
                  <input
                    type="text"
                    name="degree"
                    value={formData.degree}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Specialization / Department</label>
                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Cumulative CGPA (out of 10)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="cgpa"
                    value={formData.cgpa}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. LINKS TAB */}
          {activeModalTab === 'links' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block text-app-muted font-medium mb-1">GitHub URL</label>
                  <input
                    type="url"
                    name="github"
                    value={formData.github}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">LinkedIn Profile URL</label>
                  <input
                    type="url"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">LeetCode Profile URL</label>
                  <input
                    type="url"
                    name="leetcode"
                    value={formData.leetcode}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Portfolio / Personal Website</label>
                  <input
                    type="url"
                    name="portfolio"
                    value={formData.portfolio}
                    onChange={handleChange}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-app-border">
            <span className="text-[11px] text-app-muted">Changes are saved automatically to your profile.</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                leftIcon={savedSuccess ? <Check className="w-3.5 h-3.5 text-white" /> : <Save className="w-3.5 h-3.5" />}
              >
                {savedSuccess ? 'Saved Changes!' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
