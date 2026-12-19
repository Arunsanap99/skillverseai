import React, { useState, useMemo, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Code2,
  Award,
  FileText,
  Sparkles,
  ExternalLink,
  Github,
  Linkedin,
  Globe,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Edit3,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Star,
  ShieldCheck,
  Share2,
  Check,
  BookOpen,
  Layers,
  Terminal,
  Target,
  Building,
  TrendingUp,
  Search,
  Plus,
  ArrowRight,
  Sparkle,
  Trash2,
  Pencil,
  X,
} from 'lucide-react';
import { UserAvatar } from '../components/common/UserAvatar';
import { useStudentProfileStore } from '../stores/useStudentProfileStore';
import { useAuthStore } from '../stores/useAuthStore';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EditProfileModal } from '../components/profile/EditProfileModal';
import { cn } from '../utils/cn';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';

export const StudentProfilePage = () => {
  const {
    personalInfo,
    education,
    skills,
    experiences,
    projects,
    certifications,
    achievements,
    careerPreferences,
    resume,
    profileStrength,
    insights,
    isEditModalOpen,
    setEditModalOpen,
    toggleChecklistItem,
    addSkill,
    removeSkill,
    addEducationHistory,
    updateEducationHistory,
    deleteEducationHistory,
    addCoursework,
    removeCoursework,
    addExperience,
    updateExperience,
    deleteExperience,
    addProject,
    updateProject,
    deleteProject,
    addCertification,
    updateCertification,
    deleteCertification,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    syncWithAuthUser,
  } = useStudentProfileStore();

  const authUser = useAuthStore((state) => state.user);

  // Synchronize authenticated user identity into profile store
  useEffect(() => {
    if (authUser) {
      syncWithAuthUser(authUser);
    }
  }, [authUser, syncWithAuthUser]);

  // Derive effective user display information (ensuring real signed-in name always shows)
  const effectiveName = authUser?.displayName || authUser?.name || personalInfo.fullName || 'Student User';
  const effectiveEmail = authUser?.email || personalInfo.email || 'student@skillverse.edu';
  const effectiveAvatar = authUser?.photoURL || personalInfo.avatarUrl;

  // Active section tab: 'overview' | 'academics' | 'skills' | 'experience' | 'projects' | 'certifications' | 'achievements' | 'preferences'
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    registerScreenDataProvider('student_profile', () => ({
      activeTab,
      name: personalInfo?.fullName || authUser?.displayName || '',
      skillsCount: Array.isArray(skills) ? skills.length : 0,
      projectsCount: Array.isArray(projects) ? projects.length : 0,
      profileStrength: profileStrength?.score ?? 0,
    }));
    return () => unregisterScreenDataProvider('student_profile');
  }, [activeTab, personalInfo, authUser, skills, projects, profileStrength]);

  useSkillioCapabilities('student_profile', {
    select_tab: (tab) => {
      const q = String(tab || '').trim().toLowerCase();
      const valid = ['overview', 'academics', 'skills', 'experience', 'projects', 'certifications', 'achievements', 'preferences'];
      const match = valid.find((t) => t === q || t.includes(q));
      if (!match) return false;
      setActiveTab(match);
      return true;
    },
    open_edit_profile: () => {
      setEditModalOpen(true);
      return true;
    },
    add_skill: (name) => {
      const s = String(name || '').trim();
      if (!s || typeof addSkill !== 'function') return false;
      addSkill({ name: s, level: 'Intermediate', category: 'Technical' });
      return true;
    },
  });
  const [copiedLink, setCopiedLink] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedSkillCategory, setSelectedSkillCategory] = useState('All');
  const [aiAppliedToast, setAiAppliedToast] = useState('');

  // EditProfileModal active tab
  const [editProfileModalTab, setEditProfileModalTab] = useState('personal');

  // Education Modals & Coursework
  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState(null);
  const [eduForm, setEduForm] = useState({
    institution: '',
    degree: '',
    duration: '',
    score: '',
    details: '',
  });
  const [newCourseworkInput, setNewCourseworkInput] = useState('');
  const [showCourseworkInput, setShowCourseworkInput] = useState(false);

  // Experience Modals
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [expForm, setExpForm] = useState({
    role: '',
    company: '',
    location: '',
    duration: '',
    type: 'Internship',
    responsibilities: '',
    technologies: '',
  });

  // Project Modals
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState(null);
  const [projForm, setProjForm] = useState({
    title: '',
    description: '',
    technologies: '',
    github: '',
    demo: '',
    featured: false,
    stars: 0,
  });

  // Certification Modals
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  const [certForm, setCertForm] = useState({
    name: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    verifyUrl: '',
  });

  // Achievement Modals
  const [achModalOpen, setAchModalOpen] = useState(false);
  const [editingAch, setEditingAch] = useState(null);
  const [achForm, setAchForm] = useState({
    title: '',
    organization: '',
    year: '',
    description: '',
  });

  // Quick Add Skill Modal
  const [showAddSkillModal, setShowAddSkillModal] = useState(false);
  const [newSkillForm, setNewSkillForm] = useState({
    name: '',
    category: 'Languages',
    proficiency: 4,
    level: 'Advanced',
  });

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'personal', label: 'Personal Information', icon: User },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'skills', label: 'Skills & Stack', icon: Code2, count: skills.length },
    { id: 'experience', label: 'Experience', icon: Briefcase, count: experiences.length },
    { id: 'projects', label: 'Projects', icon: Terminal, count: projects.length },
    { id: 'certifications', label: 'Certifications', icon: Award, count: certifications.length + achievements.length },
    { id: 'preferences', label: 'Career Targets', icon: Target },
  ];

  const handleCopyPortfolio = () => {
    const link = personalInfo.portfolio || window.location.href;
    navigator.clipboard?.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadResume = () => {
    const content = `SKILLVERSE AI — STUDENT VERIFIED PROFILE & RESUME
============================================================
Full Name: ${effectiveName}
Email: ${effectiveEmail} | Phone: ${personalInfo.phone || 'Available on request'}
Location: ${personalInfo.location || 'Bengaluru, India'}
Portfolio: ${personalInfo.portfolio}
GitHub: ${personalInfo.github} | LinkedIn: ${personalInfo.linkedin}

PROFESSIONAL HEADLINE
---------------------
${personalInfo.headline}

SUMMARY
-------
${personalInfo.bio}

ACADEMIC QUALIFICATIONS
-----------------------
Institution: ${education.college}
Degree: ${education.degree} (${education.specialization})
Cumulative CGPA: ${education.cgpa} / ${education.maxCgpa} (Graduation: Class of ${education.graduationYear})
Relevant Coursework: ${education.coursework.join(', ')}

TECHNICAL COMPETENCIES
----------------------
${skills.map((s) => `• ${s.name} (${s.category} - ${s.level}, ${s.proficiency}/5)`).join('\n')}

EXPERIENCE & INTERNSHIPS
------------------------
${experiences.map((e) => `• ${e.role} @ ${e.company} (${e.duration})\n  ${e.responsibilities.join('\n  ')}`).join('\n\n')}

FEATURED PROJECTS
-----------------
${projects.map((p) => `• ${p.title} [${p.technologies.join(', ')}]\n  ${p.description}`).join('\n\n')}

CERTIFICATIONS & HONORS
-----------------------
${certifications.map((c) => `• ${c.name} — ${c.issuer} (${c.credentialId})`).join('\n')}
${achievements.map((a) => `• ${a.title} (${a.year}) — ${a.organization}`).join('\n')}
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const sanitizedFileName = `${effectiveName.replace(/\s+/g, '_')}_Resume.txt`;
    a.download = sanitizedFileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSimulateResumeUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadMessage(`Parsed ${file.name} successfully (ATS Score: 94/100)`);
      setTimeout(() => setUploadMessage(''), 4500);
    }
  };

  const handleApplyAiSuggestion = (suggestion) => {
    setAiAppliedToast('AI suggestion applied to profile queue!');
    setTimeout(() => setAiAppliedToast(''), 3000);
  };

  // Skill submit
  const handleAddSkillSubmit = (e) => {
    e.preventDefault();
    if (!newSkillForm.name.trim()) return;
    addSkill({
      name: newSkillForm.name.trim(),
      category: newSkillForm.category,
      proficiency: Number(newSkillForm.proficiency),
      level: newSkillForm.level,
      verified: false,
    });
    setNewSkillForm({ name: '', category: 'Languages', proficiency: 4, level: 'Advanced' });
    setShowAddSkillModal(false);
  };

  // Education handlers
  const handleOpenAddEdu = () => {
    setEditingEdu(null);
    setEduForm({
      institution: '',
      degree: '',
      duration: '',
      score: '',
      details: '',
    });
    setEduModalOpen(true);
  };

  const handleOpenEditEdu = (item) => {
    setEditingEdu(item);
    setEduForm({
      institution: item.institution || '',
      degree: item.degree || '',
      duration: item.duration || '',
      score: item.score || '',
      details: item.details || '',
    });
    setEduModalOpen(true);
  };

  const handleSaveEdu = (e) => {
    e.preventDefault();
    if (!eduForm.institution.trim()) return;
    if (editingEdu) {
      updateEducationHistory(editingEdu.id, eduForm);
    } else {
      addEducationHistory(eduForm);
    }
    setEduModalOpen(false);
  };

  const handleAddCourseworkSubmit = (e) => {
    e.preventDefault();
    if (!newCourseworkInput.trim()) return;
    addCoursework(newCourseworkInput.trim());
    setNewCourseworkInput('');
    setShowCourseworkInput(false);
  };

  // Experience handlers
  const handleOpenAddExp = () => {
    setEditingExp(null);
    setExpForm({
      role: '',
      company: '',
      location: '',
      duration: '',
      type: 'Internship',
      responsibilities: '',
      technologies: '',
    });
    setExpModalOpen(true);
  };

  const handleOpenEditExp = (exp) => {
    setEditingExp(exp);
    setExpForm({
      role: exp.role || '',
      company: exp.company || '',
      location: exp.location || '',
      duration: exp.duration || '',
      type: exp.type || 'Internship',
      responsibilities: exp.responsibilities ? exp.responsibilities.join('\n') : '',
      technologies: exp.technologies ? exp.technologies.join(', ') : '',
    });
    setExpModalOpen(true);
  };

  const handleSaveExp = (e) => {
    e.preventDefault();
    if (!expForm.role.trim() || !expForm.company.trim()) return;
    const itemData = {
      role: expForm.role.trim(),
      company: expForm.company.trim(),
      location: expForm.location.trim(),
      duration: expForm.duration.trim(),
      type: expForm.type,
      responsibilities: expForm.responsibilities
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
      technologies: expForm.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    if (editingExp) {
      updateExperience(editingExp.id, itemData);
    } else {
      addExperience(itemData);
    }
    setExpModalOpen(false);
  };

  // Project handlers
  const handleOpenAddProj = () => {
    setEditingProj(null);
    setProjForm({
      title: '',
      description: '',
      technologies: '',
      github: '',
      demo: '',
      featured: false,
      stars: 0,
    });
    setProjModalOpen(true);
  };

  const handleOpenEditProj = (proj) => {
    setEditingProj(proj);
    setProjForm({
      title: proj.title || '',
      description: proj.description || '',
      technologies: proj.technologies ? proj.technologies.join(', ') : '',
      github: proj.github || '',
      demo: proj.demo || '',
      featured: Boolean(proj.featured),
      stars: proj.stars || 0,
    });
    setProjModalOpen(true);
  };

  const handleSaveProj = (e) => {
    e.preventDefault();
    if (!projForm.title.trim()) return;
    const itemData = {
      title: projForm.title.trim(),
      description: projForm.description.trim(),
      technologies: projForm.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      github: projForm.github.trim(),
      demo: projForm.demo.trim(),
      featured: Boolean(projForm.featured),
      stars: Number(projForm.stars) || 0,
    };
    if (editingProj) {
      updateProject(editingProj.id, itemData);
    } else {
      addProject(itemData);
    }
    setProjModalOpen(false);
  };

  // Certification handlers
  const handleOpenAddCert = () => {
    setEditingCert(null);
    setCertForm({
      name: '',
      issuer: '',
      issueDate: '',
      expiryDate: '',
      credentialId: '',
      verifyUrl: '',
    });
    setCertModalOpen(true);
  };

  const handleOpenEditCert = (cert) => {
    setEditingCert(cert);
    setCertForm({
      name: cert.name || '',
      issuer: cert.issuer || '',
      issueDate: cert.issueDate || '',
      expiryDate: cert.expiryDate || '',
      credentialId: cert.credentialId || '',
      verifyUrl: cert.verifyUrl || '',
    });
    setCertModalOpen(true);
  };

  const handleSaveCert = (e) => {
    e.preventDefault();
    if (!certForm.name.trim()) return;
    if (editingCert) {
      updateCertification(editingCert.id, certForm);
    } else {
      addCertification(certForm);
    }
    setCertModalOpen(false);
  };

  // Achievement handlers
  const handleOpenAddAch = () => {
    setEditingAch(null);
    setAchForm({
      title: '',
      organization: '',
      year: '',
      description: '',
    });
    setAchModalOpen(true);
  };

  const handleOpenEditAch = (ach) => {
    setEditingAch(ach);
    setAchForm({
      title: ach.title || '',
      organization: ach.organization || '',
      year: ach.year || '',
      description: ach.description || '',
    });
    setAchModalOpen(true);
  };

  const handleSaveAch = (e) => {
    e.preventDefault();
    if (!achForm.title.trim()) return;
    if (editingAch) {
      updateAchievement(editingAch.id, achForm);
    } else {
      addAchievement(achForm);
    }
    setAchModalOpen(false);
  };

  // Filter skills by search query and category
  const skillCategories = ['All', ...new Set(skills.map((s) => s.category))];
  const filteredSkills = useMemo(() => {
    return skills.filter((s) => {
      const matchesCat = selectedSkillCategory === 'All' || s.category === selectedSkillCategory;
      const matchesQuery =
        !skillSearchQuery.trim() ||
        s.name.toLowerCase().includes(skillSearchQuery.toLowerCase()) ||
        s.category.toLowerCase().includes(skillSearchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [skills, selectedSkillCategory, skillSearchQuery]);

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200 max-w-7xl mx-auto px-1 sm:px-2">
      {/* =========================================================================
          1. SIMPLIFIED & PROPERLY ALIGNED HERO PROFILE HEADER
          ========================================================================= */}
      <div className="rounded-2xl border border-app-border bg-app-card overflow-hidden shadow-sm transition-all">
        <div className="h-20 sm:h-28 md:h-32 bg-app-hover border-b border-app-border flex justify-end px-4 pt-4">
          {personalInfo.verifiedStudent && (
            <span className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" /> Verified student
            </span>
          )}
        </div>

        {/* Profile Content Body */}
        <div className="px-4 sm:px-6 md:px-8 pb-5 sm:pb-6 pt-0 relative">
          {/* Top Row: Avatar on left, Action buttons on right */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 -mt-9 sm:-mt-16 md:-mt-20 mb-3 sm:mb-4">
            <div className="relative flex-shrink-0 self-start">
              <UserAvatar
                name={effectiveName}
                src={effectiveAvatar}
                className="w-[72px] h-[72px] sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-2xl border-4 border-app-card text-2xl sm:text-4xl shadow-sm ring-1 ring-app-border"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1 sm:pt-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyPortfolio}
                leftIcon={copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              >
                {copiedLink ? 'Copied!' : 'Share'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadResume}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Resume
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditProfileModalTab('personal');
                  setEditModalOpen(true);
                }}
                leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              >
                Edit Profile
              </Button>
            </div>
          </div>

          {/* Profile Identity Details */}
          <div className="space-y-2 mt-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-app-text tracking-tight">
                {effectiveName}
              </h1>
              <Badge variant="brand" size="sm">
                Class of {education.graduationYear}
              </Badge>
              <Badge variant="secondary" size="sm">
                CGPA {education.cgpa} / 10.0
              </Badge>
            </div>

            <p className="text-xs sm:text-sm md:text-base text-app-muted font-medium max-w-3xl leading-relaxed">
              {personalInfo.headline}
            </p>

            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs sm:text-sm text-app-muted pt-1">
              <span className="inline-flex items-center gap-1.5 font-medium text-app-text">
                <Building className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <span>{education.college}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                <span>{education.degree} ({education.specialization})</span>
              </span>
              {personalInfo.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-primary flex-shrink-0" />
                  <span>{personalInfo.location}</span>
                </span>
              )}
            </div>
          </div>

          {/* Bio & Social Links Strip */}
          <div className="mt-5 pt-4 border-t border-app-border flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs sm:text-sm">
            <p className="text-app-muted leading-relaxed max-w-3xl">
              {personalInfo.bio}
            </p>

            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              {personalInfo.github && (
                <a
                  href={personalInfo.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-app-bg hover:bg-app-hover text-app-muted hover:text-app-text border border-app-border transition-colors"
                  title="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {personalInfo.linkedin && (
                <a
                  href={personalInfo.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-app-bg hover:bg-app-hover text-app-muted hover:text-emerald-400 border border-app-border transition-colors"
                  title="LinkedIn Profile"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {personalInfo.portfolio && (
                <a
                  href={personalInfo.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-app-bg hover:bg-app-hover text-app-muted hover:text-app-text border border-app-border transition-colors"
                  title="Personal Portfolio"
                >
                  <Globe className="w-4 h-4" />
                </a>
              )}
              {personalInfo.leetcode && (
                <a
                  href={personalInfo.leetcode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-app-bg hover:bg-app-hover text-app-muted hover:text-amber-400 border border-app-border transition-colors"
                  title="LeetCode Profile"
                >
                  <Code2 className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. CLEAN EXECUTIVE METRICS BAR
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-app-card border border-app-border shadow-sm flex items-center gap-3.5 hover:border-emerald-500/30 transition-colors min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-base sm:text-lg font-bold text-app-text block leading-none mb-1 truncate">
              {profileStrength}% All-Star
            </span>
            <span className="text-xs text-app-muted font-medium block truncate">Placement Readiness</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-app-card border border-app-border shadow-sm flex items-center gap-3.5 hover:border-emerald-500/30 transition-colors min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400 block leading-none mb-1 truncate">
              {education.cgpa} CGPA
            </span>
            <span className="text-xs text-app-muted font-medium block truncate">NIT CSE • Top 3 Batch</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-app-card border border-app-border shadow-sm flex items-center gap-3.5 hover:border-amber-500/30 transition-colors min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
            <Terminal className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-base sm:text-lg font-bold text-amber-700 dark:text-amber-400 block leading-none mb-1 truncate">
              140+ Solves
            </span>
            <span className="text-xs text-app-muted font-medium block truncate">LeetCode Knight (2048)</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-app-card border border-app-border shadow-sm flex items-center gap-3.5 hover:border-blue-500/30 transition-colors min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-base sm:text-lg font-bold text-app-text block leading-none mb-1 truncate">
              ₹18 - 28 LPA
            </span>
            <span className="text-xs text-app-muted font-medium block truncate">Target CTC (2026 Batch)</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          3. SIMPLIFIED NAVIGATION TABS BAR
          ========================================================================= */}
      <select
        aria-label="Profile section"
        value={activeTab}
        onChange={(event) => setActiveTab(event.target.value)}
        className="xl:hidden w-full px-3 h-11 rounded-lg border border-app-border bg-app-card text-app-text text-sm"
      >
        {tabs.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
      </select>
      <div className="hidden xl:block overflow-x-auto border border-app-border bg-app-card rounded-xl p-1.5 shadow-sm">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer select-none',
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-app-muted hover:text-app-text hover:bg-app-hover'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      'text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none',
                      isActive ? 'bg-white/20 text-white' : 'bg-app-bg text-app-muted border border-app-border'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          4. TWO-COLUMN LAYOUT: MAIN SECTION (LEFT 8) + INSIGHTS (RIGHT 4)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: ACTIVE CONTENT (Span 8 on desktop) */}
        <div className="lg:col-span-8 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Featured Projects Card */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                      <Terminal className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">Featured Projects</CardTitle>
                      <p className="text-xs text-app-muted">Key systems engineered for scale and real-world usage</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveTab('projects')}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    View All ({projects.length})
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {projects.slice(0, 2).map((proj) => (
                      <div
                        key={proj.id}
                        className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/40 transition-all flex flex-col justify-between space-y-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-bold text-app-text leading-snug">{proj.title}</h4>
                            <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 flex items-center gap-1 flex-shrink-0">
                              <Star className="w-3 h-3 fill-amber-400" />
                              {proj.stars}
                            </span>
                          </div>
                          <p className="text-xs text-app-muted line-clamp-2 leading-relaxed">
                            {proj.description}
                          </p>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-app-border/50">
                          <div className="flex flex-wrap gap-1">
                            {proj.technologies.slice(0, 4).map((tech, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-app-card text-app-muted border border-app-border"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            {proj.github && (
                              <a
                                href={proj.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-app-muted hover:text-app-text flex items-center gap-1"
                              >
                                <Github className="w-3.5 h-3.5" /> Source
                              </a>
                            )}
                            {proj.demo && (
                              <a
                                href={proj.demo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                              >
                                Demo <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Industry Experience Snapshot */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">Recent Experience</CardTitle>
                      <p className="text-xs text-app-muted">Execution in production & research environments</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveTab('experience')}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    View All ({experiences.length})
                  </Button>
                </CardHeader>
                <CardContent>
                  {experiences.slice(0, 1).map((exp) => (
                    <div
                      key={exp.id}
                      className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/30 transition-all space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-app-text">{exp.role}</h4>
                            <Badge variant="brand" size="sm">
                              {exp.type}
                            </Badge>
                          </div>
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                            {exp.company} <span className="text-app-muted font-normal">· {exp.location}</span>
                          </p>
                        </div>
                        <span className="text-xs font-mono font-medium text-app-muted bg-app-card px-2.5 py-1 rounded-md border border-app-border/60 self-start sm:self-auto">
                          {exp.duration}
                        </span>
                      </div>

                      <ul className="space-y-1.5 text-xs text-app-muted list-disc list-inside leading-relaxed">
                        {exp.responsibilities.slice(0, 2).map((resp, idx) => (
                          <li key={idx} className="pl-1">
                            {resp}
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {exp.technologies.map((tech, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-app-card text-app-muted border border-app-border"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Mastered Skills Snapshot */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                      <Code2 className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">Top Mastered Skills</CardTitle>
                      <p className="text-xs text-app-muted">Verified competencies evaluated by benchmark tests</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveTab('skills')}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    All Skills ({skills.length})
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {skills
                      .filter((s) => s.proficiency >= 4)
                      .slice(0, 6)
                      .map((skill) => (
                        <div
                          key={skill.id}
                          className="p-3 rounded-xl bg-app-bg/50 border border-app-border flex items-center justify-between"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-app-text block truncate">
                              {skill.name}
                            </span>
                            <span className="text-[10px] text-app-muted">{skill.level}</span>
                          </div>
                          {skill.verified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                          )}
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB 2: PERSONAL INFORMATION (includes DOB, contact & edit) */}
          {activeTab === 'personal' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Personal Information</CardTitle>
                    <p className="text-xs text-app-muted">Contact details, verified identity, date of birth, and links</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditProfileModalTab('personal');
                    setEditModalOpen(true);
                  }}
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Full Legal Name</span>
                    <p className="text-xs font-bold text-app-text truncate">{effectiveName}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Email Address</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span className="truncate">{effectiveEmail}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Phone Number</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.phone || '+91 98765 43210'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Location / Base</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.location || 'Bengaluru, Karnataka, India'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Date of Birth</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.dob || '2004-04-18'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Portfolio Link</span>
                    <a
                      href={personalInfo.portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 truncate"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span className="truncate">{personalInfo.portfolio}</span>
                      <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                    </a>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-app-bg/40 border border-app-border space-y-2">
                  <span className="text-[11px] font-bold uppercase text-app-muted tracking-wider block">
                    Bio & Summary
                  </span>
                  <p className="text-xs text-app-text/90 leading-relaxed">
                    {personalInfo.bio}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 3: EDUCATION (Edit / Delete / Add functionality) */}
          {activeTab === 'education' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Education & Academics</CardTitle>
                    <p className="text-xs text-app-muted">University credentials, graduation timeline, and academic standing</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenAddEdu}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Education
                  </Button>
                  <Badge variant="brand" size="sm">
                    CGPA {education.cgpa} / {education.maxCgpa}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Academic Timeline with Edit & Delete */}
                <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-app-border">
                  {education.history.map((item) => (
                    <div key={item.id} className="relative group">
                      <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-app-card group-hover:scale-125 transition-transform" />
                      <div className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/30 transition-colors space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-app-text">{item.institution}</h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                              {item.duration}
                            </span>
                            <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleOpenEditEdu(item)}
                                className="p-1 rounded-md text-app-muted hover:text-emerald-400 hover:bg-app-card transition-colors"
                                title="Edit Education Details"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteEducationHistory(item.id)}
                                className="p-1 rounded-md text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="Delete Education"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-app-muted font-medium">{item.degree}</p>

                        <div className="pt-0.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            Score: {item.score}
                          </span>
                        </div>

                        {item.details && (
                          <p className="text-xs text-app-muted leading-relaxed pt-1">
                            {item.details}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Relevant Coursework (with Add and Delete) */}
                <div className="pt-3 border-t border-app-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-app-muted tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> Coursework & Focus Areas
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCourseworkInput(!showCourseworkInput)}
                      className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Coursework
                    </button>
                  </div>

                  {showCourseworkInput && (
                    <form onSubmit={handleAddCourseworkSubmit} className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="e.g. Distributed Systems, Neural Networks"
                        value={newCourseworkInput}
                        onChange={(e) => setNewCourseworkInput(e.target.value)}
                        className="flex-1 bg-app-bg border border-app-border rounded-lg px-3 py-1.5 text-xs text-app-text focus:outline-none focus:border-emerald-500"
                        autoFocus
                      />
                      <Button type="submit" variant="primary" size="sm">
                        Add
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCourseworkInput(false)}
                      >
                        Cancel
                      </Button>
                    </form>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {education.coursework.map((course) => (
                      <span
                        key={course}
                        className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-app-bg text-app-text border border-app-border hover:border-emerald-500/30 transition-colors"
                      >
                        <span>{course}</span>
                        <button
                          type="button"
                          onClick={() => removeCoursework(course)}
                          className="text-app-muted hover:text-rose-400 p-0.5 rounded transition-colors"
                          title="Remove coursework"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 4: SKILLS & TECH STACK (with Delete option on every skill) */}
          {activeTab === 'skills' && (
            <Card>
              <CardHeader className="space-y-3 pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                      <Code2 className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">Skills & Stack</CardTitle>
                      <p className="text-xs text-app-muted">Validated competencies, programming languages, and proficiency levels</p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddSkillModal(true)}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Skill
                  </Button>
                </div>

                {/* Search & Category Filter Bar */}
                <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                  <div className="relative w-full sm:w-60">
                    <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-app-muted" />
                    <input
                      type="text"
                      placeholder="Search skills..."
                      value={skillSearchQuery}
                      onChange={(e) => setSkillSearchQuery(e.target.value)}
                      className="w-full bg-app-bg border border-app-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-app-text placeholder-app-muted/60 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                    {skillCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedSkillCategory(cat)}
                        className={cn(
                          'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                          selectedSkillCategory === cat
                            ? 'bg-emerald-500 text-white'
                            : 'bg-app-bg text-app-muted hover:text-app-text border border-app-border'
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredSkills.map((skill) => (
                    <div
                      key={skill.id}
                      className="group p-3.5 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/40 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-app-text truncate">{skill.name}</span>
                          {skill.verified && (
                            <span title="Verified competency" className="flex-shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            variant={skill.level === 'Mastery' ? 'brand' : skill.level === 'Advanced' ? 'success' : 'secondary'}
                            size="sm"
                          >
                            {skill.level}
                          </Badge>
                          {/* Option to Delete Skill */}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill.id)}
                            className="p-1 rounded text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete Skill"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-app-muted">
                        <span className="text-[10px] uppercase font-bold tracking-wider">{skill.category}</span>
                        {/* 5-dot proficiency rating */}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((dot) => (
                            <div
                              key={dot}
                              className={cn(
                                'w-2 h-2 rounded-full transition-colors',
                                dot <= skill.proficiency
                                  ? 'bg-emerald-500'
                                  : 'bg-app-border'
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 5: EXPERIENCE (with Add / Edit / Delete) */}
          {activeTab === 'experience' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Work & Internship Experience</CardTitle>
                    <p className="text-xs text-app-muted">Professional roles, research fellowships, and engineering outcomes</p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenAddExp}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Experience
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="group p-4 sm:p-5 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/30 transition-all space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-app-text">{exp.role}</h4>
                          <Badge variant="brand" size="sm">
                            {exp.type}
                          </Badge>
                        </div>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                          {exp.company} <span className="text-app-muted font-normal">· {exp.location}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <span className="text-xs font-mono font-medium text-app-muted bg-app-card px-2.5 py-1 rounded-md border border-app-border/60">
                          {exp.duration}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenEditExp(exp)}
                          className="p-1 rounded-md text-app-muted hover:text-emerald-400 hover:bg-app-card transition-colors"
                          title="Edit Experience"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteExperience(exp.id)}
                          className="p-1 rounded-md text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete Experience"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-xs text-app-muted/90 list-disc list-inside leading-relaxed">
                      {exp.responsibilities.map((resp, idx) => (
                        <li key={idx} className="pl-1">
                          {resp}
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {exp.technologies.map((tech, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-app-card text-app-muted border border-app-border"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* TAB 6: PROJECTS (with Add / Edit / Delete) */}
          {activeTab === 'projects' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                    <Terminal className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Software Projects</CardTitle>
                    <p className="text-xs text-app-muted">Full-stack software systems, open source repos, and live demos</p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenAddProj}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Project
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="group p-4 sm:p-5 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/40 transition-all space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-app-text">{proj.title}</h4>
                          {proj.featured && (
                            <Badge variant="warning" size="sm">
                              Featured
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {proj.github && (
                            <a
                              href={proj.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-app-card hover:bg-app-hover text-app-text border border-app-border transition-colors"
                            >
                              <Github className="w-3.5 h-3.5" />
                              <span>Source</span>
                            </a>
                          )}
                          {proj.demo && (
                            <a
                              href={proj.demo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Live Demo</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenEditProj(proj)}
                            className="p-1.5 rounded-lg text-app-muted hover:text-emerald-400 hover:bg-app-card transition-colors"
                            title="Edit Project"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProject(proj.id)}
                            className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete Project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-app-muted leading-relaxed">
                        {proj.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-app-border/50">
                        <div className="flex flex-wrap gap-1.5">
                          {proj.technologies.map((tech, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-app-card text-app-text border border-app-border"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>

                        {proj.stars && (
                          <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400" />
                            {proj.stars} stars
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 7: CERTIFICATIONS & HONORS (with Add / Edit / Delete) */}
          {activeTab === 'certifications' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Certifications & Honors</CardTitle>
                    <p className="text-xs text-app-muted">Accredited industry certifications, hackathon victories, and competitive rankings</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenAddCert}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Cert
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleOpenAddAch}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Honor
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Certifications Grid */}
                <div className="space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-app-muted">Industry Certifications</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="group p-3.5 rounded-xl bg-app-bg/50 border border-app-border hover:border-emerald-500/30 transition-all space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-app-text leading-snug">{cert.name}</h4>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCert(cert)}
                              className="p-1 rounded text-app-muted hover:text-emerald-400 hover:bg-app-card transition-colors"
                              title="Edit Certification"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCertification(cert.id)}
                              className="p-1 rounded text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Delete Certification"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <p className="text-[11px] text-app-muted">{cert.issuer} · {cert.issueDate}</p>

                        <div className="flex items-center justify-between pt-1 border-t border-app-border/40 text-[10px]">
                          <span className="font-mono text-app-muted">{cert.credentialId}</span>
                          {cert.verifyUrl && (
                            <a
                              href={cert.verifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5 font-semibold"
                            >
                              Verify <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Achievements List */}
                <div className="space-y-3 pt-3 border-t border-app-border">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-app-muted">Honors & Competitions</span>
                  <div className="space-y-2.5">
                    {achievements.map((ach) => (
                      <div
                        key={ach.id}
                        className="group p-3.5 rounded-xl bg-app-bg/40 border border-app-border flex items-start gap-3"
                      >
                        <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400/40" />
                        </div>
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <h5 className="text-xs font-bold text-app-text">{ach.title}</h5>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-app-muted">{ach.year}</span>
                              <button
                                type="button"
                                onClick={() => handleOpenEditAch(ach)}
                                className="p-1 rounded text-app-muted hover:text-emerald-400 hover:bg-app-card transition-colors"
                                title="Edit Honor"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteAchievement(ach.id)}
                                className="p-1 rounded text-app-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="Delete Honor"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{ach.organization}</p>
                          <p className="text-xs text-app-muted leading-relaxed pt-0.5">{ach.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 8: CAREER TARGETS (Properly modified to edit Career Targets data) */}
          {activeTab === 'preferences' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm">Career & Placement Targets</CardTitle>
                    <p className="text-xs text-app-muted">Target job roles, locations, compensation brackets, and availability</p>
                  </div>
                </div>
                {/* Opens directly to the Career Targets tab in EditProfileModal */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditProfileModalTab('career');
                    setEditModalOpen(true);
                  }}
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                >
                  Edit Targets
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Target Job Roles</span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {careerPreferences.targetRoles.map((role, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Expected Salary / CTC Bracket</span>
                    <p className="text-xs font-bold text-app-text font-mono">
                      {careerPreferences.expectedCtc}
                    </p>
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">Top Tier Tech Placement Bracket</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Preferred Locations</span>
                    <div className="flex flex-wrap gap-1.5">
                      {careerPreferences.preferredLocations.map((loc, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-xs font-medium bg-app-card text-app-text border border-app-border"
                        >
                          {loc}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Work Mode</span>
                    <p className="text-xs font-semibold text-app-text">{careerPreferences.workMode}</p>
                    {careerPreferences.relocation && (
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">Open to Relocation</span>
                    )}
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-app-muted tracking-wider">Immediate Availability & Batch</span>
                    <p className="text-xs font-semibold text-app-text">{careerPreferences.availability}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: STICKY PROFILE INSIGHTS (Span 4 on desktop) */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* 1. Profile Strength Gauge */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Profile Strength</CardTitle>
                <Badge variant="brand" size="sm">
                  All-Star
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                {/* Circular Percentage Ring */}
                <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-app-border"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-emerald-700 dark:text-emerald-400 transition-all duration-500 ease-out"
                      strokeDasharray={`${profileStrength}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-app-text">
                    {profileStrength}%
                  </span>
                </div>

                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-xs font-bold text-app-text">High Visibility</h4>
                  <p className="text-[11px] text-app-muted leading-relaxed">
                    Qualified for campus placement drives and recruiter scans.
                  </p>
                </div>
              </div>

              {/* Optimization Checklist */}
              <div className="pt-3 border-t border-app-border space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-app-muted">
                  Optimization Checklist
                </span>
                <div className="space-y-1.5">
                  {insights.missingItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="w-full flex items-center justify-between text-xs p-2 rounded-lg bg-app-bg hover:bg-app-hover border border-app-border text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.completed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 flex-shrink-0" />
                        )}
                        <span
                          className={cn(
                            'text-[11px] truncate',
                            item.completed ? 'text-app-muted line-through' : 'text-app-text font-medium'
                          )}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded flex-shrink-0 ml-2',
                          item.completed
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        )}
                      >
                        {item.impact}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. AI Placement Insights */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-emerald-500 text-white flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <CardTitle className="text-xs uppercase tracking-wider">AI Placement Insights</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {aiAppliedToast && (
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-semibold border border-emerald-500/30 text-center animate-in fade-in">
                  {aiAppliedToast}
                </div>
              )}
              {insights.aiSuggestions.map((suggestion, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-app-bg border border-app-border text-xs text-app-text space-y-2"
                >
                  <p className="flex items-start gap-1.5 leading-relaxed">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{suggestion}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => handleApplyAiSuggestion(suggestion)}
                    className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkle className="w-3 h-3" /> Apply to Profile
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 3. Resume & Documents Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Verified Resume</CardTitle>
                <Badge variant="success" size="sm">
                  ATS Score {resume.atsScore}/100
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="p-3 rounded-xl bg-app-bg border border-app-border flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-bold text-app-text truncate">{resume.fileName}</p>
                  <p className="text-[10px] text-app-muted">
                    {resume.fileSize} · Updated {resume.uploadedAt}
                  </p>
                  <span className="inline-block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    ✓ {resume.parsedSkills} technical skills parsed
                  </span>
                </div>
              </div>

              {uploadMessage && (
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold border border-emerald-500/20 text-center animate-in fade-in">
                  {uploadMessage}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadResume}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  Download
                </Button>

                <label className="inline-flex items-center justify-center font-semibold rounded-xl text-xs px-3 py-1.5 gap-1.5 bg-app-card hover:bg-app-hover text-app-text border border-app-border cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    className="hidden"
                    onChange={handleSimulateResumeUpload}
                  />
                </label>
              </div>
            </CardContent>
          </Card>

          {/* 4. Recruiter Engagement Analytics */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Recruiter Activity This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-app-bg border border-app-border">
                  <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">48</span>
                  <p className="text-[10px] text-app-muted font-medium mt-0.5">Profile Views</p>
                </div>
                <div className="p-2.5 rounded-xl bg-app-bg border border-app-border">
                  <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">12</span>
                  <p className="text-[10px] text-app-muted font-medium mt-0.5">Search Inclusions</p>
                </div>
                <div className="p-2.5 rounded-xl bg-app-bg border border-app-border">
                  <span className="text-base font-bold text-amber-700 dark:text-amber-400">3</span>
                  <p className="text-[10px] text-app-muted font-medium mt-0.5">Direct Shortlists</p>
                </div>
                <div className="p-2.5 rounded-xl bg-app-bg border border-app-border">
                  <span className="text-base font-bold text-purple-primary">92%</span>
                  <p className="text-[10px] text-app-muted font-medium mt-0.5">ATS Match Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* =========================================================================
          5. MODALS FOR ALL CRUD SECTIONS
          ========================================================================= */}

      {/* Main Profile & Career Target Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialTab={editProfileModalTab}
      />

      {/* Education Add/Edit Modal */}
      {eduModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setEduModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">
                {editingEdu ? 'Edit Education Entry' : 'Add Education Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setEduModalOpen(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdu} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-app-muted font-medium mb-1">Institution / School Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. National Institute of Technology"
                  value={eduForm.institution}
                  onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Degree / Qualification</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech in Computer Science and Engineering"
                  value={eduForm.degree}
                  onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Duration / Years</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2022 - 2026"
                    value={eduForm.duration}
                    onChange={(e) => setEduForm({ ...eduForm, duration: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Score / Percentage / CGPA</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 8.92 CGPA or 95.4%"
                    value={eduForm.score}
                    onChange={(e) => setEduForm({ ...eduForm, score: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Honors / Academic Focus / Highlights</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Dean's Honor List, Specialization in Distributed Systems"
                  value={eduForm.details}
                  onChange={(e) => setEduForm({ ...eduForm, details: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEduModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingEdu ? 'Save Changes' : 'Add Education'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Experience Add/Edit Modal */}
      {expModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setExpModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">
                {editingExp ? 'Edit Experience' : 'Add Experience'}
              </h3>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveExp} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-app-muted font-medium mb-1">Role / Job Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Software Engineering Intern"
                    value={expForm.role}
                    onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-app-muted font-medium mb-1">Company / Organization</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Razorpay Tech Labs"
                    value={expForm.company}
                    onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Type</label>
                  <select
                    value={expForm.type}
                    onChange={(e) => setExpForm({ ...expForm, type: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Internship">Internship</option>
                    <option value="Full-Time">Full-Time</option>
                    <option value="Research">Research</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Duration</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. May 2025 - Aug 2025"
                    value={expForm.duration}
                    onChange={(e) => setExpForm({ ...expForm, duration: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru (Hybrid)"
                    value={expForm.location}
                    onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Responsibilities (One bullet per line)</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Architected high-throughput payment retries utilizing Redis&#10;Collaborated in daily design reviews and CI/CD automation"
                  value={expForm.responsibilities}
                  onChange={(e) => setExpForm({ ...expForm, responsibilities: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Technologies Used (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Node.js, Redis, Kafka, PostgreSQL, Docker"
                  value={expForm.technologies}
                  onChange={(e) => setExpForm({ ...expForm, technologies: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingExp ? 'Save Experience' : 'Add Experience'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Add/Edit Modal */}
      {projModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setProjModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">
                {editingProj ? 'Edit Project' : 'Add Project'}
              </h3>
              <button
                type="button"
                onClick={() => setProjModalOpen(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProj} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-app-muted font-medium mb-1">Project Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DistriCache — High-Throughput In-Memory Cache"
                  value={projForm.title}
                  onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Description / Architecture</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Distributed key-value store with consistent hashing and sub-millisecond p99 latency benchmarks."
                  value={projForm.description}
                  onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Technologies Used (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. C++, gRPC, Docker, Linux Systems, Redis"
                  value={projForm.technologies}
                  onChange={(e) => setProjForm({ ...projForm, technologies: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-app-muted font-medium mb-1">GitHub Repo URL</label>
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={projForm.github}
                    onChange={(e) => setProjForm({ ...projForm, github: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Live Demo URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projForm.demo}
                    onChange={(e) => setProjForm({ ...projForm, demo: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="projFeatured"
                    checked={projForm.featured}
                    onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-700 dark:text-emerald-400 focus:ring-emerald-500 border-app-border bg-app-bg"
                  />
                  <label htmlFor="projFeatured" className="text-xs text-app-text font-medium cursor-pointer">
                    Feature on Profile Overview
                  </label>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="text-app-muted font-medium">Stars:</label>
                  <input
                    type="number"
                    min="0"
                    value={projForm.stars}
                    onChange={(e) => setProjForm({ ...projForm, stars: Number(e.target.value) })}
                    className="w-16 bg-app-bg border border-app-border rounded-lg px-2 py-1 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setProjModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingProj ? 'Save Project' : 'Add Project'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certification Add/Edit Modal */}
      {certModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setCertModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">
                {editingCert ? 'Edit Certification' : 'Add Certification'}
              </h3>
              <button
                type="button"
                onClick={() => setCertModalOpen(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCert} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-app-muted font-medium mb-1">Certification Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS Certified Cloud Practitioner"
                  value={certForm.name}
                  onChange={(e) => setCertForm({ ...certForm, name: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Issuing Authority / Organization</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amazon Web Services (AWS)"
                  value={certForm.issuer}
                  onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Issue Date</label>
                  <input
                    type="text"
                    placeholder="e.g. October 2024"
                    value={certForm.issueDate}
                    onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Credential ID</label>
                  <input
                    type="text"
                    placeholder="e.g. AWS-CCP-948201"
                    value={certForm.credentialId}
                    onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Verification URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={certForm.verifyUrl}
                  onChange={(e) => setCertForm({ ...certForm, verifyUrl: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCertModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingCert ? 'Save Certification' : 'Add Certification'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Achievement Add/Edit Modal */}
      {achModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setAchModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">
                {editingAch ? 'Edit Honor & Competition' : 'Add Honor / Award'}
              </h3>
              <button
                type="button"
                onClick={() => setAchModalOpen(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAch} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-app-muted font-medium mb-1">Honor / Award Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Winner — Smart India Hackathon (SIH 2024)"
                  value={achForm.title}
                  onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Organization / Event</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ministry of Education"
                    value={achForm.organization}
                    onChange={(e) => setAchForm({ ...achForm, organization: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Year</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2024"
                    value={achForm.year}
                    onChange={(e) => setAchForm({ ...achForm, year: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Secured 1st Place nationally in EdTech category out of 1,200+ teams."
                  value={achForm.description}
                  onChange={(e) => setAchForm({ ...achForm, description: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAchModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingAch ? 'Save Honor' : 'Add Honor'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Skill Modal */}
      {showAddSkillModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowAddSkillModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-app-card border border-app-border shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h3 className="text-sm font-bold text-app-text">Add Skill to Profile</h3>
              <button
                type="button"
                onClick={() => setShowAddSkillModal(false)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSkillSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-app-text">Skill Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Docker, TypeScript, System Design"
                  value={newSkillForm.name}
                  onChange={(e) => setNewSkillForm({ ...newSkillForm, name: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Category</label>
                  <select
                    value={newSkillForm.category}
                    onChange={(e) => setNewSkillForm({ ...newSkillForm, category: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Languages">Languages</option>
                    <option value="Frontend">Frontend</option>
                    <option value="Backend">Backend</option>
                    <option value="DevOps & Cloud">DevOps & Cloud</option>
                    <option value="Core CS">Core CS</option>
                    <option value="Soft Skills">Soft Skills</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Proficiency</label>
                  <select
                    value={newSkillForm.level}
                    onChange={(e) => {
                      const lvl = e.target.value;
                      const prof = lvl === 'Mastery' ? 5 : lvl === 'Advanced' ? 4 : 3;
                      setNewSkillForm({ ...newSkillForm, level: lvl, proficiency: prof });
                    }}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-xs text-app-text focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Mastery">Mastery (5/5)</option>
                    <option value="Advanced">Advanced (4/5)</option>
                    <option value="Intermediate">Intermediate (3/5)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-app-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddSkillModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add to Profile
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentProfilePage;
