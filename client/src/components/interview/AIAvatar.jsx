import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, Sparkles, CheckCircle2, WifiOff, Maximize2, Minimize2 } from 'lucide-react';
import { getInterviewerPersona } from '../../data/interviewerPersonas';
import { sampleVisemeAtTime } from '../../utils/wordLipSync';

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
  muteWebrtcAudio = false,
  disableLegacyLipSync = false,
}) => {
  const persona = getInterviewerPersona(personaId);
  const avatarKey = persona?.museTalkAvatarId || persona?.id || 'ananya-deshmukh';
  const displayName = interviewerName || persona?.name || 'Ananya Deshmukh';
  const displayTitle = persona?.title || 'Principal Technical & Systems Interviewer';
  const avatarImage = persona?.avatarUrl || '/avatars/ananya-deshmukh.jpg';
  const idleVideoUrl = persona?.id ? `/avatars/previews/${persona.id}_idle.mp4` : null;
  const [idleFallbackLevel, setIdleFallbackLevel] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isWebrtcPlaying, setIsWebrtcPlaying] = useState(false);
  const [visemeAtlas, setVisemeAtlas] = useState(null); // { meta, img }
  const [isBlinking, setIsBlinking] = useState(false);

  const clampedLevel = Math.max(0, Math.min(1, Number(speechLevel) || 0));

  const videoRef = useRef(null);
  const webrtcVideoRef = useRef(null);
  const idleVideoRef = useRef(null);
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
    if (el.srcObject !== webrtcStream) {
      el.srcObject = webrtcStream || null;
      setIsWebrtcPlaying(false);
    }
    if (!webrtcStream) return undefined;
    el.muted = Boolean(isSpeakerMuted || muteWebrtcAudio);
    el.play().catch(() => {});

    let cancelled = false;
    let cbId = null;
    let frameCount = 0;
    let windowStart = performance.now();
    const trackFrames = (now, meta) => {
      if (cancelled) return;
      frameCount += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 2000) {
        const measuredFps = Number(((frameCount * 1000) / elapsed).toFixed(1));
        console.info('[AIAvatarFrameProof]', {
          engine: 'wav2lip256_webrtc',
          avatarKey,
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
      if (cbId !== null && typeof el.cancelVideoFrameCallback === 'function') {
        el.cancelVideoFrameCallback(cbId);
      }
    };
  }, [webrtcStream, isSpeakerMuted, muteWebrtcAudio, avatarKey]);

  const isSpeaking = state === 'speaking' || state === 'greeting' || state === 'closing';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isReconnecting = state === 'reconnecting';
  const hasActiveMedia = isSpeaking && (Boolean(webrtcStream) || isVideoPlaying || isAudioPlaying);
  const showMuseTalkVideo = Boolean(videoUrl && isSpeaking && avatarMode === 'musetalk');
  const showActiveMuseTalk = Boolean(showMuseTalkVideo && isVideoPlaying);
  const showWordVisemeCanvas = Boolean(!disableLegacyLipSync && !webrtcStream && !showActiveMuseTalk && isSpeaking && isAudioPlaying && visemeAtlas?.img && visemeAtlas?.meta);

  useEffect(() => {
    setIdleFallbackLevel(0);
  }, [persona?.id]);

  // Preload 4x4 MuseTalk Neural Viseme & Expression Atlas & pre-slice 16 GPU tiles once (zero frame decode lag)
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
          const tw = meta.tileWidth || 768;
          const th = meta.tileHeight || 432;
          const tileCanvases = {};
          try {
            Object.entries(meta.visemes).forEach(([key, tile]) => {
              if (!tile || typeof tile.col !== 'number' || typeof tile.row !== 'number') return;
              const off = document.createElement('canvas');
              off.width = tw;
              off.height = th;
              const octx = off.getContext('2d', { alpha: false });
              if (octx) {
                octx.drawImage(img, tile.col * tw, tile.row * th, tw, th, 0, 0, tw, th);
                tileCanvases[key] = off;
              }
            });
          } catch (_) { }
          setVisemeAtlas({ meta, img, tileCanvases });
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
    if (!visemeAtlas?.img) {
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
      const delayMs = 2200 + Math.random() * 1800;
      blinkTimeout = setTimeout(() => triggerBlink(true), delayMs);
    };
    scheduleBlink();
    return () => {
      clearTimeout(blinkTimeout);
      clearTimeout(holdTimeout);
      clearTimeout(doubleTimeout);
    };
  }, [visemeAtlas?.img]);

  // Self-contained smooth 60fps head + ~30fps lip-sync Canvas loop (zero parent re-renders)
  useEffect(() => {
    const canvas = visemeCanvasRef.current;
    const headStage = headStageRef.current;
    if (!canvas || !visemeAtlas?.img || !visemeAtlas?.meta || !showWordVisemeCanvas) {
      lastDrawnTileRef.current = '';
      if (headStage) headStage.style.transform = '';
      return undefined;
    }

    const { meta, img, tileCanvases } = visemeAtlas;
    const tw = meta.tileWidth || 768;
    const th = meta.tileHeight || 432;
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let rafId = null;
    let lastLipTickMs = 0;
    let lastTileSwitchMs = 0;
    let blendAlphaPending = false;
    const smoothHead = { x: 0, y: 0, rot: 0, scale: 1.045 };
    let latestSampleLevel = 0;
    let latestHeadCue = latestPropsRef.current.visemeHeadCue;

    if (import.meta.env?.DEV) {
      console.info('[AIAvatarPipeline] started 60fps head + smooth viseme loop', { avatarKey, showActiveMuseTalk });
    }

    const renderFrame = (now) => {
      const sync = lipSyncRef?.current;
      if (blendAlphaPending && lastDrawnTileRef.current) {
        const cachedTile = tileCanvases?.[lastDrawnTileRef.current] || tileCanvases?.REST;
        if (cachedTile) {
          ctx.globalAlpha = 1.0;
          ctx.drawImage(cachedTile, 0, 0);
        }
        blendAlphaPending = false;
      }
      if (now - lastLipTickMs >= 33) {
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
            const maxDur = Math.max(0.8, sync.textTimeline.duration || 2);
            const clockT = rawClock <= maxDur ? rawClock : (rawClock % maxDur);
            const s = sampleVisemeAtTime(sync.textTimeline, clockT);
            sampleVis = s.viseme;
            sampleLevel = s.openness;
            headCue = s.headCue;
          }
        }

        latestSampleLevel = sampleLevel;
        latestHeadCue = headCue;

        let targetKey = sampleVis || 'REST';
        if (blinkStateRef.current) {
          targetKey =
            targetKey === 'REST' || targetKey === 'MBP'
              ? meta.visemes.BLINK_REST
                ? 'BLINK_REST'
                : 'REST'
              : meta.visemes.BLINK_TALK
                ? 'BLINK_TALK'
                : 'DD';
        } else if (targetKey === 'AA' && sampleLevel > 0.52 && (tileCanvases?.BROW_AA || meta.visemes?.BROW_AA)) {
          targetKey = 'BROW_AA';
        } else if (targetKey === 'EE' && sampleLevel > 0.5 && (tileCanvases?.BROW_EE || meta.visemes?.BROW_EE)) {
          targetKey = 'BROW_EE';
        }

        const isBlinkTile = targetKey === 'BLINK_REST' || targetKey === 'BLINK_TALK';
        const dwellElapsed = now - lastTileSwitchMs;
        if (lastDrawnTileRef.current !== targetKey && (isBlinkTile || dwellElapsed >= 85 || targetKey === 'REST')) {
          const cachedTile = tileCanvases?.[targetKey] || tileCanvases?.REST;
          if (cachedTile) {
            ctx.globalAlpha = isBlinkTile ? 1.0 : 0.62;
            lastDrawnTileRef.current = targetKey;
            lastTileSwitchMs = now;
            blendAlphaPending = !isBlinkTile;
            ctx.drawImage(cachedTile, 0, 0);
            ctx.globalAlpha = 1.0;
          } else {
            const tile = meta.visemes[targetKey] || meta.visemes.REST;
            if (tile) {
              lastDrawnTileRef.current = targetKey;
              lastTileSwitchMs = now;
              ctx.drawImage(img, tile.col * tw, tile.row * th, tw, th, 0, 0, tw, th);
            }
          }
        }
      }

      if (headStage) {
        const tSec = now * 0.001;
        const swayX = Math.sin(tSec * 0.72) * 5.8 + Math.sin(tSec * 0.31) * 3.2;
        const breathY = Math.sin(tSec * 1.35) * 3.0;
        const speechNodY = latestSampleLevel > 0.25 ? Math.sin(tSec * 4.2) * (latestSampleLevel * 4.6) : 0;
        const swayRot = Math.sin(tSec * 0.55) * 1.6 + (latestSampleLevel > 0.3 ? Math.sin(tSec * 2.4) * 0.85 : 0);
        const breathScale = Math.sin(tSec * 0.75) * 0.005;

        const targetX = Number(latestHeadCue?.x || 0) + swayX;
        const targetY = Number(latestHeadCue?.y || 0) + breathY + speechNodY;
        const targetRot = Number(latestHeadCue?.rot || 0) + swayRot;
        const targetScale = Number(latestHeadCue?.scale || 1.045) + breathScale;

        // Smooth exponential damping for natural organic head & eye motion
        smoothHead.x += (targetX - smoothHead.x) * 0.14;
        smoothHead.y += (targetY - smoothHead.y) * 0.14;
        smoothHead.rot += (targetRot - smoothHead.rot) * 0.12;
        smoothHead.scale += (targetScale - smoothHead.scale) * 0.12;

        headStage.style.transform = `translate3d(${smoothHead.x.toFixed(2)}px, ${smoothHead.y.toFixed(2)}px, 0) rotate(${smoothHead.rot.toFixed(2)}deg) scale(${smoothHead.scale.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visemeAtlas, showWordVisemeCanvas, lipSyncRef, avatarKey, showActiveMuseTalk]);

  const activeIdleVideoUrl =
    idleFallbackLevel === 0
      ? idleVideoUrl
      : idleFallbackLevel === 1
        ? persona?.previewVideoUrl || null
        : null;

  // Pause background idle video decoder 320ms after active talking canvas/video covers it (keeps cross-fade smooth)
  useEffect(() => {
    const el = idleVideoRef.current;
    if (!el || !activeIdleVideoUrl) return undefined;
    if (showWordVisemeCanvas || showMuseTalkVideo) {
      const pauseTimer = setTimeout(() => {
        el.pause();
      }, 320);
      return () => clearTimeout(pauseTimer);
    }
    el.play().catch(() => { });
    return undefined;
  }, [activeIdleVideoUrl, showWordVisemeCanvas, showMuseTalkVideo]);

  useEffect(() => {
    const el = videoRef.current;
    setIsVideoPlaying(false);
    if (!el || !videoUrl) return;
    el.muted = isSpeakerMuted;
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
    el.muted = isSpeakerMuted;
    el.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      setIsVideoPlaying(false);
      onVideoErrorRef.current?.(err);
    });
  }, [resumePlayNonce]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isSpeakerMuted;
    }
  }, [isSpeakerMuted]);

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
          muted={Boolean(isSpeakerMuted || muteWebrtcAudio)}
          onLoadedMetadata={() => webrtcVideoRef.current?.play().catch(() => {})}
          onLoadedData={() => setIsWebrtcPlaying(true)}
          onCanPlay={() => setIsWebrtcPlaying(true)}
          onPlaying={() => setIsWebrtcPlaying(true)}
          onPause={() => setIsWebrtcPlaying(false)}
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-200 ${!showActiveMuseTalk && isWebrtcPlaying ? 'opacity-100 z-[4]' : 'opacity-0 pointer-events-none z-0'}`}
        />
      )}
      {/* MuseTalk Library Lip-Sync Video Layer (full-frame audio-synced MP4, zero cutout masks) */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          muted={isSpeakerMuted}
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

      {/* Real-Time Word & Phoneme Synchronized MuseTalk Portrait Layer (GPU head stage + desynchronized lip canvas) */}
      <div
        ref={headStageRef}
        style={{ transformOrigin: '50% 42%' }}
        className={`absolute inset-0 w-full h-full will-change-transform transition-opacity duration-300 ${showWordVisemeCanvas ? 'opacity-100 z-[2]' : 'opacity-0 pointer-events-none z-0'}`}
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
          ref={idleVideoRef}
          src={activeIdleVideoUrl}
          autoPlay
          loop
          muted
          playsInline
          onError={() =>
            setIdleFallbackLevel((lvl) => (lvl < 1 && persona?.previewVideoUrl ? 1 : 2))
          }
          className={`absolute inset-0 w-full h-full object-cover object-[50%_18%] transition-opacity duration-300 ${showActiveMuseTalk || showWordVisemeCanvas ? 'opacity-0 pointer-events-none z-0' : 'opacity-100 z-[1]'
            }`}
        />
      )}

      {/* Original 16:9 Photorealistic Portrait Base Layer (instant load poster) */}
      <img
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

      {/* Subtle Vignette for HUD Contrast (never obscures face or framing) */}
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/35" />

      {/* Top Telemetry Header (no expensive backdrop-blur over live animating video/canvas) */}
      <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/90 border border-white/15 text-[11px] font-mono font-medium text-slate-200">
          <span
            className={`w-1.5 h-1.5 rounded-full ${(showActiveMuseTalk && isVideoPlaying) || showWordVisemeCanvas
              ? 'bg-emerald-400 animate-pulse'
              : isAudioPlaying
                ? 'bg-sky-400 animate-pulse'
                : 'bg-slate-400'
              }`}
          />
          <span>
            {showActiveMuseTalk && isVideoPlaying
              ? 'MuseTalk Live'
              : showWordVisemeCanvas
                ? 'MuseTalk Word-Sync'
                : isAudioPlaying
                  ? 'Gemini Voice'
                  : activeIdleVideoUrl
                    ? 'LivePortrait Motion'
                    : 'Standby'}
          </span>
        </div>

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
      <div className="relative z-10 p-4 space-y-2">
        {hasActiveMedia && (
          <div aria-hidden="true" className="flex items-center gap-1 py-0.5">
            <span className="w-1 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <span className="w-1 h-5 rounded-full bg-emerald-400 animate-pulse delay-75" />
            <span className="w-1 h-6 rounded-full bg-emerald-400 animate-pulse delay-150" />
            <span className="w-1 h-4 rounded-full bg-emerald-400 animate-pulse delay-100" />
            <span className="w-1 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className={`space-y-0.5 min-w-0 ${onToggleStageFullscreen ? 'max-w-[calc(100%-9.75rem)] sm:max-w-[calc(100%-13.5rem)] md:max-w-[calc(100%-15.5rem)]' : ''}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-semibold text-white tracking-tight truncate">
                {displayName}
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/15 shrink-0">
                AI Host
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-medium truncate">
              {displayTitle}
            </p>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-black/45 px-2 py-1 rounded-md backdrop-blur-xs border border-white/10 shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            <span>{isSpeakerMuted ? 'Muted' : 'Audio Active'}</span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default AIAvatar;
