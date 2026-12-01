import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Video,
  VideoOff,
  Mic,
  MicOff,
  AlertCircle,
  Volume2,
  Wifi,
  WifiOff,
  Play,
  Check,
} from 'lucide-react';
import { useInterviewStore } from '../../stores/useInterviewStore';
import { InterviewFlowHeader } from './InterviewFlowHeader';

/**
 * SkillVerse AI — Screen 5: Device Check (Pre-Flight Green Room)
 *
 * - Camera & microphone verification with resilient audio-only fallback when no webcam exists
 * - Live Web Audio AnalyserNode mic level meter
 * - Real online/offline network status binding
 * - Single primary Start Interview CTA aligned with setup flow
 */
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
  const [cameraStatus, setCameraStatus] = useState('checking'); // 'ready' | 'denied' | 'disabled' | 'unavailable' | 'checking'
  const [micStatus, setMicStatus] = useState('checking'); // 'ready' | 'denied' | 'muted' | 'checking'
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeakerPlaying, setIsSpeakerPlaying] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Track real browser connectivity
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let localStream = null;
    let isMounted = true;

    const setupAudioAnalyser = (mediaStream) => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass || mediaStream.getAudioTracks().length === 0) return;

        const ctx = new AudioContextClass();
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
      } catch (audioErr) {
        console.warn('Audio analyser notice:', audioErr);
      }
    };

    const initMedia = async () => {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraStatus('unavailable');
        setMicStatus('denied');
        return;
      }

      setCameraStatus('checking');
      setMicStatus('checking');

      const audioConstraint = selectedAudioDevice ? { deviceId: { exact: selectedAudioDevice } } : true;
      const videoConstraint = selectedVideoDevice ? { deviceId: { exact: selectedVideoDevice } } : true;

      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: audioConstraint,
        });
        if (!isMounted) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }
        setStream(localStream);
        if (videoRef.current) {
          videoRef.current.srcObject = localStream;
        }
        setCameraStatus(videoEnabled ? 'ready' : 'disabled');
        setMicStatus('ready');
        setupAudioAnalyser(localStream);
      } catch (err) {
        console.warn('Camera + Mic init fallback to audio-only:', err.message);
        setCameraStatus(err.name === 'NotFoundError' ? 'unavailable' : 'denied');
        setVideoEnabled(false);

        // Retry audio-only so candidates without webcams still verify mic cleanly
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: audioConstraint,
          });
          if (!isMounted) {
            localStream.getTracks().forEach((t) => t.stop());
            return;
          }
          setStream(localStream);
          setMicStatus('ready');
          setupAudioAnalyser(localStream);
        } catch (audioOnlyErr) {
          console.warn('Microphone access denied:', audioOnlyErr.message);
          setMicStatus('denied');
          setAudioEnabled(false);
        }
      }

      try {
        const devs = await navigator.mediaDevices.enumerateDevices();
        if (isMounted) {
          setVideoDevices(devs.filter((d) => d.kind === 'videoinput'));
          setAudioDevices(devs.filter((d) => d.kind === 'audioinput'));
        }
      } catch (_) {}
    };

    initMedia();

    return () => {
      isMounted = false;
      if (localStream) {
        localStream.getTracks().forEach((t) => t.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [selectedVideoDevice, selectedAudioDevice]);

  const handleToggleVideo = () => {
    if (stream && stream.getVideoTracks().length > 0) {
      const vTrack = stream.getVideoTracks()[0];
      vTrack.enabled = !vTrack.enabled;
      setVideoEnabled(vTrack.enabled);
      setCameraStatus(vTrack.enabled ? 'ready' : 'disabled');
    } else {
      setVideoEnabled((prev) => !prev);
    }
  };

  const handleToggleAudio = () => {
    if (stream && stream.getAudioTracks().length > 0) {
      const aTrack = stream.getAudioTracks()[0];
      aTrack.enabled = !aTrack.enabled;
      setAudioEnabled(aTrack.enabled);
      setMicStatus(aTrack.enabled ? 'ready' : 'muted');
      if (!aTrack.enabled) setAudioLevel(0);
    } else {
      setAudioEnabled((prev) => !prev);
    }
  };

  const handleTestSpeaker = () => {
    if (typeof window === 'undefined') return;
    setIsSpeakerPlaying(true);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
        setTimeout(() => {
          setIsSpeakerPlaying(false);
          ctx.close().catch(() => {});
        }, 700);
        return;
      }
    } catch (_) {}

    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance('Speaker output verified.');
      utterance.onend = () => setIsSpeakerPlaying(false);
      utterance.onerror = () => setIsSpeakerPlaying(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsSpeakerPlaying(false);
    }
  };

  const handleStartInterview = async () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    if (typeof updateConfig === 'function') {
      updateConfig({ videoEnabled: videoEnabled && cameraStatus === 'ready' });
    }
    try {
      await startInterviewSession();
    } catch (err) {
      console.warn('Unable to load session questions from server or database:', err);
      useInterviewStore.setState({
        activeSession: {
          interviewId: `intv_${Date.now()}`,
          config: {
            ...config,
            videoEnabled: videoEnabled && cameraStatus === 'ready',
          },
          questions: [],
        },
        currentQuestionIndex: 0,
        candidateTranscripts: [],
        codeSubmissions: [],
        stage: 'room',
        isLoading: false,
      });
    }
  };

  const targetLabel = (() => {
    if (config.track === 'resume') {
      return `Resume (${config.duration || 30}m)`;
    }
    if (config.track === 'skill') {
      return `Skills (${config.selectedTechnologies?.length || 0} selected)`;
    }
    if (config.track === 'core') {
      return `Core CS (${config.selectedCoreSubjects?.length || 0} subjects)`;
    }
    return `${config.roleTitle || 'Software Developer'} (${config.difficulty || 'Medium'})`;
  })();

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1080px] mx-auto space-y-7">
        {/* Shared Header & Progression Bar */}
        <InterviewFlowHeader
          currentStep={2}
          backLabel="Back"
          onBack={() => setStage('configure')}
          onNavigateStage={(targetStage) => setStage(targetStage)}
          onExit={() => setStage('dashboard')}
        />

        {/* Page Heading */}
        <div className="space-y-1">
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-slate-900 dark:text-white leading-snug">
            Ready for Your Interview?
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-400">
            Verify your camera, microphone, and audio output before entering the interview room.
          </p>
        </div>

        {/* 2-Column Hardware Green Room */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Column: Camera Preview & Audio Bar */}
          <div className="lg:col-span-7 space-y-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-white/[0.08] relative shadow-2xs flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transform -scale-x-100 ${
                  videoEnabled && cameraStatus === 'ready' ? 'block' : 'hidden'
                }`}
              />

              {(!videoEnabled || cameraStatus === 'disabled' || cameraStatus === 'unavailable') && (
                <div className="flex flex-col items-center justify-center gap-2 text-slate-400 p-6 text-center">
                  <VideoOff className="w-8 h-8 text-slate-500" aria-hidden="true" />
                  <span className="text-xs font-medium text-slate-300">
                    {cameraStatus === 'unavailable'
                      ? 'No camera detected — audio-only mode ready'
                      : 'Camera preview is turned off'}
                  </span>
                </div>
              )}

              {cameraStatus === 'denied' && (
                <div className="p-6 text-center text-slate-300 max-w-sm">
                  <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-white">Camera Permission Blocked</h2>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Allow camera access in your browser if you want video preview, or continue with microphone and text.
                  </p>
                </div>
              )}

              {/* Bottom Controls Overlay */}
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/10 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleVideo}
                    aria-label={videoEnabled ? 'Turn camera off' : 'Turn camera on'}
                    className={`h-8 px-3 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      videoEnabled && cameraStatus === 'ready'
                        ? 'bg-white/10 hover:bg-white/20 text-white'
                        : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                    }`}
                  >
                    {videoEnabled && cameraStatus === 'ready' ? (
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <VideoOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{videoEnabled && cameraStatus === 'ready' ? 'Camera On' : 'Camera Off'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
                    className={`h-8 px-3 rounded-lg font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      audioEnabled && micStatus === 'ready'
                        ? 'bg-white/10 hover:bg-white/20 text-white'
                        : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                    }`}
                  >
                    {audioEnabled && micStatus === 'ready' ? (
                      <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{audioEnabled && micStatus === 'ready' ? 'Mic Active' : 'Mic Off'}</span>
                  </button>
                </div>

                {/* Live Input Level Bar */}
                <div className="flex items-center gap-2.5 pr-1">
                  <span className="text-[11px] font-medium text-slate-300">Mic Level</span>
                  <div
                    role="progressbar"
                    aria-label="Microphone audio input level"
                    aria-valuenow={audioLevel}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-20 h-2 rounded-full bg-white/15 overflow-hidden"
                  >
                    <div
                      className="h-full bg-emerald-400 transition-all duration-75 rounded-full"
                      style={{ width: `${audioLevel}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>You can speak naturally or type your technical reasoning inside the interview room.</span>
            </p>
          </div>

          {/* Right Column: Hardware Selection & Readiness Checklist */}
          <div className="lg:col-span-5 space-y-5">
            {/* Device Selection */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-4 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Device Selection
              </h2>

              <div className="space-y-1.5">
                <label htmlFor="camera-source-select" className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                  Camera Source
                </label>
                <select
                  id="camera-source-select"
                  value={selectedVideoDevice}
                  onChange={(e) => setSelectedVideoDevice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/70 dark:bg-white/[0.03] text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
                >
                  {videoDevices.length > 0 ? (
                    videoDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Camera ${i + 1}`}
                      </option>
                    ))
                  ) : (
                    <option value="">Default System Camera</option>
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="mic-source-select" className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                  Microphone Source
                </label>
                <select
                  id="mic-source-select"
                  value={selectedAudioDevice}
                  onChange={(e) => setSelectedAudioDevice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/70 dark:bg-white/[0.03] text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
                >
                  {audioDevices.length > 0 ? (
                    audioDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))
                  ) : (
                    <option value="">Default System Microphone</option>
                  )}
                </select>
              </div>

              <button
                type="button"
                onClick={handleTestSpeaker}
                disabled={isSpeakerPlaying}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.03] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Volume2 className={`w-3.5 h-3.5 ${isSpeakerPlaying ? 'animate-pulse text-indigo-600 dark:text-indigo-400' : ''}`} aria-hidden="true" />
                <span>{isSpeakerPlaying ? 'Playing Test Chime...' : 'Test Speaker Output'}</span>
              </button>
            </div>

            {/* Pre-Flight Readiness Summary (Pure informational status — single primary CTA below) */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0F17] space-y-3.5 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pre-Flight Readiness
              </h2>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.05]">
                  <dt className="text-slate-500 dark:text-slate-400">Camera Capture</dt>
                  <dd
                    className={
                      cameraStatus === 'ready'
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 font-medium'
                    }
                  >
                    {cameraStatus === 'ready'
                      ? 'Ready'
                      : cameraStatus === 'unavailable'
                      ? 'No Camera (Optional)'
                      : cameraStatus === 'denied'
                      ? 'Blocked (Optional)'
                      : 'Disabled'}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.05]">
                  <dt className="text-slate-500 dark:text-slate-400">Microphone Input</dt>
                  <dd
                    className={
                      micStatus === 'ready'
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-amber-700 dark:text-amber-400 font-semibold'
                    }
                  >
                    {micStatus === 'ready' ? 'Active' : micStatus === 'muted' ? 'Muted' : 'Permission Needed'}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.05]">
                  <dt className="text-slate-500 dark:text-slate-400">Network Connection</dt>
                  <dd
                    className={`font-semibold flex items-center gap-1 ${
                      isOnline ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isOnline ? <Wifi className="w-3.5 h-3.5" aria-hidden="true" /> : <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{isOnline ? 'Online' : 'Offline'}</span>
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1">
                  <dt className="text-slate-500 dark:text-slate-400">Session Target</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white truncate max-w-[190px]">
                    {targetLabel}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Single Clear Bottom Action Bar */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStage('configure')}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.03] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Configuration</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleStartInterview}
            className="inline-flex items-center justify-center gap-2 h-12 px-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition-all duration-150 cursor-pointer active:scale-[0.99] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{isLoading ? 'Starting Session...' : 'Start Interview'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeviceCheckModal;
