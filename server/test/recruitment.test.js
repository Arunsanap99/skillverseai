import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAlphabet,
  isSafeExternalUrl,
  makeCompanyId,
  makeJobFingerprint,
  makeJobId,
  sanitizeJobHtml,
} from '../src/services/recruitment/security.js';
import { detectAtsFromUrl } from '../src/services/recruitment/ats/index.js';
import { upsertCompany, upsertJobWithDeduplication } from '../src/services/recruitment/recruitmentDb.service.js';
import { computeStudentJobMatch } from '../src/services/recruitment/jobMatcher.service.js';
import { getSourcesCatalog } from '../src/services/recruitment/sources/globalSources.service.js';

test('Recruitment: SSRF guard blocks localhost, link-local, and private IPs', () => {
  assert.equal(isSafeExternalUrl('https://boards.greenhouse.io/stripe'), true);
  assert.equal(isSafeExternalUrl('http://127.0.0.1:5000/secret'), false);
  assert.equal(isSafeExternalUrl('http://localhost:8080/admin'), false);
  assert.equal(isSafeExternalUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeExternalUrl('http://10.0.0.5/internal'), false);
  assert.equal(isSafeExternalUrl('file:///etc/passwd'), false);
});

test('Recruitment: Deterministic IDs, alphabet classification, and HTML sanitization', () => {
  assert.equal(computeAlphabet('Stripe'), 'S');
  assert.equal(computeAlphabet('100ms'), '#');
  assert.equal(makeCompanyId('https://www.Stripe.com/careers'), 'stripe-com');
  assert.equal(makeJobId('stripe', '12345'), makeJobId('stripe', '12345'));
  assert.notEqual(makeJobId('stripe', '12345'), makeJobId('stripe', '99999'));

  const fp1 = makeJobFingerprint({ companyId: 'stripe', title: 'SDE I', location: 'Bengaluru', sourceJobId: '1', applyUrl: 'https://stripe.com/jobs/1?utm_source=x' });
  const fp2 = makeJobFingerprint({ companyId: 'stripe', title: 'SDE I', location: 'Bengaluru', sourceJobId: '1', applyUrl: 'https://stripe.com/jobs/1' });
  assert.equal(fp1, fp2);

  const clean = sanitizeJobHtml('<p>Hello <b>World</b></p><script>alert(1)</script>');
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('Hello World'), true);
});

test('Recruitment: ATS URL detection for all 6 providers', () => {
  assert.deepEqual(detectAtsFromUrl('https://boards.greenhouse.io/razorpay'), { atsProvider: 'greenhouse', atsIdentifier: 'razorpay' });
  assert.deepEqual(detectAtsFromUrl('https://jobs.lever.co/cred'), { atsProvider: 'lever', atsIdentifier: 'cred' });
  assert.deepEqual(detectAtsFromUrl('https://jobs.ashbyhq.com/linear'), { atsProvider: 'ashby', atsIdentifier: 'linear' });
  assert.deepEqual(detectAtsFromUrl('https://apply.workable.com/postman'), { atsProvider: 'workable', atsIdentifier: 'postman' });
  assert.deepEqual(detectAtsFromUrl('https://jobs.smartrecruiters.com/Bosch'), { atsProvider: 'smartrecruiters', atsIdentifier: 'Bosch' });
  assert.deepEqual(detectAtsFromUrl('https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite'), {
    atsProvider: 'workday',
    atsIdentifier: 'nvidia|wd5|NVIDIAExternalCareerSite',
  });
});

test('Recruitment: Job deduplication skips identical re-imports and versions updates', async () => {
  const comp = await upsertCompany({
    name: 'TestCorp',
    domain: 'testcorp.example.com',
    atsProvider: 'greenhouse',
    atsIdentifier: 'testcorp',
  });
  assert.equal(comp.alphabet, 'T');

  const baseJob = {
    companyId: comp.companyId,
    companyName: comp.name,
    title: 'Backend Engineer',
    description: '<p>Node.js and PostgreSQL</p>',
    location: 'Bengaluru',
    applyUrl: 'https://boards.greenhouse.io/testcorp/jobs/101',
    source: 'greenhouse',
    sourceJobId: '101',
  };

  const first = await upsertJobWithDeduplication(baseJob);
  assert.equal(first.action, 'inserted');

  const second = await upsertJobWithDeduplication(baseJob);
  assert.equal(second.action, 'duplicate');

  const third = await upsertJobWithDeduplication({ ...baseJob, location: 'Bengaluru (Hybrid)' });
  assert.equal(third.action, 'updated');
});

test('Recruitment: Student job match and global sources catalog', async () => {
  const match = await computeStudentJobMatch({
    job: { jobId: 'j1', skills: ['React', 'TypeScript', 'Docker'], experienceLevel: 'fresher' },
    studentProfile: { skills: ['React', 'TypeScript'], yearsOfExperience: 0 },
  });
  assert.equal(match.matchPercentage, 67);
  assert.deepEqual(match.matchingSkills, ['React', 'TypeScript']);
  assert.deepEqual(match.missingSkills, ['Docker']);
  assert.equal(match.eligibilityStatus, 'eligible');

  const catalog = getSourcesCatalog();
  const remotive = catalog.find((s) => s.id === 'remotive');
  const linkedin = catalog.find((s) => s.id === 'linkedin');
  assert.equal(remotive.enabled, true);
  assert.equal(linkedin.collectionMethod, 'public_search');
});

import {
  extractJobPostingJsonLd,
  extractJobsFromXmlFeed,
  validateAndFlagJob,
} from '../src/services/recruitment/jobExtractor.service.js';
import {
  exportJobsReport,
  getAdminAnalyticsData,
  getSearchSuggestions,
  queryJobs,
} from '../src/services/recruitment/recruitmentDb.service.js';
import { setSourceEnabled } from '../src/services/recruitment/sources/globalSources.service.js';

test('Recruitment Phase 17-18: Multi-board company, JSON-LD, XML RSS & quality flags', async () => {
  const multi = await upsertCompany({
    name: 'MultiBoardCo',
    domain: 'multiboard.fixtures.dev',
    careerBoards: [
      { atsProvider: 'greenhouse', atsIdentifier: 'mb-us', careerUrl: 'https://boards.greenhouse.io/mb-us', verified: true },
      { atsProvider: 'lever', atsIdentifier: 'mb-eu', careerUrl: 'https://jobs.eu.lever.co/mb-eu', verified: true },
    ],
    verified: true,
  });
  assert.equal(multi.careerBoards.length, 2);
  assert.equal(multi.verificationStatus, 'verified');

  const html = `<script type="application/ld+json">{"@type":"JobPosting","title":"Graduate Software Engineer 2026","description":"<p>Build scalable APIs with Node.js and React. B.Tech 2026 batch eligible.</p>","jobLocationType":"TELECOMMUTE","url":"https://multiboard.fixtures.dev/jobs/1","datePosted":"2026-12-01"}</script>`;
  const ldJobs = extractJobPostingJsonLd(html, multi);
  assert.equal(ldJobs.length, 1);
  assert.equal(ldJobs[0].workMode, 'remote');

  const xml = `<rss><channel><item><title>Backend Intern</title><link>https://multiboard.fixtures.dev/jobs/2</link><description>Python and SQL</description></item></channel></rss>`;
  const xmlJobs = extractJobsFromXmlFeed(xml, multi);
  assert.equal(xmlJobs.length, 1);
  assert.equal(xmlJobs[0].title, 'Backend Intern');

  const flags = validateAndFlagJob({ description: 'Too short', applyUrl: 'http://127.0.0.1/bad', applicationDeadline: '2020-01-01' });
  assert.equal(flags.includes('incomplete_description'), true);
  assert.equal(flags.includes('suspicious_link'), true);
  assert.equal(flags.includes('expired_deadline'), true);
});

test('Recruitment Phase 20-22: Search filters, cursor pagination, analytics, CSV export & source toggle', async () => {
  await upsertJobWithDeduplication({
    companyId: 'multiboard-fixtures-dev',
    companyName: 'MultiBoardCo',
    title: 'Fresher Software Engineer 2026',
    description: 'B.Tech 2026 batch React TypeScript Node.js fresher role',
    location: 'Bengaluru, India',
    country: 'India',
    skills: ['React', 'TypeScript', 'Node.js'],
    eligibleBatches: ['2026'],
    experienceLevel: 'fresher',
    applyUrl: 'https://multiboard.fixtures.dev/jobs/fresher-1',
    source: 'greenhouse',
    sourceJobId: 'fresher-1',
  });

  const searchRes = await queryJobs({ graduationBatch: '2026', prioritizeFresher: 'true', limit: 1 });
  assert.equal(searchRes.items.length, 1);
  assert.equal(searchRes.items[0].experienceLevel, 'fresher');

  const sugg = await getSearchSuggestions('React');
  assert.equal(sugg.skills.includes('React'), true);

  const analytics = await getAdminAnalyticsData();
  assert.equal(typeof analytics.growth.totalJobs, 'number');
  assert.equal(typeof analytics.firestoreEstimate.estimatedCostUsd, 'number');

  const csv = await exportJobsReport('csv');
  assert.equal(csv.mime, 'text/csv');
  assert.equal(csv.body.includes('jobId,companyName,title'), true);

  const toggled = setSourceEnabled('greenhouse', false);
  assert.equal(toggled.enabled, false);
  setSourceEnabled('greenhouse', true);
});
