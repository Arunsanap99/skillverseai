import { getDb, auth } from './firebase';
import { loadCachedUserProgress, progressKey } from './codingPlatformService';
import { formatLocalDate } from '../utils/dateUtils';

const planKey = (uid) => `skillverse_realtime_dashboard_v2_${uid}`;
const attemptsKey = (uid) => `skillverse_dashboard_attempts_${uid}`;
const signedIn = (uid) => Boolean(uid && auth.currentUser?.uid === uid);

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Persist only editable plan data. Practice totals come from the underlying records.
export function getPlan(data = {}) {
  const { tasks = [], milestones = [], events = [], lastUpdated = '' } = data;
  return {
    version: 2, tasks, events, lastUpdated,
    milestones: milestones.filter(({ id }) =>
      !['milestone-dsa', 'milestone-aptitude', 'milestone-recruitment'].includes(id)),
  };
}

export const loadCachedDashboardData = (uid) => getPlan(read(planKey(uid), {}));

export function subscribeToRealtimeDashboard(uid, update) {
  const reload = (e) => {
    if (e.key === planKey(uid)) update(loadCachedDashboardData(uid));
  };
  window.addEventListener('storage', reload);
  let stop;
  let cancelled = false;
  if (signedIn(uid)) {
    Promise.all([getDb(), import('firebase/firestore')])
      .then(([db, { doc, onSnapshot }]) => {
        if (cancelled) return;
        stop = onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: true }, (snapshot) => {
          const remote = snapshot.data()?.dashboardPlan;
          const local = loadCachedDashboardData(uid);
          const synced = !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites;
          if (remote && remote.lastUpdated >= local.lastUpdated) {
            const plan = getPlan(remote);
            if (remote.lastUpdated !== local.lastUpdated) save(planKey(uid), plan);
            update({ ...plan, syncStatus: synced ? 'Synced' : 'Local' });
          } else {
            update({ syncStatus: synced && !local.lastUpdated ? 'Synced' : 'Local' });
          }
        }, () => update({ syncStatus: 'Local' }));
      })
      .catch(() => update({ syncStatus: 'Local' }));
  }
  return () => {
    cancelled = true;
    stop?.();
    window.removeEventListener('storage', reload);
  };
}

export function syncDashboardData(uid, state, update) {
  if (!uid) return;
  const plan = { ...getPlan(state), lastUpdated: new Date().toISOString() };
  const cached = save(planKey(uid), plan);
  const fallback = cached ? 'Local' : 'Unsaved';
  update({ lastUpdated: plan.lastUpdated, syncStatus: fallback });
  if (signedIn(uid)) {
    Promise.all([getDb(), import('firebase/firestore')])
      .then(([db, { doc, setDoc }]) => setDoc(doc(db, 'users', uid), { dashboardPlan: plan }, { merge: true }))
      .catch(() => update({ syncStatus: fallback }));
  }
}

function summarizeAttempt({ submittedAt, percentage, scorePercent, correctCount, totalQuestions }) {
  const score = percentage ?? scorePercent ?? (totalQuestions ? correctCount * 100 / totalQuestions : null);
  return {
    submittedAt: submittedAt?.toDate?.() ?? submittedAt,
    score: score != null && Number.isFinite(Number(score)) ? Number(score) : null,
  };
}

export function subscribeToPractice(uid, update) {
  const load = () => update({ coding: loadCachedUserProgress(uid), attempts: read(attemptsKey(uid), []) });
  load();
  if (!signedIn(uid)) {
    const onStorage = ({ key }) => {
      if (key === progressKey(uid) || key === attemptsKey(uid)) load();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }

  const offline = () => update({ partial: true });
  let stopCoding;
  let stopTests;
  let cancelled = false;
  Promise.all([getDb(), import('firebase/firestore')])
    .then(([db, { doc, collection, onSnapshot }]) => {
      if (cancelled) return;
      stopCoding = onSnapshot(doc(db, 'coding_progress', uid), (snap) => {
        if (snap.exists() || !snap.metadata.fromCache) update({ coding: snap.data() || {} });
      }, offline);
      stopTests = onSnapshot(collection(db, 'users', uid, 'aptitudeAttempts'), (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        const attempts = snap.docs.map((item) => summarizeAttempt(item.data()));
        save(attemptsKey(uid), attempts);
        update({ attempts });
      }, offline);
    })
    .catch(offline);
  return () => { cancelled = true; stopCoding?.(); stopTests?.(); };
}

export function practiceStats({ coding = {}, attempts = [] }, tasks, today) {
  const days = {};
  const record = (value, type) => {
    if (!value) return;
    const date = new Date(/^\d{4}-\d\d-\d\d$/.test(value) ? value + 'T12:00:00' : value);
    if (Number.isNaN(date.getTime())) return;
    const key = formatLocalDate(date);
    if (key > today) return;
    const day = days[key] ??= { problems: 0, tests: 0, tasks: 0, total: 0 };
    day[type]++;
    day.total++;
  };

  const solved = coding.solved ?? coding.solvedIds;
  if (solved && !Array.isArray(solved)) Object.values(solved).forEach((date) => record(date, 'problems'));
  attempts.forEach((attempt) => record(attempt.submittedAt, 'tests'));
  tasks.forEach((task) => { if (task.completed) record(task.completedAt, 'tasks'); });

  const cursor = new Date(today + 'T12:00:00');
  if (!days[today]) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days[formatLocalDate(cursor)]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  const scores = attempts.map((a) => a.score).filter(Number.isFinite);
  return {
    days, streak,
    solved: solved ? Object.keys(solved).length : Number(coding.totalSolved || 0),
    tests: attempts.length,
    average: scores.length ? Math.round(scores.reduce((sum, n) => sum + n, 0) / scores.length) : null,
  };
}
