import React, { useEffect } from 'react';
import {
  Compass,
  Sparkles,
  Target,
  User,
  Edit3,
  Columns,
  ListTodo,
  Bot,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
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
import { cn } from '../utils/cn';

export const CareerAdvisorPage = () => {
  const {
    activeTab,
    setActiveTab,
    initCareerAdvisor,
    openEditPreferences,
    careerPreferences,
  } = useCareerAdvisorStore();
  const authUser = useAuthStore((state) => state.user);

  useEffect(() => {
    initCareerAdvisor(authUser?.uid || authUser?.id);
  }, [authUser?.uid, authUser?.id, initCareerAdvisor]);

  const tabs = [
    { id: 'prompt-studio', label: 'Advisor Studio', icon: Sparkles },
    { id: 'recommendations', label: 'Recommendations', icon: Target },
    { id: 'comparison', label: 'Role Comparison', icon: Columns },
    { id: 'action-plan', label: 'Action Plan', icon: ListTodo },
    { id: 'coach', label: 'Career Coach', icon: Bot },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const validTabIds = ['prompt-studio', 'recommendations', 'comparison', 'action-plan', 'coach', 'profile'];
  const currentTab = validTabIds.includes(activeTab) ? activeTab : 'prompt-studio';

  const primaryRole = careerPreferences?.targetRoles?.[0] || 'Software Development Engineer (SDE-1)';

  return (
    <div className="flex flex-col min-h-0 space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Hero Bar */}
      <header className="z-10 bg-white dark:bg-[#111622] border border-slate-200 dark:border-[#1C2436] rounded-xl p-5 sm:p-6 shadow-xs space-y-4 transition-colors">
        {/* Top Tier: Branding & Quick Context */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Module Title */}
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0">
              <Compass className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Career Advisor
                </h1>
                <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                  Adaptive Trajectories
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 pt-0.5">
                Deterministic skill-gap diagnostics and role readiness benchmarks
              </p>
            </div>
          </div>

          {/* Right Controls: Target Role Pill & Edit Button */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0A0D14] border border-slate-200 dark:border-[#1C2436] text-xs font-medium">
              <span className="text-slate-500 dark:text-slate-400">Target Role:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{primaryRole}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={openEditPreferences}
              leftIcon={<Edit3 className="w-3.5 h-3.5 text-emerald-500" />}
              className="text-xs font-medium px-3 py-1.5"
            >
              Edit Targets
            </Button>
          </div>
        </div>

        {/* Bottom Tier: Full-Width Navigation Strip */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#1C2436]">
          <nav
            aria-label="Career Advisor Sections"
            className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#0A0D14] rounded-lg border border-slate-200 dark:border-[#1C2436] flex-wrap sm:flex-nowrap"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 2. Main Workspace Tab View */}
      <main className="min-h-0">
        {currentTab === 'prompt-studio' && <AICareerPromptStudio />}
        {currentTab === 'recommendations' && <CareerRecommendationsTab />}
        {currentTab === 'comparison' && <CareerComparisonTab />}
        {currentTab === 'action-plan' && <CareerActionPlanTab />}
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
