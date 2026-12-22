import { describe, it, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RULES_PATH = path.resolve(__dirname, '../../firestore.rules');
const PROJECT_ID = 'demo-skillverse';

// Fail closed if someone accidentally points this suite at a non-emulator host
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error(
    'FIRESTORE_EMULATOR_HOST is not set. Run this suite via `firebase emulators:exec --only auth,firestore --project demo-skillverse "npm run test:rules"` so it never touches production Firebase.'
  );
}

describe('Firestore Security Rules (Two-Tier Student/Admin Model)', () => {
  let testEnv;

  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: fs.readFileSync(RULES_PATH, 'utf8'),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    await testEnv.cleanup();
  });

  const guestDb = () => testEnv.unauthenticatedContext().firestore();
  const userDb = (uid, claims = {}) => testEnv.authenticatedContext(uid, claims).firestore();
  const adminDb = () => testEnv.authenticatedContext('admin_uid', { admin: true, role: 'admin' }).firestore();

  it('denies unauthenticated reads/writes on private user profiles', async () => {
    await assertFails(getDoc(doc(guestDb(), 'users', 'u1')));
    await assertFails(setDoc(doc(guestDb(), 'users', 'u1'), { role: 'student' }));
  });

  it('allows owner to create student profile but blocks cross-user read/write', async () => {
    const u1 = userDb('u1');
    const u2 = userDb('u2');

    await assertSucceeds(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', role: 'student' }));
    await assertSucceeds(getDoc(doc(u1, 'users', 'u1')));
    await assertFails(getDoc(doc(u2, 'users', 'u1')));
    await assertFails(updateDoc(doc(u2, 'users', 'u1'), { displayName: 'Hacked' }));
  });

  it('blocks privilege escalation via role/admin fields on create and update', async () => {
    const u1 = userDb('u1');

    // Cannot create as admin or obsolete roles
    await assertFails(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', role: 'admin' }));
    await assertFails(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', admin: true }));
    await assertFails(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', role: 'recruiter' }));
    await assertFails(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', role: 'faculty' }));

    // Valid student creation
    await assertSucceeds(setDoc(doc(u1, 'users', 'u1'), { email: 'u1@test.com', role: 'student' }));

    // Cannot escalate role or admin on update
    await assertFails(updateDoc(doc(u1, 'users', 'u1'), { role: 'admin' }));
    await assertFails(updateDoc(doc(u1, 'users', 'u1'), { admin: true }));

    // Regular profile updates remain allowed
    await assertSucceeds(updateDoc(doc(u1, 'users', 'u1'), { displayName: 'Updated Name' }));
  });

  it('allows owner access on resumes, preferences, study_documents, and coding_progress', async () => {
    const u1 = userDb('u1');
    const u2 = userDb('u2');

    await assertSucceeds(setDoc(doc(u1, 'users', 'u1', 'resumes', 'r1'), { title: 'My Resume' }));
    await assertSucceeds(setDoc(doc(u1, 'users', 'u1', 'preferences', 'p1'), { theme: 'dark' }));
    await assertSucceeds(setDoc(doc(u1, 'users', 'u1', 'study_documents', 'd1'), { title: 'Notes' }));
    await assertSucceeds(setDoc(doc(u1, 'coding_progress', 'u1'), { solved: 5 }));

    await assertFails(getDoc(doc(u2, 'users', 'u1', 'resumes', 'r1')));
    await assertFails(getDoc(doc(u2, 'coding_progress', 'u1')));
  });

  it('blocks all client SDK access to aptitudeAnswerKeys', async () => {
    await assertFails(getDoc(doc(guestDb(), 'aptitudeAnswerKeys', 'q1')));
    await assertFails(getDoc(doc(userDb('u1'), 'aptitudeAnswerKeys', 'q1')));
    await assertFails(getDoc(doc(adminDb(), 'aptitudeAnswerKeys', 'q1')));
    await assertFails(setDoc(doc(adminDb(), 'aptitudeAnswerKeys', 'q1'), { answer: 'A' }));
  });

  it('enforces immutable owner-scoped aptitudeTestAttempts', async () => {
    const u1 = userDb('u1');
    const u2 = userDb('u2');

    await assertSucceeds(setDoc(doc(u1, 'aptitudeTestAttempts', 'a1'), { userId: 'u1', score: 10 }));
    await assertSucceeds(getDoc(doc(u1, 'aptitudeTestAttempts', 'a1')));
    await assertFails(getDoc(doc(u2, 'aptitudeTestAttempts', 'a1')));
    await assertFails(setDoc(doc(u2, 'aptitudeTestAttempts', 'a2'), { userId: 'u1', score: 15 }));
    await assertFails(updateDoc(doc(u1, 'aptitudeTestAttempts', 'a1'), { score: 99 }));
    await assertFails(deleteDoc(doc(u1, 'aptitudeTestAttempts', 'a1')));
  });

  it('enforces admin-only writes on catalog & recruitment admin collections', async () => {
    const u1 = userDb('u1');
    const admin = adminDb();

    await assertFails(setDoc(doc(u1, 'aptitudeQuestions', 'q1'), { text: 'Test' }));
    await assertSucceeds(setDoc(doc(admin, 'aptitudeQuestions', 'q1'), { text: 'Test' }));
    await assertSucceeds(getDoc(doc(guestDb(), 'aptitudeQuestions', 'q1')));

    await assertFails(getDoc(doc(u1, 'scan_history', 's1')));
    await assertSucceeds(setDoc(doc(admin, 'scan_history', 's1'), { status: 'ok' }));
    await assertSucceeds(getDoc(doc(admin, 'scan_history', 's1')));
  });

  it('enforces owner-only access on study collections and portfolio drafts', async () => {
    const u1 = userDb('u1');
    const u2 = userDb('u2');

    await assertSucceeds(setDoc(doc(u1, 'studyNotes', 'n1'), { userId: 'u1', title: 'DSA' }));
    await assertFails(getDoc(doc(u2, 'studyNotes', 'n1')));
    await assertFails(updateDoc(doc(u2, 'studyNotes', 'n1'), { title: 'Tampered' }));

    await assertSucceeds(setDoc(doc(u1, 'portfolios', 'pf1'), { ownerUid: 'u1', title: 'My Portfolio' }));
    await assertFails(getDoc(doc(u2, 'portfolios', 'pf1')));
    await assertFails(setDoc(doc(u2, 'portfolios', 'pf2'), { ownerUid: 'u1', title: 'Spoofed' }));
  });

  it('allows admin to read/delete user docs while blocking student deletes', async () => {
    const u1 = userDb('u1');
    const admin = adminDb();

    await assertSucceeds(setDoc(doc(u1, 'users', 'u1'), { role: 'student' }));
    await assertFails(deleteDoc(doc(u1, 'users', 'u1')));
    await assertSucceeds(getDoc(doc(admin, 'users', 'u1')));
    await assertSucceeds(deleteDoc(doc(admin, 'users', 'u1')));
  });

  it('enforces hardened rules on interviewSources, interviewImports, job_matches, published_portfolios, and analytics', async () => {
    const guest = guestDb();
    const u1 = userDb('u1');
    const u2 = userDb('u2');
    const admin = adminDb();

    // 1. interviewSources & interviewImports are admin-only
    await assertSucceeds(setDoc(doc(admin, 'interviewSources', 'src1'), { name: 'Official' }));
    await assertSucceeds(setDoc(doc(admin, 'interviewImports', 'imp1'), { status: 'done' }));
    await assertSucceeds(getDoc(doc(admin, 'interviewSources', 'src1')));
    await assertSucceeds(getDoc(doc(admin, 'interviewImports', 'imp1')));
    await assertFails(getDoc(doc(guest, 'interviewSources', 'src1')));
    await assertFails(getDoc(doc(u1, 'interviewSources', 'src1')));
    await assertFails(getDoc(doc(u1, 'interviewImports', 'imp1')));

    // 2. job_matches blocks cross-user overwrite/reassign
    await assertSucceeds(setDoc(doc(u1, 'job_matches', 'm1'), { uid: 'u1', score: 80 }));
    await assertSucceeds(updateDoc(doc(u1, 'job_matches', 'm1'), { uid: 'u1', score: 85 }));
    await assertFails(updateDoc(doc(u2, 'job_matches', 'm1'), { uid: 'u2', score: 99 }));
    await assertFails(updateDoc(doc(u1, 'job_matches', 'm1'), { uid: 'u2', score: 85 }));
    await assertFails(deleteDoc(doc(u2, 'job_matches', 'm1')));

    // 3. published_portfolios V1 blocks slug hijacking by another user
    await assertSucceeds(setDoc(doc(u1, 'published_portfolios', 'alice'), { userId: 'u1', title: 'Alice' }));
    await assertSucceeds(getDoc(doc(guest, 'published_portfolios', 'alice')));
    await assertSucceeds(updateDoc(doc(u1, 'published_portfolios', 'alice'), { userId: 'u1', title: 'Alice v2' }));
    await assertFails(updateDoc(doc(u2, 'published_portfolios', 'alice'), { userId: 'u2', title: 'Hijacked' }));

    // 4. analytics daily reads restricted to portfolio owner or admin
    await assertSucceeds(setDoc(doc(u1, 'portfolios', 'pf_a'), { ownerUid: 'u1' }));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'analytics', 'pf_a', 'daily', '2026-12-22'), { views: 10 });
    });
    await assertSucceeds(getDoc(doc(u1, 'analytics', 'pf_a', 'daily', '2026-12-22')));
    await assertSucceeds(getDoc(doc(admin, 'analytics', 'pf_a', 'daily', '2026-12-22')));
    await assertFails(getDoc(doc(u2, 'analytics', 'pf_a', 'daily', '2026-12-22')));
    await assertFails(getDoc(doc(guest, 'analytics', 'pf_a', 'daily', '2026-12-22')));
    await assertFails(setDoc(doc(u1, 'analytics', 'pf_a', 'daily', '2026-12-23'), { views: 99 }));
  });
});
