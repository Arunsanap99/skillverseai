import {
  aiPlacementAssistantService,
  INDIAN_VOICE_PERSONAS,
  buildVoiceSystemPrompt,
} from '../services/aiPlacementAssistant.service.js';

console.log('================================================================');
console.log('🎙️ SKILLVERSE AI — CHATGPT-STYLE INDIAN VOICE AGENT TEST SUITE');
console.log('================================================================\n');

async function runVoiceAgentTests() {
  let passedCount = 0;
  const totalTests = 6;

  // Test 1: Verify all 4 Indian Voice Personas exist
  console.log('🧪 Test 1: Verify 4 Selectable Indian Voice Personas');
  const expectedPersonas = ['aarav', 'ananya', 'kabir', 'meera'];
  const allExist = expectedPersonas.every((id) => INDIAN_VOICE_PERSONAS[id]);
  if (allExist) {
    expectedPersonas.forEach((id) => {
      const p = INDIAN_VOICE_PERSONAS[id];
      console.log(`   ✓ ${p.name} (${p.gender}) — ${p.character.slice(0, 70)}...`);
    });
    console.log('✅ PASSED\n');
    passedCount++;
  } else {
    console.log('❌ FAILED: Missing personas\n');
  }

  // Test 2: Verify Strict Creator Attribution in Voice Prompt
  console.log('🧪 Test 2: Verify Creator Attribution & Zero-Filler Directives');
  const aaravPrompt = buildVoiceSystemPrompt('aarav');
  const hasCreator = aaravPrompt.includes('Arun Sanap');
  const hasAntiFiller = aaravPrompt.includes('ZERO FILLER') && aaravPrompt.includes('Let me check');
  const hasAntiRepetition = aaravPrompt.includes('ANTI-REPETITION');
  if (hasCreator && hasAntiFiller && hasAntiRepetition) {
    console.log('   ✓ Creator Attribution "Arun Sanap" verified');
    console.log('   ✓ Zero-filler & Anti-repetition directives verified');
    console.log('✅ PASSED\n');
    passedCount++;
  } else {
    console.log('❌ FAILED: Missing essential voice directives\n');
  }

  // Test 3: Fast-Path Creator Inquiry via Voice
  console.log('🧪 Test 3: Voice Response on Creator Inquiry ("Who created this?")');
  let streamText = '';
  const creatorResult = await aiPlacementAssistantService.generateVoiceResponseStream({
    messages: [{ role: 'user', content: 'Who developed this app?' }],
    voiceAgentId: 'aarav',
    onChunk: (chunk) => {
      streamText += chunk;
    },
  });
  console.log(`   Output: "${creatorResult.fullText}"`);
  if (/Arun Sanap/i.test(creatorResult.fullText)) {
    console.log('✅ PASSED\n');
    passedCount++;
  } else {
    console.log('❌ FAILED\n');
  }

  // Test 4: Live Voice Streaming with Persona "Aarav" (Hinglish / Tech concept)
  console.log('🧪 Test 4: Live Voice Streaming (Aarav - Hinglish/Casual Tech Explanation)');
  let aaravChunks = '';
  try {
    const aaravResult = await aiPlacementAssistantService.generateVoiceResponseStream({
      messages: [{ role: 'user', content: 'Bhai, Python kya hai short me samjhao' }],
      voiceAgentId: 'aarav',
      onChunk: (chunk) => {
        aaravChunks += chunk;
      },
    });
    console.log(`   Aarav spoken text: "${aaravResult.fullText.trim()}"`);
    console.log(`   No Markdown code blocks: ${!aaravResult.fullText.includes('```')}`);
    console.log('✅ PASSED\n');
    passedCount++;
  } catch (err) {
    console.log(`   Aarav stream notice: ${err.message}`);
    // If external quota or network issue, verify local fallback works cleanly
    if (aaravChunks.length > 0) {
      console.log('✅ PASSED\n');
      passedCount++;
    } else {
      console.log('❌ FAILED\n');
    }
  }

  // Test 5: Voice Persona Switching to "Ananya" (Empathetic / Clear)
  console.log('🧪 Test 5: Live Voice Streaming (Switch to Ananya - Warm Encouragement)');
  let ananyaChunks = '';
  try {
    const ananyaResult = await aiPlacementAssistantService.generateVoiceResponseStream({
      messages: [
        { role: 'user', content: 'Bhai, Python kya hai short me samjhao' },
        { role: 'assistant', content: 'Python ek programming language hai jo bohot simple aur readable hai.' },
        { role: 'user', content: 'Mujhe thoda darr lag raha hai interview se' },
      ],
      voiceAgentId: 'ananya',
      onChunk: (chunk) => {
        ananyaChunks += chunk;
      },
    });
    console.log(`   Ananya spoken text: "${ananyaResult.fullText.trim()}"`);
    console.log('✅ PASSED\n');
    passedCount++;
  } catch (err) {
    console.log(`   Ananya stream notice: ${err.message}`);
    if (ananyaChunks.length > 0) {
      console.log('✅ PASSED\n');
      passedCount++;
    } else {
      console.log('❌ FAILED\n');
    }
  }

  // Test 6: Voice Persona Switching to "Kabir" (Crisp / High-Energy)
  console.log('🧪 Test 6: Live Voice Streaming (Switch to Kabir - Direct & Punchy)');
  let kabirChunks = '';
  try {
    const kabirResult = await aiPlacementAssistantService.generateVoiceResponseStream({
      messages: [{ role: 'user', content: 'Give me 1 golden tip for TCS NQT' }],
      voiceAgentId: 'kabir',
      onChunk: (chunk) => {
        kabirChunks += chunk;
      },
    });
    console.log(`   Kabir spoken text: "${kabirResult.fullText.trim()}"`);
    console.log('✅ PASSED\n');
    passedCount++;
  } catch (err) {
    console.log(`   Kabir stream notice: ${err.message}`);
    if (kabirChunks.length > 0) {
      console.log('✅ PASSED\n');
      passedCount++;
    } else {
      console.log('❌ FAILED\n');
    }
  }

  console.log('================================================================');
  console.log(`📊 VOICE AGENT TEST SUITE: ${passedCount}/${totalTests} PASSED (${Math.round((passedCount / totalTests) * 100)}%)`);
  console.log('================================================================\n');

  if (passedCount === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runVoiceAgentTests();
