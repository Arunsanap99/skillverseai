/**
 * SkillVerse AI — V2.0 Resume Parser & Portfolio Copy AI Service
 *
 * - Calls Python FastAPI `parser-service` when PARSER_SERVICE_URL is configured,
 *   with automatic Node fallback (`pdf-parse` / `mammoth`) for local dev.
 * - Maps extracted resume text + hyperlink annotations into the V2.0 Portfolio JSON
 *   schema via Gemini, strictly grounded in source text.
 */

import { randomUUID } from 'crypto';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { geminiRAGService } from './geminiRAG.service.js';
import { logger } from '../config/logger.js';
import { sanitizePortfolioText } from '../validators/portfolioV2.validator.js';

const MAX_CHARS = 60000;

const cleanText = (raw = '') =>
  String(raw)
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CHARS);

const extractWithNodeFallback = async (buffer, filename = '', mimetype = '') => {
  const lower = filename.toLowerCase();
  const mime = mimetype.toLowerCase();
  if (lower.endsWith('.docx') || mime.includes('wordprocessingml')) {
    const res = await mammoth.extractRawText({ buffer });
    return { text: cleanText(res.value || ''), links: [] };
  }
  if (lower.endsWith('.pdf') || mime.includes('pdf')) {
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    await parser.destroy();
    return { text: cleanText(parsed?.text || ''), links: [] };
  }
  throw new Error('Unsupported file type. Upload a PDF or DOCX file.');
};

const heuristicBuildFromText = (text = '', links = [], ownerUid = '') => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const name = lines[0]?.slice(0, 60) || 'Your Name';
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/);
  const githubLink = links.find((l) => /github\.com/i.test(l)) || text.match(/https?:\/\/github\.com\/[A-Za-z0-9_-]+/)?.[0] || '';
  const linkedinLink = links.find((l) => /linkedin\.com/i.test(l)) || text.match(/https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/)?.[0] || '';
  const ghUsername = githubLink ? githubLink.split('/').filter(Boolean).pop() : '';

  const commonSkills = ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Java', 'SQL', 'AWS', 'Docker', 'Tailwind']
    .filter((sk) => new RegExp(`\\b${sk.replace('.', '\\.')}\\b`, 'i').test(text));

  return {
    id: `pf_${randomUUID().slice(0, 8)}`,
    ownerUid,
    name: `${name}'s Portfolio`,
    slug: '',
    customDomain: { host: '', verified: false, sslStatus: 'none' },
    templateId: 'tpl_01_bento_neo',
    status: 'draft',
    globalTheme: {
      colorPalette: { bg: '#0B0F19', surface: '#151B2B', primary: '#38BDF8', text: '#F8FAFC', muted: '#94A3B8' },
      typography: { headingFont: 'Space Grotesk', bodyFont: 'Inter', scale: '1.0' },
      spacing: 'comfortable',
      borderRadius: '12px',
      borderStyle: '1px solid rgba(255,255,255,0.08)',
    },
    sections: [
      {
        id: 'sec_hero',
        type: 'hero',
        title: 'Hero',
        visible: true,
        order: 0,
        layoutVariant: 'split-avatar',
        data: {
          name,
          headline: lines[1]?.slice(0, 100) || 'Software Engineer',
          bio: lines.slice(2, 5).join(' ').slice(0, 320),
          ctaPrimary: { label: 'View Work', url: '#sec_projects' },
        },
      },
      {
        id: 'sec_projects',
        type: 'projects',
        title: 'Projects',
        visible: true,
        order: 1,
        layoutVariant: 'bento-grid-2col',
        items: [
          {
            cardId: `card_${randomUUID().slice(0, 6)}`,
            title: 'Featured Project',
            summary: 'Imported from your resume. Click to edit details and live links.',
            tags: commonSkills.slice(0, 4),
            liveUrl: links.find((l) => !/github|linkedin/i.test(l)) || '',
            repoUrl: githubLink,
            cardStyle: null,
          },
        ],
      },
      {
        id: 'sec_experience',
        type: 'experience',
        title: 'Experience',
        visible: true,
        order: 2,
        layoutVariant: 'timeline',
        items: [],
      },
      {
        id: 'sec_skills',
        type: 'skills',
        title: 'Skills',
        visible: true,
        order: 3,
        layoutVariant: 'pill-grid',
        items: commonSkills.map((sk, idx) => ({
          cardId: `card_sk_${idx + 1}`,
          title: sk,
          category: 'Core',
          cardStyle: null,
        })),
      },
      {
        id: 'sec_contact',
        type: 'contact',
        title: 'Contact',
        visible: true,
        order: 4,
        layoutVariant: 'split-form',
        data: {
          email: emailMatch?.[0] || '',
          github: githubLink,
          linkedin: linkedinLink,
        },
      },
    ],
    widgets: {
      github: { enabled: Boolean(ghUsername), username: ghUsername, showHeatmap: true, showPinned: true },
      contactForm: { enabled: true, provider: 'resend', recipientEmail: emailMatch?.[0] || '', fields: ['name', 'email', 'message'] },
    },
    seo: {
      title: `${name} — Portfolio`,
      description: lines.slice(1, 3).join(' ').slice(0, 160),
      ogImageUrl: '',
      noIndex: false,
    },
    customCode: { headCss: '', analyticsId: '' },
    publishedRevisionId: null,
  };
};

export const portfolioV2AiService = {
  async extractResumeText({ file, resumeText }) {
    if (resumeText && String(resumeText).trim()) {
      return { text: cleanText(resumeText), links: [] };
    }
    if (!file?.buffer) {
      throw new Error('No resume file or text provided.');
    }

    const parserUrl = process.env.PARSER_SERVICE_URL;
    if (parserUrl) {
      try {
        const form = new FormData();
        const blob = new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' });
        form.append('file', blob, file.originalname || 'resume.pdf');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        const resp = await fetch(`${parserUrl.replace(/\/$/, '')}/parse`, {
          method: 'POST',
          body: form,
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (resp.ok) {
          const json = await resp.json();
          if (json?.text) return { text: cleanText(json.text), links: json.links || [] };
        }
      } catch (err) {
        logger.warn({ err: err.message }, 'FastAPI parser-service unreachable, using Node fallback.');
      }
    }

    return extractWithNodeFallback(file.buffer, file.originalname, file.mimetype);
  },

  async mapResumeToPortfolioV2({ text, links = [], ownerUid = '' }) {
    const baseDoc = heuristicBuildFromText(text, links, ownerUid);

    try {
      const prompt = `Convert this resume into structured JSON for a portfolio. Use ONLY facts from the resume.
Links found: ${links.join(', ')}
Resume text:
${text.slice(0, 16000)}

Return JSON:
{
  "name": "string",
  "headline": "string",
  "bio": "string",
  "email": "string",
  "github": "string",
  "linkedin": "string",
  "recommendedTemplates": ["tpl_01_bento_neo", "tpl_03_terminal_dev", "tpl_05_minimal_linear"],
  "skills": ["string"],
  "projects": [{ "title": "string", "summary": "string", "tags": ["string"], "liveUrl": "string", "repoUrl": "string" }],
  "experiences": [{ "role": "string", "company": "string", "duration": "string", "summary": "string" }],
  "education": [{ "title": "string", "institution": "string", "duration": "string" }]
}`;

      const res = await geminiRAGService.generateWithGeminiOrFallback({
        systemPrompt: 'You extract structured resume data into strict valid JSON without inventing any facts.',
        userPrompt: prompt,
        temperature: 0.2,
      });

      const match = res?.text?.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        const hero = baseDoc.sections.find((s) => s.type === 'hero');
        if (hero && parsed.name) {
          hero.data.name = sanitizePortfolioText(parsed.name);
          hero.data.headline = sanitizePortfolioText(parsed.headline || hero.data.headline);
          hero.data.bio = sanitizePortfolioText(parsed.bio || hero.data.bio);
          baseDoc.name = `${hero.data.name}'s Portfolio`;
        }
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          const projSec = baseDoc.sections.find((s) => s.type === 'projects');
          projSec.items = parsed.projects.slice(0, 8).map((p) => ({
            cardId: `card_${randomUUID().slice(0, 6)}`,
            title: sanitizePortfolioText(p.title || 'Project'),
            summary: sanitizePortfolioText(p.summary || ''),
            tags: Array.isArray(p.tags) ? p.tags.slice(0, 8) : [],
            liveUrl: p.liveUrl || '',
            repoUrl: p.repoUrl || '',
            cardStyle: null,
          }));
        }
        if (Array.isArray(parsed.experiences) && parsed.experiences.length > 0) {
          const expSec = baseDoc.sections.find((s) => s.type === 'experience');
          expSec.items = parsed.experiences.slice(0, 8).map((e) => ({
            cardId: `card_${randomUUID().slice(0, 6)}`,
            role: sanitizePortfolioText(e.role || 'Role'),
            company: sanitizePortfolioText(e.company || ''),
            duration: sanitizePortfolioText(e.duration || ''),
            summary: sanitizePortfolioText(e.summary || ''),
            cardStyle: null,
          }));
        }
        if (Array.isArray(parsed.skills) && parsed.skills.length > 0) {
          const skSec = baseDoc.sections.find((s) => s.type === 'skills');
          skSec.items = parsed.skills.slice(0, 24).map((sk, idx) => ({
            cardId: `card_sk_${idx + 1}`,
            title: sanitizePortfolioText(String(sk)),
            category: 'Core',
            cardStyle: null,
          }));
        }
        if (Array.isArray(parsed.recommendedTemplates) && parsed.recommendedTemplates[0]) {
          baseDoc.templateId = parsed.recommendedTemplates[0];
        }
        return { portfolio: baseDoc, recommendedTemplates: parsed.recommendedTemplates || [baseDoc.templateId] };
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Gemini resume mapping failed, returning heuristic V2 portfolio.');
    }

    return { portfolio: baseDoc, recommendedTemplates: ['tpl_01_bento_neo', 'tpl_05_minimal_linear', 'tpl_20_campus_fresher'] };
  },

  async rewriteCopy({ text, tone = 'impact' }) {
    const clean = sanitizePortfolioText(String(text || '').trim());
    if (!clean) return { rewritten: '' };

    try {
      const res = await geminiRAGService.generateWithGeminiOrFallback({
        systemPrompt: 'Rewrite portfolio copy for clarity and impact (Challenge -> Implementation -> Outcome) using ONLY facts in the input. Output JSON: { "rewritten": "string" }',
        userPrompt: `Tone: ${tone}\nText: ${clean}`,
        temperature: 0.3,
      });
      const match = res?.text?.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed?.rewritten) return { rewritten: sanitizePortfolioText(parsed.rewritten) };
      }
    } catch {
      // Fallback below
    }
    return { rewritten: clean };
  },
};
