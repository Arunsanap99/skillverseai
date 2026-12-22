import test from 'node:test';
import assert from 'node:assert/strict';
import { placeholderDomain, officialPosting, validEmployer, salaryFields } from '../src/services/recruitment/posting.js';

test('exclude metadata and aggregator links even when listed as employer domains', () => {
  for (const name of ['5h ago', '2 days ago', 'Dummy Company']) assert.equal(validEmployer(name), false);
  const company = { domain: 'example.org', atsIdentifier: 'acme' };
  for (const url of ['https://example.org/careers', 'https://example.org/about', 'https://example.org.evil.test/jobs/2',
    'https://job-boards.greenhouse.io/other/jobs/1', 'https://hiredoor.in/job/3']) {
    assert.equal(officialPosting({ applyUrl: url }, company), '');
  }
  const applyUrl = 'https://jobs.example.org/roles/42';
  assert.equal(officialPosting({ applyUrl, originalApplyUrl: 'https://hiredoor.in/jobs/1' }, company), applyUrl);
  const wd = 'https://acme.wd5.myworkdayjobs.com/External/job/123';
  assert.equal(officialPosting({ applyUrl: wd }, { atsIdentifier: 'acme|wd5|External' }), wd);
  const ats = 'https://job-boards.greenhouse.io/acme/jobs/1';
  assert.equal(officialPosting({ applyUrl: ats }, company), ats);
});

test('preserve only published pay and its unit', () => {
  assert.equal(salaryFields({}, '3 years experience and a bonus of $500').salaryText, '');
  assert.equal(salaryFields({}, 'Base salary: $120,000 - $150,000 per year').salaryText, '$120,000 - $150,000 per year');
  assert.equal(salaryFields({}, 'Salary: 8-12 LPA').salaryText, '8-12 LPA');
  const pay = salaryFields({ salaryMin: 40, salaryMax: 65, currency: 'CAD', salaryPeriod: 'hour' });
  assert.equal(pay.salaryPeriod, 'hour');
  assert.equal(pay.currency, 'CAD');
});

test('exclude placeholder employers and preserve the employer salary range', () => {
  assert.ok(placeholderDomain('https://multiboard.example.com/jobs/123'));
  assert.ok(!placeholderDomain('https://careers.airbnb.com/positions/123'));
  assert.equal(salaryFields({}, 'The salary range for this role is ₹8–12 LPA').salaryText, '₹8–12 LPA');
});

test('Amazon job URLs require the registered employer and a position ID', () => {
  const applyUrl = 'https://www.amazon.jobs/en/jobs/12345/software-engineer';
  assert.equal(officialPosting({ applyUrl }, { domain: 'amazon.com' }), applyUrl);
  assert.equal(officialPosting({ applyUrl }, { domain: 'other.org' }), '');
  assert.equal(officialPosting({ applyUrl: 'https://www.amazon.jobs/en/search' }, { domain: 'amazon.com' }), '');
});
