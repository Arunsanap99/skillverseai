import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COLLECTIONS,
  chunkedBatchWrite,
  listAllCompaniesRaw,
  listAllJobsRaw,
} from '../src/services/recruitment/recruitmentDb.service.js';
import { validateJobRecord } from '../src/services/recruitment/jobValidator.service.js';
import { makeJobFingerprint } from '../src/services/recruitment/security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, '../src/data/recruitment_snapshot.json');
const BACKUP_DIR = path.resolve(__dirname, '../src/data/backups');
const APPLY = process.argv.includes('--apply');

const run = async () => {
  const [jobs, companies] = await Promise.all([listAllJobsRaw(), listAllCompaniesRaw()]);

  let validCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;
  let expiredCount = 0;
  const reasonCounts = new Map();
  const invalidExamples = [];
  const validExamples = [];
  const seenFp = new Set();
  const companyActiveCounts = new Map();
  const companyTotalCounts = new Map();
  const quarantineOps = [];

  for (const job of jobs) {
    const statusLower = String(job.status || 'published').toLowerCase();
    const isExpired = statusLower === 'expired' || statusLower === 'closed';
    const fp = makeJobFingerprint({
      companyId: job.companyId,
      title: job.title,
      location: job.location,
      sourceJobId: job.sourceJobId,
      applyUrl: job.applyUrl,
    });
    const isDup = seenFp.has(fp);
    seenFp.add(fp);

    const check = validateJobRecord(job);
    if (!check.valid) {
      invalidCount += 1;
      for (const r of check.reasons) {
        reasonCounts.set(r, (reasonCounts.get(r) || 0) + 1);
      }
      if (invalidExamples.length < 25) {
        invalidExamples.push({
          jobId: job.jobId || job.id,
          company: job.companyName,
          title: job.title,
          source: job.source,
          applyUrl: job.applyUrl,
          reasons: check.reasons,
        });
      }
      if (APPLY && statusLower !== 'quarantined') {
        quarantineOps.push({
          collection: COLLECTIONS.jobs,
          id: job.jobId || job.id,
          data: {
            ...job,
            status: 'quarantined',
            quarantinedAt: new Date().toISOString(),
            quarantineReasons: check.reasons,
          },
        });
      }
      continue;
    }

    if (isExpired) {
      expiredCount += 1;
      companyTotalCounts.set(job.companyId, (companyTotalCounts.get(job.companyId) || 0) + 1);
      continue;
    }
    if (isDup) {
      duplicateCount += 1;
    }
    validCount += 1;
    companyTotalCounts.set(job.companyId, (companyTotalCounts.get(job.companyId) || 0) + 1);
    companyActiveCounts.set(job.companyId, (companyActiveCounts.get(job.companyId) || 0) + 1);
    if (validExamples.length < 10) {
      validExamples.push({
        jobId: job.jobId || job.id,
        company: job.companyName,
        title: job.title,
        source: job.source,
        applyUrl: job.directApplyUrl || job.applyUrl,
      });
    }
  }

  const companyUpdateOps = [];
  for (const comp of companies) {
    const cid = comp.companyId || comp.id;
    const nextActive = companyActiveCounts.get(cid) || 0;
    const nextTotal = companyTotalCounts.get(cid) || 0;
    if (Number(comp.activeJobs || 0) !== nextActive || Number(comp.totalJobs || 0) !== nextTotal) {
      companyUpdateOps.push({
        collection: COLLECTIONS.companies,
        id: cid,
        data: { ...comp, activeJobs: nextActive, totalJobs: nextTotal },
      });
    }
  }

  let backupFile = null;
  if (APPLY) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    backupFile = path.join(BACKUP_DIR, `recruitment_pre_quarantine_${Date.now()}.json`);
    fs.writeFileSync(backupFile, JSON.stringify({ backedUpAt: new Date().toISOString(), jobs, companies }, null, 2));

    if (quarantineOps.length > 0) {
      await chunkedBatchWrite(quarantineOps);
    }
    if (companyUpdateOps.length > 0) {
      await chunkedBatchWrite(companyUpdateOps);
    }

    if (fs.existsSync(SNAPSHOT_PATH)) {
      const snap = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
      const qMap = new Map(quarantineOps.map((o) => [o.id, o.data]));
      const cMap = new Map(companyUpdateOps.map((o) => [o.id, o.data]));
      snap.jobs = (snap.jobs || []).map((j) => qMap.get(j.jobId || j.id) || j);
      snap.companies = (snap.companies || []).map((c) => cMap.get(c.companyId || c.id) || c);
      snap.savedAt = new Date().toISOString();
      fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snap, null, 2));
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: APPLY ? 'APPLY_QUARANTINE' : 'DRY_RUN',
        totalJobsScanned: jobs.length,
        totalCompaniesScanned: companies.length,
        validActiveJobs: validCount,
        invalidRecords: invalidCount,
        duplicateFingerprints: duplicateCount,
        expiredJobs: expiredCount,
        companiesWithUpdatedCounts: companyUpdateOps.length,
        quarantinedWritten: APPLY ? quarantineOps.length : 0,
        backupFile,
        topInvalidReasons: Array.from(reasonCounts.entries()).sort((a, b) => b[1] - a[1]),
        invalidExamples: invalidExamples.slice(0, 12),
        validExamples: validExamples.slice(0, 5),
      },
      null,
      2
    )
  );
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
