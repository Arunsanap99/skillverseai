import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  Sparkles,
  CheckCircle2,
  Circle,
  Trash2,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Calendar as CalendarIcon,
  Layers,
  ListTodo,
  Timer,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  SkipForward,
  MoreHorizontal,
  Bot,
  Flame,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Undo2,
  AlertTriangle,
  Bell,
  Volume2,
  VolumeX,
  BookOpen,
  FileText,
  Video,
  Code2,
  HelpCircle,
  Brain,
} from 'lucide-react';
import { studyStudioApi } from '../../services/studyAssistantService';
import { GlobalLoader } from '../common/GlobalLoader';
import { toast } from 'sonner';

const FOCUS_PRESETS = {
  pomodoro: { label: 'Pomodoro', workMin: 25, breakMin: 5 },
  deep: { label: 'Deep Focus', workMin: 50, breakMin: 10 },
  quick: { label: 'Quick Revision', workMin: 15, breakMin: 3 },
  custom: { label: 'Custom', workMin: 30, breakMin: 5 },
};

const GOAL_TYPES = [
  { id: 'semester_exam', label: 'Semester Exam' },
  { id: 'placement', label: 'Placement Prep' },
  { id: 'tcs_nqt', label: 'TCS NQT' },
  { id: 'interview', label: 'Tech Interview' },
  { id: 'competitive_exam', label: 'Competitive Exam' },
  { id: 'dsa', label: 'DSA Mastery' },
  { id: 'custom', label: 'Custom Goal' },
];

const FOCUS_STORAGE_KEY = 'skillverse_planner_focus_timer_v1';

function formatClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatReadableTime(hhmm = '17:00') {
  const [hStr, mStr] = String(hhmm || '17:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr) || 0;
  if (!Number.isFinite(h)) return hhmm;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function formatLocalYmd(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekDates(anchorDateStr) {
  const anchor = new Date(`${anchorDateStr}T12:00:00`);
  const day = anchor.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor.getTime() + mondayOffset * 86400000);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(monday.getTime() + i * 86400000);
    return {
      date: formatLocalYmd(dt),
      dayShort: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: dt.getDate(),
    };
  });
}

function getMonthGrid(anchorDateStr) {
  const anchor = new Date(`${anchorDateStr}T12:00:00`);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12, 0, 0);
  const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1;
  const gridStart = new Date(first.getTime() - startOffset * 86400000);
  return Array.from({ length: 35 }, (_, i) => {
    const dt = new Date(gridStart.getTime() + i * 86400000);
    return {
      date: formatLocalYmd(dt),
      dayNum: dt.getDate(),
      inMonth: dt.getMonth() === anchor.getMonth(),
    };
  });
}

function playFocusChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch { }
}

function getResourceIcon(resourceType = 'notes') {
  switch (resourceType) {
    case 'videos': return Video;
    case 'quiz': return HelpCircle;
    case 'flashcards': return Brain;
    case 'coding': return Code2;
    case 'workspace': return FileText;
    default: return BookOpen;
  }
}

export const StudyPlannerView = ({
  plans = [],
  subjects = [],
  documents = [],
  notes = [],
  onRefresh,
  onNavigateView,
}) => {
  const navigate = useNavigate();
  const todayStr = formatLocalYmd(new Date());

  const [subTab, setSubTab] = useState('today'); // 'today' | 'calendar' | 'plans' | 'tasks' | 'focus'
  const [activePlanId, setActivePlanId] = useState(plans[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [calendarMode, setCalendarMode] = useState('week'); // 'day' | 'week' | 'month' | 'agenda'
  const [calendarFilter, setCalendarFilter] = useState('all');
  const [showInsights, setShowInsights] = useState(true);
  const [openMenuTaskId, setOpenMenuTaskId] = useState('');
  const [stats, setStats] = useState({ todayFocusMinutes: 0, streakDays: 0, heatmap: [], weakTopics: [], dueReviewCards: 0, recentFocusSessions: [] });

  // Modals & Drawers
  const [showGenModal, setShowGenModal] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState('balanced');
  const [reschedulePreview, setReschedulePreview] = useState(null);
  const [rescheduling, setRescheduling] = useState(false);

  // AI Plan Generator Form + Editable Preview
  const [genStep, setGenStep] = useState('form'); // 'form' | 'preview'
  const [genTitle, setGenTitle] = useState('Semester Exam Prep Plan');
  const [genGoalType, setGenGoalType] = useState('semester_exam');
  const [genSubjects, setGenSubjects] = useState(subjects.map((s) => s.name).filter(Boolean).join(', ') || 'Data Structures, Operating Systems');
  const [genTopics, setGenTopics] = useState('');
  const [genWeakSubjects, setGenWeakSubjects] = useState('');
  const [genExamDate, setGenExamDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [genDailyHours, setGenDailyHours] = useState(2);
  const [genProficiency, setGenProficiency] = useState('Intermediate');
  const [genLanguage, setGenLanguage] = useState('English');
  const [genPreferredStart, setGenPreferredStart] = useState('17:00');
  const [genBreakMin, setGenBreakMin] = useState(10);
  const [genCollegeStart, setGenCollegeStart] = useState('09:00');
  const [genCollegeEnd, setGenCollegeEnd] = useState('15:00');
  const [genHasCollege, setGenHasCollege] = useState(false);
  const [genRestDays, setGenRestDays] = useState(['Sun']);
  const [genDocId, setGenDocId] = useState('');
  const [genNoteId, setGenNoteId] = useState('');
  const [genSyllabusText, setGenSyllabusText] = useState('');
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [previewPlan, setPreviewPlan] = useState(null);

  // Manual Task Form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Data Structures');
  const [taskDate, setTaskDate] = useState(todayStr);
  const [taskStartTime, setTaskStartTime] = useState('17:00');
  const [taskMinutes, setTaskMinutes] = useState(45);
  const [taskPriority, setTaskPriority] = useState('High');
  const [taskResourceType, setTaskResourceType] = useState('notes');

  // Tasks Filter
  const [taskFilter, setTaskFilter] = useState('all');
  const [editingTaskId, setEditingTaskId] = useState('');
  const [editTaskTitle, setEditTaskTitle] = useState('');

  // AI Mentor
  const [mentorInput, setMentorInput] = useState('');
  const [mentorReply, setMentorReply] = useState('');
  const [mentorLoading, setMentorLoading] = useState(false);

  // Notifications & Quiet Hours
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [snoozedUntilMs, setSnoozedUntilMs] = useState(0);
  const [ocrLoading, setOcrLoading] = useState(false);
  const remindedTaskIdsRef = useRef(new Set());

  // Persistent Timestamp-Based Focus Timer
  const [focusPreset, setFocusPreset] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) || '{}');
      return saved.preset || 'pomodoro';
    } catch {
      return 'pomodoro';
    }
  });
  const [customWorkMin, setCustomWorkMin] = useState(30);
  const [customBreakMin, setCustomBreakMin] = useState(5);
  const [focusPhase, setFocusPhase] = useState('work'); // 'work' | 'break'
  const [focusRunning, setFocusRunning] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) || '{}');
      return Boolean(saved.running && saved.endAtMs && saved.endAtMs > Date.now());
    } catch {
      return false;
    }
  });
  const [focusEndAtMs, setFocusEndAtMs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) || '{}');
      return Number(saved.endAtMs || 0);
    } catch {
      return 0;
    }
  });
  const [focusRemainingSec, setFocusRemainingSec] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) || '{}');
      if (saved.running && saved.endAtMs) {
        return Math.max(0, Math.ceil((saved.endAtMs - Date.now()) / 1000));
      }
      if (saved.remainingSec) return Number(saved.remainingSec);
    } catch { }
    return 25 * 60;
  });
  const [focusTotalSec, setFocusTotalSec] = useState(25 * 60);
  const [focusNotes, setFocusNotes] = useState('');
  const [focusTaskId, setFocusTaskId] = useState('');
  const [floatingTimer, setFloatingTimer] = useState(false);
  const focusContainerRef = useRef(null);
  const [focusFullscreen, setFocusFullscreen] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const s = await studyStudioApi.getStudyPlannerStats();
      if (s) setStats(s);
    } catch { }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, plans.length]);

  useEffect(() => {
    if (!activePlanId && plans.length > 0) {
      const activeFirst = plans.find((p) => (p.status || 'active') === 'active') || plans[0];
      setActivePlanId(activeFirst.id);
    }
  }, [plans, activePlanId]);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) || plans.find((p) => (p.status || 'active') === 'active') || plans[0] || null,
    [plans, activePlanId]
  );

  const tasks = activePlan?.tasks || [];
  const todayTasks = useMemo(() => tasks.filter((t) => t.date === selectedDate && !t.skipped), [tasks, selectedDate]);
  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const todayPlannedMin = todayTasks.reduce((acc, t) => acc + (Number(t.minutes) || 0), 0);
  const allCompleted = tasks.filter((t) => t.completed).length;
  const examDaysLeft = activePlan?.examDate
    ? Math.max(0, Math.ceil((new Date(`${activePlan.examDate}T23:59:59`).getTime() - Date.now()) / 86400000))
    : 0;
  const examFormatted = activePlan?.examDate
    ? new Date(`${activePlan.examDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Not set';

  const missedTasksCount = useMemo(
    () => tasks.filter((t) => !t.completed && !t.skipped && t.date < todayStr).length,
    [tasks, todayStr]
  );

  // Sync Focus Timer across refreshes/tabs via timestamp
  useEffect(() => {
    try {
      localStorage.setItem(
        FOCUS_STORAGE_KEY,
        JSON.stringify({
          preset: focusPreset,
          running: focusRunning,
          endAtMs: focusEndAtMs,
          remainingSec: focusRemainingSec,
          phase: focusPhase,
        })
      );
    } catch { }
  }, [focusPreset, focusRunning, focusEndAtMs, focusRemainingSec, focusPhase]);

  useEffect(() => {
    if (!focusRunning || !focusEndAtMs) return;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((focusEndAtMs - Date.now()) / 1000));
      setFocusRemainingSec(rem);
      if (rem <= 0) {
        setFocusRunning(false);
        if (soundEnabled) playFocusChime();
        const finishedDuration = focusTotalSec;
        if (focusPhase === 'work') {
          studyStudioApi
            .logFocusSession({
              durationSec: finishedDuration,
              mode: focusPreset,
              planId: activePlan?.id || '',
              taskId: focusTaskId || '',
              notes: focusNotes,
            })
            .then(() => {
              loadStats();
              onRefresh?.();
            })
            .catch(() => {});
          const brMin = focusPreset === 'custom' ? customBreakMin : (FOCUS_PRESETS[focusPreset]?.breakMin || 5);
          toast.success(`Focus block complete! Take a ${brMin}-minute break.`);
          setFocusPhase('break');
          setFocusTotalSec(brMin * 60);
          setFocusRemainingSec(brMin * 60);
        } else {
          const wkMin = focusPreset === 'custom' ? customWorkMin : (FOCUS_PRESETS[focusPreset]?.workMin || 25);
          toast.info('Break finished! Ready for your next focus block.');
          setFocusPhase('work');
          setFocusTotalSec(wkMin * 60);
          setFocusRemainingSec(wkMin * 60);
        }
      }
    }, 500);
    return () => clearInterval(id);
  }, [focusRunning, focusEndAtMs, focusPhase, focusPreset, focusTotalSec, customWorkMin, customBreakMin, soundEnabled, activePlan?.id, focusTaskId, focusNotes, loadStats, onRefresh]);

  const handleSelectFocusPreset = (presetKey) => {
    setFocusPreset(presetKey);
    setFocusRunning(false);
    setFocusPhase('work');
    const wk = presetKey === 'custom' ? Math.max(5, Number(customWorkMin) || 30) : (FOCUS_PRESETS[presetKey]?.workMin || 25);
    setFocusTotalSec(wk * 60);
    setFocusRemainingSec(wk * 60);
    setFocusEndAtMs(0);
  };

  const handleStartPauseFocus = () => {
    if (focusRunning) {
      setFocusRunning(false);
      setFocusEndAtMs(0);
    } else {
      const end = Date.now() + Math.max(1, focusRemainingSec) * 1000;
      setFocusEndAtMs(end);
      setFocusRunning(true);
    }
  };

  const handleResetFocus = () => {
    setFocusRunning(false);
    setFocusEndAtMs(0);
    setFocusPhase('work');
    const wk = focusPreset === 'custom' ? Math.max(5, Number(customWorkMin) || 30) : (FOCUS_PRESETS[focusPreset]?.workMin || 25);
    setFocusTotalSec(wk * 60);
    setFocusRemainingSec(wk * 60);
  };

  // Start Learning -> navigates to exact SkillVerse module without auto-completing!
  const handleStartLearning = (task) => {
    const rt = task.resourceType || 'notes';
    const qTopic = encodeURIComponent(task.topic || task.title || '');
    if (rt === 'coding') {
      navigate(`/app/coding/workspace?topic=${qTopic}`);
      return;
    }
    if (rt === 'aptitude') {
      navigate('/app/placement/aptitude');
      return;
    }
    if (rt === 'interview') {
      navigate('/app/placement/mock-interviews');
      return;
    }
    if (rt === 'communication') {
      navigate('/app/learning/communication-coach');
      return;
    }
    if (rt === 'flashcards') {
      if (onNavigateView) onNavigateView('quiz_flashcards', { topic: task.topic || task.title, mode: 'flashcards' });
      else navigate(`/app/learning/study-assistant?view=quiz_flashcards&mode=flashcards&topic=${qTopic}`);
      return;
    }
    if (rt === 'quiz') {
      if (onNavigateView) onNavigateView('quiz_flashcards', { topic: task.topic || task.title, mode: 'quiz' });
      else navigate(`/app/learning/study-assistant?view=quiz_flashcards&topic=${qTopic}`);
      return;
    }
    if (rt === 'videos') {
      if (onNavigateView) onNavigateView('videos', { topic: task.topic || task.title });
      else navigate(`/app/learning/study-assistant?view=videos&topic=${qTopic}`);
      return;
    }
    if (rt === 'workspace') {
      if (onNavigateView) onNavigateView('workspace');
      else navigate('/app/learning/study-assistant?view=workspace');
      return;
    }
    if (rt === 'research') {
      if (onNavigateView) onNavigateView('research');
      else navigate('/app/learning/study-assistant?view=research');
      return;
    }
    if (onNavigateView) onNavigateView('notes', { topic: task.topic || task.title });
    else navigate(`/app/learning/study-assistant?view=notes&topic=${qTopic}`);
  };

  const handleToggleTask = async (task) => {
    if (!activePlan) return;
    await studyStudioApi.updateStudyPlanTask(activePlan.id, task.id, { completed: !task.completed });
    await Promise.all([onRefresh?.(), loadStats()]);
  };

  const handlePatchTask = async (taskId, patch, toastMsg = '') => {
    if (!activePlan) return;
    const updated = await studyStudioApi.updateStudyPlanTask(activePlan.id, taskId, patch);
    if (updated?.conflicts?.length) {
      toast.warning(updated.conflicts[0].reason);
    } else if (toastMsg) {
      toast.success(toastMsg);
    }
    setOpenMenuTaskId('');
    await onRefresh?.();
  };

  const handleDeleteTask = async (taskId) => {
    if (!activePlan) return;
    await studyStudioApi.deleteStudyPlanTask(activePlan.id, taskId);
    toast.success('Task deleted');
    setOpenMenuTaskId('');
    await onRefresh?.();
  };

  const handlePreviewAiPlan = async (e) => {
    e.preventDefault();
    try {
      setGeneratingPlan(true);
      const preview = await studyStudioApi.previewStudyPlan({
        title: genTitle.trim() || 'Study Plan',
        goalType: genGoalType,
        subjects: genSubjects.split(',').map((s) => s.trim()).filter(Boolean),
        targetTopics: genTopics.split(',').map((s) => s.trim()).filter(Boolean),
        weakSubjects: genWeakSubjects.split(',').map((s) => s.trim()).filter(Boolean),
        examDate: genExamDate,
        dailyHours: Number(genDailyHours) || 2,
        proficiency: genProficiency,
        language: genLanguage,
        preferredStartTime: genPreferredStart,
        breakMinutes: Number(genBreakMin) || 10,
        restDays: genRestDays,
        fixedCommitments: genHasCollege ? [{ label: 'College / Work', start: genCollegeStart, end: genCollegeEnd }] : [],
        documentId: genDocId,
        noteId: genNoteId,
        syllabusText: genSyllabusText,
      });
      setPreviewPlan(preview);
      setGenStep('preview');
    } catch (err) {
      toast.error(err?.message || 'Failed to generate AI plan preview');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleSavePreviewedPlan = async () => {
    if (!previewPlan) return;
    try {
      setGeneratingPlan(true);
      const saved = await studyStudioApi.saveStudyPlan(previewPlan);
      toast.success(`Saved "${saved.title}" (${saved.tasks?.length || 0} sessions)`);
      setActivePlanId(saved.id);
      setShowGenModal(false);
      setGenStep('form');
      setPreviewPlan(null);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to save study plan');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleAddManualTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    let targetPlanId = activePlan?.id;
    if (!targetPlanId) {
      const blank = await studyStudioApi.saveStudyPlan({
        title: 'My Custom Study Plan',
        subjects: [taskSubject || 'General'],
        examDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        dailyHours: 2,
        tasks: [],
      });
      targetPlanId = blank.id;
      setActivePlanId(blank.id);
    }
    const res = await studyStudioApi.addStudyPlanTask(targetPlanId, {
      title: taskTitle.trim(),
      subject: taskSubject.trim() || 'General',
      topic: taskTitle.trim(),
      date: taskDate,
      startTime: taskStartTime,
      minutes: Number(taskMinutes) || 45,
      priority: taskPriority,
      resourceType: taskResourceType,
    });
    if (res?.conflicts?.length) {
      toast.warning(`Added with conflict warning: ${res.conflicts[0].reason}`);
    } else {
      toast.success('Task added to schedule');
    }
    setTaskTitle('');
    setShowAddTaskModal(false);
    await onRefresh?.();
  };

  const handlePreviewReschedule = async (mode = rescheduleMode) => {
    if (!activePlan) return;
    try {
      setRescheduling(true);
      const res = await studyStudioApi.rescheduleStudyPlan(activePlan.id, { mode, apply: false });
      setReschedulePreview(res?.preview || null);
      setShowRescheduleModal(true);
    } catch (err) {
      toast.error(err?.message || 'Unable to compute reschedule');
    } finally {
      setRescheduling(false);
    }
  };

  const handleApplyReschedule = async () => {
    if (!activePlan) return;
    try {
      setRescheduling(true);
      const res = await studyStudioApi.rescheduleStudyPlan(activePlan.id, { mode: rescheduleMode, apply: true });
      toast.success(res?.preview?.summary || 'Schedule updated');
      setShowRescheduleModal(false);
      setReschedulePreview(null);
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to apply reschedule');
    } finally {
      setRescheduling(false);
    }
  };

  const handleUndoReschedule = async () => {
    if (!activePlan) return;
    try {
      await studyStudioApi.undoStudyPlanReschedule(activePlan.id);
      toast.success('Restored previous schedule');
      await onRefresh?.();
    } catch (err) {
      toast.error(err?.message || 'Nothing to undo');
    }
  };

  const handleAskMentor = async (e) => {
    if (e) e.preventDefault();
    try {
      setMentorLoading(true);
      const res = await studyStudioApi.askStudyPlannerMentor({
        question: mentorInput.trim() || 'Give me a concise recommendation for today.',
        planId: activePlan?.id || '',
      });
      setMentorReply(res?.reply || '');
      setMentorInput('');
    } catch {
      toast.error('Study Mentor unavailable right now');
    } finally {
      setMentorLoading(false);
    }
  };

  const handleToggleBrowserReminders = async () => {
    if (remindersEnabled) {
      setRemindersEnabled(false);
      toast.info('Browser study reminders paused');
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission().catch(() => 'denied');
      if (perm !== 'granted') {
        toast.info('Enable browser notifications in site settings to receive reminders.');
        return;
      }
    }
    setRemindersEnabled(true);
    toast.success('Exam & session reminders enabled (quiet hours 22:00–07:00)');
  };

  useEffect(() => {
    if (!remindersEnabled) return;
    const check = () => {
      if (Date.now() < snoozedUntilMs) return;
      const now = new Date();
      const hour = now.getHours();
      if (hour >= 22 || hour < 7) return; // Quiet hours
      const nowMin = hour * 60 + now.getMinutes();
      for (const t of todayTasks) {
        if (t.completed || t.skipped || remindedTaskIdsRef.current.has(t.id)) continue;
        const [th, tm] = String(t.startTime || '17:00').split(':').map(Number);
        const startMin = (Number.isFinite(th) ? th : 17) * 60 + (Number.isFinite(tm) ? tm : 0);
        if (startMin >= nowMin && startMin - nowMin <= 15) {
          remindedTaskIdsRef.current.add(t.id);
          toast.info(`Upcoming study task: ${t.title} at ${formatReadableTime(t.startTime)}`, {
            action: {
              label: 'Snooze 15m',
              onClick: () => setSnoozedUntilMs(Date.now() + 15 * 60 * 1000),
            },
          });
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification('SkillVerse Study Reminder', {
                body: `${t.title} starts at ${formatReadableTime(t.startTime)} (${t.minutes} min)`,
              });
            } catch { }
          }
          break;
        }
      }
    };
    check();
    const tid = setInterval(check, 60000);
    return () => clearInterval(tid);
  }, [remindersEnabled, snoozedUntilMs, todayTasks]);

  const handleSyllabusImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setOcrLoading(true);
      const reader = new FileReader();
      const b64 = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      const res = await studyStudioApi.extractSyllabusOcr(b64, file.type || 'image/png');
      if (res?.text) {
        setGenSyllabusText((prev) => (prev ? `${prev}\n${res.text}` : res.text));
        toast.success('Extracted syllabus topics from image via OCR');
      }
    } catch (err) {
      toast.error(err?.message || 'Syllabus image OCR failed');
    } finally {
      setOcrLoading(false);
    }
  };

  // Skillo Voice Command Hooks
  useEffect(() => {
    window.__skillversePlannerActions = {
      readSchedule: () =>
        todayTasks.length > 0
          ? `You have ${todayTasks.length} tasks on ${selectedDate}: ${todayTasks.map((t) => `${formatReadableTime(t.startTime)} ${t.title}`).join(', ')}.`
          : `You have no tasks scheduled for ${selectedDate}.`,
      startFocus: () => {
        if (!focusRunning) handleStartPauseFocus();
        return `Focus timer started (${formatClock(focusRemainingSec)}).`;
      },
      reschedule: () => {
        handlePreviewReschedule('balanced');
        return 'Opened automatic reschedule preview.';
      },
      completeNextTask: () => {
        const next = todayTasks.find((t) => !t.completed);
        if (!next) return 'All tasks for today are already completed!';
        handleToggleTask(next);
        return `Marked "${next.title}" complete.`;
      },
    };
    return () => {
      try { delete window.__skillversePlannerActions; } catch { }
    };
  });

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const monthDates = useMemo(() => getMonthGrid(selectedDate), [selectedDate]);
  const monthLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const focusProgressPct = focusTotalSec > 0 ? Math.round(((focusTotalSec - focusRemainingSec) / focusTotalSec) * 100) : 0;

  return (
    <div className="space-y-3 md:space-y-3.5 lg:pb-16">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#7C3AED] text-white flex items-center justify-center shadow-sm shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-[#111827] dark:text-white leading-tight truncate">
              Study Planner
            </h1>
            <p className="text-[11px] text-[#4B5563] dark:text-[#94A3B8] truncate">
              Plan your study sessions, practice and revision.
            </p>
          </div>
        </div>

        <div className="plan-actions flex flex-wrap items-center gap-2">
          {plans.length > 0 && (
            <select
              value={activePlan?.id || ''}
              onChange={(e) => setActivePlanId(e.target.value)}
              aria-label="Select Study Plan"
              className="max-w-[210px] truncate px-2.5 py-1.5 rounded-xl border border-[#DCE0F2] dark:border-[#303C50] bg-white dark:bg-[#11182B] text-xs font-semibold text-[#111827] dark:text-white dark:[color-scheme:dark]"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}{p.status && p.status !== 'active' ? ` (${p.status})` : ''}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => { setTaskDate(selectedDate); setShowAddTaskModal(true); }}
            className="px-3 py-1.5 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#11182B] text-xs font-bold text-[#111827] dark:text-white hover:border-[#6D4AFF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
          <button
            type="button"
            onClick={() => { setGenStep('form'); setPreviewPlan(null); setShowGenModal(true); }}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#7C3AED] text-white text-xs font-bold shadow-[0_6px_16px_-4px_rgba(109,74,255,0.45)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Generate AI Plan
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-sm:[&>button]:px-2.5">
          {[
            { id: 'today', label: 'Today' },
            { id: 'calendar', label: 'Calendar' },
            { id: 'plans', label: 'My Plans' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'focus', label: 'Focus Mode' },
          ].map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-[#6D4AFF] text-white shadow-xs'
                    : 'bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] hover:border-[#6D4AFF]/50'
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Compact KPI Cards */}
      <div className="plan-metrics grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] hover:border-[#6D4AFF]/40 transition-colors p-3.5 flex items-center gap-3 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)]">
          <span className="w-10 h-10 rounded-xl bg-[#6D4AFF]/15 border border-[#6D4AFF]/25 text-[#6D4AFF] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">Today&apos;s tasks</div>
            <div className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-white leading-snug">{todayCompleted} / {todayTasks.length}</div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] hover:border-sky-500/40 transition-colors p-3.5 flex items-center gap-3 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)]">
          <span className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 text-sky-500 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">Focus time</div>
            <div className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-white leading-snug">
              {stats.todayFocusMinutes ?? 0} / {todayPlannedMin} min
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] hover:border-emerald-500/40 transition-colors p-3.5 flex items-center gap-3 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)]">
          <span className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-500 flex items-center justify-center shrink-0">
            <Layers className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">Plan progress</div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-white leading-snug">{allCompleted} / {tasks.length}</span>
              <span className="pl-2.5 border-l border-[#E6E8F5] dark:border-[#24324E] text-[11px] text-[#6B7280] dark:text-[#94A3B8] inline-flex items-center gap-1 truncate">
                <Flame className="w-3 h-3 text-amber-500 shrink-0" /> {stats.streakDays ?? 0}-day streak
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] hover:border-amber-500/40 transition-colors p-3.5 flex items-center gap-3 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)]">
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-500 flex items-center justify-center shrink-0">
            <CalendarClock className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">Exam in</div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-white leading-snug shrink-0">
                {activePlan ? `${examDaysLeft} days` : '—'}
              </span>
              {activePlan && (
                <span className="pl-2.5 border-l border-[#E6E8F5] dark:border-[#24324E] text-[11px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                  {examFormatted}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TODAY TAB: 70% Timeline + 30% Collapsible Focus & Insights */}
      {subTab === 'today' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* 70% Timeline */}
          <div className={`${showInsights ? 'lg:col-span-8' : 'lg:col-span-12'} rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-4 space-y-3 shadow-[0_8px_28px_-12px_rgba(109,74,255,0.12)]`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#111827] dark:text-white">
                  {selectedDate === todayStr ? "Today's schedule" : `Schedule for ${selectedDate}`}
                </div>
                <div className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                  {todayTasks.length} sessions • {(todayPlannedMin / 60).toFixed(1)}h planned
                  {missedTasksCount > 0 && (
                    <span className="ml-2 text-amber-500 font-semibold">• {missedTasksCount} missed task(s)</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#111827] dark:text-white mr-1">{monthLabel}</span>
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date(new Date(`${selectedDate}T00:00:00`).getTime() - 7 * 86400000).toISOString().slice(0, 10))}
                  aria-label="Previous week"
                  className="p-1 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date(new Date(`${selectedDate}T00:00:00`).getTime() + 7 * 86400000).toISOString().slice(0, 10))}
                  aria-label="Next week"
                  className="p-1 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1] cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Week Day Strip */}
            <div className="grid grid-cols-7 gap-1.5 rounded-xl bg-[#FAF9FF] dark:bg-[#0D1324] border border-[#E6E8F5] dark:border-[#1E2A45] p-1">
              {weekDates.map((wd) => {
                const isSelected = wd.date === selectedDate;
                return (
                  <button
                    key={wd.date}
                    type="button"
                    onClick={() => setSelectedDate(wd.date)}
                    className={`py-2 rounded-lg text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#6D4AFF] text-white shadow-xs'
                        : 'text-[#374151] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#161E32]'
                    }`}
                  >
                    <div className="text-[10px] opacity-80">{wd.dayShort}</div>
                    <div className="text-sm font-extrabold leading-tight">{wd.dayNum}</div>
                  </button>
                );
              })}
            </div>

            {/* Conflict Alert if any */}
            {(activePlan?.conflicts || []).length > 0 && (
              <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{activePlan.conflicts[0].reason}</span>
                </span>
                <button type="button" onClick={() => handlePreviewReschedule('balanced')} className="font-bold underline cursor-pointer shrink-0">
                  Auto-fix
                </button>
              </div>
            )}

            {/* Today's Session Rows */}
            <div className="space-y-2">
              {todayTasks.length === 0 ? (
                <div className="py-8 px-4 rounded-xl border border-dashed border-[#DCE0F2] dark:border-[#24324E] text-center space-y-2">
                  <div className="text-xs font-bold text-[#111827] dark:text-white">No study sessions scheduled for {selectedDate}</div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    Click &ldquo;Generate AI Plan&rdquo; to create a personalized schedule or add a task manually.
                  </p>
                </div>
              ) : (
                todayTasks.map((t, tIdx) => {
                  const Icon = getResourceIcon(t.resourceType);
                  const isPrimaryAction = !t.completed && tIdx === 0;
                  const actionLabel =
                    t.resourceType === 'quiz'
                      ? 'Start quiz'
                      : t.resourceType === 'flashcards'
                        ? 'Review cards'
                        : 'Start learning';
                  return (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl border flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-all ${
                        t.completed
                          ? 'bg-emerald-500/5 border-emerald-500/30 opacity-75'
                          : isPrimaryAction
                            ? 'bg-[#F5F3FF] dark:bg-[#1A1635] border-[#6D4AFF]/50 shadow-xs'
                            : 'bg-[#FAF9FF] dark:bg-[#131B30] border-[#E6E8F5] dark:border-[#24324E] hover:border-[#6D4AFF]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(t)}
                          aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="text-[#6D4AFF] shrink-0 cursor-pointer"
                        >
                          {t.completed ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-[#94A3B8] hover:text-[#6D4AFF]" />}
                        </button>

                        <span className="text-[11px] font-mono font-semibold text-[#6B7280] dark:text-[#94A3B8] w-16 shrink-0">
                          {formatReadableTime(t.startTime)}
                        </span>

                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                          style={{ backgroundColor: `${t.color || '#6D4AFF'}22`, color: t.color || '#A78BFA' }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>

                        <div className="min-w-0">
                          <div className={`text-xs font-bold text-[#111827] dark:text-white truncate flex items-center gap-1.5 ${t.completed ? 'line-through' : ''}`}>
                            <span className="truncate">{t.title}</span>
                            {t.locked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                          </div>
                          <div className="text-[10.5px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                            {t.minutes} min
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 relative">
                        <button
                          type="button"
                          onClick={() => handleStartLearning(t)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isPrimaryAction
                              ? 'bg-[#6D4AFF] hover:bg-[#5B3CE6] text-white shadow-xs'
                              : 'bg-white dark:bg-[#161E32] border border-[#DCE0F2] dark:border-[#2D3A54] text-[#111827] dark:text-white hover:border-[#6D4AFF]'
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current" /> {actionLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenMenuTaskId(openMenuTaskId === t.id ? '' : t.id)}
                          aria-label="Task actions"
                          className="p-1.5 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[#6B7280] dark:text-[#CBD5E1] hover:border-[#6D4AFF] cursor-pointer"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTaskId === t.id && (
                          <div className="absolute right-0 top-9 z-30 w-44 rounded-xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] shadow-xl p-1 text-xs space-y-0.5">
                            <button
                              type="button"
                              onClick={() => { setFocusTaskId(t.id); setSubTab('focus'); setOpenMenuTaskId(''); }}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#6D4AFF]/10 flex items-center gap-2 cursor-pointer"
                            >
                              <Timer className="w-3.5 h-3.5 text-[#6D4AFF]" /> Focus on Task
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePatchTask(t.id, { locked: !t.locked }, t.locked ? 'Task unlocked' : 'Task locked')}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#6D4AFF]/10 flex items-center gap-2 cursor-pointer"
                            >
                              {t.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                              <span>{t.locked ? 'Unlock' : 'Lock Time'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextDay = new Date(new Date(`${t.date}T00:00:00`).getTime() + 86400000).toISOString().slice(0, 10);
                                handlePatchTask(t.id, { date: nextDay }, `Postponed to ${nextDay}`);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#6D4AFF]/10 flex items-center gap-2 cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5" /> Postpone +1 Day
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePatchTask(t.id, { skipped: true }, 'Task skipped')}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#6D4AFF]/10 flex items-center gap-2 cursor-pointer"
                            >
                              <SkipForward className="w-3.5 h-3.5" /> Skip
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(t.id)}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setTaskDate(selectedDate); setShowAddTaskModal(true); }}
                  className="px-3 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add a task
                </button>
                {activePlan && (
                  <button
                    type="button"
                    disabled={rescheduling}
                    onClick={() => handlePreviewReschedule('balanced')}
                    className="px-3 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] text-xs font-semibold text-[#111827] dark:text-white hover:border-[#6D4AFF] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reschedule
                  </button>
                )}
              </div>

              {activePlan?.lastScheduleSnapshot && (
                <button
                  type="button"
                  onClick={handleUndoReschedule}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#6D4AFF] dark:text-[#C4B5FD] hover:bg-[#6D4AFF]/10 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3 h-3" /> Undo Reschedule
                </button>
              )}
            </div>
          </div>

          {/* 30% Collapsible Focus Timer + AI Mentor + Heatmap */}
          {showInsights && (
            <div className="lg:col-span-4 space-y-2.5 pb-14">
              {/* Focus Timer Card */}
              <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 space-y-2.5 shadow-[0_8px_28px_-12px_rgba(109,74,255,0.12)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827] dark:text-white">
                    Focus Timer {focusPhase === 'break' ? '(Break)' : ''}
                  </span>
                  <select
                    value={focusPreset}
                    onChange={(e) => handleSelectFocusPreset(e.target.value)}
                    aria-label="Focus Preset"
                    className="px-2 py-1 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[11px] font-semibold text-[#111827] dark:text-white dark:[color-scheme:dark]"
                  >
                    {Object.entries(FOCUS_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>

                {/* Circular Animated Timer with Outer Tick Ring */}
                <div className="flex items-center justify-center py-1">
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="2.5" strokeDasharray="1.5 3.5" />
                      <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(109,74,255,0.18)" strokeWidth="5" />
                      <circle
                        cx="50"
                        cy="50"
                        r="41"
                        fill="none"
                        stroke={focusPhase === 'break' ? '#10B981' : '#6D4AFF'}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={257.61}
                        strokeDashoffset={257.61 * (1 - focusProgressPct / 100)}
                        className="transition-all duration-300"
                      />
                    </svg>
                    <span className="absolute text-2xl font-extrabold font-mono text-[#111827] dark:text-white tracking-tight">
                      {formatClock(focusRemainingSec)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleStartPauseFocus}
                    className="px-4 py-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B3CE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{focusRunning ? 'Pause' : 'Start focus'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFocus}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] text-xs font-semibold text-[#4B5563] dark:text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
              </div>

              {/* AI Suggestion Card */}
              <div className="rounded-2xl bg-gradient-to-b from-[#F5F3FF] to-white dark:from-[#1A1635] dark:to-[#11182B] border border-[#6D4AFF]/35 p-3.5 space-y-1.5 shadow-[0_8px_28px_-12px_rgba(109,74,255,0.12)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D4AFF] dark:text-[#C4B5FD]">
                    <Sparkles className="w-3.5 h-3.5" /> AI Suggestion
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleBrowserReminders}
                    title="Toggle Exam & Session Reminders"
                    className={`p-1 rounded-lg cursor-pointer ${remindersEnabled ? 'text-emerald-500 bg-emerald-500/10' : 'text-[#94A3B8]'}`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#374151] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-wrap">
                  {mentorReply ||
                    activePlan?.aiRecommendations?.[0] ||
                    (stats.weakTopics?.[0]?.topic
                      ? `Review ${stats.weakTopics[0].topic} before your quiz.`
                      : 'Review your scheduled notes before your quiz.')}
                </p>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onNavigateView?.('notes')}
                    className="text-[11px] font-bold text-[#6D4AFF] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                  >
                    View notes →
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskMentor()}
                    disabled={mentorLoading}
                    className="text-[11px] font-semibold text-[#6B7280] dark:text-[#94A3B8] hover:text-[#6D4AFF] cursor-pointer"
                  >
                    {mentorLoading ? 'Thinking...' : 'Refresh tip'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CALENDAR TAB: Day / Week / Month / Agenda + Drag & Drop + Resize */}
      {subTab === 'calendar' && (
        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {['day', 'week', 'month', 'agenda'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCalendarMode(m)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    calendarMode === m
                      ? 'bg-[#6D4AFF] text-white'
                      : 'bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E] text-[#4B5563] dark:text-[#CBD5E1]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={calendarFilter}
                onChange={(e) => setCalendarFilter(e.target.value)}
                aria-label="Filter calendar tasks"
                className="px-2.5 py-1 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs dark:[color-scheme:dark]"
              >
                <option value="all">All Tasks</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
              <span className="text-xs font-bold text-[#111827] dark:text-white">{monthLabel}</span>
            </div>
          </div>

          {(calendarMode === 'week' || calendarMode === 'day') && (
            <div className={`grid gap-2 ${calendarMode === 'day' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-7'}`}>
              {(calendarMode === 'day' ? [{ date: selectedDate, dayShort: 'Selected', dayNum: selectedDate.slice(8) }] : weekDates).map((wd) => {
                const dayList = tasks.filter(
                  (t) =>
                    t.date === wd.date &&
                    !t.skipped &&
                    (calendarFilter === 'all' || (calendarFilter === 'completed' ? t.completed : !t.completed))
                );
                const isExam = activePlan?.examDate === wd.date;
                return (
                  <div
                    key={wd.date}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const taskId = e.dataTransfer.getData('text/plain');
                      if (taskId) handlePatchTask(taskId, { date: wd.date }, `Moved to ${wd.date}`);
                    }}
                    className="rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] p-2 min-h-[180px] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold pb-1 border-b border-[#E6E8F5] dark:border-[#24324E]">
                      <span>{wd.dayShort} {wd.dayNum}</span>
                      {isExam && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[9px]">EXAM</span>}
                    </div>
                    {dayList.map((t) => (
                      <div
                        key={t.id}
                        draggable={!t.locked}
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                        className="p-2 rounded-lg bg-white dark:bg-[#11182B] border-l-4 border border-[#E6E8F5] dark:border-[#24324E] text-[11px] space-y-1 cursor-grab"
                        style={{ borderLeftColor: t.color || '#6D4AFF' }}
                      >
                        <div className="font-bold truncate text-[#111827] dark:text-white">{t.title}</div>
                        <div className="flex items-center justify-between text-[10px] text-[#6B7280] dark:text-[#94A3B8]">
                          <span>{formatReadableTime(t.startTime)} • {t.minutes}m</span>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => handlePatchTask(t.id, { minutes: Math.max(15, (Number(t.minutes) || 45) - 15) })} className="px-1 rounded hover:bg-[#6D4AFF]/15 cursor-pointer">-15</button>
                            <button type="button" onClick={() => handlePatchTask(t.id, { minutes: Math.min(180, (Number(t.minutes) || 45) + 15) })} className="px-1 rounded hover:bg-[#6D4AFF]/15 cursor-pointer">+15</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {calendarMode === 'month' && (
            <div className="grid grid-cols-7 gap-1.5">
              {monthDates.map((md) => {
                const count = tasks.filter((t) => t.date === md.date && !t.skipped).length;
                const isExam = activePlan?.examDate === md.date;
                return (
                  <button
                    key={md.date}
                    type="button"
                    onClick={() => { setSelectedDate(md.date); setSubTab('today'); }}
                    className={`p-2 rounded-xl border text-left min-h-[64px] cursor-pointer ${
                      md.date === selectedDate
                        ? 'border-[#6D4AFF] bg-[#6D4AFF]/15'
                        : 'border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32]'
                    } ${md.inMonth ? '' : 'opacity-45'}`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>{md.dayNum}</span>
                      {isExam && <span className="text-[9px] text-amber-500">EXAM</span>}
                    </div>
                    {count > 0 && <div className="mt-1 text-[10px] font-semibold text-[#6D4AFF] dark:text-[#C4B5FD]">{count} session(s)</div>}
                  </button>
                );
              })}
            </div>
          )}

          {calendarMode === 'agenda' && (
            <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
              {tasks.filter((t) => !t.skipped).map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-[#6B7280] shrink-0">{t.date} {formatReadableTime(t.startTime)}</span>
                    <span className="font-bold truncate text-[#111827] dark:text-white">{t.title}</span>
                  </div>
                  <button type="button" onClick={() => handleStartLearning(t)} className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer shrink-0">
                    Start
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MY PLANS TAB */}
      {subTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {plans.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] text-center space-y-2">
              <div className="text-sm font-bold text-[#111827] dark:text-white">No study plans yet</div>
              <button type="button" onClick={() => setShowGenModal(true)} className="px-4 py-2 rounded-xl bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer">
                Create Your First AI Plan
              </button>
            </div>
          ) : (
            plans.map((p) => {
              const pTasks = p.tasks || [];
              const done = pTasks.filter((t) => t.completed).length;
              const pct = pTasks.length ? Math.round((done / pTasks.length) * 100) : 0;
              return (
                <div key={p.id} className={`rounded-2xl bg-white dark:bg-[#11182B] border p-4 space-y-2.5 ${activePlan?.id === p.id ? 'border-[#6D4AFF]' : 'border-[#E6E8F5] dark:border-[#24324E]'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#111827] dark:text-white truncate">{p.title}</div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                        {(p.subjects || []).join(', ')} • {p.dailyHours}h/day • Exam: {p.examDate || 'N/A'}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.status === 'paused' ? 'bg-amber-500/15 text-amber-500' : p.status === 'archived' ? 'bg-slate-500/15 text-slate-400' : 'bg-emerald-500/15 text-emerald-500'}`}>
                      {p.status || 'active'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E6E8F5] dark:bg-[#1E293B] overflow-hidden">
                    <div className="h-full bg-[#6D4AFF]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#6B7280] dark:text-[#94A3B8]">{done}/{pTasks.length} completed ({pct}%)</span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => { setActivePlanId(p.id); setSubTab('today'); }} className="px-2.5 py-1 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] font-bold cursor-pointer">Open</button>
                      <button
                        type="button"
                        onClick={async () => {
                          const nextStatus = (p.status || 'active') === 'active' ? 'paused' : 'active';
                          await studyStudioApi.updateStudyPlan(p.id, { status: nextStatus });
                          await onRefresh?.();
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] font-semibold cursor-pointer"
                      >
                        {(p.status || 'active') === 'active' ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await studyStudioApi.deleteStudyPlan(p.id);
                          toast.success('Plan deleted');
                          await onRefresh?.();
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        aria-label="Delete Plan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TASKS TAB */}
      {subTab === 'tasks' && (
        <div className="rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'completed', label: 'Completed' },
                { id: 'missed', label: 'Missed' },
                { id: 'locked', label: 'Locked' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    taskFilter === f.id ? 'bg-[#6D4AFF] text-white' : 'bg-[#FAF9FF] dark:bg-[#161E32] text-[#6B7280] dark:text-[#CBD5E1]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowAddTaskModal(true)} className="px-3 py-1 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer">
              + Add Task
            </button>
          </div>

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {tasks
              .filter((t) => {
                if (taskFilter === 'pending') return !t.completed && !t.skipped;
                if (taskFilter === 'completed') return t.completed;
                if (taskFilter === 'missed') return !t.completed && !t.skipped && t.date < todayStr;
                if (taskFilter === 'locked') return t.locked;
                return !t.skipped;
              })
              .map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button type="button" onClick={() => handleToggleTask(t)} className="cursor-pointer">
                      {t.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-[#94A3B8]" />}
                    </button>
                    {editingTaskId === t.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handlePatchTask(t.id, { title: editTaskTitle }, 'Task updated');
                          setEditingTaskId('');
                        }}
                        className="flex gap-1.5 flex-1"
                      >
                        <input value={editTaskTitle} onChange={(e) => setEditTaskTitle(e.target.value)} className="flex-1 px-2 py-1 rounded border border-[#6D4AFF] text-xs bg-white dark:bg-[#11182B]" />
                        <button type="submit" className="px-2 py-1 rounded bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer">Save</button>
                      </form>
                    ) : (
                      <div className="min-w-0">
                        <div className={`text-xs font-bold truncate ${t.completed ? 'line-through text-[#94A3B8]' : 'text-[#111827] dark:text-white'}`}>{t.title}</div>
                        <div className="text-[10.5px] text-[#6B7280] dark:text-[#94A3B8]">{t.date} • {formatReadableTime(t.startTime)} • {t.minutes}m • {t.subject}</div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => { setEditingTaskId(t.id); setEditTaskTitle(t.title); }} className="px-2 py-1 rounded-lg border border-[#E6E8F5] dark:border-[#24324E] text-[10.5px] cursor-pointer">Edit</button>
                    <button type="button" onClick={() => handleStartLearning(t)} className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] text-white text-[10.5px] font-bold cursor-pointer">Start</button>
                    <button type="button" onClick={() => handleDeleteTask(t.id)} className="p-1 text-rose-500 cursor-pointer" aria-label="Delete Task"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* FOCUS MODE TAB */}
      {subTab === 'focus' && (
        <div
          ref={focusContainerRef}
          className={`rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-5 space-y-4 ${
            focusFullscreen ? 'min-h-screen flex flex-col justify-center' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {Object.entries(FOCUS_PRESETS).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleSelectFocusPreset(k)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    focusPreset === k ? 'bg-[#6D4AFF] text-white' : 'bg-[#FAF9FF] dark:bg-[#161E32] border border-[#E6E8F5] dark:border-[#24324E]'
                  }`}
                >
                  {v.label} ({k === 'custom' ? `${customWorkMin}/${customBreakMin}` : `${v.workMin}/${v.breakMin}`})
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setSoundEnabled((s) => !s)} className="p-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] cursor-pointer" aria-label="Toggle Focus Chime">
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                    setFocusFullscreen(false);
                  } else {
                    focusContainerRef.current?.requestFullscreen?.().catch(() => {});
                    setFocusFullscreen(true);
                  }
                }}
                className="p-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] cursor-pointer"
                aria-label="Toggle Fullscreen Focus"
              >
                {focusFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {focusPreset === 'custom' && (
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <span>Work (min):</span>
                <input type="number" min={5} max={180} value={customWorkMin} onChange={(e) => setCustomWorkMin(Number(e.target.value))} className="w-16 px-2 py-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
              </label>
              <label className="flex items-center gap-1.5">
                <span>Break (min):</span>
                <input type="number" min={1} max={60} value={customBreakMin} onChange={(e) => setCustomBreakMin(Number(e.target.value))} className="w-16 px-2 py-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
              </label>
              <button type="button" onClick={() => handleSelectFocusPreset('custom')} className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] text-white font-bold cursor-pointer">Apply</button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="flex flex-col items-center space-y-3">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(109,74,255,0.16)" strokeWidth="6" />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke={focusPhase === 'break' ? '#10B981' : '#6D4AFF'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={276.46}
                    strokeDashoffset={276.46 * (1 - focusProgressPct / 100)}
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="text-[10px] font-bold uppercase text-[#6D4AFF] dark:text-[#C4B5FD]">{focusPhase}</div>
                  <div className="text-3xl font-extrabold font-mono text-[#111827] dark:text-white">{formatClock(focusRemainingSec)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleStartPauseFocus} className="px-5 py-2 rounded-xl bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer">
                  {focusRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button type="button" onClick={handleResetFocus} className="px-4 py-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] text-xs font-semibold cursor-pointer">
                  Reset
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Link to Scheduled Task</label>
                <select value={focusTaskId} onChange={(e) => setFocusTaskId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs dark:[color-scheme:dark]">
                  <option value="">General Focus Session</option>
                  {tasks.filter((t) => !t.completed).map((t) => (
                    <option key={t.id} value={t.id}>{t.date} — {t.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#6B7280] dark:text-[#94A3B8] mb-1">Session Notes</label>
                <textarea rows={4} value={focusNotes} onChange={(e) => setFocusNotes(e.target.value)} placeholder="Write key takeaways or blockers during this session..." className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-xs" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING MINIMIZED TIMER */}
      {floatingTimer && (
        <div className="fixed bottom-20 right-5 z-40 rounded-2xl bg-[#11182B] border border-[#6D4AFF] text-white px-3.5 py-2.5 shadow-2xl flex items-center gap-3">
          <Timer className="w-4 h-4 text-[#C4B5FD]" />
          <span className="font-mono text-sm font-extrabold">{formatClock(focusRemainingSec)}</span>
          <button type="button" onClick={handleStartPauseFocus} className="px-2 py-0.5 rounded bg-[#6D4AFF] text-[11px] font-bold cursor-pointer">
            {focusRunning ? 'Pause' : 'Start'}
          </button>
          <button type="button" onClick={() => setFloatingTimer(false)} className="text-xs text-[#94A3B8] hover:text-white cursor-pointer">✕</button>
        </div>
      )}

      {/* GENERATE AI PLAN MODAL (WITH EDITABLE PREVIEW) */}
      {showGenModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#6D4AFF]" />
                <h2 className="text-sm font-extrabold text-[#111827] dark:text-white">
                  {genStep === 'preview' ? 'Review & Edit AI Study Plan' : 'Generate Intelligent AI Study Plan'}
                </h2>
              </div>
              <button type="button" onClick={() => setShowGenModal(false)} className="text-xs text-[#94A3B8] hover:text-white cursor-pointer">✕</button>
            </div>

            {generatingPlan ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3">
                <GlobalLoader variant="ai" showMessage={false} />
                <div className="text-xs font-bold text-[#111827] dark:text-white">Analyzing syllabus, prerequisites &amp; availability...</div>
              </div>
            ) : genStep === 'form' ? (
              <form onSubmit={handlePreviewAiPlan} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Plan Title</label>
                    <input value={genTitle} onChange={(e) => setGenTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" required />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Goal Type</label>
                    <select value={genGoalType} onChange={(e) => setGenGoalType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]">
                      {GOAL_TYPES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Subjects (comma-separated)</label>
                    <input value={genSubjects} onChange={(e) => setGenSubjects(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" required />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Weak Subjects / Priority Topics</label>
                    <input value={genWeakSubjects} onChange={(e) => setGenWeakSubjects(e.target.value)} placeholder="e.g. Trees, Normalization" className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Target Exam / Goal Date</label>
                    <input type="date" value={genExamDate} onChange={(e) => setGenExamDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Daily Hours</label>
                      <input type="number" min={0.5} max={12} step={0.5} value={genDailyHours} onChange={(e) => setGenDailyHours(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Preferred Start</label>
                      <input type="time" value={genPreferredStart} onChange={(e) => setGenPreferredStart(e.target.value)} className="w-full px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Source PDF (optional)</label>
                    <select value={genDocId} onChange={(e) => setGenDocId(e.target.value)} className="w-full truncate px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]">
                      <option value="">None</option>
                      {documents.filter((d) => d.status === 'ready').map((d) => <option key={d.id} value={d.id}>{d.title?.slice(0, 42)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Source Smart Note (optional)</label>
                    <select value={genNoteId} onChange={(e) => setGenNoteId(e.target.value)} className="w-full truncate px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]">
                      <option value="">None</option>
                      {notes.map((n) => <option key={n.id} value={n.id}>{n.title?.slice(0, 42)}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold">Syllabus / Topics / Exam Pattern (optional)</label>
                    <label className="px-2.5 py-1 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] text-[10.5px] font-semibold text-[#6D4AFF] dark:text-[#C4B5FD] cursor-pointer hover:border-[#6D4AFF]">
                      {ocrLoading ? 'Extracting OCR...' : 'Upload Syllabus Image (OCR)'}
                      <input type="file" accept="image/*" onChange={handleSyllabusImageUpload} disabled={ocrLoading} className="hidden" />
                    </label>
                  </div>
                  <textarea rows={2} value={genSyllabusText} onChange={(e) => setGenSyllabusText(e.target.value)} placeholder="Paste syllabus units, chapters, or upload a syllabus photo..." className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={genHasCollege} onChange={(e) => setGenHasCollege(e.target.checked)} />
                    <span>Block College / Work Hours ({genCollegeStart}–{genCollegeEnd})</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[#6B7280] mr-1">Rest:</span>
                    {['Sat', 'Sun'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setGenRestDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${genRestDays.includes(d) ? 'bg-[#6D4AFF] text-white' : 'border border-[#DCE0F2] dark:border-[#2D3A54]'}`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowGenModal(false)} className="px-4 py-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] font-semibold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[#6D4AFF] text-white font-bold cursor-pointer">Preview AI Schedule →</button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 text-xs">
                {previewPlan?.insufficientTimeWarning && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {previewPlan.insufficientTimeWarning}</div>
                    <ul className="list-disc pl-5 text-[11px]">
                      {(previewPlan.alternatives || []).map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                )}

                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {(previewPlan?.tasks || []).map((t, idx) => (
                    <div key={t.id} className="p-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] bg-[#FAF9FF] dark:bg-[#161E32] flex items-center gap-2">
                      <input
                        type="date"
                        value={t.date}
                        onChange={(e) => {
                          const next = [...previewPlan.tasks];
                          next[idx] = { ...t, date: e.target.value };
                          setPreviewPlan({ ...previewPlan, tasks: next });
                        }}
                        className="px-2 py-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#11182B] text-[11px]"
                      />
                      <input
                        value={t.title}
                        onChange={(e) => {
                          const next = [...previewPlan.tasks];
                          next[idx] = { ...t, title: e.target.value };
                          setPreviewPlan({ ...previewPlan, tasks: next });
                        }}
                        className="flex-1 px-2 py-1 rounded border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#11182B] text-xs font-semibold"
                      />
                      <span className="text-[11px] font-mono text-[#6B7280] shrink-0">{t.minutes}m</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setGenStep('form')} className="px-4 py-2 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] font-semibold cursor-pointer">← Back</button>
                  <button type="button" onClick={handleSavePreviewedPlan} className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Save &amp; Activate Plan</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD MANUAL TASK MODAL */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddManualTask} className="w-full max-w-md rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111827] dark:text-white">Add Study Task</h3>
              <button type="button" onClick={() => setShowAddTaskModal(false)} className="text-[#94A3B8] cursor-pointer">✕</button>
            </div>
            <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title (e.g. Revise Binary Trees)" className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" required />
            <div className="grid grid-cols-2 gap-2">
              <input value={taskSubject} onChange={(e) => setTaskSubject(e.target.value)} placeholder="Subject" className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
              <select value={taskResourceType} onChange={(e) => setTaskResourceType(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]">
                <option value="notes">Smart Notes</option>
                <option value="videos">AI Video Teacher</option>
                <option value="quiz">Practice Quiz</option>
                <option value="flashcards">FSRS Flashcards</option>
                <option value="coding">DSA Practice</option>
                <option value="aptitude">Aptitude</option>
                <option value="interview">Mock Interview</option>
                <option value="workspace">PDF Workspace</option>
              </select>
              <input type="date" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]" />
              <input type="time" value={taskStartTime} onChange={(e) => setTaskStartTime(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]" />
              <input type="number" min={10} max={240} value={taskMinutes} onChange={(e) => setTaskMinutes(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32]" />
              <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="px-2.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#2D3A54] bg-[#FAF9FF] dark:bg-[#161E32] dark:[color-scheme:dark]">
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowAddTaskModal(false)} className="px-3 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#6D4AFF] text-white font-bold cursor-pointer">Add Task</button>
            </div>
          </form>
        </div>
      )}

      {/* INTELLIGENT RESCHEDULE PREVIEW MODAL */}
      {showRescheduleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#11182B] border border-[#E6E8F5] dark:border-[#24324E] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111827] dark:text-white">Intelligent Auto-Reschedule</h3>
              <button type="button" onClick={() => setShowRescheduleModal(false)} className="text-[#94A3B8] cursor-pointer">✕</button>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'balanced', label: 'Balanced' },
                { id: 'exam_mode', label: 'Exam Mode (Intensive)' },
                { id: 'recovery', label: 'Recovery (Lighter)' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setRescheduleMode(m.id); handlePreviewReschedule(m.id); }}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${rescheduleMode === m.id ? 'bg-[#6D4AFF] text-white' : 'border border-[#E6E8F5] dark:border-[#24324E]'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[#4B5563] dark:text-[#CBD5E1]">{reschedulePreview?.summary || 'Preserves completed and locked tasks.'}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowRescheduleModal(false)} className="px-3 py-1.5 rounded-xl border border-[#E6E8F5] dark:border-[#24324E] cursor-pointer">Cancel</button>
              <button
                type="button"
                disabled={rescheduling || !reschedulePreview?.changedCount}
                onClick={handleApplyReschedule}
                className="px-4 py-1.5 rounded-xl bg-[#6D4AFF] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {rescheduling ? 'Applying...' : 'Apply Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
