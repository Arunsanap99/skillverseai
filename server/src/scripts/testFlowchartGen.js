import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';

const testCases = [
  'Generate a Binary Search flowchart.',
  'Generate a Bubble Sort flowchart.',
  'Generate a Login Authentication flowchart.',
  'Generate an ATM Withdrawal flowchart.',
  'Generate a Student Registration flowchart.',
  'Generate a Prime Number Checking flowchart.',
];

async function runTests() {
  console.log('Testing dynamic flowchart generation...\n');

  for (const tc of testCases) {
    console.log(`\n======================================================`);
    console.log(`PROMPT: "${tc}"`);
    try {
      const res = await aiPlacementAssistantService.generateResponse({
        messages: [{ role: 'user', content: tc }],
      });
      console.log(`Model: ${res.model} | Provider: ${res.provider}`);
      console.log(`Content:\n${res.content}`);
    } catch (err) {
      console.error('Test error:', err.message);
    }
  }

  // Test actionModifier: 'visualize_solution' with context
  console.log(`\n======================================================`);
  console.log(`PROMPT: Action Modifier 'visualize_solution' with prior context`);
  try {
    const res = await aiPlacementAssistantService.generateResponse({
      messages: [
        { role: 'user', content: 'Explain Quicksort algorithm' },
        { role: 'assistant', content: 'Quicksort is a divide-and-conquer sorting algorithm that selects a pivot element and partitions the array into subarrays.' },
        { role: 'user', content: '[Action: visualize_solution]' },
      ],
      actionModifier: 'visualize_solution',
    });
    console.log(`Model: ${res.model} | Provider: ${res.provider}`);
    console.log(`Content:\n${res.content}`);
  } catch (err) {
    console.error('Action modifier test error:', err.message);
  }
}

runTests();
