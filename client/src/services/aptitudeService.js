import { api } from './api.js';
import { getDb, auth } from './firebase.js';
const loadFs = () => Promise.all([getDb(), import('firebase/firestore')]);

/**
 * SkillVerse AI — Aptitude Practice Client Service
 *
 * 3-Tier Bulletproof Architecture:
 * 1. Cloud Firestore (when available & rules permitted)
 * 2. Express Server API (/api/v1/aptitude/...)
 * 3. Bundled Master Dataset (/data/aptitude_master_dataset.json) for 100% offline resilience
 */

// Memory cache & in-flight deduplication for on-demand public JSON datasets
let cachedDataset = null;
let cachedRepeatedDataset = null;
let cachedCompanyDataset = null;
const inFlightDatasets = new Map();

async function fetchPublicJsonDataset(url, label) {
  const existing = inFlightDatasets.get(url);
  if (existing) return existing;
  const promise = (async () => {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn(`[aptitudeService] ${label} load error:`, err);
    }
    return null;
  })().finally(() => {
    inFlightDatasets.delete(url);
  });
  inFlightDatasets.set(url, promise);
  return promise;
}

async function loadLocalDataset() {
  if (cachedDataset) return cachedDataset;
  cachedDataset = await fetchPublicJsonDataset('/data/aptitude_master_dataset.json', 'Local dataset');
  return cachedDataset;
}

async function loadRepeatedDataset() {
  if (cachedRepeatedDataset) return cachedRepeatedDataset;
  cachedRepeatedDataset = await fetchPublicJsonDataset('/data/most_repeated_questions_dataset.json', 'Repeated dataset');
  return cachedRepeatedDataset;
}

async function loadCompanyDataset() {
  if (cachedCompanyDataset) return cachedCompanyDataset;
  cachedCompanyDataset = await fetchPublicJsonDataset('/data/company_questions_dataset.json', 'Company dataset');
  return cachedCompanyDataset;
}

// Helper to safely unwrap standard server responses
function unwrap(res) {
  if (!res) return null;
  // If response was already unpacked by Axios interceptor
  if (res.success !== undefined && res.data !== undefined) {
    return res.data;
  }
  if (res.data !== undefined) {
    return res.data;
  }
  return res;
}

export const aptitudeService = {
  /**
   * Fetch all company placement profiles with real question counts
   */
  async getPlacementCompanies() {
    // 1. Try Firestore direct query
    try {
      const [db, { collection, getDocs }] = await loadFs();
      const snap = await getDocs(collection(db, 'placementCompanies'));
      if (!snap.empty) {
        const list = [];
        snap.forEach((d) => list.push(d.data()));
        if (list.length > 0) return list;
      }
    } catch (e) { }

    // 2. Try Server API
    try {
      const res = await api.get('/aptitude/companies');
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) return data;
    } catch (e) { }

    // 3. Bundled dataset fallback
    const compData = await loadCompanyDataset();
    return compData?.companies || [];
  },

  /**
   * Fetch company placement profile by companyId (e.g. 'kody', 'aress')
   */
  async getPlacementCompanyById(companyId) {
    const norm = (companyId || '').toLowerCase().trim();
    // 1. Try Firestore
    try {
      const [db, { doc, getDoc }] = await loadFs();
      const snap = await getDoc(doc(db, 'placementCompanies', norm));
      if (snap.exists()) return snap.data();
    } catch (e) { }

    // 2. Try Server API
    try {
      const res = await api.get(`/aptitude/companies/${norm}`);
      const data = unwrap(res);
      if (data) return data;
    } catch (e) { }

    // 3. Bundled dataset fallback
    const compData = await loadCompanyDataset();
    const comp = compData?.companies?.find((c) => c.id.toLowerCase() === norm);
    if (comp) {
      const tests = compData?.tests?.filter((t) => (t.companyId || '').toLowerCase() === norm);
      return { ...comp, tests };
    }
    return null;
  },

  /**
   * Fetch all tests for a placement company
   */
  async getPlacementCompanyTests(companyId) {
    const norm = (companyId || '').toLowerCase().trim();
    // 1. Try Firestore
    try {
      const [db, { collection, query, where, getDocs }] = await loadFs();
      let q;
      if (norm === 'all') {
        q = query(collection(db, 'aptitudeTests'));
      } else {
        q = query(collection(db, 'aptitudeTests'), where('companyId', '==', norm));
      }
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list = [];
        snap.forEach((d) => list.push(d.data()));
        if (list.length > 0) return list;
      }
    } catch (e) { }

    // 2. Try Server API
    try {
      const url = norm === 'all' ? '/aptitude/tests' : `/aptitude/companies/${norm}/tests`;
      const res = await api.get(url);
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) return data;
    } catch (e) { }

    // 3. Bundled dataset fallback (combines both company & repeated datasets)
    const [compData, repData] = await Promise.all([
      loadCompanyDataset(),
      loadRepeatedDataset(),
    ]);

    const seen = new Set();
    const allTests = [];
    for (const t of [...(repData?.tests || []), ...(compData?.tests || [])]) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        allTests.push(t);
      }
    }

    if (norm === 'all') return allTests;
    return allTests.filter((t) => {
      const c = (t.companyId || t.company || '').toLowerCase();
      if (norm === 'kody') return c.includes('kody') || t.id.startsWith('kody-');
      if (norm === 'aress') return c.includes('aress') || t.id.startsWith('aress-');
      if (norm === 'tcs-ninja') return t.id.startsWith('tcs-ninja') || t.id === 'tcs-ninja-test-01';
      if (norm === 'tcs' || norm === 'tcs-nqt') return (c.includes('tcs') || t.id.startsWith('repeated-')) && !t.id.startsWith('tcs-ninja');
      return c.includes('tcs') || t.id.startsWith('repeated-') || t.id.startsWith('tcs-');
    });
  },

  /**
   * Fetch all questions for a placement company (TCS, Kody, Aress) directly from Firestore
   */
  async getPlacementCompanyQuestions(companyId = 'all') {
    const norm = (companyId || '').toLowerCase().trim();
    // 1. Try Firestore direct query
    try {
      const [db, { collection, query, where, getDocs }] = await loadFs();
      let qQuery;
      if (norm === 'all') {
        qQuery = query(collection(db, 'aptitudeQuestions'));
      } else {
        qQuery = query(collection(db, 'aptitudeQuestions'), where('companyId', '==', norm));
      }
      const snap = await getDocs(qQuery);
      if (!snap.empty) {
        const list = [];
        snap.forEach((d) => list.push(d.data()));
        if (list.length > 0) return list;
      }
    } catch (e) { }

    // 2. Try Server API
    try {
      const url = norm === 'all' ? '/aptitude/questions' : `/aptitude/companies/${norm}/questions`;
      const res = await api.get(url);
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) return data;
    } catch (e) { }

    // 3. Bundled dataset fallback
    const [compData, repData] = await Promise.all([
      loadCompanyDataset(),
      loadRepeatedDataset(),
    ]);

    const seen = new Set();
    const allQuestions = [];
    for (const q of [...(repData?.questions || []), ...(compData?.questions || [])]) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        allQuestions.push(q);
      }
    }

    if (norm === 'all') return allQuestions;
    return allQuestions.filter((q) => {
      const c = (q.companyId || q.company || '').toLowerCase();
      if (norm === 'kody') return c.includes('kody') || q.id.startsWith('kody-');
      if (norm === 'aress') return c.includes('aress') || q.id.startsWith('aress-');
      if (norm === 'tcs-ninja') return q.id.startsWith('tcs_ninja') || q.id.startsWith('tcs-ninja');
      if (norm === 'tcs' || norm === 'tcs-nqt') return (c.includes('tcs') || q.id.startsWith('repeated_')) && !q.id.startsWith('tcs_ninja');
      return c.includes('tcs') || q.id.startsWith('repeated_') || q.id.startsWith('tcs_') || q.id.startsWith('TCS');
    });
  },

  /**
   * Fetch all Most Repeated numbered tests (Test 01 to Test 20)
   */
  async getMostRepeatedTests({ search = '' } = {}) {
    // 1. Try Firestore direct query
    try {
      const [db, { collection, query, where, getDocs }] = await loadFs();
      const q = query(collection(db, 'aptitudeTests'), where('categoryId', '==', 'repeated'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        let tests = [];
        snap.forEach((d) => tests.push(d.data()));
        if (search.trim()) {
          const s = search.trim().toLowerCase();
          tests = tests.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.id || '').toLowerCase().includes(s));
        }
        return tests.sort((a, b) => (a.testNumber || 0) - (b.testNumber || 0));
      }
    } catch (e) { }

    // 2. Try Server API
    try {
      const res = await api.get('/aptitude/most-repeated/tests');
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) {
        let tests = data;
        if (search.trim()) {
          const s = search.trim().toLowerCase();
          tests = tests.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.id || '').toLowerCase().includes(s));
        }
        return tests.sort((a, b) => (a.testNumber || 0) - (b.testNumber || 0));
      }
    } catch (e) { }

    // 3. Fallback to bundled dataset
    const repData = await loadRepeatedDataset();
    if (repData?.tests) {
      let tests = repData.tests;
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        tests = tests.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.id || '').toLowerCase().includes(s));
      }
      return tests.sort((a, b) => (a.testNumber || 0) - (b.testNumber || 0));
    }
    return [];
  },

  /**
   * Fetch all 3 aptitude categories (Quantitative, Logical, Verbal)
   */
  async getCategories() {
    // 1. Try Firestore direct read
    try {
      const [db, { collection, getDocs }] = await loadFs();
      const snap = await getDocs(collection(db, 'aptitudeCategories'));
      if (!snap.empty) {
        const categories = [];
        snap.forEach((d) => categories.push(d.data()));
        return categories.sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    } catch (err) {
      // Cloud Firestore rules might restrict unauthenticated reads
    }

    // 2. Try Server API
    try {
      const res = await api.get('/aptitude/categories');
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (err) {
      // Backend may be offline
    }

    // 3. Fallback to bundled dataset
    const dataset = await loadLocalDataset();
    if (dataset?.categories && dataset.categories.length > 0) {
      return dataset.categories.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    // 4. Default categories schema
    return [
      {
        id: 'quant',
        title: 'Quantitative Aptitude',
        description: 'Master arithmetic, algebra, geometry, number systems, and data interpretation.',
        topicCount: 30,
        testCount: 90,
        questionCount: 1350,
        icon: 'Calculator',
        color: 'amber',
        order: 1,
      },
      {
        id: 'logical',
        title: 'Logical Reasoning',
        description: 'Strengthen analytical thinking, seating puzzles, series, and advanced pattern deductions.',
        topicCount: 50,
        testCount: 150,
        questionCount: 2250,
        icon: 'Brain',
        color: 'indigo',
        order: 2,
      },
      {
        id: 'verbal',
        title: 'Verbal Ability',
        description: 'Hone vocabulary, reading comprehension, grammar error spotting, and sentence improvement.',
        topicCount: 25,
        testCount: 75,
        questionCount: 1125,
        icon: 'BookOpen',
        color: 'emerald',
        order: 3,
      },
    ];
  },

  /**
   * Fetch topics under a specific category with search & group filtering
   */
  async getTopics(categoryId, { search = '', group = '' } = {}) {
    // 1. Try Firestore
    try {
      const [db, { collection, query, where, getDocs }] = await loadFs();
      const q = query(collection(db, 'aptitudeTopics'), where('categoryId', '==', categoryId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        let topics = [];
        snap.forEach((d) => topics.push(d.data()));
        if (categoryId === 'logical' && group && group !== 'all') {
          topics = topics.filter((t) => t.topicGroup === group);
        }
        if (search && search.trim()) {
          const s = search.trim().toLowerCase();
          topics = topics.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.id || '').toLowerCase().includes(s));
        }
        if (topics.length > 0) {
          return topics.sort((a, b) => (a.order || 0) - (b.order || 0));
        }
      }
    } catch (err) {
      // Cloud Firestore read bypass
    }

    // 2. Try Server API
    try {
      const res = await api.get(`/aptitude/categories/${categoryId}/topics`, {
        params: { search, group: categoryId === 'logical' ? group : 'all' },
      });
      const data = unwrap(res);
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (err) {
      // API fallback
    }

    // 3. Bundled dataset fallback
    const dataset = await loadLocalDataset();
    if (dataset?.topics) {
      let topics = dataset.topics.filter((t) => t.categoryId === categoryId);
      if (categoryId === 'logical' && group && group !== 'all') {
        topics = topics.filter((t) => t.topicGroup === group);
      }
      if (search && search.trim()) {
        const s = search.trim().toLowerCase();
        topics = topics.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.id || '').toLowerCase().includes(s));
      }
      return topics.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    return [];
  },

  /**
   * Fetch topic details and its 3 available tests (Easy, Medium, Hard)
   */
  async getTopicById(topicId) {
    // 1. Try Firestore
    try {
      const [db, { doc, getDoc }] = await loadFs();
      const snap = await getDoc(doc(db, 'aptitudeTopics', topicId));
      if (snap.exists()) {
        const topic = snap.data();
        const tests = await Promise.all(
          (topic.tests || []).map(async (tId) => {
            const tSnap = await getDoc(doc(db, 'aptitudeTests', tId));
            return tSnap.exists() ? tSnap.data() : null;
          })
        );
        return { ...topic, availableTests: tests.filter(Boolean) };
      }
    } catch (err) { }

    // 2. Try Server API
    try {
      const res = await api.get(`/aptitude/topics/${topicId}`);
      const data = unwrap(res);
      if (data) return data;
    } catch (err) { }

    // 3. Bundled dataset fallback
    const dataset = await loadLocalDataset();
    if (dataset) {
      const topic = dataset.topics?.find((t) => t.id === topicId);
      if (topic) {
        const tests = (topic.tests || [])
          .map((tId) => dataset.tests?.find((t) => t.id === tId))
          .filter(Boolean);
        return { ...topic, availableTests: tests };
      }
    }

    return null;
  },

  /**
   * Fetch test by ID with 15 questions (client-safe: no answers leaked)
   */
  async getTestById(testId) {
    // 1. Try Firestore
    try {
      const [db, { doc, getDoc }] = await loadFs();
      const snap = await getDoc(doc(db, 'aptitudeTests', testId));
      if (snap.exists()) {
        const test = snap.data();
        const questions = await Promise.all(
          (test.questionIds || []).map(async (qId) => {
            const qSnap = await getDoc(doc(db, 'aptitudeQuestions', qId));
            return qSnap.exists() ? qSnap.data() : null;
          })
        );
        return { ...test, questions: questions.filter(Boolean) };
      }
    } catch (err) { }

    // 2. Try Server API
    try {
      const res = await api.get(`/aptitude/tests/${testId}`);
      const data = unwrap(res);
      if (data) return data;
    } catch (err) { }

    // 3. Bundled dataset fallback
    let dataset = await loadLocalDataset();
    if (testId.startsWith('kody-') || testId.startsWith('aress-') || testId.startsWith('tcs-')) {
      const compData = await loadCompanyDataset();
      if (compData) {
        const test = compData.tests?.find((t) => t.id === testId);
        if (test) {
          const questions = (test.questionIds || [])
            .map((qId) => compData.questions?.find((q) => q.id === qId))
            .filter(Boolean);
          return { ...test, questions };
        }
      }
    }
    if (testId.startsWith('repeated-')) {
      const repData = await loadRepeatedDataset();
      if (repData) {
        const test = repData.tests?.find((t) => t.id === testId);
        if (test) {
          const questions = (test.questionIds || [])
            .map((qId) => repData.questions?.find((q) => q.id === qId))
            .filter(Boolean);
          return { ...test, questions };
        }
      }
    }
    if (dataset) {
      const test = dataset.tests?.find((t) => t.id === testId);
      if (test) {
        const questions = (test.questionIds || [])
          .map((qId) => dataset.questions?.find((q) => q.id === qId))
          .filter(Boolean);
        return { ...test, questions };
      }
    }

    return null;
  },

  /**
   * Secure scoring submission with server-side API or verified dataset evaluation
   */
  async submitTest(testId, { userAnswers, timeSpentSeconds }) {
    // 1. Try Server API
    try {
      const res = await api.post(`/aptitude/tests/${testId}/submit`, {
        userAnswers,
        timeSpentSeconds,
      });
      const data = unwrap(res);
      if (data) {
        // Record attempt in Firestore under user profile if signed in
        try {
          const user = auth.currentUser;
          if (user?.uid) {
            const attemptId = `attempt_${testId}_${Date.now()}`;
            const [db, { doc, setDoc }] = await loadFs();
          await setDoc(doc(db, 'users', user.uid, 'aptitudeAttempts', attemptId), {
              ...data,
              submittedAt: new Date().toISOString(),
            });
          }
        } catch (e) { }
        return data;
      }
    } catch (err) {
      console.warn('[aptitudeService] Server scoring API unreachable, scoring via dataset');
    }

    // 2. Fallback scoring via bundled dataset
    let dataset = await loadLocalDataset();
    if (testId.startsWith('kody-') || testId.startsWith('aress-') || testId.startsWith('tcs-')) {
      const compData = await loadCompanyDataset();
      if (compData) {
        dataset = compData;
      }
    } else if (testId.startsWith('repeated-')) {
      const repData = await loadRepeatedDataset();
      if (repData) {
        dataset = repData;
      }
    }
    if (dataset) {
      const test = dataset.tests?.find((t) => t.id === testId);
      const questions = (test?.questionIds || [])
        .map((qId) => dataset.questions?.find((q) => q.id === qId))
        .filter(Boolean);
      const answerKeys = (test?.questionIds || [])
        .map((qId) => dataset.answerKeys?.find((ak) => ak.id === qId))
        .filter(Boolean);

      let correctCount = 0;
      let incorrectCount = 0;
      let skippedCount = 0;
      let scoredTotal = 0;

      const questionResults = answerKeys.map((ak, idx) => {
        const q = questions[idx] || {};
        const isExcluded = Boolean(
          q.isExcludedFromScoring ||
          ak.isExcludedFromScoring ||
          q.needs_review ||
          ak.needs_review ||
          q.requires_manual_review ||
          ak.requires_manual_review
        );

        const userChoice = userAnswers[ak.id] || null;
        const isSkipped = !userChoice;
        const isCorrect = !isSkipped && ak.correctOption && userChoice.toUpperCase() === ak.correctOption.toUpperCase();

        if (!isExcluded) {
          scoredTotal++;
          if (isSkipped) skippedCount++;
          else if (isCorrect) correctCount++;
          else incorrectCount++;
        } else {
          if (isSkipped) skippedCount++;
        }

        return {
          questionId: ak.id,
          questionNumber: idx + 1,
          question: q.question || '',
          options: q.options || {},
          userChoice: userChoice,
          userAnswer: userChoice,
          correctChoice: ak.correctOption || null,
          correctOption: ak.correctOption || null,
          correctAnswerText: ak.correctAnswer || '',
          correctAnswer: ak.correctAnswer || '',
          sourceAnswer: ak.sourceAnswer || '',
          explanation: ak.explanation || '',
          step_by_step_solution: ak.step_by_step_solution || '',
          formula_or_approach: ak.formula_or_approach || '',
          solution_code: ak.solution_code || null,
          programming_language: ak.programming_language || null,
          time_complexity: ak.time_complexity || null,
          space_complexity: ak.space_complexity || null,
          examples: ak.examples || q.examples || [],
          isCoding: Boolean(q.isCoding || ak.isCoding),
          isExcludedFromScoring: isExcluded,
          needs_review: isExcluded,
          validation_status: q.validation_status || ak.validation_status || 'verified',
          isCorrect,
          isSkipped,
          status: isSkipped ? 'skipped' : isCorrect ? 'correct' : 'incorrect',
        };
      });

      const effectiveDenominator = scoredTotal > 0 ? scoredTotal : (answerKeys.length || 15);
      const totalQuestions = answerKeys.length || 15;
      const score = correctCount;
      const percentage = Math.round((correctCount / effectiveDenominator) * 100);

      const localResult = {
        testId,
        topicId: test?.topicId,
        topicName: test?.topicName,
        difficulty: test?.difficulty,
        score,
        totalMarks: totalQuestions,
        totalQuestions,
        correctCount,
        incorrectCount,
        skippedCount,
        unansweredCount: skippedCount,
        unattemptedCount: skippedCount,
        accuracy:
          correctCount + incorrectCount > 0
            ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
            : 0,
        percentage,
        timeSpentSeconds,
        passed: percentage >= (test?.passingPercentage || 60),
        questionResults,
        detailedBreakdown: questionResults,
        submittedAt: new Date().toISOString(),
      };

      // Record to Firestore under user subcollection if user is logged in
      try {
        const user = auth.currentUser;
        if (user?.uid) {
          const attemptId = `attempt_${testId}_${Date.now()}`;
          const [db, { doc, setDoc }] = await loadFs();
          await setDoc(doc(db, 'users', user.uid, 'aptitudeAttempts', attemptId), {
            ...localResult,
            attemptId,
          });
        }
      } catch (e) {
        console.warn('[aptitudeService] Note: Firestore attempt write:', e.message);
      }

      // Record locally for unlimited retakes history
      try {
        const historyKey = `skillverse_aptitude_attempts_${testId}`;
        const existing = JSON.parse(localStorage.getItem(historyKey) || '[]');
        existing.unshift(localResult);
        localStorage.setItem(historyKey, JSON.stringify(existing.slice(0, 20)));
      } catch (e) { }

      return localResult;
    }

    return null;
  },

  /**
   * Fetch user's previous attempts for a test (unlimited retakes history)
   */
  async getTestAttempts(testId) {
    // 1. Try Firestore direct user subcollection
    try {
      const user = auth.currentUser;
      if (user?.uid) {
        const [db, { collection, getDocs }] = await loadFs();
        const snap = await getDocs(collection(db, 'users', user.uid, 'aptitudeAttempts'));
        if (!snap.empty) {
          const userAttempts = [];
          snap.forEach((d) => {
            const data = d.data();
            if (!testId || data.testId === testId) {
              userAttempts.push({ ...data, attemptId: d.id });
            }
          });
          if (userAttempts.length > 0) {
            userAttempts.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
            return {
              totalAttempts: userAttempts.length,
              attempts: userAttempts,
            };
          }
        }
      }
    } catch (err) { }

    // 2. Try server API
    try {
      const res = await api.get(`/aptitude/tests/${testId}/attempts`);
      const data = unwrap(res);
      if (data && data.attempts && data.attempts.length > 0) return data;
    } catch (err) { }

    // 3. Try LocalStorage
    try {
      const historyKey = `skillverse_aptitude_attempts_${testId}`;
      const existing = JSON.parse(localStorage.getItem(historyKey) || '[]');
      return {
        totalAttempts: existing.length,
        attempts: existing,
      };
    } catch (err) {
      return { totalAttempts: 0, attempts: [] };
    }
  },

  /**
   * Fetch attempts map for all tests (used by Most Repeated Questions for completion status)
   */
  async getAllAttemptsMap() {
    const map = {};
    try {
      const user = auth.currentUser;
      if (user?.uid) {
        const [db, { collection, getDocs }] = await loadFs();
        const snap = await getDocs(collection(db, 'users', user.uid, 'aptitudeAttempts'));
        snap.forEach((d) => {
          const data = d.data();
          if (data.testId) {
            if (!map[data.testId]) map[data.testId] = [];
            map[data.testId].push({ ...data, attemptId: d.id });
          }
        });
      }
    } catch (e) { }

    // Check localStorage for repeated tests and company tests
    const allSpecificTestIds = [
      'tcs-ninja-test-01',
      ...Array.from({ length: 20 }, (_, i) => `repeated-test-${String(i + 1).padStart(2, '0')}`),
      'kody-aptitude-test',
      'kody-coding-test',
      'aress-aptitude-test',
      'aress-technical-test',
    ];

    for (const tId of allSpecificTestIds) {
      if (!map[tId] || map[tId].length === 0) {
        try {
          const local = localStorage.getItem(`skillverse_aptitude_attempts_${tId}`);
          if (local) {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed) && parsed.length > 0) {
              map[tId] = parsed;
            }
          }
        } catch (e) { }
      }
    }
    return map;
  },

  /**
   * Raw dataset loaders
   */
  loadCompanyDataset,
  loadRepeatedDataset,
  loadLocalDataset,
};
