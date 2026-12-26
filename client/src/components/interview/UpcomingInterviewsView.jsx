import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  CalendarDays,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  RefreshCw,
  XCircle,
  Bell,
  BellOff,
  Briefcase,
  BookOpen,
  Code2,
  FileText,
  Users,
  CheckCircle2,
  AlertCircle,
  Globe2,
  X,
} from 'lucide-react';
import { getDb, auth } from '../../services/firebase';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);
import { useInterviewStore } from '../../stores/useInterviewStore';

const MODE_OPTIONS = [
  {
    id: 'role',
    label: 'Role-Based Interview',
    track: 'role',
    interviewType: 'Technical',
    icon: Briefcase,
    accent: {
      badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25',
      icon: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      sel: 'border-blue-600 dark:border-blue-400 ring-2 ring-blue-500/25 bg-blue-50/40 dark:bg-blue-950/20',
    },
  },
  {
    id: 'core',
    label: 'Core Subject Interview',
    track: 'core',
    interviewType: 'Technical',
    icon: BookOpen,
    accent: {
      badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25',
      icon: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
      sel: 'border-violet-600 dark:border-violet-400 ring-2 ring-violet-500/25 bg-violet-50/40 dark:bg-violet-950/20',
    },
  },
  {
    id: 'skill',
    label: 'Skill-Based Interview',
    track: 'skill',
    interviewType: 'Technical',
    icon: Code2,
    accent: {
      badge: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
      icon: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
      sel: 'border-cyan-600 dark:border-cyan-400 ring-2 ring-cyan-500/25 bg-cyan-50/40 dark:bg-cyan-950/20',
    },
  },
  {
    id: 'resume',
    label: 'Resume-Based Interview',
    track: 'resume',
    interviewType: 'Technical',
    icon: FileText,
    accent: {
      badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
      icon: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      sel: 'border-emerald-600 dark:border-emerald-400 ring-2 ring-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20',
    },
  },
  {
    id: 'hr',
    label: 'HR & Behavioral Interview',
    track: 'role',
    interviewType: 'HR',
    icon: Users,
    accent: {
      badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
      icon: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      sel: 'border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/25 bg-amber-50/40 dark:bg-amber-950/20',
    },
  },
];

const STATUS_BADGE = {
  upcoming: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25',
  completed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  cancelled: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
};

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const getUid = () => auth?.currentUser?.uid || 'guest';

const getLocalStorageKey = (uid) => `skillverse_scheduled_interviews_${uid}`;

export const loadScheduledInterviews = async () => {
  const uid = getUid();
  const map = new Map();

  // 1. Local cache scoped by authenticated UID
  try {
    const cached = JSON.parse(localStorage.getItem(getLocalStorageKey(uid)) || '[]');
    if (Array.isArray(cached)) {
      cached.forEach((item) => {
        if (item?.id && item.userId === uid) map.set(item.id, item);
      });
    }
  } catch (_) {}

  // 2. Firestore user-scoped collection
  try {
    const [db, { collection, getDocs, query, where }] = await loadFs();
    if (db) {
      const snap = await getDocs(query(collection(db, 'users', uid, 'scheduledInterviews')));
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d?.id) map.set(d.id, d);
      });
    }
  } catch (_) {
    try {
      const [db, { collection, getDocs, query, where }] = await loadFs();
      const snap = await getDocs(
        query(collection(db, 'scheduledInterviews'), where('userId', '==', uid))
      );
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d?.id) map.set(d.id, d);
      });
    } catch (_) {}
  }

  return Array.from(map.values());
};

export const saveScheduledInterview = async (record) => {
  const uid = getUid();
  const payload = {
    ...record,
    userId: uid,
    updatedAt: new Date().toISOString(),
  };

  // Save to user-scoped localStorage cache
  try {
    const existing = JSON.parse(localStorage.getItem(getLocalStorageKey(uid)) || '[]');
    const filtered = Array.isArray(existing) ? existing.filter((i) => i?.id !== payload.id) : [];
    filtered.push(payload);
    localStorage.setItem(getLocalStorageKey(uid), JSON.stringify(filtered));
  } catch (_) {}

  // Save to Firestore
  try {
    const [db, { doc, setDoc }] = await loadFs();
    if (db) {
      try {
        await setDoc(doc(db, 'users', uid, 'scheduledInterviews', payload.id), payload, { merge: true });
      } catch (_) {
        try {
          await setDoc(doc(db, 'scheduledInterviews', `${uid}_${payload.id}`), payload, { merge: true });
        } catch (err) {
          console.warn('Firestore scheduled interview save notice:', err.message);
        }
      }
    }
  } catch (err) {
    console.warn('Firestore load notice:', err.message);
  }

  return payload;
};

const formatCountdown = (isoString, nowMs) => {
  const target = new Date(isoString).getTime();
  if (Number.isNaN(target)) return 'Scheduled';
  const diff = target - nowMs;
  if (diff <= 0) {
    return diff > -15 * 60 * 1000 ? 'Ready to join' : 'Starting window passed';
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${mins}m`;
  return `In ${mins}m ${secs}s`;
};

const getModeMeta = (session) => {
  if (session?.modeId) {
    return MODE_OPTIONS.find((m) => m.id === session.modeId) || MODE_OPTIONS[0];
  }
  const cfg = session?.config || {};
  if (cfg.interviewType === 'HR' || cfg.track === 'hr') return MODE_OPTIONS[4];
  if (cfg.track === 'core') return MODE_OPTIONS[1];
  if (cfg.track === 'skill') return MODE_OPTIONS[2];
  if (cfg.track === 'resume') return MODE_OPTIONS[3];
  return MODE_OPTIONS[0];
};

const getSessionFocusSummary = (session) => {
  const cfg = session?.config || {};
  if (cfg.interviewType === 'HR') {
    const count = Array.isArray(cfg.hrRounds) ? cfg.hrRounds.length : 0;
    return count > 0 ? `${count} HR ${count === 1 ? 'round' : 'rounds'}` : 'HR & Behavioral';
  }
  if (cfg.track === 'core') {
    return cfg.selectedCoreSubjects?.[0]?.toUpperCase() || 'Core CS';
  }
  if (cfg.track === 'skill') {
    const skills = Array.isArray(cfg.selectedTechnologies) ? cfg.selectedTechnologies : [];
    return skills.length > 0 ? skills.slice(0, 3).join(', ') : 'Skill-Based';
  }
  if (cfg.track === 'resume') {
    return cfg.resumeFileName || 'Resume-Based';
  }
  const role = cfg.roleTitle || cfg.role || 'Software Developer';
  const skills = Array.isArray(cfg.selectedTechnologies) ? cfg.selectedTechnologies.slice(0, 2) : [];
  return skills.length > 0 ? `${role} · ${skills.join(', ')}` : role;
};

/**
 * Interactive Calendar Date & Time Picker
 */
const ScheduleDateTimePicker = ({
  selectedDateStr,
  selectedTimeStr,
  onChangeDate,
  onChangeTime,
}) => {
  const today = useMemo(() => new Date(), []);
  const initialDate = selectedDateStr ? new Date(`${selectedDateStr}T00:00:00`) : today;
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const calendarDays = useMemo(() => {
    const firstDayIdx = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(viewMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, dateStr: `${viewYear}-${mm}-${dd}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const quickTimes = ['09:00', '10:30', '12:00', '14:00', '16:00', '18:00', '20:00'];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Interactive Calendar */}
      <div className="p-4 rounded-2xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#1B2436] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{monthLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-[#222E45] text-[#64748B] dark:text-[#A8B5CA] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-[#222E45] text-[#64748B] dark:text-[#A8B5CA] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 dark:text-[#77869D]">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((cell, idx) => {
            if (!cell) return <div key={`empty_${idx}`} />;
            const isPast = cell.dateStr < todayStr;
            const isSelected = cell.dateStr === selectedDateStr;
            return (
              <button
                key={cell.dateStr}
                type="button"
                disabled={isPast}
                onClick={() => onChangeDate(cell.dateStr)}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : isPast
                    ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date & Time Inputs */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="schedule-date-input" className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            Selected Date
          </label>
          <input
            id="schedule-date-input"
            type="date"
            min={todayStr}
            value={selectedDateStr}
            onChange={(e) => onChangeDate(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="schedule-time-input" className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            Time Slot
          </label>
          <input
            id="schedule-time-input"
            type="time"
            value={selectedTimeStr}
            onChange={(e) => onChangeTime(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#0E1422] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-[#B4BFD6] block">
            Quick Time Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {quickTimes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChangeTime(t)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer tabular-nums transition-colors ${
                  selectedTimeStr === t
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-[#1B2436] border-[#DCE3EE] dark:border-[#303C50] text-slate-700 dark:text-[#A8B5CA] hover:border-indigo-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const UpcomingInterviewsView = () => {
  const { setStage, updateConfig } = useInterviewStore();

  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Schedule modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleModeId, setScheduleModeId] = useState('role');

  const defaultTomorrow = useMemo(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const [scheduleDate, setScheduleDate] = useState(defaultTomorrow);
  const [scheduleTime, setScheduleTime] = useState('10:30');

  // Reschedule / Cancel modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(defaultTomorrow);
  const [rescheduleTime, setRescheduleTime] = useState('14:00');
  const [cancelTarget, setCancelTarget] = useState(null);

  const timezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
    } catch {
      return 'Local Time';
    }
  }, []);

  // Live countdown ticker
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const list = await loadScheduledInterviews();
      setSessions(list);
    } catch (err) {
      setErrorMsg('Unable to load scheduled interviews.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Conflict & future-time validator
  const validateScheduleSlot = useCallback((dateStr, timeStr, excludeId = null, durationMins = 30) => {
    if (!dateStr || !timeStr) return 'Please select both a date and time.';
    const candidateMs = new Date(`${dateStr}T${timeStr}:00`).getTime();
    if (Number.isNaN(candidateMs)) return 'Invalid date or time selected.';
    if (candidateMs <= Date.now() + 60 * 1000) {
      return 'Scheduled time must be in the future.';
    }

    const candidateEnd = candidateMs + durationMins * 60 * 1000;
    const conflict = sessions.find((s) => {
      if (s.status !== 'upcoming' || s.id === excludeId) return false;
      const start = new Date(s.scheduledAt).getTime();
      const end = start + (Number(s.config?.duration) || 30) * 60 * 1000;
      return candidateMs < end && candidateEnd > start;
    });

    if (conflict) {
      return `Conflicts with an existing interview at ${new Date(conflict.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
    }
    return '';
  }, [sessions]);

  const scheduleValidationError = useMemo(
    () => validateScheduleSlot(scheduleDate, scheduleTime),
    [validateScheduleSlot, scheduleDate, scheduleTime]
  );

  const rescheduleValidationError = useMemo(
    () => (rescheduleTarget ? validateScheduleSlot(rescheduleDate, rescheduleTime, rescheduleTarget.id, rescheduleTarget.config?.duration || 30) : ''),
    [validateScheduleSlot, rescheduleDate, rescheduleTime, rescheduleTarget]
  );

  // Filtered & chronologically sorted sessions
  const filteredSessions = useMemo(() => {
    const list = sessions.filter((s) => (s.status || 'upcoming') === activeTab);
    return list.sort((a, b) => {
      const ta = new Date(a.scheduledAt).getTime();
      const tb = new Date(b.scheduledAt).getTime();
      return activeTab === 'upcoming' ? ta - tb : tb - ta;
    });
  }, [sessions, activeTab]);

  const counts = useMemo(() => ({
    upcoming: sessions.filter((s) => (s.status || 'upcoming') === 'upcoming').length,
    completed: sessions.filter((s) => s.status === 'completed').length,
    cancelled: sessions.filter((s) => s.status === 'cancelled').length,
  }), [sessions]);

  // Step into existing configuration page to complete scheduling without duplicating components
  const handleProceedToConfigure = () => {
    if (scheduleValidationError) return;
    const mode = MODE_OPTIONS.find((m) => m.id === scheduleModeId) || MODE_OPTIONS[0];
    const scheduledIso = new Date(`${scheduleDate}T${scheduleTime}:00`).toISOString();

    useInterviewStore.setState((state) => ({
      config: {
        ...state.config,
        track: mode.track,
        interviewType: mode.interviewType,
        interviewModes: mode.interviewType === 'HR' ? ['HR'] : ['Technical'],
        pendingSchedule: {
          id: `sched_${Date.now()}`,
          modeId: mode.id,
          scheduledAt: scheduledIso,
          timezone,
        },
      },
      stage: 'configure',
    }));
  };

  // Restore saved configuration and enter existing interview flow
  const handleJoinSession = (session) => {
    if (!session?.config) return;
    useInterviewStore.setState((state) => ({
      config: {
        ...state.config,
        ...session.config,
        pendingSchedule: null,
        activeScheduledId: session.id,
      },
      stage: 'interviewer-select',
    }));
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || rescheduleValidationError) return;
    const updatedIso = new Date(`${rescheduleDate}T${rescheduleTime}:00`).toISOString();
    const updated = await saveScheduledInterview({
      ...rescheduleTarget,
      scheduledAt: updatedIso,
      timezone,
      status: 'upcoming',
    });
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setRescheduleTarget(null);
    setStatusBanner('Interview rescheduled successfully.');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const updated = await saveScheduledInterview({
      ...cancelTarget,
      status: 'cancelled',
    });
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setCancelTarget(null);
    setStatusBanner('Scheduled interview cancelled.');
  };

  const handleToggleReminder = async (session) => {
    const nextEnabled = !session.reminderEnabled;
    if (nextEnabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (_) {}
    }
    const updated = await saveScheduledInterview({
      ...session,
      reminderEnabled: nextEnabled,
    });
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setStatusBanner(nextEnabled ? 'Reminder enabled for this session.' : 'Reminder disabled.');
  };

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] py-8 sm:py-10 px-4 sm:px-6 lg:px-8 bg-slate-100/90 dark:bg-[#0E1422] transition-colors">
      <div className="max-w-[1120px] mx-auto space-y-7">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#DCE3EE] dark:border-[#303C50]">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setStage('dashboard')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Interview Dashboard</span>
            </button>
            <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#0F172A] dark:text-[#F8FAFC]">
              Upcoming Interviews
            </h1>
            <p className="text-[13.5px] text-slate-600 dark:text-[#B4BFD6]">
              Schedule mock interviews in advance, manage reminders, and join with your saved configuration.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setStatusBanner('');
              setShowScheduleModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm hover:shadow-md transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Schedule Interview</span>
          </button>
        </div>

        {/* Status / Error Feedback */}
        {statusBanner && (
          <div role="status" className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-between gap-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusBanner}</span>
            </div>
            <button type="button" onClick={() => setStatusBanner('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/20 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={fetchSessions}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Interview status filter">
          {[
            { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
            { id: 'completed', label: 'Completed', count: counts.completed },
            { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white dark:bg-[#161D2E] border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:border-slate-300 dark:hover:border-white/[0.15]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-[#1B2436] text-slate-600 dark:text-[#B4BFD6]'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sessions List */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-48 rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 animate-pulse space-y-3">
                <div className="h-5 w-40 rounded bg-slate-200 dark:bg-[#1B2436]" />
                <div className="h-4 w-56 rounded bg-slate-100 dark:bg-[#1B2436]" />
                <div className="h-10 w-full rounded-xl bg-slate-100 dark:bg-[#1B2436]" />
              </div>
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-10 text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#1B2436] text-slate-500 dark:text-[#B4BFD6] flex items-center justify-center mx-auto">
              <CalendarDays className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No {activeTab} interviews
              </p>
              <p className="text-xs text-slate-500 dark:text-[#B4BFD6] leading-relaxed">
                {activeTab === 'upcoming'
                  ? 'Schedule a mock interview to lock in your preparation time and save your custom configuration.'
                  : `You have no ${activeTab} scheduled interviews yet.`}
              </p>
            </div>
            {activeTab === 'upcoming' && (
              <button
                type="button"
                onClick={() => setShowScheduleModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Schedule Interview</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredSessions.map((session) => {
              const modeMeta = getModeMeta(session);
              const ModeIcon = modeMeta.icon;
              const dt = new Date(session.scheduledAt);
              const dateLabel = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
              const timeLabel = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const status = session.status || 'upcoming';

              return (
                <div
                  key={session.id}
                  className="rounded-[18px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-shadow duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${modeMeta.accent.icon}`}>
                          <ModeIcon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <div>
                          <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${modeMeta.accent.badge}`}>
                            {modeMeta.label}
                          </span>
                          <h3 className="text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                            {getSessionFocusSummary(session)}
                          </h3>
                        </div>
                      </div>

                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border capitalize shrink-0 ${STATUS_BADGE[status] || STATUS_BADGE.upcoming}`}>
                        {status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#1B2436] border border-slate-200/70 dark:border-[#303C50] text-xs">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-[#A8B5CA]">
                        <CalendarIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate font-medium">{dateLabel}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-[#A8B5CA]">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="font-medium tabular-nums">{timeLabel} · {session.config?.duration || 30}m</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-[#B4BFD6]">
                        <Globe2 className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{session.config?.language || 'English'}</span>
                      </div>
                      {status === 'upcoming' && (
                        <div className="font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {formatCountdown(session.scheduledAt, nowMs)}
                        </div>
                      )}
                    </div>
                  </div>

                  {status === 'upcoming' && (
                    <div className="pt-3 border-t border-slate-200/75 dark:border-[#303C50] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleReminder(session)}
                          aria-label={session.reminderEnabled ? 'Disable reminder' : 'Enable reminder'}
                          className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                            session.reminderEnabled
                              ? 'border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                              : 'border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#222E45]'
                          }`}
                        >
                          {session.reminderEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                          <span>{session.reminderEnabled ? 'Reminder On' : 'Remind'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const d = new Date(session.scheduledAt);
                            setRescheduleDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
                            setRescheduleTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
                            setRescheduleTarget(session);
                          }}
                          className="h-9 px-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222E45] cursor-pointer"
                        >
                          Reschedule
                        </button>

                        <button
                          type="button"
                          onClick={() => setCancelTarget(session)}
                          className="h-9 px-3 rounded-xl border border-rose-200 dark:border-rose-800/40 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJoinSession(session)}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Join Interview</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── SCHEDULE INTERVIEW MODAL ── */}
        {showScheduleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-[#DCE3EE] dark:border-[#303C50]">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">Schedule Mock Interview</h2>
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                    Pick a mode and time slot, then complete your configuration ({timezone}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  aria-label="Close modal"
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 5 Existing Modes */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  1. Select Interview Mode
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MODE_OPTIONS.map((m) => {
                    const Icon = m.icon;
                    const active = scheduleModeId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setScheduleModeId(m.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                          active
                            ? m.accent.sel
                            : 'border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#1B2436] hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${m.accent.icon}`}>
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Calendar & Time Picker */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  2. Choose Date & Time
                </span>
                <ScheduleDateTimePicker
                  selectedDateStr={scheduleDate}
                  selectedTimeStr={scheduleTime}
                  onChangeDate={setScheduleDate}
                  onChangeTime={setScheduleTime}
                />
              </div>

              {scheduleValidationError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{scheduleValidationError}</span>
                </p>
              )}

              <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(scheduleValidationError)}
                  onClick={handleProceedToConfigure}
                  className={`inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs font-semibold cursor-pointer ${
                    scheduleValidationError
                      ? 'bg-slate-200 dark:bg-[#1B2436] text-slate-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs'
                  }`}
                >
                  <span>Configure Interview</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── RESCHEDULE MODAL ── */}
        {rescheduleTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-xl rounded-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EE] dark:border-[#303C50]">
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Reschedule Interview</h2>
                <button type="button" onClick={() => setRescheduleTarget(null)} className="p-1.5 text-slate-400 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ScheduleDateTimePicker
                selectedDateStr={rescheduleDate}
                selectedTimeStr={rescheduleTime}
                onChangeDate={setRescheduleDate}
                onChangeTime={setRescheduleTime}
              />

              {rescheduleValidationError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{rescheduleValidationError}</span>
                </p>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#DCE3EE] dark:border-[#303C50]">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={Boolean(rescheduleValidationError)}
                  onClick={handleConfirmReschedule}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  Save New Time
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── CANCEL CONFIRMATION MODAL ── */}
        {cancelTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-[20px] border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">Cancel Scheduled Interview?</h2>
                  <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
                    {getSessionFocusSummary(cancelTarget)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#B4BFD6] leading-relaxed">
                This session will move to your Cancelled tab. You can schedule a new session anytime.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="h-10 px-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Keep Session
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpcomingInterviewsView;
