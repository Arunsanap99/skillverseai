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
import { useStudentProfileStore } from '../../stores/useStudentProfileStore';
import { cn } from '../../utils/cn';

const SUGGESTED_PROMPTS = [
  'Which career is suitable for me?',
  'How do I become a Full Stack Developer?',
  'What should I learn next?',
  'Which programming language should I choose?',
  'Am I ready for internships?',
  'Which projects should I build?',
  'How can I improve my placement preparation?',
  'What skills are missing from my target career?',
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

  const studentProfile = useStudentProfileStore();
  const [inputText, setInputText] = useState('');
  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isCoachLoading]);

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
    <div className="flex flex-col h-[calc(100vh-14rem)] min-h-[580px] bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] rounded-3xl shadow-sm dark:shadow-lg overflow-hidden animate-in fade-in duration-200">
      {/* 1. Header Bar */}
      <div className="px-6 py-4 border-b border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/90 dark:bg-[#161D2E]/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                SkillVerse AI Career Coach
              </h2>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Context
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-300">
              Personalized guidance grounded on your verified skills, diagnostics, and target role: <strong className="text-emerald-600 dark:text-emerald-400">{actionPlanRoleId}</strong>
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={clearChat}
          leftIcon={<Trash2 className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400" />}
          className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 rounded-xl"
          title="Clear conversation history"
        >
          Clear Chat
        </Button>
      </div>

      {/* 2. Suggested Prompt Chips Ribbon */}
      <div className="px-6 py-3 bg-slate-100/80 dark:bg-[#090B0F]/90 border-b border-[#DCE3EE] dark:border-[#303C50]/80 overflow-x-auto custom-scrollbar flex items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 flex-shrink-0">
          <Lightbulb className="w-3.5 h-3.5" /> Quick Prompts:
        </span>
        {SUGGESTED_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            disabled={isCoachLoading}
            onClick={() => handlePromptClick(prompt)}
            className="text-[11px] font-semibold px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#161D2E] hover:bg-emerald-500/5 dark:hover:bg-white/5 border border-[#DCE3EE] dark:border-[#303C50] hover:border-emerald-500/30 dark:hover:border-emerald-500/40/60 text-slate-700 dark:text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* 3. Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 custom-scrollbar">
        {chatMessages.map((msg) => {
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
                    ? 'bg-emerald-500 border-emerald-400/40 text-slate-950 font-bold'
                    : 'bg-emerald-500/10 dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400'
                )}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-5 h-5" />}
              </div>

              {/* Message Bubble */}
              <div className="space-y-2 max-w-[88%]">
                <div
                  className={cn(
                    'p-4 sm:p-5 rounded-3xl text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-sm',
                    isUser
                      ? 'bg-emerald-500 text-slate-950 font-bold rounded-tr-none font-medium'
                      : 'bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-slate-800 dark:text-zinc-100 rounded-tl-none'
                  )}
                >
                  {msg.content}
                </div>

                {/* Follow-up question chips for assistant messages */}
                {!isUser && msg.followUps?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 pl-1">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-400 mr-1 uppercase tracking-wider">Suggested Next:</span>
                    {msg.followUps.map((fUp, fIdx) => (
                      <button
                        key={fIdx}
                        type="button"
                        disabled={isCoachLoading}
                        onClick={() => handlePromptClick(fUp)}
                        className="text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-[#161D2E] hover:bg-slate-200 dark:hover:bg-white/5 border border-[#DCE3EE] dark:border-[#303C50] text-emerald-700 dark:text-[#A8B5CA] transition-colors cursor-pointer shadow-xs"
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
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="p-4 rounded-3xl rounded-tl-none bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] flex items-center gap-2.5 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/50 dark:bg-emerald-400 animate-bounce" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 dark:bg-emerald-300 animate-bounce [animation-delay:0.2s]" />
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 dark:bg-teal-400 animate-bounce [animation-delay:0.4s]" />
              <span className="text-xs text-slate-600 dark:text-zinc-300 ml-1 font-medium">Analyzing career trajectory & verified profile data...</span>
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

        <div ref={chatBottomRef} />
      </div>

      {/* 4. Text Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 bg-slate-50/95 dark:bg-[#161D2E]/95 border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center gap-3"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={`Ask anything about placement readiness, skill gaps, or becoming a ${actionPlanRoleId}...`}
          disabled={isCoachLoading}
          className="flex-1 bg-white dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl px-5 py-3 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all disabled:opacity-50 shadow-xs"
        />

        <Button
          type="submit"
          variant="default"
          size="md"
          disabled={!inputText.trim() || isCoachLoading}
          leftIcon={<Send className="w-4 h-4" />}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold font-bold text-xs sm:text-sm shadow-md shadow-emerald-500/20 rounded-2xl px-5 py-3 flex-shrink-0"
        >
          Send
        </Button>
      </form>
    </div>
  );
};
