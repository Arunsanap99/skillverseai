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
import { refreshIdToken } from './firebase';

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
    } catch {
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
  async (error) => {
    const status = error.response?.status;
    const originalRequest = error.config;
    let rawData = error.response?.data;
    if (rawData instanceof ArrayBuffer) {
      try {
        rawData = JSON.parse(new TextDecoder().decode(rawData));
      } catch {
        rawData = null;
      }
    }
    const errorData = (rawData && typeof rawData === 'object' ? rawData.error || rawData : null) || null;

    // On 401, attempt a single silent Firebase ID token refresh before forcing logout
    if (status === 401 && originalRequest && !originalRequest._authRetry) {
      originalRequest._authRetry = true;
      const freshToken = await refreshIdToken(true);
      if (freshToken) {
        useAuthStore.getState()?.setToken?.(freshToken);
        originalRequest.headers = {
          ...(originalRequest.headers || {}),
          Authorization: `Bearer ${freshToken}`,
        };
        return api.request(originalRequest);
      }
    }

    const fallbackByStatus =
      error.code === 'ECONNABORTED'
        ? 'Request timed out waiting for SkillVerse server. Please try again.'
        : status === 404
          ? 'The requested resource was not found on the server.'
          : status === 503
            ? 'Voice and AI service is temporarily unavailable. Check that the backend server is running and try again.'
            : status === 502
              ? 'The selected AI provider could not complete this request. Try switching providers or using Auto Router.'
              : status >= 500
                ? 'The server ran into a temporary issue. Please try again in a moment.'
                : 'Unable to reach SkillVerse server. Check your connection and try again.';

    const message = errorData?.message || fallbackByStatus;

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
 * Deduplicate identical concurrent GET requests to cut duplicate round-trips under load
 */
const inFlightGets = new Map();
const rawApiGet = api.get.bind(api);

const buildGetCacheKey = (url, config = {}) => {
  const token = useAuthStore.getState()?.token || '';
  const params = config.params
    ? JSON.stringify(
        Object.keys(config.params)
          .sort()
          .reduce((acc, k) => {
            if (config.params[k] !== undefined) acc[k] = config.params[k];
            return acc;
          }, {})
      )
    : '';
  return `${url}|${params}|${token.slice(-16)}`;
};

api.get = (url, config = {}) => {
  const shouldBypass =
    config.skipDedupe ||
    config.responseType === 'blob' ||
    config.responseType === 'arraybuffer' ||
    config.params?.fresh === '1' ||
    Boolean(config.signal);

  if (shouldBypass) return rawApiGet(url, config);

  const key = buildGetCacheKey(url, config);
  const existing = inFlightGets.get(key);
  if (existing) return existing;

  const promise = rawApiGet(url, config).finally(() => {
    inFlightGets.delete(key);
  });
  inFlightGets.set(key, promise);
  return promise;
};

/**
 * Standard HTTP Helper Utilities
 */
export const apiGet = (url, config = {}) => api.get(url, config);
export const apiPost = (url, data = {}, config = {}) => api.post(url, data, config);
export const apiPut = (url, data = {}, config = {}) => api.put(url, data, config);
export const apiPatch = (url, data = {}, config = {}) => api.patch(url, data, config);
export const apiDelete = (url, config = {}) => api.delete(url, config);

export default api;
