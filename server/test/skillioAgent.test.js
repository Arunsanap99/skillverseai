import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSkillioIntent } from '../../client/src/config/skillioActionRegistry.js';
import {
  buildActionConfirmationPrompt,
  detectCommandLanguage,
  detectPlatformCommand,
  runPlatformTool,
} from '../src/services/skillioPlatformTools.service.js';

test('Skillio resolves read-only status from real routing state', () => {
  const res = resolveSkillioIntent('where am I?', '/app/learning/dsa-platform');
  assert.equal(res.kind, 'read_status');
  assert.equal(res.requiresConfirmation, false);
  assert.ok(res.message.includes('/app/learning/dsa-platform'));
});

test('Skillio resolves "open DSA Practice" and "open my resume" navigation actions', () => {
  const dsa = resolveSkillioIntent('Hey Skillo, open DSA Practice', '/app/dashboard');
  assert.equal(dsa.kind, 'navigate');
  assert.equal(dsa.requiresConfirmation, true);
  assert.equal(dsa.route, '/app/learning/dsa-platform');
  assert.equal(dsa.actions[0].type, 'navigate');

  const hinglish = resolveSkillioIntent('Skillo, DSA section kholo', '/app/dashboard');
  assert.equal(hinglish.kind, 'navigate');
  assert.equal(hinglish.route, '/app/learning/dsa-platform');

  const resume = resolveSkillioIntent('open my resume', '/app/dashboard');
  assert.equal(resume.kind, 'navigate');
  assert.equal(resume.route, '/app/career/resume-builder');
});

test('Skillio resolves "find binary search questions" as read-only search without confirmation', () => {
  const res = resolveSkillioIntent('find binary search questions', '/app/dashboard');
  assert.equal(res.kind, 'read_search');
  assert.equal(res.requiresConfirmation, false);
  assert.equal(res.query, 'binary search');
  assert.equal(res.route, '/app/learning/dsa-platform?q=binary%20search');
});

test('Skillio enforces explicit confirmation on state-changing write commands', () => {
  const res = resolveSkillioIntent('apply to this job', '/app/career/job-matching');
  assert.equal(res.kind, 'write_action');
  assert.equal(res.requiresConfirmation, true);
});

test('Skillio resolves "select first medium question" and "explain this question"', () => {
  const sel = resolveSkillioIntent('select first medium question', '/app/learning/dsa-platform');
  assert.equal(sel.kind, 'select');
  assert.equal(sel.actions[0].type, 'select');

  const exp = resolveSkillioIntent('explain this question', '/app/learning/dsa-platform');
  assert.equal(exp.kind, 'read_explain');
  assert.equal(exp.requiresConfirmation, false);
});

test('Skillio Platform Tools handle English, Hindi, Hinglish, and chained multi-step commands', async () => {
  const multi = detectPlatformCommand(
    'Open Jobs, search for React Developer jobs, apply the fresher filter, and show remote opportunities'
  );
  assert.equal(multi?.toolName, 'execute_multi_step');
  assert.ok(multi.args.steps.length >= 3);

  const res = await runPlatformTool({
    toolName: multi.toolName,
    args: multi.args,
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
    activeContext: { route: '/app/dashboard', title: 'Dashboard' },
  });
  assert.equal(res.ok, true);
  assert.ok(res.clientActions.some((a) => a.type === 'navigate' && a.route === '/app/recruitment/jobs'));
  assert.ok(res.clientActions.some((a) => a.type === 'search_jobs' && a.query === 'React Developer'));
  assert.ok(res.clientActions.some((a) => a.type === 'apply_filter' && a.filters?.experience === 'fresher'));

  // Hindi/Hinglish & utility commands
  assert.equal(detectPlatformCommand('Jobs kholo')?.toolName, 'navigate_module');
  assert.equal(detectPlatformCommand('piche jao')?.toolName, 'go_back');
  assert.equal(detectPlatformCommand('chhota karo')?.toolName, 'minimize_assistant');
  assert.equal(detectPlatformCommand('clear all filters')?.toolName, 'clear_filters');
  assert.equal(detectPlatformCommand('select the first available template')?.toolName, 'select_template');
  assert.equal(detectPlatformCommand('show easy coding problems')?.args?.difficulty, 'Easy');
  assert.equal(detectPlatformCommand('Which page am I on?')?.toolName, 'get_page_context');

  // Role restriction & unsupported command failure (never fake success)
  const denied = await runPlatformTool({
    toolName: 'navigate_module',
    args: { moduleId: 'recruiter_portal' },
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(denied.ok, false);

  const unsupported = await runPlatformTool({
    toolName: 'nonexistent_tool',
    args: {},
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(unsupported.ok, false);

  // Sensitive form update requires confirmation
  const sensitive = await runPlatformTool({
    toolName: 'fill_form_field',
    args: { fieldName: 'email', value: 'new@example.com' },
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(sensitive.ok, true);
  assert.ok(sensitive.pendingAction);

  // Module-level internal actions & Global Capability Gateway
  assert.equal(detectPlatformCommand('Select Python language')?.args?.action, 'select_language');
  assert.equal(detectPlatformCommand('Run code')?.args?.action, 'run_code');
  assert.equal(detectPlatformCommand('Check ATS score')?.args?.action, 'check_ats');
  assert.equal(detectPlatformCommand('Generate study notes')?.args?.action, 'generate_notes');
  assert.equal(detectPlatformCommand('Copy portfolio link')?.args?.action, 'copy_portfolio_link');

  const capList = await runPlatformTool({
    toolName: 'get_module_capabilities',
    args: {},
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(capList.ok, true);
  assert.ok(capList.data.totalAuthorizedModules >= 15);

  const capDenied = await runPlatformTool({
    toolName: 'get_module_capabilities',
    args: { moduleId: 'recruiter_portal' },
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(capDenied.ok, false);

  // Multilingual JARVIS confirmation & Screen Data Awareness
  assert.equal(detectCommandLanguage('Hey Skillo, internship open karo'), 'hinglish');
  assert.equal(detectCommandLanguage('Sir, मी Internships विभाग उघडू का?'), 'marathi');
  const hinglishCmd = detectPlatformCommand('Hey Skillo, internship open karo');
  const hinglishOut = await runPlatformTool({
    toolName: hinglishCmd.toolName,
    args: hinglishCmd.args,
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
  });
  assert.equal(
    buildActionConfirmationPrompt(hinglishCmd.toolName, hinglishCmd.args, hinglishOut, 'hinglish'),
    'Kya main Internships open karun?'
  );

  const screenCmd = detectPlatformCommand('Screen par kaun-kaun se jobs dikh rahe hain?');
  assert.equal(screenCmd?.toolName, 'read_screen_data');
  const screenRes = await runPlatformTool({
    toolName: screenCmd.toolName,
    args: screenCmd.args,
    identity: { uid: 'test_stu_1', role: 'student', isAuthenticated: true },
    activeContext: {
      route: '/app/recruitment/jobs',
      title: 'Explore Jobs',
      screenData: {
        registeredData: {
          recruitment_jobs: {
            visibleJobs: [
              { title: 'Frontend Engineer', company: 'Razorpay', location: 'Bengaluru', workMode: 'hybrid' },
              { title: 'React Intern', company: 'Postman', location: 'Remote', workMode: 'remote' },
            ],
          },
        },
      },
    },
  });
  assert.equal(screenRes.ok, true);
  assert.match(screenRes.directContent, /Frontend Engineer.*Razorpay/i);

  // Multi-step goal planning ("Open Two Sum") & positional ("Open the second job")
  const twoSum = detectPlatformCommand('Open Two Sum', { route: '/app/dashboard' });
  assert.equal(twoSum?.toolName, 'execute_multi_step');
  assert.equal(twoSum.args.steps[0].toolName, 'navigate_module');
  assert.equal(twoSum.args.steps[1].args.action, 'open_problem');

  const secondJob = detectPlatformCommand('Open the second job');
  assert.equal(secondJob?.args?.action, 'open_screen_item');
  assert.equal(secondJob?.args?.value, '2');
});
