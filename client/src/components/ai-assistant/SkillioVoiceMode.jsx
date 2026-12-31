import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Mic, MicOff, PhoneOff, RotateCcw, ChevronDown, Check, Minimize2 } from 'lucide-react';
import { voiceAgentEngine } from '../../services/voiceAgentEngine';

/**
 * SkillVerse AI — Skillio Voice Interface (Light & Dark Theme Synchronized)
 *
 * Clean, ChatGPT-Voice-inspired interface aligned to the app's light & obsidian dark tokens:
 * - Multi-tone liquid-aurora orb (blue, cyan, purple, green & subtle red) synchronized with `.dark` theme
 * - Completely still when idle, listening, or while the user speaks (0 unnecessary rotation/spinning)
 * - 60fps fluid, organic wave animation driven exclusively by Skillo's live speech audio levels
 * - Supports collapsing cleanly into a compact floating orb without interrupting the live session
 */

const VOICE_AGENTS = [
  { id: 'aarav', label: 'Aarav', gender: 'Male', languages: 'English • Hindi • Hinglish' },
  { id: 'anaya', label: 'Anaya', gender: 'Female', languages: 'Hindi • English • Hinglish' },
];

function traceSmoothClosedPath(ctx, pts) {
  const len = pts.length;
  if (len < 3) return;
  ctx.beginPath();
  const firstMidX = (pts[len - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[len - 1].y + pts[0].y) * 0.5;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < len; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % len];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

export function drawSkillioOrbFrame(
  ctx,
  {
    cssSize = 200,
    dpr = 1,
    restR = 54,
    curState = 'listening',
    muted = false,
    isDark = false,
    reducedMotion = false,
    speakEnv = 0,
    smoothedLevel = 0,
    smoothedBands = [0, 0, 0, 0],
    rawBins = [],
    energyPhase = 0,
  }
) {
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssSize, cssSize);

  const cx = cssSize / 2;
  const cy = cssSize / 2;
  const scale = restR / 54;
  const activeAmp = reducedMotion ? 0 : speakEnv;
  const isSpeaking = curState === 'speaking';
  const orbR = restR + speakEnv * (1.5 + smoothedLevel * 6.5) * scale;
  const isUnavailable = curState === 'error';
  const [bass, lowMid, highMid, treble] = smoothedBands;

  // 1. Grounded Elevation Shadow (zero-offset colored halo removed at rest per physical light craft)
  ctx.save();
  ctx.translate(cx, cy + orbR * 0.92 + 5 * scale);
  ctx.scale(1, 0.26);
  const contactGrad = ctx.createRadialGradient(0, 0, Math.max(0.5, 2 * scale), 0, 0, orbR * 0.95);
  if (isDark) {
    contactGrad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    contactGrad.addColorStop(0.6, 'rgba(2, 6, 23, 0.24)');
  } else {
    contactGrad.addColorStop(0, isUnavailable ? 'rgba(51, 65, 85, 0.16)' : 'rgba(15, 23, 42, 0.18)');
    contactGrad.addColorStop(0.58, isUnavailable ? 'rgba(51, 65, 85, 0.06)' : 'rgba(30, 58, 138, 0.07)');
  }
  contactGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = contactGrad;
  ctx.beginPath();
  ctx.arc(0, 0, orbR * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Vertical-offset sphere drop shadow in light mode (anchors weight cleanly on #FFFFFF)
  if (!isDark) {
    const dropOffset = 7 * scale;
    const dropGrad = ctx.createRadialGradient(
      cx,
      cy + 5 * scale,
      orbR * 0.68,
      cx,
      cy + dropOffset,
      orbR * 1.24
    );
    dropGrad.addColorStop(0, 'rgba(15, 23, 42, 0.11)');
    dropGrad.addColorStop(0.55, 'rgba(30, 41, 59, 0.045)');
    dropGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = dropGrad;
    ctx.beginPath();
    ctx.arc(cx, cy + dropOffset, orbR * 1.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Radiant Acoustic Aura & Fluid Organic Soundwave Contours (rendered ONLY while Skillo speaks)
  if (speakEnv > 0.008 && !muted && !isUnavailable) {
    const haloSpread = (16 + speakEnv * (14 + smoothedLevel * 14)) * scale;
    const haloR = Math.min(cssSize * 0.5 - 1, orbR + haloSpread);
    const haloGrad = ctx.createRadialGradient(cx, cy, orbR * 0.68, cx, cy, haloR);
    const lumScale = speakEnv * (0.55 + smoothedLevel * 0.45);
    const cyanAlpha = (isDark ? 0.34 : 0.22) * lumScale;
    const blueAlpha = (isDark ? 0.28 : 0.18) * lumScale;
    const purpleAlpha = (isDark ? 0.22 : 0.14) * lumScale;
    const redHintAlpha = (0.06 + treble * 0.1) * speakEnv;

    haloGrad.addColorStop(0, `rgba(6, 182, 212, ${cyanAlpha.toFixed(3)})`);
    haloGrad.addColorStop(0.45, `rgba(59, 130, 246, ${blueAlpha.toFixed(3)})`);
    haloGrad.addColorStop(0.72, `rgba(139, 92, 246, ${purpleAlpha.toFixed(3)})`);
    haloGrad.addColorStop(0.88, `rgba(244, 63, 94, ${redHintAlpha.toFixed(3)})`);
    haloGrad.addColorStop(1, isDark ? 'rgba(13, 17, 25, 0)' : 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (activeAmp > 0.01) {
    const sampleCount = 72;
    for (let rIdx = 0; rIdx < 2; rIdx += 1) {
      const bandEnergy = rIdx === 0 ? bass * 0.65 + lowMid * 0.35 : highMid * 0.6 + treble * 0.4;
      const ringBaseR = orbR + (5.5 + rIdx * 7.5 + smoothedLevel * (5 + rIdx * 4.5)) * scale;
      const ringPts = [];
      for (let i = 0; i < sampleCount; i += 1) {
        const theta = (i / sampleCount) * Math.PI * 2;
        const ripple =
          (Math.sin(theta * 3 + energyPhase * 1.05 + rIdx * 1.4) * (1.2 + bandEnergy * 5.0) +
            Math.cos(theta * 5 - energyPhase * 1.35) * (0.65 + treble * 3.0)) *
          activeAmp *
          scale;
        const radius = Math.min(cssSize * 0.5 - Math.max(1, 2 * scale), ringBaseR + ripple);
        ringPts.push({
          x: cx + Math.cos(theta) * radius,
          y: cy + Math.sin(theta) * radius,
        });
      }
      traceSmoothClosedPath(ctx, ringPts);

      const ringGrad = ctx.createLinearGradient(cx - ringBaseR, cy - ringBaseR, cx + ringBaseR, cy + ringBaseR);
      const alphaScale = activeAmp * (rIdx === 0 ? 0.64 : 0.4) * (0.35 + smoothedLevel * 0.65);
      ringGrad.addColorStop(0, `rgba(59, 130, 246, ${alphaScale.toFixed(3)})`);
      ringGrad.addColorStop(0.28, `rgba(34, 211, 238, ${alphaScale.toFixed(3)})`);
      ringGrad.addColorStop(0.55, `rgba(16, 185, 129, ${(alphaScale * 0.92).toFixed(3)})`);
      ringGrad.addColorStop(0.8, `rgba(168, 85, 247, ${alphaScale.toFixed(3)})`);
      ringGrad.addColorStop(1, `rgba(244, 63, 94, ${(alphaScale * 0.72).toFixed(3)})`);

      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = Math.max(0.75, (rIdx === 0 ? 1.55 : 1.05) * scale);
      ctx.stroke();
    }
  }

  // 3. Sculptural Optical Sphere Silhouette (exact circle when still; organic liquid flex when speaking)
  const orbPts = [];
  const orbSamples = 72;
  if (activeAmp > 0.01) {
    for (let i = 0; i < orbSamples; i += 1) {
      const theta = (i / orbSamples) * Math.PI * 2;
      const morph =
        (Math.sin(theta * 2 + energyPhase * 0.95) * (0.7 + bass * 3.6) +
          Math.cos(theta * 3 - energyPhase * 1.25) * (0.5 + lowMid * 3.1) +
          Math.sin(theta * 5 + energyPhase * 1.6) * (0.3 + highMid * 2.1)) *
        activeAmp *
        (0.28 + smoothedLevel * 0.9) *
        scale;
      const r = orbR + morph;
      orbPts.push({
        x: cx + Math.cos(theta) * r,
        y: cy + Math.sin(theta) * r,
      });
    }
  }

  const buildOrbShape = () => {
    if (orbPts.length > 0) {
      traceSmoothClosedPath(ctx, orbPts);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
    }
  };

  // Deep Sapphire-Indigo Jewel Core Fill (high figure-ground contrast in BOTH light and dark themes)
  buildOrbShape();
  const baseGrad = ctx.createRadialGradient(
    cx - orbR * 0.26,
    cy - orbR * 0.28,
    orbR * 0.06,
    cx + orbR * 0.08,
    cy + orbR * 0.08,
    orbR * 1.08
  );
  if (isUnavailable) {
    baseGrad.addColorStop(0, isDark ? '#4F5D85' : '#64748B');
    baseGrad.addColorStop(0.52, isDark ? '#232B45' : '#334155');
    baseGrad.addColorStop(1, isDark ? '#0B1222' : '#1E293B');
  } else if (muted) {
    baseGrad.addColorStop(0, isDark ? '#475569' : '#94A3B8');
    baseGrad.addColorStop(0.62, isDark ? '#1E293B' : '#475569');
    baseGrad.addColorStop(1, isDark ? '#090D16' : '#1E293B');
  } else if (isDark) {
    baseGrad.addColorStop(0, '#0F3660');
    baseGrad.addColorStop(0.42, '#0B1E45');
    baseGrad.addColorStop(0.78, '#1B1447');
    baseGrad.addColorStop(1, '#060A16');
  } else {
    baseGrad.addColorStop(0, '#0369A1');
    baseGrad.addColorStop(0.38, '#1D4ED8');
    baseGrad.addColorStop(0.74, '#1E1B4B');
    baseGrad.addColorStop(1, '#0B1120');
  }
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // 4. Clipped Optical Interior: Chromatic Caustic Pockets & Bespoke Acoustic Horizon Ribbons
  ctx.save();
  buildOrbShape();
  ctx.clip();

  const pad = 14 * scale;
  if (!muted && !isUnavailable) {
    const drift = activeAmp * (2 + smoothedLevel * 8) * scale;
    const dx1 = Math.cos(energyPhase * 0.7) * drift;
    const dy1 = Math.sin(energyPhase * 0.5) * drift;

    const blueLobe = ctx.createRadialGradient(
      cx - orbR * 0.1 + dx1 * 0.4,
      cy - orbR * 0.2 + dy1 * 0.4,
      orbR * 0.05,
      cx - orbR * 0.08 + dx1 * 0.4,
      cy - orbR * 0.14 + dy1 * 0.4,
      orbR * 0.9
    );
    blueLobe.addColorStop(0, isDark ? 'rgba(59, 130, 246, 0.64)' : 'rgba(56, 189, 248, 0.52)');
    blueLobe.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = blueLobe;
    ctx.fillRect(cx - orbR - pad, cy - orbR - pad, (orbR + pad) * 2, (orbR + pad) * 2);

    const cyanLobe = ctx.createRadialGradient(
      cx - orbR * 0.38 + dx1,
      cy - orbR * 0.34 + dy1,
      orbR * 0.04,
      cx - orbR * 0.32 + dx1,
      cy - orbR * 0.28 + dy1,
      orbR * 0.78
    );
    cyanLobe.addColorStop(0, isDark ? 'rgba(34, 211, 238, 0.76)' : 'rgba(34, 211, 238, 0.66)');
    cyanLobe.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = cyanLobe;
    ctx.fillRect(cx - orbR - pad, cy - orbR - pad, (orbR + pad) * 2, (orbR + pad) * 2);

    const greenLobe = ctx.createRadialGradient(
      cx - orbR * 0.28 - dy1 * 0.8,
      cy + orbR * 0.38 + dx1 * 0.6,
      orbR * 0.03,
      cx - orbR * 0.24 - dy1 * 0.8,
      cy + orbR * 0.34 + dx1 * 0.6,
      orbR * 0.72
    );
    greenLobe.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.64)' : 'rgba(16, 185, 129, 0.52)');
    greenLobe.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = greenLobe;
    ctx.fillRect(cx - orbR - pad, cy - orbR - pad, (orbR + pad) * 2, (orbR + pad) * 2);

    const purpleLobe = ctx.createRadialGradient(
      cx + orbR * 0.34 - dx1 * 0.7,
      cy + orbR * 0.3 - dy1 * 0.7,
      orbR * 0.04,
      cx + orbR * 0.28 - dx1 * 0.7,
      cy + orbR * 0.24 - dy1 * 0.7,
      orbR * 0.82
    );
    purpleLobe.addColorStop(0, isDark ? 'rgba(168, 85, 247, 0.72)' : 'rgba(168, 85, 247, 0.60)');
    purpleLobe.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = purpleLobe;
    ctx.fillRect(cx - orbR - pad, cy - orbR - pad, (orbR + pad) * 2, (orbR + pad) * 2);

    const redAlpha = 0.2 + speakEnv * (0.12 + treble * 0.16);
    const redLobe = ctx.createRadialGradient(
      cx + orbR * 0.4 + dy1 * 0.6,
      cy - orbR * 0.18 - dx1 * 0.5,
      orbR * 0.02,
      cx + orbR * 0.35 + dy1 * 0.6,
      cy - orbR * 0.15 - dx1 * 0.5,
      orbR * 0.58
    );
    redLobe.addColorStop(0, `rgba(244, 63, 94, ${redAlpha.toFixed(3)})`);
    redLobe.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = redLobe;
    ctx.fillRect(cx - orbR - pad, cy - orbR - pad, (orbR + pad) * 2, (orbR + pad) * 2);

    // Bespoke Acoustic Silk Ribbons (still sculptural crest at rest; fluid voice-synced ribbons when speaking)
    const span = orbR * 0.88;
    const steps = 56;
    const crestPts = [];
    for (let f = 0; f < 3; f += 1) {
      const pts = [];
      const ampY = (9 + smoothedLevel * 18) * activeAmp * (f === 0 ? 1 : f === 1 ? 0.74 : 0.5) * scale;
      const restEnvelope = f === 0 ? 0 : (f === 1 ? -3.2 : 3.2) * (1 - activeAmp * 0.65) * scale;

      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const x = cx - span + t * span * 2;
        const taper = Math.pow(Math.sin(t * Math.PI), 1.35);
        const bin = rawBins[Math.min(23, Math.floor(t * 24))] || 0;
        const harmonicWave =
          Math.sin(t * Math.PI * (3 + f) + energyPhase * (1.15 + f * 0.4)) * 0.62 +
          bin * (f === 1 ? -0.58 : 0.68);
        const y = cy + restEnvelope * taper + harmonicWave * ampY * taper;
        pts.push({ x, y });
        if (f === 0) crestPts.push({ x, y });
      }

      const filGrad = ctx.createLinearGradient(cx - span, cy, cx + span, cy);
      const restAlpha = f === 0 ? 0.68 : 0.28;
      const activeAlpha = f === 0 ? 0.95 : f === 1 ? 0.68 : 0.52;
      const alpha = restAlpha + (activeAlpha - restAlpha) * activeAmp;
      filGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      filGrad.addColorStop(0.18, `rgba(34, 211, 238, ${alpha.toFixed(3)})`);
      filGrad.addColorStop(0.46, `rgba(52, 211, 153, ${alpha.toFixed(3)})`);
      filGrad.addColorStop(0.76, `rgba(168, 85, 247, ${alpha.toFixed(3)})`);
      filGrad.addColorStop(0.92, `rgba(244, 63, 94, ${(alpha * 0.72).toFixed(3)})`);
      filGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');

      if (f === 0 && activeAmp > 0.01) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, cy);
        for (let s = 0; s < pts.length; s += 1) {
          ctx.lineTo(pts[s].x, pts[s].y);
        }
        for (let s = pts.length - 1; s >= 0; s -= 1) {
          const mirrorOffset = (cy - pts[s].y) * 0.55;
          ctx.lineTo(pts[s].x, cy + mirrorOffset);
        }
        ctx.closePath();
        const ribbonFill = ctx.createLinearGradient(cx - span, cy, cx + span, cy);
        const fillAlpha = 0.24 * activeAmp;
        ribbonFill.addColorStop(0, 'rgba(34, 211, 238, 0)');
        ribbonFill.addColorStop(0.25, `rgba(34, 211, 238, ${fillAlpha.toFixed(3)})`);
        ribbonFill.addColorStop(0.55, `rgba(52, 211, 153, ${fillAlpha.toFixed(3)})`);
        ribbonFill.addColorStop(0.82, `rgba(168, 85, 247, ${fillAlpha.toFixed(3)})`);
        ribbonFill.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = ribbonFill;
        ctx.fill();
      }

      ctx.beginPath();
      for (let s = 0; s < pts.length; s += 1) {
        if (s === 0) ctx.moveTo(pts[s].x, pts[s].y);
        else ctx.lineTo(pts[s].x, pts[s].y);
      }
      ctx.strokeStyle = filGrad;
      ctx.lineWidth = Math.max(0.8, (f === 0 ? 1.85 + activeAmp * 0.75 : 0.95 + activeAmp * 0.45) * scale);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    const midPt = crestPts[Math.floor(crestPts.length / 2)] || { x: cx, y: cy };
    const nucleusR = Math.max(4, 12 * scale);
    const nucleusGrad = ctx.createRadialGradient(midPt.x, midPt.y, Math.max(0.25, 0.5 * scale), midPt.x, midPt.y, nucleusR);
    nucleusGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    nucleusGrad.addColorStop(0.32, 'rgba(103, 232, 249, 0.42)');
    nucleusGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = nucleusGrad;
    ctx.beginPath();
    ctx.arc(midPt.x, midPt.y, nucleusR, 0, Math.PI * 2);
    ctx.fill();
  } else if (muted) {
    ctx.beginPath();
    ctx.moveTo(cx - orbR * 0.34, cy);
    ctx.lineTo(cx + orbR * 0.34, cy);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.46)';
    ctx.lineWidth = Math.max(1.1, 1.6 * scale);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 3D Sculptural Fresnel Specular Sheen (soft feathered lens curvature — NO detached double-bezel stripe)
  const sheenGrad = ctx.createRadialGradient(
    cx - orbR * 0.36,
    cy - orbR * 0.4,
    orbR * 0.02,
    cx - orbR * 0.32,
    cy - orbR * 0.34,
    orbR * 0.56
  );
  sheenGrad.addColorStop(0, isDark ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.56)');
  sheenGrad.addColorStop(0.45, isDark ? 'rgba(186, 230, 253, 0.12)' : 'rgba(186, 230, 253, 0.22)');
  sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheenGrad;
  const sheenPad = 8 * scale;
  ctx.fillRect(cx - orbR - sheenPad, cy - orbR - sheenPad, (orbR + sheenPad) * 2, (orbR + sheenPad) * 2);

  // Flush interior Fresnel edge light (clipped directly along orbR so zero gap / zero double line)
  const innerRimGrad = ctx.createLinearGradient(cx - orbR, cy - orbR, cx, cy);
  innerRimGrad.addColorStop(0, isDark ? 'rgba(224, 242, 254, 0.42)' : 'rgba(255, 255, 255, 0.62)');
  innerRimGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, orbR - 0.5 * scale), Math.PI * 1.04, Math.PI * 1.54);
  ctx.strokeStyle = innerRimGrad;
  ctx.lineWidth = Math.max(1.0, 2.2 * scale);
  ctx.lineCap = 'round';
  ctx.stroke();

  if (!muted && !isUnavailable) {
    const bounceGrad = ctx.createLinearGradient(cx, cy, cx + orbR, cy + orbR);
    bounceGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    bounceGrad.addColorStop(1, isDark ? 'rgba(244, 114, 182, 0.32)' : 'rgba(192, 132, 252, 0.36)');
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, orbR - 0.5 * scale), Math.PI * 0.08, Math.PI * 0.46);
    ctx.strokeStyle = bounceGrad;
    ctx.lineWidth = Math.max(0.9, 1.8 * scale);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.restore();

  // 5. Crisp Single-Line Optical Edge Rim
  buildOrbShape();
  if (isUnavailable) {
    ctx.strokeStyle = isDark ? 'rgba(251, 113, 133, 0.6)' : 'rgba(190, 18, 60, 0.55)';
  } else if (muted) {
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(51, 65, 85, 0.45)';
  } else {
    const rimGrad = ctx.createLinearGradient(cx - orbR, cy - orbR, cx + orbR, cy + orbR);
    const rimAlpha = isDark ? 0.58 + speakEnv * 0.32 : 0.72 + speakEnv * 0.24;
    rimGrad.addColorStop(0, `rgba(103, 232, 249, ${rimAlpha.toFixed(3)})`);
    rimGrad.addColorStop(0.36, `rgba(59, 130, 246, ${rimAlpha.toFixed(3)})`);
    rimGrad.addColorStop(0.68, `rgba(52, 211, 153, ${(rimAlpha * 0.92).toFixed(3)})`);
    rimGrad.addColorStop(1, `rgba(168, 85, 247, ${rimAlpha.toFixed(3)})`);
    ctx.strokeStyle = rimGrad;
  }
  ctx.lineWidth = Math.max(0.85, (isSpeaking ? 1.35 : 1.05) * scale);
  ctx.stroke();

  ctx.restore();
}

function avgBand(arr, start, end) {
  let sum = 0;
  const count = Math.max(1, end - start);
  for (let i = start; i < end; i += 1) {
    sum += arr[i] || 0;
  }
  return sum / count;
}

/**
 * Shared hook connecting a Canvas orb to VoiceAgentEngine live audio & theme state
 * without altering session lifecycle.
 */
function useVoiceOrbRenderer(canvasRef, { cssSize, restR }) {
  const [voiceState, setVoiceState] = useState(() => voiceAgentEngine.getState() || 'connecting');
  const [voiceAgentId, setVoiceAgentId] = useState(() => voiceAgentEngine.getVoiceAgent()?.id || 'aarav');
  const [isMicMuted, setIsMicMuted] = useState(() => Boolean(voiceAgentEngine.isMicMuted));
  const [errorMessage, setErrorMessage] = useState(() =>
    voiceAgentEngine.getState() === 'error' ? voiceAgentEngine.lastError || null : null
  );
  const [errorCode, setErrorCode] = useState(() =>
    voiceAgentEngine.getState() === 'error' ? voiceAgentEngine.lastErrorCode || null : null
  );

  const audioLevelRef = useRef(0);
  const waveformRef = useRef(new Array(24).fill(0));
  const stateRef = useRef(voiceState);
  const mutedRef = useRef(isMicMuted);
  const requestRenderRef = useRef(() => {});
  const isDarkRef = useRef(
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  stateRef.current = voiceState;
  mutedRef.current = isMicMuted;

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const syncTheme = () => {
      isDarkRef.current = document.documentElement.classList.contains('dark');
      requestRenderRef.current();
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const unsubState = voiceAgentEngine.on('state_change', ({ state, error, code }) => {
      stateRef.current = state;
      setVoiceState(state);
      if (state !== 'speaking') {
        audioLevelRef.current = 0;
      }
      if (error) {
        setErrorMessage(error);
        setErrorCode(code || null);
      } else if (state !== 'error') {
        setErrorMessage(null);
        setErrorCode(null);
      }
      requestRenderRef.current();
    });

    const unsubLevel = voiceAgentEngine.on('audio_level', ({ level, waveform }) => {
      if (stateRef.current === 'speaking') {
        audioLevelRef.current = level || 0;
        if (Array.isArray(waveform) && waveform.length > 0) {
          waveformRef.current = waveform;
        }
        requestRenderRef.current();
      } else {
        audioLevelRef.current = 0;
      }
    });

    const unsubMute = voiceAgentEngine.on('mic_muted', (muted) => {
      const nextMuted = Boolean(muted);
      mutedRef.current = nextMuted;
      setIsMicMuted(nextMuted);
      requestRenderRef.current();
    });

    const unsubVoice = voiceAgentEngine.on('voice_agent_changed', ({ voiceAgent }) => {
      if (voiceAgent?.id) {
        setVoiceAgentId(voiceAgent.id);
      }
    });

    const currentEngineState = voiceAgentEngine.getState();
    if (currentEngineState) {
      stateRef.current = currentEngineState;
      setVoiceState(currentEngineState);
      if (currentEngineState === 'error') {
        setErrorMessage(voiceAgentEngine.lastError || null);
        setErrorCode(voiceAgentEngine.lastErrorCode || null);
      }
    }
    const nextMuted = Boolean(voiceAgentEngine.isMicMuted);
    mutedRef.current = nextMuted;
    setIsMicMuted(nextMuted);
    requestRenderRef.current();

    return () => {
      unsubState();
      unsubLevel();
      unsubMute();
      unsubVoice();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = cssSize * dpr;
    canvas.height = cssSize * dpr;

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let animId = null;
    let energyPhase = 0;
    let smoothedLevel = 0;
    let speakEnv = 0;
    const smoothedBands = [0, 0, 0, 0];

    const draw = () => {
      animId = null;

      const curState = stateRef.current;
      const muted = mutedRef.current && curState === 'listening';
      const isDark = isDarkRef.current;
      const reducedMotion = Boolean(motionQuery?.matches);
      const isSpeaking = curState === 'speaking';

      const rawBins = waveformRef.current;
      const targetLevel = isSpeaking ? Math.max(0.08, Math.min(1, audioLevelRef.current)) : 0;
      const targetEnv = isSpeaking ? 1 : 0;

      smoothedLevel += (targetLevel - smoothedLevel) * (isSpeaking ? 0.25 : 0.14);
      speakEnv += (targetEnv - speakEnv) * (isSpeaking ? 0.22 : 0.12);

      const targetBands = isSpeaking
        ? [
            avgBand(rawBins, 0, 5),
            avgBand(rawBins, 5, 11),
            avgBand(rawBins, 11, 17),
            avgBand(rawBins, 17, 24),
          ]
        : [0, 0, 0, 0];

      for (let b = 0; b < 4; b += 1) {
        smoothedBands[b] += (targetBands[b] - smoothedBands[b]) * (isSpeaking ? 0.28 : 0.14);
      }

      const settled =
        !isSpeaking &&
        speakEnv < 0.004 &&
        smoothedLevel < 0.004 &&
        smoothedBands[0] < 0.004;

      if (settled) {
        speakEnv = 0;
        smoothedLevel = 0;
        smoothedBands[0] = 0;
        smoothedBands[1] = 0;
        smoothedBands[2] = 0;
        smoothedBands[3] = 0;
      }

      if (isSpeaking && !reducedMotion && speakEnv > 0.005) {
        energyPhase += 0.048 + smoothedLevel * 0.165;
      }

      drawSkillioOrbFrame(ctx, {
        cssSize,
        dpr,
        restR,
        curState,
        muted,
        isDark,
        reducedMotion,
        speakEnv,
        smoothedLevel,
        smoothedBands,
        rawBins,
        energyPhase,
      });

      if (isSpeaking || !settled) {
        animId = requestAnimationFrame(draw);
      }
    };

    requestRenderRef.current = () => {
      if (!animId) {
        animId = requestAnimationFrame(draw);
      }
    };

    requestRenderRef.current();

    return () => {
      requestRenderRef.current = () => {};
      if (animId) cancelAnimationFrame(animId);
    };
  }, [canvasRef, cssSize, restR]);

  return {
    voiceState,
    voiceAgentId,
    setVoiceAgentId,
    isMicMuted,
    setIsMicMuted,
    errorMessage,
    setErrorMessage,
    errorCode,
    setErrorCode,
  };
}

export const MinimizedVoiceOrb = ({ onRestore, statusText = 'Listening' }) => {
  const miniCanvasRef = useRef(null);
  useVoiceOrbRenderer(miniCanvasRef, { cssSize: 48, restR: 16 });

  return (
    <button
      type="button"
      onClick={onRestore}
      aria-label={`Restore voice agent (${statusText})`}
      title={`${statusText} — Tap to restore voice mode`}
      className="pointer-events-auto relative w-12 h-12 rounded-full flex items-center justify-center bg-white/85 dark:bg-[#161D2E]/85 backdrop-blur-md border border-[#DCE3EE] dark:border-[#303C50] shadow-[0_8px_24px_-4px_rgba(15,23,42,0.22)] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.72)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 shrink-0"
    >
      <canvas
        ref={miniCanvasRef}
        className="w-12 h-12 block pointer-events-none"
      />
    </button>
  );
};

export const SkillioVoiceMode = ({
  onCloseVoiceMode,
  onMinimizeVoiceMode,
  onAppendMessage,
  getConversationHistory,
  activeContext,
  modelPreference = 'auto',
  onSwitchModelPreference,
  pendingConfirmation = false,
  isExecutingAction = false,
}) => {
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);

  const canvasRef = useRef(null);
  const voiceMenuRef = useRef(null);

  const {
    voiceState,
    voiceAgentId,
    setVoiceAgentId,
    isMicMuted,
    setIsMicMuted,
    errorMessage,
    setErrorMessage,
    errorCode,
    setErrorCode,
  } = useVoiceOrbRenderer(canvasRef, { cssSize: 200, restR: 54 });

  const startLiveSession = (overridePreference = null) => {
    setErrorMessage(null);
    setErrorCode(null);
    voiceAgentEngine.startSession({
      onTurnComplete: ({ role, content }) => {
        if (typeof onAppendMessage === 'function') {
          onAppendMessage(role, content);
        }
      },
      getConversationHistory,
      activeContext,
      modelPreference: overridePreference || modelPreference || 'auto',
    });
  };

  // Start session ONLY if no live session exists yet (preserves live session across minimize/restore)
  useEffect(() => {
    const currentEngineState = voiceAgentEngine.getState();
    if (!currentEngineState || currentEngineState === 'idle') startLiveSession();
  }, []);

  // Close voice dropdown on outside click or Escape
  useEffect(() => {
    if (!showVoiceMenu) return;
    const handlePointer = (e) => {
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target)) {
        setShowVoiceMenu(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setShowVoiceMenu(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showVoiceMenu]);

  const handleToggleMute = () => {
    const next = !isMicMuted;
    setIsMicMuted(next);
    voiceAgentEngine.setMicMuted(next);
  };

  const handleEndConversation = () => {
    try {
      voiceAgentEngine?.stopSession?.();
    } catch (err) {
      console.warn('[SkillioVoiceMode] Error ending conversation:', err);
    }
    if (typeof onCloseVoiceMode === 'function') {
      onCloseVoiceMode();
    }
  };

  const handleOrbTap = () => {
    if (voiceState === 'speaking') {
      voiceAgentEngine.handleBargeIn();
    } else if (voiceState === 'error') {
      startLiveSession();
    }
  };

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const statusLabel =
    isOffline ? 'Offline' : voiceState === 'error'
      ? 'Voice unavailable'
      : voiceState === 'connecting'
        ? 'Connecting...'
        : voiceState === 'reconnecting'
          ? 'Reconnecting'
          : isExecutingAction
            ? 'Executing'
            : pendingConfirmation
              ? 'Awaiting Confirmation'
              : voiceState === 'thinking'
                ? 'Understanding'
                : voiceState === 'speaking'
                  ? 'Speaking'
                  : isMicMuted
                    ? 'Muted'
                    : 'Listening';

  const statusDotClass =
    isOffline || voiceState === 'error'
      ? 'bg-rose-500'
      : voiceState === 'connecting' || voiceState === 'reconnecting' || pendingConfirmation
        ? 'bg-amber-500'
        : isExecutingAction || voiceState === 'speaking'
          ? 'bg-cyan-400'
          : 'bg-emerald-400';

  const currentAgent = VOICE_AGENTS.find((v) => v.id === voiceAgentId) || VOICE_AGENTS[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full h-full flex flex-col items-center justify-between bg-white dark:bg-[#161D2E] text-slate-900 dark:text-[#F4F6FC] px-4 py-5 sm:px-6 sm:py-6 select-none overflow-y-auto overscroll-contain">
        {/* Top Bar: Minimize Control, Minimal System Status (when needed) & Custom Animated Voice Dropdown */}
        <div className="w-full flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {typeof onMinimizeVoiceMode === 'function' && (
              <button
                type="button"
                onClick={onMinimizeVoiceMode}
                aria-label="Minimize voice agent"
                title="Minimize to chat"
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] bg-slate-100/80 dark:bg-[#1B2436] hover:bg-slate-200/80 dark:hover:bg-[#222E45] border border-slate-200/70 dark:border-[#303C50] transition-colors active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 shrink-0"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Minimize</span>
              </button>
            )}

            {statusLabel && (
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/90 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-xs font-medium text-slate-700 dark:text-slate-200"
                role="status"
                aria-live="polite"
              >
                <span className={`w-2.5 h-2.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
                <span role="status">{statusLabel}</span>
              </div>
            )}
          </div>

          <div className="relative shrink-0" ref={voiceMenuRef}>
            <button
              type="button"
              onClick={() => setShowVoiceMenu((v) => !v)}
              aria-label="Select voice"
              aria-haspopup="listbox"
              aria-expanded={showVoiceMenu}
              className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A8B5CA] cursor-pointer py-1.5 px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
            >
              <span>{currentAgent.label}</span>
              <span className="text-[10px] opacity-60 font-normal">({currentAgent.gender})</span>
              <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform duration-150 ${showVoiceMenu ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showVoiceMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 top-full mt-1.5 z-30 w-52 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white/95 dark:bg-[#161D2E]/95 backdrop-blur-xl shadow-lg p-1.5 space-y-0.5"
                  role="listbox"
                  aria-label="Voice selection"
                >
                  {VOICE_AGENTS.map((v) => {
                    const isSelected = v.id === voiceAgentId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setVoiceAgentId(v.id);
                          voiceAgentEngine.setVoiceAgent(v.id);
                          setShowVoiceMenu(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs leading-snug">
                            {v.label}{' '}
                            <span className="opacity-60 font-normal">({v.gender})</span>
                          </div>
                          <div className="text-[10px] opacity-60 truncate mt-0.5">
                            {v.languages}
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Central Audio-Reactive Orb & Error Recovery (No status clutter or overlapping live transcripts) */}
        <div className="flex-1 w-full flex flex-col items-center justify-center gap-3 my-2">
          <button
            type="button"
            onClick={handleOrbTap}
            disabled={voiceState !== 'speaking' && voiceState !== 'error'}
            className="relative w-[clamp(104px,23dvh,192px)] aspect-square rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 shrink-0"
            aria-label={
              voiceState === 'speaking'
                ? 'Interrupt Skillio'
                : voiceState === 'error'
                  ? 'Retry voice session'
                  : 'Skillio voice orb'
            }
          >
            <canvas
              ref={canvasRef}
              className="w-[clamp(104px,23dvh,192px)] aspect-square block pointer-events-none"
            />
          </button>

          {errorMessage && (
            <div className="w-full max-w-[340px] rounded-2xl border border-app-border bg-app-card px-4 py-3.5 text-center shadow-sm flex flex-col items-center justify-center gap-2.5">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-app-text leading-snug">Connection lost</p>
                <p className="text-xs text-app-muted leading-relaxed">{errorMessage}</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-center pt-0.5">
                <button
                  type="button"
                  onClick={() => startLiveSession()}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
                {errorCode === 'PROVIDER_QUOTA_EXHAUSTED' && typeof onSwitchModelPreference === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchModelPreference('auto');
                      startLiveSession('auto');
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-secondary hover:bg-app-hover text-app-text border border-app-border text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>Use Auto Router</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {!errorMessage && <p className="text-center text-xs text-app-muted">
          {isMicMuted ? 'Unmute to speak' : voiceState === 'speaking' ? 'Tap the orb to interrupt' : voiceState === 'listening' ? 'Speak naturally. Pause when you finish.' : ''}
        </p>}
        {/* Bottom Controls: Tactile Mute & End Conversation */}
        <div className="w-full flex items-center justify-center gap-4 pt-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            className={`h-12 px-5 rounded-full border text-xs font-medium flex items-center gap-2 transition-[background-color,border-color,transform] duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              isMicMuted
                ? 'bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400'
                : 'bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200/80 dark:hover:bg-[#222E45] border-[#DCE3EE] dark:border-[#303C50] text-slate-800 dark:text-[#F4F6FC]'
            }`}
            aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
            aria-pressed={isMicMuted}
          >
            {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isMicMuted ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={handleEndConversation}
            className="h-12 px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium flex items-center gap-2 transition-[background-color,transform] duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 shadow-sm"
            aria-label="End conversation"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End</span>
          </button>
        </div>
      </div>
    </MotionConfig>
  );
};

export const ChatGPTVoiceMode = SkillioVoiceMode;
export default SkillioVoiceMode;
