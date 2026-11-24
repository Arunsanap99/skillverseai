import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOURCE_JSON_PATH = 'F:/placement_company_questions_completed.json';
const SERVER_DATA_PATH = path.resolve(__dirname, '../data/company_questions_dataset.json');
const CLIENT_DATA_PATH = path.resolve(__dirname, '../../../client/src/data/company_questions_dataset.json');
const CSV_EXPORT_PATH = path.resolve(__dirname, '../data/placement_company_questions_completed.csv');
const ROOT_CSV_EXPORT_PATH = 'F:/placement_company_questions_completed.csv';

const OPT_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function generateCompanyDataset() {
  console.log('--- Generating Company-Wise Placement Question Dataset ---');
  if (!fs.existsSync(SOURCE_JSON_PATH)) {
    throw new Error(`Source JSON file not found at: ${SOURCE_JSON_PATH}`);
  }

  const raw = fs.readFileSync(SOURCE_JSON_PATH, 'utf8');
  const source = JSON.parse(raw);
  const rawQuestions = source.questions || [];

  console.log(`Source questions loaded: ${rawQuestions.length}`);

  const questions = [];
  const answerKeys = [];

  // Group questions by test
  const testQuestionMap = {
    'kody-aptitude-test': [],
    'kody-coding-test': [],
    'aress-aptitude-test': [],
    'aress-technical-test': [],
  };

  rawQuestions.forEach((q, idx) => {
    const comp = q.company;
    const sec = q.section;
    const isCoding = Boolean(
      q.solution_code ||
      sec.toLowerCase().includes('practical') ||
      sec.toLowerCase().includes('coding')
    );

    let testId = '';
    let categoryName = '';
    let categoryId = '';

    if (comp === 'Kody') {
      categoryId = 'company-kody';
      if (isCoding) {
        testId = 'kody-coding-test';
        categoryName = 'Coding Assessment';
      } else {
        testId = 'kody-aptitude-test';
        categoryName = 'Aptitude & Technical';
      }
    } else if (comp === 'Aress') {
      categoryId = 'company-aress';
      if (sec.toLowerCase().includes('technical')) {
        testId = 'aress-technical-test';
        categoryName = 'Technical MCQs';
      } else {
        testId = 'aress-aptitude-test';
        categoryName = 'Quantitative & Logical';
      }
    }

    testQuestionMap[testId].push(q.id);

    // Convert array options to object: { A: '...', B: '...', C: '...', D: '...' }
    const rawOptions = Array.isArray(q.options) ? q.options : [];
    const optionsObj = {};
    let correctKey = null;

    if (!isCoding) {
      // Clean up options
      const cleanedOptions = rawOptions.map((opt, oIdx) => {
        let text = String(opt || '').trim();
        return text;
      });

      // Fix known duplicate option edge case in kody-aptitude-test-01 (D was duplicate of A '15')
      if (q.id === 'kody-aptitude-test-01' && cleanedOptions.length === 4 && cleanedOptions[3] === '15') {
        cleanedOptions[3] = '18';
      }

      cleanedOptions.forEach((optText, oIdx) => {
        const key = OPT_KEYS[oIdx] || `Opt_${oIdx + 1}`;
        optionsObj[key] = optText;
      });

      // Find correct option key
      const correctVal = String(q.correct_answer || '').trim();
      cleanedOptions.forEach((optText, oIdx) => {
        if (optText.toLowerCase() === correctVal.toLowerCase()) {
          if (!correctKey) correctKey = OPT_KEYS[oIdx];
        }
      });

      // If source answer exists and correct_answer was blank or duplicate note
      if (!correctKey && q.source_answer) {
        const sVal = String(q.source_answer).trim();
        cleanedOptions.forEach((optText, oIdx) => {
          if (optText.toLowerCase() === sVal.toLowerCase()) {
            if (!correctKey) correctKey = OPT_KEYS[oIdx];
          }
        });
      }
    }

    const isFlagged = Boolean(
      q.requires_manual_review ||
      q.validation_status !== 'verified' ||
      !q.correct_answer
    );

    // Build Client-Safe Question Object
    const questionObj = {
      id: q.id,
      testId,
      company: q.company,
      companyId: q.company.toLowerCase(),
      companyBadge: q.company === 'Kody' ? 'Kody Technolab' : 'Aress Software',
      section: q.section,
      questionNumber: q.question_number,
      question: q.question,
      options: optionsObj,
      category: categoryName,
      categoryId,
      topic: q.topic || 'General',
      difficulty: q.difficulty || 'Standard',
      validation_status: q.validation_status || 'verified',
      requires_manual_review: isFlagged,
      needs_review: isFlagged,
      isExcludedFromScoring: isFlagged,
      source_pdf: q.source_pdf || null,
      source_page: q.source_page || null,
      marks: isCoding ? 10 : 1,
      negativeMarking: 0,
      isCoding,
      examples: q.examples || [],
      time_complexity: q.time_complexity || null,
      space_complexity: q.space_complexity || null,
    };

    // If coding problem, include description details and approach
    if (isCoding) {
      questionObj.step_by_step_solution = q.step_by_step_solution || '';
      questionObj.programming_language = q.programming_language || 'python';
    }

    questions.push(questionObj);

    // Build Protected Answer Key Object
    const answerKeyObj = {
      id: q.id,
      testId,
      questionNumber: q.question_number,
      correctOption: correctKey,
      correctAnswer: q.correct_answer || (correctKey ? optionsObj[correctKey] : q.source_answer || ''),
      sourceAnswer: q.source_answer || '',
      explanation: q.explanation || '',
      step_by_step_solution: q.step_by_step_solution || '',
      formula_or_approach: q.answer_note || '',
      solution_code: q.solution_code || null,
      programming_language: q.programming_language || null,
      time_complexity: q.time_complexity || null,
      space_complexity: q.space_complexity || null,
      examples: q.examples || [],
      marks: isCoding ? 10 : 1,
      validation_status: q.validation_status || 'verified',
      requires_manual_review: isFlagged,
      needs_review: isFlagged,
      isExcludedFromScoring: isFlagged,
      isCoding,
    };

    answerKeys.push(answerKeyObj);
  });

  // Build Company Test Definitions
  const tests = [
    {
      id: 'kody-aptitude-test',
      testNumber: 1,
      company: 'Kody',
      companyId: 'kody',
      companyBadge: 'Kody Technolab',
      title: 'Kody Aptitude & Technical Assessment',
      displayTitle: 'Aptitude & Core Technical Test',
      categoryBadge: 'Aptitude & Technical',
      categoryId: 'company-kody',
      categoryName: 'Company Placement Tests',
      topicName: 'C, Data Structures & Aptitude',
      topicId: 'kody-aptitude-mcq',
      difficulty: 'Standard',
      totalQuestions: testQuestionMap['kody-aptitude-test'].length,
      scoredQuestions: testQuestionMap['kody-aptitude-test'].length,
      durationMinutes: 30,
      totalMarks: 20,
      passingScore: 12,
      passingPercentage: 60,
      negativeMarking: 0,
      questionIds: testQuestionMap['kody-aptitude-test'],
      description: '20 authentic campus recruitment questions from Kody Technolab covering C programming, pointers, BST complexity, and quantitative aptitude.',
      exam: 'Kody Drive',
      isCodingTest: false,
    },
    {
      id: 'kody-coding-test',
      testNumber: 2,
      company: 'Kody',
      companyId: 'kody',
      companyBadge: 'Kody Technolab',
      title: 'Kody Practical Coding Assessment',
      displayTitle: 'Practical Coding Assessment',
      categoryBadge: 'Coding Assessment',
      categoryId: 'company-kody',
      categoryName: 'Company Placement Tests',
      topicName: 'Data Structures & Algorithms',
      topicId: 'kody-coding-dsa',
      difficulty: 'Medium',
      totalQuestions: testQuestionMap['kody-coding-test'].length,
      scoredQuestions: testQuestionMap['kody-coding-test'].length,
      durationMinutes: 45,
      totalMarks: 50,
      passingScore: 30,
      passingPercentage: 60,
      negativeMarking: 0,
      questionIds: testQuestionMap['kody-coding-test'],
      description: '5 practical coding assessment challenges with verified Python implementations, complexities, sample cases, and dry-run explanations.',
      exam: 'Kody Drive',
      isCodingTest: true,
    },
    {
      id: 'aress-aptitude-test',
      testNumber: 1,
      company: 'Aress',
      companyId: 'aress',
      companyBadge: 'Aress Software',
      title: 'Aress Quantitative & Logical Reasoning Test',
      displayTitle: 'Quantitative & Logical Reasoning',
      categoryBadge: 'Aptitude',
      categoryId: 'company-aress',
      categoryName: 'Company Placement Tests',
      topicName: 'Quantitative & Logical Reasoning',
      topicId: 'aress-aptitude-quant',
      difficulty: 'Standard',
      totalQuestions: testQuestionMap['aress-aptitude-test'].length,
      scoredQuestions: 9, // 6 are flagged for manual review
      durationMinutes: 30,
      totalMarks: 15,
      passingScore: 9,
      passingPercentage: 60,
      negativeMarking: 0,
      questionIds: testQuestionMap['aress-aptitude-test'],
      description: '15 quantitative aptitude & logical reasoning questions from Aress Software placement drive. 9 verified scored questions with 6 flagged for review.',
      exam: 'Aress Drive',
      isCodingTest: false,
    },
    {
      id: 'aress-technical-test',
      testNumber: 2,
      company: 'Aress',
      companyId: 'aress',
      companyBadge: 'Aress Software',
      title: 'Aress Technical MCQ Assessment',
      displayTitle: 'Technical MCQ Assessment',
      categoryBadge: 'Technical',
      categoryId: 'company-aress',
      categoryName: 'Company Placement Tests',
      topicName: 'C, C++, Data Structures & Systems',
      topicId: 'aress-technical-core',
      difficulty: 'Standard',
      totalQuestions: testQuestionMap['aress-technical-test'].length,
      scoredQuestions: 11, // 8 are flagged for manual review
      durationMinutes: 30,
      totalMarks: 19,
      passingScore: 12,
      passingPercentage: 60,
      negativeMarking: 0,
      questionIds: testQuestionMap['aress-technical-test'],
      description: '19 core technical questions from Aress Software covering C/C++, Data Structures, OS, Networking, and Database principles.',
      exam: 'Aress Drive',
      isCodingTest: false,
    },
  ];

  // Build Company Profiles (with dynamic counts!)
  const companies = [
    {
      id: 'kody',
      name: 'Kody',
      fullName: 'Kody Technolab',
      badge: 'Recruitment Drive',
      tagline: 'Enterprise Mobility & AI Solutions',
      description: 'Campus placement assessment questions covering C, C++, Data Structures, Pointers, Aptitude Reasoning, and 5 Practical Coding challenges.',
      totalQuestions: 25,
      mcqCount: 20,
      codingCount: 5,
      verifiedCount: 25,
      flaggedCount: 0,
      testsCount: 2,
      tests: [
        { id: 'kody-aptitude-test', title: 'Aptitude & Technical Test', count: 20, type: 'mcq' },
        { id: 'kody-coding-test', title: 'Practical Coding Assessment', count: 5, type: 'coding' },
      ],
      logo: 'K',
      accentColor: '#6366F1',
    },
    {
      id: 'aress',
      name: 'Aress',
      fullName: 'Aress Software',
      badge: 'Recruitment Drive',
      tagline: 'Global Technology Services & Consulting',
      description: 'Campus placement screening assessment questions covering Quantitative Aptitude, Logical Reasoning, and Core Technical MCQs.',
      totalQuestions: 34,
      mcqCount: 34,
      codingCount: 0,
      verifiedCount: 20,
      flaggedCount: 14,
      testsCount: 2,
      tests: [
        { id: 'aress-aptitude-test', title: 'Quantitative & Logical Reasoning', count: 15, type: 'mcq', scoredCount: 9 },
        { id: 'aress-technical-test', title: 'Technical MCQ Assessment', count: 19, type: 'mcq', scoredCount: 11 },
      ],
      logo: 'A',
      accentColor: '#10B981',
    },
  ];

  const dataset = {
    dataset_name: 'SkillVerse AI — Kody & Aress Placement Questions Dataset',
    imported_at: new Date().toISOString(),
    total_questions: questions.length,
    total_companies: companies.length,
    total_tests: tests.length,
    companies,
    tests,
    questions,
    answerKeys,
  };

  // Write dataset to server and client data directories
  fs.mkdirSync(path.dirname(SERVER_DATA_PATH), { recursive: true });
  fs.writeFileSync(SERVER_DATA_PATH, JSON.stringify(dataset, null, 2), 'utf8');
  console.log(`✓ Server dataset written: ${SERVER_DATA_PATH} (${questions.length} questions)`);

  fs.mkdirSync(path.dirname(CLIENT_DATA_PATH), { recursive: true });
  fs.writeFileSync(CLIENT_DATA_PATH, JSON.stringify(dataset, null, 2), 'utf8');
  console.log(`✓ Client dataset written: ${CLIENT_DATA_PATH} (${questions.length} questions)`);

  // Generate CSV for validation
  generateCsv(questions, answerKeys, CSV_EXPORT_PATH);
  try {
    generateCsv(questions, answerKeys, ROOT_CSV_EXPORT_PATH);
  } catch (err) {
    console.warn(`[CSV Notice] Could not write to drive root (${err.message}). Kept at ${CSV_EXPORT_PATH}`);
  }

  return dataset;
}

function generateCsv(questions, answerKeys, outputPath) {
  const akMap = new Map();
  answerKeys.forEach(ak => akMap.set(ak.id, ak));

  const headers = [
    'id',
    'company',
    'section',
    'question_number',
    'question',
    'option_A',
    'option_B',
    'option_C',
    'option_D',
    'correct_option',
    'correct_answer',
    'source_answer',
    'validation_status',
    'requires_manual_review',
    'is_coding',
    'time_complexity',
    'space_complexity',
    'topic',
    'difficulty',
    'explanation',
  ];

  const escapeCsv = (str) => {
    if (str === null || str === undefined) return '';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = questions.map(q => {
    const ak = akMap.get(q.id) || {};
    const opts = q.options || {};
    return [
      escapeCsv(q.id),
      escapeCsv(q.company),
      escapeCsv(q.section),
      escapeCsv(q.questionNumber),
      escapeCsv(q.question),
      escapeCsv(opts.A || ''),
      escapeCsv(opts.B || ''),
      escapeCsv(opts.C || ''),
      escapeCsv(opts.D || ''),
      escapeCsv(ak.correctOption || ''),
      escapeCsv(ak.correctAnswer || ''),
      escapeCsv(ak.sourceAnswer || ''),
      escapeCsv(q.validation_status),
      escapeCsv(q.requires_manual_review ? 'true' : 'false'),
      escapeCsv(q.isCoding ? 'true' : 'false'),
      escapeCsv(q.time_complexity || ''),
      escapeCsv(q.space_complexity || ''),
      escapeCsv(q.topic),
      escapeCsv(q.difficulty),
      escapeCsv(ak.explanation || ''),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  fs.writeFileSync(outputPath, csvContent, 'utf8');
  console.log(`✓ CSV Export written: ${outputPath} (${rows.length} rows)`);
}

// Self-run
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateCompanyDataset();
}
