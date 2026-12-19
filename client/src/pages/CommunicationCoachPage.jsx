import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GlobalLoader } from '../components/common/GlobalLoader';
import {
  Mic,
  MicOff,
  Send,
  Sliders,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
  Square,
  Loader2,
  Sun,
  Coffee,
  Briefcase,
  Calendar,
  Compass,
  Laptop,
  PanelRightOpen,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { MessageBubble } from '../components/communication/MessageBubble';
import { CoachSideSheet } from '../components/communication/CoachSideSheet';
import { useCoachVoice } from '../components/communication/useCoachVoice';
import { communicationCoachApi } from '../services/communicationCoachService';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';
import { toast } from 'sonner';

const DAILY_TOPICS = [
  {
    title: 'Morning Routine',
    subtitle: 'Daily habits & present tense',
    icon: Sun,
    accent: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
  },
  {
    title: 'Ordering Coffee',
    subtitle: 'Polite requests & casual chat',
    icon: Coffee,
    accent: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    title: 'Job Interview Prep',
    subtitle: 'Confident self-intro & HR Q&A',
    icon: Briefcase,
    accent: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
  },
  {
    title: 'Weekend Plans',
    subtitle: 'Future tense & hobbies',
    icon: Calendar,
    accent: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
  },
  {
    title: 'Travel & Directions',
    subtitle: 'Asking & explaining routes',
    icon: Compass,
    accent: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    title: 'Tech & Work',
    subtitle: 'Standups, projects & teamwork',
    icon: Laptop,
    accent: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  },
];

export const CommunicationCoachPage = () => {
  const [sessionId, setSessionId] = useState(null);
  const [topic, setTopic] = useState('Daily Conversation');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  const [profile, setProfile] = useState({
    proficiencyLevel: 'Beginner',
    totalTurns: 0,
    correctTurns: 0,
    mistakeStats: {},
    voiceSettings: {
      playbackRate: 1.0,
      preferIndianEnglish: true,
      autoSpeak: true,
      voicePersona: 'neerja',
    },
  });
  const [sessions, setSessions] = useState([]);
  const [memories, setMemories] = useState([]);
  const [activeTab, setActiveTab] = useState('progress'); // 'progress' | 'history' | 'memories' | 'voice'
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Speech-to-Text (manual start/stop only — never auto-restarts)
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);

  const { isSpeaking, speakingId, speakSequence, stop: stopVoice } = useCoachVoice(profile.voiceSettings);

  useEffect(() => {
    registerScreenDataProvider('communication_coach', () => ({
      topic,
      activeTab,
      proficiencyLevel: profile?.proficiencyLevel,
      totalTurns: profile?.totalTurns ?? 0,
      messagesCount: Array.isArray(messages) ? messages.length : 0,
    }));
    return () => unregisterScreenDataProvider('communication_coach');
  }, [topic, activeTab, profile, messages]);

  useSkillioCapabilities('communication_coach', {
    select_tab: (tab) => {
      const q = String(tab || '').trim().toLowerCase();
      const valid = ['progress', 'history', 'memories', 'voice'];
      const match = valid.find((t) => t === q || t.includes(q));
      if (!match) return false;
      setActiveTab(match);
      return true;
    },
    select_topic: (newTopic) => {
      const t = String(newTopic || '').trim();
      if (!t) return false;
      setTopic(t);
      return true;
    },
  });

  const loadInitialState = useCallback(async () => {
    const [progRes, sessRes, memRes] = await Promise.all([
      communicationCoachApi.getProgress().catch(() => null),
      communicationCoachApi.getSessions().catch(() => []),
      communicationCoachApi.getMemories().catch(() => []),
    ]);
    if (progRes) setProfile(progRes);
    if (Array.isArray(sessRes)) setSessions(sessRes);
    if (Array.isArray(memRes)) setMemories(memRes);
  }, []);

  useEffect(() => {
    loadInitialState();
  }, [loadInitialState]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return undefined;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = profile.voiceSettings?.preferIndianEnglish !== false ? 'en-IN' : 'en-US';

    recognition.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' ';
      }
      setInputText(text.trim());
    };
    recognition.onerror = () => {
      setIsRecording(false);
    };
    recognition.onend = () => {
      // Never auto-restart the microphone
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    };
  }, [profile.voiceSettings?.preferIndianEnglish]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const stopMicrophone = useCallback(() => {
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
  }, [isRecording]);

  const toggleMicrophone = () => {
    if (!speechSupported || !recognitionRef.current) {
      toast.error('Speech recognition is not supported in this browser.');
      return;
    }
    if (isRecording) {
      stopMicrophone();
    } else {
      stopVoice();
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch {
        setIsRecording(false);
      }
    }
  };

  const handlePlayMessageVoice = useCallback(
    (aiMessage, pairedUserMessage = null) => {
      const correctedText =
        pairedUserMessage?.grammar?.hasMistakes && pairedUserMessage?.grammar?.correctedText
          ? pairedUserMessage.grammar.correctedText
          : null;

      setMessages((prev) =>
        prev.map((m) => (m.id === aiMessage.id ? { ...m, hasPlayedOnce: true } : m))
      );

      speakSequence({
        messageId: aiMessage.id,
        correctedText,
        replyText: aiMessage.content,
        emotion: aiMessage.emotion || 'warm',
      });
    },
    [speakSequence]
  );

  const handleSend = async (overrideText = null) => {
    const text = (typeof overrideText === 'string' ? overrideText : inputText).trim();
    if (!text || sending) return;

    stopMicrophone();
    if (typeof overrideText !== 'string') setInputText('');
    setSending(true);

    const tempUserId = `temp_u_${Date.now()}`;
    const optimisticUser = {
      id: tempUserId,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = messages.slice(-12).map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await communicationCoachApi.sendChatTurn({
        sessionId: sessionId || undefined,
        message: text,
        topic,
        history: nextHistory,
      });

      if (res?.sessionId) setSessionId(res.sessionId);
      if (res?.profile) setProfile(res.profile);
      if (Array.isArray(res?.savedMemories) && res.savedMemories.length > 0) {
        setMemories((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const merged = [...res.savedMemories.filter((m) => !ids.has(m.id)), ...prev];
          return merged;
        });
      }

      const finalUserMsg = res.userMessage || optimisticUser;
      const finalAiMsg = res.assistantMessage;

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserId),
        finalUserMsg,
        ...(finalAiMsg ? [{ ...finalAiMsg, pairedUserId: finalUserMsg.id }] : []),
      ]);

      communicationCoachApi.getSessions().then(setSessions).catch(() => {});

      if (finalAiMsg && profile.voiceSettings?.autoSpeak !== false) {
        handlePlayMessageVoice(finalAiMsg, finalUserMsg);
      }
    } catch (err) {
      toast.error(err?.message || 'Could not reach Communication Coach service');
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
      setInputText(text);
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    stopVoice();
    stopMicrophone();
    setSessionId(null);
    setMessages([]);
    setTopic('Daily Conversation');
  };

  const handleSelectSession = async (sid) => {
    stopVoice();
    stopMicrophone();
    try {
      const sess = await communicationCoachApi.getSessionById(sid);
      if (sess) {
        setSessionId(sess.id);
        setTopic(sess.topic || 'Daily Conversation');
        setMessages(Array.isArray(sess.messages) ? sess.messages : []);
      }
    } catch {
      toast.error('Failed to load conversation');
    }
  };

  const handleDeleteSession = async (sid) => {
    try {
      await communicationCoachApi.deleteSession(sid);
      setSessions((prev) => prev.filter((s) => s.id !== sid));
      if (sessionId === sid) handleNewChat();
      toast.success('Conversation deleted');
    } catch {
      toast.error('Failed to delete conversation');
    }
  };

  const handleAddMemory = async (fact) => {
    try {
      const mem = await communicationCoachApi.addMemory({ fact, category: 'personal' });
      if (mem) setMemories((prev) => [mem, ...prev]);
      toast.success('Memory saved');
    } catch {
      toast.error('Failed to save memory');
    }
  };

  const handleDeleteMemory = async (id) => {
    try {
      await communicationCoachApi.deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch {
      toast.error('Failed to delete memory');
    }
  };

  const handleClearMemories = async () => {
    try {
      await communicationCoachApi.clearMemories();
      setMemories([]);
      toast.success('All memories cleared');
    } catch {
      toast.error('Failed to clear memories');
    }
  };

  const handleUpdateVoiceSettings = async (patch) => {
    setProfile((p) => ({
      ...p,
      voiceSettings: { ...(p.voiceSettings || {}), ...patch },
    }));
    try {
      const updated = await communicationCoachApi.updateVoiceSettings(patch);
      if (updated) setProfile(updated);
    } catch {
      // keep optimistic update
    }
  };

  const autoSpeakEnabled = profile.voiceSettings?.autoSpeak !== false;

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-3 lg:gap-4 h-[calc(100dvh-5.25rem)] sm:h-[calc(100dvh-6rem)] lg:h-[calc(100dvh-6.5rem)] min-h-[420px]">
      {/* Left: Main Conversation Workspace */}
      <div className="flex-1 min-w-0 flex flex-col gap-3 min-h-0">
        {/* Compact Workspace Header */}
        <Card className="px-3 sm:px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-semibold tracking-tight">SkillVerse Speak</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-[#748BFF] border border-indigo-500/30">
                  {profile.proficiencyLevel || 'Beginner'}
                </span>
                {messages.length > 0 && (
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-[#B4BFD6] border border-slate-200 dark:border-[#24324E]">
                    {topic}
                  </span>
                )}
              </div>
              <p className="hidden md:block text-xs text-app-muted truncate">
                English Speaking Partner · Live grammar correction &amp; emotional voice
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleUpdateVoiceSettings({ autoSpeak: !autoSpeakEnabled })}
              title={autoSpeakEnabled ? 'Auto-speak is ON' : 'Auto-speak is OFF'}
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                autoSpeakEnabled
                  ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-[#8DA2FF]'
                  : 'border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-slate-500 dark:text-[#94A3B8]'
              }`}
            >
              {autoSpeakEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{autoSpeakEnabled ? 'Voice On' : 'Muted'}</span>
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setMobileSheetOpen(true)}
              className="h-8 gap-1.5 text-xs lg:hidden"
            >
              <PanelRightOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span className="sr-only sm:not-sr-only">Studio</span>
            </Button>

            <Button size="sm" onClick={handleNewChat} className="h-8 gap-1 text-xs">
              <Plus className="w-3.5 h-3.5" />
              <span className="sr-only sm:not-sr-only">New Chat</span>
            </Button>
          </div>
        </Card>

        {/* Main Chat Surface */}
        <Card className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="min-h-full flex flex-col items-center justify-center max-w-2xl mx-auto py-3 space-y-5">
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 text-white shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
                    Practice Spoken English Naturally
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B4BFD6] max-w-md mx-auto leading-relaxed">
                    Type or tap the mic to talk about anything. I&apos;ll reply naturally, highlight grammar fixes in red &amp; green, and speak with you.
                  </p>
                </div>

                {/* Structured Topic Cards Grid */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {DAILY_TOPICS.map((t) => {
                    const TopicIcon = t.icon;
                    return (
                      <button
                        key={t.title}
                        type="button"
                        onClick={() => {
                          setTopic(t.title);
                          handleSend(`Hi! Can we talk about ${t.title.toLowerCase()} today?`);
                        }}
                        className="group p-3.5 rounded-xl border border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]/70 hover:border-indigo-500/50 hover:bg-white dark:hover:bg-[#19233D] active:scale-[0.98] text-left transition-all cursor-pointer flex items-start gap-3 min-h-[56px]"
                      >
                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${t.accent}`}>
                          <TopicIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-[#F4F6FC] group-hover:text-indigo-600 dark:group-hover:text-[#8DA2FF] truncate">
                            {t.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8] truncate mt-0.5">
                            {t.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Subtle How-it-works Strip */}
                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Mistakes in red
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Better English in green
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sliders className="w-3 h-3 text-indigo-400" />
                    Speaks fix before reply
                  </span>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => {
                  const prevUserMsg =
                    msg.role === 'assistant' && idx > 0 && messages[idx - 1]?.role === 'user'
                      ? messages[idx - 1]
                      : null;
                  return (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isSpeakingThis={isSpeaking && speakingId === msg.id}
                      onPlayVoice={(m) => handlePlayMessageVoice(m, prevUserMsg)}
                      onStopVoice={stopVoice}
                    />
                  );
                })}
                {sending && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#B4BFD6] pl-2">
                    <GlobalLoader variant="button" inline />
                    <span>Thinking and checking grammar...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {/* Bottom Composer Dock */}
          <div className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#0E1629]/80">
            {isSpeaking && (
              <div className="flex items-center justify-between px-3 py-1.5 mb-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-600 dark:text-[#8DA2FF]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                  Speaking response...
                </span>
                <button
                  type="button"
                  onClick={stopVoice}
                  className="inline-flex items-center gap-1 font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" /> Stop
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2.5 p-1.5 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all"
            >
              <button
                type="button"
                onClick={toggleMicrophone}
                disabled={!speechSupported || sending}
                aria-label={isRecording ? 'Stop microphone' : 'Start microphone'}
                title={isRecording ? 'Stop recording' : 'Speak in English'}
                className={`h-11 w-11 sm:h-10 sm:w-10 rounded-xl border flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
                  isRecording
                    ? 'bg-rose-600 border-rose-500 text-white animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                    : 'bg-slate-50 dark:bg-[#151E35] border-slate-200 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6] hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-[#8DA2FF]'
                }`}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                data-ms-editor="false"
                data-gramm="false"
                data-enable-grammarly="false"
                placeholder={
                  isRecording ? 'Listening... tap mic to stop' : 'Type a message...'
                }
                aria-label="Message"
                className="min-w-0 flex-1 h-11 sm:h-10 px-2.5 bg-transparent text-sm text-slate-900 dark:text-[#F4F6FC] placeholder:text-slate-400 focus:outline-none"
              />

              <Button
                type="submit"
                aria-label="Send"
                disabled={!inputText.trim() || sending}
                className="h-11 sm:h-10 px-4 rounded-xl gap-1.5 shrink-0 active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </div>
        </Card>
      </div>

      {/* Right: Integrated Desktop Studio Inspector */}
      <Card className="hidden lg:flex w-[340px] xl:w-[370px] shrink-0 flex-col overflow-hidden">
        <CoachSideSheet
          inline
          activeTab={activeTab}
          onTabChange={setActiveTab}
          sessions={sessions}
          activeSessionId={sessionId}
          onSelectSession={handleSelectSession}
          onDeleteSession={handleDeleteSession}
          profile={profile}
          memories={memories}
          onAddMemory={handleAddMemory}
          onDeleteMemory={handleDeleteMemory}
          onClearMemories={handleClearMemories}
          onUpdateVoiceSettings={handleUpdateVoiceSettings}
        />
      </Card>

      {/* Mobile/Tablet Slide-Over Inspector */}
      <CoachSideSheet
        openPanel={mobileSheetOpen ? activeTab : null}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onClose={() => setMobileSheetOpen(false)}
        sessions={sessions}
        activeSessionId={sessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        profile={profile}
        memories={memories}
        onAddMemory={handleAddMemory}
        onDeleteMemory={handleDeleteMemory}
        onClearMemories={handleClearMemories}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
      />
    </div>
  );
};

export default CommunicationCoachPage;
