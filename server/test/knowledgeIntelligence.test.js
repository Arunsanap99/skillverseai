import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { geminiRAGService } from '../src/services/geminiRAG.service.js';
import { ALL_DOMAINS } from '../src/scripts/generateCleanedKnowledgeBase.js';
import { UNIVERSAL_ROLE_REGISTRY, getRoleSpecification } from '../src/data/roleRegistry.js';
import { studentQuestionHistoryService } from '../src/services/studentQuestionHistory.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../src/data');

const CLEANED_KB_PATH = path.join(DATA_DIR, 'cleaned_interview_knowledge_base.json');
const TRAIN_JSONL_PATH = path.join(DATA_DIR, 'gemini_finetune_train.jsonl');
const VAL_JSONL_PATH = path.join(DATA_DIR, 'gemini_finetune_val.jsonl');

test('Phase 2 & 3: Verify Universal Technology Role Knowledge Registry', () => {
  const roles = Object.values(UNIVERSAL_ROLE_REGISTRY);
  assert.ok(roles.length >= 20, `Expected at least 20 canonical technology roles, found ${roles.length}`);

  const expectedKeyRoles = [
    'software-engineer', 'java-developer', 'python-developer',
    'frontend-developer', 'backend-developer', 'full-stack-developer',
    'ai-engineer', 'data-engineer', 'devops-engineer', 'cloud-engineer'
  ];

  expectedKeyRoles.forEach(key => {
    const role = UNIVERSAL_ROLE_REGISTRY[key];
    assert.ok(role, `Role "${key}" must be defined in Universal Role Registry`);
    assert.ok(role.name, `Role "${key}" must have a name`);
    assert.ok(role.sector, `Role "${key}" must belong to a technical sector`);
    assert.ok(Array.isArray(role.topics) && role.topics.length >= 5, `Role "${key}" must have topics`);
  });

  // Verify getRoleSpecification helper
  const javaSpec = getRoleSpecification('java-developer');
  assert.equal(javaSpec.name, 'Java Developer');
});

test('Phase 4: Verify 22-Domain Coverage in Master Knowledge Base', () => {
  assert.ok(fs.existsSync(CLEANED_KB_PATH), 'Cleaned knowledge base must exist');
  const data = JSON.parse(fs.readFileSync(CLEANED_KB_PATH, 'utf-8'));
  
  assert.equal(typeof data.totalQuestions, 'number');
  assert.ok(data.totalQuestions >= 150, `Expected at least 150 questions, found ${data.totalQuestions}`);

  const presentCategories = new Set(data.questions.map(q => q.category));
  
  ALL_DOMAINS.forEach(domain => {
    assert.ok(
      presentCategories.has(domain),
      `Domain "${domain}" must be present in Master Knowledge Base`
    );
  });
});

test('Phase 5 & 6: Verify Student Question History & Semantic Anti-Repetition Engine', () => {
  const testStudentId = `test_student_${Date.now()}`;
  const q1Text = 'How does the JavaScript Event Loop coordinate the Call Stack and Microtask Queue?';
  const q2Text = 'Explain how the JS Event Loop processes microtasks and macrotasks on the stack.'; // Semantically similar
  const q3Text = 'What is the internal architecture of ConcurrentHashMap in Java 8?'; // Completely different

  // 1. Initially, q1 is unseen
  const initialCheck = studentQuestionHistoryService.isQuestionDuplicateOrSimilar(testStudentId, q1Text);
  assert.equal(initialCheck.isDuplicate, false, 'q1 should initially be unseen');

  // 2. Record q1 asked
  studentQuestionHistoryService.recordQuestionAsked({
    studentId: testStudentId,
    sessionId: 'session_1',
    questionId: 'q_js_001',
    questionText: q1Text,
    technology: 'JavaScript',
    jobRole: 'Frontend Developer',
    topic: 'Event Loop',
    difficulty: 'Medium',
    category: 'Technical',
    score: 85
  });

  // 3. Exact match check
  const exactCheck = studentQuestionHistoryService.isQuestionDuplicateOrSimilar(testStudentId, q1Text);
  assert.equal(exactCheck.isDuplicate, true, 'Exact match must be flagged as duplicate');

  // 4. Semantic similarity check
  const semanticCheck = studentQuestionHistoryService.isQuestionDuplicateOrSimilar(testStudentId, q2Text);
  assert.equal(semanticCheck.isDuplicate, true, 'Semantically similar question must be flagged');

  // 5. Distinct question check
  const distinctCheck = studentQuestionHistoryService.isQuestionDuplicateOrSimilar(testStudentId, q3Text);
  assert.equal(distinctCheck.isDuplicate, false, 'Unrelated Java question must NOT be flagged');

  // 6. Test filterUnseenQuestions
  const candidates = [
    { question: q1Text, topic: 'Event Loop' },
    { question: q2Text, topic: 'Event Loop' },
    { question: q3Text, topic: 'Java Concurrency' }
  ];
  const filtered = studentQuestionHistoryService.filterUnseenQuestions(testStudentId, candidates);
  assert.equal(filtered.length, 1, 'Only the unseen question should pass');
  assert.equal(filtered[0].question, q3Text);

  // 7. Verify learning profile
  const profile = studentQuestionHistoryService.getStudentLearningProfile(testStudentId);
  assert.equal(profile.studentId, testStudentId);
  assert.ok(profile.totalQuestionsAttempted >= 1);
});

test('Phase 6: Verify Gemini SFT JSONL Training & Validation Datasets', () => {
  assert.ok(fs.existsSync(TRAIN_JSONL_PATH), 'Training JSONL must exist');
  assert.ok(fs.existsSync(VAL_JSONL_PATH), 'Validation JSONL must exist');

  const trainLines = fs.readFileSync(TRAIN_JSONL_PATH, 'utf-8').trim().split('\n');
  const valLines = fs.readFileSync(VAL_JSONL_PATH, 'utf-8').trim().split('\n');

  assert.ok(trainLines.length >= 200, `Expected at least 200 train conversations, found ${trainLines.length}`);
  assert.ok(valLines.length >= 50, `Expected at least 50 val conversations, found ${valLines.length}`);

  // Validate JSON schema of first 10 lines
  trainLines.slice(0, 10).forEach((line, idx) => {
    const parsed = JSON.parse(line);
    assert.ok(Array.isArray(parsed.contents), `Train line ${idx} must contain contents array`);
    assert.equal(parsed.contents[0].role, 'user', 'First turn must be user');
    assert.equal(parsed.contents[1].role, 'model', 'Second turn must be model');
    assert.ok(parsed.contents[0].parts[0].text.length > 10, 'User part text must not be empty');
    assert.ok(parsed.contents[1].parts[0].text.length > 20, 'Model part text must not be empty');
  });
});

test('Phase 6 & 7: Verify Role-Based Gemini RAG Taxonomic Retrieval', () => {
  geminiRAGService.loadKnowledgeBase();

  // Test retrieval by role & technology
  const javaResults = geminiRAGService.retrieveContext({ role: 'java-developer', technology: 'Java', limit: 3 });
  assert.ok(javaResults.length > 0, 'Must retrieve questions for Java Developer');

  // Test retrieval by category
  const sysDesignResults = geminiRAGService.retrieveContext({ category: 'System Design', limit: 2 });
  assert.ok(sysDesignResults.length > 0, 'Must retrieve questions for System Design');
  assert.ok(
    sysDesignResults.some(q => q.category.includes('System Design')),
    'Retrieved results must match category'
  );
});

test('Phase 7: Verify Dynamic Adaptive Follow-up Generation Fallback', async () => {
  const followUp = await geminiRAGService.generateAdaptiveFollowUp({
    question: 'How do you detect a cycle in a linked list?',
    candidateAnswer: 'I use two pointers moving at different speeds.',
    role: 'software-engineer',
    technology: 'DSA',
    rubricPoints: ['Floyd algorithm', 'O(1) space', 'Loop entrance detection']
  });

  assert.ok(followUp.followUpQuestion, 'Must generate a follow-up question');
  assert.equal(typeof followUp.followUpQuestion, 'string');
});

test('Phase 8 & 10: Verify Multi-Metric Role-Based Non-Biased Interview Evaluation', async () => {
  const evalResult = await geminiRAGService.evaluateInterviewSession({
    sessionConfig: {
      role: 'java-developer',
      technology: 'Java',
      experienceLevel: 'Intermediate',
      interviewType: 'Technical'
    },
    transcript: [
      { speaker: 'Interviewer', text: 'Explain the internal architecture of ConcurrentHashMap.' },
      { speaker: 'Candidate', text: 'In Java 8, it uses CAS operations and bucket-level synchronized locks with treeification after 8 elements.' }
    ],
    codingSubmissions: []
  });

  assert.ok(evalResult.overallScore >= 0 && evalResult.overallScore <= 100, 'Score must be between 0 and 100');
  assert.ok(['Strong Hire', 'Hire', 'Lean Hire', 'Re-evaluate'].includes(evalResult.hiringVerdict), 'Verdict must be valid');
  assert.ok(evalResult.competencies, 'Must evaluate competencies');
  
  const expectedCompetencies = [
    'technicalKnowledge',
    'problemSolving',
    'dsaKnowledge',
    'systemDesign',
    'communicationClarity',
    'answerRelevance',
    'behavioralResponses',
    'codingAccuracy',
    'timeManagement'
  ];

  expectedCompetencies.forEach(comp => {
    assert.ok(
      evalResult.competencies[comp] !== undefined,
      `Competency ${comp} must be scored in evaluation`
    );
  });
});

test('Phase 11: Verify Real-Time Multi-Role Dynamic Generation & Zero-Repetition for Same Student', async () => {
  const testStudent = `student_anti_repeat_${Date.now()}`;

  // 1. First Java Developer session: requested 3 questions
  const session1 = await geminiRAGService.generateDynamicQuestions({
    role: 'java-developer',
    technology: 'Java',
    experienceLevel: 'Senior',
    interviewType: 'Technical',
    difficulty: 'Hard',
    studentId: testStudent,
    count: 3
  });

  assert.ok(Array.isArray(session1.questions), 'Session 1 must return questions array');
  assert.equal(session1.questions.length, 3, 'Session 1 must return exactly 3 questions');

  // Record questions as asked to testStudent in permanent history
  session1.questions.forEach((q, i) => {
    studentQuestionHistoryService.recordQuestionAsked({
      studentId: testStudent,
      sessionId: 'session_java_1',
      questionId: `q_s1_${i}`,
      questionText: q.question,
      technology: 'Java',
      jobRole: 'Java Developer',
      topic: q.topic,
      difficulty: 'Hard',
      category: 'Technical'
    });
  });

  // 2. Second Java Developer session for the SAME student: requested 3 questions
  const session2 = await geminiRAGService.generateDynamicQuestions({
    role: 'java-developer',
    technology: 'Java',
    experienceLevel: 'Senior',
    interviewType: 'Technical',
    difficulty: 'Hard',
    studentId: testStudent,
    count: 3
  });

  assert.ok(Array.isArray(session2.questions), 'Session 2 must return questions array');
  assert.equal(session2.questions.length, 3, 'Session 2 must return exactly 3 questions');

  // Verify that NONE of the questions in session 2 repeat or are semantically duplicate of session 1
  const session1Texts = session1.questions.map(q => q.question.toLowerCase().trim());
  session2.questions.forEach(q2 => {
    const text2 = q2.question.toLowerCase().trim();
    assert.ok(
      !session1Texts.includes(text2),
      `Question in Session 2 must NOT be an exact repeat of Session 1: "${q2.question}"`
    );

    // Deep semantic duplicate check
    const dupCheck = studentQuestionHistoryService.isQuestionDuplicateOrSimilar(testStudent, q2.question);
    assert.equal(
      dupCheck.isDuplicate,
      false,
      `Session 2 question must be completely fresh for this student: "${q2.question}"`
    );
  });

  // 3. Test non-dummy question generation for diverse roles (Python, DevOps, AI Engineer)
  const pythonSession = await geminiRAGService.generateDynamicQuestions({
    role: 'python-developer',
    technology: 'Python',
    experienceLevel: 'Mid-Level',
    interviewType: 'Technical',
    difficulty: 'Medium',
    studentId: testStudent,
    count: 3
  });
  assert.equal(pythonSession.questions.length, 3, 'Python developer must generate 3 valid questions');
  assert.ok(
    pythonSession.questions.some((q) =>
      /python|numpy|pandas|flask|fastapi|django|gil|cpython|asyncio|pip|pytest|virtualenv|deep learning|machine learning|tensorflow|scikit|neural|json|decorator|generator|multithread|multiprocess|oop|metaclass|descriptor/i.test(
        `${q.question} ${q.topic}`.toLowerCase()
      )
    ),
    'Python session must be role-accurate'
  );

  const devopsSession = await geminiRAGService.generateDynamicQuestions({
    role: 'devops-engineer',
    technology: 'Kubernetes',
    experienceLevel: 'Senior',
    interviewType: 'Technical',
    difficulty: 'Hard',
    studentId: testStudent,
    count: 3
  });
  assert.equal(devopsSession.questions.length, 3, 'DevOps engineer must generate 3 valid questions');
  assert.ok(
    devopsSession.questions.some((q) =>
      /kubernetes|k8s|container|orchestration|terraform|infrastructure|docker|helm|ci\/cd|devops|ansible|prometheus|observability|aws |azure|gcp/i.test(
        `${q.question} ${q.topic}`.toLowerCase()
      )
    ),
    'DevOps session must be role-accurate'
  );
});
