import test from 'node:test';
import assert from 'node:assert/strict';
import { studyRepository } from '../src/services/studyStudio.service.js';
import { enqueueWhiteboardVideo, controlVideoJob } from '../src/services/studyVideoQueue.service.js';

test('video queue isolates owners and coalesces concurrent submissions', async (t) => {
  const jobs = new Map();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.mock.method(studyRepository, 'getDocById', async (collection, id) => {
    if (collection === 'studyVideoLessons') return id === 'owned' ? { userId: 'other' } : null;
    return jobs.get(id);
  });
  t.mock.method(studyRepository, 'saveDoc', async (_, id, data) => {
    if (data.status === 'processing') await gate;
    const job = { ...data, id };
    jobs.set(id, job);
    return job;
  });
  const submit = (uid, lessonId) => enqueueWhiteboardVideo(uid, { lessonId });
  await assert.rejects(submit('a', 'owned'), { statusCode: 403 });
  const [first, second] = await Promise.all([submit('a', 'one'), submit('a', 'one')]);
  try {
    assert.equal(first.id, second.id);
    assert.equal(second.deduplicated, true);
    assert.equal((await submit('a', 'one')).id, first.id);
    await assert.rejects(submit('b', 'one'), { statusCode: 403 });
    await assert.rejects(controlVideoJob('b', first.id, 'cancel'), { statusCode: 403 });
    assert.equal(jobs.size, 1);
    const cancellation = controlVideoJob('a', first.id, 'cancel');
    await new Promise(resolve => setImmediate(resolve));
    release();
    await cancellation;
  } finally {
    release();
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(jobs.get(first.id).status, 'cancelled');
});
