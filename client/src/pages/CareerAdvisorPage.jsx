import '../components/career/CareerAdvisor.css';
import React, { useEffect } from 'react';
import { CareerDashboardOverview } from '../components/career/CareerDashboardOverview';
import { CareerIntelligenceTab } from '../components/career/CareerIntelligenceTab';
import { CareerAssessmentWizard } from '../components/career/CareerAssessmentWizard';
import { SkillGapAnalysisTab } from '../components/career/SkillGapAnalysisTab';
import { CareerInsightsTab } from '../components/career/CareerInsightsTab';
import { CareerRecommendationsTab } from '../components/career/CareerRecommendationsTab';
import { CareerComparisonTab } from '../components/career/CareerComparisonTab';
import { CareerActionPlanTab } from '../components/career/CareerActionPlanTab';
import { AICareerCoachTab } from '../components/career/AICareerCoachTab';
import { CareerProfileTab } from '../components/career/CareerProfileTab';
import { AICareerPromptStudio } from '../components/career/AICareerPromptStudio';
import { EditCareerPreferencesModal } from '../components/career/EditCareerPreferencesModal';
import { CareerDetailsModal } from '../components/career/CareerDetailsModal';
import { ExplainableRecommendationModal } from '../components/career/ExplainableRecommendationModal';
import { AddToRoadmapModal } from '../components/career/AddToRoadmapModal';
import { useCareerAdvisorStore } from '../stores/useCareerAdvisorStore';
import { useAuthStore } from '../stores/useAuthStore';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';

export const CareerAdvisorPage = () => {
  const {
    activeTab,
    setActiveTab,
    initCareerAdvisor,
    openEditPreferences,
    careerPreferences,
    activeCareerPlan,
  } = useCareerAdvisorStore();
  const authUser = useAuthStore((state) => state.user);

  useEffect(() => {
    initCareerAdvisor(authUser?.uid || authUser?.id);
  }, [authUser?.uid, authUser?.id, initCareerAdvisor]);

  useEffect(() => {
    registerScreenDataProvider('career_advisor', () => ({
      activeTab,
      primaryRole: careerPreferences?.targetRoles?.[0] || 'Software Development Engineer (SDE-1)',
    }));
    return () => unregisterScreenDataProvider('career_advisor');
  }, [activeTab, careerPreferences]);

  const validTabIds = [
    'prompt-studio',
    'overview',
    'intelligence',
    'assessment',
    'recommendations',
    'gap-analysis',
    'comparison',
    'action-plan',
    'insights',
    'coach',
    'profile',
  ];

  useSkillioCapabilities('career_advisor', {
    select_tab: (tab) => {
      const q = String(tab || '').trim().toLowerCase();
      const match = validTabIds.find((t) => t === q || t.includes(q));
      if (!match) return false;
      setActiveTab(match);
      return true;
    },
    edit_preferences: () => {
      openEditPreferences();
      return true;
    },
  });

  const currentTab = validTabIds.includes(activeTab) ? activeTab : 'prompt-studio';

  return (
    <div className="career-workspace mx-auto w-full min-w-0 max-w-full pb-4 text-sm text-app-text">
      {currentTab !== 'prompt-studio' && (
        <button type="button" className="mb-4 py-2 font-medium text-purple-primary" onClick={() => setActiveTab('prompt-studio')}>
          ← {activeCareerPlan ? 'Back to plan' : 'Back to builder'}
        </button>
      )}
      <main className="career-content min-w-0">
        {currentTab === 'overview' && <CareerDashboardOverview />}
        {currentTab === 'intelligence' && <CareerIntelligenceTab />}
        {currentTab === 'prompt-studio' && <AICareerPromptStudio />}
        {currentTab === 'assessment' && <CareerAssessmentWizard />}
        {currentTab === 'recommendations' && <CareerRecommendationsTab />}
        {currentTab === 'gap-analysis' && <SkillGapAnalysisTab />}
        {currentTab === 'comparison' && <CareerComparisonTab />}
        {currentTab === 'action-plan' && <CareerActionPlanTab />}
        {currentTab === 'insights' && <CareerInsightsTab />}
        {currentTab === 'coach' && <AICareerCoachTab />}
        {currentTab === 'profile' && <CareerProfileTab />}
      </main>

      {/* 3. Global Modals */}
      <EditCareerPreferencesModal />
      <CareerDetailsModal />
      <ExplainableRecommendationModal />
      <AddToRoadmapModal />
    </div>
  );
};

export default CareerAdvisorPage;
