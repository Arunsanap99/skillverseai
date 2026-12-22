import { validEmployer } from './posting.js';
import { isSafeExternalUrl } from './security.js';

const ACCESSIBILITY_OR_NAV_RX =
  /^(skip to (?:main )?content|skip navigation|accessibility|cookie (?:policy|settings|preferences)|manage cookies|privacy policy|terms (?:of service|and conditions)|home|about us|contact us|log\s?in|sign\s?(?:in|up)|register|menu|close|search|back to top)$/i;

const MARKETING_CULTURE_RX =
  /^(?:how we work|life at\b|grow with\b|working at\b|why join\b|our (?:mission|values|story|culture|team)|meet the team|diversity\s*(?:&|and)\s*inclusion|join us\.?\s*(?:do good work\.?)?|explore opportunities|view all (?:jobs|openings|roles)|see all (?:jobs|openings)|discover more|learn more|get started|request a? ?demo|book a demo|talk to sales|contact sales|founders?\s*&\s*ceos?.*|financeclose.*)$/i;

const NON_JOB_URL_PATH_RX =
  /\/(?:privacy|terms|legal|cookies?|about(?:-us)?|contact(?:-us)?|pricing|customers|solutions|products?|features?|security|resources|blog|news|press|events|webinars?|culture|life-at|benefits|login|sign-?in|sign-?up|register)(?:\/|$|\?)/i;

const BARE_CAREER_LANDING_RX = /^https?:\/\/[^/]+\/(?:careers?|jobs?|join-us|openings?|work-with-us)\/?(?:\?.*)?$/i;

const ROLE_NOUN_RX =
  /\b(?:engineer|developer|programmer|architect|sde|intern(?:ship)?|analyst|manager|designer|scientist|consultant|specialist|lead|director|vp|head|coordinator|associate|trainee|trainer|fresher|graduate|apprentice|fellow|qa|sdet|devops|sre|sysadmin|administrator|technician|researcher|recruiter|hr|talent|product|marketing|sales|account|finance|accountant|controller|operations|support|representative|executive|officer|strategist|writer|editor|counsel|lawyer|nurse|doctor|tutor|instructor|mentor|fullstack|full[- ]stack|frontend|front[- ]end|backend|back[- ]end|mobile|android|ios|cloud|data|ml|ai|security|network|database|dba|scrum|sme|processor|praktikum|werkstudent|premaster)\b/i;

const TRUSTED_ATS_SOURCES = new Set([
  'greenhouse',
  'lever',
  'ashby',
  'workable',
  'smartrecruiters',
  'workday',
  'bamboohr',
  'recruitee',
  'teamtailor',
  'personio',
  'rippling',
  'breezyhr',
  'jobvite',
  'icims',
  'jsonld',
  'himalayas',
  'arbeitnow',
  'remotive',
  'remoteok',
  'jobicy',
  'themuse',
  'adzuna',
  'jooble',
]);

const FABRICATED_DESC_RX = /^official career opening at\s+.+\(.+\)\.?$/i;

/**
 * Multi-layer centralized job validation pipeline.
 * Distinguishes legitimate job vacancies from website navigation links,
 * accessibility anchors, marketing copy, product pages, and culture headings.
 */
export const validateJobRecord = (job = {}) => {
  const reasons = [];
  const title = String(job.title || '').replace(/\s+/g, ' ').trim();
  const companyName = String(job.companyName || job.company || '').replace(/\s+/g, ' ').trim();
  const desc = String(job.description || '').replace(/\s+/g, ' ').trim();
  const applyUrl = String(job.applyUrl || job.directApplyUrl || job.originalApplyUrl || '').trim();
  const source = String(job.source || '').toLowerCase();
  const atsProvider = String(job.atsProvider || '').toLowerCase();

  if (!title || title.length < 4 || title.length > 220) {
    reasons.push('invalid_title_length');
  }
  if (!validEmployer(companyName) || /^(unknown|n\/a|none)$/i.test(companyName)) {
    reasons.push('missing_employer_identity');
  }
  const isTrustedStructuredSource =
    TRUSTED_ATS_SOURCES.has(source) ||
    TRUSTED_ATS_SOURCES.has(atsProvider) ||
    Boolean(job.hasJsonLdJobPosting) ||
    Boolean(job.requisitionId);

  if (ACCESSIBILITY_OR_NAV_RX.test(title)) {
    reasons.push('accessibility_or_nav_link');
  }
  if (MARKETING_CULTURE_RX.test(title)) {
    reasons.push('marketing_or_culture_heading');
  }
  // Detect concatenated marketing card copy like "Founders & CEOsBill usage" or "FinanceClose, forecast" on non-ATS HTML scrapes
  if (
    !isTrustedStructuredSource &&
    /[a-z][A-Z][a-z]+/.test(title) &&
    !ROLE_NOUN_RX.test(title) &&
    desc.length < 150
  ) {
    reasons.push('concatenated_marketing_copy');
  }

  if (!applyUrl || !isSafeExternalUrl(applyUrl)) {
    reasons.push('missing_or_unsafe_apply_url');
  } else {
    if (NON_JOB_URL_PATH_RX.test(applyUrl) && !/\/jobs\/|\/job\/|[?&](?:gh_jid|jobId|ashby_jid|lever)=/i.test(applyUrl)) {
      reasons.push('non_job_url_path');
    }
    if (BARE_CAREER_LANDING_RX.test(applyUrl) && source === 'company_careers_chromium') {
      reasons.push('bare_career_landing_page');
    }
  }

  if (FABRICATED_DESC_RX.test(desc)) {
    reasons.push('fabricated_placeholder_description');
  }

  if (!isTrustedStructuredSource) {
    const hasRoleSignal = ROLE_NOUN_RX.test(title);
    const hasDetailUrl =
      /(?:boards\.greenhouse\.io|jobs\.(?:eu\.)?lever\.co|jobs\.ashbyhq\.com|apply\.workable\.com|jobs\.smartrecruiters\.com|myworkdayjobs\.com)\/.+\/.+|[?&](?:gh_jid|jobId|lever-origin)=/i.test(
        applyUrl
      ) || /\/(?:jobs?|positions?|openings?|requisitions?|careers)\/[a-z0-9_-]{4,}/i.test(applyUrl);

    if (!hasRoleSignal && !hasDetailUrl) {
      reasons.push('no_vacancy_or_role_signal');
    }
    if (!hasRoleSignal && desc.length < 80) {
      reasons.push('insufficient_non_ats_vacancy_evidence');
    }
  }

  if (/\b(?:pay\s+registration\s+fee|security\s+deposit\s+for\s+interview|whatsapp\s+only\s+hiring)\b/i.test(desc)) {
    reasons.push('fraudulent_listing_signal');
  }

  const uniqueReasons = Array.from(new Set(reasons));
  return {
    valid: uniqueReasons.length === 0,
    reasons: uniqueReasons,
    classification: uniqueReasons.length === 0 ? 'valid' : 'invalid',
  };
};
