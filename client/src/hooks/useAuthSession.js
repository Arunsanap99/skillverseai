/**
 * SkillVerse AI — useAuthSession Custom Hook
 *
 * Provides a clean interface for UI components to query authentication state,
 * profile data, and session actions without prop-drilling or store entanglement.
 */

import { useMemo } from 'react';
import { useAuthStore } from '../stores/useAuthStore';

export const useAuthSession = () => {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const isLoading = useAuthStore((state) => state.isLoading);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const error = useAuthStore((state) => state.error);
  const loginWithCredentials = useAuthStore((state) => state.loginWithCredentials);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const logout = useAuthStore((state) => state.logout);
  const registerUser = useAuthStore((state) => state.registerUser);
  const hasRole = useAuthStore((state) => state.hasRole);
  const hasPermission = useAuthStore((state) => state.hasPermission);

  const isAuthenticated = Boolean(user && token);
  const displayName = user?.displayName || user?.name || user?.email?.split('@')[0] || 'User';
  const email = user?.email || '';
  const photoURL = user?.photoURL || '';
  const role = user?.role || 'student';
  const isAdmin = role === 'admin' || user?.admin === true;

  return useMemo(
    () => ({
      user,
      token,
      loading: isLoading,
      isLoading,
      authInitialized,
      error,
      isAuthenticated,
      displayName,
      email,
      photoURL,
      role,
      isStudent: !isAdmin,
      isAdmin,
      hasRole,
      hasPermission,
      login: loginWithCredentials,
      loginWithCredentials,
      loginWithGoogle,
      logout,
      register: registerUser,
      registerUser,
    }),
    [
      user,
      token,
      isLoading,
      authInitialized,
      error,
      isAuthenticated,
      displayName,
      email,
      photoURL,
      role,
      isAdmin,
      hasRole,
      hasPermission,
      loginWithCredentials,
      loginWithGoogle,
      logout,
      registerUser,
    ]
  );
};

export default useAuthSession;
