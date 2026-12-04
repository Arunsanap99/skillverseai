import React from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Code2,
  FolderGit2,
  Award,
  Edit3,
  MapPin,
  Calendar,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Layers,
  Building,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';

export const CareerProfileTab = () => {
  const studentProfile = useStudentProfileStore();
  const { careerPreferences, openEditPreferences } = useCareerAdvisorStore();

  const personal = studentProfile.personalInfo || {};
  const education = studentProfile.education || {};
  const skills = studentProfile.skills || [];
  const experiences = studentProfile.experiences || [];
  const projects = studentProfile.projects || [];
  const certifications = studentProfile.certifications || [];
  const coursework = education.coursework || [];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] shadow-sm dark:shadow-md">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Career Profile & Academic Background</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-1">
            Synchronized directly with your verified Student Profile credentials and placement milestones.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={openEditPreferences}
          leftIcon={<Edit3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
          className="border-slate-300 dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-white/5 flex-shrink-0 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-transparent shadow-xs"
        >
          Edit Career Targets
        </Button>
      </div>

      {/* 1. Target Roles & Placement Preferences */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Target Career Preferences</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={openEditPreferences}
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-white"
          >
            Modify Targets
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="space-y-1.5">
            <span className="text-slate-500 dark:text-zinc-400 text-[11px] block font-medium">Target Roles</span>
            <div className="flex flex-wrap gap-1.5">
              {(careerPreferences.targetRoles || []).map((role, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-xl font-semibold bg-emerald-500/10 dark:bg-[#161D2E] text-emerald-700 dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] text-[11px]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-slate-500 dark:text-zinc-400 text-[11px] block font-medium">Preferred Locations</span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {(careerPreferences.preferredLocations || []).join(', ')}
            </span>
          </div>

          <div className="space-y-1.5">
            <span className="text-slate-500 dark:text-zinc-400 text-[11px] block font-medium">Work Arrangement</span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {careerPreferences.workMode || 'Hybrid / Remote / On-Site'}
            </span>
          </div>

          <div className="space-y-1.5">
            <span className="text-slate-500 dark:text-zinc-400 text-[11px] block font-medium">Expected Compensation</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
              {careerPreferences.expectedCtc || '₹18 - 28 LPA'}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]/80 text-xs">
          <span className="text-slate-500 dark:text-zinc-400 font-medium">Preferred Industries: </span>
          <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {(careerPreferences.preferredIndustries || []).join(' • ')}
          </span>
        </div>
      </div>

      {/* 2. Education & Coursework */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
          <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/25 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Academic Background</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-500 dark:text-zinc-400 block text-[11px] font-medium">Institution</span>
            <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-sm">
              {education.college || 'MET Bhujbal Knowledge City, Nashik'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-zinc-400 block text-[11px] font-medium">Degree & Specialization</span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {education.degree || 'B.Tech'} in {education.specialization || 'Computer Science & Engineering'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-zinc-400 block text-[11px] font-medium">Academic Standing</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
              {education.cgpa || 7.95} / {education.maxCgpa || 10.0} CGPA
            </span>
          </div>
        </div>

        {coursework.length > 0 && (
          <div className="pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]/80 space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
              Core Coursework & Specialization Focus:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {coursework.map((c, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Technical & Soft Skills */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Code2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Technical & Soft Skills Matrix</h3>
          </div>
          <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-100 dark:bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30">
            {skills.filter((s) => s.verified).length} Verified Competencies
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {skills.map((skill) => (
            <div
              key={skill.id || skill.name}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-2 shadow-xs"
            >
              <div>
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] block">{skill.name}</span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400 block">{skill.category}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  Lvl {skill.proficiency || 4}/5
                </span>
                {skill.verified && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" title="Verified Skill" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Experience & Projects */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Experience History */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Experience & Internships</h3>
          </div>

          <div className="space-y-3">
            {experiences.map((exp) => (
              <div key={exp.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{exp.role}</h4>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">{exp.company}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">{exp.duration}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(exp.technologies || []).map((t, idx) => (
                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Projects */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-500/15 border border-pink-200 dark:border-pink-500/25 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <FolderGit2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Featured Projects</h3>
          </div>

          <div className="space-y-3">
            {projects.map((proj) => (
              <div key={proj.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-2">
                <div className="flex items-start justify-between">
                  <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{proj.title}</h4>
                  {proj.featured && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">{proj.description}</p>
                <div className="flex flex-wrap gap-1">
                  {(proj.technologies || []).map((t, idx) => (
                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Certifications */}
      {certifications.length > 0 && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-4 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]/80">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Verified Certifications</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {certifications.map((cert) => (
              <div key={cert.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] space-y-1">
                <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{cert.name}</h4>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block font-medium">{cert.issuer}</span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono block">ID: {cert.credentialId}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
