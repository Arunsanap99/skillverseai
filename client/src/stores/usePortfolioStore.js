import { PORTFOLIO_SECTIONS } from '../data/portfolioSchema';
/**
 * SkillVerse AI — Portfolio Editor Store (Phase 2)
 *
 * Manages editor state: content, design, template, history (undo/redo),
 * active section, preview device, and autosave to the server.
 *
 * Content and design are stored separately so template switching preserves
 * user content (content) while changing layout/typography/color (design).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { portfolioApi } from '../services/portfolioApi';
import {
  DEFAULT_CONTENT,
  DEFAULT_DESIGN,
  normalizeContent,
  validatePortfolio,
  defaultDesignForTemplate,
  isImplementedTemplate,
} from '../data/portfolioSchema';
import { useAuthStore } from './useAuthStore';

const SECTION_ORDER_KEY = 'skillverse_portfolio_section_order';

const initialState = () => ({
  // Editor UI
  isLoading: false,
  error: null,
  isSaving: false,
  saveStatus: 'idle', // idle | saving | saved | error
  lastSavedAt: null,

  // Portfolio metadata
  portfolios: [],
  publishedPortfolios: [],
  activePortfolioId: null,
  name: 'Untitled Portfolio',
  isDraft: true,
  version: 1,

  // Editable content (shared schema)
  content: { ...DEFAULT_CONTENT },
  design: { ...DEFAULT_DESIGN },
  templateId: 'minimal-professional-classic',

  // Section management
  visibleSections: [...DEFAULT_DESIGN.visibleSections],
  activeSectionId: null,

  // Preview
  previewDevice: 'desktop', // desktop | tablet | mobile

  // Publishing
  isPublishing: false,
  publishError: null,

  // SEO & custom domain
  seo: {
    metaTitle: '',
    metaDescription: '',
    ogImage: '',
    favicon: '',
  },
  customHeadHtml: '',
  customDomain: '',

  // Undo/redo history (stores {content, design, name, visibleSections})
  history: [],
  historyIndex: -1,
  maxHistory: 50,

  // Inline edit
  editingField: null, // { section, field, index? }
});

const pushHistory = (set, get) => {
  const state = get();
  const entry = {
    content: JSON.parse(JSON.stringify(state.content)),
    design: JSON.parse(JSON.stringify(state.design)),
    name: state.name,
    visibleSections: [...state.visibleSections],
  };
  const nextHistory = state.history.slice(0, state.historyIndex + 1);
  nextHistory.push(entry);
  if (nextHistory.length > state.maxHistory) nextHistory.shift();
  set({
    history: nextHistory,
    historyIndex: nextHistory.length - 1,
  });
};

export const usePortfolioStore = create(
  persist(
    (set, get) => ({
      ...initialState(),

      // ----- Lifecycle -----
      initialize: (portfolio) => {
        if (!portfolio) {
          set({
            content: { ...DEFAULT_CONTENT },
            design: { ...DEFAULT_DESIGN },
            templateId: DEFAULT_DESIGN.templateId,
            visibleSections: [...DEFAULT_DESIGN.visibleSections],
            name: 'Untitled Portfolio',
            isDraft: true,
            version: 1,
            activePortfolioId: null,
            history: [],
            historyIndex: -1,
            error: null,
          });
          pushHistory(set, get);
          return;
        }
        const design = portfolio.design || defaultDesignForTemplate(portfolio.content?.templateId || DEFAULT_DESIGN.templateId);
        set({
          activePortfolioId: portfolio.id,
          name: portfolio.name || 'Untitled Portfolio',
          isDraft: portfolio.isDraft !== undefined ? portfolio.isDraft : true,
          version: portfolio.version || 1,
          content: normalizeContent(portfolio.content || DEFAULT_CONTENT),
          design,
          templateId: design.templateId || DEFAULT_DESIGN.templateId,
          visibleSections: design.visibleSections || [...DEFAULT_DESIGN.visibleSections],
          history: [],
          historyIndex: -1,
          error: null,
        });
        pushHistory(set, get);
      },

      reset: () => {
        set(initialState());
        pushHistory(set, get);
      },

      // ----- Content -----
      setContent: (content) => {
        const normalized = normalizeContent(content);
        set({ content: normalized });
        pushHistory(set, get);
      },

      updatePersonalInfo: (updates) =>
        set((state) => {
          const next = {
            ...state.content,
            personalInfo: { ...state.content.personalInfo, ...updates },
          };
          return { content: next };
        }),

      updateSkills: (skills) =>
        set((state) => ({ content: { ...state.content, skills: normalizeContent({ skills }).skills } })),
      updateProjects: (projects) =>
        set((state) => ({ content: { ...state.content, projects: normalizeContent({ projects }).projects } })),
      updateExperiences: (experiences) =>
        set((state) => ({ content: { ...state.content, experiences: normalizeContent({ experiences }).experiences } })),
      updateEducation: (education) =>
        set((state) => ({ content: { ...state.content, education: normalizeContent({ education }).education } })),
      updateCertifications: (certifications) =>
        set((state) => ({ content: { ...state.content, certifications: normalizeContent({ certifications }).certifications } })),
      updateAchievements: (achievements) =>
        set((state) => ({ content: { ...state.content, achievements: normalizeContent({ achievements }).achievements } })),

      // ----- Design / Template -----
      setDesign: (design) => {
        const next = { ...get().design, ...design };
        set({ design: next });
        pushHistory(set, get);
      },
      setTemplate: (templateId, designOverride = {}) => {
        if (!isImplementedTemplate(templateId)) return;
        const base = defaultDesignForTemplate(templateId);
        set((state) => ({
          templateId,
          design: {
            ...base,
            ...state.design,
            ...designOverride,
            templateId,
          },
          visibleSections: (designOverride.visibleSections || base.visibleSections),
        }));
        pushHistory(set, get);
      },
      switchTemplate: (templateId, designOverride = {}) => {
        get().setTemplate(templateId, designOverride);
      },
      setVisibleSections: (sections) => {
        set({ visibleSections: sections });
        pushHistory(set, get);
      },
      setName: (name) => set({ name: String(name || 'Untitled Portfolio').trim() }),
      setDraft: (isDraft) => set({ isDraft: Boolean(isDraft) }),
      setSeo: (seo) => set({ seo: { ...get().seo, ...seo } }),
      setCustomHeadHtml: (html) => set({ customHeadHtml: String(html || '') }),
      setCustomDomain: (domain) => set({ customDomain: String(domain || '').trim().toLowerCase() }),

      // ----- Section management -----
      addSection: (sectionId) =>
        set((state) => {
          if (state.visibleSections.includes(sectionId)) return state;
          const next = [...state.visibleSections, sectionId];
          return { visibleSections: next };
        }),
      removeSection: (sectionId) =>
        set((state) => ({
          visibleSections: state.visibleSections.filter((s) => s !== sectionId),
        })),
      duplicateSection: (sectionId) =>
        set((state) => {
          if (!state.visibleSections.includes(sectionId)) return state;
          const dup = `${sectionId}-copy`;
          const next = [...state.visibleSections];
          const idx = next.indexOf(sectionId);
          next.splice(idx + 1, 0, dup);
          return { visibleSections: next };
        }),
      hideSection: (sectionId) =>
        set((state) => ({
          visibleSections: state.visibleSections.filter((s) => s !== sectionId),
        })),
      reorderSections: (orderedIds) =>
        set((state) => ({
          visibleSections: orderedIds.filter((id) => PORTFOLIO_SECTIONS.includes(id)),
        })),

      setActiveSection: (id) => set({ activeSectionId: id }),
      setEditingField: (field) => set({ editingField: field }),

      // ----- Preview -----
      setPreviewDevice: (device) => set({ previewDevice: device }),

      // ----- Undo/redo -----
      undo: () =>
        set((state) => {
          if (state.historyIndex <= 0) return state;
          const prev = state.history[state.historyIndex - 1];
          return {
            content: JSON.parse(JSON.stringify(prev.content)),
            design: JSON.parse(JSON.stringify(prev.design)),
            name: prev.name,
            visibleSections: [...prev.visibleSections],
            historyIndex: state.historyIndex - 1,
          };
        }),
      redo: () =>
        set((state) => {
          if (state.historyIndex >= state.history.length - 1) return state;
          const next = state.history[state.historyIndex + 1];
          return {
            content: JSON.parse(JSON.stringify(next.content)),
            design: JSON.parse(JSON.stringify(next.design)),
            name: next.name,
            visibleSections: [...next.visibleSections],
            historyIndex: state.historyIndex + 1,
          };
        }),
      canUndo: () => get().historyIndex > 0,
      canRedo: () => get().historyIndex < get().history.length - 1,

      // ----- Portfolios list -----
      fetchPortfolios: async () => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await portfolioApi.listPortfolios();
          set({ portfolios: data.portfolios || [], isLoading: false });
        } catch (error) {
          set({ error: error.message || 'Failed to load portfolios.', isLoading: false });
        }
      },

      createNew: async (payload) => {
        set({ isSaving: true, error: null });
        try {
          const { data } = await portfolioApi.createPortfolio({
            name: payload.name || get().name,
            content: get().content,
            design: get().design,
            isDraft: true,
            ...payload,
          });
          set({
            activePortfolioId: data.id,
            name: data.name,
            isDraft: data.isDraft,
            version: data.version,
            portfolios: [data, ...(get().portfolios || [])],
            isSaving: false,
            saveStatus: 'saved',
            lastSavedAt: new Date().toISOString(),
          });
          pushHistory(set, get);
          return data;
        } catch (error) {
          set({ error: error.message || 'Failed to create portfolio.', isSaving: false, saveStatus: 'error' });
          throw error;
        }
      },

      save: async () => {
        const state = get();
        if (!state.activePortfolioId) {
          return state.createNew({});
        }
        set({ isSaving: true, saveStatus: 'saving' });
        try {
          const { data } = await portfolioApi.updatePortfolio(state.activePortfolioId, {
            name: state.name,
            content: state.content,
            design: state.design,
            isDraft: state.isDraft,
            seo: state.seo,
            customHeadHtml: state.customHeadHtml,
            customDomain: state.customDomain,
          });
          set({
            isSaving: false,
            saveStatus: 'saved',
            lastSavedAt: new Date().toISOString(),
            version: data.version || state.version,
          });
          return data;
        } catch (error) {
          set({ error: error.message || 'Failed to save portfolio.', isSaving: false, saveStatus: 'error' });
          throw error;
        }
      },

      loadPortfolio: async (id) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await portfolioApi.getPortfolio(id);
          get().initialize(data);
          set({ isLoading: false });
        } catch (error) {
          set({ error: error.message || 'Failed to load portfolio.', isLoading: false });
          throw error;
        }
      },

      deletePortfolio: async (id) => {
        set({ isLoading: true, error: null });
        try {
          await portfolioApi.deletePortfolio(id);
          set((state) => ({
            portfolios: state.portfolios.filter((p) => p.id !== id),
            activePortfolioId: state.activePortfolioId === id ? null : state.activePortfolioId,
            isLoading: false,
          }));
        } catch (error) {
          set({ error: error.message || 'Failed to delete portfolio.', isLoading: false });
          throw error;
        }
      },

      /* ---- Publishing ---- */
      fetchPublishedPortfolios: async () => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await portfolioApi.listPublishedPortfolios();
          set({ publishedPortfolios: data.portfolios || [], isLoading: false });
        } catch (error) {
          set({ error: error.message || 'Failed to load published portfolios.', isLoading: false });
        }
      },

      publishPortfolio: async (id, payload = {}) => {
        set({ isPublishing: true, publishError: null });
        try {
          const { data } = await portfolioApi.publishPortfolio(id, payload);
          set((state) => ({
            portfolios: state.portfolios.map((p) =>
              p.id === id ? { ...p, ...data, isPublished: true, isDraft: false } : p
            ),
            activePortfolioId: state.activePortfolioId === id ? data.id : state.activePortfolioId,
            isDraft: false,
            isPublishing: false,
            publishError: null,
          }));
          return data;
        } catch (error) {
          set({
            isPublishing: false,
            publishError: error.message || 'Failed to publish portfolio.',
          });
          throw error;
        }
      },

      unpublishPortfolio: async (id) => {
        set({ isPublishing: true, publishError: null });
        try {
          const { data } = await portfolioApi.unpublishPortfolio(id);
          set((state) => ({
            portfolios: state.portfolios.map((p) =>
              p.id === id ? { ...p, ...data, isPublished: false, isDraft: true } : p
            ),
            activePortfolioId: state.activePortfolioId === id ? data.id : state.activePortfolioId,
            isDraft: true,
            isPublishing: false,
            publishError: null,
          }));
          return data;
        } catch (error) {
          set({
            isPublishing: false,
            publishError: error.message || 'Failed to unpublish portfolio.',
          });
          throw error;
        }
      },

      duplicatePortfolio: async (id, payload = {}) => {
        set({ isPublishing: true, publishError: null });
        try {
          const { data } = await portfolioApi.duplicatePortfolio(id, payload);
          set((state) => ({
            portfolios: [data, ...(state.portfolios || [])],
            isPublishing: false,
            publishError: null,
          }));
          return data;
        } catch (error) {
          set({
            isPublishing: false,
            publishError: error.message || 'Failed to duplicate portfolio.',
          });
          throw error;
        }
      },
    }),
    {
      name: SECTION_ORDER_KEY,
      storage: createJSONStorage(() => localStorage),
      // Only persist lightweight UI prefs, not full content (content lives on server)
      partialize: (state) => ({ previewDevice: state.previewDevice }),
    }
  )
);

export default usePortfolioStore;
