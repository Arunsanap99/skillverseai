import test from 'node:test';
import assert from 'node:assert/strict';
import { withImageQuota } from '../src/services/researchImageQuota.service.js';

function store() {
  const docs = new Map();
  let tail = Promise.resolve();
  const collection = path => ({ doc: id => ({ path: path + '/' + id, collection: name => collection(path + '/' + id + '/' + name) }) });
  return {
    collection,
    runTransaction(fn) {
      const next = tail.then(() => fn({
        get: ref => ({ data: () => docs.get(ref.path) }),
        set: (ref, value) => docs.set(ref.path, value),
      }));
      tail = next.catch(() => {});
      return next;
    },
  };
}

test('10 concurrent slots per user, midnight IST reset and unrestricted admins', async () => {
  const args = { db: store(), uid: 'a', now: new Date('2026-12-21T18:29:59Z') };
  let calls = 0;
  const generate = async () => ({ id: ++calls });
  const results = await Promise.allSettled(Array.from({ length: 11 }, () => withImageQuota(args, generate)));
  assert.equal(calls, 10);
  assert.equal(results[9].value.quota.remaining, 0);
  assert.equal(results[10].reason.statusCode, 429);
  assert.equal((await withImageQuota({ ...args, uid: 'b' }, generate)).quota.remaining, 9);
  for (let i = 0; i < 12; i++) assert.equal((await withImageQuota({ ...args, admin: true }, generate)).quota, null);
  assert.equal((await withImageQuota({ ...args, now: new Date('2026-12-21T18:30:00Z') }, generate)).quota.remaining, 9);
});

test('Failed image generation refunds a slot and missing identity is rejected', async () => {
  const args = { db: store(), uid: 'a' };
  await assert.rejects(withImageQuota(args, async () => { throw new Error('offline'); }), /offline/);
  assert.equal((await withImageQuota(args, async () => ({}))).quota.remaining, 9);
  await assert.rejects(withImageQuota({ admin: true }, async () => ({})), { statusCode: 401 });
});
