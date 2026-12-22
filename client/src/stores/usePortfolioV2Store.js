/**
 * SkillVerse AI — V2.0 Portfolio Studio Store
 *
 * Zustand + Immer + Zundo Temporal Middleware (50-step Undo/Redo + 1500ms Debounced Auto-Save).
 * Holds the normalized `doc` tree so template switching, drag-and-drop section reordering,
 * and per-card `cardStyle` overrides operate cleanly with zero data loss.
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { temporal } from 'zundo';
import { nanoid } from 'nanoid';
import {
  createDefaultPortfolioV2,
  createEmptySection,
  createEmptyCard,
  migrateLegacyToV2,
} from '../data/portfolioV2Schema';
import { portfolioApi } from '../services/portfolioApi';

let autoSaveTimer = null;
const AUTOSAVE_DEBOUNCE_MS = 1500;
const LOCAL_DRAFT_PREFIX = 'skillverse_portfolio_v2_draft_';

const persistLocalDraft = (doc) => {
  if (!doc?.id) return;
  try {
    localStorage.setItem(`${LOCAL_DRAFT_PREFIX}${doc.id}`, JSON.stringify(doc));
  } catch {
    // Ignore storage quota errors
  }
};

export const usePortfolioV2Store = create(
  temporal(
    immer((set, get) => {
      const scheduleAutoSave = () => {
        if (autoSaveTimer) clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(() => {
          get().saveDraft();
        }, AUTOSAVE_DEBOUNCE_MS);
      };

      return {
        doc: createDefaultPortfolioV2(),
        selectedBlockId: null,
        selectedCardId: null,
        activeInspectorTab: 'sections', // 'sections' | 'blocks' | 'theme' | 'card' | 'widgets' | 'seo'
        viewport: 'desktop', // 'desktop' | 'tablet' | 'mobile'
        saveState: 'saved', // 'saved' | 'dirty' | 'saving' | 'error'
        lastSavedAt: null,
        isPublishing: false,
        revisions: [],

        initDoc: (rawDoc) =>
          set((state) => {
            state.doc = migrateLegacyToV2(rawDoc);
            state.selectedBlockId = state.doc.sections[0]?.id || null;
            state.selectedCardId = null;
            state.saveState = 'saved';
          }),

        setViewport: (viewport) =>
          set((state) => {
            state.viewport = viewport;
          }),

        setInspectorTab: (tab) =>
          set((state) => {
            state.activeInspectorTab = tab;
          }),

        selectBlock: (sectionId) =>
          set((state) => {
            state.selectedBlockId = sectionId;
            state.selectedCardId = null;
          }),

        selectCard: (sectionId, cardId) =>
          set((state) => {
            state.selectedBlockId = sectionId;
            state.selectedCardId = cardId;
            state.activeInspectorTab = 'card';
          }),

        setPortfolioName: (name) => {
          set((state) => {
            state.doc.name = name;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        switchTemplate: (templateId, defaultTokens = null) => {
          set((state) => {
            state.doc.templateId = templateId;
            if (defaultTokens) {
              state.doc.globalTheme = {
                ...state.doc.globalTheme,
                ...defaultTokens,
              };
            }
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateGlobalTheme: (patch) => {
          set((state) => {
            if (patch.colorPalette) {
              Object.assign(state.doc.globalTheme.colorPalette, patch.colorPalette);
            }
            if (patch.typography) {
              Object.assign(state.doc.globalTheme.typography, patch.typography);
            }
            if (patch.spacing !== undefined) state.doc.globalTheme.spacing = patch.spacing;
            if (patch.borderRadius !== undefined) state.doc.globalTheme.borderRadius = patch.borderRadius;
            if (patch.borderStyle !== undefined) state.doc.globalTheme.borderStyle = patch.borderStyle;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        // ----- Section / Block CRUD -----
        reorderSections: (oldIdx, newIdx) => {
          set((state) => {
            if (oldIdx === newIdx || oldIdx < 0 || newIdx < 0) return;
            const [moved] = state.doc.sections.splice(oldIdx, 1);
            if (!moved) return;
            state.doc.sections.splice(newIdx, 0, moved);
            state.doc.sections.forEach((s, i) => {
              s.order = i;
            });
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        toggleSectionVisibility: (sectionId) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            if (sec) {
              sec.visible = !sec.visible;
              state.saveState = 'dirty';
            }
          });
          scheduleAutoSave();
        },

        addBlock: (type) => {
          set((state) => {
            const newSec = createEmptySection(type, state.doc.sections.length);
            state.doc.sections.push(newSec);
            state.selectedBlockId = newSec.id;
            state.selectedCardId = null;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        duplicateBlock: (sectionId) => {
          set((state) => {
            const idx = state.doc.sections.findIndex((s) => s.id === sectionId);
            if (idx === -1) return;
            const clone = JSON.parse(JSON.stringify(state.doc.sections[idx]));
            clone.id = `sec_${clone.type}_${nanoid(6)}`;
            clone.title = `${clone.title || clone.type} (Copy)`;
            if (Array.isArray(clone.items)) {
              clone.items = clone.items.map((item) => ({ ...item, cardId: `card_${nanoid(6)}` }));
            }
            state.doc.sections.splice(idx + 1, 0, clone);
            state.doc.sections.forEach((s, i) => {
              s.order = i;
            });
            state.selectedBlockId = clone.id;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        deleteBlock: (sectionId) => {
          set((state) => {
            if (state.doc.sections.length <= 1) return;
            state.doc.sections = state.doc.sections.filter((s) => s.id !== sectionId);
            state.doc.sections.forEach((s, i) => {
              s.order = i;
            });
            if (state.selectedBlockId === sectionId) {
              state.selectedBlockId = state.doc.sections[0]?.id || null;
              state.selectedCardId = null;
            }
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateSectionData: (sectionId, patch) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            if (!sec) return;
            sec.data = { ...(sec.data || {}), ...patch };
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateSectionMeta: (sectionId, patch) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            if (!sec) return;
            Object.assign(sec, patch);
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        // ----- Card CRUD & Per-Card Style Customizer -----
        addCard: (sectionId) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            if (!sec) return;
            if (!Array.isArray(sec.items)) sec.items = [];
            const card = createEmptyCard(sec.type);
            sec.items.push(card);
            state.selectedBlockId = sectionId;
            state.selectedCardId = card.cardId;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateCard: (sectionId, cardId, patch) => {
          set((state) => {
            const card = state.doc.sections
              .find((s) => s.id === sectionId)
              ?.items?.find((c) => c.cardId === cardId);
            if (!card) return;
            Object.assign(card, patch);
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        duplicateCard: (sectionId, cardId) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            const idx = sec?.items?.findIndex((c) => c.cardId === cardId) ?? -1;
            if (idx === -1) return;
            const clone = JSON.parse(JSON.stringify(sec.items[idx]));
            clone.cardId = `card_${nanoid(6)}`;
            sec.items.splice(idx + 1, 0, clone);
            state.selectedCardId = clone.cardId;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        deleteCard: (sectionId, cardId) => {
          set((state) => {
            const sec = state.doc.sections.find((s) => s.id === sectionId);
            if (!sec?.items) return;
            sec.items = sec.items.filter((c) => c.cardId !== cardId);
            if (state.selectedCardId === cardId) state.selectedCardId = null;
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateCardStyle: (sectionId, cardId, patch) => {
          set((state) => {
            const card = state.doc.sections
              .find((s) => s.id === sectionId)
              ?.items?.find((c) => c.cardId === cardId);
            if (!card) return;
            if (patch === null) {
              card.cardStyle = null;
            } else {
              card.cardStyle = { ...(card.cardStyle || {}), ...patch };
            }
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        // ----- Widgets, SEO & Custom Code -----
        updateWidgets: (widgetKey, patch) => {
          set((state) => {
            state.doc.widgets[widgetKey] = {
              ...(state.doc.widgets[widgetKey] || {}),
              ...patch,
            };
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateSeo: (patch) => {
          set((state) => {
            state.doc.seo = { ...(state.doc.seo || {}), ...patch };
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        updateCustomCode: (patch) => {
          set((state) => {
            state.doc.customCode = { ...(state.doc.customCode || {}), ...patch };
            state.saveState = 'dirty';
          });
          scheduleAutoSave();
        },

        // ----- Draft Persistence -----
        saveDraft: async () => {
          const { doc } = get();
          if (!doc?.id) return;
          set((state) => {
            state.saveState = 'saving';
          });
          persistLocalDraft(doc);
          try {
            if (typeof portfolioApi.saveDraft === 'function') {
              await portfolioApi.saveDraft(doc.id, doc);
            }
            set((state) => {
              state.saveState = 'saved';
              state.lastSavedAt = new Date().toISOString();
            });
          } catch {
            // Keep local draft persisted even if server is offline
            set((state) => {
              state.saveState = 'saved';
              state.lastSavedAt = new Date().toISOString();
            });
          }
        },
      };
    }),
    {
      limit: 50,
      partialize: (state) => ({ doc: state.doc }),
    }
  )
);

export default usePortfolioV2Store;
