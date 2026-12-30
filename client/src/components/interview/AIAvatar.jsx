import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, Sparkles, WifiOff, Maximize2, Minimize2 } from 'lucide-react';
import { getInterviewerPersona } from '../../data/interviewerPersonas';
import mouthTracks from '../../data/interviewerMouthTracks.json';
import { sampleVisemeAtTime } from '../../utils/wordLipSync';

// Cache small native-size lip patches once per portrait. Keep the original skin
// and nose visible around the moving lips, including during quiet consonants.
function prepareMouth(meta, image) {
  const w = 144, h = 108;
  const keys = Object.keys(meta.visemes).filter(key => !/^(BLINK|BROW)/.test(key));
  const strip = document.createElement('canvas');
  strip.width = w;
  strip.height = h * keys.length;
  const ctx = strip.getContext('2d', { willReadFrequently: true });
  if (!ctx || !keys.includes('REST') || !keys.includes('AA')) return null;
  const poses = {};
  keys.forEach((key, i) => {
    const tile = meta.visemes[key];
    poses[key] = i * h;
    ctx.drawImage(image, tile.col * meta.tileWidth + 330, tile.row * meta.tileHeight + 126,
      108, 81, 0, poses[key], w, h);
  });

  // Locate the mouth center using full RGB difference between closed and open poses.
  const pixels = ctx.getImageData(0, 0, w, strip.height);
  const src = pixels.data.slice();
  let weight = 0, cx = 0, cy = 0;
  for (let i = 0; i < w * h; i++) {
    const a = 4 * (poses.AA * w + i);
    const r = 4 * (poses.REST * w + i);
    const delta = Math.abs(src[a] - src[r]) + Math.abs(src[a + 1] - src[r + 1]) + Math.abs(src[a + 2] - src[r + 2]);
    const diff = Math.max(0, delta - 48);
    cx += (i % w) * diff;
    cy += Math.floor(i / w) * diff;
    weight += diff;
  }
  if (!weight) return null;
  cx = Math.max(w * 0.25, Math.min(w * 0.75, cx / weight));
  cy = Math.max(h * 0.25, Math.min(h * 0.75, cy / weight));

  // Feather the ellipse generously so wide vowels/smiles aren't clipped, while keeping skin seamless.
  for (let y = 0; y < strip.height; y++) {
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x);
      const dy = (y % h) - cy;
      const radius = ((x - cx) / 58) ** 2 + (dy / (dy < 0 ? 24 : 36)) ** 2;
      pixels.data[i + 3] = Math.max(0, Math.min(255, 255 * (1 - radius) / 0.58));
      if (!pixels.data[i + 3] || x < 2 || x >= w - 2 || y % h < 2 || y % h >= h - 2) continue;
      for (let j = i; j < i + 3; j++) {
        const mean = (src[j - 8] + src[j + 8] + src[j - 8 * w] + src[j + 8 * w]) / 4;
        pixels.data[j] += Math.max(-14, Math.min(14, (src[j] - mean) * 1.15));
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return { strip, poses, w, h };
}



/**
 * SkillVerse AI — Live AI Interviewer Video & Avatar Panel
 *
 * Displays the 16:9 photorealistic portrait of Alex Morgan or Sophia Bennett,
 * playing audio-synchronized MuseTalk lip-sync video when available, or a
 * clearly labeled voice-only fallback when GPU rendering is offline.
 */
export const AIAvatar = React.memo(({
  state = 'idle', // 'idle' | 'greeting' | 'speaking' | 'listening' | 'thinking' | 'closing' | 'reconnecting'
  personaId = 'ananya-deshmukh',
  interviewerName,
  videoUrl = null,
  avatarMode = 'voice-only', // 'musetalk' | 'voice-only'
  isSpeakerMuted = false,
  isAudioPlaying = false,
  speechLevel = 0,
  activeViseme = 'REST',
  visemeHeadCue = null,
  lipSyncRef = null,
  isStageFullscreen = false,
  onToggleStageFullscreen = null,
  containerClassName = '',
  needsAudioResume = false,
  onResumeAudio,
  resumePlayNonce = 0,
  onVideoEnded,
  onVideoError,
  webrtcStream = null,
  webrtcMeta = null,
  muteWebrtcAudio = false,
  isAudioOwner = true,
  instanceId = 'stage',
}) => {
  const persona = getInterviewerPersona(personaId);
  const avatarKey = persona?.museTalkAvatarId || persona?.id || 'ananya-deshmukh';
  const displayName = interviewerName || persona?.name || 'Ananya Deshmukh';
  const displayTitle = persona?.title || 'Principal Technical & Systems Interviewer';
  const avatarImage = persona?.avatarUrl || '/avatars/ananya-deshmukh.jpg';
  const idleVideoUrl = persona?.id ? `/avatars/previews/${persona.id}_idle.mp4` : null;
  const talkingPreviewUrl = persona?.id ? `/avatars/previews/${persona.id}.mp4` : null;
  const [playingIdle, setPlayingIdle] = useState(null);
  const [idleFailed, setIdleFailed] = useState(false);
  const [playingTalkingPreview, setPlayingTalkingPreview] = useState(null);
  const [talkingPreviewFailed, setTalkingPreviewFailed] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isWebrtcPlaying, setIsWebrtcPlaying] = useState(false);
  const [visemeAtlas, setVisemeAtlas] = useState(null); // { meta, img }

  const shouldMuteOutput = Boolean(isSpeakerMuted || muteWebrtcAudio || !isAudioOwner);
  const clampedLevel = Math.max(0, Math.min(1, Number(speechLevel) || 0));

  const videoRef = useRef(null);
  const webrtcVideoRef = useRef(null);
  const idleVideoRef = useRef(null);
  const talkingPreviewRef = useRef(null);
  const portraitRef = useRef(null);
  const visemeCanvasRef = useRef(null);
  const headStageRef = useRef(null);
  const lastDrawnTileRef = useRef('');
  const blinkStateRef = useRef(false);
  const latestPropsRef = useRef({ activeViseme, clampedLevel, visemeHeadCue });
  latestPropsRef.current = { activeViseme, clampedLevel, visemeHeadCue };
  const onVideoErrorRef = useRef(onVideoError);
  onVideoErrorRef.current = onVideoError;

  useEffect(() => {
    const el = webrtcVideoRef.current;
    if (!el) {
      setIsWebrtcPlaying(false);
      return undefined;
    }
    if (el.srcObject !== webrtcStream) el.srcObject = webrtcStream;
    el.muted = shouldMuteOutput;
    el.play().catch(() => { });

    let cancelled = false;
    let cbId = null;
    // A connected track can stop presenting frames without firing pause.
    let lastFrame = 0;
    let healthy = false;
    const track = webrtcStream.getVideoTracks()[0];
    const markHealthy = value => {
      if (healthy === value || cancelled) return;
      healthy = value;
      setIsWebrtcPlaying(value);
    };
    setIsWebrtcPlaying(false);
    const monitor = setInterval(() => {
      const live = track?.readyState === 'live' && !track.muted && !el.paused;
      const fresh = el.requestVideoFrameCallback
        ? lastFrame > 0 && performance.now() - lastFrame < 800
        : el.readyState >= 3;
      markHealthy(Boolean(live && fresh));
    }, 250);
    let frameCount = 0;
    let windowStart = performance.now();
    const trackFrames = (now, meta) => {
      if (cancelled) return;
      lastFrame = now;
      markHealthy(!el.paused && !track?.muted && track?.readyState === 'live');
      frameCount += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 2000) {
        const measuredFps = Number(((frameCount * 1000) / elapsed).toFixed(1));
        const videoTrackId = webrtcStream?.getVideoTracks?.()[0]?.id || null;
        const audioTrackId = webrtcStream?.getAudioTracks?.()[0]?.id || null;
        console.info('[AIAvatarFrameProof]', {
          instanceId,
          visible: isAudioOwner,
          personaId: persona?.id,
          avatarKey,
          resolvedAvatarId: webrtcMeta?.avatar || null,
          backend: webrtcMeta?.backend || 'unknown',
          engine: webrtcMeta?.engine || 'unknown',
          sessionid: webrtcMeta?.sessionid || null,
          streamId: webrtcStream?.id || null,
          videoTrackId,
          audioTrackId,
          videoWidth: el.videoWidth,
          videoHeight: el.videoHeight,
          presentedFrames: meta?.presentedFrames ?? frameCount,
          measuredFps,
          readyState: el.readyState,
        });
        frameCount = 0;
        windowStart = now;
      }
      if (typeof el.requestVideoFrameCallback === 'function') {
        cbId = el.requestVideoFrameCallback(trackFrames);
      }
    };
    if (typeof el.requestVideoFrameCallback === 'function') {
      cbId = el.requestVideoFrameCallback(trackFrames);
    }
    return () => {
      cancelled = true;
      clearInterval(monitor);
      if (cbId !== null && typeof el.cancelVideoFrameCallback === 'function') {
        el.cancelVideoFrameCallback(cbId);
      }
      el.muted = true;
      el.pause();
      if (el.srcObject === webrtcStream) {
        el.srcObject = null;
      }
    };
  }, [webrtcStream, webrtcMeta?.sessionid, avatarKey]);

  // Keep WebRTC and MuseTalk video elements strictly aligned with single audio ownership & speaker mute
  useEffect(() => {
    if (webrtcVideoRef.current) {
      webrtcVideoRef.current.muted = shouldMuteOutput;
    }
    if (videoRef.current) {
      videoRef.current.muted = shouldMuteOutput;
    }
    const videoTrackId = webrtcStream?.getVideoTracks?.()[0]?.id || null;
    const audioTrackId = webrtcStream?.getAudioTracks?.()[0]?.id || null;
    const webrtcAudioTracks = webrtcStream?.getAudioTracks?.().filter((t) => t.readyState === 'live').length || 0;
    const audibleTrackCount = shouldMuteOutput ? 0 : (webrtcAudioTracks || (videoUrl ? 1 : 0));
    console.info('[AIAvatarAudioOwner]', {
      instanceId,
      visible: isAudioOwner,
      isAudioOwner,
      shouldMuteOutput,
      personaId: persona?.id,
      resolvedAvatarId: webrtcMeta?.avatar || null,
      backend: webrtcMeta?.backend || 'none',
      engine: webrtcMeta?.engine || avatarMode,
      sessionid: webrtcMeta?.sessionid || null,
      streamId: webrtcStream?.id || null,
      videoTrackId,
      audioTrackId,
      webrtcAudioTracks,
      audibleTrackCount,
    });
  }, [shouldMuteOutput, isAudioOwner, instanceId, webrtcStream, webrtcMeta, videoUrl, avatarMode, avatarKey, persona?.id]);

  const isSpeaking = state === 'speaking' || state === 'greeting' || state === 'closing';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isReconnecting = state === 'reconnecting';
  const hasActiveMedia = isSpeaking && (isVideoPlaying || isAudioPlaying);
  const showMuseTalkVideo = Boolean(videoUrl && isSpeaking && avatarMode === 'musetalk');
  const showActiveMuseTalk = Boolean(showMuseTalkVideo && isVideoPlaying);
  const streamMatchesPersona = !webrtcMeta?.personaId || webrtcMeta.personaId === persona?.id;
  const showLiveVideo = Boolean(webrtcStream && streamMatchesPersona && isWebrtcPlaying && !showActiveMuseTalk &&
    (!isSpeaking || avatarMode === 'wav2lip256' || avatarMode === 'musetalk_remote'));
  // Prefer real audio-clock-synced viseme + LivePortrait idle eye-contact/motion track whenever the atlas is ready;
  // only fall back to the looped intro preview MP4 if the viseme atlas has not loaded yet.
  const showWordVisemeCanvas = Boolean(!showLiveVideo && !showActiveMuseTalk &&
    visemeAtlas?.img && ((isSpeaking && isAudioPlaying) || idleFailed));
  const showTalkingPreview = Boolean(!showLiveVideo && !showActiveMuseTalk &&
    !showWordVisemeCanvas &&
    talkingPreviewUrl && !talkingPreviewFailed && isSpeaking && isAudioPlaying);
  const showActiveTalkingPreview = Boolean(showTalkingPreview && playingTalkingPreview === talkingPreviewUrl);

  const motionTrack = !idleFailed && playingIdle === idleVideoUrl && visemeAtlas?.mouth
    ? mouthTracks[avatarKey] : null;
  const overlayOnVideo = Boolean(showWordVisemeCanvas && motionTrack);

  useEffect(() => {
    setIdleFailed(false);
    setTalkingPreviewFailed(false);
    setPlayingTalkingPreview(null);
  }, [persona?.id]);

  // Play/pause the real full-frame talking preview MP4 in sync with audio speech state
  useEffect(() => {
    const el = talkingPreviewRef.current;
    if (!el || !talkingPreviewUrl || talkingPreviewFailed) return undefined;
    if (showTalkingPreview) {
      el.muted = true;
      el.play().catch(() => { });
    } else {
      const pauseTimer = setTimeout(() => {
        el.pause();
      }, 220);
      return () => clearTimeout(pauseTimer);
    }
    return undefined;
  }, [showTalkingPreview, talkingPreviewUrl, talkingPreviewFailed]);

  // Prepare the local animation strip before speech begins.
  useEffect(() => {
    let cancelled = false;
    setVisemeAtlas(null);
    lastDrawnTileRef.current = '';
    const metaUrl = `/avatars/visemes/${avatarKey}.json`;
    fetch(metaUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((meta) => {
        if (cancelled || !meta?.imageUrl || !meta?.visemes) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (cancelled) return;
          // Keep the original renderer available if canvas readback is restricted.
          let mouth = null;
          try {
            mouth = prepareMouth(meta, img);
          } catch (error) {
            if (error.name !== 'SecurityError') throw error;
          }
          setVisemeAtlas({ meta, img, mouth });
        };
        img.src = meta.imageUrl;
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [avatarKey]);

  // Natural autonomous eye blink scheduler (ref-driven to avoid parent/canvas React re-renders)
  useEffect(() => {
    blinkStateRef.current = false;
    if (!visemeAtlas?.img || motionTrack) {
      return undefined;
    }
    let blinkTimeout = null;
    let holdTimeout = null;
    let doubleTimeout = null;
    const triggerBlink = (canDouble = true) => {
      blinkStateRef.current = true;
      holdTimeout = setTimeout(() => {
        blinkStateRef.current = false;
        if (canDouble && Math.random() < 0.22) {
          doubleTimeout = setTimeout(() => triggerBlink(false), 140);
        } else {
          scheduleBlink();
        }
      }, 125 + Math.random() * 35);
    };
    const scheduleBlink = () => {
      // Natural human blink interval (~2.8–5.0s) for steady, attentive eye contact
      const delayMs = 2800 + Math.random() * 2200;
      blinkTimeout = setTimeout(() => triggerBlink(true), delayMs);
    };
    scheduleBlink();
    return () => {
      clearTimeout(blinkTimeout);
      clearTimeout(holdTimeout);
      clearTimeout(doubleTimeout);
    };
  }, [visemeAtlas?.img, motionTrack]);

  // Follow the audio clock and redraw only when the visible pose changes.
  useEffect(() => {
    const canvas = visemeCanvasRef.current;
    const headStage = headStageRef.current;
    if (!canvas || !visemeAtlas?.img || !visemeAtlas?.meta || !showWordVisemeCanvas) {
      lastDrawnTileRef.current = '';
      if (headStage) headStage.style.transform = '';
      return undefined;
    }

    const { meta, img, mouth } = visemeAtlas;
    const tw = meta.tileWidth || 768;
    const th = meta.tileHeight || 432;
    const portrait = portraitRef.current;
    const width = 1024;
    const height = 576;
    canvas.width = width;
    canvas.height = height;
    // Keep the decoder in charge of eyes, head, hair and lighting. The only
    // pixels we composite over a running video are the active speech pose.
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = null;
    lastDrawnTileRef.current = '';
    let lastLipTickMs = 0;
    let lastTileSwitchMs = 0;
    let drawnCue = null;
    let quietSince = null;
    // The 20 shipped 768x432 portraits have eyelids at y=82..124 and mouths at y=129..191.
    function paintRegion(key, x, y, w, h, alpha = 1) {
      const tile = meta.visemes[key] || meta.visemes.REST;
      ctx.globalAlpha = alpha;
      if (key === 'REST' && portrait?.naturalWidth === width) {
        ctx.drawImage(portrait, x, y, w, h, x, y, w, h);
      } else {
        ctx.drawImage(img, tile.col * tw + x * tw / width, tile.row * th + y * th / height,
          w * tw / width, h * th / height, x, y, w, h);
      }
      ctx.globalAlpha = 1;
    }
    const idle = idleVideoRef.current;
    let lastX = 0, lastY = 0, lastPose = null;
    let prevPose = 'REST';
    let poseBlend = 1;
    let lastBlend = -1;
    // Anchor the mouth to the presented frame of the 25 fps motion track.
    let presentedFrame, frameHandle;
    if (motionTrack && idle?.requestVideoFrameCallback) {
      const followFrame = (_, { mediaTime }) => {
        presentedFrame = Math.round(mediaTime * 25) % motionTrack.length;
        paintMouth(lastDrawnTileRef.current || 'REST', poseBlend);
        frameHandle = idle.requestVideoFrameCallback(followFrame);
      };
      frameHandle = idle.requestVideoFrameCallback(followFrame);
    }
    function paintMouth(key, blend = 1) {
      const alpha = Math.max(0, Math.min(1, blend));
      if (motionTrack && idle) {
        const frame = presentedFrame ?? Math.floor(idle.currentTime * 25) % motionTrack.length;
        const [x, y] = motionTrack[frame];
        if (lastPose === key && lastX === x && lastY === y && Math.abs(lastBlend - alpha) < 0.02) return;
        const { strip, poses, w, h } = mouth;
        if (lastPose !== null) ctx.clearRect(438 + lastX, 166 + lastY, w + 4, h + 4);
        if (alpha < 1 && prevPose && prevPose !== 'REST' && poses[prevPose] !== undefined) {
          ctx.globalAlpha = 1 - alpha;
          ctx.drawImage(strip, 0, poses[prevPose], w, h, 440 + x, 168 + y, w, h);
        }
        if (key !== 'REST' && poses[key] !== undefined && alpha > 0) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(strip, 0, poses[key], w, h, 440 + x, 168 + y, w, h);
        }
        ctx.globalAlpha = 1;
        lastX = x;
        lastY = y;
        lastPose = key;
        lastBlend = alpha;
        return;
      }
      if (!mouth) return paintRegion(key, 440, 168, 144, 108, alpha);
      const { strip, poses, w, h } = mouth;
      paintRegion('REST', 440, 168, w, h);
      if (alpha < 1 && prevPose && prevPose !== 'REST' && poses[prevPose] !== undefined) {
        ctx.globalAlpha = 1 - alpha;
        ctx.drawImage(strip, 0, poses[prevPose], w, h, 440, 168, w, h);
      }
      if (key !== 'REST' && poses[key] !== undefined && alpha > 0) {
        ctx.globalAlpha = alpha;
        ctx.drawImage(strip, 0, poses[key], w, h, 440, 168, w, h);
      }
      ctx.globalAlpha = 1;
    }
    const drawPortrait = () => {
      if (portrait?.naturalWidth === width) ctx.drawImage(portrait, 0, 0);
      else ctx.drawImage(img, 0, 0, tw, th, 0, 0, width, height);
      if (lastDrawnTileRef.current) paintMouth(lastDrawnTileRef.current);
    };
    if (motionTrack) {
      if (headStage) headStage.style.transform = '';
    } else {
      drawPortrait();
      portrait?.addEventListener('load', drawPortrait);
    }
    let blink = 0;
    let previousFrame = performance.now();
    const smoothHead = { x: 0, y: 0, rot: 0, scale: 1.018 };
    let latestSampleLevel = 0;
    let latestHeadCue = latestPropsRef.current.visemeHeadCue;

    if (import.meta.env?.DEV) {
      console.info('[AIAvatarPipeline] started 60fps head + smooth viseme loop', { avatarKey, showActiveMuseTalk });
    }

    const renderFrame = (now) => {
      const sync = isSpeaking && isAudioPlaying ? lipSyncRef?.current : null;
      const dt = Math.min(80, Math.max(0, now - previousFrame));
      previousFrame = now;
      if (now - lastLipTickMs >= 15) {
        lastLipTickMs = now;
        const fallback = latestPropsRef.current;
        let sampleVis = fallback.activeViseme || 'REST';
        let sampleLevel = fallback.clampedLevel;
        let headCue = fallback.visemeHeadCue;

        if (sync) {
          if (sync.audioEl && !sync.audioEl.paused && !sync.audioEl.ended) {
            const tl = sync.timeline || sync.textTimeline;
            if (tl) {
              let sampleSec = sync.audioEl.currentTime || 0;
              if (!tl.rmsArr && sync.audioEl.duration > 0 && tl.duration > 0) {
                sampleSec = sampleSec * (tl.duration / sync.audioEl.duration);
              }
              const s = sampleVisemeAtTime(tl, sampleSec);
              sampleVis = s.viseme;
              sampleLevel = s.openness;
              headCue = s.headCue;
            }
          } else if (sync.ttsStartedAtMs > 0 && sync.textTimeline) {
            const rawElapsed = (now - sync.ttsStartedAtMs) / 1000;
            const rateScale = sync.rateScale || 1;
            const rawClock = Math.max(0, rawElapsed * rateScale + (sync.boundaryOffsetSec || 0));
            const s = rawClock > sync.textTimeline.duration
              ? { viseme: 'REST', openness: 0, headCue: null }
              : sampleVisemeAtTime(sync.textTimeline, rawClock);
            sampleVis = s.viseme;
            sampleLevel = s.openness;
            headCue = s.headCue;
          }
        }

        latestSampleLevel = sampleLevel;
        latestHeadCue = headCue;

        // Responsive speech timing: close quickly on pauses and follow every syllable cleanly.
        const targetKey = meta.visemes[sampleVis] ? sampleVis : 'REST';
        if (targetKey === 'REST') quietSince ??= now;
        else quietSince = null;
        const stable = quietSince === null || now - quietSince >= 35;
        const closing = targetKey === 'MBP' || targetKey === 'REST';
        const opening = lastDrawnTileRef.current === 'MBP';
        const stressedVowel = sampleLevel > 0.52 && ['AA', 'EH', 'EE', 'OH', 'OO'].includes(targetKey)
          && ['FV', 'TH', 'DD', 'CH', 'KK', 'EH'].includes(lastDrawnTileRef.current);
        const softening = sampleLevel < 0.48 && ['AA', 'OH', 'OO'].includes(lastDrawnTileRef.current);
        const timeline = sync?.timeline || sync?.textTimeline;
        const cue = timeline?.cues?.[timeline.activeCueIdx];
        const changedSound = cue && cue !== drawnCue && cue.viseme === targetKey;
        const holdMs = closing ? 35 : opening || stressedVowel || softening || changedSound ? 45 : 70;
        const ready = !lastDrawnTileRef.current || lastDrawnTileRef.current === 'REST'
          || now - lastTileSwitchMs >= holdMs;
        if (stable && ready && targetKey !== lastDrawnTileRef.current) {
          prevPose = lastDrawnTileRef.current || 'REST';
          lastDrawnTileRef.current = targetKey;
          drawnCue = cue || null;
          lastTileSwitchMs = now;
          poseBlend = 0;
        }
      }

      // Smooth cross-fade (~65ms) between consecutive viseme poses so lips glide naturally.
      const wasBlending = poseBlend < 1;
      if (wasBlending) {
        poseBlend = Math.min(1, poseBlend + dt / 65);
      }

      if (motionTrack) {
        paintMouth(lastDrawnTileRef.current || 'REST', poseBlend);
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      if (wasBlending && lastDrawnTileRef.current) {
        paintMouth(lastDrawnTileRef.current, poseBlend);
      }
      const nextBlink = blinkStateRef.current ? Math.min(1, blink + dt / 65) : Math.max(0, blink - dt / 95);
      if (blink !== nextBlink && meta.visemes.BLINK_REST) {
        blink = nextBlink;
        paintRegion('REST', 368, 92, 288, 76);
        if (blink) paintRegion('BLINK_REST', 368, 92, 288, 76, blink);
      }

      if (headStage) {
        const tSec = now * 0.001;
        const easing = 1 - Math.exp(-dt / 180);
        // Subtle, composed head breathing and eye-line steadiness toward the candidate
        const targetX = (latestHeadCue?.x || 0) * 0.4 + Math.sin(tSec * 0.58) * 1.1;
        const targetY = (latestHeadCue?.y || 0) * 0.4 + Math.sin(tSec * 1.15) * 1.2 + latestSampleLevel * 1.4;
        const targetRot = (latestHeadCue?.rot || 0) * 0.35 + Math.sin(tSec * 0.52) * 0.35;
        smoothHead.x += (targetX - smoothHead.x) * easing;
        smoothHead.y += (targetY - smoothHead.y) * easing;
        smoothHead.rot += (targetRot - smoothHead.rot) * easing;
        headStage.style.transform = `translate3d(${smoothHead.x.toFixed(2)}px, ${smoothHead.y.toFixed(2)}px, 0) rotate(${smoothHead.rot.toFixed(2)}deg) scale(${smoothHead.scale.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      if (frameHandle != null) idle.cancelVideoFrameCallback(frameHandle);
      portrait?.removeEventListener('load', drawPortrait);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visemeAtlas, motionTrack, showWordVisemeCanvas, lipSyncRef, avatarKey, showActiveMuseTalk, isSpeaking, isAudioPlaying]);

  const activeIdleVideoUrl = idleFailed ? null : idleVideoUrl;

  // Pause background idle video decoder 320ms after active talking canvas/video covers it (keeps cross-fade smooth)
  useEffect(() => {
    const el = idleVideoRef.current;
    if (!el || !activeIdleVideoUrl) return undefined;
    if (showActiveMuseTalk || showLiveVideo) {
      const pauseTimer = setTimeout(() => {
        el.pause();
      }, 320);
      return () => clearTimeout(pauseTimer);
    }
    el.play().catch(() => { });
    return undefined;
  }, [activeIdleVideoUrl, showActiveMuseTalk, showLiveVideo]);

  useEffect(() => {
    const el = videoRef.current;
    setIsVideoPlaying(false);
    if (!el || !videoUrl) return;
    el.muted = shouldMuteOutput;
    el.currentTime = 0;
    el.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      setIsVideoPlaying(false);
      onVideoErrorRef.current?.(err);
    });
  }, [videoUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoUrl || resumePlayNonce <= 0) return;
    el.muted = shouldMuteOutput;
    el.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      setIsVideoPlaying(false);
      onVideoErrorRef.current?.(err);
    });
  }, [resumePlayNonce]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = shouldMuteOutput;
    }
  }, [shouldMuteOutput]);

  const statusLabel =
    hasActiveMedia
      ? state === 'greeting'
        ? 'Greeting'
        : state === 'closing'
          ? 'Closing'
          : 'Speaking'
      : isSpeaking
        ? 'Preparing Audio'
        : isListening
          ? 'Listening'
          : isThinking
            ? 'Thinking'
            : isReconnecting
              ? 'Reconnecting'
              : 'Ready';

  return (
    <div className={`relative w-full ${containerClassName || 'aspect-video rounded-[18px]'} overflow-hidden bg-slate-950 flex flex-col justify-between select-none`}>
      {/* Real-Time Wav2Lip256 + LivePortrait WebRTC Stream (25 FPS continuous) */}
      {webrtcStream && (
        <video
          ref={webrtcVideoRef}
          autoPlay
          playsInline
          muted={shouldMuteOutput}
          onLoadedMetadata={() => {
            if (webrtcVideoRef.current) {
              webrtcVideoRef.current.muted = shouldMuteOutput;
              webrtcVideoRef.current.play().catch(() => { });
            }
          }}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-200 ${showLiveVideo ? 'opacity-100 z-[4]' : 'opacity-0 pointer-events-none z-0'}`}
        />
      )}
      {/* MuseTalk Library Lip-Sync Video Layer (full-frame audio-synced MP4, zero cutout masks) */}
      {videoUrl && (
        <video
          ref={videoRef}
          poster={avatarImage}
          src={videoUrl}
          playsInline
          muted={shouldMuteOutput}
          onPlaying={() => setIsVideoPlaying(true)}
          onPause={() => setIsVideoPlaying(false)}
          onEnded={() => {
            setIsVideoPlaying(false);
            onVideoEnded && onVideoEnded();
          }}
          onError={(e) => {
            setIsVideoPlaying(false);
            onVideoError && onVideoError(e);
          }}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-200 ${showActiveMuseTalk ? 'opacity-100 z-[3]' : 'opacity-0 pointer-events-none z-0'
            }`}
        />
      )}

      {/* Real Full-Frame Talking Preview Video Layer (replaces fake 2D elliptical lip patch when GPU stream is offline) */}
      {talkingPreviewUrl && !talkingPreviewFailed && (
        <video
          key={`talk-${talkingPreviewUrl}`}
          ref={talkingPreviewRef}
          poster={avatarImage}
          src={talkingPreviewUrl}
          preload="auto"
          loop
          muted
          playsInline
          onPlaying={() => setPlayingTalkingPreview(talkingPreviewUrl)}
          onError={() => setTalkingPreviewFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-200 ${showActiveTalkingPreview ? 'opacity-100 z-[2]' : 'opacity-0 pointer-events-none z-0'}`}
        />
      )}

      {/* Real-Time Word & Phoneme Synchronized MuseTalk Portrait Layer (fallback only if preview MP4 fails) */}
      <div
        ref={headStageRef}
        style={{ transformOrigin: '50% 42%' }}
        className={`absolute inset-0 w-full h-full will-change-transform transition-opacity duration-100 ${showWordVisemeCanvas ? 'opacity-100 z-[2]' : 'opacity-0 pointer-events-none z-0'}`}
      >
        <canvas
          ref={visemeCanvasRef}
          aria-hidden="true"
          className="w-full h-full object-cover object-[50%_18%]"
        />
      </div>

      {/* Continuous Natural Motion Video Layer (steady LivePortrait idle/listening/thinking loop) */}
      {activeIdleVideoUrl && (
        <video
          key={activeIdleVideoUrl}
          ref={idleVideoRef}
          poster={avatarImage}
          onPlaying={() => setPlayingIdle(activeIdleVideoUrl)}
          src={activeIdleVideoUrl}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setIdleFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-100 ${playingIdle !== activeIdleVideoUrl || (showWordVisemeCanvas && !overlayOnVideo) ? 'opacity-0 pointer-events-none z-0' : 'opacity-100 z-[1]'
            }`}
        />
      )}

      {/* Original 16:9 Photorealistic Portrait Base Layer (instant load poster) */}
      <img
        ref={portraitRef}
        src={avatarImage}
        alt={`${displayName} — ${displayTitle}`}
        className="absolute inset-0 w-full h-full object-cover object-[50%_18%] z-0"
      />

      {/* Autoplay Unblock Banner when browser blocks unmuted video/audio */}
      {needsAudioResume && !isSpeakerMuted && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
          <button
            type="button"
            onClick={() => onResumeAudio && onResumeAudio()}
            className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#5064F5] hover:bg-[#4356E0] text-white text-sm font-semibold shadow-[0_12px_32px_rgba(80,100,245,0.45)] border border-white/20 cursor-pointer transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Volume2 className="w-4 h-4 animate-pulse" aria-hidden="true" />
            <span>Tap to Start Interviewer Voice &amp; Video</span>
          </button>
        </div>
      )}

      <div className="relative z-10 flex justify-end p-2 sm:p-3">
        {/* Conversational State Pill + Video Stage Fullscreen Toggle */}
        <div className="flex items-center gap-1.5">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors duration-150 ${hasActiveMedia
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/45'
              : isListening
                ? 'bg-indigo-950/90 text-indigo-100 border-indigo-400/45'
                : isThinking || isSpeaking
                  ? 'bg-amber-950/90 text-amber-200 border-amber-500/45'
                  : isReconnecting
                    ? 'bg-rose-950/90 text-rose-200 border-rose-500/45'
                    : 'bg-slate-950/90 text-slate-200 border-white/15'
              }`}
          >
            {hasActiveMedia && <Volume2 className="w-3 h-3 text-emerald-300 animate-pulse" aria-hidden="true" />}
            {isListening && <Mic className="w-3 h-3 text-indigo-300 animate-pulse" aria-hidden="true" />}
            {(isThinking || (isSpeaking && !hasActiveMedia)) && <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" aria-hidden="true" />}
            {isReconnecting && <WifiOff className="w-3 h-3 text-rose-300" aria-hidden="true" />}
            <span>{statusLabel}</span>
          </div>

          {onToggleStageFullscreen && (
            <button
              type="button"
              onClick={onToggleStageFullscreen}
              title={isStageFullscreen ? 'Exit Stage Fullscreen' : 'Expand Video Fullscreen'}
              aria-label={isStageFullscreen ? 'Exit Stage Fullscreen' : 'Expand Video Fullscreen'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-950/90 hover:bg-slate-900 text-slate-200 hover:text-white border border-white/15 cursor-pointer transition-all active:scale-95"
            >
              {isStageFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Identity & Speech Indicator (only shown during verified live audio/video playback) */}
      <div className="relative z-10 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className={`space-y-0.5 min-w-0 rounded-xl bg-slate-950/80 px-3 py-1.5 ${onToggleStageFullscreen ? 'max-w-[68%]' : ''}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-semibold text-white tracking-tight truncate">
                {displayName}
              </h2>
              <span className="hidden sm:inline text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15 shrink-0">
                AI Host
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-200 font-medium truncate">
              {displayTitle}
            </p>
          </div>


        </div>
      </div>
    </div>
  );
});

export default AIAvatar;
