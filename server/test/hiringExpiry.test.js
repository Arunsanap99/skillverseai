import test from 'node:test';
import assert from 'node:assert/strict';
import { isHiringExpired } from '../src/services/recruitment/deadline.js';

test('date-only listings close at the next IST midnight', () => {
  const job = { applicationDeadline: '2026-12-22' };
  const end = Date.parse('2026-12-22T18:30:00Z');
  assert.equal(isHiringExpired(job, end - 1), false);
  assert.equal(isHiringExpired(job, end), true);
});

test('timestamp deadlines respect offsets and missing dates do not expire open jobs', () => {
  const now = Date.parse('2026-12-22T10:00:00Z');
  assert.equal(isHiringExpired({ validThrough: '2026-12-22T11:00:00+01:00' }, now), true);
  assert.equal(isHiringExpired({ deadline: '2026-12-22T10:00:01Z' }, now), false);
  assert.equal(isHiringExpired({ status: 'closed' }, now), true);
  assert.equal(isHiringExpired({}, now), false);
});
