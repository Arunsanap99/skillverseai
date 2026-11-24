/**
 * SkillVerse AI — Centralized REST API Service Client
 *
 * Configures Axios with:
 * - Centralized environment baseURL and timeouts
 * - Automatic Bearer token authentication injection
 * - 401 Unauthorized token expiry detection
 * - Standardized error extraction and normalization
 * - Safe response payload unwrapping
 */

import axios from 'axios';
import { env } from '../config/env';
import { useAuthStore } from '../stores/useAuthStore';

export const api = axios.create({
  baseURL: env.api.baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: env.api.timeout,
});

// Request Interceptor: Attach JWT / Firebase Auth Token
api.interceptors.request.use(
  (config) => {
    try {
      const token = useAuthStore.getState()?.token;
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // Store not yet initialized; continue without header
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Standardize payload and handle errors
api.interceptors.response.use(
  (response) => {
    // Return the response data body directly for convenience
    return response.data;
  },
  (error) => {
    const status = error.response?.status;
    const errorData = error.response?.data?.error || error.response?.data;
    const message =
      errorData?.message ||
      error.message ||
      'An unexpected network error occurred. Please check your connection.';

    // Session Expired / Unauthorized Handling
    if (status === 401) {
      const currentToken = useAuthStore.getState()?.token;
      if (currentToken) {
        console.warn('[SkillVerse API] 401 Unauthorized — authentication session expired.');
        useAuthStore.getState()?.logout?.();
      }
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.code = errorData?.code || (status ? `HTTP_${status}` : 'NETWORK_ERROR');
    normalizedError.details = errorData?.details || null;
    normalizedError.isNetworkError = !error.response;

    return Promise.reject(normalizedError);
  }
);

/**
 * Standard HTTP Helper Utilities
 */
export const apiGet = (url, config = {}) => api.get(url, config);
export const apiPost = (url, data = {}, config = {}) => api.post(url, data, config);
export const apiPut = (url, data = {}, config = {}) => api.put(url, data, config);
export const apiPatch = (url, data = {}, config = {}) => api.patch(url, data, config);
export const apiDelete = (url, config = {}) => api.delete(url, config);

export default api;
