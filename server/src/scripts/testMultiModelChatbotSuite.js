import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';

async function runMultiModelChatbotTestSuite() {
  console.log('================================================================');
  console.log('🧠 SKILLVERSE AI — ADVANCED MULTI-MODEL CHATBOT TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  const testCases = [
    {
      id: 1,
      name: 'Auto Mode: Simple Question (Adaptive Short Answer)',
      messages: [{ role: 'user', content: 'What is Python?' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = (res.content || '').trim();
        const wordCount = text.split(/\s+/).length;
        const noUnsolicitedCode = !text.includes('```');
        console.log(`   Model: ${res.model}`);
        console.log(`   Output: "${text}"`);
        console.log(`   Words: ${wordCount}, No Code: ${noUnsolicitedCode}`);
        return wordCount <= 45 && noUnsolicitedCode && /python/i.test(text);
      },
    },
    {
      id: 2,
      name: 'Auto Mode: Example Request',
      messages: [{ role: 'user', content: 'Give me a Python example.' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = res.content || '';
        const hasCode = text.includes('```');
        console.log(`   Model: ${res.model}`);
        console.log(`   Has Code Block: ${hasCode}`);
        return hasCode;
      },
    },
    {
      id: 3,
      name: 'Auto Mode: Coding Request (Prime Number Check in Python)',
      messages: [{ role: 'user', content: 'Write Python code to check prime numbers.' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = res.content || '';
        const hasCode = text.includes('```python') || text.includes('```');
        const hasPrimeLogic = /prime|range|%|sqrt/i.test(text);
        console.log(`   Model: ${res.model}`);
        console.log(`   Has Code: ${hasCode}, Logic: ${hasPrimeLogic}`);
        return hasCode && hasPrimeLogic;
      },
    },
    {
      id: 4,
      name: 'Auto Mode: Detailed Question (Structured In-Depth)',
      messages: [{ role: 'user', content: 'Explain Python in detail.' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = (res.content || '').trim();
        const isDetailed = text.split(/\s+/).length >= 50;
        console.log(`   Model: ${res.model}`);
        console.log(`   Words: ${text.split(/\s+/).length}, Detailed: ${isDetailed}`);
        return isDetailed;
      },
    },
    {
      id: 5,
      name: 'Auto Mode: Casual Conversation (Natural Tone)',
      messages: [{ role: 'user', content: 'Hello bro, how are you?' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = (res.content || '').trim();
        const isConcise = text.split(/\s+/).length <= 40;
        const isFriendly = /hello|doing|great|assist|help|bro/i.test(text);
        console.log(`   Model: ${res.model}`);
        console.log(`   Output: "${text}"`);
        return isConcise && isFriendly;
      },
    },
    {
      id: 6,
      name: 'Manual Model Selection: Gemini',
      messages: [{ role: 'user', content: 'What is a binary tree in one sentence?' }],
      modelPreference: 'gemini',
      validate: (res) => {
        console.log(`   Model: ${res.model}`);
        console.log(`   Output: "${res.content.trim()}"`);
        return /gemini/i.test(res.model) && res.content.length > 10;
      },
    },
    {
      id: 7,
      name: 'Manual Model Selection: Llama (Groq OSS)',
      messages: [{ role: 'user', content: 'What is a hash table in one sentence?' }],
      modelPreference: 'llama',
      validate: (res) => {
        console.log(`   Model: ${res.model}`);
        console.log(`   Output: "${res.content.trim()}"`);
        return (/groq/i.test(res.model) || /llama/i.test(res.model)) && res.content.length > 10;
      },
    },
    {
      id: 8,
      name: 'Manual Model Selection: OpenAI (Strict Error Handling or Generation)',
      messages: [{ role: 'user', content: 'Say hello in 3 words' }],
      modelPreference: 'openai',
      validate: (res, err) => {
        if (err) {
          // If OpenAI account quota is exhausted, verify the error is informative and NOT silently swallowed
          console.log(`   Reported Manual Error: "${err.message}"`);
          return /quota|credits|billing|openai/i.test(err.message);
        }
        console.log(`   Model: ${res?.model}`);
        console.log(`   Output: "${res?.content}"`);
        return /openai/i.test(res?.model);
      },
    },
    {
      id: 9,
      name: 'Diagram / Flowchart Generation (Mermaid TD)',
      messages: [{ role: 'user', content: 'Show a flowchart for binary search.' }],
      modelPreference: 'auto',
      validate: (res) => {
        const text = res.content || '';
        const hasMermaid = text.includes('```mermaid') || text.includes('flowchart');
        console.log(`   Model: ${res.model}`);
        console.log(`   Contains Diagram Code: ${hasMermaid}`);
        return hasMermaid;
      },
    },
  ];

  for (const tc of testCases) {
    total++;
    console.log(`----------------------------------------------------------------`);
    console.log(`🧪 Test Case ${tc.id}: ${tc.name}`);
    try {
      const result = await aiPlacementAssistantService.generateResponse({
        messages: tc.messages,
        modelPreference: tc.modelPreference,
      });
      const isOk = tc.validate(result, null);
      if (isOk) {
        console.log(`✅ PASSED\n`);
        passed++;
      } else {
        console.log(`❌ FAILED\n`);
      }
    } catch (err) {
      const isOk = tc.validate(null, err);
      if (isOk) {
        console.log(`✅ PASSED (Strict Manual Error Verified)\n`);
        passed++;
      } else {
        console.log(`❌ ERROR: ${err.message}\n`);
      }
    }
  }

  console.log('================================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passed}/${total} PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('================================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runMultiModelChatbotTestSuite();
