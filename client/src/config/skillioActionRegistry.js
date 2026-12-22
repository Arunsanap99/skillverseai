/**
 * Authorized Skillio AI Action Registry & Intent Resolver
 * Read-only queries (status, search) execute without confirmation.
 * State-changing actions require explicit confirmation once per approved plan.
 */

export function parseBackCommand(text) {
  const command = text.trim().toLowerCase().replace(/^(?:hey )?skilli?o[, ]+/, '').replace(/[.!?।]+$/, '');
  const match = command.match(/^(?:please )?(?:go back|navigate back|previous page|back(?: jao| karo| chalo)?|(?:piche|peeche|wapas|vapas) (?:jao|chalo)|(?:pichle|pichhle) page (?:pe|par) jao|वापस जाओ|पीछे जाओ)(?:,? (?:and |aur |और )?(read (?:it|the page|this page)|(?:ye |is )?page (?:ko )?(?:padho|read karo)|पेज पढ़ो))?$/);
  return match ? { read: Boolean(match[1]) } : null;
}

export const SKILLIO_ROUTE_MAP = [
  { keywords: ['dsa practice', 'dsa platform', 'coding practice', 'dsa', 'डीएसए', 'कोडिंग'], route: '/app/learning/dsa-platform', label: 'DSA Practice' },
  { keywords: ['my resume', 'resume builder', 'build resume', 'resume', 'रिज्यूमे', 'रेज़्यूमे'], route: '/app/career/resume-builder', label: 'Resume Builder' },
  { keywords: ['job matching', 'job match', 'ai job', 'जॉब मैचिंग'], route: '/app/career/job-matching', label: 'AI Job Matching' },
  { keywords: ['internships', 'internship'], route: '/app/recruitment/internships', label: 'Internships' },
  { keywords: ['fresher jobs', 'fresher'], route: '/app/recruitment/fresher', label: 'Fresher Jobs' },
  { keywords: ['remote jobs', 'remote'], route: '/app/recruitment/remote', label: 'Remote Jobs' },
  { keywords: ['saved jobs', 'saved'], route: '/app/recruitment/saved', label: 'Saved Jobs' },
  { keywords: ['companies', 'company'], route: '/app/recruitment/companies', label: 'Companies' },
  { keywords: ['recruiter portal', 'recruiter'], route: '/app/recruitment/recruiter-portal', label: 'Recruiter Portal' },
  { keywords: ['recruitment', 'global recruitment', 'jobs portal', 'job section', 'jobs section', 'jobs', 'जॉब सेक्शन', 'जॉब्स', 'नौकरी'], route: '/app/recruitment', label: 'Recruitment Portal' },
  { keywords: ['mock interview', 'interviews', 'interview', 'मॉक इंटरव्यू', 'इंटरव्यू'], route: '/app/career/mock-interviews', label: 'AI Mock Interviews' },
  { keywords: ['study studio', 'study assistant', 'study ai', 'स्टडी'], route: '/app/learning/study-assistant', label: 'Study Studio' },
  { keywords: ['pdf', 'pdf workspace', 'pdf assistant'], route: '/app/learning/study-assistant?view=workspace', label: 'PDF Workspace' },
  { keywords: ['deep research'], route: '/app/learning/study-assistant?view=research', label: 'Deep Research' },
  { keywords: ['ai video teacher', 'video teacher'], route: '/app/learning/study-assistant?view=videos', label: 'AI Video Teacher' },
  { keywords: ['smart notes'], route: '/app/learning/study-assistant?view=notes', label: 'Smart Notes' },
  { keywords: ['aptitude', 'appti', 'apti', 'actitude', 'app two', 'एप्टीट्यूड', 'ऐप्टीट्यूड', 'एटीट्यूड', 'एफटी'], route: '/app/placement/aptitude', label: 'Aptitude Practice' },
  { keywords: ['skill assessment', 'assessments'], route: '/app/learning/skill-assessments', label: 'Skill Assessments' },
  { keywords: ['student profile', 'my profile', 'profile'], route: '/app/learning/student-profile', label: 'Student Profile' },
  { keywords: ['career advisor', 'career guidance'], route: '/app/learning/career-advisor', label: 'Career Advisor' },
  { keywords: ['learning roadmap', 'roadmap'], route: '/app/learning/roadmap', label: 'Learning Roadmap' },
  { keywords: ['project workspace', 'projects'], route: '/app/career/project-workspace', label: 'Project Workspace' },
  { keywords: ['portfolio builder', 'portfolio'], route: '/app/career/portfolio-builder', label: 'Portfolio Builder' },
  { keywords: ['communication coach', 'communication'], route: '/app/learning/communication-coach', label: 'Communication Coach' },
  { keywords: ['placement dashboard', 'placement'], route: '/app/placement/dashboard', label: 'Placement Dashboard' },
  { keywords: ['notifications', 'notification'], route: '/app/system/notifications', label: 'Notifications' },
  { keywords: ['settings', 'setting'], route: '/app/system/settings', label: 'Settings' },
  { keywords: ['help', 'support'], route: '/app/system/help', label: 'Help & Support' },
  { keywords: ['dashboard', 'home', 'डैशबोर्ड', 'होम'], route: '/app/dashboard', label: 'Dashboard' },
];

export function parseConfirmationReply(input = '') {
  const lower = String(input || '').trim().toLowerCase();
  if (
    /^(?:yes|yeah|yep|sure|ok|okay|go ahead|proceed|confirm|do it|haan|haan ji|ha|ji|kar do|kardo|karo|chalega|theek hai|thik hai|bilkul|हां|हाँ|जी|ठीक है|करो|कर दो)\b/i.test(lower) ||
    /^(?:हां|हाँ|जी|ठीक है|करो|कर दो)$/.test(lower)
  ) {
    return 'approve';
  }
  if (
    /^(?:no|nope|cancel|stop|abort|reject|skip|don't|nahi|nah|mat|mat karo|rehne do|नहीं|कैंसल|बंद करो|मत करो)\b/i.test(lower) ||
    /^(?:नहीं|कैंसल|बंद करो|मत करो)$/.test(lower)
  ) {
    return 'cancel';
  }
  return null;
}

export function resolveSkillioIntent(input = '', currentPath = '/') {
  const q = String(input || '')
    .trim()
    .replace(/^(?:hey\s+)?(?:skillio|skillo)[,:\s]+/i, '')
    .trim();
  const lower = q.toLowerCase();
  if (!q) return null;
  const back = parseBackCommand(q);
  if (back) {
    return { kind: 'go_back', requiresConfirmation: false, actions: [{ type: 'go_back', readAfterBack: back.read }] };
  }

  // 1. Read-only status ("where am I?" / "where are you?")
  if (/\b(where am i|where are you|current page|kahan hu|main kahan)\b/i.test(lower)) {
    const matched = SKILLIO_ROUTE_MAP.find((r) => currentPath.startsWith(r.route));
    return {
      kind: 'read_status',
      requiresConfirmation: false,
      route: currentPath,
      label: matched?.label || currentPath,
      message: `You are currently on ${matched ? `${matched.label} (${currentPath})` : currentPath}.`,
    };
  }

  // 2. Read-only search (e.g., "find binary search questions")
  const searchMatch = q.match(/^(?:find|search|show|list)\s+(.+?)\s+(questions?|problems?|jobs?|opportunities|internships?)$/i);
  if (searchMatch && searchMatch[1]) {
    const term = searchMatch[1].trim();
    const isJobs = /\b(jobs?|opportunities|internships?)\b/i.test(lower);
    const targetRoute = isJobs ? '/app/recruitment/jobs' : '/app/learning/dsa-platform';
    return {
      kind: 'read_search',
      requiresConfirmation: false,
      query: term,
      route: `${targetRoute}?q=${encodeURIComponent(term)}`,
      actions: [{ type: 'navigate', route: `${targetRoute}?q=${encodeURIComponent(term)}` }],
    };
  }

  // 2b. Read-only explain current question ("explain this question")
  if (/\b(explain this question|explain current question|help with this question)\b/i.test(lower)) {
    return {
      kind: 'read_explain',
      requiresConfirmation: false,
      route: currentPath,
    };
  }

  // 2c. Select item (e.g., "select first medium question")
  if (/^select\s+/i.test(lower)) {
    return {
      kind: 'select',
      requiresConfirmation: false,
      label: q.replace(/^select\s+/i, '').trim(),
      actions: [{ type: 'select', label: q.replace(/^select\s+/i, '').trim() }],
    };
  }

  // 3. Navigation ("open DSA Practice", "open my resume", "go to ...", "DSA section kholo")
  if (/^(?:open|go to|navigate to|show me)\s+/i.test(lower) || /\b(?:kholo|dikhao|chalo)\b/i.test(lower) || /(?:ओपन|खोलो|दिखाओ|चलो|जाओ)/.test(q)) {
    for (const entry of SKILLIO_ROUTE_MAP) {
      if (entry.keywords.some((kw) => lower.includes(kw))) {
        return {
          kind: 'navigate',
          requiresConfirmation: true,
          route: entry.route,
          label: entry.label,
          actions: [{ type: 'navigate', route: entry.route, label: entry.label, requiresConfirmation: true }],
        };
      }
    }
  }

  // 4. State-changing write actions (always require explicit confirmation)
  if (/^(?:apply|save|clear|reset|submit|delete|update)\b/i.test(lower)) {
    return {
      kind: 'write_action',
      requiresConfirmation: true,
      label: q,
      actions: [{ type: 'apply', label: q }],
    };
  }

  return null;
}
