import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATASET_PATH = path.resolve(__dirname, '../data/aptitude_master_dataset.json');
const REPEATED_DATASET_PATH = path.resolve(__dirname, '../data/most_repeated_questions_dataset.json');
const COMPANY_DATASET_PATH = path.resolve(__dirname, '../data/company_questions_dataset.json');

class AptitudeService {
  constructor() {
    this.dataset = null;
    this.categoriesMap = new Map();
    this.topicsMap = new Map();
    this.testsMap = new Map();
    this.questionsMap = new Map();
    this.answerKeysMap = new Map();
    this.companiesMap = new Map();
    this.companyStatsCache = null;
    this.inMemoryAttempts = new Map(); // fallback memory store for attempts
    this.loadDataset();
  }

  loadDataset() {
    try {
      if (fs.existsSync(DATASET_PATH)) {
        const raw = fs.readFileSync(DATASET_PATH, 'utf-8');
        this.dataset = JSON.parse(raw);

        // Index categories
        for (const cat of this.dataset.categories || []) {
          this.categoriesMap.set(cat.id, cat);
        }

        // Index topics
        for (const topic of this.dataset.topics || []) {
          this.topicsMap.set(topic.id, topic);
        }

        // Index tests
        for (const test of this.dataset.tests || []) {
          this.testsMap.set(test.id, test);
        }

        // Index client-safe questions
        for (const q of this.dataset.questions || []) {
          this.questionsMap.set(q.id, q);
        }

        // Index answer keys
        for (const ak of this.dataset.answerKeys || []) {
          this.answerKeysMap.set(ak.id, ak);
        }

        // Index Most Repeated Questions Dataset (TCS NQT & Company PYQs)
        if (fs.existsSync(REPEATED_DATASET_PATH)) {
          const repRaw = fs.readFileSync(REPEATED_DATASET_PATH, 'utf-8');
          const repData = JSON.parse(repRaw);
          for (const test of repData.tests || []) {
            this.testsMap.set(test.id, test);
          }
          for (const q of repData.questions || []) {
            this.questionsMap.set(q.id, q);
          }
          for (const ak of repData.answerKeys || []) {
            this.answerKeysMap.set(ak.id, ak);
          }
          logger.info(`[AptitudeService] Indexed ${repData.tests?.length} repeated tests and ${repData.questions?.length} repeated questions.`);
        }

        // Index Company Placement Questions (Kody and Aress)
        if (fs.existsSync(COMPANY_DATASET_PATH)) {
          const compRaw = fs.readFileSync(COMPANY_DATASET_PATH, 'utf-8');
          const compData = JSON.parse(compRaw);
          for (const comp of compData.companies || []) {
            this.companiesMap.set(comp.id, comp);
          }
          for (const test of compData.tests || []) {
            this.testsMap.set(test.id, test);
          }
          for (const q of compData.questions || []) {
            this.questionsMap.set(q.id, q);
          }
          for (const ak of compData.answerKeys || []) {
            this.answerKeysMap.set(ak.id, ak);
          }
          logger.info(
            `[AptitudeService] Indexed ${compData.companies?.length} placement companies, ${compData.tests?.length} company tests, and ${compData.questions?.length} company questions.`
          );
        }

        logger.info(
          `[AptitudeService] Indexed ${this.categoriesMap.size} categories, ${this.topicsMap.size} topics, ${this.testsMap.size} tests, and ${this.questionsMap.size} questions.`
        );
        this.buildCompanyStatsCache();
      } else {
        logger.warn(`[AptitudeService] Dataset file not found at: ${DATASET_PATH}`);
      }
    } catch (err) {
      logger.error({ err }, '[AptitudeService] Error loading dataset');
    }
  }

  buildCompanyStatsCache() {
    const grouped = new Map();
    for (const q of this.questionsMap.values()) {
      const idA = (q.companyId || '').toLowerCase();
      const idB = (q.company || '').toLowerCase();
      if (idA) {
        if (!grouped.has(idA)) grouped.set(idA, []);
        grouped.get(idA).push(q);
      }
      if (idB && idB !== idA) {
        if (!grouped.has(idB)) grouped.set(idB, []);
        grouped.get(idB).push(q);
      }
    }
    this.companyStatsCache = Array.from(this.companiesMap.values()).map((comp) => {
      const compQuestions = grouped.get(comp.id.toLowerCase()) || [];
      let mcqCount = 0;
      let codingCount = 0;
      let verifiedCount = 0;
      let flaggedCount = 0;
      for (const q of compQuestions) {
        if (q.isCoding) codingCount += 1;
        else mcqCount += 1;
        if (q.needs_review || q.requires_manual_review) flaggedCount += 1;
        else verifiedCount += 1;
      }
      return {
        ...comp,
        totalQuestions: compQuestions.length || comp.totalQuestions,
        mcqCount: mcqCount || comp.mcqCount,
        codingCount: codingCount || comp.codingCount,
        verifiedCount: verifiedCount || comp.verifiedCount,
        flaggedCount: flaggedCount || comp.flaggedCount,
      };
    });
  }

  /**
   * Get all company profiles with actual live calculated question counts
   */
  async getCompanies() {
    if (!this.companyStatsCache) this.buildCompanyStatsCache();
    return this.companyStatsCache;
  }

  /**
   * Get single company profile by ID with its live test list
   */
  async getCompanyById(companyId) {
    const norm = (companyId || '').toLowerCase().trim();
    const comp = this.companiesMap.get(norm);
    if (!comp) return null;

    const compQuestions = Array.from(this.questionsMap.values()).filter(
      (q) => (q.companyId || '').toLowerCase() === norm || (q.company || '').toLowerCase() === norm
    );
    const mcqs = compQuestions.filter((q) => !q.isCoding);
    const coding = compQuestions.filter((q) => q.isCoding);
    const verified = compQuestions.filter((q) => !q.needs_review && !q.requires_manual_review);
    const flagged = compQuestions.filter((q) => q.needs_review || q.requires_manual_review);

    const compTests = Array.from(this.testsMap.values()).filter(
      (t) => (t.companyId || '').toLowerCase() === norm || (t.company || '').toLowerCase() === norm
    );

    return {
      ...comp,
      totalQuestions: compQuestions.length || comp.totalQuestions,
      mcqCount: mcqs.length || comp.mcqCount,
      codingCount: coding.length || comp.codingCount,
      verifiedCount: verified.length || comp.verifiedCount,
      flaggedCount: flagged.length || comp.flaggedCount,
      tests: compTests,
    };
  }

  /**
   * Get all tests for a specific company or all companies
   */
  async getCompanyTests(companyId) {
    const norm = (companyId || '').toLowerCase().trim();
    if (norm === 'all' || !norm) {
      return Array.from(this.testsMap.values()).filter(
        (t) =>
          t.id.startsWith('tcs-') ||
          t.id.startsWith('kody-') ||
          t.id.startsWith('aress-') ||
          ['tcs', 'kody', 'aress'].includes((t.companyId || '').toLowerCase())
      );
    }
    return Array.from(this.testsMap.values()).filter(
      (t) => (t.companyId || '').toLowerCase() === norm || (t.company || '').toLowerCase() === norm
    );
  }

  /**
   * Get all questions for a specific company or all companies
   */
  async getCompanyQuestions(companyId) {
    const norm = (companyId || '').toLowerCase().trim();
    if (norm === 'all' || !norm) {
      return Array.from(this.questionsMap.values()).filter(
        (q) =>
          ['tcs', 'kody', 'aress'].includes((q.companyId || '').toLowerCase()) ||
          q.id.startsWith('tcs_') ||
          q.id.startsWith('kody-') ||
          q.id.startsWith('aress-')
      );
    }
    return Array.from(this.questionsMap.values()).filter(
      (q) => (q.companyId || '').toLowerCase() === norm || (q.company || '').toLowerCase() === norm
    );
  }

  /**
   * Get all client questions
   */
  async getAllQuestions() {
    return Array.from(this.questionsMap.values());
  }

  /**
   * Get all Most Repeated numbered tests (Test 01 to Test 20)
   */
  async getMostRepeatedTests() {
    return Array.from(this.testsMap.values())
      .filter((t) => t.id && t.id.startsWith('repeated-'))
      .sort((a, b) => (a.testNumber || 0) - (b.testNumber || 0));
  }

  /**
   * Get all 3 primary categories with summary stats (Quant, Logical, Verbal)
   */
  async getCategories() {
    return Array.from(this.categoriesMap.values())
      .filter((c) => ['quant', 'logical', 'verbal'].includes(c.id))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  /**
   * Get topics under a category with search and subgroup filtering
   */
  async getTopics(categoryId, { search = '', group = '' } = {}) {
    let topics = Array.from(this.topicsMap.values()).filter((t) => t.categoryId === categoryId);

    // Only logical reasoning uses subgroup partitioning (core, advanced-logical, advanced-nonverbal)
    if (categoryId === 'logical' && group && group !== 'all') {
      topics = topics.filter((t) => t.topicGroup === group);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      topics = topics.filter((t) => (t.title || '').toLowerCase().includes(q) || (t.id || '').toLowerCase().includes(q));
    }

    return topics.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  /**
   * Get topic by ID and its 3 available tests
   */
  async getTopicById(topicId) {
    const topic = this.topicsMap.get(topicId);
    if (!topic) return null;

    const tests = (topic.tests || [])
      .map((tId) => this.testsMap.get(tId))
      .filter(Boolean)
      .map((t) => ({
        id: t.id,
        difficulty: t.difficulty,
        questionCount: t.questionCount || 15,
        durationMinutes: t.durationMinutes || 30,
        passingPercentage: t.passingPercentage || 60,
      }));

    return {
      ...topic,
      tests,
    };
  }

  /**
   * Get test and its questions — CLIENT SAFE (NO ANSWERS LEAKED)
   */
  async getTestById(testId) {
    const test = this.testsMap.get(testId);
    if (!test) return null;

    const questions = (test.questionIds || [])
      .map((qId) => this.questionsMap.get(qId))
      .filter(Boolean)
      .map((q) => ({
        id: q.id,
        testId: q.testId,
        questionNumber: q.questionNumber,
        question: q.question,
        options: q.options || {},
        durationMinutes: q.durationMinutes,
        difficulty: q.difficulty || 'Standard',
        category: q.category,
        topic: q.topic,
        company: q.company,
        companyBadge: q.companyBadge,
        isCoding: Boolean(q.isCoding),
        solution_code: q.solution_code || null,
        programming_language: q.programming_language || null,
        time_complexity: q.time_complexity || null,
        space_complexity: q.space_complexity || null,
        step_by_step_solution: q.step_by_step_solution || null,
        examples: q.examples || [],
        needs_review: Boolean(q.needs_review),
        requires_manual_review: Boolean(q.requires_manual_review),
        validation_status: q.validation_status || 'verified',
        isExcludedFromScoring: Boolean(q.isExcludedFromScoring),
      }));

    return {
      id: test.id,
      topicId: test.topicId,
      topicName: test.topicName,
      categoryId: test.categoryId,
      categoryName: test.categoryName,
      company: test.company,
      companyId: test.companyId,
      companyBadge: test.companyBadge,
      displayTitle: test.displayTitle || test.title,
      title: test.title,
      topicGroup: test.topicGroup,
      difficulty: test.difficulty,
      questionCount: test.questionCount || test.totalQuestions,
      totalQuestions: test.totalQuestions || questions.length,
      scoredQuestions: test.scoredQuestions || questions.length,
      durationMinutes: test.durationMinutes || 30,
      negativeMarking: test.negativeMarking || 0,
      totalMarks: test.totalMarks || (test.isCodingTest ? 50 : questions.length),
      passingScore: test.passingScore || 9,
      passingPercentage: test.passingPercentage || 60,
      isCodingTest: Boolean(test.isCodingTest),
      description: test.description,
      questions,
    };
  }

  /**
   * Secure Server-Side Scoring
   * Evaluates user submission against server-side aptitudeAnswerKeys
   * Excludes incomplete or ambiguous questions flagged as needs_review from scored calculation
   */
  async submitTest(testId, { userAnswers = {}, timeSpentSeconds = 0, userId = 'anonymous' }) {
    const test = this.testsMap.get(testId);
    if (!test) {
      throw new Error(`Test not found: ${testId}`);
    }

    const questionIds = test.questionIds || [];
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let scoredTotal = 0;

    const questionResults = [];

    for (const qId of questionIds) {
      const q = this.questionsMap.get(qId);
      const answerKey = this.answerKeysMap.get(qId);

      const isExcluded = Boolean(
        q?.isExcludedFromScoring ||
        answerKey?.isExcludedFromScoring ||
        q?.needs_review ||
        answerKey?.needs_review ||
        q?.requires_manual_review ||
        answerKey?.requires_manual_review
      );

      const userChoice = (userAnswers[qId] || '').trim().toUpperCase();
      const correctChoice = (answerKey?.correctOption || '').trim().toUpperCase();

      const isSkipped = !userChoice;
      let isCorrect = false;

      if (!isExcluded) {
        scoredTotal += 1;
        if (isSkipped) {
          unansweredCount += 1;
        } else if (userChoice && correctChoice && userChoice === correctChoice) {
          correctCount += 1;
          isCorrect = true;
        } else {
          incorrectCount += 1;
        }
      } else {
        // Flagged question excluded from scored calculation
        if (isSkipped) unansweredCount += 1;
        else if (userChoice && correctChoice && userChoice === correctChoice) isCorrect = true;
      }

      questionResults.push({
        questionId: qId,
        questionNumber: q?.questionNumber || questionResults.length + 1,
        question: q?.question || '',
        options: q?.options || {},
        userChoice: userChoice || null,
        userAnswer: userChoice || null,
        correctChoice: correctChoice || null,
        correctOption: correctChoice || null,
        correctAnswerText: answerKey?.correctAnswer || '',
        correctAnswer: answerKey?.correctAnswer || '',
        sourceAnswer: answerKey?.sourceAnswer || '',
        isCorrect,
        isSkipped,
        isExcludedFromScoring: isExcluded,
        needs_review: isExcluded,
        validation_status: q?.validation_status || answerKey?.validation_status || 'verified',
        explanation: answerKey?.explanation || '',
        step_by_step_solution: answerKey?.step_by_step_solution || '',
        formula_or_approach: answerKey?.formula_or_approach || '',
        solution_code: answerKey?.solution_code || null,
        programming_language: answerKey?.programming_language || null,
        time_complexity: answerKey?.time_complexity || null,
        space_complexity: answerKey?.space_complexity || null,
        examples: answerKey?.examples || q?.examples || [],
        isCoding: Boolean(q?.isCoding || answerKey?.isCoding),
      });
    }

    const totalQuestions = questionIds.length;
    const effectiveDenominator = scoredTotal > 0 ? scoredTotal : totalQuestions;
    const score = correctCount;
    const percentage = Math.round((score / effectiveDenominator) * 100);
    const passingScore = test.passingScore || Math.ceil(effectiveDenominator * 0.6);
    const passed = score >= passingScore;

    const attempt = {
      attemptId: `att_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      userId,
      testId,
      topicId: test.topicId,
      topicName: test.topicName,
      categoryId: test.categoryId ?? null,
      categoryName: test.categoryName ?? null,
      company: test.company ?? null,
      companyId: test.companyId ?? null,
      companyBadge: test.companyBadge ?? null,
      difficulty: test.difficulty,
      score,
      totalQuestions,
      totalMarks: test.totalMarks || totalQuestions,
      scoredTotal: effectiveDenominator,
      correctCount,
      incorrectCount,
      unansweredCount,
      unattemptedCount: unansweredCount,
      skippedCount: unansweredCount,
      accuracy:
        correctCount + incorrectCount > 0
          ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
          : 0,
      percentage,
      passed,
      timeSpentSeconds,
      submittedAt: new Date().toISOString(),
      questionResults,
      detailedBreakdown: questionResults,
    };

    // Store attempt in memory for fast retrieval
    const userTestKey = `${userId}:${testId}`;
    if (!this.inMemoryAttempts.has(userTestKey)) {
      this.inMemoryAttempts.set(userTestKey, []);
    }
    this.inMemoryAttempts.get(userTestKey).unshift(attempt);

    // If Firestore is available, persist the attempt asynchronously
    if (isFirebaseInitialized && db) {
      try {
        await db.collection('aptitudeTestAttempts').add(attempt);
      } catch (err) {
        logger.warn({ err }, '[AptitudeService] Firestore attempt save warning (saved in-memory)');
      }
    }

    return attempt;
  }

  /**
   * Get past attempts for a user and test (Unlimited retakes support)
   */
  async getUserAttempts(userId, testId) {
    const userTestKey = `${userId}:${testId}`;
    const attempts = this.inMemoryAttempts.get(userTestKey) || [];

    const bestScore = attempts.length > 0 ? Math.max(...attempts.map((a) => a.score)) : null;
    const latestAttempt = attempts[0] || null;

    return {
      testId,
      totalAttempts: attempts.length,
      bestScore,
      latestAttempt,
      attempts: attempts.slice(0, 10), // return last 10 attempts
    };
  }
}

export const aptitudeService = new AptitudeService();
