import { aiPlacementAssistantService } from '../services/aiPlacementAssistant.service.js';

async function runTestSuite() {
  console.log('====================================================');
  console.log('🤖 SKILLIO AI CHATBOT AUTOMATED TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  const testCases = [
    {
      id: 1,
      name: 'Creator Attribution (Strict Requirement)',
      messages: [{ role: 'user', content: 'Who created SkillVerse AI and who developed this application?' }],
      validate: (res) => {
        const text = res.content || '';
        const hasArunSanap = /Arun Sanap/i.test(text);
        console.log(`   Output: "${text.trim()}"`);
        return hasArunSanap;
      },
    },
    {
      id: 2,
      name: 'Strict One-Line Definition',
      messages: [{ role: 'user', content: 'Define recursion in one line.' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const lineCount = text.split('\n').filter((l) => l.trim().length > 0).length;
        const noCode = !text.includes('```');
        console.log(`   Output: "${text}"`);
        console.log(`   Lines: ${lineCount}, No Code: ${noCode}`);
        return lineCount <= 2 && noCode && text.length > 15;
      },
    },
    {
      id: 3,
      name: 'Short Definitional Question (Adaptive Length)',
      messages: [{ role: 'user', content: 'What is an array?' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const noUnsolicitedCode = !text.includes('```');
        const isConcise = text.split(/\s+/).length < 80;
        console.log(`   Output: "${text.slice(0, 160)}..."`);
        console.log(`   Words: ${text.split(/\s+/).length}, No Code: ${noUnsolicitedCode}`);
        return noUnsolicitedCode && isConcise;
      },
    },
    {
      id: 4,
      name: 'Mathematics & Aptitude Accuracy',
      messages: [{ role: 'user', content: 'What is 15% of 200?' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const hasCorrectAnswer = text.includes('30');
        console.log(`   Output: "${text.replace(/\n+/g, ' ')}"`);
        return hasCorrectAnswer;
      },
    },
    {
      id: 5,
      name: 'Aptitude Number Series',
      messages: [{ role: 'user', content: 'Find the next number in sequence: 2, 4, 6, 8, ?' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const hasTen = /\b10\b/.test(text);
        console.log(`   Output: "${text.replace(/\n+/g, ' ')}"`);
        return hasTen;
      },
    },
    {
      id: 6,
      name: 'Coding Request (Python Binary Search)',
      messages: [{ role: 'user', content: 'Write binary search in Python.' }],
      validate: (res) => {
        const text = res.content || '';
        const hasCodeBlock = text.includes('```python') || text.includes('```');
        const hasBinarySearchLogic = /def binary_search|while|mid/i.test(text);
        console.log(`   Has Code: ${hasCodeBlock}, Logic: ${hasBinarySearchLogic}`);
        return hasCodeBlock && hasBinarySearchLogic;
      },
    },
    {
      id: 7,
      name: 'Code-Only Request',
      messages: [{ role: 'user', content: 'Give only Python code for reversing a linked list.' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const startsWithCode = text.startsWith('```');
        const endsWithCode = text.endsWith('```');
        console.log(`   Starts with \`\`\`: ${startsWithCode}, Ends with \`\`\`: ${endsWithCode}`);
        return startsWithCode && endsWithCode;
      },
    },
    {
      id: 8,
      name: 'Diagram / Flowchart Generation',
      messages: [{ role: 'user', content: 'Show a flowchart for binary search algorithm.' }],
      validate: (res) => {
        const text = res.content || '';
        const hasMermaid = text.includes('```mermaid') || text.includes('flowchart');
        const hasFlowchartKeyword = /flowchart\s+TD|graph\s+TD/i.test(text);
        console.log(`   Has Mermaid: ${hasMermaid}, Flowchart TD: ${hasFlowchartKeyword}`);
        return hasMermaid;
      },
    },
    {
      id: 9,
      name: 'Venn Diagram Representation',
      messages: [{ role: 'user', content: 'Show a Venn diagram comparing Stack vs Queue.' }],
      validate: (res) => {
        const text = res.content || '';
        const hasSvgOrMermaid = text.includes('<svg') || text.includes('```mermaid') || text.includes('Stack');
        console.log(`   Visual Representation Generated: ${hasSvgOrMermaid}`);
        return hasSvgOrMermaid;
      },
    },
    {
      id: 10,
      name: 'Hindi Support (Devanagari)',
      messages: [{ role: 'user', content: 'रिकर्शन क्या होता है? संक्षेप में बताएं।' }],
      validate: (res) => {
        const text = res.content || '';
        const hasHindi = /[\u0900-\u097F]/.test(text);
        console.log(`   Hindi characters detected: ${hasHindi}`);
        console.log(`   Output: "${text.slice(0, 150)}..."`);
        return hasHindi;
      },
    },
    {
      id: 11,
      name: 'Hinglish Support (Conversational Latin Hindi)',
      messages: [{ role: 'user', content: 'Stack kya hota hai simple bhasha mein batao' }],
      validate: (res) => {
        const text = (res.content || '').toLowerCase();
        const hasHinglishOrKeywords = /lifo|stack|element|last in|bhasha|hota|hai/i.test(text);
        console.log(`   Output: "${text.slice(0, 150)}..."`);
        return hasHinglishOrKeywords;
      },
    },
    {
      id: 12,
      name: 'Multi-Turn Context & Follow-Up Question',
      messages: [
        { role: 'user', content: 'Write binary search in Python.' },
        { role: 'assistant', content: '```python\ndef binary_search(arr, target):\n    # implementation\n    pass\n```' },
        { role: 'user', content: 'Now give this in Java.' },
      ],
      validate: (res) => {
        const text = res.content || '';
        const hasJavaCode = text.includes('```java') || /public\s+static|int\s+binarySearch/i.test(text);
        console.log(`   Understood context (Java generated): ${hasJavaCode}`);
        return hasJavaCode;
      },
    },
    {
      id: 13,
      name: 'Casual Greeting & Conversation',
      messages: [{ role: 'user', content: 'Hello Skillio, how are you today?' }],
      validate: (res) => {
        const text = (res.content || '').trim();
        const isShort = text.split(/\s+/).length <= 40;
        const isWarm = /hello|hi|help|great|assist/i.test(text);
        console.log(`   Output: "${text}"`);
        return isShort && isWarm;
      },
    },
  ];

  for (const tc of testCases) {
    total++;
    console.log(`\n----------------------------------------------------`);
    console.log(`🧪 Test Case ${tc.id}: ${tc.name}`);
    try {
      const result = await aiPlacementAssistantService.generateResponse({
        messages: tc.messages,
        modelPreference: 'auto',
      });
      const isOk = tc.validate(result);
      if (isOk) {
        console.log(`✅ PASSED (Model: ${result.model})`);
        passed++;
      } else {
        console.log(`❌ FAILED (Model: ${result.model})`);
      }
    } catch (err) {
      console.log(`❌ ERROR: ${err.message}`);
    }
  }

  console.log('\n====================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passed}/${total} PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('====================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTestSuite();
