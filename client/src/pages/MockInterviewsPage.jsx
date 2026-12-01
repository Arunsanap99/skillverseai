import React, { useEffect } from 'react';
import { useInterviewStore } from '../stores/useInterviewStore';
import { InterviewDashboard } from '../components/interview/InterviewDashboard';
import { InterviewTypeSelection } from '../components/interview/InterviewTypeSelection';
import { InterviewConfiguration } from '../components/interview/InterviewConfiguration';
import { DeviceCheckModal } from '../components/interview/DeviceCheckModal';
import { RealTimeInterviewRoom } from '../components/interview/RealTimeInterviewRoom';
import { InterviewReportView } from '../components/interview/InterviewReportView';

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
 */
export const MockInterviewsPage = () => {
  const { stage, fetchInitialData } = useInterviewStore();

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Reset scroll to top on stage transitions so user never lands mid-page
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stage]);

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-slate-50/50 dark:bg-[#07090E] transition-colors">
      {stage === 'dashboard' && <InterviewDashboard />}
      {stage === 'type-select' && <InterviewTypeSelection />}
      {stage === 'configure' && <InterviewConfiguration />}
      {(stage === 'device-check' || stage === 'interviewer-select') && <DeviceCheckModal />}
      {stage === 'room' && <RealTimeInterviewRoom />}
      {stage === 'report' && <InterviewReportView />}
    </div>
  );
};

export default MockInterviewsPage;
