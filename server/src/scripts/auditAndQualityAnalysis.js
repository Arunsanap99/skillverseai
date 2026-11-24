import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { COMPANY_BLUEPRINTS, INTERVIEW_QUESTIONS_BANK, CODING_PROBLEMS_BANK } from '../data/interviewKnowledgeBase.js';
import { TARGET_REPOSITORIES } from '../services/repoIngestion.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const CLIENT_DATA_DIR = path.resolve(__dirname, '../../../client/src/data');

const INGEST_DATASET_PATH = path.join(DATA_DIR, 'interview_dataset.json');
const LEETCODE_PATH = path.join(DATA_DIR, 'leetcode_problems.json');

function normalizeText(text) {
  if (!text) return '';
  return text.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

export function runComprehensiveAudit() {
  console.log('================================================================');
  console.log('   SKILLVERSE AI — PHASE 1 AUDIT & PHASE 2 QUALITY ANALYSIS    ');
  console.log('================================================================\n');

  // Load datasets
  const ingestDataset = fs.existsSync(INGEST_DATASET_PATH) 
    ? JSON.parse(fs.readFileSync(INGEST_DATASET_PATH, 'utf-8'))
    : { questions: [], repositories: [] };
  
  const leetcodeDataset = fs.existsSync(LEETCODE_PATH)
    ? JSON.parse(fs.readFileSync(LEETCODE_PATH, 'utf-8'))
    : [];

  const rawQuestions = ingestDataset.questions || [];
  const kbQuestions = INTERVIEW_QUESTIONS_BANK || [];
  const kbCodingProblems = CODING_PROBLEMS_BANK || [];
  const companyBlueprints = COMPANY_BLUEPRINTS || {};

  console.log(`[DATASET INVENTORY]`);
  console.log(`- Ingested Repository Questions (interview_dataset.json): ${rawQuestions.length}`);
  console.log(`- Curated Knowledge Base Questions (interviewKnowledgeBase.js): ${kbQuestions.length}`);
  console.log(`- Curated Coding Challenges (interviewKnowledgeBase.js): ${kbCodingProblems.length}`);
  console.log(`- LeetCode Curated Company Bank (leetcode_problems.json): ${leetcodeDataset.length}`);
  console.log(`- Company Blueprints: ${Object.keys(companyBlueprints).length}`);
  console.log(`- Processed Open-Source Repositories: ${ingestDataset.repositories?.length || TARGET_REPOSITORIES.length}`);

  // Combine questions for auditing
  const allAuditedQuestions = [];

  // Track unique hashes
  const seenHashes = new Map();
  const duplicateRecords = [];
  const exactDuplicates = [];
  const semanticDuplicates = [];

  // Metrics
  const auditMetrics = {
    totalRecords: 0,
    totalUniqueQuestions: 0,
    duplicatesCount: 0,
    missingAnswers: 0,
    incompleteAnswers: 0,
    invalidQuestionFormats: 0,
    missingCategories: 0,
    missingTopics: 0,
    missingCompanies: 0,
    missingDifficulty: 0,
    inconsistentMetadata: 0,
    brokenSourceReferences: 0,
    unverifiedCompanyQuestions: 0,
    lowQualityRecords: 0,
  };

  const qualityBuckets = {
    'Excellent quality': [],
    'Good quality': [],
    'Needs improvement': [],
    'Incomplete': [],
    'Duplicate': [],
    'Incorrect': [],
    'Unverified': [],
    'Unsuitable for training': [],
  };

  // Helper to evaluate quality score
  function evaluateQuestion(q, sourceCollection) {
    auditMetrics.totalRecords++;

    const text = q.question || q.title || '';
    const answer = q.modelAnswer || q.answer || '';
    const explanation = q.explanation || '';
    const category = q.category || (q.topics && q.topics[0]) || '';
    const topic = q.topic || (q.topics && q.topics.slice(1).join(', ')) || '';
    const difficulty = q.difficulty || '';
    const companies = q.companies || [];
    const expectedPoints = q.expectedPoints || [];
    const sourceRepo = q.sourceRepo || q.source || '';
    const isVerified = q.isVerifiedSource === true || sourceRepo.includes('http') || sourceRepo.includes('yangshun') || sourceRepo.includes('h5bp');

    let issues = [];
    let score = 100;

    // Format validation
    if (!text || text.length < 10) {
      issues.push('Invalid question string (too short or empty)');
      auditMetrics.invalidQuestionFormats++;
      score -= 40;
    }

    // Answer validation
    if (!answer) {
      issues.push('Missing model answer');
      auditMetrics.missingAnswers++;
      score -= 35;
    } else if (answer.length < 50) {
      issues.push('Incomplete / brief answer (< 50 chars)');
      auditMetrics.incompleteAnswers++;
      score -= 15;
    }

    // Category / Topic
    if (!category) {
      issues.push('Missing category');
      auditMetrics.missingCategories++;
      score -= 15;
    }
    if (!topic) {
      issues.push('Missing topic/subtopic');
      auditMetrics.missingTopics++;
      score -= 10;
    }

    // Difficulty
    if (!difficulty || !['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      issues.push('Missing or non-standard difficulty level');
      auditMetrics.missingDifficulty++;
      score -= 10;
    }

    // Company attribution
    if (!companies || companies.length === 0) {
      issues.push('Missing company attribution');
      auditMetrics.missingCompanies++;
      score -= 10;
    }

    // Source validation
    if (!sourceRepo) {
      issues.push('Missing source reference');
      auditMetrics.brokenSourceReferences++;
      score -= 15;
    } else if (!isVerified) {
      issues.push('Unverified company attribution / unverified source');
      auditMetrics.unverifiedCompanyQuestions++;
      score -= 10;
    }

    // Expected Points
    if (!expectedPoints || expectedPoints.length === 0) {
      issues.push('Missing expected answer evaluation rubric points');
      auditMetrics.inconsistentMetadata++;
      score -= 15;
    }

    // Check duplicate
    const normalized = normalizeText(text);
    let isDup = false;
    if (seenHashes.has(normalized)) {
      isDup = true;
      const originalId = seenHashes.get(normalized);
      issues.push(`Duplicate of ${originalId}`);
      duplicateRecords.push({ id: q.id, originalId, question: text });
      exactDuplicates.push(q.id);
      auditMetrics.duplicatesCount++;
      score -= 40;
    } else {
      seenHashes.set(normalized, q.id);
    }

    // Bound score 0-100
    score = Math.max(0, Math.min(100, score));

    // Quality classification
    let qualityClass = 'Unsuitable for training';
    if (isDup) {
      qualityClass = 'Duplicate';
    } else if (!answer || !text) {
      qualityClass = 'Incomplete';
    } else if (!isVerified && companies.length > 0 && score < 60) {
      qualityClass = 'Unverified';
    } else if (score >= 90) {
      qualityClass = 'Excellent quality';
    } else if (score >= 75) {
      qualityClass = 'Good quality';
    } else if (score >= 50) {
      qualityClass = 'Needs improvement';
    } else {
      qualityClass = 'Unsuitable for training';
      auditMetrics.lowQualityRecords++;
    }

    const auditedRecord = {
      id: q.id,
      sourceCollection,
      question: text,
      answerLength: answer.length,
      category,
      topic,
      difficulty,
      companiesCount: companies.length,
      companies,
      hasRubric: expectedPoints.length > 0,
      rubricPointsCount: expectedPoints.length,
      isVerifiedSource: isVerified,
      qualityScore: score,
      qualityClass,
      issues,
    };

    qualityBuckets[qualityClass].push(auditedRecord);
    allAuditedQuestions.push(auditedRecord);
  }

  // Audit Ingested Questions
  rawQuestions.forEach(q => evaluateQuestion(q, 'interview_dataset.json'));

  // Audit KB Curated Questions
  kbQuestions.forEach(q => evaluateQuestion(q, 'interviewKnowledgeBase.js:INTERVIEW_QUESTIONS_BANK'));

  // Audit KB Coding Problems
  kbCodingProblems.forEach(p => {
    evaluateQuestion({
      id: p.id,
      question: `${p.title}: ${p.description}`,
      modelAnswer: p.starterCode?.javascript || '',
      category: 'DSA',
      topic: p.pattern || p.title,
      difficulty: p.difficulty,
      companies: p.companies || [],
      expectedPoints: p.testCases?.map(tc => `Input: ${tc.input} => Expected: ${tc.expected}`) || [],
      sourceRepo: 'LeetCode / Handcrafted',
      isVerifiedSource: true
    }, 'interviewKnowledgeBase.js:CODING_PROBLEMS_BANK');
  });

  // Calculate unique count
  auditMetrics.totalUniqueQuestions = seenHashes.size;

  // Print Summary Results
  console.log('\n================================================================');
  console.log('                 PHASE 1: AUDIT SUMMARY METRICS                 ');
  console.log('================================================================');
  console.log(`Total Records Audited:                  ${auditMetrics.totalRecords}`);
  console.log(`Total Unique Questions:                 ${auditMetrics.totalUniqueQuestions}`);
  console.log(`Duplicate Records:                      ${auditMetrics.duplicatesCount}`);
  console.log(`Missing Answers:                        ${auditMetrics.missingAnswers}`);
  console.log(`Incomplete / Brief Answers:             ${auditMetrics.incompleteAnswers}`);
  console.log(`Invalid Question Formats:               ${auditMetrics.invalidQuestionFormats}`);
  console.log(`Missing Categories:                     ${auditMetrics.missingCategories}`);
  console.log(`Missing Topics / Subtopics:             ${auditMetrics.missingTopics}`);
  console.log(`Missing Company Information:            ${auditMetrics.missingCompanies}`);
  console.log(`Missing / Non-standard Difficulty:      ${auditMetrics.missingDifficulty}`);
  console.log(`Inconsistent Metadata (Rubrics):        ${auditMetrics.inconsistentMetadata}`);
  console.log(`Broken / Missing Source References:     ${auditMetrics.brokenSourceReferences}`);
  console.log(`Unverified Company Attributions:        ${auditMetrics.unverifiedCompanyQuestions}`);
  console.log(`Low-Quality / Irrelevant Records:       ${auditMetrics.lowQualityRecords}`);

  console.log('\n================================================================');
  console.log('            PHASE 2: DATA QUALITY CLASSIFICATION                ');
  console.log('================================================================');
  for (const [cls, list] of Object.entries(qualityBuckets)) {
    const pct = ((list.length / auditMetrics.totalRecords) * 100).toFixed(1);
    console.log(`- ${cls.padEnd(25)}: ${list.length.toString().padStart(4)} (${pct}%)`);
  }

  // Save detailed audit report
  const auditReport = {
    generatedAt: new Date().toISOString(),
    auditMetrics,
    qualityBreakdown: {
      excellent: qualityBuckets['Excellent quality'].length,
      good: qualityBuckets['Good quality'].length,
      needsImprovement: qualityBuckets['Needs improvement'].length,
      incomplete: qualityBuckets['Incomplete'].length,
      duplicate: qualityBuckets['Duplicate'].length,
      incorrect: qualityBuckets['Incorrect'].length,
      unverified: qualityBuckets['Unverified'].length,
      unsuitable: qualityBuckets['Unsuitable for training'].length,
    },
    duplicateRecords,
    qualityBuckets,
    allAuditedQuestions,
  };

  const reportPath = path.join(DATA_DIR, 'audit_and_quality_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(auditReport, null, 2));
  console.log(`\n✓ Audit report saved to: ${reportPath}`);

  return auditReport;
}

runComprehensiveAudit();

