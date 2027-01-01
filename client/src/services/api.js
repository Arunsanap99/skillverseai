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
      // Let the browser set multipart/form-data + boundary for FormData uploads
      if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
        if (typeof config.headers.delete === 'function') {
          config.headers.delete('Content-Type');
        } else {
          delete config.headers['Content-Type'];
        }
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
    // Never turn an intentional AbortController cancellation into a network error toast
    if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
      const cancelErr = new Error('Request cancelled');
      cancelErr.code = 'ERR_CANCELED';
      cancelErr.isCanceled = true;
      return Promise.reject(cancelErr);
    }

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

    // Safe single retry on Render Free cold-start / transient gateway errors for idempotent GETs
    const method = String(originalRequest?.method || '').toLowerCase();
    const isTransientGet =
      method === 'get' &&
      originalRequest &&
      !originalRequest._coldStartRetry &&
      !originalRequest.signal?.aborted &&
      (status === 502 || status === 503 || status === 504 || error.code === 'ECONNABORTED');
    if (isTransientGet) {
      originalRequest._coldStartRetry = true;
      await new Promise((r) => setTimeout(r, 1500));
      if (!originalRequest.signal?.aborted) {
        return api.request(originalRequest);
      }
    }

    const fallbackByStatus =
      error.code === 'ECONNABORTED'
        ? 'Request timed out waiting for SkillVerse server. It may be waking up — please try again.'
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
        inFlightGets.clear();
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

// Deduplicate simultaneous identical in-flight GET requests, strictly scoped to the active auth session
const inFlightGets = new Map();
const rawGet = api.get.bind(api);

export const clearApiInFlightCache = () => {
  inFlightGets.clear();
};

const getAuthScopeKey = () => {
  try {
    const state = useAuthStore.getState();
    const uid = state?.user?.uid;
    const token = state?.token;
    if (uid) return `u:${uid}`;
    if (token) return `t:${String(token).slice(-12)}`;
  } catch {
    // Store not yet initialized
  }
  return 'anon';
};

const stableParamsKey = (params) => {
  if (!params || typeof params !== 'object') return '';
  return Object.keys(params)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k] ?? ''))}`)
    .join('&');
};

api.get = (url, config = {}) => {
  const shouldBypass =
    config?.skipDedupe ||
    config?.responseType === 'blob' ||
    config?.responseType === 'arraybuffer' ||
    config?.params?.fresh === '1' ||
    Boolean(config?.signal);

  if (shouldBypass) {
    return rawGet(url, config);
  }
  const key = `${getAuthScopeKey()}|${url}?${stableParamsKey(config?.params)}`;
  const existing = inFlightGets.get(key);
  if (existing) return existing;
  const promise = rawGet(url, config).finally(() => {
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
