import { AIPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';
import { repairMermaidSyntax } from '../../../client/src/utils/mermaidUtils.js';

const assistant = new AIPlacementAssistantService();

const testCases = [
  {
    id: 1,
    name: 'Binary Search',
    prompt: 'Generate a flowchart for Binary Search',
    expectedTokens: ['low', 'mid', 'flowchart TD']
  },
  {
    id: 2,
    name: 'Bubble Sort',
    prompt: 'Generate a Bubble Sort flowchart',
    expectedTokens: ['bubble', 'swap', 'flowchart TD']
  },
  {
    id: 3,
    name: 'Prime Number Checking',
    prompt: 'Generate a Prime Number Checking flowchart',
    expectedTokens: ['prime', 'flowchart TD']
  },
  {
    id: 4,
    name: 'ATM Withdrawal',
    prompt: 'Generate an ATM Withdrawal flowchart',
    expectedTokens: ['atm', 'pin', 'flowchart TD']
  },
  {
    id: 5,
    name: 'Login Authentication',
    prompt: 'Generate a Login Authentication flowchart',
    expectedTokens: ['login', 'password', 'flowchart TD']
  },
  {
    id: 6,
    name: 'Student Registration',
    prompt: 'Generate a Student Registration flowchart',
    expectedTokens: ['student', 'registration', 'flowchart TD']
  },
  {
    id: 7,
    name: 'Decision Tree',
    prompt: 'Generate a Decision Tree diagram',
    expectedTokens: ['decision', 'flowchart TD']
  },
  {
    id: 8,
    name: 'System Architecture',
    prompt: 'Generate a System Architecture diagram',
    expectedTokens: ['gateway', 'database', 'flowchart TD']
  }
];

async function runTestSuite() {
  console.log('================================================================');
  console.log('SKILLVERSE AI — COMPLETE 8-DIAGRAM PIPELINE VERIFICATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let totalTime = 0;

  for (const tc of testCases) {
    const t0 = Date.now();
    try {
      const res = await assistant.generateResponse({
        messages: [{ role: 'user', content: tc.prompt }],
        actionModifier: 'visualize_solution',
        modelPreference: 'auto'
      });
      const elapsed = Date.now() - t0;
      totalTime += elapsed;

      const content = res.content || '';
      const hasFences = content.includes('```mermaid') || content.includes('flowchart TD');
      const hasActionLeak = content.includes('[Action:');
      const missingTokens = tc.expectedTokens.filter(
        tok => !content.toLowerCase().includes(tok.toLowerCase())
      );

      // Verify repair utility on the output
      const repaired = repairMermaidSyntax(content);
      const isSyntaxClean = repaired.includes('flowchart TD') && !repaired.includes('[Action:');

      if (hasFences && !hasActionLeak && missingTokens.length === 0 && isSyntaxClean) {
        console.log(`[PASS] Test ${tc.id}: ${tc.name} — ${elapsed}ms (Model: ${res.model})`);
        passed++;
      } else {
        console.error(`[FAIL] Test ${tc.id}: ${tc.name} — ${elapsed}ms`);
        if (!hasFences) console.error('   -> Missing Mermaid fences/declaration');
        if (hasActionLeak) console.error('   -> LEAK: Contains [Action: marker');
        if (missingTokens.length > 0) console.error('   -> Missing tokens:', missingTokens);
        if (!isSyntaxClean) console.error('   -> Syntax repair failed');
      }
    } catch (err) {
      console.error(`[ERROR] Test ${tc.id}: ${tc.name} threw:`, err.message);
    }
  }

  console.log('\n================================================================');
  console.log(`RESULTS: ${passed}/${testCases.length} Tests Passed (${Math.round((passed / testCases.length) * 100)}%)`);
  console.log(`Average Latency: ${Math.round(totalTime / testCases.length)}ms per diagram`);
  console.log('================================================================\n');

  // Edge Case 1: Malformed LLM input syntax repair test
  console.log('Testing Edge Case 1: Complex malformed LLM input syntax repair...');
  const malformedInput = `
Here is your flowchart:
[Action: visualize_solution]
graph LR
  A -> B[Calculate arr[mid] + 1]
  B -> C{Is val <= target?}
  C -- Yes --> D[low = mid + 1]
  C -- No --> E[high = mid - 1]
  D -> F([Done])
  E -> F
`;
  const repaired = repairMermaidSyntax(malformedInput);
  const edge1Pass =
    repaired.includes('flowchart TD') &&
    !repaired.includes('[Action:') &&
    repaired.includes('-->|Yes|') &&
    repaired.includes('-->|No|') &&
    !repaired.includes('-> [');

  console.log(edge1Pass ? '✓ PASS: Malformed syntax auto-repaired cleanly' : '✗ FAIL: Edge Case 1');

  // Edge Case 2: Verification that action marker is never leaked
  console.log('\nTesting Edge Case 2: Zero action marker leak on raw action modifier...');
  const resModifier = await assistant.generateResponse({
    messages: [{ role: 'user', content: '[Action: visualize_solution]' }],
    actionModifier: 'visualize_solution'
  });
  const edge2Pass = !resModifier.content.includes('[Action:') && resModifier.content.includes('flowchart TD');
  console.log(edge2Pass ? '✓ PASS: Action marker completely hidden from user' : '✗ FAIL: Edge Case 2');

  if (passed === testCases.length && edge1Pass && edge2Pass) {
    console.log('\n>>> ALL 10 TEST SCENARIOS COMPLETED WITH 100% SUCCESS <<<\n');
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
