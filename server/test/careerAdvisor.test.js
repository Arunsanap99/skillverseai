import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';

const {
  getGroundedCareerAdvice,
  handleCareerCoachTurn,
  handleGenerateCareerPlan,
} = await import('../src/controllers/career.controller.js');
const { authenticate } = await import('../src/middleware/authenticate.js');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test('getGroundedCareerAdvice handles missing resume/fresher profile honestly without fake identity', () => {
  const result = getGroundedCareerAdvice('Which career is suitable for me?', {
    studentProfile: {},
    targetRole: 'Full-Stack Developer',
    skillGaps: { missing: ['System Design', 'Docker'] },
    careerRecommendations: [],
  });

  assert.equal(typeof result.reply, 'string');
  assert.ok(result.reply.includes('Full-Stack Developer'));
  assert.ok(!result.reply.includes('Alex Chen'));
  assert.ok(!result.reply.includes('Vaishnavi Kumavat'));
  assert.ok(Array.isArray(result.followUps) && result.followUps.length >= 2);
});

test('getGroundedCareerAdvice supports Hindi, Hinglish, and Marathi guidance', () => {
  const hi = getGroundedCareerAdvice('मेरे लिए कौन सा करियर अच्छा है?', {
    studentProfile: { name: 'Rohan', skills: [{ name: 'Python', verified: true }] },
    targetRole: 'Data Analyst',
    skillGaps: { missing: ['SQL'] },
  });
  assert.equal(hi.language, 'hi');
  assert.ok(hi.reply.includes('नमस्ते Rohan'));

  const hinglish = getGroundedCareerAdvice('Mujhe TCS placement ke liye kya karna chahiye?', {
    studentProfile: { name: 'Rohan', skills: [] },
    targetRole: 'Software Engineer',
    skillGaps: { missing: ['DSA'] },
  });
  assert.equal(hinglish.language, 'hinglish');
  assert.ok(hinglish.reply.includes('DSA'));

  const mr = getGroundedCareerAdvice('माझ्यासाठी कोणते करिअर योग्य आहे?', {
    studentProfile: { name: 'Priya', skills: [] },
    targetRole: 'Backend Developer',
    skillGaps: { missing: ['Node.js'] },
  });
  assert.equal(mr.language, 'mr');
  assert.ok(mr.reply.includes('नमस्कार Priya'));
});

test('getGroundedCareerAdvice handles TCS company prep, AI/ML vs Web Dev, and after-graduation confusion', () => {
  const tcs = getGroundedCareerAdvice('How can I prepare for TCS?', {
    studentProfile: { name: 'Ankit', skills: [], projects: [{ title: 'Inventory API' }] },
    targetRole: 'Software Engineer',
    skillGaps: { missing: ['Dynamic Programming'] },
  });
  assert.ok(tcs.reply.includes('TCS'));
  assert.ok(tcs.reply.includes('Inventory API'));

  const compare = getGroundedCareerAdvice('Should I choose AI/ML or web development?', {
    studentProfile: { name: 'Ankit', skills: [] },
    targetRole: 'Full-Stack Developer',
  });
  assert.ok(compare.reply.includes('AI / ML Engineering'));
  assert.ok(compare.reply.includes('Web Development'));

  const confused = getGroundedCareerAdvice('What should I do after graduation? I am confused.', {
    studentProfile: { name: 'Ankit', skills: [], projects: [] },
    targetRole: 'Full-Stack Developer',
  });
  assert.ok(confused.reply.includes('Assessment'));
  assert.ok(confused.reply.includes('90-Day'));
});

test('handleGenerateCareerPlan validates short prompts with 400 status', async () => {
  const req = { body: { prompt: 'short' }, user: { uid: 'test_user_1' } };
  const res = createMockRes();
  await handleGenerateCareerPlan(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body?.success, false);
});

test('handleGenerateCareerPlan caches identical requests per user', async () => {
  const req1 = {
    body: {
      prompt: 'I want to become a Full-Stack Developer in 6 months with React and Node.js',
      preferences: { targetRole: 'Full-Stack Developer', timeline: '6 months' },
      studentProfile: { skills: [{ name: 'JavaScript', verified: true }] },
    },
    user: { uid: 'cache_test_user' },
  };
  const res1 = createMockRes();
  await handleGenerateCareerPlan(req1, res1);

  assert.equal(res1.statusCode, 200);
  assert.equal(res1.body?.success, true);
  assert.ok(res1.body?.data?.generatedPlan);

  const res2 = createMockRes();
  await handleGenerateCareerPlan(req1, res2);

  assert.equal(res2.statusCode, 200);
  assert.equal(res2.body?.data?.cached, true);
});

test('authenticate middleware rejects missing or malformed bearer tokens with 401', async () => {
  const reqNoAuth = { headers: {} };
  const resNoAuth = createMockRes();
  let nextCalled = false;
  await authenticate(reqNoAuth, resNoAuth, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(resNoAuth.statusCode, 401);
  assert.equal(resNoAuth.body?.error?.code, 'UNAUTHORIZED');

  const reqBadAuth = { headers: { authorization: 'Basic abc123' } };
  const resBadAuth = createMockRes();
  await authenticate(reqBadAuth, resBadAuth, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(resBadAuth.statusCode, 401);
});

test('career controllers reject unauthenticated requests (401) and cross-user userId spoofing (403)', async () => {
  const resUnauthCoach = createMockRes();
  await handleCareerCoachTurn({ body: { message: 'hi' } }, resUnauthCoach);
  assert.equal(resUnauthCoach.statusCode, 401);

  const resUnauthGen = createMockRes();
  await handleGenerateCareerPlan({ body: { prompt: 'Become a backend developer in 6 months' } }, resUnauthGen);
  assert.equal(resUnauthGen.statusCode, 401);

  const resCrossCoach = createMockRes();
  await handleCareerCoachTurn(
    { user: { uid: 'user_a' }, body: { userId: 'user_b', message: 'hi' } },
    resCrossCoach
  );
  assert.equal(resCrossCoach.statusCode, 403);
  assert.equal(resCrossCoach.body?.error?.code, 'FORBIDDEN');

  const resCrossGen = createMockRes();
  await handleGenerateCareerPlan(
    { user: { uid: 'user_a' }, body: { userId: 'user_b', prompt: 'Become a backend developer in 6 months' } },
    resCrossGen
  );
  assert.equal(resCrossGen.statusCode, 403);
  assert.equal(resCrossGen.body?.error?.code, 'FORBIDDEN');
});

test('authenticate middleware allows valid test token in non-production environments', async () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'test';
  try {
    const req = { headers: { authorization: 'Bearer test-token-student-1' } };
    const res = createMockRes();
    let nextCalled = false;
    await authenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
    assert.equal(req.user?.uid, 'usr_student_mock');
    assert.equal(req.user?.role, 'student');
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test('generateDeterministicCareerPlan produces topic-accurate roadmaps for every major career domain', async () => {
  const { detectCareerDomain, generateDeterministicCareerPlan } = await import('../src/services/groqCareerAdvisor.service.js');

  const cases = [
    ['AI / ML Engineer', 'ai_ml', /PyTorch|Scikit-learn|RAG/i],
    ['Cybersecurity Analyst', 'cybersecurity', /OWASP|SIEM|Wireshark/i],
    ['Cloud DevOps Engineer', 'cloud_devops', /Terraform|Kubernetes|Docker/i],
    ['QA Automation Engineer SDET', 'qa_testing', /Playwright|Selenium|Test/i],
    ['Flutter Mobile App Developer', 'mobile', /Flutter|Offline|Mobile/i],
    ['UI/UX Product Designer', 'ui_ux', /Figma|Usability|UX/i],
    ['Java Spring Boot Backend Developer', 'backend_java', /Spring Boot|JPA|Kafka/i],
    ['Full-Stack Web Developer', 'fullstack', /REST|Frontend|API/i],
  ];

  for (const [role, expectedDomain, expectedKeywordRe] of cases) {
    assert.equal(detectCareerDomain(role, role), expectedDomain, `Domain mismatch for ${role}`);
    const plan = generateDeterministicCareerPlan({ prompt: `Become a ${role}`, preferences: { targetRole: role } });
    assert.equal(plan.careerOverview.careerTitle, role);
    assert.equal(plan.learningRoadmap.length, 4);
    assert.ok(plan.projectRecommendations.length >= 3);
    assert.ok(plan.mermaidRoadmap.startsWith('flowchart TD'));
    const combined = JSON.stringify({ phases: plan.learningRoadmap, skills: plan.requiredSkills, projects: plan.projectRecommendations });
    assert.ok(expectedKeywordRe.test(combined), `Expected domain-specific content for ${role}`);
  }

  // Verify truly arbitrary custom topics generate a dedicated plan with zero Full-Stack/JWT leakage
  for (const customTopic of ['Blockchain Solidity', 'Digital Marketing', 'Embedded Systems IoT', 'SAP ABAP']) {
    assert.equal(detectCareerDomain(customTopic, customTopic), 'custom');
    const plan = generateDeterministicCareerPlan({ prompt: customTopic, preferences: { targetRole: customTopic } });
    assert.equal(plan.careerOverview.careerTitle, customTopic);
    assert.equal(plan.learningRoadmap.length, 4);
    assert.ok(plan.mermaidRoadmap.startsWith('flowchart TD'));
    const combined = JSON.stringify({ phases: plan.learningRoadmap, skills: plan.requiredSkills, projects: plan.projectRecommendations });
    assert.ok(combined.includes(customTopic), `Plan must reference ${customTopic}`);
    assert.ok(!/JWT Auth|E-Commerce \/ SaaS|Zustand/i.test(combined), `No Full-Stack leakage allowed for ${customTopic}`);
  }
});
