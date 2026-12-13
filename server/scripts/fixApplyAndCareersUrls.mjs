import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COLLECTIONS,
  chunkedBatchWrite,
  listAllCompaniesRaw,
  listAllJobsRaw,
} from '../src/services/recruitment/recruitmentDb.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, '../src/data/recruitment_snapshot.json');

const ATS_BOARD_URL = {
  greenhouse: (slug) => `https://boards.greenhouse.io/${slug}`,
  lever: (slug) => `https://jobs.lever.co/${slug}`,
  ashby: (slug) => `https://jobs.ashbyhq.com/${slug}`,
  workable: (slug) => `https://apply.workable.com/${slug}`,
  smartrecruiters: (slug) => `https://jobs.smartrecruiters.com/${slug}`,
};

const isBareHomepage = (url = '') => {
  try {
    const u = new URL(String(url));
    if (/^(?:jobs|careers)\./i.test(u.hostname)) return false;
    return (!u.pathname || u.pathname === '/') && !u.search;
  } catch {
    return true;
  }
};

const run = async () => {
  const [jobs, companies] = await Promise.all([listAllJobsRaw(), listAllCompaniesRaw()]);
  const compMap = new Map(companies.map((c) => [c.companyId || c.id, c]));

  const compOps = [];
  for (const c of companies) {
    const cid = c.companyId || c.id;
    let nextCareers = c.careersUrl || c.careerUrl || c.careerBoards?.[0]?.careerUrl || '';
    if (!nextCareers || isBareHomepage(nextCareers)) {
      const ats = String(c.atsProvider || '').toLowerCase();
      const slug = c.atsIdentifier || c.atsCompanySlug || '';
      if (ATS_BOARD_URL[ats] && slug) {
        nextCareers = ATS_BOARD_URL[ats](slug);
      }
    }
    if (nextCareers && nextCareers !== (c.careersUrl || '')) {
      const updated = { ...c, careersUrl: nextCareers, careerUrl: nextCareers };
      compMap.set(cid, updated);
      compOps.push({ collection: COLLECTIONS.companies, id: cid, data: updated });
    }
  }

  const jobOps = [];
  for (const j of jobs) {
    const comp = compMap.get(j.companyId);
    const orig = isBareHomepage(j.originalApplyUrl) ? '' : (j.originalApplyUrl || '');
    const dir = isBareHomepage(j.directApplyUrl) ? '' : (j.directApplyUrl || '');
    const app = isBareHomepage(j.applyUrl) ? '' : (j.applyUrl || '');
    const best = orig || dir || app || comp?.careersUrl || j.applyUrl || '';
    if (best !== (j.directApplyUrl || '') || orig !== (j.originalApplyUrl || '')) {
      jobOps.push({
        collection: COLLECTIONS.jobs,
        id: j.jobId || j.id,
        data: { ...j, originalApplyUrl: orig, directApplyUrl: best },
      });
    }
  }

  if (compOps.length > 0) await chunkedBatchWrite(compOps);
  if (jobOps.length > 0) await chunkedBatchWrite(jobOps);

  if (fs.existsSync(SNAPSHOT_PATH)) {
    const snap = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
    const cMap = new Map(compOps.map((o) => [o.id, o.data]));
    const jMap = new Map(jobOps.map((o) => [o.id, o.data]));
    snap.companies = (snap.companies || []).map((c) => cMap.get(c.companyId || c.id) || c);
    snap.jobs = (snap.jobs || []).map((j) => jMap.get(j.jobId || j.id) || j);
    snap.savedAt = new Date().toISOString();
    fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snap, null, 2));
  }

  console.log(JSON.stringify({ companiesUpdatedWithCareers: compOps.length, jobsUpdatedWithDirectApply: jobOps.length }, null, 2));
  process.exit(0);
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
