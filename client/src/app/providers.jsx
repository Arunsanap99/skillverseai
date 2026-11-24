import React, { useEffect } from 'react';
import { Toaster } from 'sonner';
import { usePreferencesStore, applyThemeToDocument } from '../stores/usePreferencesStore';
import { useAuthStore } from '../stores/useAuthStore';

export const Providers = ({ children }) => {
  const { theme } = usePreferencesStore();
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
        theme={theme === 'light' ? 'light' : 'dark'}
      />
    </>
  );
};

export default Providers;
