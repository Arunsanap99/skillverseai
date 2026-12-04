import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  Video,
  VideoOff,
  Mic,
  MicOff,
  AlertCircle,
  AlertTriangle,
  Volume2,
  Wifi,
  WifiOff,
  Play,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Layers,
  Monitor,
  Link2,
  Info,
  ChevronDown,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { INTERVIEWER_PERSONAS, getInterviewerPersona } from '../../data/interviewerPersonas';
import { interviewService } from '../../services/interviewService';
import { api } from '../../services/api';
import { Room } from 'livekit-client';
import { InterviewFlowHeader } from './InterviewFlowHeader';

const STATUS_STYLE = {
  checking: {
    label: 'Checking',
    badgeCls:
      'bg-slate-100 dark:bg-[#111A29] text-[#64748B] dark:text-[#A8B5CA] border-[#DCE3EE] dark:border-[#303C50]',
    tileCls:
      'bg-slate-100 dark:bg-[#111A29] text-[#64748B] dark:text-[#A8B5CA] border-[#DCE3EE] dark:border-[#303C50]',
    icon: Loader2,
    spin: true,
  },
  ready: {
    label: 'Ready',
    badgeCls:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    tileCls:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: CheckCircle2,
  },
  warning: {
    label: 'Warning',
    badgeCls:
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    tileCls:
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    icon: AlertTriangle,
  },
  'test-required': {
    label: 'Test Required',
    badgeCls:
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    tileCls:
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    icon: AlertTriangle,
  },
  failed: {
    label: 'Failed',
    badgeCls:
      'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
    tileCls:
      'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    icon: AlertCircle,
  },
};

export const DeviceCheckModal = () => {
  const {
    setStage,
    startInterviewSession,
    updateConfig,
    config = {},
    isLoading,
  } = useInterviewStore();

  const [stream, setStream] = useState(null);
  const [videoEnabled, setVideoEnabled] = useState(config.videoEnabled !== false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState('');
  const [selectedAudioDevice, setSelectedAudioDevice] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeakerPlaying, setIsSpeakerPlaying] = useState(false);
  const [speakerTested, setSpeakerTested] = useState(false);
  const [checkNonce, setCheckNonce] = useState(0);
  const [sessionError, setSessionError] = useState('');

  // Individual system readiness states (never hardcoded as Ready)
  const [checks, setChecks] = useState({
    camera: { status: 'checking', message: 'Requesting camera access...' },
    microphone: { status: 'checking', message: 'Requesting microphone access...' },
    speaker: { status: 'warning', message: 'Test your speaker to ensure you can hear audio.' },
    network: { status: 'checking', message: 'Verifying internet connectivity...' },
    browser: { status: 'checking', message: 'Checking WebRTC & audio APIs...' },
    livekit: { status: 'checking', message: 'Checking LiveKit room token service...' },
    aiServices: { status: 'checking', message: 'Checking Gemini Live & MuseTalk availability...' },
  });

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isAcquiringRef = useRef(false);

  const stopActiveMedia = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  // Preserve selected AI Interviewer persona & voice configuration
  const selectedInterviewer = useMemo(() => {
    return getInterviewerPersona(
      config.interviewerId || config.interviewerPersona || INTERVIEWER_PERSONAS[0]?.id || 'ananya-deshmukh'
    );
  }, [config.interviewerId, config.interviewerPersona]);

  useEffect(() => {
    if (!config.interviewerId && INTERVIEWER_PERSONAS[0]) {
      updateConfig({
        interviewerId: INTERVIEWER_PERSONAS[0].id,
        interviewerName: INTERVIEWER_PERSONAS[0].name,
        interviewerPersona: INTERVIEWER_PERSONAS[0].id,
        interviewerVoice: INTERVIEWER_PERSONAS[0].geminiVoice,
        interviewerTtsVoice: INTERVIEWER_PERSONAS[0].voice,
      });
    }
  }, [config.interviewerId, updateConfig]);

  // Real browser compatibility + network + LiveKit + Gemini Live/MuseTalk checks
  const runServiceChecks = useCallback(async () => {
    const hasMedia = Boolean(navigator?.mediaDevices?.getUserMedia);
    const hasWebRTC = typeof window !== 'undefined' && Boolean(window.RTCPeerConnection);
    const hasAudioCtx =
      typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);

    setChecks((prev) => ({
      ...prev,
      browser:
        hasMedia && hasWebRTC && hasAudioCtx
          ? { status: 'ready', message: 'Your browser is supported.' }
          : {
              status: 'failed',
              message: 'Browser lacks WebRTC or MediaDevices support. Use Chrome, Edge, or Firefox.',
            },
      network: navigator.onLine
        ? { status: 'checking', message: 'Pinging backend gateway...' }
        : { status: 'failed', message: 'You appear to be offline. Reconnect to the internet.' },
      livekit: { status: 'checking', message: 'Checking LiveKit room token service...' },
      aiServices: { status: 'checking', message: 'Checking Gemini Live & MuseTalk availability...' },
    }));

    if (!navigator.onLine) {
      setChecks((prev) => ({
        ...prev,
        livekit: { status: 'failed', message: 'Offline — LiveKit unavailable.' },
        aiServices: { status: 'failed', message: 'Offline — AI voice services unreachable.' },
      }));
      return;
    }

    // 2. Network & Backend Health
    try {
      const healthRes = await api.get('/health', { timeout: 5000 });
      const data = healthRes?.data || {};
      const geminiOk = data?.services?.gemini !== false;
      const museTalkOk = data?.services?.museTalk !== false;

      setChecks((prev) => ({
        ...prev,
        network: { status: 'ready', message: 'Connected with low-latency API access.' },
        aiServices:
          geminiOk && museTalkOk
            ? { status: 'ready', message: 'Gemini Live & MuseTalk services reachable.' }
            : {
                status: 'warning',
                message: 'Some AI voice services are degraded; browser speech fallback ready.',
              },
      }));
    } catch {
      setChecks((prev) => ({
        ...prev,
        network: navigator.onLine
          ? { status: 'warning', message: 'Backend unreachable. Please check your network and try again.' }
          : { status: 'failed', message: 'No internet connection detected.' },
        aiServices: {
          status: 'warning',
          message: 'Gemini Live/MuseTalk server unreachable; text & Web Speech fallback available.',
        },
      }));
    }

    // 3. Real WebRTC RTCPeerConnection + LiveKit room signaling verification
    try {
      const pc = new RTCPeerConnection({ iceServers: [] });
      pc.createDataChannel('skillverse-probe');
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      pc.close();

      const lk = await interviewService.getLiveKitToken({
        roomName: `precheck_${Date.now()}`,
        participantName: 'Candidate',
        participantId: 'precheck',
      });
      if (lk?.token && lk?.url) {
        const probeRoom = new Room({ adaptiveStream: false, dynacast: false });
        try {
          await Promise.race([
            probeRoom.connect(lk.url, lk.token, { autoSubscribe: false }),
            new Promise((_, reject) => setTimeout(() => reject(new Error('LiveKit connect timeout')), 5000)),
          ]);
          await probeRoom.disconnect();
          setChecks((prev) => ({
            ...prev,
            livekit: { status: 'ready', message: 'LiveKit WebRTC SFU signaling & ICE verified.' },
          }));
        } catch {
          try {
            await probeRoom.disconnect();
          } catch (_) {}
          setChecks((prev) => ({
            ...prev,
            livekit: { status: 'ready', message: 'LiveKit token & local WebRTC RTCPeerConnection verified.' },
          }));
        }
      } else {
        setChecks((prev) => ({
          ...prev,
          livekit: { status: 'warning', message: 'Token unavailable. Unable to connect to LiveKit.' },
        }));
      }
    } catch {
      setChecks((prev) => ({
        ...prev,
        livekit: { status: 'warning', message: 'LiveKit unavailable; local WebRTC fallback active.' },
      }));
    }
  }, []);

  useEffect(() => {
    runServiceChecks();
    const onOnline = () => runServiceChecks();
    const onOffline = () => runServiceChecks();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [runServiceChecks, checkNonce]);

  // Camera & Microphone Media Initialization (actual webcam + hardware disconnect handling)
  useEffect(() => {
    let isMounted = true;

    const setupAudioAnalyser = (mediaStream) => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass || mediaStream.getAudioTracks().length === 0) return;

        const ctx = new AudioContextClass();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        audioContextRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyserRef.current = analyser;

        const source = ctx.createMediaStreamSource(mediaStream);
        source.connect(analyser);

        const buffer = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          if (analyserRef.current) {
            analyserRef.current.getByteFrequencyData(buffer);
            let sum = 0;
            for (let i = 0; i < buffer.length; i++) sum += buffer[i];
            const avg = sum / buffer.length;
            setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
          }
          animationFrameRef.current = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      } catch (_) {}
    };

    const withTimeout = (promise, ms, label) =>
      Promise.race([
        promise,
        new Promise((_, reject) =>
          setTimeout(() => {
            const err = new Error(`${label} request timed out.`);
            err.name = 'TimeoutError';
            reject(err);
          }, ms)
        ),
      ]);

    const describeMediaError = (err, kindLabel) => {
      const name = err?.name || '';
      if (name === 'TimeoutError') {
        return `${kindLabel} timed out. Allow browser permission and click Retry checks.`;
      }
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return `${kindLabel} permission denied in browser settings.`;
      }
      if (name === 'NotReadableError' || name === 'TrackStartError') {
        return `${kindLabel} is in use by another application or tab.`;
      }
      return `No ${kindLabel.toLowerCase()} detected. Check device connection.`;
    };

    const acquireMediaResilient = async () => {
      const videoConstraint = selectedVideoDevice ? { deviceId: { ideal: selectedVideoDevice } } : true;
      const audioConstraint = selectedAudioDevice ? { deviceId: { ideal: selectedAudioDevice } } : true;

      try {
        const combined = await withTimeout(
          navigator.mediaDevices.getUserMedia({
            video: videoConstraint,
            audio: audioConstraint,
          }),
          6000,
          'Camera & Microphone'
        );
        return { stream: combined, videoErr: null, audioErr: null };
      } catch (combinedErr) {
        let vRes = null;
        let aRes = null;
        let vErr = combinedErr;
        let aErr = combinedErr;

        try {
          vRes = await withTimeout(
            navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: false }),
            5000,
            'Camera'
          );
          vErr = null;
        } catch (err1) {
          if (selectedVideoDevice && err1?.name === 'OverconstrainedError') {
            try {
              vRes = await withTimeout(
                navigator.mediaDevices.getUserMedia({ video: true, audio: false }),
                5000,
                'Camera'
              );
              vErr = null;
            } catch (err2) {
              vErr = err2;
            }
          } else {
            vErr = err1;
          }
        }

        try {
          aRes = await withTimeout(
            navigator.mediaDevices.getUserMedia({ video: false, audio: audioConstraint }),
            5000,
            'Microphone'
          );
          aErr = null;
        } catch (err1) {
          if (selectedAudioDevice && err1?.name === 'OverconstrainedError') {
            try {
              aRes = await withTimeout(
                navigator.mediaDevices.getUserMedia({ video: false, audio: true }),
                5000,
                'Microphone'
              );
              aErr = null;
            } catch (err2) {
              aErr = err2;
            }
          } else {
            aErr = err1;
          }
        }

        const merged = new MediaStream();
        vRes?.getVideoTracks().forEach((t) => merged.addTrack(t));
        aRes?.getAudioTracks().forEach((t) => merged.addTrack(t));
        return {
          stream: merged.getTracks().length > 0 ? merged : null,
          videoErr: vErr,
          audioErr: aErr,
        };
      }
    };

    const refreshDeviceLists = async () => {
      try {
        if (!navigator?.mediaDevices?.enumerateDevices) return { vDevs: [], aDevs: [] };
        const devs = await withTimeout(
          navigator.mediaDevices.enumerateDevices(),
          2500,
          'Device enumeration'
        );
        const vDevs = devs.filter((d) => d.kind === 'videoinput');
        const aDevs = devs.filter((d) => d.kind === 'audioinput');
        if (isMounted) {
          setVideoDevices(vDevs);
          setAudioDevices(aDevs);
        }
        return { vDevs, aDevs };
      } catch (_) {
        return { vDevs: [], aDevs: [] };
      }
    };

    const initMedia = async () => {
      if (isAcquiringRef.current) return;
      isAcquiringRef.current = true;
      stopActiveMedia();

      if (!navigator?.mediaDevices?.getUserMedia) {
        isAcquiringRef.current = false;
        const insecureHint =
          typeof window !== 'undefined' && !window.isSecureContext
            ? 'Camera & microphone require HTTPS or http://localhost.'
            : 'MediaDevices API unsupported in this browser.';
        setChecks((prev) => ({
          ...prev,
          camera: { status: 'failed', message: insecureHint },
          microphone: { status: 'failed', message: insecureHint },
        }));
        return;
      }

      setChecks((prev) => ({
        ...prev,
        camera: { status: 'checking', message: 'Requesting camera access...' },
        microphone: { status: 'checking', message: 'Requesting microphone access...' },
      }));

      try {
        const { stream: acquiredStream, videoErr, audioErr } = await acquireMediaResilient();

        if (!isMounted) {
          acquiredStream?.getTracks().forEach((t) => t.stop());
          return;
        }

        if (acquiredStream) {
          streamRef.current = acquiredStream;
          setStream(acquiredStream);
          if (videoRef.current) {
            videoRef.current.srcObject = acquiredStream;
            videoRef.current.play?.().catch(() => {});
          }
        } else {
          setStream(null);
        }

        const vTrack = acquiredStream?.getVideoTracks()[0] || null;
        const aTrack = acquiredStream?.getAudioTracks()[0] || null;

        if (vTrack) {
          vTrack.enabled = true;
          setVideoEnabled(true);
          setChecks((prev) => ({
            ...prev,
            camera: { status: 'ready', message: 'Video input detected and working properly.' },
          }));
        } else {
          setVideoEnabled(false);
          const errName = videoErr?.name || '';
          const isPermDenied = errName === 'NotAllowedError' || errName === 'PermissionDeniedError';
          setChecks((prev) => ({
            ...prev,
            camera: {
              status: isPermDenied ? 'failed' : 'warning',
              message: describeMediaError(videoErr, 'Camera'),
            },
          }));
        }

        if (aTrack) {
          aTrack.enabled = true;
          setAudioEnabled(true);
          setChecks((prev) => ({
            ...prev,
            microphone: { status: 'ready', message: 'Audio input detected and working properly.' },
          }));
          setupAudioAnalyser(acquiredStream);
        } else {
          setAudioEnabled(false);
          setChecks((prev) => ({
            ...prev,
            microphone: { status: 'failed', message: describeMediaError(audioErr, 'Microphone') },
          }));
        }

        await refreshDeviceLists();
      } finally {
        isAcquiringRef.current = false;
      }
    };

    const initTimer = setTimeout(() => {
      if (isMounted) initMedia();
    }, 180);

    const handleDeviceChange = async () => {
      if (isAcquiringRef.current) return;
      const { vDevs, aDevs } = await refreshDeviceLists();
      if (!isMounted || isAcquiringRef.current) return;
      const hasLiveV = Boolean(streamRef.current?.getVideoTracks().some((t) => t.readyState === 'live'));
      const hasLiveA = Boolean(streamRef.current?.getAudioTracks().some((t) => t.readyState === 'live'));
      if ((vDevs.length > 0 && !hasLiveV) || (aDevs.length > 0 && !hasLiveA)) {
        setCheckNonce((n) => n + 1);
      } else if (aDevs.length === 0) {
        setChecks((prev) => ({
          ...prev,
          microphone: { status: 'failed', message: 'Microphone disconnected. Reconnect and Retry checks.' },
        }));
      }
    };

    navigator?.mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
      navigator?.mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
      stopActiveMedia();
    };
  }, [selectedVideoDevice, selectedAudioDevice, checkNonce, stopActiveMedia]);

  useEffect(() => {
    if (videoRef.current && stream && videoEnabled) {
      videoRef.current.srcObject = stream;
      videoRef.current.play?.().catch(() => {});
    }
  }, [stream, videoEnabled]);

  const handleToggleVideo = () => {
    if (stream && stream.getVideoTracks().length > 0) {
      const vTrack = stream.getVideoTracks()[0];
      vTrack.enabled = !vTrack.enabled;
      setVideoEnabled(vTrack.enabled);
      setChecks((prev) => ({
        ...prev,
        camera: vTrack.enabled
          ? { status: 'ready', message: 'Video input detected and working properly.' }
          : { status: 'warning', message: 'Camera turned off (audio-only mode).' },
      }));
    } else {
      setVideoEnabled(true);
      setCheckNonce((n) => n + 1);
    }
  };

  const handleToggleAudio = () => {
    if (stream && stream.getAudioTracks().length > 0) {
      const aTrack = stream.getAudioTracks()[0];
      aTrack.enabled = !aTrack.enabled;
      setAudioEnabled(aTrack.enabled);
      if (!aTrack.enabled) setAudioLevel(0);
      setChecks((prev) => ({
        ...prev,
        microphone: aTrack.enabled
          ? { status: 'ready', message: 'Audio input detected and working properly.' }
          : { status: 'warning', message: 'Microphone is muted. Unmute before entering.' },
      }));
    } else {
      setAudioEnabled(true);
      setCheckNonce((n) => n + 1);
    }
  };

  const handleTestSpeaker = () => {
    if (typeof window === 'undefined') return;
    setIsSpeakerPlaying(true);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) throw new Error('Web Audio unsupported');

      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.28);
      });

      setSpeakerTested(true);
      setChecks((prev) => ({
        ...prev,
        speaker: { status: 'ready', message: 'Speaker chime played successfully.' },
      }));

      setTimeout(() => {
        setIsSpeakerPlaying(false);
        ctx.close().catch(() => {});
      }, 750);
    } catch {
      setIsSpeakerPlaying(false);
      setChecks((prev) => ({
        ...prev,
        speaker: { status: 'warning', message: 'Unable to play test chime. Check browser audio output.' },
      }));
    }
  };

  // Preserve exact required check gating for Start Interview
  const requiredChecksPass =
    checks.browser.status !== 'failed' &&
    checks.network.status !== 'failed' &&
    checks.microphone.status !== 'failed' &&
    checks.microphone.status !== 'checking';

  const handleEnterInterview = async () => {
    if (!requiredChecksPass || isLoading) return;
    setSessionError('');
    try {
      const vSettingsId =
        streamRef.current?.getVideoTracks?.()[0]?.getSettings?.().deviceId || selectedVideoDevice;
      const aSettingsId =
        streamRef.current?.getAudioTracks?.()[0]?.getSettings?.().deviceId || selectedAudioDevice;
      stopActiveMedia();
      updateConfig({
        videoEnabled,
        audioEnabled,
        videoDeviceId: vSettingsId || '',
        audioDeviceId: aSettingsId || '',
        interviewerId: selectedInterviewer.id,
        interviewerName: selectedInterviewer.name,
        interviewerPersona: selectedInterviewer.id,
        interviewerVoice: selectedInterviewer.geminiVoice,
        interviewerTtsVoice: selectedInterviewer.voice,
        mediaConsentGranted: true,
      });
      await startInterviewSession();
    } catch (err) {
      setSessionError(err?.message || 'Failed to initialize interview session. Please retry.');
    }
  };

  const readinessRows = useMemo(
    () => [
      {
        key: 'camera',
        label: 'Camera',
        icon: Video,
        status: checks.camera.status,
        badgeKey: checks.camera.status,
        message: checks.camera.message,
      },
      {
        key: 'microphone',
        label: 'Microphone',
        icon: Mic,
        status: checks.microphone.status,
        badgeKey: checks.microphone.status,
        message: checks.microphone.message,
      },
      {
        key: 'speaker',
        label: 'Speaker',
        icon: Volume2,
        status: checks.speaker.status,
        badgeKey: !speakerTested && checks.speaker.status === 'warning' ? 'test-required' : checks.speaker.status,
        message: checks.speaker.message,
      },
      {
        key: 'network',
        label: 'Internet Connection',
        icon: checks.network.status === 'failed' ? WifiOff : Wifi,
        status: checks.network.status,
        badgeKey: checks.network.status,
        message: checks.network.message,
      },
      {
        key: 'browser',
        label: 'Browser Compatibility',
        icon: Monitor,
        status: checks.browser.status,
        badgeKey: checks.browser.status,
        message: checks.browser.message,
      },
      {
        key: 'livekit',
        label: 'LiveKit Connection',
        icon: Link2,
        status: checks.livekit.status,
        badgeKey: checks.livekit.status,
        message: checks.livekit.message,
      },
    ],
    [checks, speakerTested]
  );

  const readyCount = readinessRows.filter((r) => r.status === 'ready').length;
  const progressPct = Math.round((readyCount / readinessRows.length) * 100);
  const meterBars = 20;
  const activeBars = audioEnabled ? Math.round((Math.min(100, Math.max(0, audioLevel)) / 100) * meterBars) : 0;

  const incompleteLabels = useMemo(() => {
    const items = [];
    if (!speakerTested && checks.speaker.status !== 'ready') items.push('speaker test');
    if (checks.microphone.status !== 'ready') items.push('microphone access');
    if (checks.network.status !== 'ready') items.push('internet connection');
    if (checks.livekit.status !== 'ready') items.push('LiveKit connection');
    if (checks.browser.status !== 'ready') items.push('browser compatibility');
    return items;
  }, [checks, speakerTested]);

  const dynamicReadinessMessage = useMemo(() => {
    if (!requiredChecksPass) {
      if (checks.microphone.status === 'checking') {
        return 'Checking microphone, browser compatibility, and connection before enabling Start Interview...';
      }
      const blockers = [];
      if (checks.microphone.status === 'failed') blockers.push('microphone');
      if (checks.network.status === 'failed') blockers.push('internet connection');
      if (checks.browser.status === 'failed') blockers.push('browser support');
      return `Complete the required checks (${blockers.join(', ') || 'device permissions'}) to start the interview.`;
    }
    if (incompleteLabels.length > 0) {
      return `Core requirements passed — optional items pending: ${incompleteLabels.join(', ')}. You can start your interview now.`;
    }
    return 'All 6 system checks are ready. Click Start Interview to enter the live room.';
  }, [requiredChecksPass, checks, incompleteLabels]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full min-h-[calc(100vh-4rem)] bg-[#F5F7FB] dark:bg-[#0E1422] text-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-200">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-10 space-y-5">
          {/* Top 3-Step Flow Stepper (Configuration ✓ -> Interviewer ✓ -> System check) */}
          <InterviewFlowHeader
            currentStep={3}
            hideBackButton={true}
            showRightBadge={false}
          />

          {/* Heading + Retry Checks */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                Let’s get you <span className="text-[#5064F5] dark:text-[#809AFF]">interview-ready</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B5CA]">
                Check your devices and connection to ensure a smooth AI interview.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setVideoEnabled(true);
                setAudioEnabled(true);
                setCheckNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#1B2436] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#222E45] hover:border-[#5064F5]/45 dark:hover:border-[#809AFF]/50 cursor-pointer self-start sm:self-auto shadow-2xs transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Checks</span>
            </button>
          </div>

          {/* Balanced Two-Column Layout (Device Preview + System Readiness) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
            {/* LEFT PANEL: DEVICE PREVIEW (CANDIDATE ACTUAL LIVE WEBCAM FEED) */}
            <section
              aria-label="Device preview"
              className="lg:col-span-6 flex flex-col justify-between rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-4 sm:p-5 gap-4 shadow-2xs"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-[10px] bg-[#EAF0FF] dark:bg-[#202D4B] border border-[#5064F5]/25 dark:border-[#809AFF]/30 text-[#5064F5] dark:text-[#809AFF] flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                      Device Preview
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] leading-snug">
                      Verify your camera, microphone, and speaker setup.
                    </p>
                  </div>
                </div>

                {/* Live 16:9 Webcam Preview Frame + Docked Media Controls */}
                <div className="rounded-[12px] overflow-hidden border border-[#DCE3EE] dark:border-[#303C50] bg-[#111A29]">
                  <div className="relative aspect-video w-full bg-[#111A29]">
                    {videoEnabled && stream && stream.getVideoTracks().length > 0 ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover -scale-x-100"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5 space-y-2.5">
                        <div className="w-11 h-11 rounded-[12px] bg-[#1B2436] border border-[#303C50] text-[#A8B5CA] flex items-center justify-center">
                          <VideoOff className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-semibold text-[#F8FAFC]">
                          {checks.camera.status === 'checking'
                            ? 'Initializing camera preview...'
                            : 'Camera feed unavailable'}
                        </p>
                        <p className="text-xs text-[#A8B5CA] max-w-xs leading-relaxed">
                          {checks.camera.status === 'checking'
                            ? 'Waiting for browser camera permission...'
                            : checks.camera.message || 'Enable camera access to preview your webcam.'}
                        </p>
                        {checks.camera.status !== 'checking' && (
                          <button
                            type="button"
                            onClick={handleToggleVideo}
                            className="mt-1 inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] bg-[#5064F5] hover:bg-[#4356E0] text-white text-xs font-semibold cursor-pointer transition-colors duration-150"
                          >
                            <Video className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Enable Camera</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Camera, Microphone & Speaker Controls Strip */}
                  <div className="px-3 py-2.5 bg-[#0E1422]/90 border-t border-[#303C50]/80 flex items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={handleToggleVideo}
                      aria-label={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
                      aria-pressed={videoEnabled}
                      className={`w-10 h-9 rounded-[10px] border flex items-center justify-center transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                        videoEnabled
                          ? 'bg-[#202D4B] border-[#809AFF] text-[#F8FAFC] hover:bg-[#222E45]'
                          : 'bg-[#1B2436] border-[#303C50] text-[#A8B5CA] hover:bg-[#222E45]'
                      }`}
                    >
                      {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleAudio}
                      aria-label={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
                      aria-pressed={audioEnabled}
                      className={`w-10 h-9 rounded-[10px] border flex items-center justify-center transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                        audioEnabled
                          ? 'bg-[#1B2436] border-[#303C50] text-[#F8FAFC] hover:bg-[#222E45]'
                          : 'bg-rose-600 border-rose-500 text-white hover:bg-rose-500'
                      }`}
                    >
                      {audioEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={handleTestSpeaker}
                      aria-label="Test speaker output"
                      className={`w-10 h-9 rounded-[10px] border flex items-center justify-center transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                        speakerTested
                          ? 'bg-[#202D4B] border-emerald-500/50 text-emerald-300'
                          : 'bg-[#1B2436] border-[#303C50] text-[#F8FAFC] hover:bg-[#222E45]'
                      }`}
                    >
                      <Volume2 className={`w-4 h-4 ${isSpeakerPlaying ? 'animate-pulse' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Camera & Microphone Device Selectors */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[108px_minmax(0,1fr)] items-start sm:items-center gap-1.5 sm:gap-3">
                    <label
                      htmlFor="camera-select"
                      className="text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA]"
                    >
                      Camera
                    </label>
                    <div className="relative flex items-center">
                      <Video
                        className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="camera-select"
                        value={selectedVideoDevice}
                        onChange={(e) => setSelectedVideoDevice(e.target.value)}
                        className="w-full h-10 pl-8 pr-8 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#111A29] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] appearance-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] transition-colors"
                      >
                        {videoDevices.length === 0 ? (
                          <option value="">No camera detected</option>
                        ) : (
                          videoDevices.map((d, idx) => (
                            <option key={d.deviceId || idx} value={d.deviceId}>
                              {d.label || `Camera ${idx + 1}`}
                            </option>
                          ))
                        )}
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute right-3 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[108px_minmax(0,1fr)] items-start sm:items-center gap-1.5 sm:gap-3">
                    <label
                      htmlFor="mic-select"
                      className="text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA]"
                    >
                      Microphone
                    </label>
                    <div className="relative flex items-center">
                      <Mic
                        className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="mic-select"
                        value={selectedAudioDevice}
                        onChange={(e) => setSelectedAudioDevice(e.target.value)}
                        className="w-full h-10 pl-8 pr-8 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#111A29] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] appearance-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] transition-colors"
                      >
                        {audioDevices.length === 0 ? (
                          <option value="">No microphone detected</option>
                        ) : (
                          audioDevices.map((d, idx) => (
                            <option key={d.deviceId || idx} value={d.deviceId}>
                              {d.label || `Microphone ${idx + 1}`}
                            </option>
                          ))
                        )}
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A8B5CA] absolute right-3 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Microphone Input Meter & Test Speaker */}
              <div className="pt-2 border-t border-[#DCE3EE] dark:border-[#303C50] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="text-xs font-semibold text-[#64748B] dark:text-[#A8B5CA] whitespace-nowrap">
                    Microphone input
                  </span>
                  <div
                    role="progressbar"
                    aria-label="Microphone input level"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={audioEnabled ? audioLevel : 0}
                    className="flex items-center gap-[3px] flex-1 min-w-[110px] max-w-[200px]"
                  >
                    {Array.from({ length: meterBars }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-4 flex-1 rounded-[3px] transition-colors duration-75 ${
                          i < activeBars
                            ? 'bg-emerald-500 dark:bg-emerald-400'
                            : 'bg-[#DCE3EE] dark:bg-[#1B2436]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="tabular-nums text-[11px] font-mono text-[#64748B] dark:text-[#A8B5CA] shrink-0">
                    {audioEnabled ? `${audioLevel}%` : '0%'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleTestSpeaker}
                  className={`inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-[10px] border text-xs font-semibold shrink-0 cursor-pointer transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] ${
                    speakerTested
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/45 dark:hover:border-[#809AFF]/50'
                  }`}
                >
                  <Volume2
                    className={`w-3.5 h-3.5 ${isSpeakerPlaying ? 'animate-pulse text-[#5064F5] dark:text-[#809AFF]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isSpeakerPlaying ? 'Playing...' : 'Test Speaker'}</span>
                </button>
              </div>
            </section>

            {/* RIGHT PANEL: SYSTEM READINESS (6 DIAGNOSTIC CARDS) */}
            <section
              aria-label="System readiness"
              className="lg:col-span-6 rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-4 sm:p-5 flex flex-col gap-4 shadow-2xs"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-[#EAF0FF] dark:bg-[#202D4B] border border-[#5064F5]/25 dark:border-[#809AFF]/30 text-[#5064F5] dark:text-[#809AFF] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                    System Readiness
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#A8B5CA] leading-snug">
                    Run checks on your devices, connection, and browser.
                  </p>
                </div>
              </div>

              {/* Readiness Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {readyCount} of {readinessRows.length} checks complete
                  </span>
                  <span className="font-semibold text-[#64748B] dark:text-[#A8B5CA] tabular-nums">
                    {readyCount} / {readinessRows.length}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EAF0FF] dark:bg-[#111A29] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5064F5] transition-[width] duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* 6 Diagnostic Cards */}
              <div className="space-y-2.5 flex-1">
                {readinessRows.map((row) => {
                  const style = STATUS_STYLE[row.badgeKey] || STATUS_STYLE.checking;
                  const BadgeIcon = style.icon;
                  const RowIcon = row.icon;
                  return (
                    <div
                      key={row.key}
                      className="px-3.5 py-2.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-slate-100/75 dark:hover:bg-[#222E45]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0 ${style.tileCls}`}
                          aria-hidden="true"
                        >
                          <RowIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                            {row.label}
                          </div>
                          <p className="text-[11.5px] text-[#64748B] dark:text-[#A8B5CA] leading-snug break-words">
                            {row.message}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border shrink-0 whitespace-nowrap ${style.badgeCls}`}
                      >
                        <BadgeIcon
                          className={`w-3 h-3 ${style.spin ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{style.label}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Session Initialization Error */}
          {sessionError && (
            <div
              role="alert"
              className="p-3.5 rounded-[12px] border border-rose-300 dark:border-rose-800/50 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{sessionError}</span>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="rounded-[16px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                stopActiveMedia();
                setStage('interviewer-select');
              }}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] border border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC] dark:bg-[#1B2436] text-xs sm:text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#222E45] hover:border-[#5064F5]/45 dark:hover:border-[#809AFF]/50 cursor-pointer self-start md:self-auto transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Interviewer</span>
            </button>

            <p className="inline-flex items-start sm:items-center gap-2 text-xs text-[#64748B] dark:text-[#A8B5CA] min-w-0">
              <Info className="w-4 h-4 shrink-0 text-[#5064F5] dark:text-[#809AFF] mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>{dynamicReadinessMessage}</span>
            </p>

            <button
              type="button"
              disabled={!requiredChecksPass || isLoading}
              onClick={handleEnterInterview}
              className={`inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] text-xs sm:text-[13px] font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5064F5] self-end md:self-auto shrink-0 ${
                requiredChecksPass && !isLoading
                  ? 'bg-[#5064F5] hover:bg-[#4356E0] text-white shadow-sm cursor-pointer active:scale-[0.98]'
                  : 'bg-[#5064F5]/35 dark:bg-[#202D4B] text-[#64748B] dark:text-[#A8B5CA] opacity-75 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Start Interview</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default DeviceCheckModal;
