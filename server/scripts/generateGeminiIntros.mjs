import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import '../src/config/env.js';
import { INTERVIEWER_PERSONAS } from '../../client/src/data/interviewerPersonas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'MuseTalk', 'tmp_intros');

fs.mkdirSync(OUT_DIR, { recursive: true });

const pcmToWav = (pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) => {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
};

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY is missing');
  process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

for (const persona of INTERVIEWER_PERSONAS) {
  const wavPath = path.join(OUT_DIR, `${persona.id}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    console.log(`SKIP (exists): ${persona.id}`);
    continue;
  }

  const prompt = `Speak naturally in a clear, warm, Indian professional English accent (${persona.personality}): ${persona.introMessage}`;
  let ok = false;

  for (let attempt = 1; attempt <= 2 && !ok; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: persona.geminiVoice },
              },
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        console.warn(`Attempt ${attempt} failed for ${persona.id} (${persona.geminiVoice}):`, res.status, JSON.stringify(data).slice(0, 200));
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }

      const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        console.warn(`No audio data for ${persona.id}`);
        continue;
      }

      const pcm = Buffer.from(inline.data, 'base64');
      const rateMatch = String(inline.mimeType || '').match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const wav = pcmToWav(pcm, sampleRate);
      const durationSec = (pcm.length / (sampleRate * 2)).toFixed(2);
      fs.writeFileSync(wavPath, wav);
      console.log(`OK: ${persona.id} | voice=${persona.geminiVoice} | ${durationSec}s | ${wav.length} bytes`);
      ok = true;
    } catch (err) {
      console.warn(`Error for ${persona.id}:`, err.message);
    }
  }

  if (!ok) {
    process.exitCode = 1;
  }
}
