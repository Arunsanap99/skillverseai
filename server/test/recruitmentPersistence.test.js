import test from 'node:test';
import { execFileSync } from 'node:child_process';

test('snapshotless job writes fail when Firestore is offline and leave no cached record', () => {
  // Run outside the in-memory unit-test mode with Firebase explicitly disconnected.
  const env = { ...process.env, NODE_ENV: 'development', DISABLE_LIVE_FIREBASE: 'true', DISABLE_LOCAL_SNAPSHOTS: 'true' };
  delete env.NODE_TEST_CONTEXT;
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import { chunkedBatchWrite, listAllJobsRaw } from './src/services/recruitment/recruitmentDb.service.js';
    const id = 'offline-write-check';
    await assert.rejects(chunkedBatchWrite([{ collection: 'jobs', id, data: { jobId: id } }]), /storage unavailable/);
    assert.equal((await listAllJobsRaw()).some(job => job.jobId === id), false);
  `], { cwd: new URL('../', import.meta.url), env });
});
