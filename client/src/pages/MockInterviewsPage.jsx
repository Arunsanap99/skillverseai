import React, { useEffect } from 'react';
import { useInterviewStore } from '../stores/useInterviewStore';
import { InterviewDashboard } from '../components/interview/InterviewDashboard';
import { InterviewTypeSelection } from '../components/interview/InterviewTypeSelection';
import { InterviewConfiguration } from '../components/interview/InterviewConfiguration';
import { InterviewerSelection } from '../components/interview/InterviewerSelection';
import { DeviceCheckModal } from '../components/interview/DeviceCheckModal';
import { RealTimeInterviewRoom } from '../components/interview/RealTimeInterviewRoom';
import { InterviewReportView } from '../components/interview/InterviewReportView';

/**
 * SkillVerse AI — AI Mock Interview Module
 *
 * Implements the complete 5-stage setup flow:
 * 1. Screen 1: Dashboard ('dashboard')
 * 2. Screen 2: Choose Interview Type ('type-select')
 * 3. Screen 3: Configure Interview ('configure' — Role, Skill, Core, or Resume)
 * 4. Screen 4: Choose AI Interviewer ('interviewer-select')
 * 5. Screen 5: Device Check ('device-check')
 * -> Live Room ('room')
 * -> Report & Feedback ('report')
 */
export const MockInterviewsPage = () => {
  const { stage, fetchInitialData } = useInterviewStore();

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  return (
    <div className="w-full h-full bg-slate-50/50 dark:bg-[#07090E] transition-colors">
      {stage === 'dashboard' && <InterviewDashboard />}
      {stage === 'type-select' && <InterviewTypeSelection />}
      {stage === 'configure' && <InterviewConfiguration />}
      {stage === 'interviewer-select' && <InterviewerSelection />}
      {stage === 'device-check' && <DeviceCheckModal />}
      {stage === 'room' && <RealTimeInterviewRoom />}
      {stage === 'report' && <InterviewReportView />}
    </div>
  );
};

export default MockInterviewsPage;
