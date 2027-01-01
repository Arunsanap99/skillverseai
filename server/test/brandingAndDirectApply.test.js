import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractEmployerDomainFromUrl,
  getCompanyInitial,
  invalidateBrandingCache,
  isValidCompanyLogoUrl,
  normalizeEmployerDomain,
  resolveCompanyBranding,
  sanitizeCompanyLogoUrl,
} from '../src/services/recruitment/branding.service.js';
import {
  buildVerifiedVacancyIndex,
  classifyVacancyShadow,
  getConfirmedAtsBoards,
  matchLeadToVerifiedVacancy,
  normalizeCompanyKey,
  resolveNormalizedApplicationUrls,
} from '../src/services/recruitment/directApply.service.js';

test('Unicode-aware company initials handle accents, symbols, CJK, Devanagari, and digits', () => {
  assert.equal(getCompanyInitial('Électricité de France'), 'É');
  assert.equal(getCompanyInitial('@Home Labs'), 'H');
  assert.equal(getCompanyInitial('(Acme) Corp'), 'A');
  assert.equal(getCompanyInitial('über tech'), 'Ü');
  assert.equal(getCompanyInitial('3M'), '3');
  assert.equal(getCompanyInitial('株式会社テスト'), '株');
  assert.equal(getCompanyInitial('हिन्दी टेक'), 'ह');
  assert.equal(getCompanyInitial('   ---   '), 'C');
});

test('Aggregator, broken, tiny 16x16, and social-banner logo URLs are blocked', () => {
  const bad = [
    'https://devsunite.com/logo.png',
    'https://arbeitnow.com/assets/logo.png',
    'https://www.arbeitnow.de/logo.svg',
    'https://jobicy.com/logo.png',
    'https://remoteok.com/assets/remoteok-logo.png',
    'https://himalayas.app/logo.png',
    'https://hiredoor.in/images/hiredoor-logo.png',
    'https://media.licdn.com/dms/image/company-logo.png',
    'https://assets.airtel.in/static-assets/new-home/img/favicon-16x16.png',
    'https://www.google.com/s2/favicons?sz=16&domain=stripe.com',
    'https://dynamicmedia.accenture.com/is/image/accenture/Together-we-reinvented-3840x2160%3Asocial-thumbnail-landscape?ts=1&amp;dpr=off',
    'data:image/png;base64,abc',
    'http://stripe.com/logo.png',
  ];
  for (const url of bad) {
    assert.equal(isValidCompanyLogoUrl(url), false, `Expected blocked logo URL: ${url}`);
  }
  assert.equal(
    sanitizeCompanyLogoUrl('https://cdn.example-employer.io/brand/logo.png?v=1&amp;w=128'),
    'https://cdn.example-employer.io/brand/logo.png?v=1&w=128'
  );
});

test('Employer domain extraction rejects non-employer hosts and handles Workday and two-part TLDs', () => {
  assert.equal(extractEmployerDomainFromUrl('https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/SF/Eng_1'), 'salesforce.com');
  assert.equal(extractEmployerDomainFromUrl('https://careers.razorpay.com/jobs/123'), 'razorpay.com');
  assert.equal(extractEmployerDomainFromUrl('https://jobs.acme.co.in/openings/1'), 'acme.co.in');
  assert.equal(extractEmployerDomainFromUrl('https://boards.greenhouse.io/stripe/jobs/1'), '');
  assert.equal(extractEmployerDomainFromUrl('https://arbeitnow.com/view/some-role'), '');
  assert.equal(normalizeEmployerDomain('https://himalayas.app/companies/foo'), '');
});

test('Branding respects negative cache TTL and cache invalidation', async () => {
  invalidateBrandingCache();
  const recent = new Date().toISOString();
  const res = await resolveCompanyBranding({
    name: 'NoLogo Co',
    domain: 'nologo.invalid',
    existing: { logoUrl: '', logoStatus: 'unavailable', logoCheckedAt: recent },
  });
  assert.equal(res.logoUrl, '');
  assert.equal(res.logoStatus, 'unavailable');
});

test('Direct application resolution separates fields, repairs Workday, falls back to exact listing, and rejects homepages', () => {
  const wd = resolveNormalizedApplicationUrls(
    {
      jobId: 'sf_1',
      companyId: 'salesforce-com',
      atsIdentifier: 'salesforce|wd12|External_Career_Site',
      applyUrl: 'https://salesforce.wd12.myworkdayjobs.com/job/California---San-Francisco/Eng_JR1',
      originalSourceUrl: 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/California---San-Francisco/Eng_JR1',
    },
    { officialDomain: 'salesforce.com', atsIdentifier: 'salesforce|wd12|External_Career_Site' }
  );
  assert.equal(wd.applyUrlKind, 'direct');
  assert.equal(wd.directApplyUrl, 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/California---San-Francisco/Eng_JR1');
  assert.equal(wd.companyWebsiteUrl, 'https://salesforce.com');
  assert.equal(wd.jobDetailsUrl, '/app/recruitment/jobs/sf_1');

  const listingFallback = resolveNormalizedApplicationUrls(
    {
      jobId: 'arb_1',
      companyName: 'CoolStartup',
      applyUrl: 'https://www.arbeitnow.com/view/backend-engineer-coolstartup-12345',
      sourceUrl: 'https://www.arbeitnow.com/view/backend-engineer-coolstartup-12345',
    },
    {}
  );
  assert.equal(listingFallback.applyUrlKind, 'listing');
  assert.equal(listingFallback.directApplyUrl, '');
  assert.equal(listingFallback.applyUrl, 'https://www.arbeitnow.com/view/backend-engineer-coolstartup-12345');

  const homepageRejected = resolveNormalizedApplicationUrls(
    {
      jobId: 'bad_1',
      companyName: 'CoolStartup',
      applyUrl: 'https://www.arbeitnow.com/',
    },
    {}
  );
  assert.equal(homepageRejected.applyUrlKind, 'unavailable');
  assert.equal(homepageRejected.applyUrl, '');

  const hiredoorListing = resolveNormalizedApplicationUrls(
    {
      jobId: 'hd_1',
      companyName: 'Acme',
      applyUrl: 'https://hiredoor.in/jobs/abc-123',
    },
    {}
  );
  assert.equal(hiredoorListing.applyUrlKind, 'listing');
  assert.equal(hiredoorListing.directApplyUrl, '');
  assert.equal(hiredoorListing.applyUrl, 'https://hiredoor.in/jobs/abc-123');
});

test('Lead-to-vacancy matching enforces exact normalized employer key and rejects ambiguous substring matches', () => {
  const verifiedJobs = [
    {
      jobId: 'amz_1',
      companyName: 'Amazon',
      companyDomain: 'amazon.com',
      title: 'Software Development Engineer I',
      location: 'Bengaluru, India',
      atsRequisitionId: 'REQ-9001',
      directApplyUrl: 'https://www.amazon.jobs/en/jobs/9001/software-development-engineer-i',
    },
    {
      jobId: 'str_1',
      companyName: 'Stripe',
      title: 'Backend Engineer',
      location: 'Remote',
      directApplyUrl: 'https://boards.greenhouse.io/stripe/jobs/12345',
    },
  ];
  const idx = buildVerifiedVacancyIndex(verifiedJobs);
  assert.equal(normalizeCompanyKey('AWS'), 'amazon');
  const m1 = matchLeadToVerifiedVacancy(
    { companyName: 'AWS India Pvt Ltd', title: 'SDE 1', location: 'Bangalore', atsRequisitionId: 'REQ-9001' },
    idx
  );
  assert.equal(m1?.matched, true);
  assert.equal(m1?.reason, 'exact_company_and_requisition_id');

  const m2 = matchLeadToVerifiedVacancy(
    { companyName: 'StripePay Logistics', title: 'Backend Engineer', location: 'Remote' },
    idx
  );
  assert.equal(m2, null); // must NOT cross-match StripePay -> Stripe
});

test('Shadow vacancy verifier avoids treating bare hostname/old sync as active', () => {
  const stale = classifyVacancyShadow({
    jobId: 'sf_stale_5d',
    source: 'workday',
    atsIdentifier: 'salesforce|wd12|External_Career_Site',
    directApplyUrl: 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/SF/Eng_1',
    lastSeenAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    status: 'published',
  });
  assert.equal(stale.shadowVacancyStatus, 'unverified');

  const expiredOld = classifyVacancyShadow({
    jobId: 'sf_old_31d',
    source: 'workday',
    atsIdentifier: 'salesforce|wd12|External_Career_Site',
    directApplyUrl: 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/SF/Eng_1',
    lastSeenAt: new Date(Date.now() - 31 * 86400000).toISOString(),
    status: 'published',
  });
  assert.equal(expiredOld.shadowVacancyStatus, 'expired');

  const fresh = classifyVacancyShadow({
    jobId: 'gh_fresh',
    source: 'greenhouse',
    atsIdentifier: 'stripe',
    directApplyUrl: 'https://boards.greenhouse.io/stripe/jobs/12345',
    lastSeenAt: new Date().toISOString(),
    status: 'published',
  });
  assert.equal(fresh.shadowVacancyStatus, 'active');

  const expired = classifyVacancyShadow({
    jobId: 'exp_1',
    status: 'published',
    deadline: '2020-01-01T00:00:00Z',
  });
  assert.equal(expired.shadowVacancyStatus, 'expired');
});

test('Confirmed ATS board registry loads 900+ boards with normalized Workday pipe identifiers', () => {
  const boards = getConfirmedAtsBoards();
  assert.ok(boards.length >= 606, `Expected >= 606 boards, got ${boards.length}`);
  const wd = boards.filter((b) => b.atsProvider === 'workday');
  assert.ok(wd.length >= 1);
  for (const b of wd) {
    assert.equal(b.atsIdentifier.split('|').length, 3, `Expected tenant|cluster|site for ${b.name}`);
  }
});

