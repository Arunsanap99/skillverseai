import { create } from 'zustand';

const getInitialSidebarState = () => {
  if (typeof window === 'undefined') return false;
  const saved = localStorage.getItem('skillverse_sidebar_collapsed');
  return saved === 'true';
};

export const useUIStore = create((set) => ({
  sidebarCollapsed: getInitialSidebarState(),
  mobileSidebarOpen: false,
  globalSearchOpen: false,

  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      localStorage.setItem('skillverse_sidebar_collapsed', String(next));
      return { sidebarCollapsed: next };
    }),

  setSidebarCollapsed: (collapsed) => {
    localStorage.setItem('skillverse_sidebar_collapsed', String(collapsed));
    set({ sidebarCollapsed: collapsed });
  },

  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),
}));

