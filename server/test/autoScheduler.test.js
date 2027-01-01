import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SCHEDULE_REGISTRY,
  TIMEZONE,
  computeNextRunIso,
} from '../src/services/recruitment/autoScheduler.service.js';

test('Centralized scheduler uses Asia/Kolkata and registers all 24 required sources/jobs', () => {
  assert.equal(TIMEZONE, 'Asia/Kolkata');
  const ids = new Set(DEFAULT_SCHEDULE_REGISTRY.map((e) => e.id));
  for (const required of [
    'hiredoor', 'linkedin', 'devsunite', 'unstop', 'internshala', 'apna',
    'naukri', 'wellfound', 'cutshort', 'direct_url_recovery',
    'indeed', 'foundit', 'shine', 'aicte', 'freshersworld', 'instahyre', 'hirist', 'glassdoor', 'weekday',
    'logo_and_hr_enrichment', 'ats_boards_and_discovery',
    'prn_pan_india', 'prn_startup_discovery', 'prn_careers_refresh', 'prn_directory_refresh',
    'expired_cleanup', 'historical_reconciliation', 'all_india_36_regions',
  ]) {
    assert.ok(ids.has(required), `Missing required schedule: ${required}`);
  }
});

test('Priority sources default to 120 min (quota-balanced), daily jobs use exact IST times', () => {
  const hd = DEFAULT_SCHEDULE_REGISTRY.find((e) => e.id === 'hiredoor');
  const sweep = DEFAULT_SCHEDULE_REGISTRY.find((e) => e.id === 'all_india_36_regions');
  const cleanup = DEFAULT_SCHEDULE_REGISTRY.find((e) => e.id === 'expired_cleanup');
  const recon = DEFAULT_SCHEDULE_REGISTRY.find((e) => e.id === 'historical_reconciliation');

  assert.equal(hd.intervalMinutes, 120);
  assert.equal(sweep.dailyTimeIst, '06:00');
  assert.equal(cleanup.dailyTimeIst, '02:00');
  assert.equal(recon.dailyTimeIst, '03:00');
});

test('computeNextRunIso produces future ISO timestamps for both interval and daily IST jobs', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const intervalNext = computeNextRunIso({ intervalMinutes: 30, lastRun: new Date(now - 5 * 60000).toISOString() }, now);
  assert.ok(Date.parse(intervalNext) > now);

  const dailyNext = computeNextRunIso({ dailyTimeIst: '06:00' }, now);
  assert.ok(Date.parse(dailyNext) > now);
});
