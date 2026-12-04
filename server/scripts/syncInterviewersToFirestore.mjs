import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import '../src/config/firebase.js';
import { INTERVIEWER_PERSONAS } from '../../client/src/data/interviewerPersonas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const MANIFEST_PATH = path.join(ROOT, 'client', 'public', 'avatars', 'previews', 'manifest.json');

const db = admin.firestore();
let manifest = {};
if (fs.existsSync(MANIFEST_PATH)) {
  manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
}

const batch = db.batch();
const nowIso = new Date().toISOString();

for (const persona of INTERVIEWER_PERSONAS) {
  const m = manifest[persona.id] || {};
  const docRef = db.collection('interviewers').doc(persona.id);
  batch.set(
    docRef,
    {
      id: persona.id,
      museTalkAvatarId: persona.museTalkAvatarId,
      name: persona.name,
      displayName: persona.displayName,
      title: persona.title,
      role: persona.role,
      type: persona.type,
      gender: persona.gender,
      badge: persona.badge,
      personality: persona.personality,
      style: persona.style,
      voice: persona.voice,
      geminiVoice: persona.geminiVoice,
      voiceLabel: persona.voiceLabel,
      languages: persona.languages,
      accentColor: persona.accentColor,
      avatarUrl: persona.avatarUrl,
      previewVideoUrl: m.preview_url || persona.previewVideoUrl,
      introMessage: persona.introMessage,
      resolution: m.resolution || '1920x1080',
      fps: m.fps || 25,
      durationMs: m.duration_ms || null,
      fileSizeBytes: m.file_size_bytes || null,
      vramPeakMb: m.vram_peak_mb || null,
      renderLatencyMs: m.render_latency_ms || null,
      updatedAt: nowIso,
    },
    { merge: true }
  );
}

await batch.commit();
console.log(`Synced ${INTERVIEWER_PERSONAS.length} interviewers to Firestore collection 'interviewers'.`);
