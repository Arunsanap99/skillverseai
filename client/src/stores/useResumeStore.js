/**
 * SkillVerse AI — Resume Builder Central Store
 *
 * Provides reactive resume state management, multi-section CRUD,
 * section reordering & visibility toggling, undo/redo history stack,
 * debounced cloud/local autosave, and student profile import.
 */

import { create } from 'zustand';
import {
  createBlankResume,
  createDefaultResume,
  sanitizeResumeData,
  isDummyValue,
  saveResumeToFirestore,
  saveResumeLocally,
  loadResumeLocally,
  loadResumesCatalogLocally,
  getCurrentUserId,
  normalizeResumeDesign,
  deleteResumeLocallyAndCloud,
  isResumeMeaningful,
  hasResumeUserContent,
  getTemplateDefaultDesign,
} from '../services/resumeService.js';
import { useStudentProfileStore } from './useStudentProfileStore.js';

let autosaveTimer = null;
const AUTOSAVE_DELAY_MS = 1000;

const loadSavedCustomTemplates = () => {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('skillverse_custom_templates') : null;
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const useResumeStore = create((set, get) => ({
  // Core resume document
  resume: createBlankResume('My Resume'),
  catalog: [],
  customTemplates: loadSavedCustomTemplates(),

  // Custom Templates Actions
  addCustomTemplate: (newTemplate) => {
    set((state) => {
      const updated = [newTemplate, ...state.customTemplates];
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('skillverse_custom_templates', JSON.stringify(updated));
        }
      } catch (e) { }
      return { customTemplates: updated };
    });
  },

  updateCustomTemplate: (id, updates) => {
    set((state) => {
      const updated = state.customTemplates.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
      );
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('skillverse_custom_templates', JSON.stringify(updated));
        }
      } catch (e) { }
      return { customTemplates: updated };
    });
  },

  deleteCustomTemplate: (id) => {
    set((state) => {
      const updated = state.customTemplates.filter((t) => t.id !== id);
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('skillverse_custom_templates', JSON.stringify(updated));
        }
      } catch (e) { }
      return { customTemplates: updated };
    });
  },

  // UI & Workspace state
  viewMode: 'landing', // 'landing' | 'templates' | 'editor'
  activeTab: 'write', // 'write' | 'design' | 'check'
  zoomLevel: 1.0,
  currentPage: 1,
  totalPages: 1,
  mobileView: 'editor', // 'editor' | 'preview'
  editorStyle: 'smooth',
  setViewMode: (mode) => set({ viewMode: mode }),

  // Persistence status
  saveStatus: 'saved', // 'saved' | 'saving' | 'unsaved'
  lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),

  // History stack for Undo / Redo
  past: [],
  future: [],

  // Set active tab
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Set mobile view
  setMobileView: (view) => set({ mobileView: view }),
  setEditorStyle: () => set({ editorStyle: 'smooth' }),

  // Zoom controls
  setZoomLevel: (zoom) => set({ zoomLevel: Math.max(0.28, Math.min(1.5, zoom)) }),
  zoomIn: () => set((state) => ({ zoomLevel: Math.min(1.5, Math.round((state.zoomLevel + 0.1) * 10) / 10) })),
  zoomOut: () => set((state) => ({ zoomLevel: Math.max(0.28, Math.round((state.zoomLevel - 0.1) * 10) / 10) })),
  resetZoom: () => set({ zoomLevel: 1.0 }),
  fitToWidth: () => set({ zoomLevel: 1.0 }),

  // Internal helper to push current state to past history
  _recordHistory: () => {
    const currentResume = JSON.parse(JSON.stringify(get().resume));
    set((state) => ({
      past: [currentResume, ...state.past.slice(0, 25)],
      future: [],
      saveStatus: 'unsaved',
    }));
    get().triggerAutosave();
  },

  // Undo action
  undo: () => {
    const { past, future, resume } = get();
    if (past.length === 0) return;
    const previous = past[0];
    const newPast = past.slice(1);
    const newFuture = [JSON.parse(JSON.stringify(resume)), ...future];
    set({
      resume: previous,
      past: newPast,
      future: newFuture,
      saveStatus: 'unsaved',
    });
    get().triggerAutosave();
  },

  // Redo action
  redo: () => {
    const { past, future, resume } = get();
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    const newPast = [JSON.parse(JSON.stringify(resume)), ...past];
    set({
      resume: next,
      past: newPast,
      future: newFuture,
      saveStatus: 'unsaved',
    });
    get().triggerAutosave();
  },

  // Trigger debounced autosave
  triggerAutosave: () => {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    const initialResume = get().resume;
    if (!initialResume?.isSavedByUser && !initialResume?.isImported && !hasResumeUserContent(initialResume)) {
      set({ saveStatus: 'saved' });
      return;
    }
    set({ saveStatus: 'unsaved' });

    autosaveTimer = setTimeout(async () => {
      const currentResume = get().resume;
      if (!currentResume?.isSavedByUser && !currentResume?.isImported && !hasResumeUserContent(currentResume)) {
        set({ saveStatus: 'saved' });
        return;
      }
      set({ saveStatus: 'saving' });
      const userId = getCurrentUserId();
      await saveResumeToFirestore(userId, currentResume);
      set({
        saveStatus: 'saved',
        lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        catalog: loadResumesCatalogLocally(userId),
      });
    }, AUTOSAVE_DELAY_MS);
  },

  // Manual save immediately
  saveNow: async () => {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    set({ saveStatus: 'saving' });
    const userId = getCurrentUserId();
    const currentResume = { ...get().resume, isSavedByUser: true };
    set({ resume: currentResume });
    await saveResumeToFirestore(userId, currentResume);
    set({
      saveStatus: 'saved',
      lastSavedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      catalog: loadResumesCatalogLocally(userId),
    });
  },

  // Initialize or load resume on startup
  initResume: (userId, resumeId) => {
    userId = userId || getCurrentUserId();
    set({ past: [], future: [] });
    const catalog = loadResumesCatalogLocally(userId);
    const cached = resumeId
      ? loadResumeLocally(userId, resumeId)
      : (loadResumeLocally(userId) || (catalog[0]?.id ? loadResumeLocally(userId, catalog[0].id) : null));
    if (cached && (cached.isSavedByUser || cached.isImported || hasResumeUserContent(cached))) {
      const cleanCached = cached.isRoleStarter ? cached : sanitizeResumeData(cached);
      set({
        resume: {
          ...cleanCached,
          isRoleStarter: Boolean(cached.isRoleStarter),
          languages: cleanCached.languages || [],
          sectionOrder: cleanCached.sectionOrder || [],
          sectionVisibility: cleanCached.sectionVisibility || {},
          design: normalizeResumeDesign(cleanCached.design),
        },
        catalog,
        saveStatus: 'saved',
      });
    } else {
      const newResume = createBlankResume('My Resume');
      set({
        resume: newResume,
        catalog,
        saveStatus: 'saved',
      });
    }
  },

  // Create new resume (always starts completely empty with no profile/cached defaults)
  createNewResume: (title = 'New Resume') => {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    const fresh = createBlankResume(title);
    set({
      resume: fresh,
      past: [],
      future: [],
      saveStatus: 'saved',
      viewMode: 'templates',
    });
  },

  // Switch to another resume
  switchResume: (resumeId) => {
    const userId = getCurrentUserId();
    const target = loadResumeLocally(userId, resumeId);
    if (target) {
      set({
        resume: {
          ...target,
          languages: target.languages || [],
          sectionOrder: target.sectionOrder || [],
          sectionVisibility: target.sectionVisibility || {},
          design: normalizeResumeDesign(target.design),
        },
        viewMode: 'editor',
        past: [],
        future: [],
        saveStatus: 'saved',
      });
      localStorage.setItem(`skillverse_resume_${userId}_active_id`, resumeId);
    }
  },

  // Duplicate an existing resume
  duplicateResume: (resumeId) => {
    get()._recordHistory();
    const userId = getCurrentUserId();
    const source = loadResumeLocally(userId, resumeId) || get().resume;
    const duplicated = {
      ...JSON.parse(JSON.stringify(source)),
      id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: `${source.title || 'Resume'} (Copy)`,
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    set({ resume: duplicated, saveStatus: 'unsaved', viewMode: 'editor' });
    get().triggerAutosave();
  },

  // Delete resume
  deleteResume: async (resumeId) => {
    const userId = getCurrentUserId();
    const currentViewMode = get().viewMode;
    const remainingCatalog = await deleteResumeLocallyAndCloud(userId, resumeId);
    set({ catalog: remainingCatalog });

    // If the active resume was deleted, switch to another or create new, but stay in current viewMode!
    if (get().resume?.id === resumeId) {
      if (remainingCatalog.length > 0) {
        const nextId = remainingCatalog[0].id;
        const target = loadResumeLocally(userId, nextId);
        if (target) {
          set({
            resume: {
              ...target,
              design: normalizeResumeDesign(target.design),
            },
            viewMode: currentViewMode,
            saveStatus: 'saved',
          });
          localStorage.setItem(`skillverse_resume_${userId}_active_id`, nextId);
        }
      } else {
        const fresh = createBlankResume('My Resume');
        set({
          resume: fresh,
          viewMode: currentViewMode,
          saveStatus: 'unsaved',
        });
      }
    }
  },

  // Rename any resume by id
  renameResume: (resumeId, newTitle) => {
    if (!newTitle || !newTitle.trim()) return;
    const trimmed = newTitle.trim();
    const userId = getCurrentUserId();
    const currentResume = get().resume;

    // Update active resume if matched
    if (currentResume.id === resumeId) {
      set((state) => ({
        resume: { ...state.resume, title: trimmed },
      }));
      get().triggerAutosave();
    } else {
      // Update target in local storage & catalog
      const target = loadResumeLocally(userId, resumeId);
      if (target) {
        target.title = trimmed;
        target.lastUpdated = new Date().toISOString();
        saveResumeLocally(userId, target);
      }
    }
    // Update catalog state
    const updatedCatalog = (get().catalog || []).map((c) =>
      c.id === resumeId ? { ...c, title: trimmed, lastUpdated: new Date().toISOString() } : c
    );
    set({ catalog: updatedCatalog });
  },

  // Clean up duplicate empty drafts (purges all unimported and unbuilt drafts)
  cleanupEmptyDrafts: async () => {
    const userId = getCurrentUserId();
    const currentViewMode = get().viewMode;
    const stateCatalog = get().catalog || [];
    const catalog = stateCatalog.length > 0 ? stateCatalog : loadResumesCatalogLocally(userId);
    if (catalog.length === 0) return;
    const activeResume = get().resume;
    const activeId = activeResume?.id;

    // Filter meaningful vs unbuilt drafts
    const meaningfulItems = [];
    const idsToDelete = [];
    const seenTitles = new Set();

    for (const item of catalog) {
      const data = loadResumeLocally(userId, item.id) || (item.id === activeId ? activeResume : null);
      const isMeaningful = isResumeMeaningful(data);

      if (isMeaningful) {
        const titleKey = (data?.title || item.title || '').trim().toLowerCase();
        if (!seenTitles.has(titleKey)) {
          seenTitles.add(titleKey);
          meaningfulItems.push({ id: item.id, data });
        } else {
          idsToDelete.push(item.id);
        }
      } else {
        idsToDelete.push(item.id);
      }
    }

    // 1. Immediately prune local storage catalog & items
    const cleanCatalog = meaningfulItems.map((m) => ({
      id: m.id,
      title: m.data?.title || 'Resume',
      lastUpdated: m.data?.lastUpdated || new Date().toISOString(),
      template: m.data?.design?.template || 'modern',
      isImported: Boolean(m.data?.isImported),
      isSavedByUser: Boolean(m.data?.isSavedByUser),
    }));

    try {
      localStorage.setItem(`skillverse_resume_${userId}_catalog`, JSON.stringify(cleanCatalog));
      idsToDelete.forEach((id) => {
        localStorage.removeItem(`skillverse_resume_${userId}_${id}`);
      });
    } catch (e) {
      console.warn('LocalStorage cleanup warning:', e);
    }

    // 2. Parallel non-blocking deletion from Cloud Firestore
    if (idsToDelete.length > 0) {
      Promise.allSettled(idsToDelete.map((id) => deleteResumeLocallyAndCloud(userId, id))).catch(() => { });
    }

    // 3. Set best active resume
    const bestResume = meaningfulItems.find((m) => m.data?.isImported)?.data || meaningfulItems[0]?.data;
    if (bestResume) {
      set({
        resume: {
          ...bestResume,
          design: normalizeResumeDesign(bestResume.design),
        },
        catalog: cleanCatalog,
        viewMode: currentViewMode,
      });
      localStorage.setItem(`skillverse_resume_${userId}_active_id`, bestResume.id);
    } else {
      set({ catalog: cleanCatalog, viewMode: currentViewMode });
    }
  },

  // Clear all drafts except imported or user-built resumes
  clearAllDrafts: async () => {
    const userId = getCurrentUserId();
    const currentViewMode = get().viewMode;
    const catalog = get().catalog || [];
    const idsToDelete = catalog.filter((c) => !c.isImported && !c.isSavedByUser).map((c) => c.id);

    try {
      const cleanCatalog = catalog.filter((c) => c.isImported || c.isSavedByUser);
      localStorage.setItem(`skillverse_resume_${userId}_catalog`, JSON.stringify(cleanCatalog));
      idsToDelete.forEach((id) => {
        localStorage.removeItem(`skillverse_resume_${userId}_${id}`);
      });
      set({ catalog: cleanCatalog });
    } catch (e) {
      console.warn('Clear drafts error:', e);
    }

    if (idsToDelete.length > 0) {
      Promise.allSettled(idsToDelete.map((id) => deleteResumeLocallyAndCloud(userId, id))).catch(() => { });
    }
  },

  // Apply template directly with its authentic layout, typography, colors, and margins
  applyTemplate: (templateId, accentColor, customDesign = null) => {
    const currentResume = get().resume || {};
    const hasContent = hasResumeUserContent(currentResume);

    let defaultDesign = customDesign;
    if (!defaultDesign) {
      const customFound = (get().customTemplates || []).find((t) => t.id === templateId);
      if (customFound && customFound.design) {
        defaultDesign = { ...customFound.design };
      } else {
        defaultDesign = getTemplateDefaultDesign(templateId);
      }
    }

    if (hasContent || currentResume.isRoleStarter) {
      get()._recordHistory();
      // Preserve intentional Role Starter data without stripping starter companies; otherwise sanitize user draft
      const cleanResume = currentResume.isRoleStarter
        ? currentResume
        : sanitizeResumeData(currentResume);
      set({
        resume: {
          ...cleanResume,
          templateSelected: true,
          isRoleStarter: Boolean(currentResume.isRoleStarter),
          design: {
            ...defaultDesign,
            ...(accentColor ? { accentColor } : {}),
          },
        },
        saveStatus: 'unsaved',
      });
      get().triggerAutosave();
    } else {
      // User chooses template first: start with a completely clean blank slate (never auto-fill information)
      const fresh = createBlankResume(currentResume.title || 'My Resume');

      set({
        resume: {
          ...fresh,
          templateSelected: true,
          isRoleStarter: false,
          design: {
            ...defaultDesign,
            ...(accentColor ? { accentColor } : {}),
          },
        },
        saveStatus: 'saved',
      });
    }
  },

  // Clear any dummy/sample mock data and start with clean blank fields
  clearDummyData: () => {
    const currentResume = get().resume || {};
    const fresh = createBlankResume(currentResume.title || 'My Resume');
    const reset = {
      ...fresh,
      id: currentResume.id || fresh.id,
      design: currentResume.design || fresh.design,
      isSavedByUser: true,
      isRoleStarter: false,
    };
    set({ resume: reset, saveStatus: 'unsaved' });
    get().triggerAutosave();
  },

  // Reset current template design to its original styling
  resetTemplateDesign: () => {
    get()._recordHistory();
    const currentTemplate = get().resume?.design?.template || 'modern';
    const customFound = (get().customTemplates || []).find((t) => t.id === currentTemplate);
    const originalDesign = customFound?.design || getTemplateDefaultDesign(currentTemplate);

    set((state) => ({
      resume: {
        ...state.resume,
        design: originalDesign,
      },
    }));
    get().triggerAutosave();
  },

  // Update Resume Title
  setResumeTitle: (title) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        title,
      },
    }));
  },

  // 1. Personal Information
  updatePersonal: (field, value) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        personal: {
          ...state.resume.personal,
          [field]: value,
        },
      },
    }));
  },

  // 2. Summary
  updateSummary: (summary) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        summary,
      },
    }));
  },

  // 3. Education
  addEducation: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `edu_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      institution: entry.institution || 'University Name',
      degree: entry.degree || 'Bachelor of Technology',
      fieldOfStudy: entry.fieldOfStudy || 'Computer Science',
      location: entry.location || '',
      startDate: entry.startDate || '2022',
      endDate: entry.endDate || '2026',
      score: entry.score || '',
      description: entry.description || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        education: [newEntry, ...state.resume.education],
      },
    }));
  },
  updateEducation: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        education: state.resume.education.map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteEducation: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        education: state.resume.education.filter((item) => item.id !== id),
      },
    }));
  },

  // 4. Skills (Categories + Skill items)
  addSkillCategory: (categoryName = 'New Skill Category') => {
    get()._recordHistory();
    const newCat = {
      id: `sk_cat_${Date.now()}`,
      category: categoryName,
      skills: [],
    };
    set((state) => ({
      resume: {
        ...state.resume,
        skills: [...state.resume.skills, newCat],
      },
    }));
    get().triggerAutosave();
  },
  updateSkillCategoryName: (catId, newName) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        skills: state.resume.skills.map((cat) =>
          cat.id === catId ? { ...cat, category: newName } : cat
        ),
      },
    }));
  },
  deleteSkillCategory: (catId) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        skills: state.resume.skills.filter((cat) => cat.id !== catId),
      },
    }));
  },
  addSkillToCategory: (catId, skillName) => {
    if (!skillName.trim()) return;
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        skills: state.resume.skills.map((cat) =>
          cat.id === catId
            ? { ...cat, skills: [...cat.skills, skillName.trim()] }
            : cat
        ),
      },
    }));
  },
  removeSkillFromCategory: (catId, skillIndex) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        skills: state.resume.skills.map((cat) =>
          cat.id === catId
            ? { ...cat, skills: cat.skills.filter((_, idx) => idx !== skillIndex) }
            : cat
        ),
      },
    }));
  },
  reorderSkillsInCategory: (catId, reorderedSkills) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        skills: state.resume.skills.map((cat) =>
          cat.id === catId ? { ...cat, skills: reorderedSkills } : cat
        ),
      },
    }));
  },

  // 5. Experience
  addExperience: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `exp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      position: entry.position || 'Software Engineer',
      company: entry.company || 'Company Name',
      location: entry.location || '',
      employmentType: entry.employmentType || 'Full-time',
      startDate: entry.startDate || 'Jan 2025',
      endDate: entry.endDate || 'Present',
      currentlyWorking: entry.currentlyWorking ?? true,
      responsibilities: entry.responsibilities || [
        'Developed scalable microservices utilizing Node.js and Redis.',
        'Collaborated with cross-functional teams to deliver production-ready features.',
      ],
      technologies: entry.technologies || ['JavaScript', 'React', 'Node.js'],
    };
    set((state) => ({
      resume: {
        ...state.resume,
        experience: [newEntry, ...state.resume.experience],
      },
    }));
  },
  updateExperience: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteExperience: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.filter((item) => item.id !== id),
      },
    }));
  },
  addExperienceBullet: (expId, bulletText = '') => {
    const cleanText = typeof bulletText === 'string' ? bulletText.trim() : '';
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.map((item) =>
          item.id === expId
            ? { ...item, responsibilities: [...(item.responsibilities || []), cleanText] }
            : item
        ),
      },
    }));
  },
  updateExperienceBullet: (expId, bulletIndex, newText) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.map((item) =>
          item.id === expId
            ? {
              ...item,
              responsibilities: item.responsibilities.map((b, idx) =>
                idx === bulletIndex ? newText : b
              ),
            }
            : item
        ),
      },
    }));
  },
  deleteExperienceBullet: (expId, bulletIndex) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.map((item) =>
          item.id === expId
            ? {
              ...item,
              responsibilities: item.responsibilities.filter((_, idx) => idx !== bulletIndex),
            }
            : item
        ),
      },
    }));
  },

  // 6. Projects
  addProject: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `proj_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: entry.title || 'Project Title',
      description: entry.description || 'Engineered high-performance solution with modern architecture.',
      technologies: entry.technologies || ['React', 'Node.js', 'PostgreSQL'],
      github: entry.github || '',
      liveDemo: entry.liveDemo || entry.demo || '',
      duration: entry.duration || '2025',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        projects: [newEntry, ...state.resume.projects],
      },
    }));
  },
  updateProject: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        projects: state.resume.projects.map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteProject: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        projects: state.resume.projects.filter((item) => item.id !== id),
      },
    }));
  },

  // 7. Achievements
  addAchievement: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `ach_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: entry.title || 'Achievement Title',
      issuer: entry.issuer || entry.organization || '',
      date: entry.date || '2025',
      description: entry.description || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        achievements: [newEntry, ...(state.resume.achievements || [])],
      },
    }));
  },
  updateAchievement: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        achievements: (state.resume.achievements || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteAchievement: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        achievements: (state.resume.achievements || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 8. Certifications
  addCertification: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `cert_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: entry.name || 'Certification Name',
      issuer: entry.issuer || 'Issuing Authority',
      issueDate: entry.issueDate || '2025',
      expirationDate: entry.expirationDate || '',
      credentialId: entry.credentialId || '',
      credentialUrl: entry.credentialUrl || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        certifications: [newEntry, ...(state.resume.certifications || [])],
      },
    }));
  },
  updateCertification: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        certifications: (state.resume.certifications || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteCertification: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        certifications: (state.resume.certifications || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 9. Courses
  addCourse: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `crs_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: entry.title || 'Course Title',
      institution: entry.institution || 'Platform / College',
      date: entry.date || '2025',
      skillsLearned: entry.skillsLearned || '',
      certificateUrl: entry.certificateUrl || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        courses: [newEntry, ...(state.resume.courses || [])],
      },
    }));
  },
  updateCourse: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        courses: (state.resume.courses || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteCourse: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        courses: (state.resume.courses || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 10. Extracurricular Activities
  addExtracurricular: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `extra_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      role: entry.role || 'Role / Position',
      organization: entry.organization || 'Club / Organization',
      date: entry.date || '2025',
      description: entry.description || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        extracurricular: [newEntry, ...(state.resume.extracurricular || [])],
      },
    }));
  },
  updateExtracurricular: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        extracurricular: (state.resume.extracurricular || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteExtracurricular: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        extracurricular: (state.resume.extracurricular || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 11. Publications
  addPublication: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `pub_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: entry.title || 'Publication Title',
      publisher: entry.publisher || 'Conference / Journal',
      date: entry.date || '2025',
      link: entry.link || '',
      summary: entry.summary || '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        publications: [newEntry, ...(state.resume.publications || [])],
      },
    }));
  },
  updatePublication: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        publications: (state.resume.publications || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deletePublication: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        publications: (state.resume.publications || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 12. Languages
  addLanguage: (entry = {}) => {
    get()._recordHistory();
    const newEntry = {
      id: `lang_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: entry.name || 'New Language',
      proficiency: entry.proficiency || 'Intermediate',
    };
    set((state) => {
      const currentOrder = state.resume.sectionOrder || [];
      const hasOrder = currentOrder.includes('languages');
      return {
        resume: {
          ...state.resume,
          languages: [...(state.resume.languages || []), newEntry],
          sectionOrder: hasOrder ? currentOrder : [...currentOrder, 'languages'],
          sectionVisibility: {
            ...state.resume.sectionVisibility,
            languages: true,
          },
        },
      };
    });
  },
  updateLanguage: (id, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        languages: (state.resume.languages || []).map((item) =>
          item.id === id ? { ...item, ...data } : item
        ),
      },
    }));
  },
  deleteLanguage: (id) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        languages: (state.resume.languages || []).filter((item) => item.id !== id),
      },
    }));
  },

  // 13. Custom Sections
  addCustomSection: (title = 'Custom Section') => {
    get()._recordHistory();
    const sectionKey = `custom_${Date.now()}`;
    const newSection = {
      id: sectionKey,
      title,
      items: [
        {
          id: `item_${Date.now()}`,
          title: 'Section Entry Title',
          subtitle: 'Organization / Subtitle',
          date: '2025',
          description: 'Description of key contributions or outcomes.',
        },
      ],
    };
    set((state) => ({
      resume: {
        ...state.resume,
        customSections: [...(state.resume.customSections || []), newSection],
        sectionOrder: [...state.resume.sectionOrder, sectionKey],
        sectionVisibility: {
          ...state.resume.sectionVisibility,
          [sectionKey]: true,
        },
      },
    }));
  },
  updateCustomSectionTitle: (sectionId, newTitle) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        customSections: (state.resume.customSections || []).map((sec) =>
          sec.id === sectionId ? { ...sec, title: newTitle } : sec
        ),
      },
    }));
  },
  deleteCustomSection: (sectionId) => {
    get()._recordHistory();
    set((state) => {
      const newVisibility = { ...state.resume.sectionVisibility };
      delete newVisibility[sectionId];
      return {
        resume: {
          ...state.resume,
          customSections: (state.resume.customSections || []).filter((sec) => sec.id !== sectionId),
          sectionOrder: state.resume.sectionOrder.filter((key) => key !== sectionId),
          sectionVisibility: newVisibility,
        },
      };
    });
  },
  addCustomSectionItem: (sectionId) => {
    get()._recordHistory();
    const newItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: 'New Entry',
      subtitle: '',
      date: '',
      description: '',
    };
    set((state) => ({
      resume: {
        ...state.resume,
        customSections: (state.resume.customSections || []).map((sec) =>
          sec.id === sectionId ? { ...sec, items: [...sec.items, newItem] } : sec
        ),
      },
    }));
  },
  updateCustomSectionItem: (sectionId, itemId, data) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        customSections: (state.resume.customSections || []).map((sec) =>
          sec.id === sectionId
            ? {
              ...sec,
              items: sec.items.map((item) => (item.id === itemId ? { ...item, ...data } : item)),
            }
            : sec
        ),
      },
    }));
  },
  deleteCustomSectionItem: (sectionId, itemId) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        customSections: (state.resume.customSections || []).map((sec) =>
          sec.id === sectionId
            ? {
              ...sec,
              items: sec.items.filter((item) => item.id !== itemId),
            }
            : sec
        ),
      },
    }));
  },

  // Reordering & Visibility
  toggleSectionVisibility: (sectionKey) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        sectionVisibility: {
          ...state.resume.sectionVisibility,
          [sectionKey]: !state.resume.sectionVisibility[sectionKey],
        },
      },
    }));
  },
  moveSectionUp: (sectionKey) => {
    const { sectionOrder } = get().resume;
    const index = sectionOrder.indexOf(sectionKey);
    if (index <= 0) return;
    get()._recordHistory();
    const newOrder = [...sectionOrder];
    const temp = newOrder[index - 1];
    newOrder[index - 1] = newOrder[index];
    newOrder[index] = temp;
    set((state) => ({
      resume: {
        ...state.resume,
        sectionOrder: newOrder,
      },
    }));
  },
  moveSectionDown: (sectionKey) => {
    const { sectionOrder } = get().resume;
    const index = sectionOrder.indexOf(sectionKey);
    if (index === -1 || index >= sectionOrder.length - 1) return;
    get()._recordHistory();
    const newOrder = [...sectionOrder];
    const temp = newOrder[index + 1];
    newOrder[index + 1] = newOrder[index];
    newOrder[index] = temp;
    set((state) => ({
      resume: {
        ...state.resume,
        sectionOrder: newOrder,
      },
    }));
  },

  // Generic list-item reorder across any resume array section (education, experience, skills, projects, etc.)
  moveSectionItem: (sectionKey, fromIndex, toIndex) => {
    const list = get().resume?.[sectionKey];
    if (!Array.isArray(list)) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    get()._recordHistory();
    const updated = [...list];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    set((state) => ({
      resume: {
        ...state.resume,
        [sectionKey]: updated,
      },
    }));
    get().triggerAutosave();
  },

  // Reorder bullets inside an experience item
  moveExperienceBullet: (expId, fromIndex, toIndex) => {
    const exp = (get().resume?.experience || []).find((e) => e.id === expId);
    const bullets = exp?.responsibilities;
    if (!Array.isArray(bullets)) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= bullets.length ||
      toIndex >= bullets.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    get()._recordHistory();
    const updated = [...bullets];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    set((state) => ({
      resume: {
        ...state.resume,
        experience: state.resume.experience.map((item) =>
          item.id === expId ? { ...item, responsibilities: updated } : item
        ),
      },
    }));
    get().triggerAutosave();
  },

  // Design Settings
  updateDesignSettings: (newSettings) => {
    get()._recordHistory();
    set((state) => ({
      resume: {
        ...state.resume,
        design: {
          ...state.resume.design,
          ...newSettings,
        },
      },
    }));
  },

  // Import from Student Profile
  importFromStudentProfile: (selectedKeys, mode = 'merge') => {
    const profile = useStudentProfileStore.getState();
    if (!profile) return;
    get()._recordHistory();

    set((state) => {
      const current = state.resume;
      const updated = { ...current };

      if (selectedKeys.personal && profile.personalInfo) {
        updated.personal = {
          ...updated.personal,
          fullName: profile.personalInfo.fullName || profile.personalInfo.displayName || updated.personal.fullName,
          headline: profile.personalInfo.headline || updated.personal.headline,
          email: profile.personalInfo.email || updated.personal.email,
          phone: profile.personalInfo.phone || updated.personal.phone,
          location: profile.personalInfo.location || updated.personal.location,
          github: profile.personalInfo.github || updated.personal.github,
          linkedin: profile.personalInfo.linkedin || updated.personal.linkedin,
          portfolio: profile.personalInfo.portfolio || updated.personal.portfolio,
        };
        if (profile.personalInfo.bio) {
          updated.summary = profile.personalInfo.bio;
        }
      }

      if (selectedKeys.education && profile.education?.history) {
        const importedEdu = profile.education.history.map((h, idx) => ({
          id: `imp_edu_${Date.now()}_${idx}`,
          institution: h.institution || profile.education.college || 'University',
          degree: h.degree || profile.education.degree || 'Degree',
          fieldOfStudy: profile.education.specialization || '',
          location: 'India',
          startDate: h.duration?.split('-')[0]?.trim() || '2022',
          endDate: h.duration?.split('-')[1]?.trim() || '2026',
          score: h.score || `${profile.education.cgpa} CGPA`,
          description: h.details || '',
        }));
        updated.education = mode === 'replace' ? importedEdu : [...importedEdu, ...updated.education];
        updated.sectionVisibility.education = true;
      }

      if (selectedKeys.skills && profile.skills?.length > 0) {
        // Group skills by category
        const groups = {};
        profile.skills.forEach((s) => {
          const cat = s.category || 'General';
          if (!groups[cat]) groups[cat] = [];
          groups[cat].push(s.name);
        });
        const importedSkills = Object.entries(groups).map(([cat, skillList], idx) => ({
          id: `imp_sk_${Date.now()}_${idx}`,
          category: cat,
          skills: skillList,
        }));
        updated.skills = mode === 'replace' ? importedSkills : [...importedSkills, ...updated.skills];
        updated.sectionVisibility.skills = true;
      }

      if (selectedKeys.experience && profile.experiences?.length > 0) {
        const importedExp = profile.experiences.map((exp, idx) => ({
          id: `imp_exp_${Date.now()}_${idx}`,
          position: exp.role || 'Role',
          company: exp.company || 'Company',
          location: exp.location || '',
          employmentType: exp.type || 'Full-time',
          startDate: exp.duration?.split('-')[0]?.trim() || '2025',
          endDate: exp.duration?.split('-')[1]?.split('(')[0]?.trim() || 'Present',
          currentlyWorking: exp.duration?.toLowerCase().includes('present') || false,
          responsibilities: exp.responsibilities || [],
          technologies: exp.technologies || [],
        }));
        updated.experience = mode === 'replace' ? importedExp : [...importedExp, ...updated.experience];
        updated.sectionVisibility.experience = true;
      }

      if (selectedKeys.projects && profile.projects?.length > 0) {
        const importedProj = profile.projects.map((p, idx) => ({
          id: `imp_proj_${Date.now()}_${idx}`,
          title: p.title || 'Project',
          description: p.description || '',
          technologies: p.technologies || [],
          github: p.github || '',
          liveDemo: p.demo || '',
          duration: '2025',
        }));
        updated.projects = mode === 'replace' ? importedProj : [...importedProj, ...updated.projects];
        updated.sectionVisibility.projects = true;
      }

      if (selectedKeys.certifications && profile.certifications?.length > 0) {
        const importedCerts = profile.certifications.map((c, idx) => ({
          id: `imp_cert_${Date.now()}_${idx}`,
          name: c.name || 'Certification',
          issuer: c.issuer || '',
          issueDate: c.issueDate || '2025',
          expirationDate: '',
          credentialId: c.credentialId || '',
          credentialUrl: c.credentialUrl || '',
        }));
        updated.certifications = mode === 'replace' ? importedCerts : [...importedCerts, ...(updated.certifications || [])];
        updated.sectionVisibility.certifications = true;
      }

      if (selectedKeys.achievements && profile.achievements?.length > 0) {
        const importedAch = profile.achievements.map((a, idx) => ({
          id: `imp_ach_${Date.now()}_${idx}`,
          title: a.title || 'Achievement',
          issuer: a.organization || '',
          date: a.date || '2025',
          description: a.description || '',
        }));
        updated.achievements = mode === 'replace' ? importedAch : [...importedAch, ...(updated.achievements || [])];
        updated.sectionVisibility.achievements = true;
      }

      updated.isImported = true;
      updated.isSavedByUser = true;
      return { resume: updated, saveStatus: 'saved' };
    });

    get().saveNow();
  },

  // Import Parsed Resume from Upload or Role Starter
  importParsedResume: (parsedData, targetTitle = 'Uploaded Resume') => {
    const isStarter = Boolean(parsedData.isRoleStarter || parsedData.id?.startsWith('ex_'));
    const defaultData = createDefaultResume();
    const profileState = useStudentProfileStore.getState();
    const personalDefaults = profileState?.personalInfo || {};

    const effectiveFullName = !isDummyValue(personalDefaults.fullName) ? (personalDefaults.fullName || '') : '';
    const effectiveEmail = !isDummyValue(personalDefaults.email) ? (personalDefaults.email || '') : '';
    const effectivePhone = !isDummyValue(personalDefaults.phone) ? (personalDefaults.phone || '') : '';
    const effectiveLocation = !isDummyValue(personalDefaults.location) ? (personalDefaults.location || '') : '';

    const starterDesign = parsedData.templateId
      ? {
        ...getTemplateDefaultDesign(parsedData.templateId),
        ...(parsedData.accentColor ? { accentColor: parsedData.accentColor } : {}),
        ...(parsedData.fontFamily ? { fontFamily: parsedData.fontFamily } : {}),
      }
      : defaultData.design;

    const pData = parsedData.personal || {};
    const pick = (a, b) => {
      const val = a || b || '';
      return !isDummyValue(val) ? val : '';
    };

    const experience = Array.isArray(parsedData.experience)
      ? parsedData.experience.map((exp, idx) => ({
        id: `upl_exp_${Date.now()}_${idx}`,
        position: exp.position || '',
        company: exp.company || '',
        location: exp.location || '',
        employmentType: exp.employmentType || '',
        startDate: exp.startDate || '',
        endDate: exp.endDate || (exp.currentlyWorking ? 'Present' : ''),
        currentlyWorking: Boolean(exp.currentlyWorking),
        responsibilities: Array.isArray(exp.responsibilities) ? exp.responsibilities : [],
        technologies: Array.isArray(exp.technologies) ? exp.technologies : [],
      }))
      : [];

    const education = Array.isArray(parsedData.education)
      ? parsedData.education.map((edu, idx) => ({
        id: `upl_edu_${Date.now()}_${idx}`,
        institution: edu.institution || '',
        degree: edu.degree || '',
        fieldOfStudy: edu.fieldOfStudy || '',
        location: edu.location || '',
        startDate: edu.startDate || '',
        endDate: edu.endDate || '',
        score: edu.score || '',
        description: edu.description || '',
      }))
      : [];

    const skills = Array.isArray(parsedData.skills)
      ? parsedData.skills.map((sk, idx) => ({
        id: `upl_sk_${Date.now()}_${idx}`,
        category: sk.category || 'Technical Skills',
        skills: Array.isArray(sk.skills) ? sk.skills : [],
      })).filter((sk) => sk.skills.length > 0)
      : [];

    const projects = Array.isArray(parsedData.projects)
      ? parsedData.projects.map((p, idx) => ({
        id: `upl_proj_${Date.now()}_${idx}`,
        title: p.title || '',
        description: p.description || '',
        technologies: Array.isArray(p.technologies) ? p.technologies : [],
        github: p.github || '',
        liveDemo: p.liveDemo || '',
        duration: p.duration || '',
      }))
      : [];

    const certifications = Array.isArray(parsedData.certifications)
      ? parsedData.certifications.map((c, idx) => ({
        id: `upl_cert_${Date.now()}_${idx}`,
        name: c.name || '',
        issuer: c.issuer || '',
        issueDate: c.issueDate || '',
        expirationDate: c.expirationDate || '',
        credentialId: c.credentialId || '',
        credentialUrl: c.credentialUrl || '',
      }))
      : [];

    const achievements = Array.isArray(parsedData.achievements)
      ? parsedData.achievements.map((a, idx) => ({
        id: `upl_ach_${Date.now()}_${idx}`,
        title: a.title || '',
        issuer: a.issuer || '',
        date: a.date || '',
        description: a.description || '',
      }))
      : [];

    const courses = Array.isArray(parsedData.courses) ? parsedData.courses : [];
    const languages = Array.isArray(parsedData.languages) ? parsedData.languages : [];
    const extracurricular = Array.isArray(parsedData.extracurricular) ? parsedData.extracurricular : [];
    const publications = Array.isArray(parsedData.publications) ? parsedData.publications : [];
    const summaryText = typeof parsedData.summary === 'string' && !isDummyValue(parsedData.summary) ? parsedData.summary : '';

    const newResume = {
      ...defaultData,
      id: `resume_${Date.now()}`,
      title: targetTitle || 'Uploaded Resume',
      isImported: true,
      isRoleStarter: isStarter,
      isSavedByUser: true,
      lastUpdated: new Date().toISOString(),
      design: normalizeResumeDesign(starterDesign),
      sectionVisibility: {
        personal: true,
        summary: Boolean(summaryText),
        experience: experience.length > 0,
        education: education.length > 0,
        skills: skills.length > 0,
        projects: projects.length > 0,
        certifications: certifications.length > 0,
        achievements: achievements.length > 0,
        languages: languages.length > 0,
        courses: courses.length > 0,
        extracurricular: extracurricular.length > 0,
        publications: publications.length > 0,
      },
      personal: {
        fullName: pick(parsedData.fullName, pData.fullName) || effectiveFullName || '',
        headline: pick(parsedData.headline || parsedData.roleHeadline, pData.headline) || '',
        email: pick(parsedData.email, pData.email) || effectiveEmail || '',
        phone: pick(parsedData.phone, pData.phone) || effectivePhone || '',
        location: pick(parsedData.location, pData.location) || effectiveLocation || '',
        website: pick(parsedData.website, pData.website) || '',
        portfolio: pick(parsedData.portfolio, pData.portfolio) || '',
        linkedin: pick(parsedData.linkedin, pData.linkedin) || '',
        github: pick(parsedData.github, pData.github) || '',
      },
      summary: summaryText,
      experience,
      education,
      skills,
      projects,
      certifications,
      achievements,
      courses,
      languages,
      extracurricular,
      publications,
    };

    set((state) => ({
      resume: newResume,
      catalog: [newResume, ...(state.catalog || []).filter((c) => c.id !== newResume.id)],
      viewMode: 'editor',
      saveStatus: 'unsaved',
      past: [],
      future: [],
    }));

    get().saveNow();
  },
}));

