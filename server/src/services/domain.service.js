/**
 * SkillVerse AI — Custom Domain Service (Phase 4)
 *
 * Verifies custom domain DNS/MX records using Node's built-in dns.promises.
 * No external provider dependency — pure Node standard library.
 */

import { promisify } from 'util';
import { resolve4, resolveCname, resolveMx, resolveTxt } from 'dns';

const resolve4Async = promisify(resolve4);
const resolveCnameAsync = promisify(resolveCname);
const resolveMxAsync = promisify(resolveMx);
const resolveTxtAsync = promisify(resolveTxt);

// Expected records for a custom domain pointing at skillverse.app
const HOSTING_A_TARGET = 'skillverse.app';
const CNAME_TARGET = 'skillverse.app';
const TXT_VERIFY_PREFIX = '_skillverse';

/**
 * Check all DNS records for a domain and return a verification report.
 * @param {string} domain — e.g. 'arunsanap.dev'
 * @param {string} verificationToken — unique token for TXT verification
 * @returns {Promise<{ a: {...}, cname: {...}, mx: {...}, txt: {...}, verified: boolean }>}
 */
export const verifyDomainDns = async (domain, verificationToken) => {
  const results = { a: null, cname: null, mx: null, txt: null };
  let allOk = true;

  // A record: @ -> hosting IP (we can't know the exact IP, so just require an A record exists)
  try {
    const aRecords = await resolve4Async(domain);
    results.a = { ok: aRecords.length > 0, records: aRecords, message: aRecords.length > 0 ? 'A record present' : 'No A record found' };
    if (aRecords.length === 0) allOk = false;
  } catch (err) {
    results.a = { ok: false, records: [], message: 'No A record found' };
    allOk = false;
  }

  // CNAME: www -> skillverse.app
  try {
    const cnameRecords = await resolveCnameAsync(`www.${domain}`);
    const matched = cnameRecords.some((r) => r.includes(CNAME_TARGET));
    results.cname = { ok: matched, records: cnameRecords, message: matched ? 'www CNAME points to skillverse.app' : 'www CNAME does not point to skillverse.app' };
    if (!matched) allOk = false;
  } catch (err) {
    results.cname = { ok: false, records: [], message: 'No www CNAME record found' };
    allOk = false;
  }

  // MX: optional email MX records (Google Workspace, Zoho, or custom). Not required for verification.
  try {
    const mxRecords = await resolveMxAsync(domain);
    results.mx = { ok: mxRecords.length > 0, records: mxRecords.map((m) => ({ exchange: m.exchange, priority: m.priority })), message: mxRecords.length > 0 ? 'MX records present' : 'No MX records (email not configured)' };
  } catch (err) {
    results.mx = { ok: false, records: [], message: 'No MX records (email not configured)' };
  }

  // TXT: _skillverse.<domain> -> verification token
  try {
    const txtRecords = await resolveTxtAsync(`${TXT_VERIFY_PREFIX}.${domain}`);
    const flattened = txtRecords.flat();
    const matched = flattened.some((t) => t.includes(verificationToken));
    results.txt = { ok: matched, records: flattened, message: matched ? 'Verification TXT record confirmed' : 'Verification TXT record not found' };
    if (!matched) allOk = false;
  } catch (err) {
    results.txt = { ok: false, records: [], message: 'Verification TXT record not found' };
    allOk = false;
  }

  return { ...results, verified: allOk };
};

export const generateDnsRecords = (domain, verificationToken) => {
  return [
    {
      type: 'A',
      name: '@',
      value: HOSTING_A_TARGET,
      ttl: 3600,
      description: 'Points the root domain to SkillVerse hosting.',
    },
    {
      type: 'CNAME',
      name: 'www',
      value: CNAME_TARGET,
      ttl: 3600,
      description: 'Points www subdomain to SkillVerse.',
    },
    {
      type: 'TXT',
      name: `_skillverse.${domain}`,
      value: verificationToken,
      ttl: 3600,
      description: 'Domain ownership verification token.',
    },
    {
      type: 'MX',
      name: '@',
      value: 'mx.google.com',
      priority: 10,
      ttl: 3600,
      description: 'Optional: Google Workspace MX (configure email if desired).',
    },
  ];
};

export const generateVerificationToken = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};
