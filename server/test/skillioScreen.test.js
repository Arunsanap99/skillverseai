import test from 'node:test';
import assert from 'node:assert/strict';
import { executeSingleAction, getFullScreenSnapshot, getPageContext } from '../../client/src/services/skillioActionEngine.js';
import { resolveSkillioIntent } from '../../client/src/config/skillioActionRegistry.js';
import { detectPlatformCommand, screenEvidence } from '../src/services/skillioPlatformTools.service.js';

test('back and read targets the destination in English and Hindi', () => {
  for (const command of ['back jao aur page padho', 'go back and read this page', 'वापस जाओ और पेज पढ़ो']) {
    assert.equal(resolveSkillioIntent(command).actions[0].readAfterBack, true);
    assert.deepEqual(detectPlatformCommand(command), { toolName: 'go_back', args: { readAfterBack: true } });
  }
  assert.equal(resolveSkillioIntent('Skillio, pichle page pe jao').kind, 'go_back');
  assert.equal(detectPlatformCommand('peeche jao').toolName, 'go_back');
});

test('no previous app entry never reports successful back navigation', async () => {
  globalThis.window = { history: { state: { idx: 0 } } };
  try {
    const result = await executeSingleAction({ type: 'go_back' }, { navigate: () => assert.fail('left app') });
    assert.equal(result.ok, false);
  } finally {
    delete globalThis.window;
  }
});

test('chat and voice snapshots serialize immediately', () => {
  for (const capture of [getPageContext, getFullScreenSnapshot]) {
    const context = JSON.parse(JSON.stringify(capture('/app/dashboard')));
    assert.equal(context.route, '/app/dashboard');
    assert.ok(Array.isArray(context.screenData.visibleButtons));
  }
});

test('Skillio opens the PDF tab and recognizes page reading commands', () => {
  for (const command of ['open PDF workspace', 'pdf workspace kholo']) {
    assert.equal(detectPlatformCommand(command).args.route, '/app/learning/study-assistant?view=workspace');
  }
  for (const command of ['read this page', 'ye page padho', 'is page pe kya hai']) {
    assert.equal(detectPlatformCommand(command).toolName, 'read_screen_data');
  }
});

test('page evidence includes visible controls without exposing raw input values', () => {
  const screenData = { visibleText: 'Page 2', visibleButtons: ['Next'], visibleInputs: [{ value: 'private' }] };
  const evidence = screenEvidence({ screenData });
  assert.match(evidence, /Page 2/);
  assert.match(evidence, /Next/);
  assert.doesNotMatch(evidence, /private/);
  assert.equal(screenEvidence({ screenData, isTestActive: true }), '');
});
