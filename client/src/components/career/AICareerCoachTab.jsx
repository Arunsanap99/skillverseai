import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Trash2,
  AlertCircle,
  HelpCircle,
  Compass,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { useCareerAdvisorStore } from '../../stores/useCareerAdvisorStore';
import { CAREER_ROLES } from '../../data/careerRolesData';
import { cn } from '../../utils/cn';

const SUGGESTED_PROMPTS = [
  'Which roles fit my skills?',
  'What should I learn next?',
  'Am I ready for internships?',
  'Suggest a portfolio project',
];

export const AICareerCoachTab = () => {
  const {
    chatMessages,
    isCoachLoading,
    coachError,
    sendCoachMessage,
    clearChat,
    actionPlanRoleId,
  } = useCareerAdvisorStore();

  const roleTitle = CAREER_ROLES.find(role => role.id === actionPlanRoleId)?.title;
  const starting = chatMessages.length === 0 || (chatMessages.length === 1 && chatMessages[0].id === 'msg-init-1');
  const [inputText, setInputText] = useState('');
  const chatScrollRef = useRef(null);

  useEffect(() => {
    const list = chatScrollRef.current;
    if (list) list.scrollTop = starting ? 0 : list.scrollHeight;
  }, [chatMessages, isCoachLoading, starting]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!inputText.trim() || isCoachLoading) return;
    const msg = inputText.trim();
    setInputText('');
    sendCoachMessage(msg);
  };

  const handlePromptClick = (prompt) => {
    if (isCoachLoading) return;
    sendCoachMessage(prompt);
  };

  return (
    <div className="flex flex-col h-[clamp(26rem,calc(100dvh-19rem),56rem)] lg:h-[clamp(24rem,calc(100dvh-15rem),56rem)] bg-app-card border border-app-border rounded-2xl shadow-sm dark:shadow-lg overflow-hidden animate-in fade-in duration-200">
      {/* 1. Header Bar */}
      <div className="px-4 py-3 border-b border-app-border bg-app-card flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="size-10 shrink-0 rounded-xl bg-app-hover text-purple-primary flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-app-text tracking-tight">
                Career coach
              </h2>
            </div>
            <p className="text-xs text-app-muted">{roleTitle || 'Skills, projects and interview preparation'}</p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={clearChat}
          leftIcon={<Trash2 className="w-3.5 h-3.5 text-app-muted" />}
          className="text-xs text-app-muted hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 rounded-xl"
          title="Clear conversation history"
        >
          Clear chat
        </Button>
      </div>

      <div ref={chatScrollRef} role="log" aria-label="Coach conversation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-app-bg px-4 py-5 sm:px-6 space-y-4">
        {starting && (
          <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-4">
            <div>
              <h3 className="text-lg font-semibold text-app-text">What would you like to work on?</h3>
              <p className="mt-1 text-sm leading-6 text-app-muted">Ask about a role, share a challenge or start with a question below.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map(prompt => (
                <button type="button" key={prompt} disabled={isCoachLoading} onClick={() => handlePromptClick(prompt)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-app-border bg-app-card px-3 py-3 text-left text-sm text-app-text transition-colors hover:border-purple-primary hover:bg-app-hover">
                  {prompt}<ArrowRight className="size-4 shrink-0 text-purple-primary" />
                </button>
              ))}
            </div>
          </div>
        )}
        {chatMessages.map((msg, index) => {
          if (msg.id === 'msg-init-1') return null;
          const isUser = msg.role === 'user';

          return (
            <div
              key={msg.id}
              className={cn(
                'flex gap-3.5 max-w-3xl animate-in fade-in duration-200',
                isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
              )}
            >
              {/* Avatar */}
              <div
                className={cn(
                  'w-9 h-9 rounded-2xl flex items-center justify-center text-xs flex-shrink-0 border shadow-xs',
                  isUser
                    ? 'bg-app-hover border-app-border text-purple-primary'
                    : 'bg-app-card border-app-border text-purple-primary'
                )}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
              </div>

              {/* Message Bubble */}
              <div className="space-y-2 max-w-[88%]">
                <div
                  className={cn(
                    'px-4 py-3 rounded-2xl text-sm leading-6 whitespace-pre-line shadow-sm',
                    isUser
                      ? 'bg-indigo-600 text-white rounded-tr-sm'
                      : 'bg-app-card border border-app-border text-app-text rounded-tl-sm'
                  )}
                >
                  {msg.content}
                </div>

                {/* Follow-up question chips for assistant messages */}
                {!isUser && index === chatMessages.length - 1 && msg.followUps?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 pl-1">
                    <span className="text-xs font-medium text-app-muted mr-1">Try asking</span>
                    {msg.followUps.map((fUp, fIdx) => (
                      <button
                        key={fIdx}
                        type="button"
                        disabled={isCoachLoading}
                        onClick={() => handlePromptClick(fUp)}
                        className="text-xs font-medium text-left px-3 py-2 rounded-lg bg-app-card hover:bg-app-hover border border-app-border text-app-text transition-colors"
                      >
                        {fUp}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isCoachLoading && (
          <div className="flex items-center gap-3.5 mr-auto max-w-xl animate-in fade-in duration-200">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 dark:bg-app-card border border-app-border text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="p-4 rounded-2xl rounded-tl-none bg-slate-100 dark:bg-app-card border border-app-border flex items-center gap-2.5 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/50 dark:bg-emerald-400 animate-bounce" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 dark:bg-emerald-300 animate-bounce [animation-delay:0.2s]" />
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 dark:bg-teal-400 animate-bounce [animation-delay:0.4s]" />
              <span className="text-xs text-app-muted ml-1 font-medium">Analyzing career trajectory & verified profile data...</span>
            </div>
          </div>
        )}

        {/* Error Notice */}
        {coachError && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{coachError}</span>
          </div>
        )}

        
      </div>

      {/* 4. Text Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 p-3 sm:p-4 bg-app-card border-t border-app-border flex items-center gap-3"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          aria-label="Message your career coach"
          placeholder="Ask your career coach…"
          disabled={isCoachLoading}
          className="min-w-0 flex-1 rounded-xl border border-app-border bg-app-input px-3 py-2.5 text-base sm:text-sm text-app-text placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-purple-primary"
        />

        <Button
          type="submit"
          variant="default"
          size="md"
          disabled={!inputText.trim() || isCoachLoading}
          leftIcon={<Send className="w-4 h-4" />}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm rounded-xl px-4 py-3 flex-shrink-0"
        >
          Send
        </Button>
      </form>
    </div>
  );
};
