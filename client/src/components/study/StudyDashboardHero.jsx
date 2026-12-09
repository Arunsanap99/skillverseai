import React, { useState } from 'react';
import {
  GraduationCap,
  Plus,
  UploadCloud,
  Clock,
  FileText,
  Target,
  BarChart3,
  Flame,
  Trophy,
  Play,
  MessageSquare,
  BookOpen,
  BrainCircuit,
  Layers,
  Network,
  Calendar,
  CheckCircle2,
  Database,
  Cpu,
  Globe,
  Code2,
} from 'lucide-react';
import { Button } from '../ui/Button';

export const StudyDashboardHero = ({
  userName = 'Student',
  documentsCount = 0,
  onUploadClick,
  onSelectTool,
}) => {
  const [tasks, setTasks] = useState([
    { id: 't1', text: 'Revise DBMS – Normalization (30 min)', done: true },
    { id: 't2', text: 'Practice OS – Process Scheduling (45 min)', done: false },
    { id: 't3', text: 'Solve 10 CN MCQs (20 min)', done: false },
    { id: 't4', text: 'Update Study Notes (15 min)', done: false },
  ]);

  const stats = [
    { label: 'Total Study Time', value: '24.5 hrs', delta: '+18%', Icon: Clock, color: 'text-violet-600 bg-violet-100 dark:bg-violet-500/20 dark:text-violet-300' },
    { label: 'Documents', value: String(documentsCount), delta: 'Synced', Icon: FileText, color: 'text-blue-600 bg-blue-100 dark:bg-blue-500/20 dark:text-blue-300' },
    { label: 'Quizzes Completed', value: '16', delta: '+6', Icon: Target, color: 'text-rose-600 bg-rose-100 dark:bg-rose-500/20 dark:text-rose-300' },
    { label: 'Avg. Accuracy', value: '82%', delta: '+9%', Icon: BarChart3, color: 'text-sky-600 bg-sky-100 dark:bg-sky-500/20 dark:text-sky-300' },
    { label: 'Study Streak', value: '12 Days', delta: 'Active', Icon: Flame, color: 'text-amber-600 bg-amber-100 dark:bg-amber-500/20 dark:text-amber-300' },
    { label: 'Topics Completed', value: '68%', delta: 'On track', Icon: Trophy, color: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-500/20 dark:text-yellow-300' },
  ];

  const continueItems = [
    { title: 'DBMS', sub: 'Normalization · 60%', pct: 60, Icon: Database, bg: 'bg-violet-600' },
    { title: 'Operating System', sub: 'Process Management · 45%', pct: 45, Icon: Cpu, bg: 'bg-blue-600' },
    { title: 'Computer Networks', sub: 'TCP/IP Model · 30%', pct: 30, Icon: Globe, bg: 'bg-emerald-600' },
  ];

  const quickActions = [
    { id: 'notes', title: 'Ask AI Tutor', desc: 'Learn any topic', Icon: MessageSquare, color: 'bg-violet-600 text-white' },
    { id: 'notes', title: 'Generate Notes', desc: 'Summary & key points', Icon: BookOpen, color: 'bg-blue-500 text-white' },
    { id: 'quiz', title: 'Create Quiz', desc: 'Practice & test', Icon: BrainCircuit, color: 'bg-fuchsia-500 text-white' },
    { id: 'flashcards', title: 'Flashcards', desc: 'Revise & remember', Icon: Layers, color: 'bg-emerald-500 text-white' },
    { id: 'mindmap', title: 'Mind Map', desc: 'Visualize concepts', Icon: Network, color: 'bg-indigo-500 text-white' },
    { id: 'planner', title: 'Study Plan', desc: 'Personalized schedule', Icon: Calendar, color: 'bg-rose-500 text-white' },
  ];

  const subjects = [
    { name: 'DBMS', meta: '4 Topics · 3 Docs', pct: 60, Icon: Database, bar: 'bg-violet-600' },
    { name: 'OS', meta: '3 Topics · 2 Docs', pct: 45, Icon: Cpu, bar: 'bg-blue-600' },
    { name: 'CN', meta: '5 Topics · 4 Docs', pct: 30, Icon: Globe, bar: 'bg-emerald-600' },
    { name: 'TOC', meta: '4 Topics · 2 Docs', pct: 75, Icon: Code2, bar: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-5 mb-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">AI Study</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                AI-Powered Learning Workspace
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Your personal AI study assistant for smarter, faster and deeper learning.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onSelectTool?.('planner')}>
            <Plus className="w-4 h-4 mr-1" /> Create Workspace
          </Button>
          <Button size="sm" onClick={onUploadClick} className="bg-violet-600 hover:bg-violet-700 text-white">
            <UploadCloud className="w-4 h-4 mr-1.5" /> Upload Material
          </Button>
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="rounded-2xl p-5 sm:p-6 bg-gradient-to-r from-violet-100 via-purple-50 to-indigo-100 dark:from-violet-950/60 dark:via-[#161D2E] dark:to-indigo-950/60 border border-violet-200/70 dark:border-violet-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, <span className="text-violet-600 dark:text-violet-400">{userName}!</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">Continue your learning journey with AI</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={() => onSelectTool?.('notes')} className="bg-violet-600 hover:bg-violet-700 text-white">
              Ask AI Tutor →
            </Button>
            <Button size="sm" variant="outline" onClick={() => onSelectTool?.('quiz')}>
              Create Quiz
            </Button>
          </div>
        </div>
      </div>

      {/* 6 Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map(({ label, value, delta, Icon, color }) => (
          <div key={label} className="p-3.5 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold text-slate-900 dark:text-white truncate">{value}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</p>
              <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">{delta}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Continue Learning + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Continue Learning</h3>
            <span className="text-xs font-medium text-violet-600 dark:text-violet-400">View All →</span>
          </div>
          <div className="space-y-2.5">
            {continueItems.map(({ title, sub, pct, Icon, bg }) => (
              <div key={title} className="p-3 rounded-xl border border-slate-100 dark:border-[#1E2A45] bg-slate-50/70 dark:bg-[#161D2E] flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl ${bg} text-white flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{sub}</p>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 mt-1.5 overflow-hidden">
                    <div className="h-full bg-violet-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('notes')}
                  aria-label={`Continue ${title}`}
                  className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {quickActions.map(({ id, title, desc, Icon, color }) => (
              <button
                key={title}
                type="button"
                onClick={() => onSelectTool?.(id)}
                className="p-3 rounded-xl border border-slate-100 dark:border-[#1E2A45] bg-slate-50/70 dark:bg-[#161D2E] hover:border-violet-400/50 text-left flex items-start gap-2.5 transition-colors cursor-pointer"
              >
                <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* My Subjects + Study Plan Today */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-4 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">My Subjects ({subjects.length})</h3>
            <span className="text-xs font-medium text-violet-600 dark:text-violet-400">+ Add Subject</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {subjects.map(({ name, meta, pct, Icon, bar }) => (
              <div key={name} className="p-3 rounded-xl border border-slate-100 dark:border-[#1E2A45] bg-slate-50/70 dark:bg-[#161D2E] space-y-2">
                <div className={`w-8 h-8 rounded-lg ${bar} text-white flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">{meta}</p>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div className={`h-full ${bar} rounded-full`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Study Plan – Today</h3>
            <button type="button" onClick={() => onSelectTool?.('planner')} className="text-xs font-medium text-violet-600 dark:text-violet-400 cursor-pointer">
              View Plan →
            </button>
          </div>
          <div className="space-y-2">
            {tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
                className="w-full flex items-center gap-2 text-left text-xs cursor-pointer"
              >
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${t.done ? 'text-violet-600' : 'text-slate-300 dark:text-slate-600'}`} />
                <span className={t.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}>{t.text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
