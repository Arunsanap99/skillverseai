#!/usr/bin/env node
/**
 * SkillVerse AI — Playwright Chromium Interview Q&A Scraper
 *
 * Extracts structured technical/HR interview Q&A pairs from public web pages
 * using headless Playwright Chromium, deduplicates against unified_interview_dataset.json,
 * and writes SkillVerse-schema JSON or JSONL for dataset expansion.
 *
 * Usage:
 *   node server/src/scripts/scrapeInterviewQuestions.js \
 *     --url https://example.com/node-interview-questions \
 *     --role "Backend Developer" \
 *     --topic "Node.js & APIs" \
 *     --out server/src/data/scraped_interview_questions.json
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import {
  UNIFIED_DATASET_PATH,
  normalizeQuestionStem,
  normalizeDifficulty,
  normalizeRole,
} from '../services/interviewIngestion.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_OUT_PATH = path.resolve(__dirname, '../data/scraped_interview_questions.json');

const CHALLENGE_PATTERNS = [
  /cf-turnstile/i,
  /g-recaptcha/i,
  /h-captcha/i,
  /verify you are human/i,
  /checking your browser/i,
  /attention required!\s*\|\s*cloudflare/i,
];

function parseArgs(argv) {
  const opts = {
    urls: [],
    urlsFile: null,
    role: 'Software Engineer',
    topic: 'General Engineering',
    category: null,
    technology: null,
    difficulty: 'Intermediate',
    questionType: 'Conceptual',
    experienceLevel: 'Junior',
    questionSelector: null,
    answerSelector: null,
    out: DEFAULT_OUT_PATH,
    format: 'json',
    max: 100,
    timeoutMs: 30000,
    waitMs: 1200,
    headful: false,
    merge: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--url' && next) {
      opts.urls.push(next);
      i++;
    } else if (arg === '--urls' && next) {
      opts.urlsFile = next;
      i++;
    } else if (arg === '--role' && next) {
      opts.role = next;
      i++;
    } else if (arg === '--topic' && next) {
      opts.topic = next;
      i++;
    } else if (arg === '--category' && next) {
      opts.category = next;
      i++;
    } else if (arg === '--technology' && next) {
      opts.technology = next;
      i++;
    } else if (arg === '--difficulty' && next) {
      opts.difficulty = next;
      i++;
    } else if (arg === '--type' && next) {
      opts.questionType = next;
      i++;
    } else if (arg === '--level' && next) {
      opts.experienceLevel = next;
      i++;
    } else if (arg === '--question-selector' && next) {
      opts.questionSelector = next;
      i++;
    } else if (arg === '--answer-selector' && next) {
      opts.answerSelector = next;
      i++;
    } else if (arg === '--out' && next) {
      opts.out = path.resolve(process.cwd(), next);
      i++;
    } else if (arg === '--format' && next) {
      opts.format = next.toLowerCase();
      i++;
    } else if (arg === '--max' && next) {
      opts.max = Math.max(1, Number(next) || 100);
      i++;
    } else if (arg === '--timeout' && next) {
      opts.timeoutMs = Math.max(3000, Number(next) || 30000);
      i++;
    } else if (arg === '--wait' && next) {
      opts.waitMs = Math.max(0, Number(next) || 1200);
      i++;
    } else if (arg === '--headful') {
      opts.headful = true;
    } else if (arg === '--merge') {
      opts.merge = true;
    } else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    }
  }

  if (opts.urlsFile && fs.existsSync(opts.urlsFile)) {
    const raw = fs.readFileSync(opts.urlsFile, 'utf-8').trim();
    if (opts.urlsFile.endsWith('.json')) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) opts.urls.push(...parsed.filter((u) => typeof u === 'string'));
    } else {
      opts.urls.push(
        ...raw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('#'))
      );
    }
  }

  return opts;
}

function printUsage() {
  console.log(`Usage:
  node server/src/scripts/scrapeInterviewQuestions.js --url <url> [options]

Options:
  --url <url>                  Public URL to scrape (repeatable)
  --urls <file>                Text or JSON file listing URLs
  --role <name>                Target role (default: "Software Engineer")
  --topic <name>               Topic label (default: "General Engineering")
  --category <name>            Category override (default: derived from topic)
  --technology <name>          Technology/language tag
  --difficulty <level>         Beginner | Elementary | Intermediate | Advanced | Expert
  --question-selector <css>    Optional CSS selector for question elements
  --answer-selector <css>      Optional CSS selector for matching answer elements
  --out <path>                 Output .json or .jsonl path
  --format <json|jsonl>        Output format (default: json, or inferred from .jsonl)
  --max <n>                    Maximum scraped questions to keep (default: 100)
  --timeout <ms>               Navigation timeout in ms (default: 30000)
  --wait <ms>                  Post-load settle delay in ms (default: 1200)
  --headful                    Launch visible Chromium instead of headless
  --merge                      Append unique questions into unified_interview_dataset.json`);
}

function loadExistingStems() {
  const stems = new Set();
  if (!fs.existsSync(UNIFIED_DATASET_PATH)) return { stems, existingData: null };
  const raw = JSON.parse(fs.readFileSync(UNIFIED_DATASET_PATH, 'utf-8'));
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  for (const item of list) {
    const stem = normalizeQuestionStem(item.question);
    if (stem) stems.add(stem);
  }
  return { stems, existingData: raw };
}

function stripQuestionPrefix(text) {
  return String(text || '').replace(/^(?:Q?\d+[).:\-\s]+|Question\s*\d*[:.\s]+)/i, '').trim();
}

function toSkillVerseRecord(pair, index, opts) {
  const roleObj = normalizeRole(opts.role, opts.topic, opts.technology || '');
  const diffObj = normalizeDifficulty(opts.difficulty);
  const cleanQuestion = stripQuestionPrefix(pair.question);
  const cleanAnswer = pair.answer.replace(/\s+/g, ' ').trim();
  const roleSlug = roleObj.roleId || opts.role.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const techLabel = opts.technology || opts.topic;
  const sentences = cleanAnswer.split(/(?<=[.!?])\s+/).filter(Boolean);
  const expectedAnswer = sentences.slice(0, 2).join(' ') || cleanAnswer;
  const detailedExplanation = sentences.slice(2).join(' ') || cleanAnswer;

  return {
    questionId: `SV-WEB-${String(index + 1).padStart(4, '0')}`,
    roundId: 'TECHNICAL_ROUND_1',
    roundOrder: 1,
    roundKey: 'round_1_tech',
    roundName: 'Technical Interview - Round 1',
    category: opts.category || opts.topic,
    originalCategory: opts.topic,
    topic: opts.topic,
    technology: techLabel,
    programmingLanguage: techLabel,
    role: roleObj.roleName || opts.role,
    roleSlug,
    roles: [roleObj.roleName || opts.role],
    difficulty: diffObj.name,
    questionType: opts.questionType,
    experienceLevel: opts.experienceLevel,
    question: cleanQuestion,
    expectedAnswer,
    detailedExplanation,
    followUpQuestions: [
      `Can you share a practical production example of ${opts.topic.toLowerCase()}?`,
      'What edge cases or trade-offs would you watch out for here?',
    ],
    evaluationCriteria: [
      JSON.stringify({
        conceptualAccuracy: 40,
        explanationClarity: 25,
        practicalApplication: 25,
        edgeCasesAndTradeoffs: 10,
      }),
    ],
    commonMistakes: [
      'Giving a memorized definition without practical context.',
      'Ignoring trade-offs or failure modes.',
    ],
    tags: [roleSlug, techLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 'web-scraped'],
    sourceType: `Playwright Chromium Scraper (${new URL(pair.sourceUrl).hostname})`,
    sourceUrl: pair.sourceUrl,
    scrapedAt: new Date().toISOString(),
    verificationStatus: 'Scraped - Pending Review',
    language: 'English',
  };
}

async function extractPairsFromPage(page, sourceUrl, opts) {
  return page.evaluate(({ qSel, aSel, url }) => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const results = [];
    const seen = new Set();
    const pushPair = (q, a) => {
      const question = clean(q);
      const answer = clean(a);
      if (question.length < 12 || answer.length < 25) return;
      const key = question.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      results.push({ question, answer, sourceUrl: url });
    };

    // 1. Explicit CSS selectors when provided by the caller
    if (qSel && aSel) {
      const qNodes = [...globalThis.document.querySelectorAll(qSel)];
      const aNodes = [...globalThis.document.querySelectorAll(aSel)];
      const len = Math.min(qNodes.length, aNodes.length);
      for (let i = 0; i < len; i++) {
        pushPair(qNodes[i].innerText, aNodes[i].innerText);
      }
      if (results.length > 0) return results;
    }

    // 2. Structured JSON-LD FAQPage / QAPage schema
    for (const script of globalThis.document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent || '{}');
        const items = Array.isArray(data) ? data : [data];
        for (const item of items) {
          const entities = Array.isArray(item?.mainEntity) ? item.mainEntity : [];
          for (const ent of entities) {
            const q = ent?.name || ent?.text;
            const a = ent?.acceptedAnswer?.text || ent?.suggestedAnswer?.[0]?.text;
            if (q && a) pushPair(q, a);
          }
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    }

    // 3. Accordion <details><summary> blocks
    for (const details of globalThis.document.querySelectorAll('details')) {
      const summary = details.querySelector('summary');
      if (!summary) continue;
      const clone = details.cloneNode(true);
      const cloneSummary = clone.querySelector('summary');
      if (cloneSummary) cloneSummary.remove();
      pushPair(summary.innerText, clone.innerText);
    }

    // 4. Definition lists (<dt> + <dd>)
    for (const dt of globalThis.document.querySelectorAll('dt')) {
      const dd = dt.nextElementSibling;
      if (dd && dd.tagName === 'DD') {
        pushPair(dt.innerText, dd.innerText);
      }
    }

    // 5. Article headings (h2/h3/h4/strong/li) paired with sibling paragraphs/lists/code
    const headingNodes = globalThis.document.querySelectorAll('article h2, article h3, article h4, main h2, main h3, main h4, h2, h3');
    for (const h of headingNodes) {
      const headingText = clean(h.innerText);
      const looksLikeQuestion =
        headingText.endsWith('?') ||
        /^(?:Q?\d+[).:\s]|what|how|why|when|where|which|explain|compare|difference)/i.test(headingText);
      if (!looksLikeQuestion) continue;

      const answerParts = [];
      let el = h.nextElementSibling;
      let steps = 0;
      while (el && steps < 6) {
        if (/^H[1-4]$/.test(el.tagName)) break;
        const txt = clean(el.innerText);
        if (txt) answerParts.push(txt);
        el = el.nextElementSibling;
        steps++;
      }
      pushPair(headingText, answerParts.join(' '));
    }

    return results;
  }, { qSel: opts.questionSelector, aSel: opts.answerSelector, url: sourceUrl });
}

async function run() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.urls.length === 0) {
    printUsage();
    console.error('\nError: Provide at least one --url <url> or --urls <file>.');
    process.exit(1);
  }

  const format = opts.out.endsWith('.jsonl') || opts.format === 'jsonl' ? 'jsonl' : 'json';
  const { stems: existingStems, existingData } = loadExistingStems();
  const seenStems = new Set(existingStems);
  const scrapedRecords = [];
  const skippedDuplicates = [];
  const blockedUrls = [];

  const browser = await chromium.launch({ headless: !opts.headful });
  try {
    const context = await browser.newContext({
      viewport: { width: 1366, height: 900 },
    });
    const page = await context.newPage();

    for (const targetUrl of opts.urls) {
      if (scrapedRecords.length >= opts.max) break;
      console.log(`[Scraper] Navigating to ${targetUrl}`);
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: opts.timeoutMs });
      if (opts.waitMs > 0) await page.waitForTimeout(opts.waitMs);

      const html = await page.content();
      if (CHALLENGE_PATTERNS.some((re) => re.test(html))) {
        console.warn(`[Scraper] Blocked by anti-bot/CAPTCHA challenge on ${targetUrl}; skipping.`);
        blockedUrls.push(targetUrl);
        continue;
      }

      const pairs = await extractPairsFromPage(page, targetUrl, opts);
      console.log(`[Scraper] Extracted ${pairs.length} raw Q&A candidate(s) from ${targetUrl}`);

      for (const pair of pairs) {
        if (scrapedRecords.length >= opts.max) break;
        const cleanedQ = stripQuestionPrefix(pair.question);
        const stem = normalizeQuestionStem(cleanedQ);
        if (!stem) continue;
        if (seenStems.has(stem)) {
          skippedDuplicates.push(cleanedQ);
          continue;
        }
        seenStems.add(stem);
        scrapedRecords.push(toSkillVerseRecord({ ...pair, question: cleanedQ }, scrapedRecords.length, opts));
      }
    }
  } finally {
    await browser.close();
  }

  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  if (format === 'jsonl') {
    const lines = scrapedRecords.map((r) => JSON.stringify(r)).join('\n');
    fs.writeFileSync(opts.out, lines ? `${lines}\n` : '', 'utf-8');
  } else {
    const payload = {
      version: '1.0.0-chromium-scraped',
      generatedAt: new Date().toISOString(),
      role: opts.role,
      topic: opts.topic,
      urls: opts.urls,
      blockedUrls,
      totalQuestions: scrapedRecords.length,
      duplicatesSkipped: skippedDuplicates.length,
      questions: scrapedRecords,
    };
    fs.writeFileSync(opts.out, JSON.stringify(payload, null, 2), 'utf-8');
  }

  if (opts.merge && scrapedRecords.length > 0 && existingData && Array.isArray(existingData.questions)) {
    existingData.questions.push(...scrapedRecords);
    existingData.totalQuestions = existingData.questions.length;
    existingData.updatedAt = new Date().toISOString();
    fs.writeFileSync(UNIFIED_DATASET_PATH, JSON.stringify(existingData, null, 2), 'utf-8');
    console.log(`[Scraper] Merged ${scrapedRecords.length} new question(s) into ${UNIFIED_DATASET_PATH}`);
  }

  console.log(
    JSON.stringify(
      {
        out: opts.out,
        format,
        scrapedCount: scrapedRecords.length,
        duplicatesSkipped: skippedDuplicates.length,
        blockedUrls,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error('[Scraper] Fatal error:', err);
  process.exit(1);
});
