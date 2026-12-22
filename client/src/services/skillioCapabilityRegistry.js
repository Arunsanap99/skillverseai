/**
 * SkillVerse AI — Global Project Intelligence & Dynamic Capability Registry
 *
 * Centralizes structured knowledge of all verified SkillVerse AI modules, routes,
 * permissions, parameters, execution handlers, and verification methods.
 * Supports:
 * - Dynamic React component capability registration (primary execution path)
 * - Automatic dev-time capability discovery from live page controls (fallback)
 */

import { useEffect, useRef } from 'react';

export const GLOBAL_CAPABILITY_INVENTORY = [
  {
    id: 'dashboard',
    module: 'Dashboard & Progress Analytics',
    route: '/app/dashboard',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['read_placement_preparation', 'prepare_roadmap_task', 'navigate_module'],
    verification: 'Route + telemetry data verification',
  },
  {
    id: 'student_profile',
    module: 'Student Profile & Achievements',
    route: '/app/learning/student-profile',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['read_profile_and_resume', 'fill_form_field', 'trigger_module_action'],
    verification: 'Form state & profile store verification',
  },
  {
    id: 'career_advisor',
    module: 'AI Career Advisor',
    route: '/app/learning/career-advisor',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'open_dialog', 'scroll_page'],
    verification: 'Route & advisor view verification',
  },
  {
    id: 'dsa_platform',
    module: 'DSA Coding Platform',
    route: '/app/learning/dsa-platform',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['search_dsa_problems', 'select_language', 'run_code', 'submit_code', 'open_problem', 'read_dsa_progress'],
    verification: 'Filter state, editor language, & execution panel verification',
  },
  {
    id: 'study_assistant',
    module: 'AI Study Studio',
    route: '/app/learning/study-assistant',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['generate_notes', 'generate_flashcards', 'start_quiz', 'open_dialog'],
    verification: 'Study tool launch & document workspace verification',
  },
  {
    id: 'document_workspace',
    module: 'Document Workspace',
    route: '/app/learning/study-assistant/:documentId',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['generate_notes', 'generate_flashcards', 'start_quiz', 'scroll_page'],
    verification: 'Document workspace active view verification',
  },
  {
    id: 'communication_coach',
    module: 'Communication Coach',
    route: '/app/learning/communication-coach',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'trigger_module_action', 'scroll_page'],
    verification: 'Route & coach session verification',
  },
  {
    id: 'resume_builder',
    module: 'AI Resume Builder (Editor / Templates / ATS / Analyzer)',
    route: '/app/career/resume-builder',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['select_template', 'change_font', 'open_preview', 'check_ats', 'download_resume', 'prepare_resume_preview', 'fill_form_field'],
    verification: 'View mode, selected template, & export trigger verification',
  },
  {
    id: 'mock_interview',
    module: 'AI Mock Interviews',
    route: '/app/career/mock-interviews',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['start_interview', 'read_interview_history', 'fill_form_field'],
    verification: 'Interview configuration & session start verification',
  },
  {
    id: 'job_matching',
    module: 'AI Job Matching & Applications',
    route: '/app/career/job-matching',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['view_analysis', 'research_company', 'generate_cover_letter', 'optimize_resume', 'read_career_analytics', 'read_application_tracker'],
    verification: 'Drawer/modal state & analytics data verification',
  },
  {
    id: 'projects',
    module: 'Projects Workspace',
    route: '/app/career/project-workspace',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'open_dialog', 'scroll_page'],
    verification: 'Route & workspace state verification',
  },
  {
    id: 'portfolio',
    module: 'Portfolio Builder',
    route: '/app/career/portfolio-builder',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['toggle_publish', 'copy_portfolio_link', 'fill_form_field', 'select_template'],
    verification: 'Publish state & clipboard/toast verification',
  },
  {
    id: 'aptitude',
    module: 'Aptitude Practice & Assessments',
    route: '/app/placement/aptitude',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['read_aptitude_analytics', 'navigate_module', 'scroll_page'],
    verification: 'Route & anti-spoiler guard verification',
  },
  {
    id: 'placement_dashboard',
    module: 'College Placement Dashboard',
    route: '/app/placement/dashboard',
    roles: ['student', 'faculty', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'scroll_page'],
    verification: 'Route verification',
  },
  {
    id: 'recruitment_overview',
    module: 'Recruitment Portal Overview',
    route: '/app/recruitment',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'search_jobs'],
    verification: 'Route verification',
  },
  {
    id: 'recruitment_jobs',
    module: 'Explore Jobs / Fresher / Internships / Remote',
    route: '/app/recruitment/jobs',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['search_jobs', 'apply_job_filter', 'clear_filters', 'view_job_details', 'toggle_save_job'],
    verification: 'React filter state & input/select verification',
  },
  {
    id: 'recruitment_companies',
    module: 'Verified Companies Directory & Profiles',
    route: '/app/recruitment/companies',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['research_company_profile', 'search_jobs', 'open_dialog'],
    verification: 'Company directory & research modal verification',
  },
  {
    id: 'recruitment_saved',
    module: 'Saved Jobs',
    route: '/app/recruitment/saved',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'view_job_details'],
    verification: 'Saved jobs route verification',
  },
  {
    id: 'recruiter_portal',
    module: 'Recruiter Portal (Role-Restricted)',
    route: '/app/recruitment/recruiter-portal',
    roles: ['recruiter', 'placement_officer', 'admin', 'faculty'],
    actions: ['navigate_module'],
    verification: 'Role authorization enforcement (denied for student)',
  },
  {
    id: 'notifications',
    module: 'Notifications Center',
    route: '/app/system/notifications',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'scroll_page'],
    verification: 'Route verification',
  },
  {
    id: 'settings',
    module: 'Settings & Integrations',
    route: '/app/system/settings',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'fill_form_field', 'open_dialog'],
    verification: 'Route & settings control verification',
  },
  {
    id: 'help_support',
    module: 'Help & Support',
    route: '/app/system/help',
    roles: ['student', 'faculty', 'recruiter', 'placement_officer', 'admin'],
    actions: ['navigate_module', 'scroll_page'],
    verification: 'Route verification',
  },
];

// Live runtime registry of mounted React module handlers and screen data providers
const liveHandlers = new Map();
const liveDataProviders = new Map();
const screenDataListeners = new Set();
let screenDataNotifyTimer = null;

// Cache for DOM capability discovery
let capabilityDiscoveryCache = null;
let capabilityDiscoveryCacheTime = 0;
const CAPABILITY_DISCOVERY_TTL = 2000; // 2 second cache

export function notifyScreenDataChanged() {
  if (screenDataListeners.size === 0) return;
  if (screenDataNotifyTimer) clearTimeout(screenDataNotifyTimer);
  screenDataNotifyTimer = setTimeout(() => {
    screenDataNotifyTimer = null;
    // Invalidate capability discovery cache on screen change
    capabilityDiscoveryCache = null;
    capabilityDiscoveryCacheTime = 0;
    for (const cb of screenDataListeners) {
      try { cb(); } catch {}
    }
  }, 100); // Reduced from 250ms to 100ms
}

export function subscribeScreenDataChanged(cb) {
  if (typeof cb !== 'function') return () => {};
  screenDataListeners.add(cb);
  return () => {
    screenDataListeners.delete(cb);
  };
}

export function registerScreenDataProvider(moduleId, providerFn) {
  if (!moduleId || typeof providerFn !== 'function') return;
  liveDataProviders.set(moduleId, providerFn);
  notifyScreenDataChanged();
}

export function unregisterScreenDataProvider(moduleId) {
  if (!moduleId) return;
  liveDataProviders.delete(moduleId);
  notifyScreenDataChanged();
}

export function getRegisteredScreenData() {
  const result = {};
  for (const [modId, fn] of liveDataProviders.entries()) {
    try {
      const val = fn();
      if (val) result[modId] = val;
    } catch {}
  }
  return result;
}

export function registerComponentCapabilities(moduleId, handlers = {}) {
  if (!moduleId || typeof handlers !== 'object') return;
  liveHandlers.set(moduleId, handlers);
  // Invalidate capability discovery cache
  capabilityDiscoveryCache = null;
  capabilityDiscoveryCacheTime = 0;
}

export function unregisterComponentCapabilities(moduleId) {
  if (!moduleId) return;
  liveHandlers.delete(moduleId);
  // Invalidate capability discovery cache
  capabilityDiscoveryCache = null;
  capabilityDiscoveryCacheTime = 0;
}

export function getRegisteredHandler(actionName) {
  for (const [, handlers] of liveHandlers.entries()) {
    if (handlers && typeof handlers[actionName] === 'function') {
      return handlers[actionName];
    }
  }
  return null;
}

export function getRegisteredCapabilityNames() {
  const names = new Set();
  for (const [, handlers] of liveHandlers.entries()) {
    if (handlers) {
      Object.keys(handlers).forEach((k) => {
        if (typeof handlers[k] === 'function') names.add(k);
      });
    }
  }
  return Array.from(names);
}

/**
 * React hook for pages/components to dynamically register their live handlers.
 */
export function useSkillioCapabilities(moduleId, handlers) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const proxy = new Proxy(
      {},
      {
        get(_target, prop) {
          const fn = handlersRef.current?.[prop];
          return typeof fn === 'function' ? (...args) => fn(...args) : undefined;
        },
        ownKeys() {
          return Object.keys(handlersRef.current || {});
        },
        getOwnPropertyDescriptor(_target, prop) {
          if (handlersRef.current && prop in handlersRef.current) {
            return { enumerable: true, configurable: true };
          }
          return undefined;
        },
      }
    );
    registerComponentCapabilities(moduleId, proxy);
    return () => unregisterComponentCapabilities(moduleId);
  }, [moduleId]);
}

export function discoverCapabilitiesFromDom(refresh = false) {
  if (typeof document === 'undefined') return [];
  
  // Return cached result if within TTL
  const now = Date.now();
  if (!refresh && capabilityDiscoveryCache && now - capabilityDiscoveryCacheTime < CAPABILITY_DISCOVERY_TTL) {
    return capabilityDiscoveryCache;
  }
  
  const discovered = new Set(getRegisteredCapabilityNames());
  document
    .querySelectorAll('main button, main [role="tab"], main select, main input[placeholder]')
    .forEach((el) => {
      if (el.offsetParent === null || el.disabled) return;
      const label = (
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.textContent ||
        ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      if (label && label.length >= 2 && label.length <= 40) {
        discovered.add(label);
      }
    });
  
  const result = Array.from(discovered).slice(0, 15); // Reduced from 20 to 15
  capabilityDiscoveryCache = result;
  capabilityDiscoveryCacheTime = now;
  return result;
}

export function getGlobalCapabilitySummary() {
  return GLOBAL_CAPABILITY_INVENTORY.map((m) => ({
    id: m.id,
    module: m.module,
    route: m.route,
    actions: m.actions,
  }));
}
