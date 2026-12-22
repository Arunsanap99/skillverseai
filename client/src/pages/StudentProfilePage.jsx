import { ProfileResume } from '../components/profile/ProfileResume';
import React, { useState, useMemo, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Code2,
  Award,
  FileText,
  Lock,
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
  const uid = useAuthStore(state => state.user?.uid || state.user?.id);
  return <StudentProfile key={uid || 'guest'} />;
};

const StudentProfile = () => {
  const {
    personalInfo,
    education,
    skills,
    experiences,
    projects,
    certifications,
    achievements,
    careerPreferences,
    ownerId, saveStatus,
    profileStrength,
    isEditModalOpen,
    setEditModalOpen,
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
  const effectiveName = personalInfo.fullName || authUser?.displayName || authUser?.name || 'Student User';
  const effectiveEmail = personalInfo.email || authUser?.email || '';
  const effectiveAvatar = authUser?.photoURL || personalInfo.avatarUrl;

  // Active section tab: 'overview' | 'academics' | 'skills' | 'experience' | 'projects' | 'certifications' | 'achievements' | 'preferences'
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    registerScreenDataProvider('student_profile', () => ({
      activeTab,
      name: personalInfo?.fullName || authUser?.displayName || '',
      skillsCount: Array.isArray(skills) ? skills.length : 0,
      projectsCount: Array.isArray(projects) ? projects.length : 0,
      profileStrength: profileStrength,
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
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedSkillCategory, setSelectedSkillCategory] = useState('All');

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

  const handleCopyPortfolio = async () => {
    if (!personalInfo.portfolio) {
      setEditProfileModalTab('links');
      setEditModalOpen(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(personalInfo.portfolio);
    } catch {
      window.prompt('Copy your portfolio URL', personalInfo.portfolio);
      return;
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadResume = () => {
    const content = `SKILLVERSE AI — STUDENT PROFILE & RESUME
============================================================
Full Name: ${effectiveName}
Email: ${effectiveEmail} | Phone: ${personalInfo.phone || 'Available on request'}
Location: ${personalInfo.location || 'Not provided'}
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
    <div className="space-y-4 sm:space-y-5 pb-16 animate-in fade-in duration-200 max-w-6xl mx-auto px-1 sm:px-2">
      {/* =========================================================================
          1. COMPACT HERO PROFILE HEADER
          ========================================================================= */}
      <div className="rounded-2xl border border-app-border bg-app-card px-4 py-5 sm:px-6 sm:py-5 shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          {/* Left: Circular Avatar + Identity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 min-w-0">
            <div className="flex items-center gap-3.5 sm:block flex-shrink-0">
              <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                <UserAvatar
                  name={effectiveName}
                  src={effectiveAvatar}
                  className="w-16 h-16 sm:w-[78px] sm:h-[78px] rounded-full border-2 border-app-card ring-2 ring-indigo-500/60 text-xl sm:text-2xl font-bold shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    setEditProfileModalTab('personal');
                    setEditModalOpen(true);
                  }}
                  className="whitespace-nowrap rounded-full border border-app-border bg-app-card px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-app-muted hover:border-indigo-400/60 hover:text-app-text transition-colors cursor-pointer"
                >
                  + Add photo
                </button>
              </div>

              {/* Mobile-only name beside avatar to prevent dead horizontal space */}
              <div className="min-w-0 sm:hidden space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h1 className="text-lg font-bold text-app-text tracking-tight truncate">
                    {effectiveName}
                  </h1>
                  {personalInfo.verifiedStudent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-3 h-3" /> Verified
                    </span>
                  )}
                </div>
                {personalInfo.headline && (
                  <p className="text-xs text-app-muted font-medium line-clamp-2">
                    {personalInfo.headline}
                  </p>
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-2 sm:space-y-1.5 w-full">
              <div className="hidden sm:flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-app-text tracking-tight truncate">
                  {effectiveName}
                </h1>
                {personalInfo.verifiedStudent && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                )}
                {education.graduationYear && <Badge variant="brand" size="sm">Class of {education.graduationYear}</Badge>}
                {education.cgpa !== '' && <Badge variant="secondary" size="sm">CGPA {education.cgpa} / 10</Badge>}
              </div>

              {(education.graduationYear || education.cgpa !== '') && (
                <div className="flex sm:hidden flex-wrap items-center gap-1.5">
                  {education.graduationYear && <Badge variant="brand" size="sm">Class of {education.graduationYear}</Badge>}
                  {education.cgpa !== '' && <Badge variant="secondary" size="sm">CGPA {education.cgpa} / 10</Badge>}
                </div>
              )}

              {personalInfo.headline && (
                <p className="hidden sm:block text-xs text-app-muted font-medium max-w-2xl truncate">
                  {personalInfo.headline}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-app-muted">
                {education.college ? (
                  <span className="inline-flex items-center gap-1 font-medium text-app-text/90">
                    <Building className="w-3.5 h-3.5 text-purple-primary shrink-0" />
                    <span>{education.college}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileModalTab('academics');
                      setEditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 hover:text-purple-primary transition-colors cursor-pointer"
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>Add college</span>
                  </button>
                )}
                <span aria-hidden="true" className="hidden sm:inline text-app-border">•</span>
                {education.degree || education.specialization ? (
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-purple-primary shrink-0" />
                    <span>{[education.degree, education.specialization].filter(Boolean).join(' · ')}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileModalTab('academics');
                      setEditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 hover:text-purple-primary transition-colors cursor-pointer"
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>Add degree</span>
                  </button>
                )}
                {personalInfo.location && (
                  <>
                    <span aria-hidden="true" className="hidden sm:inline text-app-border">•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-purple-primary shrink-0" />
                      <span>{personalInfo.location}</span>
                    </span>
                  </>
                )}
              </div>

              {/* Inline quick-add link pills (full-width wrapping row on mobile) */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {personalInfo.portfolio ? (
                  <a
                    href={personalInfo.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/70 px-2.5 py-1 text-[11px] font-medium text-app-text hover:border-indigo-400/60 transition-colors"
                  >
                    <Globe className="w-3 h-3 text-purple-primary" /> Portfolio
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileModalTab('links');
                      setEditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/50 px-2.5 py-1 text-[11px] font-medium text-app-muted hover:border-indigo-400/60 hover:text-app-text transition-colors cursor-pointer"
                  >
                    + Add Portfolio
                  </button>
                )}
                {personalInfo.github ? (
                  <a
                    href={personalInfo.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/70 px-2.5 py-1 text-[11px] font-medium text-app-text hover:border-indigo-400/60 transition-colors"
                  >
                    <Github className="w-3 h-3 text-purple-primary" /> GitHub
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileModalTab('links');
                      setEditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/50 px-2.5 py-1 text-[11px] font-medium text-app-muted hover:border-indigo-400/60 hover:text-app-text transition-colors cursor-pointer"
                  >
                    + Add GitHub
                  </button>
                )}
                {personalInfo.linkedin ? (
                  <a
                    href={personalInfo.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/70 px-2.5 py-1 text-[11px] font-medium text-app-text hover:border-indigo-400/60 transition-colors"
                  >
                    <Linkedin className="w-3 h-3 text-purple-primary" /> LinkedIn
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileModalTab('links');
                      setEditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-app-border bg-app-input/50 px-2.5 py-1 text-[11px] font-medium text-app-muted hover:border-indigo-400/60 hover:text-app-text transition-colors cursor-pointer"
                  >
                    + Add LinkedIn
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Action Buttons (balanced 2+1 full-width grid on mobile) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto pt-2 border-t border-app-border lg:border-t-0 lg:pt-0">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto justify-center"
              onClick={handleCopyPortfolio}
              leftIcon={copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
            >
              {copiedLink ? 'Copied!' : personalInfo.portfolio ? 'Copy portfolio' : 'Add portfolio'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto justify-center"
              onClick={handleDownloadResume}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export profile
            </Button>

            <Button
              variant="primary"
              size="sm"
              className="col-span-2 sm:col-span-1 w-full sm:w-auto justify-center"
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

        {personalInfo.bio && (
          <p className="mt-4 pt-3.5 border-t border-app-border text-xs sm:text-[13px] text-app-muted leading-relaxed max-w-3xl">
            {personalInfo.bio}
          </p>
        )}
      </div>

      {/* =========================================================================
          2. SUMMARY KPI STRIP (CIRCULAR PROGRESS RING + ACTIONABLE CARDS)
          ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Profile summary">
        {/* Profile Completeness Ring Card */}
        <button
          type="button"
          onClick={() => {
            setEditProfileModalTab('personal');
            setEditModalOpen(true);
          }}
          className="group flex items-center gap-3.5 rounded-2xl border border-app-border bg-app-card px-4 py-3.5 text-left transition-colors hover:border-indigo-400/60 cursor-pointer"
        >
          <div className="relative size-14 shrink-0">
            <svg className="size-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="23" fill="none" stroke="currentColor" strokeWidth="5" className="text-app-input" />
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                stroke="#6366f1"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 23}
                strokeDashoffset={2 * Math.PI * 23 * (1 - Math.min(100, Math.max(0, profileStrength)) / 100)}
                className="transition-all duration-300"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-medium text-app-muted">Profile completeness</span>
            <strong className="block text-base font-bold text-app-text tabular-nums leading-snug">
              {profileStrength}% Complete
            </strong>
            <span className="block text-[11px] text-app-muted truncate">
              {profileStrength < 100 ? 'Unlock job matches' : 'Profile ready'}
            </span>
          </div>
        </button>

        {[
          {
            title: 'Skills',
            value: skills.length,
            Icon: Code2,
            tab: 'skills',
            cta: skills.length ? 'Manage skills' : '+ Add skill',
            onAction: () => {
              setActiveTab('skills');
              if (!skills.length) setShowAddSkillModal(true);
            },
          },
          {
            title: 'Projects',
            value: projects.length,
            Icon: Terminal,
            tab: 'projects',
            cta: projects.length ? 'View projects' : '+ Add project',
            onAction: () => {
              setActiveTab('projects');
              if (!projects.length) handleOpenAddProj();
            },
          },
          {
            title: 'Career targets',
            value: careerPreferences.targetRoles.length,
            Icon: Target,
            tab: 'preferences',
            cta: careerPreferences.targetRoles.length ? 'Edit targets' : '+ Set target',
            onAction: () => {
              setActiveTab('preferences');
              if (!careerPreferences.targetRoles.length) {
                setEditProfileModalTab('career');
                setEditModalOpen(true);
              }
            },
          },
        ].map(({ title, value, Icon, tab, cta, onAction }) => (
          <div
            key={title}
            className={cn(
              'flex flex-col justify-between gap-2.5 rounded-2xl border bg-app-card px-4 py-3.5 transition-colors',
              activeTab === tab ? 'border-indigo-400/70' : 'border-app-border hover:border-indigo-400/50'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-purple-primary">
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <strong className="block text-xl font-bold text-app-text tabular-nums leading-none">{value}</strong>
                <span className="block text-[11px] text-app-muted mt-1 truncate">{title}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onAction}
              className="self-start rounded-md border border-app-border bg-app-input/60 px-2.5 py-1 text-[11px] font-medium text-app-text hover:border-indigo-400/60 hover:bg-app-hover transition-colors cursor-pointer"
            >
              {cta}
            </button>
          </div>
        ))}
      </section>

      {/* =========================================================================
          3. CLEAN HORIZONTAL NAVIGATION TABS BAR
          ========================================================================= */}
      <nav aria-label="Profile sections" className="overflow-x-auto border-b border-app-border pb-2.5">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] whitespace-nowrap transition-colors cursor-pointer select-none',
                  isActive
                    ? 'bg-app-hover border border-app-border text-app-text font-semibold'
                    : 'border border-transparent text-app-muted font-medium hover:text-app-text hover:bg-app-hover/50'
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={cn('text-xs tabular-nums', isActive ? 'text-purple-primary' : 'text-app-muted')}>
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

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
              <Card className="rounded-2xl">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold">Featured Projects</CardTitle>
                    <p className="text-xs text-app-muted mt-0.5 truncate">Key systems engineered for scale and real-world usage</p>
                  </div>
                  {projects.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('projects')}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      View All ({projects.length})
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleOpenAddProj}
                      leftIcon={<Plus className="w-3 h-3" />}
                    >
                      Add
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {!projects.length ? (
                    <div className="flex items-start gap-3.5 rounded-xl border border-app-border/70 bg-app-bg/50 p-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-purple-primary">
                        <Terminal className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-app-text">No projects yet</p>
                        <p className="mt-0.5 text-xs text-app-muted leading-relaxed">
                          Showcase your best builds, GitHub repos, or live demos to strengthen your profile.
                        </p>
                        <Button
                          variant="primary"
                          size="xs"
                          className="mt-3"
                          onClick={handleOpenAddProj}
                          leftIcon={<Plus className="w-3 h-3" />}
                        >
                          Add your first project
                        </Button>
                      </div>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {projects.slice(0, 2).map((proj) => (
                      <div
                        key={proj.id}
                        className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/50 transition-all flex flex-col justify-between space-y-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-bold text-app-text leading-snug">{proj.title}</h4>
                            <span className="text-[11px] tabular-nums text-amber-700 dark:text-amber-400 flex items-center gap-1 flex-shrink-0">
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
                                className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-app-card text-app-muted border border-app-border"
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
                  )}
                </CardContent>
              </Card>

              {/* Recent Industry Experience Snapshot */}
              <Card className="rounded-2xl">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold">Recent Experience</CardTitle>
                    <p className="text-xs text-app-muted mt-0.5 truncate">Execution in production & research environments</p>
                  </div>
                  {experiences.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('experience')}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      View All ({experiences.length})
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleOpenAddExp}
                      leftIcon={<Plus className="w-3 h-3" />}
                    >
                      Add
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {!experiences.length ? (
                    <div className="flex items-start gap-3.5 rounded-xl border border-app-border/70 bg-app-bg/50 p-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-purple-primary">
                        <Briefcase className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-app-text">No experience added</p>
                        <p className="mt-0.5 text-xs text-app-muted leading-relaxed">
                          Add internships, freelance work, or research roles you have completed.
                        </p>
                        <Button
                          variant="outline"
                          size="xs"
                          className="mt-3"
                          onClick={handleOpenAddExp}
                          leftIcon={<Plus className="w-3 h-3" />}
                        >
                          Add experience
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  {experiences.slice(0, 1).map((exp) => (
                    <div
                      key={exp.id}
                      className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/40 transition-all space-y-3"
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
                        <span className="text-xs tabular-nums font-medium text-app-muted bg-app-card px-2.5 py-1 rounded-md border border-app-border/60 self-start sm:self-auto">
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
                            className="px-2 py-0.5 rounded text-[11px] font-medium bg-app-card text-app-muted border border-app-border"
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
              <Card className="rounded-2xl">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold">Skills</CardTitle>
                    <p className="text-xs text-app-muted mt-0.5 truncate">Languages, frameworks, and tools on your profile</p>
                  </div>
                  {skills.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('skills')}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      All Skills ({skills.length})
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setShowAddSkillModal(true)}
                      leftIcon={<Plus className="w-3 h-3" />}
                    >
                      Add
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {!skills.length ? (
                    <div className="flex items-start gap-3.5 rounded-xl border border-app-border/70 bg-app-bg/50 p-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-purple-primary">
                        <Code2 className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-app-text">No skills listed yet</p>
                        <p className="mt-0.5 text-xs text-app-muted leading-relaxed">
                          Add languages, frameworks, and tools to power role matching and recommendations.
                        </p>
                        <Button
                          variant="outline"
                          size="xs"
                          className="mt-3"
                          onClick={() => setShowAddSkillModal(true)}
                          leftIcon={<Plus className="w-3 h-3" />}
                        >
                          Add a skill
                        </Button>
                      </div>
                    </div>
                  ) : (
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
                            <span className="text-[11px] text-app-muted">{skill.level}</span>
                          </div>
                          {skill.verified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                          )}
                        </div>
                      ))}
                  </div>
                  )}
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
                    <p className="text-xs text-app-muted">Contact details, date of birth and links</p>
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
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Full Legal Name</span>
                    <p className="text-xs font-bold text-app-text truncate">{effectiveName}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Email Address</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span className="truncate">{effectiveEmail}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Phone Number</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.phone || 'Not added'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Location / Base</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.location || 'Not added'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Date of Birth</span>
                    <p className="text-xs font-semibold text-app-text flex items-center gap-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
                      <span>{personalInfo.dob || 'Not added'}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border space-y-1 min-w-0">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Portfolio Link</span>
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
                    {education.cgpa === '' ? 'CGPA not added' : `CGPA ${education.cgpa} / ${education.maxCgpa}`}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Academic Timeline with Edit & Delete */}
                <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-app-border">
                  {education.history.map((item) => (
                    <div key={item.id} className="relative group">
                      <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-app-card group-hover:scale-125 transition-transform" />
                      <div className="p-4 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/40 transition-colors space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-app-text">{item.institution}</h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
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
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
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
                        className="flex-1 bg-app-bg border border-app-border rounded-lg px-3 py-1.5 text-xs text-app-text focus:outline-none focus:border-indigo-500"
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
                        className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-app-bg text-app-text border border-app-border hover:border-indigo-400/40 transition-colors"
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
                      className="w-full bg-app-bg border border-app-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-app-text placeholder-app-muted/60 focus:outline-none focus:border-indigo-500"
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
                            ? 'bg-primary text-white'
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
                      className="group p-3.5 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/50 transition-all space-y-2.5"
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
                        <span className="text-[11px] uppercase font-bold tracking-wider">{skill.category}</span>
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
                    className="group p-4 sm:p-5 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/40 transition-all space-y-3"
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
                        <span className="text-xs tabular-nums font-medium text-app-muted bg-app-card px-2.5 py-1 rounded-md border border-app-border/60">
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
                          className="px-2 py-0.5 rounded text-[11px] font-medium bg-app-card text-app-muted border border-app-border"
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
                      className="group p-4 sm:p-5 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/50 transition-all space-y-3"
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
                              className="px-2 py-0.5 rounded text-[11px] font-semibold bg-app-card text-app-text border border-app-border"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>

                        {proj.stars && (
                          <span className="text-[11px] tabular-nums text-amber-700 dark:text-amber-400 flex items-center gap-1">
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
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">Industry Certifications</span>
                  {certifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-app-bg/40 px-4 py-7 text-center">
                      <div className="mb-2.5 flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-purple-primary">
                        <Award className="size-4" />
                      </div>
                      <p className="text-xs font-medium text-app-text">No certifications added yet</p>
                      <p className="mt-0.5 text-[11px] text-app-muted">Add AWS, Google Cloud, or course credentials to strengthen your profile.</p>
                      <Button variant="outline" size="xs" className="mt-3" onClick={handleOpenAddCert} leftIcon={<Plus className="w-3 h-3" />}>
                        Add Certification
                      </Button>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="group p-3.5 rounded-xl bg-app-bg/50 border border-app-border hover:border-indigo-400/50 transition-colors space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-app-text leading-snug">{cert.name}</h4>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCert(cert)}
                              className="p-1 rounded text-app-muted hover:text-purple-primary hover:bg-app-card transition-colors"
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

                        <div className="flex items-center justify-between pt-1 border-t border-app-border/40 text-[11px]">
                          <span className="tabular-nums text-app-muted">{cert.credentialId}</span>
                          {cert.verifyUrl && (
                            <a
                              href={cert.verifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-purple-primary hover:underline flex items-center gap-0.5 font-semibold"
                            >
                              Verify <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  )}
                </div>

                {/* Achievements List */}
                <div className="space-y-3 pt-4 border-t border-app-border">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">Honors & Competitions</span>
                  {achievements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-app-bg/40 px-4 py-6 text-center">
                      <p className="text-xs font-medium text-app-text">No honors or awards yet</p>
                      <p className="mt-0.5 text-[11px] text-app-muted">Showcase hackathons, coding contests, or academic distinctions.</p>
                      <Button variant="outline" size="xs" className="mt-3" onClick={handleOpenAddAch} leftIcon={<Plus className="w-3 h-3" />}>
                        Add Honor
                      </Button>
                    </div>
                  ) : (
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
                              <span className="text-[11px] tabular-nums text-app-muted">{ach.year}</span>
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
                  )}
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
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Target Job Roles</span>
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
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Expected Salary / CTC Bracket</span>
                    <p className="text-xs font-bold text-app-text tabular-nums">
                      {careerPreferences.expectedCtc}
                    </p>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Top Tier Tech Placement Bracket</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Preferred Locations</span>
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
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Work Mode</span>
                    <p className="text-xs font-semibold text-app-text">{careerPreferences.workMode}</p>
                    {careerPreferences.relocation && (
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Open to Relocation</span>
                    )}
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-app-bg/50 border border-app-border space-y-1.5">
                    <span className="text-[11px] uppercase font-bold text-app-muted tracking-wider">Immediate Availability & Batch</span>
                    <p className="text-xs font-semibold text-app-text">{careerPreferences.availability}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: STICKY PROFILE INSIGHTS (Span 4 on desktop) */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <section className="rounded-2xl border border-app-border bg-app-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.035)] dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-app-text">Profile checklist</h2>
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-full border border-app-border bg-app-input/70 px-2.5 py-0.5 text-[11px] font-medium text-app-muted"
              >
                <Lock className="size-3" />
                {saveStatus}
              </span>
            </div>
            <p className="mt-1 text-xs text-app-muted tabular-nums">{profileStrength}% complete</p>
            <div className="my-3 h-1.5 w-full rounded-full bg-app-input overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, profileStrength))}%` }}
              />
            </div>
            <div className="divide-y divide-app-border/60">
              {[
                ['Contact details', personalInfo.fullName && personalInfo.email && personalInfo.location, 'personal'],
                ['Headline and bio', personalInfo.headline && personalInfo.bio, 'personal'],
                ['Education', (education.college || education.history.length) && education.degree, 'education'],
                ['Skills', skills.length, 'skills'],
                ['Projects', projects.length, 'projects'],
                ['Career targets', careerPreferences.targetRoles.length, 'preferences'],
              ].map(([label, complete, tab]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    const editor = { personal: 'personal', education: 'academics', preferences: 'career' }[tab];
                    if (editor) { setEditProfileModalTab(editor); setEditModalOpen(true); }
                  }}
                  className="group flex w-full items-center justify-between rounded-lg px-2 -mx-2 py-2.5 text-xs sm:text-[13px] transition-colors hover:bg-app-hover/60 cursor-pointer"
                >
                  <span className={cn('font-medium', complete ? 'text-app-text' : 'text-app-muted group-hover:text-app-text')}>
                    {label}
                  </span>
                  {complete ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500 dark:text-emerald-400">
                      <Check className="size-3" />
                    </span>
                  ) : (
                    <span className="rounded-md border border-app-border bg-app-input/70 px-2.5 py-0.5 text-[11px] font-medium text-app-text transition-colors group-hover:border-indigo-400/60 group-hover:bg-app-hover">
                      + Add
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
          {ownerId && <ProfileResume key={ownerId} uid={ownerId} />}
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-app-muted font-medium mb-1">Type</label>
                  <select
                    value={expForm.type}
                    onChange={(e) => setExpForm({ ...expForm, type: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru (Hybrid)"
                    value={expForm.location}
                    onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Technologies Used (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Node.js, Redis, Kafka, PostgreSQL, Docker"
                  value={expForm.technologies}
                  onChange={(e) => setExpForm({ ...expForm, technologies: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-app-muted font-medium mb-1">Technologies Used (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. C++, gRPC, Docker, Linux Systems, Redis"
                  value={projForm.technologies}
                  onChange={(e) => setProjForm({ ...projForm, technologies: e.target.value })}
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Live Demo URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projForm.demo}
                    onChange={(e) => setProjForm({ ...projForm, demo: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-4 h-4 rounded text-emerald-700 dark:text-emerald-400 focus:ring-indigo-500 border-app-border bg-app-bg"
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
                    className="w-16 bg-app-bg border border-app-border rounded-lg px-2 py-1 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-app-muted font-medium mb-1">Credential ID</label>
                  <input
                    type="text"
                    placeholder="e.g. AWS-CCP-948201"
                    value={certForm.credentialId}
                    onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-app-text focus:outline-none focus:border-indigo-500"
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
                  className="w-full bg-app-bg border border-app-border rounded-lg px-3 py-2 text-xs text-app-text focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-app-text">Category</label>
                  <select
                    value={newSkillForm.category}
                    onChange={(e) => setNewSkillForm({ ...newSkillForm, category: e.target.value })}
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-xs text-app-text focus:outline-none focus:border-indigo-500"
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
                    className="w-full bg-app-bg border border-app-border rounded-lg px-2.5 py-2 text-xs text-app-text focus:outline-none focus:border-indigo-500"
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
