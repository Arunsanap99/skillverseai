import crypto from 'crypto';
import { env } from '../../config/env.js';

/**
 * Canonical skill normalization, synonym mapping, transferable-skill graph,
 * role similarity, and hybrid vector embeddings (Gemini + deterministic fallback).
 */

export const SKILL_SYNONYMS = {
  'react.js': 'React',
  reactjs: 'React',
  'react js': 'React',
  react: 'React',
  'next.js': 'Next.js',
  nextjs: 'Next.js',
  'vue.js': 'Vue.js',
  vuejs: 'Vue.js',
  angular: 'Angular',
  angularjs: 'Angular',
  'node.js': 'Node.js',
  nodejs: 'Node.js',
  'node js': 'Node.js',
  node: 'Node.js',
  'express.js': 'Express.js',
  expressjs: 'Express.js',
  express: 'Express.js',
  js: 'JavaScript',
  javascript: 'JavaScript',
  es6: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  py: 'Python',
  python3: 'Python',
  python: 'Python',
  'c++': 'C++',
  cpp: 'C++',
  'c#': 'C#',
  csharp: 'C#',
  golang: 'Go',
  go: 'Go',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  psql: 'PostgreSQL',
  mysql: 'MySQL',
  mongo: 'MongoDB',
  mongodb: 'MongoDB',
  sql: 'SQL',
  nosql: 'NoSQL',
  redis: 'Redis',
  docker: 'Docker',
  k8s: 'Kubernetes',
  kubernetes: 'Kubernetes',
  aws: 'AWS',
  'amazon web services': 'AWS',
  gcp: 'Google Cloud',
  'google cloud': 'Google Cloud',
  azure: 'Microsoft Azure',
  tailwind: 'Tailwind CSS',
  tailwindcss: 'Tailwind CSS',
  'tailwind css': 'Tailwind CSS',
  html5: 'HTML',
  html: 'HTML',
  css3: 'CSS',
  css: 'CSS',
  git: 'Git',
  github: 'GitHub',
  'rest api': 'REST APIs',
  'rest apis': 'REST APIs',
  restful: 'REST APIs',
  graphql: 'GraphQL',
  fastapi: 'FastAPI',
  django: 'Django',
  flask: 'Flask',
  'spring boot': 'Spring Boot',
  springboot: 'Spring Boot',
  java: 'Java',
  dsa: 'Data Structures & Algorithms',
  'data structures': 'Data Structures & Algorithms',
  algorithms: 'Data Structures & Algorithms',
  ml: 'Machine Learning',
  'machine learning': 'Machine Learning',
  ai: 'Artificial Intelligence',
  llm: 'LLMs',
  llms: 'LLMs',
  figma: 'Figma',
  firebase: 'Firebase',
  'ci/cd': 'CI/CD',
  cicd: 'CI/CD',
  linux: 'Linux',
  excel: 'Excel',
  'power bi': 'Power BI',
  powerbi: 'Power BI',
  tableau: 'Tableau',
};

// Related (transferable, non-equivalent) skill clusters
export const TRANSFERABLE_GROUPS = [
  ['PostgreSQL', 'MySQL', 'SQL', 'SQLite'],
  ['MongoDB', 'NoSQL', 'Firebase', 'DynamoDB'],
  ['React', 'Next.js', 'Vue.js', 'Angular'],
  ['Node.js', 'Express.js', 'Fastify', 'NestJS'],
  ['Python', 'FastAPI', 'Django', 'Flask'],
  ['AWS', 'Google Cloud', 'Microsoft Azure'],
  ['Docker', 'Kubernetes', 'CI/CD'],
  ['Java', 'Spring Boot', 'Kotlin'],
  ['JavaScript', 'TypeScript'],
  ['Power BI', 'Tableau', 'Excel', 'Data Analysis'],
];

export const ROLE_EQUIVALENCE = {
  'frontend engineer': ['frontend developer', 'ui developer', 'ui engineer', 'react developer', 'web developer'],
  'backend engineer': ['backend developer', 'api developer', 'server engineer', 'node.js developer'],
  'full stack developer': ['full stack engineer', 'mern stack developer', 'javascript full stack', 'software engineer'],
  'software engineer': ['software developer', 'sde', 'sde-1', 'sde 1', 'associate software engineer', 'junior developer'],
  'data analyst': ['business analyst', 'bi analyst', 'analytics engineer'],
  'machine learning engineer': ['ai engineer', 'ml engineer', 'data scientist'],
  'devops engineer': ['cloud engineer', 'sre', 'site reliability engineer', 'platform engineer'],
  'qa engineer': ['test engineer', 'sdet', 'quality assurance'],
};

const KNOWN_SKILL_KEYS = Object.keys(SKILL_SYNONYMS).sort((a, b) => b.length - a.length);

export function normalizeSkill(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  return SKILL_SYNONYMS[lower] || cleaned;
}

export function normalizeSkillList(skills = []) {
  const seen = new Set();
  const out = [];
  for (const s of skills) {
    const norm = normalizeSkill(s);
    if (!norm) continue;
    const key = norm.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(norm);
    }
  }
  return out;
}

export function extractSkillsFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (!lower) return [];
  const found = [];
  for (const key of KNOWN_SKILL_KEYS) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}(?![a-z0-9+#])`, 'i');
    if (regex.test(lower)) {
      found.push(SKILL_SYNONYMS[key]);
    }
  }
  return normalizeSkillList(found);
}

export function findTransferableMatch(requiredSkill, candidateSkillsSet) {
  const normReq = normalizeSkill(requiredSkill);
  for (const group of TRANSFERABLE_GROUPS) {
    if (group.some((g) => g.toLowerCase() === normReq.toLowerCase())) {
      const match = group.find((g) => g.toLowerCase() !== normReq.toLowerCase() && candidateSkillsSet.has(g.toLowerCase()));
      if (match) return match;
    }
  }
  return null;
}

export function computeRoleSimilarity(candidateRoles = [], jobTitle = '') {
  const titleLower = String(jobTitle || '').toLowerCase();
  if (!titleLower || candidateRoles.length === 0) return 0.55;

  let best = 0;
  for (const role of candidateRoles) {
    const rLower = String(role || '').trim().toLowerCase();
    if (!rLower) continue;
    if (titleLower.includes(rLower) || rLower.includes(titleLower)) {
      best = Math.max(best, 1.0);
      continue;
    }
    for (const [canonical, aliases] of Object.entries(ROLE_EQUIVALENCE)) {
      const cluster = [canonical, ...aliases];
      const candInCluster = cluster.some((c) => rLower.includes(c) || c.includes(rLower));
      const jobInCluster = cluster.some((c) => titleLower.includes(c) || c.includes(titleLower));
      if (candInCluster && jobInCluster) {
        best = Math.max(best, 0.9);
      }
    }
    const rTokens = new Set(rLower.split(/\W+/).filter((w) => w.length > 2));
    const jTokens = titleLower.split(/\W+/).filter((w) => w.length > 2);
    const overlap = jTokens.filter((t) => rTokens.has(t)).length;
    if (jTokens.length > 0 && overlap > 0) {
      best = Math.max(best, Math.min(0.85, 0.35 + overlap / jTokens.length));
    }
  }
  return Number(best.toFixed(3));
}

/**
 * Deterministic 64-dim hashed n-gram embedding (zero external dependencies, sub-ms fallback).
 */
export function computeDeterministicEmbedding(text = '', dims = 64) {
  const vec = new Array(dims).fill(0);
  const tokens = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  if (tokens.length === 0) return vec;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const hash = crypto.createHash('md5').update(tok).digest();
    const idx = hash[0] % dims;
    const sign = hash[1] % 2 === 0 ? 1 : -1;
    vec[idx] += sign;
    if (i + 1 < tokens.length) {
      const bigram = `${tok}_${tokens[i + 1]}`;
      const bHash = crypto.createHash('md5').update(bigram).digest();
      vec[bHash[0] % dims] += (bHash[1] % 2 === 0 ? 0.6 : -0.6);
    }
  }
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}

let geminiEmbedDisabled = false;

export async function generateTextEmbedding(text = '') {
  const clean = String(text || '').trim().slice(0, 3000);
  if (!clean) return { vector: computeDeterministicEmbedding(''), provider: 'deterministic', version: 'det-v1' };

  const apiKey = env.GEMINI_API_KEY || env.AI_API_KEY;
  if (apiKey && !geminiEmbedDisabled && process.env.NODE_ENV !== 'test') {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(3500),
        body: JSON.stringify({
          model: 'models/text-embedding-004',
          content: { parts: [{ text: clean }] },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const values = json?.embedding?.values;
        if (Array.isArray(values) && values.length > 0) {
          return { vector: values, provider: 'gemini', version: 'text-embedding-004' };
        }
      } else if (res.status === 404 || res.status === 403 || res.status === 401) {
        geminiEmbedDisabled = true;
      }
    } catch {
      // Fallback cleanly to deterministic embedding
    }
  }

  return {
    vector: computeDeterministicEmbedding(clean),
    provider: 'deterministic',
    version: 'det-v1',
  };
}

export function cosineSimilarity(vecA = [], vecB = []) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (!denom) return 0;
  return Math.max(0, Math.min(1, (dot / denom + 1) / 2));
}
