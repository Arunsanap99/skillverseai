import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';

const TEST_CASES = [
  {
    name: 'Binary Search',
    prompt: 'Generate a Binary Search flowchart.',
    mustContain: ['mid', '<=', 'target', 'low', 'high', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
  {
    name: 'Bubble Sort',
    prompt: 'Generate a Bubble Sort flowchart.',
    mustContain: ['swap', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
  {
    name: 'Login Authentication',
    prompt: 'Generate a Login Authentication flowchart.',
    mustContain: ['password', 'valid', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
  {
    name: 'ATM Withdrawal',
    prompt: 'Generate an ATM Withdrawal flowchart.',
    mustContain: ['pin', 'cash', 'card', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
  {
    name: 'Student Registration',
    prompt: 'Generate a Student Registration flowchart.',
    mustContain: ['student', 'registration', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
  {
    name: 'Prime Number Checking',
    prompt: 'Generate a Prime Number Checking flowchart.',
    mustContain: ['prime', 'flowchart TD'],
    mustNotContain: ['Processing Step', 'Algorithm Execution'],
  },
];

async function runVerification() {
  console.log('================================================================');
  console.log('📊 SKILLVERSE AI — DYNAMIC FLOWCHART VERIFICATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;
  const diagrams = [];

  for (const tc of TEST_CASES) {
    console.log(`🧪 Testing: ${tc.name}`);
    console.log(`   Prompt: "${tc.prompt}"`);

    try {
      const res = await aiPlacementAssistantService.generateResponse({
        messages: [{ role: 'user', content: tc.prompt }],
        actionModifier: null,
      });

      const content = res.content || '';
      const lower = content.toLowerCase();

      // 1. Must be a Mermaid block
      const hasMermaid = content.includes('```mermaid') || content.includes('flowchart TD');
      if (!hasMermaid) {
        throw new Error('Response does not contain a valid Mermaid flowchart');
      }

      // 2. Must not contain generic placeholder
      for (const banned of tc.mustNotContain) {
        if (content.includes(banned)) {
          throw new Error(`Response contains generic placeholder text: "${banned}"`);
        }
      }

      // 3. Must contain domain-specific keywords
      for (const req of tc.mustContain) {
        if (!lower.includes(req.toLowerCase())) {
          throw new Error(`Missing required algorithm domain keyword: "${req}"`);
        }
      }

      // 4. Must be unique across all test cases
      if (diagrams.includes(content)) {
        throw new Error('Generated identical duplicate diagram to a previous test case!');
      }
      diagrams.push(content);

      console.log(`   ✓ Model: ${res.model} (${res.provider})`);
      console.log(`   ✓ Unique diagram verified`);
      console.log(`   ✓ Domain keywords verified: ${tc.mustContain.join(', ')}`);
      console.log(`   ✓ Generic placeholder absent: PASS\n`);
      passed++;
    } catch (err) {
      console.error(`   ❌ FAILED: ${err.message}\n`);
      failed++;
    }
  }

  // Test 7: Action Modifier with Context
  console.log('🧪 Testing: Action Modifier [visualize_solution] with prior context');
  try {
    const res = await aiPlacementAssistantService.generateResponse({
      messages: [
        { role: 'user', content: 'Explain Quicksort algorithm' },
        { role: 'assistant', content: 'Quicksort picks a pivot and partitions array segments.' },
        { role: 'user', content: 'Generate flowchart for this solution' },
      ],
      actionModifier: 'visualize_solution',
    });

    const content = res.content || '';
    if (!content.includes('flowchart TD')) {
      throw new Error('Action modifier did not generate a flowchart TD diagram');
    }
    if (content.includes('Processing Step')) {
      throw new Error('Action modifier returned placeholder diagram');
    }
    if (content.includes('[Action:')) {
      throw new Error('Action marker leaked into response content');
    }

    console.log(`   ✓ Model: ${res.model} (${res.provider})`);
    console.log(`   ✓ Successfully generated contextual Quicksort flowchart`);
    console.log(`   ✓ Zero leaked action markers: PASS\n`);
    passed++;
  } catch (err) {
    console.error(`   ❌ FAILED: ${err.message}\n`);
    failed++;
  }

  console.log('================================================================');
  console.log(`VERIFICATION RESULT: ${passed}/${passed + failed} PASSED (${Math.round((passed / (passed + failed)) * 100)}%)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification();
