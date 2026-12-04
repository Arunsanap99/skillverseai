import { create } from 'zustand';
import {
  getInitialDashboardData,
  loadCachedDashboardData,
  syncDashboardData,
  subscribeToRealtimeDashboard,
} from '../services/dashboardService';

export const useDashboardStore = create((set, get) => {
  const initial = loadCachedDashboardData() || getInitialDashboardData();

  return {
    ...initial,
    isSyncing: false,
    unsubscribe: null,

    // Initialize real-time listener
    initRealtime: (userId) => {
      const existing = get().unsubscribe;
      if (existing) existing();

      const unsubscribe = subscribeToRealtimeDashboard(userId, (newData) => {
        set({
          ...newData,
        });
      });

      set({ unsubscribe, activeUserId: userId || null });
    },

    // Toggle Task status with instant reactive updates across metrics and activity
    toggleTask: (id) => {
      const currentTasks = get().tasks;
      const targetTask = currentTasks.find((t) => t.id === id);
      if (!targetTask) return;

      const nextCompleted = !targetTask.completed;
      const updatedTasks = currentTasks.map((t) =>
        t.id === id ? { ...t, completed: nextCompleted } : t
      );

      // Log real-time activity when completed
      let updatedActivities = get().activities;
      if (nextCompleted) {
        const newAct = {
          id: `act-${Date.now()}`,
          category: targetTask.category === 'DSA Practice' ? 'coding' : 'learning',
          title: `Completed: ${targetTask.title}`,
          timestamp: 'Just now',
          status: 'Done',
          statusVariant: 'success',
        };
        updatedActivities = [newAct, ...updatedActivities.slice(0, 5)];
      }

      // Update today's analytics point
      const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'short' });
      const updatedAnalytics = get().analytics.map((dayData) => {
        if (dayData.day === todayDay) {
          return {
            ...dayData,
            studyHours: Number((dayData.studyHours + (nextCompleted ? 0.5 : -0.5)).toFixed(1)),
            dsaProblems: targetTask.category === 'DSA Practice'
              ? Math.max(0, dayData.dsaProblems + (nextCompleted ? 1 : -1))
              : dayData.dsaProblems,
          };
        }
        return dayData;
      });

      // Update metrics if it was a DSA problem
      let updatedMetrics = get().metrics;
      if (targetTask.category === 'DSA Practice') {
        updatedMetrics = {
          ...updatedMetrics,
          dsaSolved: Math.max(0, updatedMetrics.dsaSolved + (nextCompleted ? 1 : -1)),
        };
      }

      const updatedData = {
        ...get(),
        tasks: updatedTasks,
        activities: updatedActivities,
        analytics: updatedAnalytics,
        metrics: updatedMetrics,
      };

      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Add a new custom task in real-time
    addTask: (taskData) => {
      const newTask = {
        id: `tsk-${Date.now()}`,
        title: taskData.title.trim(),
        category: taskData.category || 'General',
        duration: taskData.duration || '30 mins',
        deadline: taskData.deadline || 'Today',
        completed: false,
        priority: taskData.priority || 'medium',
      };

      const updatedTasks = [newTask, ...get().tasks];
      const updatedActivities = [
        {
          id: `act-${Date.now()}`,
          category: 'learning',
          title: `Added sprint: ${newTask.title}`,
          timestamp: 'Just now',
          status: 'New',
          statusVariant: 'brand',
        },
        ...get().activities.slice(0, 5),
      ];

      const updatedData = {
        ...get(),
        tasks: updatedTasks,
        activities: updatedActivities,
      };

      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Delete a task in real-time
    deleteTask: (id) => {
      const updatedTasks = get().tasks.filter((t) => t.id !== id);
      const updatedData = { ...get(), tasks: updatedTasks };
      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Update milestone progress in real-time
    updateMilestoneProgress: (id, progress) => {
      const updatedMilestones = get().milestones.map((m) =>
        m.id === id ? { ...m, progress: Math.min(100, Math.max(0, progress)) } : m
      );

      const updatedData = {
        ...get(),
        milestones: updatedMilestones,
      };

      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Add missing skill from diagnostics directly into today's task plan
    addSkillToPlan: (skill) => {
      const newTask = {
        id: `tsk-${Date.now()}`,
        title: `Learn & Benchmark: ${skill.name}`,
        category: 'Skill Verification',
        duration: '45 mins',
        deadline: 'Today',
        completed: false,
        priority: 'high',
      };

      // Boost overall coverage slightly
      const newCoverage = Math.min(100, get().skillGap.overallCoverage + 3);
      const updatedSkillGap = {
        ...get().skillGap,
        overallCoverage: newCoverage,
        missingSkills: get().skillGap.missingSkills.filter((s) => s.name !== skill.name),
      };

      const updatedTasks = [newTask, ...get().tasks];
      const updatedData = {
        ...get(),
        tasks: updatedTasks,
        skillGap: updatedSkillGap,
      };

      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Toggle Event reminder in real-time
    toggleReminder: (id) => {
      const updatedEvents = get().events.map((ev) =>
        ev.id === id ? { ...ev, reminded: !ev.reminded } : ev
      );
      const updatedData = {
        ...get(),
        events: updatedEvents,
      };
      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
    },

    // Connect recommended career milestone to Learning Roadmap
    addRoadmapMilestone: (milestoneData) => {
      const currentMilestones = get().milestones || [];
      const newMilestoneId = milestoneData.id || `milestone-${Date.now()}`;
      
      const newMilestone = {
        id: newMilestoneId,
        title: milestoneData.title,
        status: milestoneData.status === 'Completed' ? 'completed' : 'in-progress',
        progress: milestoneData.status === 'Completed' ? 100 : (milestoneData.progress || 25),
        topicsCovered: milestoneData.topicsCovered || `${milestoneData.tasks?.filter((t) => t.completed)?.length || 1}/${milestoneData.tasks?.length || 4} Tasks Completed`,
        icon: milestoneData.icon || 'Compass',
        category: milestoneData.category || 'Career Milestone',
        relatedSkills: milestoneData.relatedSkills || [],
      };

      const existingIndex = currentMilestones.findIndex(
        (m) => m.id === newMilestone.id || m.title === newMilestone.title
      );

      let updatedMilestones;
      if (existingIndex >= 0) {
        updatedMilestones = [...currentMilestones];
        updatedMilestones[existingIndex] = { ...updatedMilestones[existingIndex], ...newMilestone };
      } else {
        updatedMilestones = [...currentMilestones, newMilestone];
      }

      // Create linked task sprint in daily tasks
      const newTask = {
        id: `tsk-${Date.now()}`,
        title: `Career Sprint: ${newMilestone.title}`,
        category: 'Learning Roadmap',
        duration: milestoneData.estimatedDuration || '2-3 Weeks',
        deadline: 'Upcoming Milestone',
        completed: newMilestone.status === 'completed',
        priority: 'high',
      };

      const updatedTasks = [newTask, ...(get().tasks || []).filter((t) => t.title !== newTask.title)];

      const newActivity = {
        id: `act-${Date.now()}`,
        category: 'learning',
        title: `Added Roadmap Milestone: ${newMilestone.title}`,
        timestamp: 'Just now',
        status: 'Active',
        statusVariant: 'brand',
      };

      const updatedActivities = [newActivity, ...(get().activities || []).slice(0, 5)];

      const updatedData = {
        ...get(),
        milestones: updatedMilestones,
        tasks: updatedTasks,
        activities: updatedActivities,
      };

      set(updatedData);
      syncDashboardData(get().activeUserId, updatedData);
      return newMilestone;
    },
  };
});

