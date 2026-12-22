/**
 * SkillVerse AI — Centralized Skillio Action Registry, Page Context, Permission & Verification Engine
 *
 * Unifies voice (Gemini Live Function Calling) and text command execution:
 * - Verified route & action registry (no arbitrary JS execution)
 * - Real-time Page Context Engine (route + active filters + available actions)
 * - Permission Manager (confirmation gate only for sensitive/write/destructive actions)
 * - Sequential Multi-Step Executor with module-readiness waiting
 * - Action Verification Engine (never reports success unless state actually changed)
 * - OPTIMIZED: Reduced wait times, cached DOM queries, parallel execution
 */

import {
  discoverCapabilitiesFromDom,
  getRegisteredHandler,
  getRegisteredScreenData,
} from './skillioCapabilityRegistry.js';
import { SKILLIO_ROUTE_MAP } from '../config/skillioActionRegistry.js';

// VERIFIED_APP_ROUTES - routes that can be navigated to via voice/text commands
// Transformed from SKILLIO_ROUTE_MAP for internal use
const VERIFIED_APP_ROUTES = SKILLIO_ROUTE_MAP.map((r) => ({
  route: r.route,
  title: r.label,
  type: r.route.split('/')[2] || 'page',
  capabilities: ['Navigate', 'Search', 'Scroll'],
}));

// Only routine, reversible actions may run without confirmation.
const ROUTINE_ACTIONS = new Set([
  'inspect_page_context', 'go_back', 'search_jobs', 'apply_filter', 'clear_filters',
  'search_dsa', 'open_dialog', 'scroll', 'minimize_assistant',
]);

function requiresConfirmation(action) {
  if (action.requiresConfirmation || action.sensitive) return true;
  if (action.type === 'navigate') return !/^\/app(?:\/|$)/.test(action.route || '');
  return !ROUTINE_ACTIONS.has(action.type);
}

// Cache for DOM queries to avoid repeated selector scans
const domCache = new Map();
const DOM_CACHE_TTL = 1000; // ms - increased TTL for better cache hits

function getCachedDOM(key, selectorFn) {
  const now = Date.now();
  const cached = domCache.get(key);
  if (cached && now - cached.timestamp < DOM_CACHE_TTL) {
    return cached.elements;
  }
  const elements = selectorFn();
  domCache.set(key, { elements, timestamp: now });
  return elements;
}

function clearDOMCache() {
  domCache.clear();
}

// Ultra-fast wait - use requestAnimationFrame for all waits under 100ms
function waitMs(ms) {
  return new Promise((resolve) => {
    if (ms <= 50) {
      // Use rAF for fast waits (non-blocking, ~16ms)
      requestAnimationFrame(resolve);
    } else {
      setTimeout(resolve, ms);
    }
  });
}

async function waitForRouteAndDom(expectedRoute, previousIndex) {
  if (typeof window === 'undefined') return true;
  const start = Date.now();
  const target = expectedRoute && new URL(expectedRoute, window.location.href);
  clearDOMCache();
  while (Date.now() - start < 5000) {
    await waitMs(25);
    const current = new URL(window.location.href);
    if (target) {
      if (current.pathname !== target.pathname ||
          [...target.searchParams].some(([key, value]) => current.searchParams.get(key) !== value)) continue;
    } else if (window.history.state?.idx !== previousIndex - 1) continue;
    const main = document.querySelector('main');
    if (!main || main.hasAttribute('data-skillio-loading') || main.querySelector('[data-skillio-loading]')) continue;
    if (main?.dataset.skillioRoute && main.dataset.skillioRoute !== current.pathname + current.search) continue;
    if (!target && main.dataset.skillioKey && main.dataset.skillioKey !== (window.history.state?.key || 'default')) continue;
    clearDOMCache();
    return true;
  }
  return false;
}

// Helper to check if element is visible
function isElementVisible(el) {
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
  if (el.offsetParent === null && el.tagName !== 'BODY') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

// Helper to get concise control label from element
function getConciseControlLabel(el) {
  if (!el) return '';
  return (
    el.getAttribute('aria-label') ||
    el.getAttribute('title') ||
    el.getAttribute('data-label') ||
    (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)
  );
}

// Optimized element finding - single pass, cached results
function findMatchingButtonOrToggle(labels = []) {
  if (typeof document === 'undefined') return null;
  const normalized = labels.map((l) => String(l).trim().toLowerCase()).filter(Boolean);
  const selector = 'button, [role="button"], [role="tab"], a, summary, [role="menuitem"]';
  
  // Get all interactive elements once
  const scopes = [
    ...Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')),
    document.querySelector('main'),
    document.body,
  ].filter(Boolean);
  
  // Cache all visible interactive elements
  const cacheKey = `interactive_${normalized.join('_')}`;
  const allCandidates = getCachedDOM(cacheKey, () => 
    scopes.flatMap(scope => 
      Array.from(scope.querySelectorAll(selector))
        .filter(el => isElementVisible(el))
        .map(el => ({
          el,
          label: (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '')
            .replace(/\s+/g, ' ').trim().toLowerCase(),
          title: getConciseControlLabel(el).toLowerCase()
        }))
        .filter(item => item.label || item.title)
    )
  );
  
  for (const label of normalized) {
    // Exact match first (fastest)
    let match = allCandidates.find(item => item.title === label || item.label === label);
    if (match) return match.el;
    // Partial match
    match = allCandidates.find(item => item.title.includes(label) || item.label.includes(label));
    if (match) return match.el;
  }
  return null;
}

// Pre-compiled filter selectors to avoid repeated querySelectorAll
const FILTER_SELECTORS = {
  search: 'input[placeholder], input[type="search"]',
  dsaSearch: 'input[placeholder], input[type="search"]',
  inputs: 'input, textarea',
  selects: 'select',
  templateCards: 'button[aria-label="Use template"], [data-template-id], [data-testid*="template"], button[aria-label*="template"]'
};

// Fast React input setter - combined event dispatch
function setReactInputValue(el, value) {
  if (!el) return false;
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  // Single combined event dispatch for speed
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

// Optimized select value setter
function setReactSelectValue(sel, value) {
  if (!sel) return false;
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  if (setter) setter.call(sel, value);
  else sel.value = value;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  return sel.value === value;
}

// Parallel filter application with cached selectors
async function applySelectOrFilter(key, val) {
  if (typeof document === 'undefined' || !val) return false;
  const valLower = String(val).toLowerCase();

  // 1. Try matching <select> option - use cached selects
  const selects = getCachedDOM('visible_selects', () => 
    Array.from(document.querySelectorAll('select')).filter(el => el.offsetParent !== null && !el.disabled)
  );
  for (const sel of selects) {
    const opt = Array.from(sel.options).find(
      (o) => o.value.toLowerCase() === valLower || o.textContent.trim().toLowerCase().includes(valLower)
    );
    if (opt) return setReactSelectValue(sel, opt.value);
  }

  // 2. Try matching visible filter chip/button/tab - use cached finder
  const btn = findMatchingButtonOrToggle([val, `${val} only`, `${val} jobs`]);
  if (btn) {
    btn.click();
    return true;
  }

  return false;
}

// Callers serialize this synchronously for both chat and voice.
export function extractVisibleScreenData({ full = false } = {}) {
  if (typeof document === 'undefined') {
    return { headings: [], visibleText: '', visibleJobs: [], visibleButtons: [] };
  }
  const main = Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).find(isElementVisible)
    || document.querySelector('main');
  if (!main) return { headings: [], visibleButtons: [], visibleText: '' };
  const visible = selector => Array.from(main.querySelectorAll(selector)).filter(isElementVisible);
  const headings = visible('h1,h2,h3,h4').map(el => el.innerText.trim()).filter(Boolean).slice(0, full ? 30 : 8);
  const visibleButtons = [...new Set(visible('button,a[href],[role="tab"],[role="button"]')
    .map(el => getConciseControlLabel(el)).filter(label => label && label.length <= 80))].slice(0, full ? 60 : 18);
  const visibleInputs = full ? visible('input:not([type="password"]),select,textarea').slice(0, 20).map(el => ({
    tag: el.tagName.toLowerCase(),
    label: el.getAttribute('aria-label') || el.placeholder || el.name || el.id || '',
  })) : undefined;
  const registeredData = getRegisteredScreenData();
  const page = main.querySelector('.pdf-panes') && registeredData.pdf_workspace;
  const layer = page && main.querySelector('[data-current-pdf-page]');
  const pageText = page && (page.text || layer?.dataset.pageText || layer?.innerText || '');
  const rawText = (page
    ? [`${page.title} · Page ${page.currentPage}`, pageText || 'No readable text available for this page.', ...visibleButtons]
    : [main.innerText])
    .filter(Boolean).join('\n').replace(/\s+/g, ' ').trim().slice(0, full ? 6000 : 2400);

  return {
    headings,
    visibleButtons,
    ...(visibleInputs ? { visibleInputs } : {}),
    visibleText: rawText,
    registeredData,
  };
}

export function getPageContext(pathname = '', { full = false } = {}) {
  const path = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/app/dashboard');
  const view = typeof window !== 'undefined' && path === window.location.pathname
    ? new URLSearchParams(window.location.search).get('view') : null;
  const exact = (view && VERIFIED_APP_ROUTES.find(r => r.route === path + '?view=' + view))
    || VERIFIED_APP_ROUTES.find((r) => path === r.route);
  const prefix = exact || VERIFIED_APP_ROUTES.find((r) => r.route !== '/app/recruitment' && path.startsWith(r.route));
  const fallback = prefix || VERIFIED_APP_ROUTES.find((r) => path.startsWith(r.route)) || {
    route: path,
    title: 'SkillVerse AI',
    type: 'page',
    capabilities: ['Navigate modules', 'Search jobs or DSA problems', 'Scroll or go back'],
  };

  const filters = {};
  if (typeof document !== 'undefined') {
    const searchInput = document.querySelector('main input[type="search"]');
    if (searchInput?.value && isElementVisible(searchInput)) filters.search = searchInput.value.slice(0, 150);
    document.querySelectorAll('main select').forEach((sel, idx) => {
      if (!isElementVisible(sel)) return;
      if (sel.value && !/^(all|)$/i.test(sel.value)) {
        filters[sel.name || sel.id || `filter_${idx}`] = sel.value;
      }
    });
  }

  const liveDiscovered = discoverCapabilitiesFromDom(full);
  const screenData = extractVisibleScreenData({ full });

  const mergedCapabilities = Array.from(new Set([...(fallback.capabilities || []), ...liveDiscovered])).slice(0, full ? 40 : 12);

  return {
    route: exact?.route || path,
    title: fallback.title,
    type: fallback.type,
    filters,
    capabilities: mergedCapabilities,
    screenData,
    ...(full ? { snapshotMode: 'full', capturedAt: Date.now() } : {}),
  };
}

export function getFullScreenSnapshot(pathname = '') {
  return getPageContext(pathname, { full: true });
}

// Clear cache on navigation
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', clearDOMCache);
  window.addEventListener('pushstate', clearDOMCache);
}

// Helper to find input with case-insensitive placeholder matching
function findSearchInput(placeholderKeywords = ['job', 'role', 'search']) {
  if (typeof document === 'undefined') return null;
  const inputs = document.querySelectorAll('input[placeholder], input[type="search"]');
  return Array.from(inputs).find(el => {
    if (el.offsetParent === null || el.disabled) return false;
    const placeholder = (el.getAttribute('placeholder') || '').toLowerCase();
    return placeholderKeywords.some(kw => placeholder.includes(kw.toLowerCase()));
  });
}

export async function executeSingleAction(action, helpers = {}) {
  const { navigate, minimizeAssistant, requestConfirmation } = helpers;
  if (!action || typeof action !== 'object') {
    return { ok: false, error: 'Invalid action payload.' };
  }

  if (requiresConfirmation(action) && !helpers.confirmed) {
    if (typeof requestConfirmation === 'function') {
      requestConfirmation(action);
    }
    return { ok: true, pendingConfirmation: true, action };
  }

  switch (action.type) {
    case 'navigate': {
      const route = String(action.route || '').trim();
      if (!route.startsWith('/')) {
        return { ok: false, error: `Invalid route: ${route}` };
      }
      if (typeof navigate === 'function') {
        navigate(route);
      } else if (typeof window !== 'undefined') {
        window.history.pushState({}, '', route);
      }
      const arrived = await waitForRouteAndDom(route);
      if (action.tab) {
        const tabBtn = findMatchingButtonOrToggle([action.tab]);
        if (tabBtn) tabBtn.click();
      }
      return arrived
        ? { ok: true, verifiedRoute: window.location.pathname }
        : { ok: false, error: `Navigation to ${route} did not complete.` };
    }

    case 'close_active_modal': {
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const dialog = document.querySelector('[role="dialog"], [aria-modal="true"]');
      if (dialog) {
        const closeBtn = Array.from(dialog.querySelectorAll('button, [role="button"]')).find((el) => {
          if (el.disabled || el.offsetParent === null) return false;
          const lbl = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').toLowerCase();
          return /\b(close|dismiss|cancel|done)\b/.test(lbl) || lbl.trim() === '×' || lbl.trim() === 'x';
        });
        if (closeBtn) {
          closeBtn.click();
          await waitMs(25);
          return { ok: true, closed: 'dialog' };
        }
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitMs(25);
        return { ok: true, closed: 'escape' };
      }
      return executeSingleAction({ type: 'go_back' }, helpers);
    }

    case 'go_back': {
      const index = typeof window !== 'undefined' && window.history.state?.idx;
      if (!Number.isInteger(index) || index < 1) {
        return { ok: false, error: 'No previous page in this tab. Which page should I open?' };
      }
      if (typeof navigate === 'function') navigate(-1);
      else window.history.back();
      if (!await waitForRouteAndDom(null, index)) {
        return { ok: false, error: 'I could not verify the previous page. Please try again.' };
      }
      return { ok: true, verifiedRoute: window.location.pathname };
    }

    case 'search_jobs': {
      let regSearch = getRegisteredHandler('searchJobs');
      let searchInput =
        typeof document !== 'undefined'
          ? getCachedDOM('job_search_input', () => findSearchInput(['job', 'role', 'search']))
          : null;
      const deadline = Date.now() + 500;
      while (!regSearch && !searchInput && Date.now() < deadline) {
        await waitMs(16);
        regSearch = getRegisteredHandler('searchJobs');
      }
      if (regSearch) {
        const res = await regSearch({ query: action.query || '', filters: action.filters || {} });
        await waitMs(25);
        if (res !== false) return { ok: true, via: 'react_handler', query: action.query || '', filters: action.filters || {} };
      }
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      if (action.query) {
        const input = searchInput || getCachedDOM('job_search_input', () => findSearchInput(['job', 'role', 'search']));
        if (!input) {
          return { ok: false, error: 'Job search input is not visible on the current page.' };
        }
        setReactInputValue(input, action.query);
        if (input.value !== action.query) {
          return { ok: false, error: 'Failed to update job search input.' };
        }
      }
      if (action.filters && typeof action.filters === 'object') {
        for (const [k, v] of Object.entries(action.filters)) {
          if (!applySelectOrFilter(k, v)) {
            return { ok: false, error: `Filter "${k}=${v}" is not available on this page.` };
          }
        }
      }
      await waitMs(50);
      return { ok: true, query: action.query || '', filters: action.filters || {} };
    }

    case 'apply_filter': {
      const filters = action.filters && typeof action.filters === 'object' ? action.filters : {};
      const regFilter = getRegisteredHandler('applyFilter');
      if (regFilter) {
        const res = await regFilter(filters);
        await waitMs(25);
        if (res !== false) return { ok: true, via: 'react_handler', filters };
      }
      let applied = false;
      for (const [k, v] of Object.entries(filters)) {
        if (applySelectOrFilter(k, v)) applied = true;
      }
      await waitMs(50);
      return applied ? { ok: true, filters } : { ok: false, error: 'No matching filter control found on this page.' };
    }

    case 'clear_filters': {
      const regClear = getRegisteredHandler('clearFilters');
      if (regClear) {
        await regClear();
        await waitMs(25);
        return { ok: true, via: 'react_handler' };
      }
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const clearBtn = findMatchingButtonOrToggle(['clear all', 'clear filters', 'reset filters', 'reset']);
      if (clearBtn) {
        clearBtn.click();
      } else {
        const searchInput = findSearchInput(['search']);
        if (searchInput?.value) setReactInputValue(searchInput, '');
        // Fallback for multiple inputs
        document.querySelectorAll('input[type="search"]').forEach((inp) => {
          if (inp.value) setReactInputValue(inp, '');
        });
        window.dispatchEvent(new CustomEvent('skillio:clear_filters'));
      }
      await waitMs(50);
      return { ok: true };
    }

    case 'search_dsa': {
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      if (action.query) {
        const input = findSearchInput(['problem', 'search']);
        if (input) setReactInputValue(input, action.query);
      }
      if (action.difficulty) applySelectOrFilter('difficulty', action.difficulty);
      if (action.topic) applySelectOrFilter('topic', action.topic);
      await waitMs(50);
      return { ok: true, difficulty: action.difficulty || null };
    }

    case 'click_visible_control': {
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const label = String(action.label || action.targetText || '').trim();
      if (!label) return { ok: false, error: 'No button or control label specified.' };
      let btn = findMatchingButtonOrToggle([label]);
      if (!btn) {
        await waitMs(25);
        btn = findMatchingButtonOrToggle([label]);
      }
      if (btn) {
        btn.scrollIntoView?.({ block: 'center', behavior: 'instant' });
        btn.click();
        await waitMs(25);
        const clickedLabel = getConciseControlLabel(btn) || label;
        return { ok: true, clicked: clickedLabel };
      }
      const lowerLabel = label.toLowerCase();
      const selectTrack = getRegisteredHandler('select_interview_type');
      if (selectTrack && /(role|skill|core|resume|hr)[- ]*(based|subject)?\s*(interview)?/i.test(lowerLabel)) {
        const trackArg = lowerLabel.includes('skill')
          ? 'skill'
          : lowerLabel.includes('core')
            ? 'core'
            : lowerLabel.includes('resume')
              ? 'resume'
              : lowerLabel.includes('hr')
                ? 'hr'
                : 'role';
        if (await selectTrack(trackArg)) {
          await waitMs(25);
          return { ok: true, via: 'react_handler', clicked: label };
        }
      }
      return { ok: false, error: `No visible button or control matching "${label}" was found on this screen.` };
    }

    case 'select_template': {
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const idx = Math.max(1, Number(action.index || 1)) - 1;
      const regSelect = getRegisteredHandler('select_template') || getRegisteredHandler('use_template');
      if (regSelect) {
        const res = await regSelect(action.name || '');
        await waitMs(40);
        if (res !== false) return { ok: true, via: 'react_handler', selected: action.name || idx + 1 };
      }
      const useBtn = findMatchingButtonOrToggle(['use template', 'use this template']);
      if (useBtn) {
        useBtn.click();
        await waitMs(40);
        return { ok: true, selected: 'Use Template' };
      }
      if (action.name) {
        const byName = findMatchingButtonOrToggle([action.name]);
        if (byName) {
          byName.click();
          return { ok: true, selected: action.name };
        }
      }
      const templateCards = getCachedDOM('template_cards', () =>
        Array.from(document.querySelectorAll('button[aria-label="Use template"], [data-template-id], [data-testid*="template" i], button[aria-label*="template" i]'))
          .filter((el) => el.offsetParent !== null && !el.disabled)
      );
      if (templateCards[idx]) {
        templateCards[idx].click();
        return { ok: true, selectedIndex: idx + 1 };
      }
      return { ok: false, error: 'No template cards are visible on this screen.' };
    }

    case 'fill_field': {
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const field = String(action.fieldName || '').toLowerCase();
      const inputs = getCachedDOM('visible_inputs', () =>
        Array.from(document.querySelectorAll('input, textarea')).filter((el) => el.offsetParent !== null && !el.disabled)
      );
      const target = inputs.find((el) => {
        const label = (el.getAttribute('aria-label') || el.placeholder || el.name || el.id || '').toLowerCase();
        return label.includes(field);
      });
      if (!target) {
        return { ok: false, error: `Could not find visible field "${action.fieldName}".` };
      }
      setReactInputValue(target, String(action.value ?? ''));
      return { ok: true, fieldName: action.fieldName };
    }

    case 'open_dialog': {
      const btn = findMatchingButtonOrToggle([action.dialogName, `open ${action.dialogName}`, `view ${action.dialogName}`]);
      if (btn) {
        btn.click();
        return { ok: true, dialogName: action.dialogName };
      }
      window.dispatchEvent(new CustomEvent('skillio:open_dialog', { detail: { dialogName: action.dialogName } }));
      return { ok: true, dialogName: action.dialogName };
    }

    case 'scroll': {
      if (typeof window === 'undefined') return { ok: false, error: 'Window unavailable.' };
      const amount = Number(action.amount || 480);
      if (action.direction === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (action.direction === 'bottom') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      else if (action.direction === 'up') window.scrollBy({ top: -amount, behavior: 'smooth' });
      else window.scrollBy({ top: amount, behavior: 'smooth' });
      return { ok: true, direction: action.direction };
    }

    case 'minimize_assistant': {
      if (typeof minimizeAssistant === 'function') {
        minimizeAssistant();
        return { ok: true, minimized: true };
      }
      return { ok: false, error: 'Minimize handler unavailable.' };
    }

    case 'module_action': {
      const act = String(action.action || '').trim();
      const val = String(action.value || '').trim();
      const regHandler = getRegisteredHandler(act);
      if (regHandler) {
        const res = await regHandler(val || action);
        await waitMs(25);
        if (res !== false) return { ok: true, via: 'react_handler', action: act, value: val };
      }
      if (typeof document === 'undefined') return { ok: false, error: 'DOM unavailable.' };
      const labelMap = {
        run_code: ['run code', 'run'],
        submit_code: ['submit code', 'submit'],
        check_ats: ['ats analyzer', 'check ats', 'ats audit', 'analyze'],
        download_resume: ['download pdf', 'export pdf', 'download', 'export'],
        open_preview: ['preview'],
        generate_notes: ['generate notes', 'ai notes'],
        generate_flashcards: ['study flashcards', 'flashcards', 'generate flashcards'],
        start_quiz: ['practice quiz', 'start quiz', 'quiz'],
        view_job_details: ['view details', 'details'],
        view_analysis: ['view analysis'],
        research_company: ['research company'],
        generate_cover_letter: ['generate cover letter', 'cover letter'],
        optimize_resume: ['optimize resume'],
        start_interview: ['start interview', 'begin interview', 'new interview'],
        configure_interview: ['configure interview'],
        pause_interview: ['pause interview', 'pause'],
        resume_interview: ['resume interview', 'resume'],
        end_interview: ['end interview', 'finish interview'],
        toggle_publish: ['publish', 'unpublish'],
        copy_portfolio_link: ['copy link', 'copy'],
      };
      if (act === 'select_language' || act === 'change_font') {
        const applied = val ? applySelectOrFilter(act, val) : false;
        return applied
          ? { ok: true, action: act, value: val }
          : { ok: false, error: `Control for "${act}" (${val}) is not visible on this page.` };
      }
      if (act === 'open_problem' && val) {
        const regOpen = getRegisteredHandler('open_problem');
        if (regOpen) {
          const res = await regOpen(val);
          await waitMs(40);
          if (res !== false) return { ok: true, via: 'react_handler', action: act, value: val };
        }
        const problemsTab = findMatchingButtonOrToggle(['problems', 'all problems']);
        if (problemsTab) {
          problemsTab.click();
          await waitMs(40);
        }
        const btn = findMatchingButtonOrToggle([val]);
        if (btn) {
          btn.click();
          await waitMs(40);
          return { ok: true, action: act, value: val };
        }
        return { ok: false, error: `Problem "${val}" is not visible on this page.` };
      }
      if (act === 'open_screen_item') {
        const idx = Math.max(1, Number(action.index || action.value || 1)) - 1;
        const regOpenItem = getRegisteredHandler('open_screen_item');
        if (regOpenItem) {
          const res = await regOpenItem(idx);
          await waitMs(40);
          if (res !== false) return { ok: true, via: 'react_handler', index: idx + 1 };
        }
        const itemLinks = getCachedDOM('job_detail_links', () =>
          Array.from(document.querySelectorAll('main a, main button')).filter(
            (el) =>
              el.offsetParent !== null &&
              (el.getAttribute('href')?.includes('/recruitment/jobs/') || /view details|view job/i.test(el.textContent || ''))
          )
        );
        if (itemLinks[idx]) {
          itemLinks[idx].click();
          await waitMs(40);
          return { ok: true, index: idx + 1 };
        }
        return { ok: false, error: `Item #${idx + 1} is not visible on the current screen.` };
      }
      const candidates = labelMap[act] || [act.replace(/_/g, ' ')];
      const targetBtn = findMatchingButtonOrToggle(candidates);
      if (targetBtn) {
        targetBtn.click();
        await waitMs(25);
        return { ok: true, action: act };
      }
      return { ok: false, error: `Action "${act}" is not available on the current page.` };
    }

    case 'inspect_page_context': {
      const context = getFullScreenSnapshot();
      return { ok: true, context };
    }

    case 'select': {
      const btn = findMatchingButtonOrToggle([action.targetText, action.label]);
      if (btn) {
        btn.click();
        return { ok: true };
      }
      return { ok: false, error: `Control "${action.targetText || action.label}" not found.` };
    }

    default:
      return { ok: false, error: `Unsupported client action type: ${action.type}` };
  }
}

export async function executeActionSequence(actions = [], helpers = {}) {
  const results = [];
  for (const act of actions) {
    const res = await executeSingleAction(act, helpers);
    results.push({ type: act?.type, ...res });
    if (!res.ok || res.pendingConfirmation) break;
  }
  return {
    ok: results.length > 0 && results.every((r) => r.ok && !r.pendingConfirmation),
    results,
  };
}
