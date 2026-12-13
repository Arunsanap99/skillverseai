import test from 'node:test';
import assert from 'node:assert/strict';

import { validateJobRecord } from '../src/services/recruitment/jobValidator.service.js';
import { upsertJobsBatch, queryJobs } from '../src/services/recruitment/recruitmentDb.service.js';
import { JobIntelligenceService } from '../src/services/jobMatching/jobIntelligence.service.js';

const INVALID_SCRAPED_FIXTURES = [
  {
    companyName: 'Chargebee',
    title: 'How we work',
    source: 'company_careers_chromium',
    description: 'Official career opening at Chargebee (https://www.chargebee.com/company/careers/)',
    applyUrl: 'https://www.chargebee.com/company/careers/#how-we-work',
  },
  {
    companyName: 'Chargebee',
    title: 'Life at Chargebee',
    source: 'company_careers_chromium',
    description: 'Official career opening at Chargebee (https://www.chargebee.com/company/careers/)',
    applyUrl: 'https://www.chargebee.com/company/careers/#life',
  },
  {
    companyName: 'Chargebee',
    title: 'Grow with Chargebee',
    source: 'company_careers_chromium',
    description: 'Official career opening at Chargebee (https://www.chargebee.com/company/careers/)',
    applyUrl: 'https://www.chargebee.com/company/careers/',
  },
  {
    companyName: 'Chargebee',
    title: 'Join us. Do good work.',
    source: 'company_careers_chromium',
    description: '',
    applyUrl: 'https://www.chargebee.com/company/careers/',
  },
  {
    companyName: 'Chargebee',
    title: 'Explore Opportunities',
    source: 'company_careers_chromium',
    description: '',
    applyUrl: 'https://www.chargebee.com/company/careers/',
  },
  {
    companyName: 'Zoho',
    title: 'Skip to main content',
    source: 'company_careers_chromium',
    description: 'Official career opening at Zoho (https://www.zoho.com/careers/)',
    applyUrl: 'https://www.zoho.com/careers/#zw-template-inner',
  },
  {
    companyName: 'Chargebee',
    title: 'Founders & CEOsBill usage, quote enterprise deals and stay audit-ready as you scale',
    source: 'company_careers_chromium',
    description: '',
    applyUrl: 'https://www.chargebee.com/solutions/role/ceo/',
  },
  {
    companyName: 'Chargebee',
    title: 'FinanceClose, forecast and recognize revenue with precision',
    source: 'company_careers_chromium',
    description: '',
    applyUrl: 'https://www.chargebee.com/solutions/role/finance/',
  },
];

const VALID_JOB_FIXTURES = [
  {
    companyId: 'chargebee',
    companyName: 'Chargebee',
    title: 'Software Engineer - Backend (Java / Distributed Systems)',
    source: 'greenhouse',
    sourceJobId: 'cb_12345',
    description: 'Design and build scalable billing microservices in Java and Kafka.',
    applyUrl: 'https://boards.greenhouse.io/chargebee/jobs/12345',
  },
  {
    companyId: 'zoho',
    companyName: 'Zoho',
    title: 'Member Technical Staff - React & TypeScript',
    source: 'company_careers_chromium',
    hasJsonLdJobPosting: true,
    description: 'Build web applications with React, TypeScript, and REST APIs.',
    applyUrl: 'https://www.zoho.com/careers/job/member-technical-staff',
  },
  {
    companyId: 'cashfree',
    companyName: 'Cashfree Payments',
    title: 'SDE Infra - 1',
    source: 'hiredoor',
    description: 'Manage Kubernetes, AWS infrastructure, and CI/CD pipelines.',
    applyUrl: 'https://hiredoor.in/jobs/sde-infra-1-bd80f2',
  },
];

test('JobValidator rejects all invalid Chargebee/Zoho navigation, marketing & culture fixtures', () => {
  for (const fixture of INVALID_SCRAPED_FIXTURES) {
    const res = validateJobRecord(fixture);
    assert.equal(res.valid, false, `Expected invalid for "${fixture.title}", got valid`);
    assert.ok(res.reasons.length > 0);
  }
});

test('JobValidator accepts genuine ATS, JSON-LD, and legitimate SDE/role postings', () => {
  for (const fixture of VALID_JOB_FIXTURES) {
    const res = validateJobRecord(fixture);
    assert.equal(res.valid, true, `Expected valid for "${fixture.title}", got reasons: ${res.reasons.join(', ')}`);
  }
});

test('upsertJobsBatch blocks invalid fixtures from Firestore ingestion and JobIntelligence excludes them', async () => {
  const res = await upsertJobsBatch(INVALID_SCRAPED_FIXTURES);
  assert.equal(res.inserted, 0);
  assert.equal(res.rejectedInvalid, INVALID_SCRAPED_FIXTURES.length);

  const normalized = await JobIntelligenceService.getActiveNormalizedJobs({
    extraJobs: [...INVALID_SCRAPED_FIXTURES.map((j, i) => ({ ...j, jobId: `bad_${i}` })), ...VALID_JOB_FIXTURES.map((j, i) => ({ ...j, jobId: `good_${i}` }))],
  });
  assert.equal(normalized.length, VALID_JOB_FIXTURES.length);

  const qRes = await queryJobs({ q: 'Skip to main content' });
  assert.equal(qRes.items.some((j) => /skip to main content/i.test(j.title)), false);
});
