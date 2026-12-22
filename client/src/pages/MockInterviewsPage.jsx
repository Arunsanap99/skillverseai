import React, { useEffect } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { useInterviewStore } from '../stores/useInterviewStore';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
  getRegisteredHandler,
} from '../services/skillioCapabilityRegistry';
import { PRIMARY_ROLES } from '../data/interviewCatalogData';
import { INTERVIEWER_PERSONAS } from '../data/interviewerPersonas';
import { normalizeDurationValue } from '../components/interview/InterviewConfigPrimitives';
import { InterviewDashboard } from '../components/interview/InterviewDashboard';
import { AndroidBottomNav } from '../components/layout/AndroidBottomNav';
import { InterviewTypeSelection } from '../components/interview/InterviewTypeSelection';
import { InterviewConfiguration } from '../components/interview/InterviewConfiguration';
import { InterviewerSelection } from '../components/interview/InterviewerSelection';
import { DeviceCheckModal } from '../components/interview/DeviceCheckModal';
import { RealTimeInterviewRoom } from '../components/interview/RealTimeInterviewRoom';
import { InterviewReportView } from '../components/interview/InterviewReportView';
import {
  UpcomingInterviewsView,
  saveScheduledInterview,
} from '../components/interview/UpcomingInterviewsView';

/**
 * SkillVerse AI — AI Mock Interview Module
 *
 * Manages the multi-stage setup, live interview session, and Q&A report flow:
 * 1. Dashboard ('dashboard')
 * 2. Choose Interview Type ('type-select')
 * 3. Configure Interview ('configure')
 * 4. Device Check ('device-check')
 * 5. Live Room ('room')
 * 6. Interview Report ('report')
 * 7. Upcoming Interviews ('upcoming')
 */
export const MockInterviewsPage = () => {
  const { stage, config, fetchInitialData } = useInterviewStore();

  useEffect(() => {
    registerScreenDataProvider('mock_interview', () => {
      const state = useInterviewStore.getState();
      return {
        stage: state.stage,
        dashboardTab: state.dashboardTab,
        track: state.config?.track,
        role: state.config?.roleTitle || state.config?.role,
        selectedTechnologies: state.config?.selectedTechnologies || [],
        interviewer: state.config?.interviewerName || state.config?.interviewerId,
        duration: state.config?.duration,
        difficulty: state.config?.difficulty,
        language: state.config?.language,
        codingRound: Boolean(state.config?.codingRound),
        adaptiveFollowUps: state.config?.adaptiveFollowUps !== false,
        questionCount: state.config?.questionCount,
        historyCount: Array.isArray(state.history) ? state.history.length : 0,
        activeSessionId: state.activeSession?.interviewId || null,
      };
    });
    return () => unregisterScreenDataProvider('mock_interview');
  }, []);

  useSkillioCapabilities('mock_interview', {
    start_interview: async () => {
      const st = useInterviewStore.getState();
      if (st.stage === 'dashboard') {
        useInterviewStore.setState({ stage: 'type-select' });
        return true;
      }
      if (st.stage === 'type-select') {
        useInterviewStore.setState({ stage: 'configure' });
        return true;
      }
      if (st.stage === 'configure') {
        useInterviewStore.setState({ stage: 'interviewer-select' });
        return true;
      }
      if (st.stage === 'interviewer-select') {
        useInterviewStore.setState({ stage: 'device-check' });
        return true;
      }
      if (st.stage === 'device-check') {
        await st.startInterviewSession();
        return true;
      }
      return st.stage === 'room';
    },
    configure_interview: () => {
      useInterviewStore.setState({ stage: 'configure' });
      return true;
    },
    next_step: async () => {
      const st = useInterviewStore.getState();
      const order = ['dashboard', 'type-select', 'configure', 'interviewer-select', 'device-check'];
      const idx = order.indexOf(st.stage);
      if (idx >= 0 && idx < order.length - 1) {
        useInterviewStore.setState({ stage: order[idx + 1] });
        return true;
      }
      if (st.stage === 'device-check') {
        await st.startInterviewSession();
        return true;
      }
      return false;
    },
    select_interview_type: (rawType) => {
      const q = String(rawType || '').trim().toLowerCase();
      let track = 'role';
      if (q.includes('skill')) track = 'skill';
      else if (q.includes('core') || q.includes('subject') || q.includes('cs')) track = 'core';
      else if (q.includes('resume')) track = 'resume';
      else if (q.includes('hr') || q.includes('behavior')) track = 'hr';
      useInterviewStore.getState().selectInterviewType(track);
      return true;
    },
    select_role: (rawRole) => {
      const q = String(rawRole || '').trim().toLowerCase();
      if (!q) return false;
      const st = useInterviewStore.getState();
      const allRoles = [...(Array.isArray(st.roles) ? st.roles : []), ...PRIMARY_ROLES];
      const match =
        allRoles.find((r) => String(r.name || r.title || r.id || '').toLowerCase() === q) ||
        allRoles.find((r) => String(r.name || r.title || r.id || '').toLowerCase().includes(q));
      if (!match) return false;
      const roleName = match.name || match.title || rawRole;
      const roleId = match.id || roleName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      st.updateConfig({
        track: 'role',
        role: roleId,
        roleTitle: roleName,
        sectorId: match.sectorId || match.sector || st.config?.sectorId,
        skillsInitialized: false,
      });
      if (st.stage === 'dashboard' || st.stage === 'type-select') {
        useInterviewStore.setState({ stage: 'configure' });
      }
      return true;
    },
    select_skills: (rawSkills) => {
      const st = useInterviewStore.getState();
      const list = Array.isArray(rawSkills)
        ? rawSkills.map((s) => String(s).trim()).filter(Boolean)
        : String(rawSkills || '')
            .split(/[,;&]|\band\b/i)
            .map((s) => s.trim())
            .filter(Boolean);
      if (list.length === 0) return false;
      st.updateConfig({ selectedTechnologies: list, skillsInitialized: true });
      return true;
    },
    select_interviewer: (rawName) => {
      const q = String(rawName || '').trim().toLowerCase();
      if (!q) return false;
      const match =
        INTERVIEWER_PERSONAS.find((p) => p.id.toLowerCase() === q || p.name.toLowerCase() === q) ||
        INTERVIEWER_PERSONAS.find((p) => p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q));
      if (!match) return false;
      useInterviewStore.getState().updateConfig({
        interviewerId: match.id,
        interviewerName: match.name,
        interviewerPersona: match.id,
      });
      return true;
    },
    set_duration: (rawMins) => {
      const num = parseInt(String(rawMins || '').replace(/[^\d]/g, ''), 10);
      if (!num || Number.isNaN(num)) return false;
      const valid = normalizeDurationValue(num);
      useInterviewStore.getState().updateConfig({ duration: valid });
      return true;
    },
    set_difficulty: (rawDiff) => {
      const q = String(rawDiff || '').trim().toLowerCase();
      const val = q.includes('easy') || q.includes('basic')
        ? 'Easy'
        : q.includes('hard') || q.includes('difficult') || q.includes('adv')
          ? 'Difficult'
          : 'Medium';
      useInterviewStore.getState().updateConfig({ difficulty: val });
      return true;
    },
    set_interview_language: (rawLang) => {
      const q = String(rawLang || '').trim().toLowerCase();
      const val = q.includes('hindi') ? 'Hindi' : q.includes('marathi') ? 'Marathi' : 'English';
      useInterviewStore.getState().updateConfig({ language: val, conversationLanguage: val });
      return true;
    },
    toggle_coding_round: (rawVal) => {
      const st = useInterviewStore.getState();
      const s = String(rawVal ?? '').trim().toLowerCase();
      const next =
        s === 'true' || s === 'on' || s === 'enable' || s === 'yes'
          ? true
          : s === 'false' || s === 'off' || s === 'disable' || s === 'no'
            ? false
            : !st.config?.codingRound;
      st.updateConfig({ codingRound: next });
      return true;
    },
    toggle_follow_ups: (rawVal) => {
      const st = useInterviewStore.getState();
      const s = String(rawVal ?? '').trim().toLowerCase();
      const current = st.config?.adaptiveFollowUps !== false;
      const next =
        s === 'true' || s === 'on' || s === 'enable' || s === 'yes'
          ? true
          : s === 'false' || s === 'off' || s === 'disable' || s === 'no'
            ? false
            : !current;
      st.updateConfig({ adaptiveFollowUps: next });
      return true;
    },
    pause_interview: () => {
      const roomFn = getRegisteredHandler('pause_interview_room');
      return roomFn ? roomFn() : false;
    },
    resume_interview: () => {
      const roomFn = getRegisteredHandler('resume_interview_room');
      return roomFn ? roomFn() : false;
    },
    end_interview: async () => {
      const roomFn = getRegisteredHandler('end_interview_room');
      if (roomFn) return roomFn();
      const st = useInterviewStore.getState();
      if (st.stage === 'room' && st.activeSession) {
        await st.finishInterview(60);
        return true;
      }
      return false;
    },
  });

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Reset scroll to top on stage transitions so user never lands mid-page
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stage]);

  // If user is scheduling an interview and completes any of the 5 existing configuration pages,
  // intercept transition to device-check, persist to Firebase, and return to Upcoming Interviews.
  useEffect(() => {
    const pending = config?.pendingSchedule;
    if (pending && (stage === 'device-check' || stage === 'interviewer-select')) {
      const { pendingSchedule, ...cleanConfig } = config;
      saveScheduledInterview({
        id: pending.id,
        modeId: pending.modeId,
        scheduledAt: pending.scheduledAt,
        timezone: pending.timezone,
        status: 'upcoming',
        reminderEnabled: true,
        config: cleanConfig,
        createdAt: new Date().toISOString(),
      }).finally(() => {
        useInterviewStore.setState((state) => ({
          config: { ...state.config, pendingSchedule: null },
          stage: 'upcoming',
        }));
      });
    }
  }, [stage, config]);

  // If user finishes a scheduled interview (enters report stage with activeScheduledId), mark it completed
  useEffect(() => {
    if (stage === 'report' && config?.activeScheduledId) {
      saveScheduledInterview({
        id: config.activeScheduledId,
        status: 'completed',
      });
    }
  }, [stage, config?.activeScheduledId]);

  const pendingSchedule = config?.pendingSchedule;

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-slate-50/50 dark:bg-[#0E1422] transition-colors">
      {stage === 'configure' && pendingSchedule && (
        <div className="bg-indigo-600 text-white px-4 py-2.5 text-xs font-medium">
          <div className="max-w-[1140px] mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Scheduling interview for{' '}
                <strong>
                  {new Date(pendingSchedule.scheduledAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>{' '}
                — complete your configuration and click Start / Next to save.
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                useInterviewStore.setState((state) => ({
                  config: { ...state.config, pendingSchedule: null },
                  stage: 'upcoming',
                }))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel Scheduling</span>
            </button>
          </div>
        </div>
      )}

      {stage === 'dashboard' && (
        <div className="pb-20 lg:pb-0">
          <InterviewDashboard />
          <AndroidBottomNav />
        </div>
      )}
      {stage === 'type-select' && <InterviewTypeSelection />}
      {stage === 'configure' && <InterviewConfiguration />}
      {stage === 'interviewer-select' && <InterviewerSelection />}
      {stage === 'device-check' && <DeviceCheckModal />}
      {stage === 'room' && <RealTimeInterviewRoom />}
      {stage === 'report' && <InterviewReportView />}
      {stage === 'upcoming' && <UpcomingInterviewsView />}
    </div>
  );
};

export default MockInterviewsPage;
