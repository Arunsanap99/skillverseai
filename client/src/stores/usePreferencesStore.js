import { create } from 'zustand';
import i18n from '../locales/i18n';

const getSystemIsDark = () => {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
};

export const applyThemeToDocument = (theme) => {
  if (typeof document === 'undefined') return;

  // Remove existing theme classes
  document.documentElement.classList.remove('dark', 'midnight', 'light');

  if (theme === 'midnight') {
    document.documentElement.classList.add('dark', 'midnight');
  } else if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else if (theme === 'auto' || theme === 'system') {
    if (getSystemIsDark()) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.add('light');
    }
  } else {
    document.documentElement.classList.add('light');
  }
};

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('skillverse_theme');
    if (saved === 'dark' || saved === 'light' || saved === 'midnight' || saved === 'auto' || saved === 'system') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
};

export const usePreferencesStore = create((set, get) => {
  const initialTheme = getInitialTheme();
  applyThemeToDocument(initialTheme);

  // Listen to OS theme changes if user selects 'auto' or 'system'
  if (typeof window !== 'undefined' && window.matchMedia) {
    try {
      window
        .matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', () => {
          const currentTheme = get().theme;
          if (currentTheme === 'auto' || currentTheme === 'system') {
            applyThemeToDocument(currentTheme);
          }
        });
    } catch { }
  }

  return {
    theme: initialTheme,
    language: localStorage.getItem('skillverse_lang') || 'en',
    user: {
      name: 'Student User',
      role: 'Student',
      email: 'student.user@skillverse.edu',
      avatarUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    },
    setTheme: (theme) => {
      try {
        localStorage.setItem('skillverse_theme', theme);
      } catch {
        // ignore storage errors
      }
      applyThemeToDocument(theme);
      set({ theme });
    },
    toggleTheme: () => {
      const current = get().theme;
      const isCurrentlyDark =
        current === 'dark' ||
        current === 'midnight' ||
        ((current === 'auto' || current === 'system') && getSystemIsDark());
      get().setTheme(isCurrentlyDark ? 'light' : 'dark');
    },
    setLanguage: (language) => {
      localStorage.setItem('skillverse_lang', language);
      i18n.changeLanguage(language);
      set({ language });
    },
  };
});
