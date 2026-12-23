import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let _cloudinaryConfigured = false;

function ensureCloudinary() {
  if (_cloudinaryConfigured) return true;
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return false;
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  _cloudinaryConfigured = true;
  return true;
}

export function isCloudinaryConfigured() {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

export function getVideoRendererUrl() {
  return String(process.env.VIDEO_RENDERER_URL || env.VIDEO_RENDERER_URL || '').trim().replace(/\/$/, '');
}

export function getRemoteWav2LipUrl() {
  return String(
    process.env.LIVETALKING_REMOTE_URL ||
      env.LIVETALKING_REMOTE_URL ||
      process.env.LIVETALKING_URL ||
      env.LIVETALKING_URL ||
      ''
  )
    .trim()
    .replace(/\/$/, '');
}

/**
 * Uploads a rendered study lesson MP4 and optional PNG thumbnail to Cloudinary.
 * Credentials remain strictly server-side. Uses a hashed folder key so no raw UID/PII
 * appears in public asset paths.
 */
export async function uploadStudyMediaToCloudinary({ mp4Path, thumbPath, lessonId, uid }) {
  if (!ensureCloudinary()) {
    return null;
  }
  const ownerHash = crypto.createHash('sha256').update(String(uid || 'anon')).digest('hex').slice(0, 12);
  const safeLesson = String(lessonId || `v_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const folder = `skillverse/study-videos/${ownerHash}`;

  const result = { videoUrl: null, thumbUrl: null, videoPublicId: null, thumbPublicId: null };

  if (mp4Path && fs.existsSync(mp4Path)) {
    const up = await cloudinary.uploader.upload(mp4Path, {
      resource_type: 'video',
      folder,
      public_id: safeLesson,
      overwrite: true,
      timeout: 120000,
    });
    result.videoUrl = up.secure_url || up.url || null;
    result.videoPublicId = up.public_id || null;
  }

  if (thumbPath && fs.existsSync(thumbPath)) {
    try {
      const upThumb = await cloudinary.uploader.upload(thumbPath, {
        resource_type: 'image',
        folder,
        public_id: `${safeLesson}_thumb`,
        overwrite: true,
        timeout: 60000,
      });
      result.thumbUrl = upThumb.secure_url || upThumb.url || null;
      result.thumbPublicId = upThumb.public_id || null;
    } catch (err) {
      logger.warn({ err: err?.message, lessonId }, '[Cloudinary] Thumbnail upload failed');
    }
  }

  return result;
}

/**
 * Parses the last `data:` JSON payload from a Gradio SSE response body.
 */
function parseGradioSseResult(sseText = '') {
  let lastEvent = '';
  let lastData = null;
  for (const line of String(sseText || '').split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      lastEvent = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      const raw = line.slice(5).trim();
      if (raw && raw !== 'null') {
        try {
          lastData = JSON.parse(raw);
        } catch {
          // ignore non-JSON heartbeat lines
        }
      }
    }
  }
  if (lastEvent === 'error') {
    throw new Error(typeof lastData === 'string' ? lastData : JSON.stringify(lastData || 'Remote Gradio error'));
  }
  return lastData;
}

async function downloadFile(url, destPath, timeoutMs = 120000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Download failed (${res.status}) for ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, buf);
    return buf.length;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Invokes the remote Gradio Study Video Renderer Space via `/gradio_api/call/render_lesson`.
 */
export async function renderLessonOnRemoteSpace({
  manifest,
  workDir,
  fps = 15,
  width = 854,
  height = 480,
  timeoutMs = 240000,
}) {
  const baseUrl = getVideoRendererUrl();
  if (!baseUrl) {
    throw new Error('VIDEO_RENDERER_URL is not configured');
  }
  const apiKey = String(process.env.VIDEO_RENDERER_API_KEY || env.VIDEO_RENDERER_API_KEY || '').trim();
  const callUrl = `${baseUrl}/gradio_api/call/render_lesson`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const startRes = await fetch(callUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [JSON.stringify(manifest), fps, width, height, apiKey],
      }),
      signal: controller.signal,
    });
    if (!startRes.ok) {
      throw new Error(`Remote renderer enqueue failed (${startRes.status})`);
    }
    const startJson = await startRes.json();
    const eventId = startJson?.event_id;
    if (!eventId) {
      throw new Error('Remote renderer did not return an event_id');
    }

    const sseRes = await fetch(`${callUrl}/${encodeURIComponent(eventId)}`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!sseRes.ok) {
      throw new Error(`Remote renderer stream failed (${sseRes.status})`);
    }
    const sseText = await sseRes.text();
    const outputs = parseGradioSseResult(sseText);
    if (!Array.isArray(outputs) || outputs.length < 2) {
      throw new Error('Remote renderer returned unexpected output payload');
    }

    const mp4Info = outputs[0];
    const thumbInfo = outputs[1];
    const metaRaw = outputs[2];
    const meta = typeof metaRaw === 'string' ? JSON.parse(metaRaw || '{}') : (metaRaw || {});

    const resolveGradioFileUrl = (info) => {
      if (!info) return null;
      if (typeof info === 'string') return info.startsWith('http') ? info : `${baseUrl}/gradio_api/file=${info}`;
      if (info.url) return info.url;
      if (info.video?.url) return info.video.url;
      if (info.path) return `${baseUrl}/gradio_api/file=${info.path}`;
      if (info.video?.path) return `${baseUrl}/gradio_api/file=${info.video.path}`;
      return null;
    };

    const mp4Url = resolveGradioFileUrl(mp4Info);
    if (!mp4Url) throw new Error('Remote renderer did not return an MP4 URL');
    const thumbUrl = resolveGradioFileUrl(thumbInfo);

    fs.mkdirSync(workDir, { recursive: true });
    const mp4Path = path.join(workDir, 'lesson.mp4');
    const thumbPath = path.join(workDir, 'thumbnail.png');

    await downloadFile(mp4Url, mp4Path, 120000);
    if (thumbUrl) {
      await downloadFile(thumbUrl, thumbPath, 60000).catch(() => {});
    }

    return {
      mp4Path,
      thumbPath: fs.existsSync(thumbPath) ? thumbPath : '',
      vttPath: '',
      voiceUsed: Array.isArray(meta.voicesUsed) ? meta.voicesUsed.join(', ') : 'piper-remote',
      fps: meta.fps || fps,
      renderPreset: 'remote-hf-cpu',
      resumedSegments: 0,
      renderDurationMs: Math.round((meta.renderSec || 0) * 1000),
      media: {
        durationSec: Number(meta.durationSec || 0),
        width,
        height,
        hasAudio: true,
        hasVideo: true,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeGradioSpaceHealth(baseUrl, timeoutMs = 6000) {
  const clean = String(baseUrl || '').trim().replace(/\/$/, '');
  if (!clean) return { configured: false, reachable: false };
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${clean}/gradio_api/info`, { method: 'GET', signal: controller.signal });
    return {
      configured: true,
      url: clean,
      reachable: res.ok,
      statusCode: res.status,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    return {
      configured: true,
      url: clean,
      reachable: false,
      latencyMs: Date.now() - t0,
      error: err.name === 'AbortError' ? 'timeout' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}
