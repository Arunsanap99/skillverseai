import { create } from 'zustand';
import {
  getPlan,
  loadCachedDashboardData,
  syncDashboardData,
  subscribeToRealtimeDashboard,
} from '../services/dashboardService';

export const useDashboardStore = create((set, get) => {
  const save = (changes) => {
    const uid = get().activeUserId;
    set(changes);
    syncDashboardData(uid, get(), (data) => {
      if (get().activeUserId === uid) set(data);
    });
  };

  return {
    ...getPlan(),
    activeUserId: null,
    syncStatus: 'Local',

    initRealtime: (uid) => {
      if (!uid) return;
      set({ ...loadCachedDashboardData(uid), activeUserId: uid, syncStatus: 'Local' });
      const stop = subscribeToRealtimeDashboard(uid, (data) => {
        if (get().activeUserId === uid) set(data);
      });
      return () => {
        stop();
        set({ ...getPlan(), activeUserId: null, syncStatus: 'Local' });
      };
    },

    toggleTask: (id) => save({
      tasks: get().tasks.map((task) => task.id !== id ? task : {
        ...task, completed: !task.completed,
        completedAt: task.completed ? null : new Date().toISOString(),
      }),
    }),

    addTask: ({ title, category, duration, deadline, priority }) => {
      if (!title?.trim()) return;
      const task = {
        id: `tsk-${Date.now()}`,
        title: title.trim(),
        category: category || 'General',
        duration: duration || '30 mins',
        deadline: deadline || 'Today',
        completed: false,
        priority: priority || 'medium',
      };
      save({ tasks: [task, ...get().tasks] });
    },

    deleteTask: (id) => save({ tasks: get().tasks.filter((task) => task.id !== id) }),

    updateMilestoneProgress: (id, progress) => save({
      milestones: get().milestones.map((m) =>
        m.id === id ? { ...m, progress: Math.min(100, Math.max(0, progress)) } : m),
    }),

    addSkillToPlan: (skill) => get().addTask({
      title: `Learn & Benchmark: ${skill.name}`,
      category: 'Skill Verification',
      duration: '45 mins',
      priority: 'high',
    }),

    toggleReminder: (id) => save({
      events: get().events.map((ev) => ev.id === id ? { ...ev, reminded: !ev.reminded } : ev),
    }),

    // Connect recommended career milestone to Learning Roadmap
    addRoadmapMilestone: (milestoneData) => {
      const currentMilestones = get().milestones || [];
      const newMilestoneId = milestoneData.id || `milestone-${Date.now()}`;
      
      const newMilestone = {
        id: newMilestoneId,
        title: milestoneData.title,
        status: milestoneData.status === 'Completed' ? 'completed' : 'in-progress',
        progress: milestoneData.status === 'Completed' ? 100 : (milestoneData.progress || 0),
        topicsCovered: milestoneData.topicsCovered || `${milestoneData.tasks?.filter((t) => t.completed)?.length || 0}/${milestoneData.tasks?.length || 0} Tasks Completed`,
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

      save({ tasks: updatedTasks, milestones: updatedMilestones });
      return newMilestone;
    },
  };
});

