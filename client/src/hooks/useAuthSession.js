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
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);
  const register = useAuthStore((state) => state.register);
  const updateUserProfile = useAuthStore((state) => state.updateUserProfile);

  const isAuthenticated = Boolean(user && token);
  const displayName = user?.displayName || user?.name || user?.email?.split('@')[0] || 'User';
  const email = user?.email || '';
  const photoURL = user?.photoURL || '';
  const role = user?.role || 'student';

  return useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      isAuthenticated,
      displayName,
      email,
      photoURL,
      role,
      isStudent: role === 'student',
      isRecruiter: role === 'recruiter',
      isAdmin: role === 'admin',
      login,
      logout,
      register,
      updateUserProfile,
    }),
    [user, token, loading, error, isAuthenticated, displayName, email, photoURL, role, login, logout, register, updateUserProfile]
  );
};

export default useAuthSession;
