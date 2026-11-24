/**
 * SkillVerse AI — Real-time Dashboard Service
 *
 * Provides real-time synchronization with Firebase (Firestore / Realtime Database)
 * and persistent local caching for instant response.
 */

import { db, rtdb, auth } from './firebase';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { ref, onValue, set as setRtdb, get as getRtdb } from 'firebase/database';

const LOCAL_STORAGE_KEY = 'skillverse_realtime_dashboard_v1';

/**
 * Initial clean student data structure
 */
export const getInitialDashboardData = (userName = 'Alex') => ({
  version: 1,
  lastUpdated: new Date().toISOString(),
  streak: {
    current: 7,
    lastActiveDate: new Date().toISOString().split('T')[0],
  },
  metrics: {
    dsaSolved: 142,
    easySolved: 65,
    mediumSolved: 62,
    hardSolved: 15,
    assessmentAvgScore: 88,
    benchmarksPassed: 14,
    activeApplications: 12,
    shortlistedApplications: 3,
  },
  tasks: [
    {
      id: 'tsk-1',
      title: 'Solve Course Schedule (Graph Cycle Detection & Kahn’s Algorithm)',
      category: 'DSA Practice',
      duration: '45 mins',
      deadline: 'Today, 2:00 PM',
      completed: true,
      priority: 'high',
    },
    {
      id: 'tsk-2',
      title: 'Review System Design: Cache Invalidation Strategies (LRU vs LFU)',
      category: 'System Design',
      duration: '30 mins',
      deadline: 'Today, 5:30 PM',
      completed: false,
      priority: 'high',
    },
    {
      id: 'tsk-3',
      title: 'Practice 15-Minute AI Behavioral Interview Round',
      category: 'Interview Prep',
      duration: '20 mins',
      deadline: 'Today, 8:00 PM',
      completed: false,
      priority: 'medium',
    },
    {
      id: 'tsk-4',
      title: 'Revise Database Sharding & B+ Tree Indexing Notes',
      category: 'Core CS',
      duration: '35 mins',
      deadline: 'Tonight, 10:00 PM',
      completed: false,
      priority: 'medium',
    },
  ],
  milestones: [
    {
      id: 'milestone-dsa',
      title: 'DSA Mastery',
      status: 'completed',
      progress: 100,
      topicsCovered: '32/32 Topics',
      icon: 'Binary',
    },
    {
      id: 'milestone-webdev',
      title: 'Web Development',
      status: 'completed',
      progress: 100,
      topicsCovered: '24/24 Topics',
      icon: 'Globe',
    },
    {
      id: 'milestone-projects',
      title: 'Production Projects',
      status: 'in-progress',
      progress: 75,
      topicsCovered: '3/4 Projects Built',
      icon: 'Layers',
    },
    {
      id: 'milestone-sysdesign',
      title: 'System Design',
      status: 'in-progress',
      progress: 40,
      topicsCovered: '6/15 Case Studies',
      icon: 'Cpu',
    },
    {
      id: 'milestone-placement',
      title: 'Placement Preparation',
      status: 'upcoming',
      progress: 15,
      topicsCovered: '2/10 Rounds Ready',
      icon: 'Building2',
    },
  ],
  skillGap: {
    targetRole: 'Software Development Engineer (SDE-1)',
    overallCoverage: 78,
    missingSkills: [
      { name: 'Apache Kafka', priority: 'High' },
      { name: 'Kubernetes Orchestration', priority: 'Medium' },
      { name: 'GraphQL Schema Design', priority: 'Medium' },
    ],
    skillsToImprove: [
      { name: 'Dynamic Programming' },
      { name: 'High-Level System Design (HLD)' },
      { name: 'SQL Query Optimization' },
    ],
  },
  analytics: [
    { day: 'Mon', studyHours: 3.5, dsaProblems: 4, assessmentScore: 82 },
    { day: 'Tue', studyHours: 4.8, dsaProblems: 6, assessmentScore: 85 },
    { day: 'Wed', studyHours: 2.2, dsaProblems: 2, assessmentScore: 78 },
    { day: 'Thu', studyHours: 5.5, dsaProblems: 7, assessmentScore: 91 },
    { day: 'Fri', studyHours: 4.0, dsaProblems: 5, assessmentScore: 88 },
    { day: 'Sat', studyHours: 6.2, dsaProblems: 9, assessmentScore: 94 },
    { day: 'Sun', studyHours: 3.8, dsaProblems: 4, assessmentScore: 86 },
  ],
  activities: [
    {
      id: 'act-1',
      category: 'coding',
      title: 'Accepted Solution: Course Schedule (Graph Cycle Detection)',
      timestamp: '42 mins ago',
      status: 'Accepted',
      statusVariant: 'success',
    },
    {
      id: 'act-2',
      category: 'learning',
      title: 'Completed Lesson: Redis In-Memory Eviction Strategies',
      timestamp: '2 hours ago',
      status: 'Completed',
      statusVariant: 'brand',
    },
    {
      id: 'act-3',
      category: 'assessment',
      title: 'Attempted Benchmark: Operating Systems & Concurrency',
      timestamp: 'Yesterday',
      status: '92% Score',
      statusVariant: 'success',
    },
    {
      id: 'act-4',
      category: 'project',
      title: 'Pushed Commit to DistriCache: Raft Consensus Tests',
      timestamp: '2 days ago',
      status: 'Verified',
      statusVariant: 'secondary',
    },
  ],
  events: [
    {
      id: 'ev-1',
      type: 'interview',
      typeLabel: 'Mock Interview',
      title: 'AI Technical Mock: Concurrency & OS Kernels',
      organizer: 'SkillVerse AI Evaluator',
      date: 'Nov 06',
      time: '4:00 PM',
      badgeVariant: 'brand',
      reminded: false,
    },
    {
      id: 'ev-2',
      type: 'drive',
      typeLabel: 'Placement Drive',
      title: 'Google Cloud India — On-Campus SDE-1 Drive',
      organizer: 'NIT Placement Cell',
      date: 'Nov 14',
      time: '10:00 AM',
      badgeVariant: 'success',
      reminded: true,
    },
    {
      id: 'ev-3',
      type: 'assessment',
      typeLabel: 'Skill Benchmark',
      title: 'National Collegiate Coding Benchmark (Round 2)',
      organizer: 'AICTE Coding League',
      date: 'Nov 18',
      time: '2:00 PM',
      badgeVariant: 'warning',
      reminded: false,
    },
  ],
});

/**
 * Load cached data from LocalStorage
 */
export const loadCachedDashboardData = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to parse local dashboard cache:', err);
  }
  return null;
};

/**
 * Save data to LocalStorage cache
 */
export const saveCachedDashboardData = (data) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save to local dashboard cache:', err);
  }
};

/**
 * Subscribe to real-time updates from Firebase
 */
export const subscribeToRealtimeDashboard = (userId, onUpdate) => {
  if (!userId) {
    userId = auth.currentUser?.uid || 'guest_student';
  }

  // 1. First trigger with cached data if available
  const cached = loadCachedDashboardData();
  if (cached) {
    onUpdate(cached);
  } else {
    const initial = getInitialDashboardData();
    saveCachedDashboardData(initial);
    onUpdate(initial);
  }

  // 2. Try Firestore real-time listener
  let unsubscribeFirestore = null;
  try {
    const docRef = doc(db, 'dashboards', userId);
    unsubscribeFirestore = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const cloudData = snapshot.data();
          saveCachedDashboardData(cloudData);
          onUpdate(cloudData);
        }
      },
      (error) => {
        // Fallback gracefully without throwing
      }
    );
  } catch (err) {
    // Silent fallback to local store
  }

  return () => {
    if (typeof unsubscribeFirestore === 'function') {
      unsubscribeFirestore();
    }
  };
};

/**
 * Push real-time update to cloud & local storage
 */
export const syncDashboardData = async (userId, updatedData) => {
  if (!userId) {
    userId = auth.currentUser?.uid || 'guest_student';
  }

  const payload = {
    ...updatedData,
    lastUpdated: new Date().toISOString(),
  };

  // Immediate local update
  saveCachedDashboardData(payload);

  // Background Cloud update
  try {
    const docRef = doc(db, 'dashboards', userId);
    await setDoc(docRef, payload, { merge: true });
  } catch (err) {
    // In case Firestore permissions aren't open yet, try Realtime Database
    try {
      const rtdbRef = ref(rtdb, `dashboards/${userId}`);
      await setRtdb(rtdbRef, payload);
    } catch (e) {
      // Data remains securely persisted in local cache
    }
  }

  return payload;
};

