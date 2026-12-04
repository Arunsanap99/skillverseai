import { useState, useEffect, useRef } from 'react';

const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const FACE_LANDMARKER_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const SAMPLE_INTERVAL_MS = 2400; // Lightweight CPU monitoring (~0.4 Hz, zero GPU compositor contention)
const AWAY_STREAK_THRESHOLD = 2; // ~4.8s sustained look-away / missing face
const MULTI_FACE_THRESHOLD = 2; // ~4.8s multiple people detected
const REMINDER_COOLDOWN_MS = 12000;

/**
 * Real-time candidate monitoring & strict focus enforcement via MediaPipe Face Landmarker.
 * Detects presence, multiple faces, head direction, approximate gaze, and camera status.
 */
export const useCandidateMonitoring = ({ videoRef, isVideoMuted, enabled = true }) => {
  const [status, setStatus] = useState({
    cameraStatus: isVideoMuted ? 'muted' : 'initializing',
    monitoringReady: false,
    facePresent: true,
    faceCount: 1,
    multipleFaces: false,
    headDirection: 'center',
    gazeState: 'focused', // 'focused' | 'away' | 'unknown'
    gentleReminder: null, // string | null
    strictViolation: null, // { id, type, message, direction, count, at } | null
    violationCount: 0,
  });

  const landmarkerRef = useRef(null);
  const awayStreakRef = useRef(0);
  const multiFaceStreakRef = useRef(0);
  const focusedStreakRef = useRef(0);
  const lastReminderAtRef = useRef(0);
  const violationCountRef = useRef(0);

  const clearReminder = () => {
    setStatus((prev) => (prev.gentleReminder || prev.strictViolation ? { ...prev, gentleReminder: null, strictViolation: null } : prev));
  };

  useEffect(() => {
    if (!enabled || isVideoMuted) {
      setStatus((prev) => ({
        ...prev,
        cameraStatus: isVideoMuted ? 'muted' : 'unavailable',
        gazeState: 'unknown',
        gentleReminder: null,
      }));
      return undefined;
    }

    let cancelled = false;
    let timerId = null;

    const initAndRun = async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const { FaceLandmarker, FilesetResolver } = vision;
        if (cancelled) return;

        const fileset = await FilesetResolver.forVisionTasks(WASM_ROOT);
        const landmarker = await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: FACE_LANDMARKER_MODEL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numFaces: 3,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;

        setStatus((prev) => ({
          ...prev,
          cameraStatus: 'active',
          monitoringReady: true,
        }));

        timerId = setInterval(() => {
          const videoEl = videoRef?.current;
          if (!videoEl || videoEl.readyState < 2 || !landmarkerRef.current) return;

          try {
            const result = landmarkerRef.current.detectForVideo(videoEl, performance.now());
            const faces = result?.faceLandmarks || [];
            const faceCount = faces.length;
            const facePresent = faceCount > 0;
            const multipleFaces = faceCount > 1;

            let headDirection = 'center';
            let gazeState = facePresent ? 'focused' : 'away';

            if (facePresent) {
              const lm = faces[0];
              // Nose tip (1), Left ear/cheek (234), Right ear/cheek (454), Forehead (10), Chin (152)
              const nose = lm[1];
              const leftCheek = lm[234];
              const rightCheek = lm[454];
              const forehead = lm[10];
              const chin = lm[152];

              if (nose && leftCheek && rightCheek && forehead && chin) {
                const faceWidth = Math.max(0.01, Math.abs(rightCheek.x - leftCheek.x));
                const midX = (leftCheek.x + rightCheek.x) / 2;
                const yawOffset = (nose.x - midX) / faceWidth;

                const faceHeight = Math.max(0.01, Math.abs(chin.y - forehead.y));
                const midY = (forehead.y + chin.y) / 2;
                const pitchOffset = (nose.y - midY) / faceHeight;

                if (yawOffset > 0.16) headDirection = 'left'; // mirrored preview
                else if (yawOffset < -0.16) headDirection = 'right';
                else if (pitchOffset < -0.13) headDirection = 'up';
                else if (pitchOffset > 0.16) headDirection = 'down';

                if (headDirection !== 'center') {
                  gazeState = 'away';
                }
              }
            }

            if (multipleFaces) {
              multiFaceStreakRef.current += 1;
            } else {
              multiFaceStreakRef.current = 0;
            }

            if (gazeState === 'away' || !facePresent) {
              awayStreakRef.current += 1;
              focusedStreakRef.current = 0;
            } else {
              awayStreakRef.current = 0;
              focusedStreakRef.current += 1;
            }

            const now = Date.now();
            let nextViolation = null;
            const cooldownReady = now - lastReminderAtRef.current > REMINDER_COOLDOWN_MS;

            if (multiFaceStreakRef.current >= MULTI_FACE_THRESHOLD && cooldownReady) {
              violationCountRef.current += 1;
              lastReminderAtRef.current = now;
              nextViolation = {
                id: `v_${now}`,
                type: 'multiple-faces',
                direction: headDirection,
                count: violationCountRef.current,
                at: now,
                message: 'Strict Proctoring Notice: Multiple people detected in camera. You must remain alone during the interview.',
              };
            } else if (!facePresent && awayStreakRef.current >= AWAY_STREAK_THRESHOLD && cooldownReady) {
              violationCountRef.current += 1;
              lastReminderAtRef.current = now;
              nextViolation = {
                id: `v_${now}`,
                type: 'no-face',
                direction: 'none',
                count: violationCountRef.current,
                at: now,
                message: 'Strict Focus Restriction: Please return in front of the camera immediately. Leaving the frame is prohibited.',
              };
            } else if (gazeState === 'away' && awayStreakRef.current >= AWAY_STREAK_THRESHOLD && cooldownReady) {
              violationCountRef.current += 1;
              lastReminderAtRef.current = now;
              nextViolation = {
                id: `v_${now}`,
                type: 'away',
                direction: headDirection,
                count: violationCountRef.current,
                at: now,
                message: 'Strict Focus Restriction: Keep your eyes directly on the camera and screen. Looking outside the frame is not allowed.',
              };
            }

            const shouldAutoClearBanner = focusedStreakRef.current >= 4 && !multipleFaces && facePresent;

            setStatus((prev) => {
              const nextStrict = nextViolation || (shouldAutoClearBanner ? null : prev.strictViolation);
              const nextGentle = nextViolation?.message || (shouldAutoClearBanner ? null : prev.gentleReminder);
              if (
                prev.cameraStatus === 'active' &&
                prev.facePresent === facePresent &&
                prev.faceCount === faceCount &&
                prev.multipleFaces === multipleFaces &&
                prev.headDirection === headDirection &&
                prev.gazeState === gazeState &&
                prev.violationCount === violationCountRef.current &&
                prev.strictViolation === nextStrict &&
                prev.gentleReminder === nextGentle
              ) {
                return prev;
              }
              return {
                ...prev,
                cameraStatus: 'active',
                facePresent,
                faceCount,
                multipleFaces,
                headDirection,
                gazeState,
                violationCount: violationCountRef.current,
                strictViolation: nextStrict,
                gentleReminder: nextGentle,
              };
            });
          } catch {
            // Skip transient frame error
          }
        }, SAMPLE_INTERVAL_MS);
      } catch {
        if (!cancelled) {
          setStatus((prev) => ({
            ...prev,
            cameraStatus: isVideoMuted ? 'muted' : 'active',
            monitoringReady: false,
            gazeState: 'unknown',
          }));
        }
      }
    };

    initAndRun();

    return () => {
      cancelled = true;
      if (timerId) clearInterval(timerId);
      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {}
        landmarkerRef.current = null;
      }
    };
  }, [enabled, isVideoMuted, videoRef]);

  const resetQuestionReminder = () => {
    awayStreakRef.current = 0;
    multiFaceStreakRef.current = 0;
    focusedStreakRef.current = 0;
    clearReminder();
  };

  return {
    ...status,
    clearReminder,
    resetQuestionReminder,
  };
};
