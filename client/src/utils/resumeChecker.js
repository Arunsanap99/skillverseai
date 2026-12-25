/**
 * SkillVerse AI — Deterministic Resume Checker Engine
 *
 * Performs deterministic heuristic evaluation across Contact Details,
 * Content Completeness, Formatting, and ATS Compatibility.
 */

import { hasResumeUserContent } from '../services/resumeService';

const ACTION_VERBS = [
  'architected',
  'engineered',
  'developed',
  'implemented',
  'spearheaded',
  'optimized',
  'accelerated',
  'reduced',
  'scaled',
  'deployed',
  'orchestrated',
  'automated',
  'built',
  'designed',
  'integrated',
  'collaborated',
  'authored',
  'launched',
  'streamlined',
  'refactored',
  'formulated',
  'administered',
  'benchmarked',
  'migrated',
];

export const evaluateResume = (resume = {}) => {
  const personal = resume.personal || {};
  const design = resume.design || {};
  const education = resume.education || [];
  const skills = resume.skills || [];
  const experience = resume.experience || [];
  const projects = resume.projects || [];
  const achievements = resume.achievements || [];
  const certifications = resume.certifications || [];
  const summary = (resume.summary || '').trim();
  const hasContent = hasResumeUserContent(resume);

  const checks = [];

  // =========================================================================
  // 1. CONTACT DETAILS (Max 25 pts)
  // =========================================================================
  const nameParts = (personal.fullName || '').trim().split(/\s+/);
  if (nameParts.length >= 2 && personal.fullName.trim().length >= 4) {
    checks.push({
      category: 'contact',
      title: 'Full Legal Name Provided',
      status: 'pass',
      description: `Name "${personal.fullName}" is properly formatted with first and last name.`,
      recommendation: null,
      weight: 6,
    });
  } else {
    checks.push({
      category: 'contact',
      title: 'Incomplete Full Name',
      status: 'issue',
      description: 'Provide both your first and last name for recruiter identification.',
      recommendation: 'Enter your full legal name in the Personal Information section.',
      weight: 0,
    });
  }

  // Email check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (personal.email && emailRegex.test(personal.email.trim())) {
    checks.push({
      category: 'contact',
      title: 'Valid Professional Email',
      status: 'pass',
      description: `Verified email address "${personal.email}".`,
      recommendation: null,
      weight: 7,
    });
  } else {
    checks.push({
      category: 'contact',
      title: 'Missing or Invalid Email',
      status: 'issue',
      description: 'A professional email address is essential for interview scheduling.',
      recommendation: 'Add a valid contact email in the Personal Information section.',
      weight: 0,
    });
  }

  // Phone check
  if (personal.phone && personal.phone.replace(/[^0-9]/g, '').length >= 10) {
    checks.push({
      category: 'contact',
      title: 'Valid Contact Phone Number',
      status: 'pass',
      description: `Phone number provided (${personal.phone}).`,
      recommendation: null,
      weight: 6,
    });
  } else {
    checks.push({
      category: 'contact',
      title: 'Missing or Incomplete Phone Number',
      status: 'warn',
      description: 'Recruiters often conduct initial phone pre-screens.',
      recommendation: 'Include a 10-digit phone number with international country code if applicable.',
      weight: 0,
    });
  }

  // Professional links
  const hasGithub = Boolean(personal.github);
  const hasLinkedin = Boolean(personal.linkedin);
  const hasPortfolio = Boolean(personal.portfolio);
  if (hasGithub && hasLinkedin) {
    checks.push({
      category: 'contact',
      title: 'Comprehensive Developer Links',
      status: 'pass',
      description: 'Both GitHub repository profile and LinkedIn network links are present.',
      recommendation: null,
      weight: 6,
    });
  } else if (hasGithub || hasLinkedin || hasPortfolio) {
    checks.push({
      category: 'contact',
      title: 'Partial Professional Links',
      status: 'warn',
      description: 'Consider adding both GitHub and LinkedIn for maximum recruiter discoverability.',
      recommendation: 'Add your LinkedIn and active GitHub portfolio links.',
      weight: 4,
    });
  } else {
    checks.push({
      category: 'contact',
      title: 'No Developer or Network Links',
      status: 'issue',
      description: 'Tech recruiters heavily prioritize candidates with verified GitHub or LinkedIn profiles.',
      recommendation: 'Link your GitHub and LinkedIn in the Personal Information section.',
      weight: 0,
    });
  }

  // =========================================================================
  // 2. CONTENT (Max 35 pts)
  // =========================================================================
  const summaryWords = summary ? summary.split(/\s+/).length : 0;
  if (summaryWords >= 35 && summaryWords <= 120) {
    checks.push({
      category: 'content',
      title: 'Optimal Professional Summary',
      status: 'pass',
      description: `Concise executive summary of ${summaryWords} words covering domain focus and impact.`,
      recommendation: null,
      weight: 7,
    });
  } else if (summaryWords > 0 && summaryWords < 35) {
    checks.push({
      category: 'content',
      title: 'Summary is Too Brief',
      status: 'warn',
      description: `Your summary is only ${summaryWords} words. Aim for 35–80 words.`,
      recommendation: 'Expand your summary with your primary technology focus and placement readiness.',
      weight: 4,
    });
  } else {
    checks.push({
      category: 'content',
      title: 'Missing Professional Summary',
      status: 'issue',
      description: 'A 2-3 sentence overview introduces your technical core to hiring managers.',
      recommendation: 'Add a professional summary or click "✨ Improve with AI".',
      weight: 0,
    });
  }

  // Education check
  if (education.length > 0) {
    const hasScore = education.some((e) => Boolean(e.score));
    checks.push({
      category: 'content',
      title: 'Education Credentials Documented',
      status: 'pass',
      description: `${education.length} academic credential(s) listed${hasScore ? ' with CGPA/score' : ''}.`,
      recommendation: null,
      weight: 7,
    });
  } else {
    checks.push({
      category: 'content',
      title: 'No Education Listed',
      status: 'issue',
      description: 'University credentials, degree, and expected graduation year are mandatory for campus placement.',
      recommendation: 'Add your university degree in the Education section.',
      weight: 0,
    });
  }

  // Skills check
  const totalSkillCount = skills.reduce((acc, cat) => acc + (cat.skills?.length || 0), 0);
  if (totalSkillCount >= 10 && skills.length >= 2) {
    checks.push({
      category: 'content',
      title: 'High-Density Categorized Skills',
      status: 'pass',
      description: `${totalSkillCount} skills organized into ${skills.length} categories (Languages, Frameworks, etc.).`,
      recommendation: null,
      weight: 7,
    });
  } else if (totalSkillCount >= 5) {
    checks.push({
      category: 'content',
      title: 'Moderate Skill Inventory',
      status: 'warn',
      description: `${totalSkillCount} skills listed. Tier-1 placement resumes typically feature 10–16 competencies.`,
      recommendation: 'Add your database, cloud, and core CS fundamentals to the skills inventory.',
      weight: 4,
    });
  } else {
    checks.push({
      category: 'content',
      title: 'Low Skill Density (< 5 skills)',
      status: 'issue',
      description: 'Recruiters scan the skill section first to filter candidates.',
      recommendation: 'Add at least 8 relevant technical skills divided into clear categories.',
      weight: 0,
    });
  }

  // Work experience check
  if (experience.length > 0) {
    const multiBulletExp = experience.filter((e) => (e.responsibilities || []).length >= 2);
    if (multiBulletExp.length > 0) {
      checks.push({
        category: 'content',
        title: 'Work / Internship Experience with Bullet Points',
        status: 'pass',
        description: `${experience.length} experience entry/entries documented with detailed action bullets.`,
        recommendation: null,
        weight: 8,
      });
    } else {
      checks.push({
        category: 'content',
        title: 'Experience Lacks Bullet Points',
        status: 'warn',
        description: 'Each role should feature 2–4 descriptive bullet points outlining responsibilities and outcomes.',
        recommendation: 'Add actionable bullet points for each position.',
        weight: 4,
      });
    }
  } else {
    checks.push({
      category: 'content',
      title: 'No Work or Internship Experience',
      status: 'warn',
      description: 'Internships, research fellowships, or open-source contributions significantly boost interview calls.',
      recommendation: 'If you are a fresher, add academic research, club leadership, or freelance work.',
      weight: 0,
    });
  }

  // Projects check
  if (projects.length >= 2) {
    checks.push({
      category: 'content',
      title: 'Strong Project Portfolio (2+ Projects)',
      status: 'pass',
      description: `${projects.length} key projects documented with technologies and links.`,
      recommendation: null,
      weight: 6,
    });
  } else if (projects.length === 1) {
    checks.push({
      category: 'content',
      title: 'Single Project Listed',
      status: 'warn',
      description: 'Featuring 2 to 3 high-impact projects demonstrates well-rounded capability.',
      recommendation: 'Add a second project highlighting a complementary tech stack.',
      weight: 3,
    });
  } else {
    checks.push({
      category: 'content',
      title: 'Missing Key Projects',
      status: 'issue',
      description: 'Hands-on projects are critical proof of practical engineering capability.',
      recommendation: 'Add at least 2 significant projects in the Projects section.',
      weight: 0,
    });
  }

  // =========================================================================
  // 3. FORMATTING (Max 20 pts)
  // =========================================================================
  // Font readability
  const safeFonts = ['Inter', 'Roboto', 'Merriweather', 'Playfair Display', 'JetBrains Mono', 'Poppins'];
  if (safeFonts.includes(design.fontFamily || 'Inter')) {
    checks.push({
      category: 'formatting',
      title: 'Professional Typography Choice',
      status: 'pass',
      description: `Font "${design.fontFamily || 'Inter'}" ensures clean OCR and human readability.`,
      recommendation: null,
      weight: hasContent ? 5 : 0,
    });
  }

  // Page Margins
  const margins = design.pageMargins || 20;
  if (margins >= 14 && margins <= 24) {
    checks.push({
      category: 'formatting',
      title: 'Balanced Page Margins',
      status: 'pass',
      description: `Current margin of ${margins}mm provides adequate breathing room and printable bounds.`,
      recommendation: null,
      weight: hasContent ? 5 : 0,
    });
  } else {
    checks.push({
      category: 'formatting',
      title: margins < 14 ? 'Margins Too Tight (< 14mm)' : 'Margins Too Wide (> 24mm)',
      status: 'warn',
      description: 'Imbalanced margins risk printer clipping or wasted page real estate.',
      recommendation: 'Set page margins between 14mm and 20mm in the Page settings.',
      weight: hasContent ? 2 : 0,
    });
  }

  // Consistent Spacing & Density
  const lineHeight = design.lineHeight || 1.45;
  if (lineHeight >= 1.3 && lineHeight <= 1.65) {
    checks.push({
      category: 'formatting',
      title: 'Consistent Line Height & Spacing',
      status: 'pass',
      description: `Line height (${lineHeight}) adheres to international document typographic standards.`,
      recommendation: null,
      weight: hasContent ? 5 : 0,
    });
  } else {
    checks.push({
      category: 'formatting',
      title: 'Non-Standard Line Spacing',
      status: 'warn',
      description: 'Extremely tight or loose line heights degrade multi-line readability.',
      recommendation: 'Adjust line spacing between 1.35 and 1.55 in Type settings.',
      weight: hasContent ? 2 : 0,
    });
  }

  // Estimated page count
  let estimatedLines = 0;
  estimatedLines += summaryWords ? Math.ceil(summaryWords / 12) + 2 : 0;
  estimatedLines += education.length * 3;
  estimatedLines += skills.length * 2;
  experience.forEach((e) => {
    estimatedLines += 2 + (e.responsibilities?.length || 1) * 1.5;
  });
  projects.forEach((p) => {
    estimatedLines += 3 + (p.description ? 2 : 0);
  });

  const estimatedPages = estimatedLines > 45 ? 2 : 1;
  checks.push({
    category: 'formatting',
    title: `Estimated Page Length: ~${estimatedPages} Page${estimatedPages > 1 ? 's' : ''}`,
    status: 'pass',
    description: `Total content volume spans approximately ${estimatedPages} page${estimatedPages > 1 ? 's' : ''}.`,
    recommendation: estimatedPages > 1 ? 'Ensure content fills the second page completely to avoid orphaned lines.' : null,
    weight: hasContent ? 5 : 0,
  });

  // =========================================================================
  // 4. ATS CHECKS (Max 20 pts)
  // =========================================================================
  // Core sections check
  const missingCoreSections = [];
  if (!summary) missingCoreSections.push('Summary');
  if (education.length === 0) missingCoreSections.push('Education');
  if (skills.length === 0) missingCoreSections.push('Skills');
  if (experience.length === 0 && projects.length === 0) missingCoreSections.push('Experience/Projects');

  if (missingCoreSections.length === 0) {
    checks.push({
      category: 'ats',
      title: 'All Standard ATS Sections Present',
      status: 'pass',
      description: 'Your resume contains standard headers that ATS parsers recognize effortlessly.',
      recommendation: null,
      weight: 6,
    });
  } else {
    checks.push({
      category: 'ats',
      title: `Missing Core Sections: ${missingCoreSections.join(', ')}`,
      status: 'issue',
      description: 'Automated screening bots reject resumes missing fundamental sections.',
      recommendation: `Add the missing sections (${missingCoreSections.join(', ')}) in the Write tab.`,
      weight: 0,
    });
  }

  // Action verbs check
  let allBullets = [];
  experience.forEach((e) => {
    allBullets = allBullets.concat(e.responsibilities || []);
  });
  projects.forEach((p) => {
    if (p.description) allBullets.push(p.description);
  });

  const foundActionVerbs = new Set();
  const bulletsText = allBullets.join(' ').toLowerCase();
  ACTION_VERBS.forEach((verb) => {
    if (bulletsText.includes(verb)) {
      foundActionVerbs.add(verb);
    }
  });

  if (foundActionVerbs.size >= 4) {
    checks.push({
      category: 'ats',
      title: `Strong Action Verbs Detected (${foundActionVerbs.size} Unique)`,
      status: 'pass',
      description: `Detected high-impact verbs: ${Array.from(foundActionVerbs).slice(0, 5).join(', ')}...`,
      recommendation: null,
      weight: 7,
    });
  } else {
    checks.push({
      category: 'ats',
      title: 'Few Technical Action Verbs Found',
      status: 'warn',
      description: `Found only ${foundActionVerbs.size} recognized action verbs. Resumes with strong action verbs achieve 40% higher interview callbacks.`,
      recommendation: 'Start bullet points with verbs like "Architected", "Engineered", "Implemented", or "Optimized".',
      weight: foundActionVerbs.size > 0 ? 2 : 0,
    });
  }

  // Quantifiable metrics check
  const metricRegex = /(\d+[\.,]?\d*|\b\d+%\b|\b\d+k\b|\$\d+|\b\d+x\b|req\/min|ms\b)/i;
  const bulletsWithMetrics = allBullets.filter((b) => metricRegex.test(b));

  if (bulletsWithMetrics.length >= 2) {
    checks.push({
      category: 'ats',
      title: 'Measurable Impact & Metrics Detected',
      status: 'pass',
      description: `${bulletsWithMetrics.length} bullet point(s) feature quantifiable metrics (percentages, throughput, or figures).`,
      recommendation: null,
      weight: 7,
    });
  } else {
    checks.push({
      category: 'ats',
      title: 'Few or No Quantifiable Metrics',
      status: 'warn',
      description: 'Recruiters and hiring managers look for measurable results to validate your contributions.',
      recommendation: 'Add metrics where truthful (e.g. "reduced latency by 20%", "supporting 500+ users").',
      weight: bulletsWithMetrics.length > 0 ? 2 : 0,
    });
  }

  // Calculate overall score
  const totalWeightEarned = checks.reduce((sum, c) => sum + (c.weight || 0), 0);
  const finalScore = !hasContent ? 0 : Math.min(100, Math.max(0, Math.round(totalWeightEarned)));

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const warningCount = checks.filter((c) => c.status === 'warn').length;
  const issueCount = checks.filter((c) => c.status === 'issue').length;

  return {
    score: finalScore,
    passedCount,
    warningCount,
    issueCount,
    checks,
  };
};

