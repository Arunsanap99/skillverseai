import test from 'node:test';
import assert from 'node:assert/strict';
import { skillioMemoryService } from '../src/services/skillioMemory.service.js';
import { aiPlacementAssistantService } from '../src/services/aiPlacementAssistant.service.js';
import { repairMermaidSyntax } from '../../client/src/utils/mermaidUtils.js';

const originalIsDbReady = skillioMemoryService.isDbReady;
test.before(() => {
  skillioMemoryService.isDbReady = false;
});
test.after(() => {
  skillioMemoryService.isDbReady = originalIsDbReady;
});

test('Skillio 30-Day Memory: Save memory, calculate 30-day TTL expiration, and retrieve active items', async () => {
  const testUserId = `test_user_${Date.now()}`;
  const beforeSaveMs = Date.now();

  // 1. Save memory
  const saved = await skillioMemoryService.saveMemory(testUserId, {
    category: 'tech_stack',
    content: 'User prefers Python for data structures and algorithms',
  });

  assert.ok(saved);
  assert.ok(saved.id);
  assert.equal(saved.category, 'tech_stack');
  assert.equal(saved.content, 'User prefers Python for data structures and algorithms');

  // Verify 30-day expiration (~30 days = 30 * 24 * 60 * 60 * 1000 ms)
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const createdMs = saved.createdAt ? new Date(saved.createdAt).getTime() : beforeSaveMs;
  const expectedExpiry = createdMs + thirtyDaysMs;
  const actualExpiry = new Date(saved.expiresAt).getTime();
  assert.ok(Math.abs(actualExpiry - expectedExpiry) < 5000, 'Expiration must be set to 30 days');

  // 2. Retrieve memories
  const list = await skillioMemoryService.getUserMemories(testUserId);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, saved.id);

  // 3. Update memory
  const updated = await skillioMemoryService.updateMemory(testUserId, saved.id, 'User prefers Python 3.12 and PyTorch');
  assert.equal(updated, true);

  const updatedList = await skillioMemoryService.getUserMemories(testUserId);
  assert.equal(updatedList[0].content, 'User prefers Python 3.12 and PyTorch');
});

test('Skillio 30-Day Memory: Exclude expired memories (> 30 days old)', async () => {
  const testUserId = `test_user_expired_${Date.now()}`;

  // Save an active memory
  const activeMem = await skillioMemoryService.saveMemory(testUserId, {
    category: 'learning_goal',
    content: 'Targeting Google and Amazon SDE roles',
  });

  // Save an already-expired memory directly via simulated payload
  await skillioMemoryService.saveMemory(testUserId, {
    category: 'preference',
    content: 'Temporary project preference',
    expiresAt: Date.now() - 1000, // expired 1s ago
  });

  const memories = await skillioMemoryService.getUserMemories(testUserId);
  // Only the active memory should be returned
  assert.equal(memories.length, 1);
  assert.equal(memories[0].id, activeMem.id);
});

test('Skillio 30-Day Memory: Delete memory creates suppression tombstone preventing re-extraction', async () => {
  const testUserId = `test_user_tombstone_${Date.now()}`;

  const saved = await skillioMemoryService.saveMemory(testUserId, {
    category: 'tech_stack',
    content: 'User exclusively codes in Rust',
  });

  // Delete memory
  const deleted = await skillioMemoryService.deleteMemory(testUserId, saved.id);
  assert.equal(deleted, true);

  const listAfterDelete = await skillioMemoryService.getUserMemories(testUserId);
  assert.equal(listAfterDelete.length, 0);

  // Attempt heuristic extraction of the exact same statement: should be suppressed
  const extracted = await skillioMemoryService.extractMemoriesFromConversation(testUserId, [
    { role: 'user', content: 'User exclusively codes in Rust' },
  ]);
  assert.equal(extracted.length, 0, 'Deleted memory must not be re-extracted due to tombstone');
});

test('Skillio 30-Day Memory: Toggle memory active/disabled state and clear all memories', async () => {
  const testUserId = `test_user_toggle_${Date.now()}`;

  // Initial state is enabled
  const initialEnabled = await skillioMemoryService.isMemoryEnabled(testUserId);
  assert.equal(initialEnabled, true);

  // Toggle to false
  await skillioMemoryService.setMemoryEnabled(testUserId, false);
  const disabled = await skillioMemoryService.isMemoryEnabled(testUserId);
  assert.equal(disabled, false);

  // Memory extraction should be skipped when memory is disabled
  const extractedWhenDisabled = await skillioMemoryService.extractMemoriesFromConversation(testUserId, [
    { role: 'user', content: 'I am preparing for Microsoft system design interviews' },
  ]);
  assert.equal(extractedWhenDisabled.length, 0);

  // Re-enable and save
  await skillioMemoryService.setMemoryEnabled(testUserId, true);
  await skillioMemoryService.saveMemory(testUserId, { category: 'preference', content: 'Prefers concise explanations' });

  // Clear all memories
  const cleared = await skillioMemoryService.clearAllMemories(testUserId);
  assert.equal(cleared, true);

  const remaining = await skillioMemoryService.getUserMemories(testUserId);
  assert.equal(remaining.length, 0);
});

test('Skillio Response Formatting: Image request returns honest unconfigured notice with 0 fake URLs', async () => {
  const response = await aiPlacementAssistantService.generateResponse({
    messages: [{ role: 'user', content: 'Can you generate an image of a binary tree?' }],
    userId: 'test_user_img',
  });

  assert.ok(response.content);
  assert.ok(
    response.content.toLowerCase().includes('image generation') ||
    response.content.toLowerCase().includes('image creation') ||
    response.content.toLowerCase().includes('not configured')
  );
  // Must NOT invent fake image URLs or markdown images
  assert.equal(response.content.includes('![image]('), false);
  assert.equal(response.content.includes('https://image.pollinations.ai'), false);
  assert.equal(response.content.includes('http'), false);
});

test('Skillio Response Formatting: Prompt requests output dedicated prompt blocks', async () => {
  const intent = aiPlacementAssistantService.analyzeUserIntent(
    'Give me a prompt to generate a full-stack dashboard in React'
  );
  assert.equal(intent.type, 'PROMPT_REQUEST');
});

test('Mermaid Repair Engine: Auto-heals complex nested brackets and malformed syntax from user screenshots', () => {
  const malformedScreenshotFlowchart = `
flowchart TD
    Start(["Start: Input Cost Price (CP) and Selling Price (SP)..."])
    CheckSP -->|Yes| CalcProfit["Calculate Profit = SP - CP"]
    CheckSP -->|No| CalcLoss["Calculate Loss = CP - SP"]
    CalcProfit --> CalcProfitPct["Calculate Profit Percentage..."]
    CalcLoss --> CalcLossPct["Calculate Loss Percentage = (Lo..."]
    CalcProfitPct --> Display["Display Result: Profit or Loss..."]
  `;

  const repaired = repairMermaidSyntax(malformedScreenshotFlowchart);

  // Must begin with flowchart TD
  assert.ok(repaired.startsWith('flowchart TD'));
  // Must not crash or have unclosed quotes
  assert.ok(!repaired.includes('undefined'));
  // Brackets must be closed
  const openStadiums = (repaired.match(/\(\["/g) || []).length;
  const closeStadiums = (repaired.match(/"\]\)/g) || []).length;
  assert.equal(openStadiums, closeStadiums);
});

test('Skillio Response Formatting: Comparison request with typos (btween, diff b/w) detects COMPARISON_REQUEST and returns Markdown table', () => {
  // 1. User screenshot exact query with typo: "difference btween coding and decoding"
  const intent1 = aiPlacementAssistantService.analyzeUserIntent('difference btween coding and decoding');
  assert.equal(intent1.type, 'COMPARISON_REQUEST');

  // 2. Abbreviated query: "diff b/w bfs and dfs"
  const intent2 = aiPlacementAssistantService.analyzeUserIntent('diff b/w bfs and dfs');
  assert.equal(intent2.type, 'COMPARISON_REQUEST');

  // 3. Fallback comparison produces structured Markdown table
  const fallback = aiPlacementAssistantService.generateOfflineFallback([
    { role: 'user', content: 'difference btween coding and decoding' },
  ]);

  assert.ok(fallback.content.includes('| Feature / Aspect | Coding (Encoding) | Decoding |'));
  assert.ok(fallback.content.includes('| :--- | :--- | :--- |'));
  assert.ok(fallback.content.includes('| **Core Definition** |'));
});

test('Skillio keeps Markdown table dividers when cleaning provider responses', () => {
  const table = '| BFS | DFS |\n| --- | --- |\n| Queue | Stack |';
  assert.equal(aiPlacementAssistantService.validateAndCleanResponse(table), table);
});

test('Skillio recognizes Hinglish comparisons and keeps short offline answers compact', () => {
  const intent = aiPlacementAssistantService.analyzeUserIntent('BFS aur DFS mein kya farak hai?');
  assert.equal(intent.type, 'COMPARISON_REQUEST');
  const reply = aiPlacementAssistantService.generateOfflineFallback([
    { role: 'user', content: 'Encoding vs decoding in one line' },
  ]);
  assert.match(reply.content, /Encoding/);
  assert.doesNotMatch(reply.content, /[|\n]/);
});

test('Skillio Response Formatting: UI Layout & Wireframe request detects UI_LAYOUT_REQUEST and returns visual architecture box flow', () => {
  // 1. User screenshot query: "Login Page Layout Structure"
  const intent = aiPlacementAssistantService.analyzeUserIntent('Login Page Layout Structure');
  assert.equal(intent.type, 'UI_LAYOUT_REQUEST');

  // 2. Fallback produces structured boxes & arrows with layout regions
  const fallback = aiPlacementAssistantService.generateOfflineFallback([
    { role: 'user', content: 'Login Page Layout Structure' },
  ]);

  assert.ok(fallback.content.includes('flowchart TD') || fallback.content.includes('Header'));
  assert.ok(fallback.content.includes('Header'));
  assert.ok(fallback.content.includes('Main Content'));
  assert.ok(fallback.content.includes('Credentials') || fallback.content.includes('Form Inputs'));
  assert.ok(fallback.content.includes('Actions') || fallback.content.includes('Action Controls'));
  assert.ok(fallback.content.includes('Header --> Main') || fallback.content.includes('Main --> Credentials'));
});
