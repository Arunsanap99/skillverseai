/**
 * SkillVerse AI — Portfolio AI Service (Phase 2)
 *
 * Generates portfolio content with Gemini, strictly grounded in user-supplied data.
 * Never invents projects, experience, or achievements. Falls back to deterministic
 * copy when the AI provider is unavailable.
 */

import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { geminiRAGService } from './geminiRAG.service.js';

const SYSTEM_PREFIX = `You are an expert portfolio copywriter for SkillVerse AI.
STRICT GROUNDING RULES:
1. Use ONLY facts explicitly present in the user's profile data. Never invent
   projects, companies, roles, certifications, degrees, skills, or metrics.
2. Do not fabricate numbers, percentages, or dates unless present in the source.
3. Rewrite for clarity and professional tone, but preserve all factual details.
4. Output pure valid JSON only, no markdown fences, no extra prose.`;

const callGemini = async ({ systemPrompt, userPrompt, temperature = 0.3 }) => {
  try {
    const response = await geminiRAGService.generateWithGeminiOrFallback({
      systemPrompt,
      userPrompt,
      temperature,
    });
    return response?.text || null;
  } catch (err) {
    logger.warn({ err: err.message }, 'Portfolio AI generation unavailable, using fallback.');
    return null;
  }
};

const parseJson = (text) => {
  if (!text) return null;
  try {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
};

export const portfolioAiService = {
  /**
   * Generate a professional headline from the user's real profile data.
   */
  async generateHeadline(profile) {
    const skills = Array.isArray(profile.skills) ? profile.skills.map((s) => s.name || s).slice(0, 6).join(', ') : '';
    const exp = Array.isArray(profile.experiences) ? profile.experiences.slice(0, 2).map((e) => e.role).filter(Boolean).join(' + ') : '';
    const edu = Array.isArray(profile.education) ? profile.education.slice(0, 1).map((e) => e.degree).filter(Boolean).join(' · ') : '';

    const userPrompt = `Profile data (ground truth — do not invent beyond this):
Name: ${profile.fullName || ''}
Headline (current): ${profile.headline || ''}
Bio: ${profile.bio || ''}
Skills: ${skills}
Recent roles: ${exp}
Education: ${edu}

Task: Write ONE professional portfolio headline (max 120 chars) that is accurate to the data above.
Output JSON: { "headline": "string" }`;

    const text = await callGemini({
      systemPrompt: `${SYSTEM_PREFIX}\n5. Headline must not claim roles, companies, or credentials not listed above.`,
      userPrompt,
    });
    const parsed = parseJson(text);
    if (parsed?.headline) return { headline: String(parsed.headline).trim(), usedFallback: false };

    // Deterministic fallback
    const fallback = `${skills ? skills.split(', ')[0] : 'Developer'} ${exp ? `· ${exp.split(' + ')[0]}` : ''} ${edu ? `· ${edu}` : ''}`.replace(/\s+/g, ' ').trim() || 'Portfolio';
    return { headline: fallback.slice(0, 120), usedFallback: true };
  },

  /**
   * Generate a professional summary/bio from real profile data.
   */
  async generateSummary(profile) {
    const skills = Array.isArray(profile.skills) ? profile.skills.map((s) => s.name || s).slice(0, 8).join(', ') : '';
    const projects = Array.isArray(profile.projects)
      ? profile.projects.slice(0, 3).map((p) => `- ${p.title}: ${p.description}`).join('\n')
      : '';
    const exp = Array.isArray(profile.experiences)
      ? profile.experiences.slice(0, 3).map((e) => `- ${e.role} at ${e.company}: ${e.description}`).join('\n')
      : '';

    const userPrompt = `Profile data (ground truth — do not invent beyond this):
Name: ${profile.fullName || ''}
Bio: ${profile.bio || ''}
Skills: ${skills}
Projects:
${projects}
Experience:
${exp}

Task: Write a professional 3-5 sentence portfolio summary using ONLY the facts above. Do not invent metrics, companies, or achievements.
Output JSON: { "summary": "string" }`;

    const text = await callGemini({
      systemPrompt: `${SYSTEM_PREFIX}\n6. Every claim must trace to a listed skill, project, or experience above.`,
      userPrompt,
    });
    const parsed = parseJson(text);
    if (parsed?.summary) return { summary: String(parsed.summary).trim(), usedFallback: false };

    const base = [profile.headline || 'Software developer', skills ? `Skilled in ${skills}.` : '', projects ? 'Featured projects include applied technical work.' : ''].filter(Boolean).join(' ');
    return { summary: base || 'Portfolio summary.', usedFallback: true };
  },

  /**
   * Improve a single project description, keeping it factual.
   */
  async improveProjectDescription(project, profileSkills = []) {
    const techs = Array.isArray(project.technologies) ? project.technologies.join(', ') : '';
    const userPrompt = `Project (ground truth):
Title: ${project.title}
Description: ${project.description}
Technologies: ${techs}
User skills: ${profileSkills.join(', ')}

Task: Rewrite the project description to be clearer and more professional. Keep all factual details (title, technologies, scope) exactly as given. Do not invent metrics, users, or performance claims.
Output JSON: { "description": "string" }`;

    const text = await callGemini({
      systemPrompt: `${SYSTEM_PREFIX}\n7. Preserve the project title and technologies verbatim; only rephrase the description.`,
      userPrompt,
    });
    const parsed = parseJson(text);
    if (parsed?.description) return { description: String(parsed.description).trim(), usedFallback: false };

    return {
      description: project.description || `${project.title} — built with ${techs}.`,
      usedFallback: true,
    };
  },

  /**
   * Recommend templates based on skills and career goals.
   */
  async recommendTemplates(profile, goals = '') {
    const skills = Array.isArray(profile.skills) ? profile.skills.map((s) => s.name || s) : [];
    const skillText = skills.join(', ');
    const expCount = Array.isArray(profile.experiences) ? profile.experiences.length : 0;
    const projCount = Array.isArray(profile.projects) ? profile.projects.length : 0;

    const userPrompt = `User profile:
Skills: ${skillText}
Experience count: ${expCount}
Project count: ${projCount}
Career goals: ${goals}

Available template ids:
- minimal-professional-classic (clean, single-column)
- minimal-professional-editorial (serif, editorial)
- minimal-professional-sidebar (aside nav)
- modern-developer-terminal (split hero, mono)
- modern-developer-bento (bento grid)
- modern-developer-masonry (masonry project wall)
- fullstack-split-aside (aside nav full-stack)
- fullstack-timeline (career timeline)
- fullstack-tabbed (tabbed stack/experience)
- aiml-dark-premium (dark premium AI/ML)
- aiml-bento-metrics (AI/ML metrics bento)
- aiml-editorial (research editorial)
- creative-designer-fullbleed (imagery-led creative)
- creative-horizontal-scroll (horizontal project scroll)
- creative-bento (creative bento)
- uiux-tabbed (UI/UX case studies)
- uiux-masonry (Pinterest-style case studies)
- student-fresher-clean (recruitment-friendly fresher)
- student-fresher-timeline (academic timeline)
- dark-premium-neon (neon dark split hero)
- dark-premium-aside (midnight aside)
- editorial-magazine (magazine editorial)
- editorial-full-bleed-quote (quote full-bleed)
- interactive-particles (particle interactive)
- interactive-command (command palette)

Task: Recommend the 3 best template ids for this user, ordered by fit. Briefly justify each.
Output JSON: { "recommendations": [{ "id": "string", "reason": "string" }] }`;

    const text = await callGemini({
      systemPrompt: `${SYSTEM_PREFIX}\n8. Only recommend ids from the list above. Justification must reference the user's actual skills/goals.`,
      userPrompt,
    });
    const parsed = parseJson(text);
    if (parsed?.recommendations && Array.isArray(parsed.recommendations)) {
      return { recommendations: parsed.recommendations.slice(0, 3), usedFallback: false };
    }

    // Deterministic fallback recommendations
    const fallback = [];
    if (skillText.toLowerCase().includes('ai') || skillText.toLowerCase().includes('ml') || skillText.toLowerCase().includes('python')) {
      fallback.push({ id: 'aiml-dark-premium', reason: 'AI/ML skills detected — dark premium fits technical profiles.' });
    }
    if (expCount >= 2) {
      fallback.push({ id: 'fullstack-timeline', reason: 'Multiple roles — timeline shows career progression clearly.' });
    } else {
      fallback.push({ id: 'student-fresher-clean', reason: 'Early-career layout emphasizes education and skills.' });
    }
    fallback.push({ id: 'minimal-professional-classic', reason: 'Clean, safe default for any background.' });
    return { recommendations: fallback.slice(0, 3), usedFallback: true };
  },

  /**
   * Generate a full portfolio content draft from a profile (headline + summary +
   * improved project descriptions). Never invents entries.
   */
  async generateContentDraft(profile, goals = '') {
    const [headlineResult, summaryResult, templateResult] = await Promise.all([
      this.generateHeadline(profile),
      this.generateSummary(profile),
      this.recommendTemplates(profile, goals),
    ]);

    const skills = Array.isArray(profile.skills) ? profile.skills.map((s) => s.name || s) : [];
    const improvedProjects = await Promise.all(
      Array.isArray(profile.projects) ? profile.projects.map((p) => this.improveProjectDescription(p, skills)) : []
    );

    return {
      headline: headlineResult.headline,
      summary: summaryResult.summary,
      recommendations: templateResult.recommendations,
      projects: improvedProjects.map((r, i) => ({ index: i, description: r.description, usedFallback: r.usedFallback })),
      usedFallback: headlineResult.usedFallback || summaryResult.usedFallback || templateResult.usedFallback,
    };
  },
};

export default portfolioAiService;
