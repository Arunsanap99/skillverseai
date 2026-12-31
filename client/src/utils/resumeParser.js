/**
 * SkillVerse AI - Client-Side Resume Extractor & Parser
 * Extracts real text (and clickable hyperlinks) from PDF/TXT/JSON files
 * and parses it into structured Resume data with zero dummy fallbacks.
 */

const SECTION_KEYWORDS = [
  { key: 'summary', regex: /^(?:professional\s+summary|career\s+summary|summary|about\s+me|objective|career\s+objective|profile)$/i },
  { key: 'experience', regex: /^(?:work\s*&\s*internship\s+experience|work\s+experience|professional\s+experience|internship\s+experience|experience|employment(?:\s+history)?|work\s+history|positions?\s+of\s+responsibility)$/i },
  { key: 'education', regex: /^(?:education|academic\s+background|academics|qualifications)$/i },
  { key: 'skills', regex: /^(?:technical\s+skills|core\s+skills|skills\s*&\s*tech\s*stack|skills\s+and\s+tools|skills|technologies|tech\s+stack|competencies)$/i },
  { key: 'projects', regex: /^(?:key\s+projects|academic\s+projects|personal\s+projects|technical\s+projects|projects)$/i },
  { key: 'certifications', regex: /^(?:certifications?\s*&\s*licenses?|certifications?|licenses?\s*&\s*certifications?|certificates?)$/i },
  { key: 'achievements', regex: /^(?:honors?\s*&\s*achievements?|achievements?|honors?|awards?(?:\s*&\s*honors?)?|accomplishments?)$/i },
  { key: 'languages', regex: /^(?:languages?|spoken\s+languages?)$/i },
  { key: 'courses', regex: /^(?:relevant\s+coursework|coursework|courses?)$/i },
  { key: 'extracurricular', regex: /^(?:extracurricular(?:\s+activities)?|leadership|activities|volunteering)$/i },
  { key: 'publications', regex: /^(?:publications?|research\s+papers?)$/i },
];

const DATE_RANGE_REGEX =
  /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*(?:[-–—]+|to)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}|Present|Current|Ongoing|Till\s+Date)/i;

const BULLET_PREFIX_REGEX = /^(?:[•●▪▸◦‣\-\*–—]|o\s+)\s*/;

const KNOWN_SKILL_CATEGORIES = [
  'Languages',
  'Programming Languages',
  'Languages & Core',
  'Frontend',
  'Frontend & UI',
  'Backend',
  'Backend & Cloud',
  'Databases',
  'Database',
  'Tools',
  'Developer Tools',
  'DevOps',
  'DevOps & Tooling',
  'Cloud',
  'Cloud & DevOps',
  'Frameworks',
  'Libraries',
  'AI/ML',
  'ML/AI',
  'Data Science',
  'Soft Skills',
  'Core Skills',
  'Other',
];

const isBulletLine = (line) => /^[•●▪▸◦‣]/.test(line) || /^[-–—\*]\s+\S/.test(line);
const stripBullet = (line) => line.replace(BULLET_PREFIX_REGEX, '').trim();

const matchSectionHeading = (line) => {
  const cleaned = line
    .replace(/[:\-–—_]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length > 48) return null;
  const found = SECTION_KEYWORDS.find((s) => s.regex.test(cleaned));
  return found ? found.key : null;
};

const splitDateRange = (str) => {
  const m = (str || '').match(DATE_RANGE_REGEX);
  if (!m) return { startDate: '', endDate: '', currentlyWorking: false, matched: '' };
  const endRaw = m[2].trim();
  const isPresent = /present|current|ongoing|till\s+date/i.test(endRaw);
  return {
    startDate: m[1].trim(),
    endDate: isPresent ? 'Present' : endRaw,
    currentlyWorking: isPresent,
    matched: m[0],
  };
};

const extractLocationFromTail = (text) => {
  if (!text) return { main: '', location: '' };
  // Matches trailing short city/state token separated by 2+ spaces or tab
  const parts = text.split(/\t|\s{2,}/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const tail = parts[parts.length - 1];
    if (tail.length <= 36 && !DATE_RANGE_REGEX.test(tail)) {
      return {
        main: parts.slice(0, -1).join(' ').trim(),
        location: tail,
      };
    }
  }
  return { main: text.trim(), location: '' };
};

/**
 * Extract readable text lines and hyperlink URLs from a PDF File using pdfjs-dist.
 * Preserves line reading order via Y-coordinate grouping.
 */
export const extractTextFromPdfFile = async (file) => {
  const pdfjsLib = await import('pdfjs-dist');
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const allLines = [];
  const extractedLinks = new Set();

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);

    // Collect clickable hyperlinks (Portfolio, GitHub, LinkedIn, etc.)
    try {
      const annotations = await page.getAnnotations();
      annotations.forEach((ann) => {
        if (ann.subtype === 'Link' && ann.url) {
          extractedLinks.add(String(ann.url).trim());
        }
      });
    } catch (_) {
      // Ignore annotation read failures
    }

    const textContent = await page.getTextContent();
    const rowBuckets = [];

    textContent.items.forEach((item) => {
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str.trim()) return;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;
      const width = item.width ?? 0;

      // Group items within 3.5pt vertically into the same line
      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ x, width, str });
    });

    // Sort lines top-to-bottom
    rowBuckets.sort((a, b) => b.y - a.y);

    rowBuckets.forEach((bucket) => {
      bucket.items.sort((a, b) => a.x - b.x);
      let lineStr = '';
      let prevEnd = null;
      bucket.items.forEach((item) => {
        const piece = item.str;
        if (prevEnd !== null) {
          const gap = item.x - prevEnd;
          if (gap > 14) {
            lineStr += '   '; // preserve column/right-aligned separation
          } else if (gap > 1.5 && !lineStr.endsWith(' ') && !piece.startsWith(' ')) {
            lineStr += ' ';
          }
        }
        lineStr += piece;
        prevEnd = item.x + (item.width || 0);
      });
      const trimmed = lineStr.replace(/\u00a0/g, ' ').trim();
      if (trimmed) allLines.push(trimmed);
    });
  }

  return {
    text: allLines.join('\n'),
    links: Array.from(extractedLinks),
  };
};

/**
 * Unified file extractor for UploadResumeModal.
 * Returns { text, links, json }
 */
export const extractTextFromResumeFile = async (file) => {
  const name = (file?.name || '').toLowerCase();
  if (name.endsWith('.pdf') || file?.type === 'application/pdf') {
    const { text, links } = await extractTextFromPdfFile(file);
    return { text, links, json: null };
  }
  if (name.endsWith('.json') || file?.type === 'application/json') {
    const raw = await file.text();
    try {
      return { text: raw, links: [], json: JSON.parse(raw) };
    } catch (_) {
      return { text: raw, links: [], json: null };
    }
  }
  if (name.endsWith('.txt') || name.endsWith('.md') || file?.type?.startsWith('text/')) {
    const raw = await file.text();
    return { text: raw, links: [], json: null };
  }
  // Unsupported binary (e.g. .docx without server extraction): return empty so caller can show helpful message
  return { text: '', links: [], json: null, unsupportedBinary: true };
};

/**
 * Parse Education section lines into structured entries.
 */
const parseEducationSection = (lines = []) => {
  if (lines.length === 0) return [];
  const entries = [];
  let current = null;

  const isScoreToken = (s) => /^(?:\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?)?\s*(?:cgpa|gpa|%)?|\d{1,3}(?:\.\d+)?%)$/i.test(s.trim());
  const isDegreeLine = (s) => /\b(b\.?\s*tech|m\.?\s*tech|b\.?\s*e\.?|m\.?\s*e\.?|b\.?\s*sc|m\.?\s*sc|b\.?\s*com|bca|mca|mba|ph\.?\s*d|bachelor|master|diploma|secondary|higher\s+secondary|class\s+x|class\s+xii|hsc|ssc|cbse|icse)\b/i.test(s);

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;
    const cols = line.split(/\t|\s{2,}/).map((c) => c.trim()).filter(Boolean);
    const dateInfo = splitDateRange(line);

    if (isDegreeLine(line)) {
      if (!current) {
        current = {
          institution: '',
          degree: '',
          fieldOfStudy: '',
          location: '',
          startDate: '',
          endDate: '',
          score: '',
          description: '',
        };
        entries.push(current);
      }

      // Extract degree/field vs location/date
      let leftText = line;
      if (dateInfo.matched) {
        current.startDate = dateInfo.startDate;
        current.endDate = dateInfo.endDate;
        leftText = leftText.replace(dateInfo.matched, '').replace(/[•|·,]+$/g, '').trim();
      }
      if (cols.length >= 2) {
        const rightCol = cols[cols.length - 1];
        leftText = cols.slice(0, -1).join(' ').trim();
        const rightNoDate = rightCol.replace(DATE_RANGE_REGEX, '').replace(/[•|·,\s]+$/g, '').trim();
        if (rightNoDate && !isScoreToken(rightNoDate)) {
          current.location = rightNoDate;
        } else if (rightNoDate && isScoreToken(rightNoDate) && !current.score) {
          current.score = rightNoDate;
        }
      }
      // Split degree and field of study on comma or "in"
      const degreeInMatch = leftText.match(/^(.+?)\s+in\s+(.+)$/i);
      const degreeCommaMatch = leftText.match(/^([^,]+),\s*(.+)$/);
      if (degreeInMatch) {
        current.degree = degreeInMatch[1].trim();
        current.fieldOfStudy = degreeInMatch[2].trim();
      } else if (degreeCommaMatch) {
        current.degree = degreeCommaMatch[1].trim();
        current.fieldOfStudy = degreeCommaMatch[2].trim();
      } else {
        current.degree = leftText.trim();
      }
      return;
    }

    // Score/CGPA line or institution + right-aligned score
    if (!current || (current.degree && !isBulletLine(line) && !/cgpa|gpa|percent|score/i.test(line))) {
      // Start a new education entry
      current = {
        institution: '',
        degree: '',
        fieldOfStudy: '',
        location: '',
        startDate: dateInfo.startDate,
        endDate: dateInfo.endDate,
        score: '',
        description: '',
      };
      entries.push(current);

      let instText = line;
      if (dateInfo.matched) {
        instText = instText.replace(dateInfo.matched, '').trim();
      }
      if (cols.length >= 2) {
        const tail = cols[cols.length - 1].replace(DATE_RANGE_REGEX, '').trim();
        if (isScoreToken(tail) || /cgpa|gpa|%/i.test(tail)) {
          current.score = tail;
          current.institution = cols.slice(0, -1).join(' ').trim();
        } else {
          current.location = tail;
          current.institution = cols.slice(0, -1).join(' ').trim();
        }
      } else {
        current.institution = instText;
      }
      return;
    }

    // Otherwise treat as description/score continuation
    if (isScoreToken(line) || /\b(?:cgpa|gpa|percentage)\b/i.test(line)) {
      if (!current.score) current.score = line;
      else current.description = [current.description, line].filter(Boolean).join(' ');
    } else {
      if (dateInfo.matched && !current.startDate) {
        current.startDate = dateInfo.startDate;
        current.endDate = dateInfo.endDate;
      }
      const cleanedDesc = stripBullet(line);
      current.description = [current.description, cleanedDesc].filter(Boolean).join(' ');
    }
  });

  return entries.filter((e) => e.institution || e.degree);
};

/**
 * Parse Skills section into categorized groups preserving exact user items.
 */
const parseSkillsSection = (lines = []) => {
  if (lines.length === 0) return [];
  const categories = [];
  const catRegex = new RegExp(`^(${KNOWN_SKILL_CATEGORIES.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:\\s*[:\\-–]\\s*(.*))?$`, 'i');

  let pendingCategories = [];

  const pushSkills = (category, rawItems) => {
    const items = rawItems
      .split(/[,|•;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 50);
    if (items.length === 0) return;
    const existing = categories.find((c) => c.category.toLowerCase() === category.toLowerCase());
    if (existing) {
      items.forEach((it) => {
        if (!existing.skills.some((ex) => ex.toLowerCase() === it.toLowerCase())) {
          existing.skills.push(it);
        }
      });
    } else {
      categories.push({ category, skills: items });
    }
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    // Handle 2-column paired headers like "Frontend    Backend"
    const cols = line.split(/\t|\s{2,}/).map((c) => c.trim()).filter(Boolean);
    if (cols.length >= 2 && cols.every((c) => catRegex.test(c) && !c.includes(':'))) {
      pendingCategories = cols.map((c) => c.replace(/[:\-–]+$/, '').trim());
      return;
    }

    // Handle 2-column paired skill values matching pendingCategories
    if (pendingCategories.length >= 2 && cols.length === pendingCategories.length) {
      pendingCategories.forEach((cat, idx) => {
        pushSkills(cat, cols[idx]);
      });
      pendingCategories = [];
      return;
    }

    // Handle "Category: item1, item2" on a single line
    const inlineColon = line.match(/^([^:]{2,32}):\s*(.+)$/);
    if (inlineColon) {
      pushSkills(inlineColon[1].trim(), inlineColon[2].trim());
      pendingCategories = [];
      return;
    }

    // Handle standalone category heading line like "Frontend"
    const singleCat = line.match(catRegex);
    if (singleCat && !singleCat[2]) {
      pendingCategories = [singleCat[1].trim()];
      return;
    }

    // Handle skill list line following a standalone category heading
    if (pendingCategories.length === 1) {
      pushSkills(pendingCategories[0], line);
      pendingCategories = [];
      return;
    }

    // Fallback: collect into "Technical Skills"
    pushSkills('Technical Skills', line);
  });

  return categories.filter((c) => c.skills.length > 0);
};

/**
 * Parse Experience section into multiple accurate entries.
 */
const parseExperienceSection = (lines = []) => {
  if (lines.length === 0) return [];
  const entries = [];
  let current = null;

  const isCompanyHint = (s) =>
    /\b(pvt\.?\s*ltd\.?|inc\.?|llc|ltd\.?|technologies|solutions|systems|labs|corp|company|e-cell|club|society|institute|college|university|foundation|studio|digital|software)\b/i.test(s);

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (isBulletLine(line)) {
      if (!current) {
        current = {
          company: '',
          position: '',
          location: '',
          employmentType: '',
          startDate: '',
          endDate: '',
          currentlyWorking: false,
          responsibilities: [],
          technologies: [],
        };
        entries.push(current);
      }
      current.responsibilities.push(stripBullet(line));
      return;
    }

    const dateInfo = splitDateRange(line);
    const cols = line.split(/\t|\s{2,}/).map((c) => c.trim()).filter(Boolean);

    if (dateInfo.matched) {
      const leftPart = line.replace(dateInfo.matched, '').replace(/\s{2,}/g, ' ').trim();
      if (current && !current.position) {
        current.position = leftPart;
        current.startDate = dateInfo.startDate;
        current.endDate = dateInfo.endDate;
        current.currentlyWorking = dateInfo.currentlyWorking;
      } else if (current && current.responsibilities.length === 0 && current.position) {
        // Secondary role title & date under the same organization (e.g. PR Lead + Event's Team Member)
        current.position = `${current.position} / ${leftPart}`;
        if (!current.startDate) {
          current.startDate = dateInfo.startDate;
          current.endDate = dateInfo.endDate;
          current.currentlyWorking = dateInfo.currentlyWorking;
        }
      } else {
        // New entry starting directly with position + date
        const { main, location } = extractLocationFromTail(leftPart);
        current = {
          company: '',
          position: main,
          location,
          employmentType: /intern/i.test(main) ? 'Internship' : '',
          startDate: dateInfo.startDate,
          endDate: dateInfo.endDate,
          currentlyWorking: dateInfo.currentlyWorking,
          responsibilities: [],
          technologies: [],
        };
        entries.push(current);
      }
      if (current && /intern/i.test(current.position) && !current.employmentType) {
        current.employmentType = 'Internship';
      }
      return;
    }

    // Non-bullet, non-date line: likely a Company + Location header (or continuation of last bullet)
    if (
      !current ||
      current.responsibilities.length > 0 ||
      isCompanyHint(line) ||
      cols.length >= 2
    ) {
      const { main, location } = extractLocationFromTail(line);
      current = {
        company: main,
        position: '',
        location,
        employmentType: '',
        startDate: '',
        endDate: '',
        currentlyWorking: false,
        responsibilities: [],
        technologies: [],
      };
      entries.push(current);
    } else {
      // Continuation of previous line (e.g., wrapped bullet text)
      if (current.responsibilities.length > 0) {
        current.responsibilities[current.responsibilities.length - 1] += ` ${line}`;
      } else if (!current.position) {
        current.position = line;
      }
    }
  });

  return entries.filter((e) => e.company || e.position || e.responsibilities.length > 0);
};

/**
 * Parse Projects section into multiple accurate entries.
 */
const parseProjectsSection = (lines = []) => {
  if (lines.length === 0) return [];
  const entries = [];
  let current = null;

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (isBulletLine(line)) {
      if (!current) {
        current = {
          title: '',
          description: '',
          bullets: [],
          technologies: [],
          duration: '',
          github: '',
          liveDemo: '',
        };
        entries.push(current);
      }
      current.bullets.push(stripBullet(line));
      return;
    }

    const dateInfo = splitDateRange(line);
    const isShortHeading =
      line.length <= 95 &&
      !line.endsWith('.') &&
      (!current || current.bullets.length > 0 || current.description.length > 0);

    if (isShortHeading || dateInfo.matched) {
      const titleClean = dateInfo.matched
        ? line.replace(dateInfo.matched, '').replace(/[|•\-–—\s]+$/, '').trim()
        : line;
      current = {
        title: titleClean,
        description: '',
        bullets: [],
        technologies: [],
        duration: dateInfo.matched ? dateInfo.matched.trim() : '',
        github: '',
        liveDemo: '',
      };
      entries.push(current);
    } else if (current) {
      // Continuation of wrapped bullet or description
      if (current.bullets.length > 0) {
        current.bullets[current.bullets.length - 1] += ` ${line}`;
      } else {
        current.description = [current.description, line].filter(Boolean).join(' ');
      }
    }
  });

  return entries
    .map((p) => {
      const desc = p.bullets.length > 0
        ? p.bullets.map((b) => `• ${b}`).join('\n')
        : p.description;
      return {
        title: p.title || 'Project',
        description: desc,
        technologies: p.technologies,
        duration: p.duration,
        github: p.github,
        liveDemo: p.liveDemo,
      };
    })
    .filter((p) => p.title || p.description);
};

/**
 * Parse Achievements section into structured entries.
 */
const parseAchievementsSection = (lines = []) => {
  if (lines.length === 0) return [];
  const entries = [];
  let current = null;

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (isBulletLine(line)) {
      entries.push({
        title: stripBullet(line),
        issuer: '',
        date: '',
        description: '',
      });
      current = null;
      return;
    }

    const isTitleLine =
      line.length <= 65 &&
      !line.endsWith('.') &&
      (/\b(?:rank|air-?\d+|winner|runner-?up|1st|2nd|3rd|finalist|award|medal|hackathon|nec|wec|scholarship|\d{4})\b/i.test(line) ||
        !current ||
        Boolean(current.description));

    if (isTitleLine) {
      const yearMatch = line.match(/\b(20\d{2}|19\d{2})\b/);
      current = {
        title: line,
        issuer: '',
        date: yearMatch ? yearMatch[1] : '',
        description: '',
      };
      entries.push(current);
    } else if (current) {
      if (!current.issuer && line.length <= 60 && !line.endsWith('.')) {
        current.issuer = line;
      } else {
        current.description = [current.description, line].filter(Boolean).join(' ');
      }
    }
  });

  return entries.filter((a) => a.title || a.description);
};

/**
 * Parse Certifications section into structured entries.
 */
const parseCertificationsSection = (lines = []) => {
  if (lines.length === 0) return [];
  return lines
    .map((raw) => stripBullet(raw))
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/\s*(?:[-–—|]|\bby\b)\s*/i).filter(Boolean);
      const yearMatch = line.match(/\b(20\d{2}|19\d{2})\b/);
      return {
        name: parts[0] || line,
        issuer: parts[1] || '',
        issueDate: yearMatch ? yearMatch[1] : '',
        credentialId: '',
        credentialUrl: '',
      };
    });
};

/**
 * Parse raw extracted resume text into structured Resume data (no dummy fallbacks).
 */
export const parseResumeText = (rawText, extractedLinks = []) => {
  const empty = {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    portfolio: '',
    linkedin: '',
    github: '',
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
    courses: [],
    extracurricular: [],
    publications: [],
  };

  if (!rawText || typeof rawText !== 'string') return empty;

  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return empty;

  const allText = `${rawText}\n${(extractedLinks || []).join('\n')}`;

  // 1. Contact info extraction
  const emailMatch = allText.match(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';

  const phoneMatch = allText.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4,5}/);
  const phone =
    phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10 && phoneMatch[0].replace(/\D/g, '').length <= 13
      ? phoneMatch[0].trim()
      : '';

  // 2. Social & portfolio URLs from both text and PDF link annotations
  const urlCandidates = [
    ...(extractedLinks || []),
    ...(rawText.match(/https?:\/\/[^\s,)>]+/gi) || []),
  ];

  let linkedin = '';
  let github = '';
  let portfolio = '';
  urlCandidates.forEach((u) => {
    const clean = u.trim().replace(/[.,;]+$/, '');
    if (/linkedin\.com/i.test(clean) && !linkedin) linkedin = clean;
    else if (/github\.com/i.test(clean) && !github) github = clean;
    else if (/^https?:\/\//i.test(clean) && !/mailto:/i.test(clean) && !portfolio) portfolio = clean;
  });

  if (!linkedin) {
    const m = rawText.match(/linkedin\.com\/in\/[\w-]+/i);
    if (m) linkedin = `https://${m[0]}`;
  }
  if (!github) {
    const m = rawText.match(/github\.com\/[\w-]+/i);
    if (m) github = `https://${m[0]}`;
  }

  // 3. Split document into sections
  const sections = { header: [] };
  let currentSection = 'header';
  lines.forEach((line) => {
    const matchedKey = matchSectionHeading(line);
    if (matchedKey) {
      currentSection = matchedKey;
      if (!sections[currentSection]) sections[currentSection] = [];
    } else {
      if (!sections[currentSection]) sections[currentSection] = [];
      sections[currentSection].push(line);
    }
  });

  // 4. Parse header block: Name, Headline, Contact line (extract location), and implicit Summary
  const headerLines = sections.header || [];
  let fullName = '';
  let headline = '';
  let location = '';
  const implicitSummaryLines = [];

  let stage = 'name';
  headerLines.forEach((line) => {
    const isContactLine =
      line.includes('@') ||
      Boolean(phone && line.includes(phone.replace(/\s+/g, ''))) ||
      /\b\d{10}\b/.test(line) ||
      /\b(linkedin|github|portfolio)\b/i.test(line);

    if (stage === 'name') {
      if (!isContactLine && line.length <= 50) {
        fullName = line.replace(/[^a-zA-Z\s.'-]/g, '').trim();
        stage = 'headline';
      } else {
        stage = 'summary';
      }
      return;
    }

    if (stage === 'headline') {
      if (isContactLine) {
        // Extract city/location left after stripping email, phone, and link labels
        const locCandidate = line
          .replace(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g, '')
          .replace(/(?:\+?\d{1,3}[-.\s]?)?\d{10}/g, '')
          .replace(/\b(portfolio|github|linkedin|website|email|phone)\b/gi, '')
          .replace(/[|•·,]+/g, ' ')
          .replace(/\s{2,}/g, ' ')
          .trim();
        if (locCandidate && locCandidate.length <= 40) location = locCandidate;
        stage = 'summary';
        return;
      }
      if (
        line.length <= 110 &&
        (/[|•·]/.test(line) || /(engineer|developer|architect|designer|scientist|analyst|student|intern|enthusiast|aspiring|lead|manager)/i.test(line))
      ) {
        headline = line;
        stage = 'contact';
        return;
      }
      implicitSummaryLines.push(line);
      stage = 'summary';
      return;
    }

    if (stage === 'contact') {
      if (isContactLine) {
        const locCandidate = line
          .replace(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g, '')
          .replace(/(?:\+?\d{1,3}[-.\s]?)?\d{10}/g, '')
          .replace(/\b(portfolio|github|linkedin|website|email|phone)\b/gi, '')
          .replace(/[|•·,]+/g, ' ')
          .replace(/\s{2,}/g, ' ')
          .trim();
        if (locCandidate && locCandidate.length <= 40) location = locCandidate;
        stage = 'summary';
        return;
      }
      implicitSummaryLines.push(line);
      stage = 'summary';
      return;
    }

    if (stage === 'summary') {
      implicitSummaryLines.push(line);
    }
  });

  const explicitSummary = (sections.summary || []).join(' ').trim();
  const summary = explicitSummary || implicitSummaryLines.join(' ').trim();

  // 5. Parse all structured sections faithfully
  return {
    fullName,
    headline,
    email,
    phone,
    location,
    website: portfolio,
    portfolio,
    linkedin,
    github,
    summary,
    experience: parseExperienceSection(sections.experience || []),
    education: parseEducationSection(sections.education || []),
    skills: parseSkillsSection(sections.skills || []),
    projects: parseProjectsSection(sections.projects || []),
    certifications: parseCertificationsSection(sections.certifications || []),
    achievements: parseAchievementsSection(sections.achievements || []),
    languages: (sections.languages || []).flatMap((l) => l.split(/[,|•;]+/)).map((l) => l.trim()).filter(Boolean),
    courses: (sections.courses || []).map((l) => ({ title: stripBullet(l), institution: '', date: '', description: '' })).filter((c) => c.title),
    extracurricular: (sections.extracurricular || []).map((l) => ({ title: stripBullet(l), role: '', organization: '', duration: '', description: '' })).filter((e) => e.title),
    publications: (sections.publications || []).map((l) => ({ title: stripBullet(l), publisher: '', date: '', link: '', description: '' })).filter((p) => p.title),
  };
};
