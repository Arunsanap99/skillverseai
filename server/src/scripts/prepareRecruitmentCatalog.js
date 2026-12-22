import fs from 'node:fs';
import { isHiringExpired } from '../services/recruitment/deadline.js';
import { officialPosting, validEmployer, placeholderDomain } from '../services/recruitment/posting.js';
import { validateJobRecord } from '../services/recruitment/jobValidator.service.js';

// Prepare a bounded public feed before starting Express on memory-limited hosts.
const source = new URL('../data/recruitment_snapshot.json', import.meta.url);
if (process.env.DISABLE_LOCAL_SNAPSHOTS === 'true' && fs.existsSync(source)) {
  const raw = JSON.parse(fs.readFileSync(source, 'utf8'));
  const companies = raw.companies.filter(c =>
    (!c.status || c.status === 'active') && validEmployer(c.name) && !placeholderDomain(c.domain)
  );
  const byId = new Map(companies.map(c => [c.companyId || c.id, c]));
  const jobs = raw.jobs
    .filter(j => j.status === 'published' && !isHiringExpired(j))
    .sort((a, b) => String(b.postedAt || b.firstSeenAt).localeCompare(String(a.postedAt || a.firstSeenAt)));
  const selected = [];
  for (const company of companies) company.activeJobs = 0;
  for (const job of jobs) {
    const company = byId.get(job.companyId);
    if (!company || !officialPosting(job, company) || !validateJobRecord(job).valid) continue;
    selected.push(job);
    company.activeJobs++;
    if (selected.length === 1500) break;
  }
  fs.writeFileSync(new URL('../data/public-recruitment.json', import.meta.url), JSON.stringify({ companies, jobs: selected }));
}
