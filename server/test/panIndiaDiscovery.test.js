import test from 'node:test';
import assert from 'node:assert/strict';
import { PAN_INDIA_DISTRICTS, generatePrnQueries } from '../src/services/recruitment/panIndiaDiscovery.service.js';
import { UNIVERSAL_SOURCE_REGISTRY, ACCESS_STATUS } from '../src/services/recruitment/sources/sourceRegistry.js';

test('PRN is registered as internal PAN India Discovery Engine (not UNSUPPORTED)', () => {
  const prn = UNIVERSAL_SOURCE_REGISTRY.find((s) => s.id === 'prn');
  assert.ok(prn, 'PRN must exist in UNIVERSAL_SOURCE_REGISTRY');
  assert.equal(prn.accessStatus, ACCESS_STATUS.WORKING);
  assert.equal(prn.collectionMethod, 'internal_engine');
  assert.equal(prn.enabledByDefault, true);
});

test('PAN_INDIA_DISTRICTS covers all 28 Indian states and 8 union territories', () => {
  const states = new Set(PAN_INDIA_DISTRICTS.map((d) => d.state));
  assert.equal(states.size, 36);
  assert.ok(PAN_INDIA_DISTRICTS.length >= 700, `Expected 700+ districts, got ${PAN_INDIA_DISTRICTS.length}`);
  const names = PAN_INDIA_DISTRICTS.map((d) => d.district);
  assert.ok(names.includes('Nashik'));
  assert.ok(names.includes('Chhatrapati Sambhajinagar'));
  assert.ok(names.includes('Jalgaon'));
  assert.ok(names.includes('Indore'));
});

test('generatePrnQueries produces district-specific startup and career queries', () => {
  const qAll = generatePrnQueries({ state: 'Maharashtra', district: 'Nashik', mode: 'all' });
  assert.ok(qAll.some((q) => /Nashik/i.test(q) && /Maharashtra/i.test(q)));

  const qStartups = generatePrnQueries({ state: 'Madhya Pradesh', district: 'Indore', mode: 'startups' });
  assert.ok(qStartups.some((q) => /startup/i.test(q) && /Indore/i.test(q)));
});
