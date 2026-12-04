import React, { useEffect } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { useInterviewStore } from '../stores/useInterviewStore';
import { InterviewDashboard } from '../components/interview/InterviewDashboard';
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

      {stage === 'dashboard' && <InterviewDashboard />}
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
