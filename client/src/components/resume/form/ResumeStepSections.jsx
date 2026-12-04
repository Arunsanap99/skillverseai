import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookMarked,
  BookOpen,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Code2,
  Edit3,
  ExternalLink,
  FileText,
  FolderGit2,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
  Wand2,
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import {
  BTN_COMPACT_PRIMARY_CLASS,
  BTN_COMPACT_SECONDARY_CLASS,
  BTN_ICON_ACTION_CLASS,
  BTN_ICON_DANGER_CLASS,
  FORM_INPUT_CLASS,
  FORM_LABEL_CLASS,
  FORM_SELECT_CLASS,
  FORM_TEXTAREA_CLASS,
  FormField,
  FormSectionToolbar,
  ResumeAddMoreButton,
  ResumeEmptyStateCard,
  ResumeEntryCard,
  SkillChipEditor,
} from './ResumeFormCards';
import { useResumeStore } from '../../../stores/useResumeStore';
import { cn } from '../../../utils/cn';

const PROFICIENCY_OPTIONS = ['Native', 'Fluent', 'Advanced', 'Intermediate', 'Beginner'];

const SUMMARY_EXAMPLES = [
  'Results-driven Software Engineer with strong foundations in distributed architectures, scalable React frontends, and API performance optimization. Passionate about engineering clean, maintainable systems that accelerate business velocity.',
  'Proactive Full-Stack Developer experienced in building modern web applications with React, TypeScript, Node.js, and Cloud Firestore. Committed to test-driven design, high code coverage, and intuitive user experiences.',
  'Detail-oriented Computer Science graduate with hands-on project experience in full-stack web platforms and cloud-native backends. Proven ability to quickly master new frameworks and deliver production-ready features.',
];

const PROJECT_STARTERS = [
  {
    title: 'Full-Stack E-Commerce & Analytics Platform',
    duration: '2025',
    technologies: ['React', 'Node.js', 'PostgreSQL', 'TailwindCSS'],
    github: 'https://github.com/username/ecommerce-platform',
    liveDemo: 'https://demo-app.example.com',
    description:
      'Architected high-throughput checkout engine handling 500+ requests/sec with Redis caching and real-time order tracking.',
  },
  {
    title: 'AI Document Intelligence & Semantic Search',
    duration: '2025',
    technologies: ['Python', 'FastAPI', 'LangChain', 'ChromaDB'],
    github: 'https://github.com/username/ai-doc-search',
    liveDemo: '',
    description:
      'Built vector-based retrieval platform with OpenAI embeddings, reducing research query lookup latency by 65%.',
  },
  {
    title: 'Distributed Real-Time Collaboration Canvas',
    duration: '2024 - 2025',
    technologies: ['TypeScript', 'WebSocket', 'Next.js', 'Docker'],
    github: 'https://github.com/username/canvas-collab',
    liveDemo: 'https://canvas.example.com',
    description:
      'Engineered peer-to-peer live state synchronization with CRDTs supporting 50+ concurrent active editors with sub-50ms latency.',
  },
];

const CERTIFICATION_STARTERS = [
  {
    name: 'AWS Certified Solutions Architect - Associate',
    issuer: 'Amazon Web Services (AWS)',
    issueDate: '2025',
    credentialUrl: 'https://aws.amazon.com/verification',
  },
  {
    name: 'Meta Front-End Developer Professional Certificate',
    issuer: 'Meta / Coursera',
    issueDate: '2025',
    credentialUrl: 'https://coursera.org/verify/professional-cert',
  },
  {
    name: 'Google Cloud Associate Cloud Engineer',
    issuer: 'Google Cloud Platform',
    issueDate: '2025',
    credentialUrl: 'https://google.accredible.com',
  },
];

const ACHIEVEMENT_STARTERS = [
  {
    title: '1st Place Winner - National Hackathon',
    issuer: 'Smart India Hackathon / Devpost',
    date: '2025',
    description: 'Developed an AI-driven triage system competing against 150+ university teams.',
  },
  {
    title: 'LeetCode Knight (2050+ Rating)',
    issuer: 'LeetCode / Codeforces',
    date: '2025',
    description: 'Ranked in top 2.5% globally with 600+ algorithmic problems solved in C++ & Python.',
  },
  {
    title: 'Dean’s Honor List / Merit Scholar',
    issuer: 'University Academic Council',
    date: '2024 - 2025',
    description: 'Awarded for maintaining top 5% cumulative GPA in Computer Science department.',
  },
];

export const ResumeStepSections = ({
  currentStep,
  isCurrentPhotoTemplate,
  currentTemplate,
  isFresher,
  setIsFresher,
  skipProjects,
  setSkipProjects,
  setValidationError,
  isAiLoading,
  aiSuggestion,
  setAiSuggestion,
  handleAiImproveSummary,
  isSectionCompleted,
  handleStepClick,
  completedCount,
}) => {
  const {
    resume,
    updatePersonal,
    updateSummary,
    addEducation,
    updateEducation,
    deleteEducation,
    addExperience,
    updateExperience,
    deleteExperience,
    addExperienceBullet,
    updateExperienceBullet,
    deleteExperienceBullet,
    moveExperienceBullet,
    addSkillCategory,
    updateSkillCategoryName,
    deleteSkillCategory,
    addSkillToCategory,
    removeSkillFromCategory,
    addProject,
    updateProject,
    deleteProject,
    addCertification,
    updateCertification,
    deleteCertification,
    addAchievement,
    updateAchievement,
    deleteAchievement,
    addLanguage,
    updateLanguage,
    deleteLanguage,
    addCourse,
    updateCourse,
    deleteCourse,
    addExtracurricular,
    updateExtracurricular,
    deleteExtracurricular,
    addPublication,
    updatePublication,
    deletePublication,
    moveSectionItem,
  } = useResumeStore();

  const personal = resume.personal || {};
  const summary = resume.summary || '';
  const education = resume.education || [];
  const experience = resume.experience || [];
  const skills = resume.skills || [];
  const projects = resume.projects || [];
  const certifications = resume.certifications || [];
  const achievements = resume.achievements || [];
  const languages = resume.languages || [];
  const courses = resume.courses || [];
  const extracurricular = resume.extracurricular || [];
  const publications = resume.publications || [];

  const totalSkillsCount = skills.reduce((sum, cat) => sum + (cat.skills || []).length, 0);

  const [additionalOpen, setAdditionalOpen] = useState(() => ({
    courses: (resume.courses || []).length > 0,
    extracurricular: (resume.extracurricular || []).length > 0,
    publications: (resume.publications || []).length > 0,
  }));

  // ── 1. PERSONAL INFORMATION ──
  if (currentStep === 1) {
    const identityFilled = [
      personal.firstName || personal.fullName?.split(' ')[0],
      personal.lastName || personal.fullName?.split(' ').slice(1).join(' '),
      personal.headline,
    ].filter(Boolean).length;

    const contactFilled = [personal.email, personal.phone, personal.location].filter(Boolean).length;
    const linksFilled = [personal.linkedin, personal.github, personal.portfolio || personal.website].filter(Boolean).length;

    return (
      <div className="space-y-4">
        {/* Card 1: Core Identity (+ optional template photo) */}
        <ResumeEntryCard
          icon={User}
          badgeLabel="01"
          title="Identity & Role"
          subtitle={personal.fullName || 'Your Name'}
          itemCountLabel={`${identityFilled}/3 fields`}
          statusLabel={identityFilled >= 3 ? 'Complete' : 'Required'}
          statusComplete={identityFilled >= 3}
          defaultExpanded
        >
          {isCurrentPhotoTemplate && (
            <div className="p-3 rounded-[10px] bg-white dark:bg-[#111A29] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {personal.photo ? (
                  <img
                    src={personal.photo}
                    alt="Profile"
                    className="w-10 h-10 rounded-lg object-cover ring-1 ring-[#5064F5]/30 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] dark:bg-[#1B2436] border border-dashed border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-center text-[#64748B] dark:text-[#A8B5CA] shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Profile Photo
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#5064F5]/10 text-[#5064F5] capitalize">
                      {currentTemplate}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#A8B5CA] truncate">
                    JPG / PNG under 3MB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className={BTN_COMPACT_PRIMARY_CLASS}>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{personal.photo ? 'Change Photo' : 'Add Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || file.size > 3 * 1024 * 1024) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        if (ev.target?.result) updatePersonal('photo', ev.target.result);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {personal.photo && (
                  <button
                    type="button"
                    onClick={() => updatePersonal('photo', '')}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[9px] border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="First Name" required icon={User}>
              <input
                type="text"
                value={personal.firstName || personal.fullName?.split(' ')[0] || ''}
                onChange={(e) => {
                  const first = e.target.value;
                  const last = personal.lastName || personal.fullName?.split(' ').slice(1).join(' ') || '';
                  updatePersonal('firstName', first);
                  updatePersonal('fullName', `${first} ${last}`.trim());
                }}
                placeholder="Enter your first name"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="Last Name" required icon={User}>
              <input
                type="text"
                value={personal.lastName || personal.fullName?.split(' ').slice(1).join(' ') || ''}
                onChange={(e) => {
                  const last = e.target.value;
                  const first = personal.firstName || personal.fullName?.split(' ')[0] || '';
                  updatePersonal('lastName', last);
                  updatePersonal('fullName', `${first} ${last}`.trim());
                }}
                placeholder="Enter your last name"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="Professional Title" required icon={Briefcase} className="sm:col-span-2">
              <input
                type="text"
                value={personal.headline || ''}
                onChange={(e) => updatePersonal('headline', e.target.value)}
                placeholder="e.g., Software Engineer, Product Manager, Data Analyst"
                className={FORM_INPUT_CLASS}
              />
            </FormField>
          </div>
        </ResumeEntryCard>

        {/* Card 2: Contact Information */}
        <ResumeEntryCard
          icon={Mail}
          badgeLabel="02"
          title="Contact Details"
          subtitle={personal.email || 'Email & phone'}
          itemCountLabel={`${contactFilled}/3 fields`}
          statusLabel={contactFilled >= 2 ? 'Complete' : 'Required'}
          statusComplete={contactFilled >= 2}
          defaultExpanded
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Email Address" required icon={Mail}>
              <input
                type="email"
                value={personal.email || ''}
                onChange={(e) => updatePersonal('email', e.target.value)}
                placeholder="e.g., your.email@example.com"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="Phone Number" required icon={Phone}>
              <input
                type="tel"
                value={personal.phone || ''}
                onChange={(e) => updatePersonal('phone', e.target.value)}
                placeholder="e.g., +1 987 654 3210"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="Location" required icon={MapPin} className="sm:col-span-2">
              <input
                type="text"
                value={personal.location || ''}
                onChange={(e) => updatePersonal('location', e.target.value)}
                placeholder="e.g., San Francisco, CA, USA"
                className={FORM_INPUT_CLASS}
              />
            </FormField>
          </div>
        </ResumeEntryCard>

        {/* Card 3: Social & Portfolio Links */}
        <ResumeEntryCard
          icon={ExternalLink}
          badgeLabel="03"
          title="Social & Portfolio Links"
          subtitle="LinkedIn, GitHub & personal website"
          itemCountLabel={`${linksFilled}/3 added`}
          statusLabel="Optional"
          statusComplete={linksFilled > 0}
          defaultExpanded={linksFilled > 0}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="LinkedIn Profile" icon={Linkedin}>
              <input
                type="url"
                value={personal.linkedin || ''}
                onChange={(e) => updatePersonal('linkedin', e.target.value)}
                placeholder="https://www.linkedin.com/in/yourusername"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="GitHub Profile" icon={Github}>
              <input
                type="url"
                value={personal.github || ''}
                onChange={(e) => updatePersonal('github', e.target.value)}
                placeholder="https://github.com/yourusername"
                className={FORM_INPUT_CLASS}
              />
            </FormField>

            <FormField label="Portfolio URL" icon={ExternalLink} className="sm:col-span-2">
              <input
                type="url"
                value={personal.portfolio || personal.website || ''}
                onChange={(e) => {
                  updatePersonal('portfolio', e.target.value);
                  updatePersonal('website', e.target.value);
                }}
                placeholder="e.g., https://yourportfolio.com"
                className={FORM_INPUT_CLASS}
              />
            </FormField>
          </div>
        </ResumeEntryCard>
      </div>
    );
  }

  // ── 2. PROFESSIONAL SUMMARY ──
  if (currentStep === 2) {
    const isSummaryValid = summary.trim().length >= 20;
    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={summary.length}
          countLabel="characters"
          statusText={isSummaryValid ? 'ATS Optimal' : 'Min 20 chars'}
          statusTone={isSummaryValid ? 'success' : 'neutral'}
          actionLabel={isAiLoading ? 'Analyzing...' : 'Enhance Phrasing'}
          onAction={handleAiImproveSummary}
          actionIcon={Wand2}
        />

        <ResumeEntryCard
          icon={FileText}
          badgeLabel="Summary"
          title="Career Summary Statement"
          itemCountLabel={`${summary.length} chars`}
          statusLabel={isSummaryValid ? 'Ready' : 'Draft'}
          statusComplete={isSummaryValid}
          defaultExpanded
        >
          <div className="space-y-2">
            <label className={FORM_LABEL_CLASS}>Executive Overview *</label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => updateSummary(e.target.value)}
              placeholder="e.g., Results-oriented software engineer with 2+ years building distributed systems and responsive React applications..."
              className={FORM_TEXTAREA_CLASS}
            />
            <p className="text-[11px] text-[#64748B] dark:text-[#A8B5CA]">
              Target 200–400 characters focusing on role, measurable outcomes, and core technologies.
            </p>
          </div>

          {aiSuggestion && (
            <div className="p-3.5 rounded-[12px] border border-[#5064F5]/30 bg-[#5064F5]/5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#5064F5] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Phrasing Suggestion</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    updateSummary(aiSuggestion);
                    setAiSuggestion('');
                  }}
                  className={BTN_COMPACT_PRIMARY_CLASS}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Suggestion</span>
                </button>
              </div>
              <p className="text-xs text-[#0F172A] dark:text-[#F8FAFC] leading-relaxed">{aiSuggestion}</p>
            </div>
          )}
        </ResumeEntryCard>

        <ResumeEntryCard
          icon={Sparkles}
          badgeLabel="Templates"
          title="Verified Sample Summaries"
          subtitle="Click any sample to pre-fill"
          itemCountLabel={`${SUMMARY_EXAMPLES.length} presets`}
          defaultExpanded={false}
        >
          <div className="space-y-2.5">
            {SUMMARY_EXAMPLES.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => updateSummary(ex)}
                className="group w-full text-left p-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] hover:border-[#5064F5] hover:bg-[#5064F5]/[0.03] flex items-start justify-between gap-3 transition-all cursor-pointer active:scale-[0.995]"
              >
                <span className="text-xs text-[#0F172A] dark:text-[#A8B5CA] leading-relaxed">
                  &ldquo;{ex}&rdquo;
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-[#DCE3EE] dark:border-[#303C50] group-hover:border-[#5064F5] group-hover:bg-[#5064F5] group-hover:text-white text-[11px] font-semibold text-[#5064F5] transition-colors shrink-0">
                  <Plus className="w-3 h-3" />
                  <span>Use</span>
                </span>
              </button>
            ))}
          </div>
        </ResumeEntryCard>
      </div>
    );
  }

  // ── 3. EDUCATION ──
  if (currentStep === 3) {
    const newEdu = () =>
      addEducation({ institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', score: '' });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={education.length}
          countLabel={education.length === 1 ? 'degree' : 'degrees'}
          statusText={education.length > 0 ? 'Active' : 'Required'}
          statusTone={education.length > 0 ? 'success' : 'neutral'}
          actionLabel="Add Education"
          onAction={newEdu}
        />

        {education.length === 0 ? (
          <ResumeEmptyStateCard
            icon={GraduationCap}
            title="Add Your Education"
            description="Include universities, degrees, graduation dates, and academic honors or CGPA."
            actionLabel="Add First Degree"
            onAction={newEdu}
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {education.map((edu, idx) => {
                const isDone = Boolean(edu.institution?.trim() && edu.degree?.trim());
                return (
                  <ResumeEntryCard
                    key={edu.id || idx}
                    icon={GraduationCap}
                    badgeLabel={`Education #${idx + 1}`}
                    title={edu.institution || 'Untitled Institution'}
                    subtitle={edu.degree}
                    statusLabel={isDone ? 'Complete' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < education.length - 1}
                    onMoveUp={() => moveSectionItem('education', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('education', idx, idx + 1)}
                    onDelete={() => deleteEducation(edu.id)}
                    deleteTitle="Delete education"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="College / University" required className="sm:col-span-2">
                        <input
                          type="text"
                          value={edu.institution || ''}
                          onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                          placeholder="e.g., Stanford University / National Institute of Technology"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Degree" required>
                        <input
                          type="text"
                          value={edu.degree || ''}
                          onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                          placeholder="e.g., Bachelor of Technology (B.Tech)"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Field of Study">
                        <input
                          type="text"
                          value={edu.fieldOfStudy || ''}
                          onChange={(e) => updateEducation(edu.id, { fieldOfStudy: e.target.value })}
                          placeholder="e.g., Computer Science & Engineering"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Start Date">
                        <input
                          type="text"
                          value={edu.startDate || ''}
                          onChange={(e) => updateEducation(edu.id, { startDate: e.target.value })}
                          placeholder="e.g., Aug 2022"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="End Date (or Expected)">
                        <input
                          type="text"
                          value={edu.endDate || ''}
                          onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                          placeholder="e.g., May 2026 / Present"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="CGPA / Percentage / Honors" className="sm:col-span-2">
                        <input
                          type="text"
                          value={edu.score || ''}
                          onChange={(e) => updateEducation(edu.id, { score: e.target.value })}
                          placeholder="e.g., 8.92 / 10.0 CGPA (Dean's Honor List)"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            <ResumeAddMoreButton label="Add Another Education Entry" onClick={newEdu} />
          </div>
        )}
      </div>
    );
  }

  // ── 4. WORK & INTERNSHIP EXPERIENCE ──
  if (currentStep === 4) {
    const newExp = () =>
      addExperience({
        company: '',
        position: '',
        location: '',
        employmentType: 'Full-Time',
        startDate: '',
        endDate: '',
        responsibilities: [''],
      });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={experience.length}
          countLabel={experience.length === 1 ? 'role' : 'roles'}
          statusText={isFresher ? 'Fresher Mode' : experience.length > 0 ? 'Active' : 'Required'}
          statusTone={experience.length > 0 || isFresher ? 'success' : 'neutral'}
          actionLabel="Add Experience"
          onAction={newExp}
          leftSlot={
            <button
              type="button"
              aria-pressed={isFresher}
              onClick={() => {
                const next = !isFresher;
                setIsFresher(next);
                if (next) setValidationError(null);
              }}
              className={cn(
                'inline-flex items-center gap-2 h-10 px-3.5 rounded-[10px] border text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98]',
                isFresher
                  ? 'bg-[#5064F5]/12 border-[#5064F5] text-[#5064F5] dark:text-[#7B8CFF]'
                  : 'bg-[#F8FAFC] dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#A8B5CA]'
              )}
            >
              <span
                className={cn(
                  'w-4 h-4 rounded-[5px] border flex items-center justify-center transition-colors',
                  isFresher
                    ? 'bg-[#5064F5] border-[#5064F5] text-white'
                    : 'bg-white dark:bg-[#111A29] border-[#DCE3EE] dark:border-[#303C50]'
                )}
              >
                {isFresher && <Check className="w-3 h-3" />}
              </span>
              <span>Fresher / No Work History</span>
            </button>
          }
        />

        {experience.length === 0 && !isFresher ? (
          <ResumeEmptyStateCard
            icon={Briefcase}
            title="Add Work & Internship Experience"
            description="Include full-time engineering roles, internships, freelance work, or check Fresher mode above."
            actionLabel="Add First Role"
            onAction={newExp}
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {experience.map((exp, idx) => {
                const bullets = exp.responsibilities || [];
                const isDone = Boolean(exp.position?.trim() && exp.company?.trim());
                return (
                  <ResumeEntryCard
                    key={exp.id || idx}
                    icon={Briefcase}
                    badgeLabel={`Role #${idx + 1}`}
                    title={exp.position || 'Untitled Role'}
                    subtitle={exp.company}
                    itemCountLabel={`${bullets.length} ${bullets.length === 1 ? 'bullet' : 'bullets'}`}
                    statusLabel={isDone ? 'Complete' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < experience.length - 1}
                    onMoveUp={() => moveSectionItem('experience', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('experience', idx, idx + 1)}
                    onDelete={() => deleteExperience(exp.id)}
                    deleteTitle="Delete role"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Job Title" required>
                        <input
                          type="text"
                          value={exp.position || ''}
                          onChange={(e) => updateExperience(exp.id, { position: e.target.value })}
                          placeholder="e.g., Software Engineering Intern"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Company Name" required>
                        <input
                          type="text"
                          value={exp.company || ''}
                          onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                          placeholder="e.g., HyperScale Cloud Labs / Google"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Location">
                        <input
                          type="text"
                          value={exp.location || ''}
                          onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                          placeholder="e.g., Bengaluru, India (Hybrid)"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Employment Type">
                        <input
                          type="text"
                          value={exp.employmentType || ''}
                          onChange={(e) => updateExperience(exp.id, { employmentType: e.target.value })}
                          placeholder="e.g., Full-Time, Internship, Contract"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Start Date">
                        <input
                          type="text"
                          value={exp.startDate || ''}
                          onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                          placeholder="e.g., May 2024"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="End Date">
                        <input
                          type="text"
                          value={exp.currentlyWorking ? 'Present' : exp.endDate || ''}
                          disabled={exp.currentlyWorking}
                          onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                          placeholder="e.g., Jul 2025 / Present"
                          className={cn(FORM_INPUT_CLASS, exp.currentlyWorking && 'opacity-60')}
                        />
                      </FormField>

                      <div className="sm:col-span-2 flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={`cur-exp-${exp.id}`}
                          checked={Boolean(exp.currentlyWorking)}
                          onChange={(e) => updateExperience(exp.id, { currentlyWorking: e.target.checked })}
                          className="w-4 h-4 rounded text-[#5064F5] focus:ring-[#5064F5] cursor-pointer"
                        />
                        <label htmlFor={`cur-exp-${exp.id}`} className="text-xs font-medium text-[#0F172A] dark:text-[#A8B5CA] cursor-pointer select-none">
                          I currently work in this role
                        </label>
                      </div>
                    </div>

                    {/* Bullet Points with Reorder, Edit, Delete & Add */}
                    <div className="space-y-2.5 pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          Responsibilities & Key Accomplishments
                        </label>
                        <button
                          type="button"
                          onClick={() => addExperienceBullet(exp.id, '')}
                          className={BTN_COMPACT_SECONDARY_CLASS}
                        >
                          <Plus className="w-3.5 h-3.5 text-[#5064F5]" />
                          <span>Add Bullet</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {bullets.map((b, bIdx) => (
                          <div key={bIdx} className="flex items-center gap-1.5">
                            <span className="text-[#64748B] dark:text-[#A8B5CA] text-xs font-mono px-1 select-none">
                              {bIdx + 1}.
                            </span>
                            <input
                              type="text"
                              value={b}
                              onChange={(e) => updateExperienceBullet(exp.id, bIdx, e.target.value)}
                              placeholder="e.g., Reduced API P99 latency by 42% using Redis caching."
                              className={cn(FORM_INPUT_CLASS, 'flex-1')}
                            />
                            <button
                              type="button"
                              onClick={() => moveExperienceBullet(exp.id, bIdx, bIdx - 1)}
                              disabled={bIdx === 0}
                              title="Move bullet up"
                              aria-label="Move bullet up"
                              className={BTN_ICON_ACTION_CLASS}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveExperienceBullet(exp.id, bIdx, bIdx + 1)}
                              disabled={bIdx === bullets.length - 1}
                              title="Move bullet down"
                              aria-label="Move bullet down"
                              className={BTN_ICON_ACTION_CLASS}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteExperienceBullet(exp.id, bIdx)}
                              title="Delete bullet"
                              aria-label="Delete bullet"
                              className={BTN_ICON_DANGER_CLASS}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            {experience.length > 0 && <ResumeAddMoreButton label="Add Another Role" onClick={newExp} />}
          </div>
        )}
      </div>
    );
  }

  // ── 5. SKILLS & TECH STACK ──
  if (currentStep === 5) {
    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={totalSkillsCount}
          countLabel={totalSkillsCount === 1 ? 'skill' : 'skills'}
          statusText={totalSkillsCount >= 3 ? 'ATS Ready' : 'Min 3 skills'}
          statusTone={totalSkillsCount >= 3 ? 'success' : 'primary'}
          actionLabel="Add Category"
          onAction={() => addSkillCategory('New Category')}
        />

        {skills.length === 0 ? (
          <ResumeEmptyStateCard
            icon={Code2}
            title="Organize Your Tech Stack"
            description="Group programming languages, frameworks, databases, and cloud platforms for quick recruiter scanning."
            actionLabel="Add Skill Category"
            onAction={() => addSkillCategory('Programming Languages')}
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {skills.map((cat, idx) => (
                <ResumeEntryCard
                  key={cat.id || idx}
                  icon={Code2}
                  badgeLabel={`Category #${idx + 1}`}
                  title={cat.category || 'Untitled Category'}
                  onTitleChange={(nextName) => updateSkillCategoryName(cat.id, nextName)}
                  itemCountLabel={`${(cat.skills || []).length} ${(cat.skills || []).length === 1 ? 'skill' : 'skills'}`}
                  statusLabel={(cat.skills || []).length > 0 ? 'Active' : 'Empty'}
                  statusComplete={(cat.skills || []).length > 0}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < skills.length - 1}
                  onMoveUp={() => moveSectionItem('skills', idx, idx - 1)}
                  onMoveDown={() => moveSectionItem('skills', idx, idx + 1)}
                  onDelete={() => deleteSkillCategory(cat.id)}
                  deleteTitle="Delete category"
                >
                  <FormField label="Category Name">
                    <input
                      type="text"
                      value={cat.category || ''}
                      onChange={(e) => updateSkillCategoryName(cat.id, e.target.value)}
                      placeholder="e.g., Frontend & UI, Backend & APIs, Cloud & DevOps"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>

                  <SkillChipEditor
                    chips={cat.skills || []}
                    onAddChip={(val) => addSkillToCategory(cat.id, val)}
                    onRemoveChip={(chipIdx) => removeSkillFromCategory(cat.id, chipIdx)}
                    placeholder="Type a skill and press Enter (e.g., React.js)"
                    addLabel="Add Skill"
                    chipEmptyText="Add at least one skill chip to this category."
                  />
                </ResumeEntryCard>
              ))}
            </AnimatePresence>

            <ResumeAddMoreButton label="Add Another Skill Category" onClick={() => addSkillCategory('New Category')} />
          </div>
        )}
      </div>
    );
  }

  // ── 6. PROJECTS ──
  if (currentStep === 6) {
    const newProj = () =>
      addProject({ title: '', description: '', technologies: [], github: '', liveDemo: '', duration: '' });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={projects.length}
          countLabel={projects.length === 1 ? 'project' : 'projects'}
          statusText={skipProjects ? 'Skipped' : projects.length > 0 ? 'Active' : 'Required'}
          statusTone={projects.length > 0 || skipProjects ? 'success' : 'neutral'}
          actionLabel="Add Project"
          onAction={newProj}
          leftSlot={
            <button
              type="button"
              aria-pressed={skipProjects}
              onClick={() => {
                const next = !skipProjects;
                setSkipProjects(next);
                if (next) setValidationError(null);
              }}
              className={cn(
                'inline-flex items-center gap-2 h-10 px-3.5 rounded-[10px] border text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98]',
                skipProjects
                  ? 'bg-[#5064F5]/12 border-[#5064F5] text-[#5064F5] dark:text-[#7B8CFF]'
                  : 'bg-[#F8FAFC] dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/50 text-[#0F172A] dark:text-[#A8B5CA]'
              )}
            >
              <span
                className={cn(
                  'w-4 h-4 rounded-[5px] border flex items-center justify-center transition-colors',
                  skipProjects
                    ? 'bg-[#5064F5] border-[#5064F5] text-white'
                    : 'bg-white dark:bg-[#111A29] border-[#DCE3EE] dark:border-[#303C50]'
                )}
              >
                {skipProjects && <Check className="w-3 h-3" />}
              </span>
              <span>Skip Projects Section</span>
            </button>
          }
        />

        {projects.length === 0 && !skipProjects ? (
          <ResumeEmptyStateCard
            icon={FolderGit2}
            title="Showcase Technical Projects"
            description="Add real applications, architecture designs, or open-source work with tech stacks and links."
            actionLabel="Add First Project"
            onAction={newProj}
            secondarySlot={
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#A8B5CA] uppercase tracking-wider">
                  Quick Starters (Editable)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PROJECT_STARTERS.map((starter, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => addProject({ ...starter, technologies: [...starter.technologies] })}
                      className="group p-3.5 rounded-[12px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] hover:border-[#5064F5] hover:bg-[#5064F5]/[0.03] text-left transition-all cursor-pointer active:scale-[0.99] flex flex-col justify-between gap-2.5"
                    >
                      <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                        {starter.title}
                      </p>
                      <span className="inline-flex items-center gap-1 self-start px-2.5 py-1 rounded-[8px] border border-[#DCE3EE] dark:border-[#303C50] group-hover:border-[#5064F5] group-hover:bg-[#5064F5] group-hover:text-white text-[11px] font-semibold text-[#5064F5] transition-colors">
                        <Plus className="w-3 h-3" />
                        <span>Use template</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            }
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {projects.map((proj, idx) => {
                const techList = Array.isArray(proj.technologies) ? proj.technologies : [];
                const isDone = Boolean(proj.title?.trim());
                return (
                  <ResumeEntryCard
                    key={proj.id || idx}
                    icon={FolderGit2}
                    badgeLabel={`Project #${idx + 1}`}
                    title={proj.title || 'Untitled Project'}
                    itemCountLabel={`${techList.length} tech`}
                    statusLabel={isDone ? 'Complete' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < projects.length - 1}
                    onMoveUp={() => moveSectionItem('projects', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('projects', idx, idx + 1)}
                    onDelete={() => deleteProject(proj.id)}
                    deleteTitle="Delete project"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Project Name" required className="sm:col-span-2">
                        <input
                          type="text"
                          value={proj.title || ''}
                          onChange={(e) => updateProject(proj.id, { title: e.target.value })}
                          placeholder="e.g., DistriCache — Distributed Key-Value Store"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label className={FORM_LABEL_CLASS}>Description & Impact</label>
                        <textarea
                          rows={3}
                          value={proj.description || ''}
                          onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                          placeholder="Describe architecture, scale metrics, and technical highlights..."
                          className={FORM_TEXTAREA_CLASS}
                        />
                      </div>

                      <FormField label="GitHub Repository URL" icon={Github}>
                        <input
                          type="url"
                          value={proj.github || ''}
                          onChange={(e) => updateProject(proj.id, { github: e.target.value })}
                          placeholder="https://github.com/username/project"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Live Demo URL" icon={ExternalLink}>
                        <input
                          type="url"
                          value={proj.liveDemo || ''}
                          onChange={(e) => updateProject(proj.id, { liveDemo: e.target.value })}
                          placeholder="https://your-demo.app"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#DCE3EE] dark:border-[#303C50]">
                      <label className={FORM_LABEL_CLASS}>Technologies Stack</label>
                      <SkillChipEditor
                        chips={techList}
                        onAddChip={(val) =>
                          updateProject(proj.id, { technologies: [...techList, val] })
                        }
                        onRemoveChip={(chipIdx) =>
                          updateProject(proj.id, {
                            technologies: techList.filter((_, i) => i !== chipIdx),
                          })
                        }
                        placeholder="Add technology and press Enter (e.g., Next.js)"
                        addLabel="Add Tech"
                        chipEmptyText="Add tech stack chips used in this project."
                      />
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            {projects.length > 0 && <ResumeAddMoreButton label="Add Another Project" onClick={newProj} />}
          </div>
        )}
      </div>
    );
  }

  // ── 7. CERTIFICATIONS ──
  if (currentStep === 7) {
    const newCert = () => addCertification({ name: '', issuer: '', issueDate: '', credentialUrl: '' });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={certifications.length}
          countLabel="added"
          statusText="Optional"
          statusTone={certifications.length > 0 ? 'success' : 'neutral'}
          actionLabel="Add Certification"
          onAction={newCert}
        />

        {certifications.length === 0 ? (
          <ResumeEmptyStateCard
            icon={Award}
            title="Add Certifications"
            description="List cloud certifications, vendor licenses, or accredited technical credentials."
            actionLabel="Add Certification"
            onAction={newCert}
            secondarySlot={
              <div className="flex flex-wrap gap-2">
                {CERTIFICATION_STARTERS.map((starter, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => addCertification({ ...starter })}
                    className={BTN_COMPACT_SECONDARY_CLASS}
                  >
                    <Plus className="w-3.5 h-3.5 text-[#5064F5]" />
                    <span>{starter.name}</span>
                  </button>
                ))}
              </div>
            }
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {certifications.map((cert, idx) => {
                const isDone = Boolean(cert.name?.trim());
                return (
                  <ResumeEntryCard
                    key={cert.id || idx}
                    icon={Award}
                    badgeLabel={`Cert #${idx + 1}`}
                    title={cert.name || 'Untitled Certificate'}
                    subtitle={cert.issuer}
                    statusLabel={isDone ? 'Verified' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < certifications.length - 1}
                    onMoveUp={() => moveSectionItem('certifications', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('certifications', idx, idx + 1)}
                    onDelete={() => deleteCertification(cert.id)}
                    deleteTitle="Delete certification"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Certificate Name" required className="sm:col-span-2">
                        <input
                          type="text"
                          value={cert.name || ''}
                          onChange={(e) => updateCertification(cert.id, { name: e.target.value })}
                          placeholder="e.g., AWS Certified Solutions Architect – Associate"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Issuing Organization">
                        <input
                          type="text"
                          value={cert.issuer || ''}
                          onChange={(e) => updateCertification(cert.id, { issuer: e.target.value })}
                          placeholder="e.g., Amazon Web Services"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Issue Date">
                        <input
                          type="text"
                          value={cert.issueDate || ''}
                          onChange={(e) => updateCertification(cert.id, { issueDate: e.target.value })}
                          placeholder="e.g., Jul 2025"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Verification URL" icon={ExternalLink} className="sm:col-span-2">
                        <input
                          type="url"
                          value={cert.credentialUrl || ''}
                          onChange={(e) => updateCertification(cert.id, { credentialUrl: e.target.value })}
                          placeholder="https://aws.amazon.com/verification"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            <ResumeAddMoreButton label="Add Another Certification" onClick={newCert} />
          </div>
        )}
      </div>
    );
  }

  // ── 8. ACHIEVEMENTS ──
  if (currentStep === 8) {
    const newAch = () => addAchievement({ title: '', issuer: '', date: '', description: '' });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={achievements.length}
          countLabel="added"
          statusText="Optional"
          statusTone={achievements.length > 0 ? 'success' : 'neutral'}
          actionLabel="Add Achievement"
          onAction={newAch}
        />

        {achievements.length === 0 ? (
          <ResumeEmptyStateCard
            icon={Trophy}
            title="Add Honors & Achievements"
            description="Highlight hackathon wins, coding contest rankings, scholarships, or awards."
            actionLabel="Add Achievement"
            onAction={newAch}
            secondarySlot={
              <div className="flex flex-wrap gap-2">
                {ACHIEVEMENT_STARTERS.map((starter, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => addAchievement({ ...starter })}
                    className={BTN_COMPACT_SECONDARY_CLASS}
                  >
                    <Plus className="w-3.5 h-3.5 text-[#5064F5]" />
                    <span>{starter.title}</span>
                  </button>
                ))}
              </div>
            }
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {achievements.map((ach, idx) => {
                const isDone = Boolean(ach.title?.trim());
                return (
                  <ResumeEntryCard
                    key={ach.id || idx}
                    icon={Trophy}
                    badgeLabel={`Award #${idx + 1}`}
                    title={ach.title || 'Untitled Achievement'}
                    subtitle={ach.issuer}
                    statusLabel={isDone ? 'Added' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < achievements.length - 1}
                    onMoveUp={() => moveSectionItem('achievements', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('achievements', idx, idx + 1)}
                    onDelete={() => deleteAchievement(ach.id)}
                    deleteTitle="Delete achievement"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Achievement Title" required className="sm:col-span-2">
                        <input
                          type="text"
                          value={ach.title || ''}
                          onChange={(e) => updateAchievement(ach.id, { title: e.target.value })}
                          placeholder="e.g., 1st Place National Hackathon"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Issuer / Organization">
                        <input
                          type="text"
                          value={ach.issuer || ''}
                          onChange={(e) => updateAchievement(ach.id, { issuer: e.target.value })}
                          placeholder="e.g., Smart India Hackathon / ACM"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Date">
                        <input
                          type="text"
                          value={ach.date || ''}
                          onChange={(e) => updateAchievement(ach.id, { date: e.target.value })}
                          placeholder="e.g., 2025"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Impact / Description" className="sm:col-span-2">
                        <input
                          type="text"
                          value={ach.description || ''}
                          onChange={(e) => updateAchievement(ach.id, { description: e.target.value })}
                          placeholder="e.g., Ranked top 1.5% out of 450+ engineering teams."
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            <ResumeAddMoreButton label="Add Another Achievement" onClick={newAch} />
          </div>
        )}
      </div>
    );
  }

  // ── 9. LANGUAGES ──
  if (currentStep === 9) {
    const newLang = () => addLanguage({ name: '', proficiency: 'Intermediate' });

    return (
      <div className="space-y-4">
        <FormSectionToolbar
          count={languages.length}
          countLabel="added"
          statusText="Optional"
          statusTone={languages.length > 0 ? 'success' : 'neutral'}
          actionLabel="Add Language"
          onAction={newLang}
        />

        {languages.length === 0 ? (
          <ResumeEmptyStateCard
            icon={Globe}
            title="Add Spoken Languages"
            description="Include spoken languages and proficiency levels for global engineering teams."
            actionLabel="Add Language"
            onAction={newLang}
            secondarySlot={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addLanguage({ name: 'English', proficiency: 'Native' })}
                  className={BTN_COMPACT_SECONDARY_CLASS}
                >
                  <Plus className="w-3.5 h-3.5 text-[#5064F5]" />
                  <span>English (Native)</span>
                </button>
                <button
                  type="button"
                  onClick={() => addLanguage({ name: 'Hindi', proficiency: 'Fluent' })}
                  className={BTN_COMPACT_SECONDARY_CLASS}
                >
                  <Plus className="w-3.5 h-3.5 text-[#5064F5]" />
                  <span>Hindi (Fluent)</span>
                </button>
              </div>
            }
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence initial={false}>
              {languages.map((lang, idx) => {
                const isDone = Boolean(lang.name?.trim());
                return (
                  <ResumeEntryCard
                    key={lang.id || idx}
                    icon={Globe}
                    badgeLabel={`Language #${idx + 1}`}
                    title={lang.name || 'Untitled Language'}
                    subtitle={lang.proficiency}
                    statusLabel={isDone ? 'Added' : 'Draft'}
                    statusComplete={isDone}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < languages.length - 1}
                    onMoveUp={() => moveSectionItem('languages', idx, idx - 1)}
                    onMoveDown={() => moveSectionItem('languages', idx, idx + 1)}
                    onDelete={() => deleteLanguage(lang.id)}
                    deleteTitle="Delete language"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField label="Language Name" required>
                        <input
                          type="text"
                          value={lang.name || ''}
                          onChange={(e) => updateLanguage(lang.id, { name: e.target.value })}
                          placeholder="e.g., English, Hindi, German"
                          className={FORM_INPUT_CLASS}
                        />
                      </FormField>

                      <FormField label="Proficiency Level">
                        <select
                          value={lang.proficiency || 'Intermediate'}
                          onChange={(e) => updateLanguage(lang.id, { proficiency: e.target.value })}
                          className={FORM_SELECT_CLASS}
                        >
                          {PROFICIENCY_OPTIONS.map((prof) => (
                            <option key={prof} value={prof}>
                              {prof}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </div>
                  </ResumeEntryCard>
                );
              })}
            </AnimatePresence>

            <ResumeAddMoreButton label="Add Another Language" onClick={newLang} />
          </div>
        )}
      </div>
    );
  }

  // ── 10. ADDITIONAL INFORMATION (+ REVIEW AUDIT) ──
  const reviewItems = [
    { step: 1, title: 'Personal Information', detail: personal.fullName || 'Not set', icon: User },
    { step: 2, title: 'Professional Summary', detail: summary ? `${summary.length} chars` : 'Not set', icon: FileText },
    { step: 3, title: 'Education', detail: `${education.length} ${education.length === 1 ? 'entry' : 'entries'}`, icon: GraduationCap },
    { step: 4, title: 'Experience', detail: isFresher ? 'Fresher mode' : `${experience.length} roles`, icon: Briefcase },
    { step: 5, title: 'Skills & Tech Stack', detail: `${totalSkillsCount} skills`, icon: Code2 },
    { step: 6, title: 'Projects', detail: skipProjects ? 'Skipped' : `${projects.length} projects`, icon: FolderGit2 },
    { step: 7, title: 'Certifications', detail: `${certifications.length} added`, icon: Award },
    { step: 8, title: 'Achievements', detail: `${achievements.length} added`, icon: Trophy },
    { step: 9, title: 'Languages', detail: `${languages.length} added`, icon: Globe },
  ];

  return (
    <div className="space-y-4">
      <FormSectionToolbar
        count={courses.length + extracurricular.length + publications.length}
        countLabel="additional entries"
        statusText={`${completedCount}/9 Sections Complete`}
        statusTone={completedCount >= 5 ? 'success' : 'primary'}
      />

      {/* Coursework Entries Card Group */}
      <ResumeEntryCard
        icon={BookOpen}
        badgeLabel="Courses"
        title="Relevant Coursework"
        subtitle="Specialized academic or online courses"
        itemCountLabel={`${courses.length} added`}
        statusLabel="Optional"
        statusComplete={courses.length > 0}
        expanded={additionalOpen.courses}
        onToggleExpand={(next) => setAdditionalOpen((prev) => ({ ...prev, courses: next }))}
        headerExtra={
          <button
            type="button"
            onClick={() => {
              setAdditionalOpen((prev) => ({ ...prev, courses: true }));
              addCourse({ name: '', platform: '', completionDate: '', courseworkDetails: '' });
            }}
            className={BTN_COMPACT_PRIMARY_CLASS}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Course</span>
          </button>
        }
      >
        {courses.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">
            No courses added. Click Add Course above to include domain coursework (e.g., Distributed Systems).
          </p>
        ) : (
          <div className="space-y-3">
            {courses.map((c, idx) => (
              <div
                key={c.id || idx}
                className="p-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Course #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSectionItem('courses', idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move course up"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSectionItem('courses', idx, idx + 1)}
                      disabled={idx === courses.length - 1}
                      aria-label="Move course down"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCourse(c.id)}
                      aria-label="Delete course"
                      className={BTN_ICON_DANGER_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Course Name" required>
                    <input
                      type="text"
                      value={c.name || ''}
                      onChange={(e) => updateCourse(c.id, { name: e.target.value })}
                      placeholder="e.g., Distributed Systems (CS-402)"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                  <FormField label="Institution / Platform">
                    <input
                      type="text"
                      value={c.platform || ''}
                      onChange={(e) => updateCourse(c.id, { platform: e.target.value })}
                      placeholder="e.g., Coursera / IIT Madras"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        )}
      </ResumeEntryCard>

      {/* Extracurricular & Leadership */}
      <ResumeEntryCard
        icon={Users}
        badgeLabel="Leadership"
        title="Extracurricular Leadership"
        subtitle="Clubs, chapters & volunteering"
        itemCountLabel={`${extracurricular.length} added`}
        statusLabel="Optional"
        statusComplete={extracurricular.length > 0}
        expanded={additionalOpen.extracurricular}
        onToggleExpand={(next) => setAdditionalOpen((prev) => ({ ...prev, extracurricular: next }))}
        headerExtra={
          <button
            type="button"
            onClick={() => {
              setAdditionalOpen((prev) => ({ ...prev, extracurricular: true }));
              addExtracurricular({ role: '', organization: '', duration: '', impact: '' });
            }}
            className={BTN_COMPACT_PRIMARY_CLASS}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Activity</span>
          </button>
        }
      >
        {extracurricular.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">
            Optional: add club leadership, ACM/IEEE chapters, or community volunteering.
          </p>
        ) : (
          <div className="space-y-3">
            {extracurricular.map((ex, idx) => (
              <div
                key={ex.id || idx}
                className="p-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Activity #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSectionItem('extracurricular', idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move activity up"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSectionItem('extracurricular', idx, idx + 1)}
                      disabled={idx === extracurricular.length - 1}
                      aria-label="Move activity down"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExtracurricular(ex.id)}
                      aria-label="Delete activity"
                      className={BTN_ICON_DANGER_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Role / Position" required>
                    <input
                      type="text"
                      value={ex.role || ''}
                      onChange={(e) => updateExtracurricular(ex.id, { role: e.target.value })}
                      placeholder="e.g., Technical Lead"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                  <FormField label="Organization">
                    <input
                      type="text"
                      value={ex.organization || ''}
                      onChange={(e) => updateExtracurricular(ex.id, { organization: e.target.value })}
                      placeholder="e.g., Google Developer Student Club"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        )}
      </ResumeEntryCard>

      {/* Publications */}
      <ResumeEntryCard
        icon={BookMarked}
        badgeLabel="Research"
        title="Publications & Technical Writing"
        subtitle="Papers, journals, or engineering blogs"
        itemCountLabel={`${publications.length} added`}
        statusLabel="Optional"
        statusComplete={publications.length > 0}
        expanded={additionalOpen.publications}
        onToggleExpand={(next) => setAdditionalOpen((prev) => ({ ...prev, publications: next }))}
        headerExtra={
          <button
            type="button"
            onClick={() => {
              setAdditionalOpen((prev) => ({ ...prev, publications: true }));
              addPublication({ title: '', venue: '', date: '', link: '' });
            }}
            className={BTN_COMPACT_PRIMARY_CLASS}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Paper</span>
          </button>
        }
      >
        {publications.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#A8B5CA]">
            Optional: showcase published IEEE/ACM research papers or widely read engineering articles.
          </p>
        ) : (
          <div className="space-y-3">
            {publications.map((pub, idx) => (
              <div
                key={pub.id || idx}
                className="p-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Publication #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveSectionItem('publications', idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move publication up"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSectionItem('publications', idx, idx + 1)}
                      disabled={idx === publications.length - 1}
                      aria-label="Move publication down"
                      className={BTN_ICON_ACTION_CLASS}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePublication(pub.id)}
                      aria-label="Delete publication"
                      className={BTN_ICON_DANGER_CLASS}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Publication Title" required className="sm:col-span-2">
                    <input
                      type="text"
                      value={pub.title || ''}
                      onChange={(e) => updatePublication(pub.id, { title: e.target.value })}
                      placeholder="e.g., Hybrid Vector Retrieval for Domain LLMs"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                  <FormField label="Conference / Venue">
                    <input
                      type="text"
                      value={pub.venue || ''}
                      onChange={(e) => updatePublication(pub.id, { venue: e.target.value })}
                      placeholder="e.g., IEEE 2025"
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                  <FormField label="Link">
                    <input
                      type="url"
                      value={pub.link || ''}
                      onChange={(e) => updatePublication(pub.id, { link: e.target.value })}
                      placeholder="https://arxiv.org/..."
                      className={FORM_INPUT_CLASS}
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        )}
      </ResumeEntryCard>

      {/* Final Section Readiness Audit */}
      <ResumeEntryCard
        icon={Layers}
        badgeLabel="Review"
        title="Resume Section Verification"
        subtitle="Jump back to edit any section before opening Studio"
        itemCountLabel={`${completedCount}/9 done`}
        statusLabel={completedCount >= 5 ? 'Ready' : 'In Progress'}
        statusComplete={completedCount >= 5}
        defaultExpanded
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {reviewItems.map((item) => {
            const Icon = item.icon;
            const done = isSectionCompleted(item.step);
            return (
              <div
                key={item.step}
                className="p-3 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#111A29] flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      'w-4 h-4 shrink-0',
                      done ? 'text-emerald-500' : 'text-[#64748B] dark:text-[#A8B5CA]'
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#A8B5CA] truncate">
                      {item.detail}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStepClick(item.step)}
                  className={BTN_COMPACT_SECONDARY_CLASS}
                >
                  <Edit3 className="w-3 h-3 text-[#5064F5]" />
                  <span>Edit</span>
                </button>
              </div>
            );
          })}
        </div>
      </ResumeEntryCard>
    </div>
  );
};
