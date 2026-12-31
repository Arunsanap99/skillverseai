import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyIndiaLocation, classifyTechJob, evaluateJobEligibility } from '../src/services/recruitment/jobEligibility.service.js';

test('India-first classifier prioritizes Tier 1, Tier 2, Tier 3, and Remote India', () => {
  assert.equal(classifyIndiaLocation({ location: 'Bengaluru, Karnataka, India' }).priority, 'india_onsite');
  assert.equal(classifyIndiaLocation({ location: 'Kuzhithurai, Tamil Nadu, India' }).priority, 'india_onsite');
  assert.equal(classifyIndiaLocation({ location: 'Indore, Madhya Pradesh, India', workMode: 'remote' }).priority, 'india_remote');
  assert.equal(classifyIndiaLocation({ location: 'Remote', description: 'Worldwide remote, India welcome' }).priority, 'global_remote_india');
});

test('India-first classifier excludes overseas-only and foreign work-auth jobs', () => {
  assert.equal(classifyIndiaLocation({ location: 'Taylor, TX' }).eligible, false);
  assert.equal(classifyIndiaLocation({ location: 'Houston, Texas' }).eligible, false);
  assert.equal(classifyIndiaLocation({ location: 'Remote', description: 'US citizen only, no visa sponsorship' }).eligible, false);
});

test('Tech classifier accepts technical roles and rejects non-tech roles', () => {
  assert.equal(classifyTechJob({ title: 'Full Stack Developer – Node.js, React.js' }).isTech, true);
  assert.equal(classifyTechJob({ title: 'Software Engineer Intern' }).isTech, true);
  assert.equal(classifyTechJob({ title: 'Internship', description: 'Building Python FastAPI microservices and PostgreSQL schemas' }).isTech, true);
  assert.equal(classifyTechJob({ title: 'Sales Executive' }).isTech, false);
  assert.equal(classifyTechJob({ title: '3D Animation Intern' }).isTech, false);
  assert.equal(classifyTechJob({ title: 'Internship - Legal' }).isTech, false);
  assert.equal(classifyTechJob({ title: 'Business Analyst Intern' }).isTech, false);
});

test('evaluateJobEligibility combines India-first and tech checks', () => {
  assert.equal(evaluateJobEligibility({ title: 'Backend Python Engineer', location: 'Pune, India' }).eligible, true);
  assert.equal(evaluateJobEligibility({ title: 'Backend Python Engineer', location: 'Austin, Texas' }).eligible, false);
  assert.equal(evaluateJobEligibility({ title: 'HR Recruiter Intern', location: 'Mumbai, India' }).eligible, false);
});

test('Regression: Formic San Francisco/Oakland authoritative location overrides aggregator India label', () => {
  const res = classifyIndiaLocation({
    title: 'Internship',
    location: 'India',
    authoritativeLocation: 'San Francisco / Oakland, California',
  });
  assert.equal(res.eligible, false);
  assert.equal(res.priority, 'excluded_foreign');
  assert.equal(res.reason, 'authoritative_overseas_location');
});

test('Regression: Missing location is never assumed to be India', () => {
  const res = classifyIndiaLocation({ title: 'Software Engineer', location: '' });
  assert.equal(res.eligible, false);
  assert.equal(res.priority, 'unverified_location');
});

test('Regression: Sales toll-free phone (+18553945464) and info@ are never classified as HR', async () => {
  const { extractVerifiedContactsFromHtml } = await import('../src/services/recruitment/companyContactDiscovery.service.js');
  const formicHtml = `<div>For automation sales enquiries call +1-855-394-5464 or email info@formic.co</div>`;
  const formic = extractVerifiedContactsFromHtml(formicHtml, 'formic.co');
  assert.equal(formic.hrPhone, '');
  assert.equal(formic.hrEmail, '');
  assert.equal(formic.generalEmail, 'info@formic.co');
  assert.equal(formic.generalPhone, '+18553945464');

  const vahanHtml = `<div>Careers & Human Resources: send your resume to hr@vahan.ai or call our HR desk at +91 8041234567</div>`;
  const vahan = extractVerifiedContactsFromHtml(vahanHtml, 'vahan.ai');
  assert.equal(vahan.hrEmail, 'hr@vahan.ai');
  assert.equal(vahan.hrPhone, '+918041234567');
  assert.equal(vahan.contactType, 'recruitment');
  assert.ok(vahan.contactEvidence.length > 0);
});

test('Regression: HackerRank SDE Intern must NEVER match SDET II', async () => {
  const { isExactVacancyMatch } = await import('../src/services/recruitment/directUrlDiscovery.service.js');
  const mismatch = isExactVacancyMatch(
    'Software Development Engineer Intern',
    'Software Development Engineer in Test II'
  );
  assert.equal(mismatch.match, false);
  assert.equal(mismatch.reason, 'seniority_mismatch_intern_vs_non_intern');

  const sdetMismatch = isExactVacancyMatch(
    'Software Development Engineer',
    'Software Development Engineer in Test'
  );
  assert.equal(sdetMismatch.match, false);
  assert.equal(sdetMismatch.reason, 'role_mismatch_sde_vs_sdet');

  const feBeMismatch = isExactVacancyMatch('Frontend Engineer', 'Backend Engineer');
  assert.equal(feBeMismatch.match, false);
  assert.equal(feBeMismatch.reason, 'role_mismatch_frontend_vs_backend');

  const exact = isExactVacancyMatch(
    'Software Development Engineer Intern',
    'Software Development Engineer Intern'
  );
  assert.equal(exact.match, true);
});
