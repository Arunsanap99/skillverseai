import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  queuePendingWrite,
  getPendingWriteStats,
  hydratePendingWrites,
} from '../src/services/studyStudio.service.js';
import { getHealth } from '../src/controllers/health.controller.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORAGE_ROOT = path.resolve(__dirname, '../storage/study-studio');
const PENDING_PATH = path.join(STORAGE_ROOT, 'pending_firestore_writes.json');
const OVERFLOW_PATH = path.join(STORAGE_ROOT, 'pending_firestore_overflow.jsonl');

describe('pendingFirestoreWrites durability & safety', () => {
  it('persists queued entries to disk, deduplicates by col:id, and blocks stale overwrites', () => {
    const col = 'testPendingQueue';
    const id = `pw_test_${Date.now()}`;
    const newerTs = '2027-01-01T15:10:00.000Z';
    const olderTs = '2027-01-01T15:05:00.000Z';

    const first = queuePendingWrite(col, id, { id, value: 'v2', updatedAt: newerTs });
    assert.equal(first.queued, true);

    const stale = queuePendingWrite(col, id, { id, value: 'v1_stale', updatedAt: olderTs });
    assert.equal(stale.queued, false);
    assert.equal(stale.reason, 'stale_skipped');

    const dedup = queuePendingWrite(col, id, { id, value: 'v3', updatedAt: '2027-01-01T15:12:00.000Z' });
    assert.equal(dedup.queued, true);

    assert.equal(fs.existsSync(PENDING_PATH), true);
    const saved = JSON.parse(fs.readFileSync(PENDING_PATH, 'utf-8'));
    assert.equal(saved[`${col}:${id}`].payload.value, 'v3');
    assert.equal(Object.keys(saved).filter((k) => k === `${col}:${id}`).length, 1);

    // Clean up only our synthetic test key and re-persist
    delete saved[`${col}:${id}`];
    fs.writeFileSync(PENDING_PATH, JSON.stringify(saved), 'utf-8');
    hydratePendingWrites();
  });

  it('quarantines overflow entries to pending_firestore_overflow.jsonl instead of dropping silently', () => {
    const statsBefore = getPendingWriteStats();
    const hadOverflowFile = fs.existsSync(OVERFLOW_PATH);
    const prevOverflowBytes = hadOverflowFile ? fs.readFileSync(OVERFLOW_PATH, 'utf-8') : '';
    const prevPendingRaw = fs.existsSync(PENDING_PATH) ? fs.readFileSync(PENDING_PATH, 'utf-8') : '{}';
    const col = 'testOverflowQueue';
    const max = statsBefore.maxQueueSize;
    try {
      for (let i = 0; i <= max; i++) {
        queuePendingWrite(col, `ov_${Date.now()}_${i}`, {
          id: `ov_${i}`,
          value: i,
          updatedAt: new Date(Date.now() + i).toISOString(),
        });
      }
      const statsAfter = getPendingWriteStats();
      assert.ok(statsAfter.overflowCount >= statsBefore.overflowCount + 1);
      assert.equal(fs.existsSync(OVERFLOW_PATH), true);
      const overflowContent = fs.readFileSync(OVERFLOW_PATH, 'utf-8');
      assert.match(overflowContent, /testOverflowQueue/);
    } finally {
      // Restore clean queue files without touching any real user records
      fs.writeFileSync(PENDING_PATH, prevPendingRaw, 'utf-8');
      if (hadOverflowFile) fs.writeFileSync(OVERFLOW_PATH, prevOverflowBytes, 'utf-8');
      else if (fs.existsSync(OVERFLOW_PATH)) fs.unlinkSync(OVERFLOW_PATH);
    }
  });
});

describe('Health endpoint deployment metadata', () => {
  it('exposes commit metadata field from RENDER_GIT_COMMIT', async () => {
    const prev = process.env.RENDER_GIT_COMMIT;
    process.env.RENDER_GIT_COMMIT = '43a19d3testcommit';
    try {
      let body = null;
      const res = {
        status() { return this; },
        json(p) { body = p; return this; },
      };
      await getHealth({}, res);
      assert.equal(body.data.commit, '43a19d3testcommit');
    } finally {
      if (prev === undefined) delete process.env.RENDER_GIT_COMMIT;
      else process.env.RENDER_GIT_COMMIT = prev;
    }
  });
});
