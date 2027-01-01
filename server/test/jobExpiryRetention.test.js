import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_JOB_MAX_STALE_DAYS,
  DEFAULT_EXPIRED_DELETE_AFTER_DAYS,
  isHiringExpired,
  isJobStale,
  shouldDeleteExpiredJob,
} from '../src/services/recruitment/deadline.js';

const DAY = 86400000;

describe('Job expiry & 30-day post-expiry deletion policy', () => {
  const now = Date.parse('2027-01-01T17:00:00.000Z');

  it('uses 30-day default stale and post-expiry deletion windows', () => {
    assert.equal(DEFAULT_JOB_MAX_STALE_DAYS, 30);
    assert.equal(DEFAULT_EXPIRED_DELETE_AFTER_DAYS, 30);
  });

  it('does NOT expire a 10-day-old published job with no deadline', () => {
    const job = { status: 'published', lastSeenAt: new Date(now - 10 * DAY).toISOString() };
    assert.equal(isJobStale(job, now), false);
    assert.equal(isHiringExpired(job, now), false);
    assert.equal(shouldDeleteExpiredJob(job, now), false);
  });

  it('expires jobs after deadline passes, without deleting immediately', () => {
    const job = {
      status: 'published',
      applicationDeadline: new Date(now - 2 * DAY).toISOString(),
      lastSeenAt: new Date(now - 1 * DAY).toISOString(),
    };
    assert.equal(isHiringExpired(job, now), true);
    assert.equal(shouldDeleteExpiredJob(job, now), false);
  });

  it('does NOT delete expired jobs until 30 full days after expiry', () => {
    const expired10 = { status: 'expired', expiredAt: new Date(now - 10 * DAY).toISOString() };
    const expired29 = { status: 'expired', expiredAt: new Date(now - 29 * DAY).toISOString() };
    const expired30 = { status: 'expired', expiredAt: new Date(now - 30 * DAY).toISOString() };
    const expired45 = { status: 'expired', expiredAt: new Date(now - 45 * DAY).toISOString() };

    assert.equal(shouldDeleteExpiredJob(expired10, now), false);
    assert.equal(shouldDeleteExpiredJob(expired29, now), false);
    assert.equal(shouldDeleteExpiredJob(expired30, now), true);
    assert.equal(shouldDeleteExpiredJob(expired45, now), true);
  });

  it('NEVER deletes a published/active job even if old or missing expiredAt', () => {
    const oldPublished = {
      status: 'published',
      lastSeenAt: new Date(now - 45 * DAY).toISOString(),
      applicationDeadline: new Date(now - 40 * DAY).toISOString(),
    };
    assert.equal(shouldDeleteExpiredJob(oldPublished, now), false);
  });
});
