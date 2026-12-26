import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { callGeminiStudy, logStudyActivity, studyRepository } from './studyStudio.service.js';
import { extractJsonBlock, generateStudyCourse } from './studyStudioPhase2.service.js';
import {
  generateTeachingPlan,
  getVideoRendererStatus,
  probeMedia,
  renderWhiteboardVideoFromPlan,
} from './studyWhiteboardEngine.service.js';
import {
  getVideoRendererUrl,
  renderLessonOnRemoteSpace,
  uploadStudyMediaToCloudinary,
} from './cloudMedia.service.js';
import { buildStructuredCurriculum } from './studyVideoCurriculum.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const VIDEO_ROOT = path.resolve(__dirname, '../../storage/study-studio/videos');
fs.mkdirSync(VIDEO_ROOT, { recursive: true });

const MAX_CONCURRENT_RENDERS = 1;
const MAX_RENDER_RETRIES = 2;
const RENDER_JOB_TIMEOUT_MS = 360000;
let activeRenders = 0;
let isDraining = false;
const renderQueue = [];
const MAX_PENDING = 100;
const submissions = new Map();
let runningTask = null;
let lastUser = null;

function checkCapacity() {
  if (renderQueue.length + submissions.size >= MAX_PENDING) {
    throw Object.assign(new Error('Video queue is full. Try again later.'), { statusCode: 429 });
  }
}
const activeJobIds = new Set();
const cancelledJobs = new Set();
const pausedJobs = new Set();

function withTimeout(promise, ms, label = 'Render job timed out') {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(label), { code: 'RENDER_TIMEOUT' })), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

function getQueuePosition(jobId) {
  const idx = renderQueue.findIndex((t) => t.jobId === jobId);
  return idx >= 0 ? idx + 1 : 0;
}

// Queue positions are derived on read, avoiding stale writes over active jobs.
const IN_PROGRESS_STATUSES = new Set([
  'queued',
  'preparing_source',
  'generating_plan',
  'planning_scenes',
  'generating_narration',
  'rendering_animations',
  'composing_video',
  'validating_output',
  'processing',
]);

export async function reconcileStaleVideoJobs(uid, jobs = []) {
  const now = Date.now();
  const reconciled = [];
  let enqueuedAny = false;
  for (const j of jobs) {
    if (j.userId !== uid) continue;
    if (renderQueue.length + submissions.size < MAX_PENDING && IN_PROGRESS_STATUSES.has(j.status) && !activeJobIds.has(j.id)) {
      const updatedMs = new Date(j.updatedAt || j.createdAt || 0).getTime();
      if (now - updatedMs > 15000) {
        const retryCount = Number(j.retryCount || 0);
        const maxRetries = Number(j.maxRetries ?? MAX_RENDER_RETRIES);
        if (retryCount < maxRetries && j.params) {
          // Recover interrupted job back into the persistent FIFO queue
          const recovered = {
            ...j,
            status: 'queued',
            stage: 'queued',
            progress: Math.max(2, Number(j.progress || 2) > 25 ? 20 : 2),
            retryCount: retryCount + 1,
            error: '',
            updatedAt: new Date().toISOString(),
          };
          await studyRepository.saveDoc('studyVideoJobs', j.id, recovered).catch(() => { });
          if (!activeJobIds.has(j.id) && renderQueue.length + submissions.size < MAX_PENDING) {
            activeJobIds.add(j.id);
            renderQueue.push({
              jobId: j.id,
              uid: j.userId || uid,
              lessonId: j.lessonId,
              params: j.params,
              playlistId: j.playlistId || '',
              playlistItemId: j.playlistItemId || '',
            });
            enqueuedAny = true;
          }
          reconciled.push({ ...recovered, queuePosition: getQueuePosition(j.id) });
          continue;
        }
        const patched = {
          ...j,
          status: 'failed',
          stage: 'failed',
          queuePosition: 0,
          error: 'Interrupted by server restart after max retries — click Retry or Dismiss',
          updatedAt: new Date().toISOString(),
        };
        await studyRepository.saveDoc('studyVideoJobs', j.id, patched).catch(() => { });
        reconciled.push(patched);
        continue;
      }
    }
    reconciled.push({
      ...j,
      queuePosition: j.status === 'queued' ? getQueuePosition(j.id) : 0,
    });
  }
  if (enqueuedAny) drainRenderQueue();
  return reconciled;
}

function sanitizeId(raw = '') {
  return String(raw).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}

export function getVideoLessonDir(uid, lessonId) {
  const dir = path.join(VIDEO_ROOT, sanitizeId(uid), sanitizeId(lessonId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const jobWrites = new Map();

async function updateJobAndPlaylist(jobId, patch, playlistSync = null) {
  const persist = () => persistJobUpdate(jobId, patch, playlistSync);
  const write = (jobWrites.get(jobId) || Promise.resolve()).then(persist, persist);
  jobWrites.set(jobId, write);
  try {
    return await write;
  } finally {
    if (jobWrites.get(jobId) === write) jobWrites.delete(jobId);
  }
}

async function persistJobUpdate(jobId, patch, playlistSync) {
  const existing = await studyRepository.getDocById('studyVideoJobs', jobId);
  if (!existing) throw Object.assign(new Error('Job not found'), { statusCode: 404 });
  if ((pausedJobs.has(jobId) || cancelledJobs.has(jobId)) && !['paused', 'cancelled', 'failed'].includes(patch.status)) return existing;
  const next = { ...existing, ...patch, id: jobId, updatedAt: new Date().toISOString() };
  await studyRepository.saveDoc('studyVideoJobs', jobId, next);

  if (playlistSync?.playlistId && playlistSync?.itemId) {
    const pl = await studyRepository.getDocById('studyPlaylists', playlistSync.playlistId);
    if (pl && pl.userId === next.userId) {
      const items = (pl.items || []).map((it) =>
        it.id === playlistSync.itemId ? { ...it, ...playlistSync.itemPatch } : it
      );
      await studyRepository.saveDoc('studyPlaylists', pl.id, { ...pl, items });
    }
  }
  return next;
}

function drainRenderQueue() {
  if (isDraining) return;
  isDraining = true;
  try {
    while (activeRenders < MAX_CONCURRENT_RENDERS && renderQueue.length > 0) {
      const next = renderQueue.findIndex(item => item.uid !== lastUser);
      const [task] = renderQueue.splice(Math.max(0, next), 1);
      if (cancelledJobs.has(task.jobId) || pausedJobs.has(task.jobId)) {
        activeJobIds.delete(task.jobId);
        cancelledJobs.delete(task.jobId);
        pausedJobs.delete(task.jobId);
        continue;
      }
      runningTask = task;
      lastUser = task.uid;
      activeRenders += 1;
      activeJobIds.add(task.jobId);
      const render = executeRenderJob(task);
      withTimeout(render, RENDER_JOB_TIMEOUT_MS, 'Render job exceeded 6 minute timeout')
        .catch(async (err) => {
          if (!cancelledJobs.has(task.jobId) && !pausedJobs.has(task.jobId)) {
            if (err.code === 'RENDER_TIMEOUT') cancelledJobs.add(task.jobId);
            await updateJobAndPlaylist(task.jobId, {
              stage: 'failed',
              status: 'failed',
              queuePosition: 0,
              error: err?.message || 'Render timed out',
            }).catch(() => { });
          }
        })
        .finally(async () => {
          // A timeout does not stop a native renderer. Hold the slot until it exits.
          await Promise.allSettled([render]);
          activeJobIds.delete(task.jobId);
          runningTask = null;
          cancelledJobs.delete(task.jobId);
          pausedJobs.delete(task.jobId);
          activeRenders = Math.max(0, activeRenders - 1);
          drainRenderQueue();
        });
    }
  } finally {
    isDraining = false;
  }
}

async function executeRenderJob(task) {
  const { jobId, uid, lessonId, params, playlistId, playlistItemId } = task;
  const syncPl = (renderStatus, extra = {}) =>
    playlistId && playlistItemId
      ? { playlistId, itemId: playlistItemId, itemPatch: { renderStatus, ...extra } }
      : null;

  try {
    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    await updateJobAndPlaylist(jobId, { stage: 'preparing_source', status: 'processing', progress: 10, startedAt: new Date().toISOString() }, syncPl('planning'));

    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    const existingJob = await studyRepository.getDocById('studyVideoJobs', jobId);
    let plan = existingJob?.cachedPlan || null;
    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    if (!plan) {
      await updateJobAndPlaylist(jobId, { stage: 'generating_plan', progress: 20 }, syncPl('planning'));
      if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
      plan = await generateTeachingPlan(uid, params);
    }

    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    const plannedChapters = (plan.scenes || []).map((s) => s.chapter || s.heading).filter(Boolean);
    await updateJobAndPlaylist(
      jobId,
      { stage: 'planning_scenes', progress: 35, lessonTitle: plan.lessonTitle, chapters: plannedChapters, cachedPlan: plan },
      syncPl('planning')
    );

    const workDir = getVideoLessonDir(uid, lessonId);
    const localRenderer = getVideoRendererStatus();
    const remoteRendererUrl = getVideoRendererUrl();
    const runRender = async () => {
      if (!localRenderer.available && remoteRendererUrl) {
        await updateJobAndPlaylist(jobId, { stage: 'rendering_animations', progress: 55 }, syncPl('rendering'));
        const remoteResult = await renderLessonOnRemoteSpace({
          manifest: {
            lessonTitle: plan.lessonTitle,
            language: params.language || 'English',
            scenes: plan.scenes || [],
          },
          workDir,
          fps: 15,
          width: 854,
          height: 480,
        });
        const media = await probeMedia(remoteResult.mp4Path);
        return { ...remoteResult, media, timedScenes: plan.scenes || [] };
      }
      return renderWhiteboardVideoFromPlan({
        workDir,
        plan,
        voiceId: params.voiceId || 'gemini:Kore',
        renderPreset: params.renderPreset,
        onStage: async (stage, progress) => {
          if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) throw new Error('Job cancelled by user');
          const mapped =
            stage === 'generating_narration'
              ? 'narrating'
              : stage === 'validating_output'
                ? 'validating'
                : 'rendering';
          await updateJobAndPlaylist(jobId, { stage, progress }, syncPl(mapped));
        },
      });
    };

    let rendered;
    try {
      rendered = await runRender();
    } catch (renderErr) {
      if (pausedJobs.has(jobId) || cancelledJobs.has(jobId) || /cancelled/i.test(String(renderErr?.message || ''))) throw renderErr;
      // 1x automatic retry reusing cachedPlan and any valid .wav segments
      rendered = await runRender();
    }

    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    const file = await fs.promises.stat(rendered.mp4Path);
    if (!file.isFile() || !file.size || !rendered.media?.hasAudio || !rendered.media.hasVideo || !(rendered.media.durationSec > 0)) {
      throw new Error('Renderer returned an empty or invalid video');
    }

    // Best-effort Cloudinary upload for persistent playback across restarts
    let cloudMedia = null;
    try {
      cloudMedia = await uploadStudyMediaToCloudinary({
        mp4Path: rendered.mp4Path,
        thumbPath: rendered.thumbPath,
        lessonId,
        uid,
      });
    } catch {
      cloudMedia = null;
    }

    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    // Store sanitized lesson record (never expose absolute local path in public DTO)
    const lessonRecord = await studyRepository.saveDoc('studyVideoLessons', lessonId, {
      userId: uid,
      title: plan.lessonTitle,
      topic: String(params.customConcept || params.topic || plan.lessonTitle || '').trim(),
      rootTopic: String(params.rootTopic || params.topic || plan.lessonTitle || '').trim(),
      generationSessionId: String(params.generationSessionId || ''),
      topicId: String(params.topicId || ''),
      courseId: params.courseId || '',
      chapterId: params.chapterId || '',
      chapterTitle: params.chapterTitle || 'Whiteboard Lesson',
      documentId: plan.documentId || params.documentId || '',
      workspaceId: plan.workspaceId || params.workspaceId || '',
      level: params.level || 'Intermediate',
      language: params.language || 'English',
      style: params.style || 'Step-by-Step',
      isSubVideo: Boolean(params.isSubVideo),
      parentLessonId: params.parentLessonId || '',
      voiceUsed: rendered.voiceUsed,
      objectives: plan.objectives,
      introduction: plan.introduction,
      prerequisites: plan.prerequisites,
      definitions: plan.definitions,
      commonMistakes: plan.commonMistakes,
      recap: plan.recap,
      suggestedQuizQuestions: plan.suggestedQuizQuestions,
      sourcePages: plan.sourcePages,
      documentGrounded: plan.documentGrounded,
      scenes: rendered.timedScenes,
      durationSec: rendered.media.durationSec,
      resolution: `${rendered.media.width}x${rendered.media.height}`,
      fps: rendered.fps,
      renderPreset: rendered.renderPreset,
      resumedSegments: rendered.resumedSegments || 0,
      renderDurationMs: rendered.renderDurationMs,
      hasAudio: rendered.media.hasAudio,
      hasVideo: rendered.media.hasVideo,
      playable: true,
      status: 'ready',
      lastPositionSec: 0,
      completed: false,
      _internalMp4: rendered.mp4Path,
      _internalThumb: rendered.thumbPath,
      _internalVtt: rendered.vttPath,
      cloudinaryVideoUrl: cloudMedia?.videoUrl || null,
      cloudinaryThumbUrl: cloudMedia?.thumbUrl || null,
      cloudinaryVideoPublicId: cloudMedia?.videoPublicId || null,
      createdAt: new Date().toISOString(),
    });

    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    await updateJobAndPlaylist(
      jobId,
      {
        stage: 'ready',
        status: 'ready',
        progress: 100,
        durationSec: rendered.media.durationSec,
        resolution: `${rendered.media.width}x${rendered.media.height}`,
        lessonId,
      },
      syncPl('ready', {
        playable: true,
        videoLessonId: lessonId,
        durationSec: rendered.media.durationSec,
        sourcePages: plan.sourcePages,
      })
    );

    await logStudyActivity(uid, {
      type: 'whiteboard_video_ready',
      lessonId,
      courseId: params.courseId || '',
      documentId: plan.documentId || '',
      title: `Rendered whiteboard lesson: ${lessonRecord.title}`,
    });
  } catch (err) {
    if (cancelledJobs.has(jobId) || pausedJobs.has(jobId)) return;
    const status = 'failed';
    await updateJobAndPlaylist(
      jobId,
      { stage: status, status, error: err?.message || 'Render failed' },
      syncPl(status, { playable: false })
    );
  }
}

export async function enqueueWhiteboardVideo(uid, params = {}, playlistMeta = null) {
  const lessonId = params.lessonId || `vls_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const pending = submissions.get(lessonId);
  if (pending) {
    if (pending.uid !== uid) throw Object.assign(new Error('Lesson unavailable'), { statusCode: 403 });
    return { ...await pending.promise, deduplicated: true };
  }
  const current = [runningTask, ...renderQueue].find(t => t?.lessonId === lessonId);
  if (current) {
    if (current.uid !== uid) throw Object.assign(new Error('Lesson unavailable'), { statusCode: 403 });
    const job = await studyRepository.getDocById('studyVideoJobs', current.jobId);
    if (!job || job.userId !== uid) throw Object.assign(new Error('Job unavailable'), { statusCode: 409 });
    return { ...job, queuePosition: getQueuePosition(current.jobId), deduplicated: true };
  }
  checkCapacity();
  const promise = submitVideo(uid, lessonId, params, playlistMeta);
  submissions.set(lessonId, { uid, promise });
  try {
    return await promise;
  } finally {
    submissions.delete(lessonId);
  }
}

async function submitVideo(uid, lessonId, params, playlistMeta) {
  if (params.lessonId) {
    const existing = await studyRepository.getDocById('studyVideoLessons', lessonId);
    if (existing && existing.userId !== uid) throw Object.assign(new Error('Lesson unavailable'), { statusCode: 403 });
  }
  const jobId = `vjob_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const queuePosition = renderQueue.length + 1;

  const pItemId = playlistMeta?.playlistItemId || playlistMeta?.itemId || '';
  const job = await studyRepository.saveDoc('studyVideoJobs', jobId, {
    userId: uid,
    lessonId,
    courseId: params.courseId || '',
    chapterId: params.chapterId || '',
    documentId: params.documentId || '',
    lessonTitle: params.customConcept || params.topic || 'Whiteboard Lesson',
    rootTopic: params.rootTopic || params.topic || '',
    generationSessionId: params.generationSessionId || '',
    topicId: params.topicId || '',
    language: params.language || 'English',
    order: Number(params.order ?? 0),
    stage: 'queued',
    status: 'queued',
    progress: 2,
    queuePosition,
    retryCount: 0,
    maxRetries: MAX_RENDER_RETRIES,
    params,
    playlistId: playlistMeta?.playlistId || '',
    playlistItemId: pItemId,
    createdAt: new Date().toISOString(),
  });

  if (playlistMeta?.playlistId && pItemId) {
    await updateJobAndPlaylist(jobId, {}, {
      playlistId: playlistMeta.playlistId,
      itemId: pItemId,
      itemPatch: { renderStatus: 'queued', jobId, videoLessonId: lessonId },
    });
  }

  activeJobIds.add(jobId);
  renderQueue.push({
    jobId,
    uid,
    lessonId,
    params,
    playlistId: playlistMeta?.playlistId || '',
    playlistItemId: playlistMeta?.playlistItemId || '',
  });
  drainRenderQueue();
  return job;
}

/**
 * Enqueue a topic as 3 fast, focused sub-videos so Part 1 is ready in ~20s
 * and Parts 2 & 3 auto-generate right behind it in Lesson Playlist:
 *   1) Concept & Definition
 *   2) Interactive Diagram & Step-by-Step Working
 *   3) Real-World Example, Shortcut & Practice
 */
async function decomposeTopicIntoCurriculum({ topic = '', level = 'Intermediate', language = 'English' }) {
  const baseTopic = String(topic || '').trim() || 'Core Concept';
  try {
    const raw = await callGeminiStudy(
      [
        `Decompose an academic topic into a structured video-lesson curriculum in ${language} (level: ${level}).`,
        `Include: 1 overview lesson, plus 2 logical chapters containing subtopics and optional nestedSubtopics.`,
        `Keep total subtopics (including nested) between 2 and 4 so lessons stay focused and sequential.`,
        `Return ONLY JSON: {"overview":{"title":"...","summary":"..."},"chapters":[{"title":"Chapter 1: ...","subtopics":[{"title":"...","nestedSubtopics":["..."]}]}]}`,
      ].join('\n'),
      `Topic: ${baseTopic}`,
      1100
    );
    const parsed = extractJsonBlock(raw, false);
    if (parsed?.overview?.title && Array.isArray(parsed?.chapters) && parsed.chapters.length > 0) {
      return parsed;
    }
  } catch {
    // Fall back to deterministic 3-part decomposition
  }
  return {
    overview: { title: `${baseTopic} — Overview & Core Intuition`, summary: `Big-picture overview of ${baseTopic}.` },
    chapters: [
      {
        title: 'Chapter 1: Foundations & Working',
        subtopics: [
          { title: `${baseTopic} — Step-by-Step Mechanism`, nestedSubtopics: [`${baseTopic} — Visual Diagram & Key Rules`] },
        ],
      },
      {
        title: 'Chapter 2: Applications & Practice',
        subtopics: [{ title: `${baseTopic} — Worked Examples & Edge Cases`, nestedSubtopics: [] }],
      },
    ],
  };
}

export async function enqueueTopicWithSubVideo(uid, params = {}, playlistMeta = null) {
  if (params.autoSubVideo === false || params.isSubVideo || params.singleLesson === true) {
    const singleJob = await enqueueWhiteboardVideo(uid, params, playlistMeta);
    return { mainJob: singleJob, subJob: null, jobs: [singleJob], playlist: null };
  }

  const baseTopic = String(params.customConcept || params.topic || '').trim() || 'Core Concept';
  const normTopic = baseTopic.toLowerCase().replace(/[^\u0900-\u097fa-z0-9]+/g, ' ').trim();
  const lang = String(params.language || 'English');

  // Prevent duplicate active jobs for the same topic + language
  const existingJobs = await studyRepository.listUserDocs('studyVideoJobs', uid);
  const matchingActive = existingJobs.filter(
    (j) =>
      IN_PROGRESS_STATUSES.has(j.status) &&
      String(j.language || 'English') === lang &&
      String(j.rootTopic || j.lessonTitle || '').toLowerCase().replace(/[^\u0900-\u097fa-z0-9]+/g, ' ').trim() === normTopic
  );
  if (matchingActive.length > 0) {
    const ordered = [...matchingActive].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
    const existingPl = ordered[0]?.playlistId ? await studyRepository.getDocById('studyPlaylists', ordered[0].playlistId) : null;
    return { mainJob: ordered[0], subJob: ordered[1] || null, jobs: ordered, playlist: existingPl, deduplicated: true };
  }

  const curriculum = await decomposeTopicIntoCurriculum({
    topic: baseTopic,
    level: params.level || 'Intermediate',
    language: lang,
  });

  const plannedLessons = [];
  plannedLessons.push({
    lessonId: `vls_${Date.now()}_0_${Math.random().toString(36).slice(2, 6)}`,
    title: String(curriculum.overview?.title || `${baseTopic} — Overview`).trim(),
    chapterTitle: 'Overview',
    parentSubtopic: '',
    depth: 0,
    order: 0,
    subVideoRole: 'overview',
    isSubVideo: false,
  });

  let orderIdx = 1;
  for (const ch of curriculum.chapters || []) {
    const chTitle = String(ch?.title || `Chapter ${orderIdx}`).trim();
    for (const st of ch?.subtopics || []) {
      if (plannedLessons.length >= 5) break;
      const stTitle = String(st?.title || '').trim();
      if (!stTitle) continue;
      plannedLessons.push({
        lessonId: `vls_${Date.now()}_${orderIdx}_${Math.random().toString(36).slice(2, 6)}`,
        title: stTitle,
        chapterTitle: chTitle,
        parentSubtopic: '',
        depth: 1,
        order: orderIdx++,
        subVideoRole: 'subtopic',
        isSubVideo: true,
      });
      for (const nested of st?.nestedSubtopics || []) {
        if (plannedLessons.length >= 5) break;
        const nTitle = String(nested || '').trim();
        if (!nTitle) continue;
        plannedLessons.push({
          lessonId: `vls_${Date.now()}_${orderIdx}_${Math.random().toString(36).slice(2, 6)}`,
          title: nTitle,
          chapterTitle: chTitle,
          parentSubtopic: stTitle,
          depth: 2,
          order: orderIdx++,
          subVideoRole: 'nested_subtopic',
          isSubVideo: true,
        });
      }
    }
    if (plannedLessons.length >= 5) break;
  }

  const playlistId = `pl_topic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const playlistItems = plannedLessons.map((l) => ({
    id: `vitem_${l.lessonId}`,
    lessonId: l.lessonId,
    title: l.title,
    chapterTitle: l.chapterTitle,
    parentSubtopic: l.parentSubtopic,
    depth: l.depth,
    order: l.order,
    type: l.depth === 0 ? 'overview' : 'lesson',
    renderStatus: 'queued',
    playable: false,
  }));

  const generationSessionId = String(params.generationSessionId || `gs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const topicId = `top_${normTopic.replace(/\s+/g, '_').slice(0, 40) || 'topic'}`;
  const structuredCurriculum = buildStructuredCurriculum({
    generationSessionId,
    baseTopic,
    plannedLessons,
    level: params.level || 'Intermediate',
  });

  const playlist = await studyRepository.saveDoc('studyPlaylists', playlistId, {
    id: playlistId,
    userId: uid,
    type: 'ai_topic_series',
    generationSessionId,
    topicId,
    title: baseTopic,
    topic: baseTopic,
    language: lang,
    curriculum: structuredCurriculum,
    items: playlistItems,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const overviewLessonId = plannedLessons[0].lessonId;
  const jobs = [];
  for (let i = 0; i < plannedLessons.length; i++) {
    const l = plannedLessons[i];
    const jobParams = {
      ...params,
      generationSessionId,
      topicId,
      curriculumEntry: structuredCurriculum.entries[i] || null,
      lessonId: l.lessonId,
      topic: l.title,
      rootTopic: baseTopic,
      order: l.order,
      parentLessonId: l.isSubVideo ? overviewLessonId : '',
      isSubVideo: l.isSubVideo,
      subVideoRole: l.subVideoRole,
      autoSubVideo: false,
    };
    const j = await enqueueWhiteboardVideo(uid, jobParams, playlistMeta || { playlistId, itemId: `vitem_${l.lessonId}` });
    jobs.push(j);
  }

  return { mainJob: jobs[0], subJob: jobs[1] || null, jobs, playlist, generationSessionId, topicId };
}

export async function generateVideoCourseBatch(uid, opts = {}) {
  const {
    documentId = '',
    courseId = '',
    chapterId = '',
    scope = 'complete', // 'overview' | 'chapter' | 'complete'
    level = 'Intermediate',
    language = 'English',
    style = 'Step-by-Step',
    voiceId = 'gemini:Kore',
    confirmRegenerate = false,
  } = opts;

  let course = null;
  if (courseId) {
    course = await studyRepository.getDocById('studyCourses', courseId);
    if (!course || course.userId !== uid) throw Object.assign(new Error('Course not found'), { statusCode: 404 });
  } else if (documentId) {
    course = await generateStudyCourse(uid, { documentId, targetLevel: level });
  } else {
    throw Object.assign(new Error('Provide courseId or documentId'), { statusCode: 400 });
  }

  const playlistId = `pl_ai_${course.id}`;
  const existingPl = await studyRepository.getDocById('studyPlaylists', playlistId);
  const existingItemsByLesson = new Map(
    (existingPl?.items || []).map((i) => [i.lessonId || i.id, i])
  );

  const items = [];
  const jobs = [];

  const overviewKey = `overview_${course.id}`;
  const prevOverview = existingItemsByLesson.get(overviewKey);
  const overviewItem = prevOverview || {
    id: `vitem_${overviewKey}`,
    type: 'overview',
    chapterTitle: 'Course Overview',
    lessonId: overviewKey,
    title: `${course.title} — Course Overview`,
    summary: course.overview || '',
    estimatedMinutes: 3,
    sourcePages: [],
    renderStatus: 'queued',
    playable: false,
    completed: false,
  };
  items.push(overviewItem);

  const targetChapters = chapterId
    ? (course.chapters || []).filter((c) => c.id === chapterId)
    : course.chapters || [];

  for (const ch of targetChapters) {
    for (const ls of ch.lessons || []) {
      const prev = existingItemsByLesson.get(ls.id);
      items.push(
        prev || {
          id: `vitem_${ls.id}`,
          type: 'lesson',
          chapterId: ch.id,
          chapterTitle: ch.title,
          lessonId: ls.id,
          title: ls.title,
          summary: ls.summary || '',
          estimatedMinutes: ls.estimatedMinutes || 5,
          sourcePages: ls.sourcePages || [],
          renderStatus: 'queued',
          playable: false,
          completed: Boolean(ls.completed),
        }
      );
    }
  }

  const playlist = await studyRepository.saveDoc('studyPlaylists', playlistId, {
    userId: uid,
    type: 'ai_video',
    courseId: course.id,
    title: `${course.title} — AI Video Course`,
    documentId: course.documentId || '',
    items,
    createdAt: existingPl?.createdAt || new Date().toISOString(),
  });

  // Queue jobs according to scope, never overwriting ready videos unless confirmRegenerate=true
  for (const it of items) {
    if (scope === 'overview' && it.type !== 'overview') continue;
    if (it.playable && it.renderStatus === 'ready' && !confirmRegenerate) continue;
    const job = await enqueueWhiteboardVideo(
      uid,
      {
        documentId: course.documentId || '',
        courseId: course.id,
        chapterId: it.chapterId || '',
        chapterTitle: it.chapterTitle,
        topic: it.title,
        level,
        language,
        style,
        voiceId,
        renderPreset: opts.renderPreset || 'balanced',
        targetDuration: '3',
      },
      { playlistId: playlist.id, playlistItemId: it.id }
    );
    jobs.push(job);
  }

  return { course, playlist, jobs };
}

export async function controlVideoJob(uid, jobId, action) {
  const job = await studyRepository.getDocById('studyVideoJobs', jobId);
  if (!job) throw Object.assign(new Error('Job not found'), { statusCode: 404 });
  if (job.userId !== uid) throw Object.assign(new Error('Forbidden'), { statusCode: 403 });

  if (action === 'cancel') {
    if (activeJobIds.has(jobId)) cancelledJobs.add(jobId);
    return updateJobAndPlaylist(
      jobId,
      { status: 'cancelled', stage: 'cancelled' },
      job.playlistId ? { playlistId: job.playlistId, itemId: job.playlistItemId, itemPatch: { renderStatus: 'cancelled' } } : null
    );
  }
  if (action === 'pause') {
    if (activeJobIds.has(jobId)) pausedJobs.add(jobId);
    return updateJobAndPlaylist(jobId, { status: 'paused', stage: 'paused' });
  }
  if (action === 'retry' || action === 'resume') {
    if (runningTask?.jobId === jobId) {
      if (pausedJobs.has(jobId) || cancelledJobs.has(jobId)) {
        throw Object.assign(new Error('Render is stopping. Try again shortly.'), { statusCode: 409 });
      }
      return job;
    }
    const queued = renderQueue.findIndex(t => t.jobId === jobId);
    if (queued >= 0 && !pausedJobs.has(jobId) && !cancelledJobs.has(jobId)) return job;
    if (queued < 0) checkCapacity();
    if (queued >= 0) renderQueue.splice(queued, 1);
    cancelledJobs.delete(jobId);
    pausedJobs.delete(jobId);
    const updated = await updateJobAndPlaylist(jobId, { status: 'queued', stage: 'queued', progress: 5, error: '' });
    if (runningTask?.jobId === jobId || renderQueue.some(t => t.jobId === jobId)) return updated;
    checkCapacity();
    activeJobIds.add(jobId);
    renderQueue.push({
      jobId,
      uid,
      lessonId: job.lessonId,
      params: job.params || { topic: job.lessonTitle },
      playlistId: job.playlistId || '',
      playlistItemId: job.playlistItemId || '',
    });
    drainRenderQueue();
    return updated;
  }
  if (action === 'dismiss') {
    if (activeJobIds.has(jobId)) cancelledJobs.add(jobId);
    await jobWrites.get(jobId);
    await studyRepository.deleteDocById('studyVideoJobs', jobId);
    return { id: jobId, dismissed: true };
  }
  throw Object.assign(new Error('Unsupported job action'), { statusCode: 400 });
}

export function sanitizeVideoLessonDto(lesson) {
  if (!lesson) return null;
  const { _internalMp4, _internalThumb, _internalVtt, cloudinaryVideoPublicId, ...safe } = lesson;
  return {
    ...safe,
    streamUrl: safe.playable ? (safe.cloudinaryVideoUrl || `/api/v1/study/videos/${safe.id}/stream`) : null,
    downloadUrl: safe.playable ? (safe.cloudinaryVideoUrl || `/api/v1/study/videos/${safe.id}/download`) : null,
    thumbnailUrl: safe.playable ? (safe.cloudinaryThumbUrl || `/api/v1/study/videos/${safe.id}/thumbnail`) : null,
    captionsUrl: safe.playable ? `/api/v1/study/videos/${safe.id}/captions` : null,
  };
}
