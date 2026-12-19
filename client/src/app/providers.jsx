import React, { useEffect } from 'react';
import { Toaster } from 'sonner';
import { applyThemeToDocument } from '../stores/usePreferencesStore';
import { useTheme } from '../hooks/useTheme';
import { useAuthStore } from '../stores/useAuthStore';

export const Providers = ({ children }) => {
  const { theme, isDark } = useTheme();
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    // Apply theme dynamically to document root
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    // Initialize persistent authentication listener
    initializeAuth();
  }, [initializeAuth]);

  return (
    <>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        theme={isDark ? 'dark' : 'light'}
      />
    </>
  );
};

export default Providers;
