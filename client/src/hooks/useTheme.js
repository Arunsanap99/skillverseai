import { useEffect, useState } from 'react';
import { usePreferencesStore } from '../stores/usePreferencesStore';

const getSystemIsDark = () => {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
};

export function useTheme() {
  const { theme, toggleTheme, setTheme } = usePreferencesStore();
  const [systemDark, setSystemDark] = useState(getSystemIsDark);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setSystemDark(e.matches);
    try {
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    } catch {
      mediaQuery.addListener(handler);
      return () => mediaQuery.removeListener(handler);
    }
  }, []);

  const isDark =
    theme === 'dark' ||
    theme === 'midnight' ||
    ((theme === 'system' || theme === 'auto') && systemDark);

  return { theme, toggleTheme, setTheme, isDark };
}

export default useTheme;
