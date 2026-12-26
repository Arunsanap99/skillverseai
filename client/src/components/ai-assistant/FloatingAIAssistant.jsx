import { createPortal } from 'react-dom';
import { voiceAgentEngine } from '../../services/voiceAgentEngine';
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SKILLIO_ROUTE_MAP, parseBackCommand, parseConfirmationReply } from '../../config/skillioActionRegistry';
import { executeActionSequence, getPageContext, getFullScreenSnapshot } from '../../services/skillioActionEngine';
import { subscribeScreenDataChanged } from '../../services/skillioCapabilityRegistry';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import katex from 'katex';
import {
  Send,
  X,
  RotateCcw,
  Square,
  Mic,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Plus,
  History,
  Layers,
  ChevronDown,
  Eye,
  Trash2,
  Minimize2,
  Maximize2,
  AudioLines,
  Code2,
  Calculator,
  Target,
  GitBranch,
  Sparkles,
  Edit3,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { cleanAssistantText, useAIAssistantStore } from '../../stores/useAIAssistantStore';
import { useAptitudeStore } from '../../stores/useAptitudeStore';
import { auth } from '../../services/firebase';
import { MermaidRenderer } from '../career/MermaidRenderer';
import { SkillioVoiceMode, MinimizedVoiceOrb, drawSkillioOrbFrame } from './SkillioVoiceMode';
import { SkillioFloatingButton, SkillioBrandMark } from './SkillioFloatingButton';
import { highlightSyntax, getLanguageMeta } from '../../utils/codeHighlighter.js';
import { skillioMemoryService } from '../../services/skillioMemoryService';
import { cn } from '../../utils/cn';

/**
 * Safe KaTeX HTML Renderer
 * Accurately parses mathematical equations while preserving LaTeX primitives (\log, \displaystyle, \frac, \approx)
 */
const renderKatex = (mathString, displayMode = false) => {
  try {
    const clean = (mathString || '')
      .trim()
      .replace(/^\\\(|\\\)$/g, '')
      .replace(/^\\\[|\\\]$/g, '')
      .trim();
    return katex.renderToString(clean, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch (err) {
    return mathString;
  }
};

/**
 * Editorial Inline Tokenizer: Renders Bold, Italic, Inline Code, Links, and Inline LaTeX Math
 * Matches ChatGPT/Claude/Gemini visual cleanliness and text contrast
 */
const renderInlineTokens = (text) => {
  if (!text) return null;

  // Pre-normalize escaped backslashes in math delimiters: \\( -> \(
  const normalized = text.replace(/\\\\([()[\]])/g, '\\$1');

  // Split by:
  // 1. Math \(...\)
  // 2. Math $...$
  // 3. Inline code `...`
  // 4. Bold **...**
  // 5. Italic *...* (bounded by non-whitespace, not preceded/followed by word chars)
  // 6. Markdown links [text](url)
  const regex = /(\\\([\s\S]*?\\\)|\$[^$\n]+\$|`[^`]+`|\*\*[^*\n]+?\*\*|(?<!\w)\*(?!\s)[^*\n]+?(?<!\s)\*(?!\w)|\[[^\]]+\]\([^)]+\))/g;
  const tokens = normalized.split(regex);

  return tokens.map((tok, idx) => {
    if (!tok) return null;

    // 1. Inline KaTeX math: \( ... \) or $ ... $
    if (
      (tok.startsWith('\\(') && tok.endsWith('\\)')) ||
      (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2)
    ) {
      let math = tok.startsWith('\\(') ? tok.slice(2, -2) : tok.slice(1, -1);
      math = math.trim();

      // Protect standalone currency numbers like $50 or $100.00
      if (/^\d+(\.\d+)?(\s*[a-zA-Z]+)?$/.test(math)) {
        return tok;
      }
      const html = renderKatex(math, false);
      return (
        <span
          key={idx}
          className="inline-math px-0.5 text-slate-900 dark:text-[#F4F6FC] font-serif"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    // 2. Inline Code: `...`
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-blue-700 dark:text-blue-400 font-mono text-[12px] font-medium border border-[#DCE3EE] dark:border-[#303C50]/60 break-all"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }

    // 3. Bold: **...**
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {tok.slice(2, -2)}
        </strong>
      );
    }

    // 4. Italic: *...* (Strict non-word boundary matching to avoid accidental paragraph blue styling)
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={idx} className="italic text-slate-800 dark:text-[#E6EDF3]">
          {tok.slice(1, -1)}
        </em>
      );
    }

    // 5. Markdown Links: [label](url)
    if (tok.startsWith('[') && tok.includes('](') && tok.endsWith(')')) {
      const match = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (match) {
        return (
          <a
            key={idx}
            href={match[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 font-medium underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            {match[1]}
          </a>
        );
      }
    }

    return <span key={idx}>{tok}</span>;
  });
};

/**
 * Syntax-Highlighted Code Container with Executive Header, Vertical Indentation Guides,
 * Transparent Glassmorphic Card & Perfect Whitespace Preservation
 */
const CodeContainer = ({ language, codeBody }) => {
  const [copied, setCopied] = useState(false);
  const cleanCode = (codeBody || '')
    .replace(/^(\s*svgCopy\s*|\s*Copy code\s*|\s*Copy\s*)\n+/i, '')
    .trimEnd();

  const meta = getLanguageMeta(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) { }
  };

  const lines = useMemo(() => cleanCode.split('\n'), [cleanCode]);

  // Dynamically determine the indentation increment (2 or 4 spaces)
  const indentStep = useMemo(() => {
    for (const l of lines) {
      const match = l.match(/^(\s+)/);
      if (match) {
        const count = match[1].length;
        if (count > 0) {
          if (count % 4 === 0) return 4;
          if (count % 2 === 0) return 2;
        }
      }
    }
    return 4;
  }, [lines]);

  return (
    <div className="w-full min-w-0 max-w-full rounded-xl border border-slate-700/60 dark:border-[#303C50] bg-slate-900/65 dark:bg-[#161D2E]/70 backdrop-blur-xl text-slate-100 overflow-hidden my-3 shadow-md transition-all">
      {/* Code Header - Slim, transparent, non-bulky */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-800/40 dark:bg-[#1B2436] border-b border-slate-700/50 dark:border-[#303C50] backdrop-blur-sm text-xs select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 shadow-sm ${meta.dotColor || 'bg-emerald-400'}`} />
          <span className="font-mono font-medium text-[11px] text-slate-300 truncate">
            {meta.name}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer text-[11px] px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] active:scale-95"
          title="Copy code to clipboard"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied</span>
            </>
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Code Body with Interactive Indentation Lines & Line Numbers */}
      <div className="py-2.5 px-3 overflow-x-auto text-[12.5px] sm:text-[13px] font-mono leading-[1.65] text-slate-200 selection:bg-emerald-500/35">
        <table className="border-collapse w-full">
          <tbody>
            {lines.map((line, lineIdx) => {
              const match = line.match(/^(\s+)/);
              const leadingSpaces = match ? match[1].length : 0;
              const indentCount = Math.floor(leadingSpaces / indentStep);
              const trimmedLine = line.slice(indentCount * indentStep);

              return (
                <tr key={lineIdx} className="hover:bg-white/[0.02] transition-colors group">
                  {/* Subtle, non-intrusive line number */}
                  <td className="pr-3 text-right text-slate-600/70 dark:text-[#77869D]/50 select-none text-[11px] w-6 shrink-0 align-top font-mono">
                    {lineIdx + 1}
                  </td>
                  {/* Code line with vertical indentation guides */}
                  <td className="whitespace-pre align-top font-mono">
                    {Array.from({ length: indentCount }).map((_, i) => (
                      <span
                        key={i}
                        className="inline-block relative select-none pointer-events-none"
                        style={{ width: `${indentStep}ch` }}
                      >
                        <span className="absolute inset-y-0 left-0 border-l border-white/[0.09] dark:border-[#303C50] group-hover:border-white/[0.18] transition-colors" />
                      </span>
                    ))}
                    <span>{highlightSyntax(trimmedLine, language)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/**
 * Executive AI Prompt Container with Dedicated Copy & Frosted Styling
 */
const PromptBlock = ({ promptText }) => {
  const [copied, setCopied] = useState(false);
  const cleanPrompt = (promptText || '')
    .replace(/^(\[PROMPT\]|Prompt:\s*)/i, '')
    .replace(/\[\/PROMPT\]$/i, '')
    .trim();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) { }
  };

  return (
    <div className="w-full min-w-0 max-w-full rounded-xl border border-indigo-500/30 dark:border-indigo-400/20 bg-indigo-50/40 dark:bg-indigo-950/20 backdrop-blur-md overflow-hidden my-3 shadow-sm transition-all">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-indigo-500/[0.08] dark:bg-[#1B2436] border-b border-indigo-500/20 dark:border-indigo-400/15 text-xs select-none">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
          <span className="font-semibold text-[11px] text-indigo-900 dark:text-indigo-200 tracking-tight">
            AI Prompt Template
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-medium">
            Ready to Copy
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-300 hover:text-indigo-950 dark:hover:text-white transition-colors cursor-pointer text-[11px] px-2 py-0.5 rounded-md bg-white/70 dark:bg-[#1B2436] hover:bg-white dark:hover:bg-[#222E45] active:scale-95 shadow-xs"
          title="Copy prompt"
          aria-label="Copy prompt"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Prompt</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3.5 text-[12.5px] sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 font-sans whitespace-pre-wrap selection:bg-indigo-500/25">
        {cleanPrompt}
      </div>
    </div>
  );
};

/**
 * Checks whether a code block contains an ASCII UI wireframe, layout diagram, or architecture structure
 */
const isWireframeOrLayout = (lang, body) => {
  const l = (lang || '').toLowerCase();
  if (['wireframe', 'layout', 'ui', 'ascii', 'architecture', 'mockup', 'structure'].includes(l)) {
    return true;
  }
  const lines = (body || '').trim().split('\n');
  if (lines.length < 3) return false;

  let pipeBorderCount = 0;
  let boxSymbolCount = 0;
  let uiKeywordCount = 0;

  const uiTerms = /\b(header|footer|sidebar|navbar|content area|card|panel|modal|input|button|login|signup|password|remember me|divider|dropdown|menu|screen|layout|form|navigation|brand name)\b/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) pipeBorderCount++;
    if (/^[+\-|┌┐└┘├┤┬┴┼═║]{4,}$/.test(trimmed)) boxSymbolCount++;
    if (uiTerms.test(trimmed)) uiKeywordCount++;
  }

  return (pipeBorderCount >= 3 || boxSymbolCount >= 2) && uiKeywordCount >= 2;
};

/**
 * Executive ChatGPT-Style UI Wireframe & Architecture Layout Container
 * Transforms raw ASCII pipe wireframes into clean, interactive nested visual UI boxes
 */
const VisualLayoutWireframe = ({ rawContent }) => {
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'raw'
  const [copied, setCopied] = useState(false);

  const cleanText = (rawContent || '').trim();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  // Parse lines of ASCII wireframe into structured layout groups
  const sections = useMemo(() => {
    const rawLines = cleanText.split('\n');
    const parsedSections = [];
    let currentSection = { title: '', items: [] };

    for (const line of rawLines) {
      // Strip border pipes, dashes, and extra whitespace
      const clean = line
        .replace(/^[\s|│+┌┐└┘├┤┬┴┼═║-]+/, '')
        .replace(/[\s|│+┌┐└┘├┤┬┴┼═║-]+$/, '')
        .trim();

      if (!clean) {
        if (currentSection.title || currentSection.items.length > 0) {
          parsedSections.push(currentSection);
          currentSection = { title: '', items: [] };
        }
        continue;
      }

      const isBullet = /^[•\-*]\s*/.test(clean);

      if (!isBullet && !currentSection.title && !clean.startsWith('•')) {
        currentSection.title = clean;
      } else {
        const itemText = clean.replace(/^[•\-*]\s*/, '').trim();
        if (itemText) {
          currentSection.items.push({
            text: itemText,
            isSubItem: line.search(/\S/) > 4 || line.includes('  •') || /^(Title|Email|Password|Remember|Forgot|Login|Divider|Sign-up):?/i.test(itemText),
          });
        }
      }
    }

    if (currentSection.title || currentSection.items.length > 0) {
      parsedSections.push(currentSection);
    }

    return parsedSections.filter((s) => s.title || s.items.length > 0);
  }, [cleanText]);

  return (
    <div className="w-full min-w-0 max-w-full rounded-2xl border border-sky-500/25 dark:border-sky-400/20 bg-slate-900/70 dark:bg-[#0b121e]/80 backdrop-blur-xl text-slate-100 overflow-hidden my-4 shadow-lg transition-all">
      {/* Container Header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-sky-500/[0.08] dark:bg-[#1B2436] border-b border-sky-500/20 dark:border-[#303C50] text-xs select-none">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-400 font-medium text-[11px]">
            <Layers className="w-3.5 h-3.5" />
            <span>UI Architecture & Layout</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800 dark:bg-[#1B2436] text-slate-400">
            Interactive Wireframe
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* View Toggle */}
          <div className="choice-buttons flex items-center text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('visual')}
              className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'visual'
                  ? 'bg-sky-600 text-white font-medium shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Visual Boxes
            </button>
            <button
              type="button"
              onClick={() => setViewMode('raw')}
              className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'raw'
                  ? 'bg-sky-600 text-white font-medium shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Raw Wireframe
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer text-[11px] px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.09] active:scale-95"
            title="Copy layout wireframe"
            aria-label="Copy layout wireframe"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Body: Simple & Clean Connected Boxes with Directional Arrows */}
      {viewMode === 'visual' ? (
        <div className="p-4 sm:p-5 flex flex-col items-center space-y-0 bg-slate-950/40">
          {sections.map((sec, sIdx) => {
            const isLast = sIdx === sections.length - 1;
            const isHeader = /header/i.test(sec.title);
            const isFooter = /footer/i.test(sec.title);

            return (
              <React.Fragment key={sIdx}>
                {/* Clean Architecture Box */}
                <div
                  className={`w-full max-w-lg rounded-xl border p-3.5 transition-all shadow-xs ${
                    isHeader
                      ? 'border-sky-500/35 bg-sky-950/20'
                      : isFooter
                      ? 'border-slate-700/60 bg-slate-900/30 text-center'
                      : 'border-slate-700/70 dark:border-[#303C50] bg-slate-800/40 dark:bg-[#1B2436]'
                  }`}
                >
                  {sec.title && (
                    <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-white/[0.06]">
                      <span className="text-xs font-semibold tracking-wide text-sky-400 dark:text-sky-300 uppercase font-mono">
                        {sec.title}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/[0.05] text-slate-400 font-mono">
                        {isHeader ? 'Top Section' : isFooter ? 'Bottom Section' : 'Layout Component'}
                      </span>
                    </div>
                  )}

                  {sec.items.length > 0 && (
                    <div className="space-y-1.5">
                      {sec.items.map((it, itIdx) => (
                        <div
                          key={itIdx}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.04] text-[12px] text-slate-200"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span className="leading-snug">{it.text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Connecting Directional Arrow between Boxes */}
                {!isLast && (
                  <div className="flex flex-col items-center my-1.5 select-none pointer-events-none">
                    <div className="w-0.5 h-3.5 bg-sky-500/40 dark:bg-sky-400/30" />
                    <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-sky-500 dark:border-t-sky-400 -mt-0.5" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <pre className="p-4 text-[12px] font-mono text-slate-300 leading-relaxed overflow-x-auto whitespace-pre selection:bg-sky-500/30">
          {cleanText}
        </pre>
      )}
    </div>
  );
};

/**
 * Senior ChatGPT/Claude/Gemini-Grade Markdown Block Tokenizer
 * Parses raw text into discrete structural blocks:
 * - Headings (#, ##, ###)
 * - Subheadings (emoji/bold section headers)
 * - Blockquotes (> ...)
 * - Unordered bullet lists (- ..., * ..., • ...)
 * - Ordered numbered lists (1. ..., 2. ...)
 * - Markdown tables (| ... |)
 * - Standard paragraphs with soft line-break preservation
 */
const parseMarkdownBlocks = (text) => {
  if (!text) return [];

  // Normalize line endings, escaped LaTeX delimiters, and inline blockquotes
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\\\\([()[\]])/g, '\\$1')
    .replace(/([^\n])\s+>\s+/g, '$1\n\n> ');

  const lines = normalized.split('\n');
  const blocks = [];
  let currentList = null; // { type: 'ul' | 'ol', items: [] }
  let currentQuote = null; // { type: 'quote', lines: [] }
  let currentTable = null; // { type: 'table', rows: [] }
  let currentParagraph = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({ type: 'p', text: currentParagraph.join('\n') });
      currentParagraph = [];
    }
  };

  const flushList = () => {
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  const flushQuote = () => {
    if (currentQuote) {
      blocks.push(currentQuote);
      currentQuote = null;
    }
  };

  const flushTable = () => {
    if (currentTable) {
      blocks.push(currentTable);
      currentTable = null;
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
    flushTable();
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // 1. Blank line -> flush active blocks
    if (!trimmed) {
      flushAll();
      continue;
    }

    // 2. Table row check: line containing '|' (either with outer pipes or inner separator)
    const isTableRow = trimmed.includes('|') && (
      (trimmed.startsWith('|') && trimmed.endsWith('|')) ||
      (currentTable && trimmed.includes('|')) ||
      /^[^\n|]+(?:\s*\|\s*[^\n|]+)+$/.test(trimmed)
    );

    if (isTableRow) {
      flushParagraph();
      flushList();
      flushQuote();
      if (!currentTable) {
        currentTable = { type: 'table', rows: [] };
      }
      currentTable.rows.push(trimmed);
      continue;
    } else if (currentTable) {
      flushTable();
    }

    // 3. Headings (#, ##, ###, ####)
    if (/^#{1,4}\s+/.test(trimmed)) {
      flushAll();
      const level = trimmed.match(/^(#{1,4})\s+/)[1].length;
      const content = trimmed.replace(/^#{1,4}\s+/, '');
      blocks.push({ type: 'h', level, text: content });
      continue;
    }

    // 4. Blockquotes (> ...)
    if (trimmed.startsWith('>')) {
      flushParagraph();
      flushList();
      if (!currentQuote) {
        currentQuote = { type: 'quote', lines: [] };
      }
      currentQuote.lines.push(trimmed.replace(/^>\s*/, ''));
      continue;
    } else if (currentQuote) {
      flushQuote();
    }

    // 5. Unordered List Items (- ..., * ..., • ...)
    if (/^[-*•]\s+/.test(trimmed)) {
      flushParagraph();
      flushQuote();
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(trimmed.replace(/^[-*•]\s+/, ''));
      continue;
    }

    // 6. Ordered List Items (1. ..., 2. ...)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      flushParagraph();
      flushQuote();
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(trimmed.replace(/^\d+[.)]\s+/, ''));
      continue;
    }

    // If we were inside a list, flush it
    if (currentList) {
      flushList();
    }

    // 7. Standalone bold section title / callout (e.g. "⚡ **Title**" or "**Title:**")
    if (
      (/^([\uD800-\uDBFF][\uDC00-\uDFFF]|\u2600-\u27BF|\u2300-\u23FF|\S+)\s*\*\*[^*]+\*\*[:]?$/.test(trimmed)) ||
      (/^\*\*[^*]+\*\*[:]?$/.test(trimmed))
    ) {
      flushParagraph();
      blocks.push({ type: 'subheading', text: trimmed });
      continue;
    }

    // 8. Normal paragraph line
    currentParagraph.push(rawLine);
  }

  flushAll();
  return blocks;
};

/**
 * Editorial Markdown, Table, Math & Mermaid Diagram Presentation
 * Displays educational explanations with ChatGPT/Gemini/Claude visual polish
 */
const FormattedMessage = ({ content, onRetry = null }) => {
  if (!content) return null;

  // Strip stray web scraping or raw LLM UI tokens and action markers
  const cleanContent = content
    .replace(/\bsvgCopy\b/gi, '')
    .replace(/\bCopy code\b/gi, '')
    .replace(/^Copy\s*$/gm, '')
    .replace(/\[Action:\s*[^\]]+\]/gi, '')
    .replace(/\[HIGH PRIORITY DIRECTIVE:[\s\S]*?\]/gi, '')
    .replace(/\[INSTRUCTION:[\s\S]*?\]/gi, '');

  // Split code blocks, display math blocks, and raw inline SVGs from prose
  const parts = cleanContent.split(/(```[\s\S]*?```|\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|<svg[\s\S]*?<\/svg>)/gi);

  return (
    <div className="w-full min-w-0 max-w-full space-y-3 text-sm leading-relaxed break-words font-sans selection:bg-indigo-500/20">
      {parts.map((part, pIdx) => {
        if (!part) return null;

        // 1. Direct SVG Vector Diagram (e.g. Venn diagrams, architecture diagrams)
        if (part.toLowerCase().startsWith('<svg') && part.toLowerCase().endsWith('</svg>')) {
          return (
            <div key={pIdx} className="my-3.5">
              <MermaidRenderer chartCode={part} minimal={true} onRetry={onRetry} />
            </div>
          );
        }

        // 2. Display KaTeX Math: $$ ... $$ or \[ ... \]
        if (
          (part.startsWith('$$') && part.endsWith('$$')) ||
          (part.startsWith('\\[') && part.endsWith('\\]'))
        ) {
          const rawMath = part.startsWith('$$') ? part.slice(2, -2) : part.slice(2, -2);
          const html = renderKatex(rawMath, true);
          return (
            <div
              key={pIdx}
              className="my-4 py-2 overflow-x-auto text-center text-slate-900 dark:text-[#F4F6FC]"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        // 3. Code Block or Mermaid / SVG Diagram
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).trim().split('\n');
          const firstLine = lines[0].trim();
          const hasLang = /^[a-zA-Z0-9_#-]+$/.test(firstLine);
          const language = hasLang ? firstLine.toLowerCase() : 'code';
          const codeBody = hasLang ? lines.slice(1).join('\n') : lines.join('\n');

          // Check if diagram: Mermaid or SVG vector diagram
          const trimmedBody = codeBody.trim();
          const isSvgDiagram =
            language === 'svg' ||
            trimmedBody.startsWith('<svg') ||
            (language === 'xml' && trimmedBody.startsWith('<svg'));

          const isMermaidDiagram =
            language === 'mermaid' ||
            language === 'flowchart' ||
            language === 'graph' ||
            /^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gitGraph|pie|mindmap|timeline|quadrantChart|C4Context|gantt|sankey|xychart)\b/i.test(trimmedBody);

          if (isSvgDiagram || isMermaidDiagram) {
            return (
              <div key={pIdx} className="my-3.5">
                <MermaidRenderer chartCode={codeBody} minimal={true} onRetry={onRetry} />
              </div>
            );
          }

          // Dedicated UI Wireframe / Layout Architecture Block
          if (isWireframeOrLayout(language, codeBody)) {
            return <VisualLayoutWireframe key={pIdx} rawContent={codeBody} />;
          }

          // Dedicated AI Prompt Block
          if (
            language === 'prompt' ||
            trimmedBody.startsWith('[PROMPT]') ||
            trimmedBody.startsWith('Prompt:')
          ) {
            return <PromptBlock key={pIdx} promptText={codeBody} />;
          }

          // Syntax Code Block
          return <CodeContainer key={pIdx} language={language} codeBody={codeBody} />;
        }

        // 3. Structured Prose formatting (Headings, Subheadings, Lists, Tables, Blockquotes, Paragraphs)
        const blocks = parseMarkdownBlocks(part);

        return (
          <div key={pIdx} className="min-w-0 max-w-full space-y-2.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            {blocks.map((block, bIdx) => {
              // Heading H1, H2, H3, H4 with ChatGPT-style breathing room
              if (block.type === 'h') {
                if (block.level === 1) {
                  return (
                    <h1
                      key={bIdx}
                      className="text-lg sm:text-[19px] font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-5 mb-2.5 pb-1.5 border-b border-[#DCE3EE] dark:border-[#303C50] leading-tight"
                    >
                      {renderInlineTokens(block.text)}
                    </h1>
                  );
                }
                if (block.level === 2) {
                  return (
                    <h2
                      key={bIdx}
                      className="text-base sm:text-[16.5px] font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-4 sm:mt-5 mb-2 leading-snug"
                    >
                      {renderInlineTokens(block.text)}
                    </h2>
                  );
                }
                if (block.level === 3) {
                  return (
                    <h3
                      key={bIdx}
                      className="text-[14px] sm:text-[15px] font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-3.5 sm:mt-4 mb-1.5 leading-snug"
                    >
                      {renderInlineTokens(block.text)}
                    </h3>
                  );
                }
                return (
                  <h4
                    key={bIdx}
                    className="text-[13.5px] sm:text-[14px] font-semibold text-slate-800 dark:text-slate-200 mt-3 mb-1.5"
                  >
                    {renderInlineTokens(block.text)}
                  </h4>
                );
              }

              // Standalone Subheading or Callout Header
              if (block.type === 'subheading') {
                return (
                  <div
                    key={bIdx}
                    className="text-[13.5px] sm:text-[14px] font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-4 mb-1.5 flex items-center gap-1.5"
                  >
                    {renderInlineTokens(block.text)}
                  </div>
                );
              }

              // Unordered Bullet List (ChatGPT / Claude Style)
              if (block.type === 'ul') {
                return (
                  <ul key={bIdx} className="space-y-2 my-3 pl-0.5">
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        className="flex items-start gap-2.5 text-slate-700 dark:text-[#C9D1D9] leading-[1.65]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                        <div className="flex-1 min-w-0">{renderInlineTokens(item)}</div>
                      </li>
                    ))}
                  </ul>
                );
              }

              // Ordered Numbered List & Roadmap Progression
              if (block.type === 'ol') {
                const isRoadmapOrPhases = block.items.some((it) =>
                  /\b(month \d+|phase \d+|step \d+|stage \d+|milestone|week \d+)\b/i.test(it)
                );

                if (isRoadmapOrPhases) {
                  return (
                    <div key={bIdx} className="my-4 relative pl-3.5 sm:pl-4 border-l-2 border-blue-500/30 dark:border-blue-400/25 space-y-2.5">
                      {block.items.map((item, itemIdx) => (
                        <div key={itemIdx} className="relative group">
                          {/* Timeline node */}
                          <div className="absolute -left-[20px] sm:-left-[23px] top-1.5 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white dark:border-[#0B0F17] shadow-xs group-hover:scale-125 transition-transform" />
                          <div className="bg-slate-50/70 dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] rounded-xl p-3 text-slate-700 dark:text-[#C9D1D9] text-[12.5px] leading-relaxed shadow-2xs">
                            {renderInlineTokens(item)}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }

                return (
                  <ol key={bIdx} className="space-y-2 my-3 pl-0.5">
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        className="flex items-start gap-2 text-slate-700 dark:text-[#C9D1D9] leading-[1.65]"
                      >
                        <span className="font-mono font-semibold text-[12px] tabular-nums text-blue-600 dark:text-blue-400 shrink-0 min-w-[20px]">
                          {itemIdx + 1}.
                        </span>
                        <div className="flex-1 min-w-0">{renderInlineTokens(item)}</div>
                      </li>
                    ))}
                  </ol>
                );
              }

              // Blockquotes: > ... (Detect prompt blockquotes)
              if (block.type === 'quote') {
                const firstLine = (block.lines[0] || '').trim();
                if (/^(\*\*prompt:\*\*|prompt:)/i.test(firstLine)) {
                  const pText = block.lines.join('\n').replace(/^(\*\*prompt:\*\*|prompt:)\s*/i, '');
                  return <PromptBlock key={bIdx} promptText={pText} />;
                }

                // Callout Alert Detection: [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION]
                const calloutMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);
                if (calloutMatch) {
                  const cType = calloutMatch[1].toUpperCase();
                  const calloutBody = [
                    firstLine.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i, ''),
                    ...block.lines.slice(1),
                  ]
                    .filter(Boolean)
                    .join('\n');

                  const calloutConfig = {
                    NOTE: { border: 'border-sky-500/40', bg: 'bg-sky-500/[0.06]', text: 'text-sky-600 dark:text-sky-400', label: 'Note' },
                    TIP: { border: 'border-emerald-500/40', bg: 'bg-emerald-500/[0.06]', text: 'text-emerald-600 dark:text-emerald-400', label: 'Tip' },
                    IMPORTANT: { border: 'border-indigo-500/40', bg: 'bg-indigo-500/[0.06]', text: 'text-indigo-600 dark:text-indigo-400', label: 'Important' },
                    WARNING: { border: 'border-amber-500/40', bg: 'bg-amber-500/[0.06]', text: 'text-amber-600 dark:text-amber-400', label: 'Warning' },
                    CAUTION: { border: 'border-rose-500/40', bg: 'bg-rose-500/[0.06]', text: 'text-rose-600 dark:text-rose-400', label: 'Caution' },
                  }[cType] || { border: 'border-emerald-500/40', bg: 'bg-emerald-500/[0.06]', text: 'text-emerald-600', label: 'Note' };

                  return (
                    <div
                      key={bIdx}
                      className={`my-3 p-3.5 rounded-xl border-l-4 ${calloutConfig.border} ${calloutConfig.bg} backdrop-blur-xs text-xs space-y-1`}
                    >
                      <div className={`font-semibold uppercase tracking-wider text-[11px] ${calloutConfig.text} flex items-center gap-1.5`}>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{calloutConfig.label}</span>
                      </div>
                      <div className="text-slate-700 dark:text-[#A8B5CA] leading-relaxed text-[12.5px]">
                        {renderInlineTokens(calloutBody)}
                      </div>
                    </div>
                  );
                }

                return (
                  <blockquote
                    key={bIdx}
                    className="border-l-2 border-blue-500/40 dark:border-blue-400/30 bg-blue-500/[0.03] rounded-r-lg py-1 pl-3.5 my-3 text-slate-600 dark:text-[#B4BFD6] text-[13px] leading-relaxed space-y-1"
                  >
                    {block.lines.map((line, lIdx) => (
                      <div key={lIdx}>{renderInlineTokens(line)}</div>
                    ))}
                  </blockquote>
                );
              }

              // Responsive Markdown Comparison Table
              if (block.type === 'table') {
                const parseRow = (line) => {
                  const cleaned = (line || '').trim();
                  const withoutPipes = cleaned.replace(/^\|/, '').replace(/\|$/, '');
                  return withoutPipes.split('|').map((c) => c.trim());
                };

                const headers = parseRow(block.rows[0]);
                const isDivider = block.rows[1] && /^[\s|:-]+$/.test(block.rows[1]);
                const rows = (isDivider ? block.rows.slice(2) : block.rows.slice(1)).map(parseRow);

                return (
                  <div
                    key={bIdx}
                    className="overflow-x-auto my-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white/80 dark:bg-[#161D2E]/80 backdrop-blur-md shadow-sm"
                  >
                    <table className="w-full min-w-[18rem] text-left border-collapse text-[13px] leading-5 [&_td]:align-top [&_td:first-child]:font-medium [&_tbody_tr:nth-child(even)]:bg-indigo-500/5">
                      <thead>
                        <tr className="bg-indigo-50 dark:bg-indigo-400/10 border-b border-[#DCE3EE] dark:border-[#303C50]">
                          {headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-3.5 py-2.5 font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight uppercase text-[11px]"
                            >
                              {renderInlineTokens(h)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#303C50]">
                        {rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={`transition-colors hover:bg-blue-500/[0.04] ${rIdx % 2 === 0
                                ? 'bg-transparent'
                                : 'bg-slate-50/50 dark:bg-white/[0.015]'
                              }`}
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-3.5 py-2.5 text-slate-700 dark:text-[#C9D1D9] align-top"
                              >
                                {renderInlineTokens(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              }

              // Normal Educational Paragraphs with line breaks
              return (
                <div key={bIdx} className="text-slate-700 dark:text-[#C9D1D9] leading-[1.65] space-y-1.5">
                  {block.text.split('\n').map((line, lIdx) => (
                    <p key={lIdx}>{renderInlineTokens(line)}</p>
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

function WelcomeOrb({ onClick }) {
  const canvas = useRef(null);
  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    if (!ctx) return;
    const draw = () => drawSkillioOrbFrame(ctx, {
      cssSize: 96, restR: 32, dpr: 2, reducedMotion: true,
      isDark: document.documentElement.classList.contains('dark'),
    });
    draw();
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <button type="button" onClick={onClick} aria-label="Start voice chat with Skillio"
      className="mx-auto block rounded-full transition-transform motion-safe:hover:scale-105 focus-visible:ring-2 focus-visible:ring-indigo-500">
      <canvas ref={canvas} width={192} height={192} className="size-20 sm:size-16" aria-hidden="true" />
    </button>
  );
}

export const FloatingAIAssistant = () => {
  const [launcherHost, setLauncherHost] = useState(null);
  useLayoutEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const updateHost = () => setLauncherHost(desktop.matches ? null : document.getElementById('mobile-skillio'));
    updateHost();
    desktop.addEventListener('change', updateHost);
    return () => desktop.removeEventListener('change', updateHost);
  }, []);

  const location = useLocation();
  const navigate = useNavigate();
  const handledActionMsgIdsRef = useRef(new Set());

  const hideAssistant = false;

  const {
    isOpen,
    isMinimized,
    messages,
    isLoading,
    error,
    modelPreference,
    includeActiveContext,
    activeContext,
    isListening,
    isSpeaking,
    sessions,
    toggleOpen,
    toggleMinimize,
    setIsOpen,
    setModelPreference,
    setIncludeActiveContext,
    setActiveContext,
    startNewChat,
    sendMessage,
    appendVoiceTurn,
    regenerateLastMessage,
    stopGeneration,
    speakText,
    stopSpeaking,
    startListening,
    stopListening,
    loadUserHistory,
    restoreSession,
    deleteSession,
  } = useAIAssistantStore();

  const [inputVal, setInputVal] = useState('');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [modalTab, setModalTab] = useState('history'); // 'history' | 'memory'
  const [memories, setMemories] = useState([]);
  const [isMemoryEnabled, setIsMemoryEnabled] = useState(true);
  const [isMemoryLoading, setIsMemoryLoading] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [newMemoryText, setNewMemoryText] = useState('');
  const [newMemoryCategory, setNewMemoryCategory] = useState('directive');
  const [isSavingMemory, setIsSavingMemory] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [isVoiceCallActive, setIsVoiceCallActive] = useState(false);
  const [isVoiceMinimized, setIsVoiceMinimized] = useState(false);

  const endVoiceCall = () => {
    try {
      voiceAgentEngine?.stopSession?.();
    } catch (err) {
      console.warn('[FloatingAIAssistant] Error stopping voice session:', err);
    }
    setIsVoiceCallActive(false);
    setIsVoiceMinimized(false);
  };

  const minimizeVoiceCall = () => {
    if (import.meta.env?.DEV) console.info('[SkillioLifecycle] minimizeVoiceCall (session kept active)', { route: location.pathname });
    setIsVoiceMinimized(true);
  };

  const restoreVoiceCall = () => {
    if (import.meta.env?.DEV) console.info('[SkillioLifecycle] restoreVoiceCall', { route: location.pathname });
    setIsVoiceMinimized(false);
  };

  const startVoiceCall = () => {
    if (isVoiceCallActive || ['connecting', 'listening', 'thinking', 'speaking', 'user_speaking'].includes(voiceAgentEngine?.getState?.())) {
      setIsVoiceCallActive(true);
      setIsVoiceMinimized(false);
      return;
    }
    if (isSpeaking) stopSpeaking();
    if (isListening) stopListening();
    setIsVoiceMinimized(false);
    setIsVoiceCallActive(true);
    void voiceAgentEngine.startSession({
      onTurnComplete: ({ role, content }) => appendVoiceTurn(role, content),
      getConversationHistory: () => useAIAssistantStore.getState().messages,
      activeContext: includeActiveContext ? activeContext : null,
      modelPreference,
    });
  };

  // Keep active voice session alive across navigation, action execution, and minimization
  useEffect(() => {
    if (isVoiceCallActive && (!isOpen || isMinimized)) {
      setIsVoiceMinimized(true);
    }
  }, [isOpen, isMinimized, isVoiceCallActive]);

  // Only stop voice mode on explicit unmount (e.g. logout) or explicit session_stopped
  useEffect(() => {
    const unsubStopped = voiceAgentEngine?.on?.('session_stopped', () => {
      setIsVoiceCallActive(false);
      setIsVoiceMinimized(false);
    });
    return () => {
      if (typeof unsubStopped === 'function') unsubStopped();
      try {
        voiceAgentEngine?.stopSession?.();
      } catch (err) {
        console.warn('[FloatingAIAssistant] Error during voice unmount cleanup:', err);
      }
      const assistant = useAIAssistantStore.getState();
      if (assistant.isSpeaking) assistant.stopSpeaking();
      if (assistant.isListening) assistant.stopListening();
    };
  }, []);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const modelPickerRef = useRef(null);

  useEffect(() => {
    if (!showModelPicker) return;
    const handleClickOutside = (e) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target)) {
        setShowModelPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showModelPicker]);

  // Active context sync with Aptitude Test & Results
  const { currentTest, currentIndex, isTestActive, testResult } = useAptitudeStore();

  useEffect(() => {
    if (isTestActive && currentTest && currentTest.questions) {
      const q = currentTest.questions[currentIndex] || currentTest.questions[0];
      setActiveContext({
        type: 'aptitude_question',
        topic: currentTest.topicName,
        difficulty: currentTest.difficulty,
        questionNumber: currentIndex + 1,
        totalQuestions: currentTest.questions.length,
        question: q?.question,
        options: q?.options,
      });
    } else if (testResult) {
      setActiveContext({
        type: 'aptitude_result',
        topic: testResult.topicName || testResult.title,
        score: testResult.score,
        percentage: testResult.percentage,
        correctCount: testResult.correctCount,
        unattemptedCount: testResult.unattemptedCount ?? testResult.unansweredCount,
      });
    } else if (location.pathname.includes('/dsa-platform')) {
      setActiveContext({
        type: 'dsa_platform',
        route: location.pathname,
        title: 'DSA Coding Platform',
      });
    } else if (location.pathname.includes('/mock-interviews') || location.pathname.includes('/interviews')) {
      setActiveContext({
        type: 'mock_interviews',
        route: location.pathname,
        title: 'AI Mock Interviews',
      });
    } else if (location.pathname.includes('/resume-builder')) {
      setActiveContext({
        type: 'resume_builder',
        route: location.pathname,
        title: 'AI Resume Builder',
      });
    } else if (location.pathname.includes('/career-advisor')) {
      setActiveContext({
        type: 'career_advisor',
        route: location.pathname,
        title: 'AI Career Advisor',
      });
    } else if (location.pathname.includes('/roadmap')) {
      setActiveContext({
        type: 'learning_roadmap',
        route: location.pathname,
        title: 'Learning Roadmap',
      });
    } else if (location.pathname.includes('/study-assistant')) {
      setActiveContext({
        type: 'study_assistant',
        route: location.pathname,
        title: 'AI Study Assistant',
      });
    } else if (location.pathname.includes('/communication-coach')) {
      setActiveContext({
        type: 'communication_coach',
        route: location.pathname,
        title: 'Communication Coach',
      });
    } else if (location.pathname.includes('/skill-assessments')) {
      setActiveContext({
        type: 'skill_assessments',
        route: location.pathname,
        title: 'Skill Assessments',
      });
    } else if (location.pathname.includes('/job-matching')) {
      setActiveContext({
        type: 'job_matching',
        route: location.pathname,
        title: 'Internships & Job Matching',
      });
    } else if (location.pathname.includes('/project-workspace') || location.pathname.includes('/portfolio-builder')) {
      setActiveContext({
        type: 'projects_portfolio',
        route: location.pathname,
        title: location.pathname.includes('/portfolio-builder') ? 'Portfolio Builder' : 'Projects Workspace',
      });
    } else if (location.pathname.includes('/placement/dashboard')) {
      setActiveContext({
        type: 'placement_dashboard',
        route: location.pathname,
        title: 'College Placement Dashboard',
      });
    } else if (location.pathname.includes('/recruitment/recruiter-portal')) {
      setActiveContext({
        type: 'recruiter_portal',
        route: location.pathname,
        title: 'Recruiter Portal',
      });
    } else if (location.pathname.includes('/student-profile')) {
      setActiveContext({
        type: 'student_profile',
        route: location.pathname,
        title: 'Student Profile & Achievements',
      });
    } else if (location.pathname.includes('/dashboard')) {
      setActiveContext({
        type: 'dashboard',
        route: location.pathname,
        title: 'Dashboard & Progress Analytics',
      });
    } else if (location.pathname.includes('/aptitude')) {
      setActiveContext({
        type: 'aptitude_practice',
        route: location.pathname,
        title: 'Aptitude Practice',
      });
    } else {
      const pageCtx = getPageContext(location.pathname);
      setActiveContext(pageCtx);
    }
    // Keep active Gemini Live voice session synchronized with current route & capabilities
    if (isVoiceCallActive) voiceAgentEngine.sendContextUpdate(includeActiveContext ? getPageContext(location.pathname) : null);
  }, [isTestActive, currentTest, currentIndex, testResult, location.pathname, location.search, setActiveContext, includeActiveContext, isVoiceCallActive]);

  // Event-driven reactive screen awareness (data provider updates + <main> DOM mutations)
  useEffect(() => {
    if (!includeActiveContext || (!isOpen && !isVoiceCallActive) || isTestActive) return;
    let throttleTimer = null;
    let lastHash = '';
    const syncReactiveContext = () => {
      if (throttleTimer) return;
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        try {
          const freshCtx = getPageContext(location.pathname);
          const nextHash = JSON.stringify(freshCtx);
          if (nextHash !== lastHash) {
            lastHash = nextHash;
            setActiveContext(freshCtx);
            if (isVoiceCallActive) voiceAgentEngine.sendContextUpdate(freshCtx);
          }
        } catch {}
      }, 120);
    };

    syncReactiveContext();
    const unsubRegistry = subscribeScreenDataChanged(syncReactiveContext);
    let observer = null;
    const mainEl = typeof document !== 'undefined' ? document.querySelector('main') : null;
    if (mainEl && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(syncReactiveContext);
      observer.observe(mainEl, { childList: true, subtree: true, characterData: true, attributes: true,
        attributeFilter: ['aria-selected', 'aria-expanded', 'aria-pressed', 'hidden'] });
    }
    return () => {
      if (throttleTimer) clearTimeout(throttleTimer);
      if (typeof unsubRegistry === 'function') unsubRegistry();
      if (observer) observer.disconnect();
    };
  }, [location.pathname, location.search, setActiveContext, includeActiveContext, isOpen, isVoiceCallActive, isTestActive]);

  const [pendingSkillioAction, setPendingSkillioAction] = useState(null);
  const [isExecutingAction, setIsExecutingAction] = useState(false);
  const [liveVoiceStatus, setLiveVoiceStatus] = useState(() => voiceAgentEngine?.getState?.() || 'idle');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true));

  useEffect(() => {
    const unsubState = voiceAgentEngine?.on?.('state_change', ({ state }) => {
      if (state) setLiveVoiceStatus(state);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      if (typeof unsubState === 'function') unsubState();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const displayVoiceStatus = !isOnline || liveVoiceStatus === 'error'
    ? 'Offline'
    : liveVoiceStatus === 'reconnecting'
      ? 'Reconnecting'
      : liveVoiceStatus === 'connecting'
        ? 'Connecting...'
        : isExecutingAction
          ? 'Executing'
          : pendingSkillioAction
            ? 'Awaiting Confirmation'
            : liveVoiceStatus === 'thinking'
              ? 'Understanding'
              : liveVoiceStatus === 'speaking'
                ? 'Speaking'
                : 'Listening';

  const getContextualSuggestions = (ctx, path = '') => {
    const p = path || ctx?.route || '';
    if (p.includes('/recruitment') || p.includes('/job-matching')) {
      return [
        { text: 'Show fresher jobs', desc: 'Filter 0–1 yr roles', Icon: Target },
        { text: 'Show remote opportunities', desc: 'Filter remote jobs', Icon: GitBranch },
        { text: 'Clear all filters', desc: 'Reset job search', Icon: Code2 },
        { text: 'Open Job Matching', desc: 'AI match analysis', Icon: Calculator },
      ];
    }
    if (p.includes('/dsa-platform')) {
      return [
        { text: 'Show easy coding problems', desc: 'Filter Easy DSA', Icon: Code2 },
        { text: 'Select Python language', desc: 'Switch code editor', Icon: GitBranch },
        { text: 'Run code', desc: 'Execute test cases', Icon: Target },
        { text: 'Open Study Studio', desc: 'Notes & flashcards', Icon: Calculator },
      ];
    }
    if (p.includes('/resume-builder')) {
      return [
        { text: 'Open resume templates', desc: 'Browse ATS layouts', Icon: Target },
        { text: 'Select the first available template', desc: 'Apply template #1', Icon: Code2 },
        { text: 'Check ATS score', desc: 'Open ATS analyzer', Icon: Calculator },
        { text: 'Download resume PDF', desc: 'Export resume', Icon: GitBranch },
      ];
    }
    if (p.includes('/study-assistant')) {
      return [
        { text: 'Generate study notes', desc: 'Summarize active PDF', Icon: Code2 },
        { text: 'Generate flashcards', desc: 'Create revision cards', Icon: GitBranch },
        { text: 'Start practice quiz', desc: 'Test your knowledge', Icon: Calculator },
        { text: 'Open DSA Practice', desc: 'Switch to coding', Icon: Target },
      ];
    }
    return [
      { text: 'Open Jobs', desc: 'Explore openings', Icon: Target },
      { text: 'Open DSA Practice', desc: 'Solve coding problems', Icon: Code2 },
      { text: 'Open Resume Builder', desc: 'Templates & ATS check', Icon: GitBranch },
      { text: 'Analyze placement readiness', desc: 'Find practice gaps', Icon: Calculator },
    ];
  };

  const lastExecutedNavRef = useRef({ route: '', ts: 0 });

  const speakSkillioResponse = useCallback((text) => {
    if (!text) return;
    if (typeof voiceAgentEngine?.speak === 'function') {
      voiceAgentEngine.speak(text);
      return;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    if (!pendingSkillioAction) return;
    const timer = setTimeout(() => {
      setPendingSkillioAction(null);
      console.info('[SkillioPipeline] pending action timed out');
    }, 30000);
    return () => clearTimeout(timer);
  }, [pendingSkillioAction]);

  // Execute authorized clientActions (navigate, search, filter, select_template, scroll, minimize, etc.) from text & voice tools
  const executeClientActions = useCallback(
    async (actions = [], { confirmed = false, toolCallId = null } = {}) => {
      if (!Array.isArray(actions) || actions.length === 0) return;

      const navActs = actions.filter((a) => a?.type === 'navigate' && a?.route);
      if (navActs.length === 1 && actions.length === 1 && !navActs[0].requiresConfirmation) {
        const now = Date.now();
        if (lastExecutedNavRef.current.route === navActs[0].route && now - lastExecutedNavRef.current.ts < 800) {
          return;
        }
      }

      setIsExecutingAction(true);
      let outcome;
      try {
        outcome = await executeActionSequence(actions, {
          navigate,
          confirmed,
          minimizeAssistant: () => {
            const voiceLive =
              isVoiceCallActive ||
              ['connecting', 'listening', 'thinking', 'speaking'].includes(voiceAgentEngine?.getState?.());
            if (voiceLive) {
              minimizeVoiceCall();
              if (!isMinimized) toggleMinimize?.();
            } else {
              setIsOpen?.(false);
            }
          },
          requestConfirmation: (act) => {
            setPendingSkillioAction(act);
            const promptText = act.confirmationPrompt || `Should I proceed with ${act.label || act.type}?`;
            if (typeof appendVoiceTurn === 'function') {
              appendVoiceTurn('assistant', promptText);
            }
            speakSkillioResponse(promptText);
          },
        });
      } finally {
        setIsExecutingAction(false);
      }

      const firstFailed = outcome.results.find((r) => !r.ok);
      const pending = outcome.results.find((r) => r.pendingConfirmation);

      if (pending) {
        voiceAgentEngine?.sendToolVerification?.({
          toolCallId,
          ok: true,
          message: 'Awaiting user confirmation before executing sensitive action.',
          results: outcome.results,
        });
        return;
      }

      if (!outcome.ok && firstFailed) {
        const errMsg = firstFailed.error || 'Action could not be completed on this page.';
        console.warn('[SkillioAction] execution failed', firstFailed);
        voiceAgentEngine?.sendToolVerification?.({ toolCallId, ok: false, message: errMsg });
        if (typeof appendVoiceTurn === 'function') {
          appendVoiceTurn('assistant', errMsg);
        }
        return;
      }

      setPendingSkillioAction(null);
      if (navActs.length === 1 && actions.length === 1 && outcome.ok) {
        lastExecutedNavRef.current = { route: navActs[0].route, ts: Date.now() };
      }
      if (outcome.results.some(result => result.type === 'go_back')) {
        lastExecutedNavRef.current = { route: '', ts: 0 };
        const store = useAIAssistantStore.getState();
        if (store.includeActiveContext && !useAptitudeStore.getState().isTestActive) {
          const snapshot = getFullScreenSnapshot();
          store.setActiveContext(snapshot);
          if (isVoiceCallActive) voiceAgentEngine.sendContextUpdate(snapshot);
          if (actions.some(action => action.readAfterBack)) {
            const text = snapshot.screenData.visibleText.slice(0, 1600) || 'No readable text on this page yet.';
            appendVoiceTurn('assistant', text);
            if (isVoiceCallActive && !toolCallId) speakSkillioResponse(text);
          }
        }
      }
      voiceAgentEngine?.sendToolVerification?.({ toolCallId, ok: true, results: outcome.results });
      return outcome;
    },
    [navigate, appendVoiceTurn, speakSkillioResponse, isVoiceCallActive]
  );

  useEffect(() => {
    const latest = messages[messages.length - 1];
    if (!latest || latest.role !== 'assistant') return;
    if (handledActionMsgIdsRef.current.has(latest.id)) return;
    if (latest.pendingAction) {
      handledActionMsgIdsRef.current.add(latest.id);
      setPendingSkillioAction(latest.pendingAction);
      return;
    }
    if (Array.isArray(latest.clientActions) && latest.clientActions.length > 0) {
      handledActionMsgIdsRef.current.add(latest.id);
      executeClientActions(latest.clientActions);
    }
  }, [messages, executeClientActions]);

  useEffect(() => {
    const unsubAction = voiceAgentEngine?.on?.('platform_action', (payload) => {
      console.info('[SkillioPipeline] voice platform_action', payload);
      setPendingSkillioAction(null);
      if (payload?.pendingAction && !payload?.actions?.length) {
        setPendingSkillioAction(payload.pendingAction);
        return;
      }
      executeClientActions(payload?.actions || [], {
        confirmed: true,
        toolCallId: payload?.toolCallId || null,
      });
    });
    const unsubPending = voiceAgentEngine?.on?.('pending_confirmation', (payload) => {
      console.info('[SkillioPipeline] voice pending_confirmation', payload);
      if (payload?.actions?.length) {
        setPendingSkillioAction({
          type: payload.toolName || 'action',
          label: payload.confirmationPrompt,
          confirmationPrompt: payload.confirmationPrompt,
          toolCallId: payload.toolCallId,
          actions: payload.actions,
        });
      }
    });
    const unsubCancelled = voiceAgentEngine?.on?.('pending_confirmation_cancelled', () => {
      setPendingSkillioAction(null);
    });
    const unsubTranscript = voiceAgentEngine?.on?.('user_transcript', (payload) => {
      if (payload && payload.isFinal === false) return;
      const spoken = typeof payload === 'string' ? payload : payload?.text || payload?.transcript || '';
      if (!spoken.trim()) return;
      if (/^(?:hey\s+skill[io]o?,?\s*)?(?:end\s+session|stop\s+voice|exit\s+voice|band\s+karo\s+voice)\b/i.test(spoken.trim())) {
        setPendingSkillioAction(null);
        voiceAgentEngine?.stopSession?.();
        setIsVoiceCallActive?.(false);
        return;
      }
    });
    return () => {
      if (typeof unsubAction === 'function') unsubAction();
      if (typeof unsubPending === 'function') unsubPending();
      if (typeof unsubCancelled === 'function') unsubCancelled();
      if (typeof unsubTranscript === 'function') unsubTranscript();
    };
  }, [executeClientActions]);

  // Reserve Ctrl+K for global search.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleOpen();
        return;
      }
      if (e.key === 'Escape' && isOpen) {
        if (showModelPicker) {
          setShowModelPicker(false);
        } else if (showHistoryModal) {
          setShowHistoryModal(false);
        } else if (!isVoiceCallActive) {
          setIsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleOpen, isOpen, showModelPicker, showHistoryModal, isVoiceCallActive, setIsOpen]);

  // Auto-scroll messages
  useEffect(() => {
    if (messages.length === 1 && String(messages[0].id).startsWith('welcome_')) return;
    if (isOpen && !isMinimized && (!isVoiceCallActive || isVoiceMinimized)) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, isMinimized, isVoiceCallActive, isVoiceMinimized]);

  // Suppress browser AI writing assistants (e.g. Edge "Ask Edge to help me write")
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.setAttribute('writingsuggestions', 'false');
      inputRef.current.setAttribute('data-ms-editor', 'false');
      inputRef.current.setAttribute('autocomplete', 'off');
      inputRef.current.setAttribute('autocorrect', 'off');
      inputRef.current.setAttribute('autocapitalize', 'off');
      inputRef.current.setAttribute('spellcheck', 'false');
    }
  }, [isOpen, isMinimized, isVoiceCallActive, isVoiceMinimized]);

  const handleSend = async (modifier = null) => {
    const text = inputVal;
    if (isLoading) {
      return;
    }
    setInputVal('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
    if (pendingSkillioAction && !modifier) {
      const reply = parseConfirmationReply(text);
      if (reply === 'approve' || reply === 'confirm') {
        if (pendingSkillioAction.expiresAt && Date.now() > pendingSkillioAction.expiresAt) {
          setPendingSkillioAction(null);
          if (typeof appendVoiceTurn === 'function') {
            appendVoiceTurn('user', text);
            appendVoiceTurn('assistant', 'That confirmation expired. Please repeat your command.');
          }
          return;
        }
        const actionsToRun = Array.isArray(pendingSkillioAction.actions)
          ? pendingSkillioAction.actions
          : [pendingSkillioAction];
        const remainingSteps = Array.isArray(pendingSkillioAction.remainingSteps)
          ? pendingSkillioAction.remainingSteps
          : [];
        const completionMsg = pendingSkillioAction.completionPrompt || 'Done.';
        // Clear pending action synchronously BEFORE executing so duplicate confirmations cannot repeat it
        setPendingSkillioAction(null);
        if (typeof appendVoiceTurn === 'function') {
          appendVoiceTurn('user', text);
        }
        const execResult = await executeClientActions(actionsToRun, { confirmed: true });
        if (execResult?.ok) {
          const afterSnap = getFullScreenSnapshot(window.location.pathname);
          const visibleOpts = (afterSnap?.screenData?.visibleButtons || []).slice(0, 3).join(', ');
          const pageDesc = `${completionMsg} Now on ${afterSnap?.title || 'this page'}${visibleOpts ? ` (visible: ${visibleOpts})` : ''}.`;
          if (remainingSteps.length > 0) {
            const nextStep = {
              ...remainingSteps[0],
              remainingSteps: remainingSteps.slice(1),
              expiresAt: Date.now() + 60000,
            };
            setPendingSkillioAction(nextStep);
            appendVoiceTurn?.('assistant', `${pageDesc} ${nextStep.confirmationPrompt}`);
          } else {
            appendVoiceTurn?.('assistant', `${pageDesc} What would you like to do next?`);
          }
        }
        return;
      }
      if (reply === 'cancel') {
        setPendingSkillioAction(null);
        if (typeof appendVoiceTurn === 'function') {
          appendVoiceTurn('user', text);
          appendVoiceTurn('assistant', 'Okay, cancelled.');
        }
        return;
      }
      // Changed command or unrelated message invalidates any previous unapproved pending action
      setPendingSkillioAction(null);
    }
    const command = text.trim().toLowerCase().replace(/[.!?]+$/, '');
    const back = parseBackCommand(command);
    if (back && !modifier && !isTestActive) {
      appendVoiceTurn('user', text);
      const result = await executeClientActions([{ type: 'go_back', readAfterBack: back.read }]);
      if (!result?.ok) return;
      const store = useAIAssistantStore.getState();
      const page = store.includeActiveContext && store.activeContext;
      const label = page?.screenData?.headings?.[0] || page?.title || 'the previous page';
      if (!back.read) appendVoiceTurn('assistant', `Back on ${label}.`);
      if (back.read && !page) appendVoiceTurn('assistant', 'Enable page context to read this page.');
      return;
    }
    const target = command.match(/^(?:please )?(?:open|go to|show me) (.+)$/)?.[1]
      || command.match(/^(.+?) (?:kholo|open karo|dikhao)$/)?.[1];
    const destination = target && SKILLIO_ROUTE_MAP.find(entry => entry.keywords.includes(target));
    if (destination && !modifier && !isTestActive && !pendingSkillioAction) {
      appendVoiceTurn('user', text);
      const result = await executeClientActions([{ type: 'navigate', route: destination.route }]);
      if (result?.ok) {
        if (includeActiveContext) setActiveContext(getFullScreenSnapshot());
        appendVoiceTurn('assistant', `${destination.label} opened.`);
      }
      return;
    }
    if (includeActiveContext && !isTestActive) setActiveContext(getFullScreenSnapshot());
    sendMessage(text, modifier);
  };

  const handleVisualizeMessage = (targetMsg) => {
    if (isLoading) return;
    const snippet = (targetMsg?.content || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[#*`_]/g, '')
      .trim()
      .slice(0, 150);
    sendMessage(snippet ? `Generate a flowchart for: ${snippet}` : 'Generate a flowchart for this solution', 'visualize_solution');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening((transcript) => {
        setInputVal((prev) => (prev ? `${prev} ${transcript}` : transcript));
      });
    }
  };

  const handleCopyMessage = (msg) => {
    navigator.clipboard.writeText(msg.content);
    setCopiedMsgId(msg.id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const currentUserId = auth?.currentUser?.uid || 'guest';

  const loadMemories = useCallback(async () => {
    setIsMemoryLoading(true);
    try {
      const data = await skillioMemoryService.getMemories(currentUserId);
      setMemories(data?.memories || []);
      setIsMemoryEnabled(data?.enabled !== false);
    } catch (_) {
    } finally {
      setIsMemoryLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (showHistoryModal && modalTab === 'memory') {
      loadMemories();
    }
  }, [showHistoryModal, modalTab, loadMemories]);

  const handleToggleMemory = async () => {
    const next = !isMemoryEnabled;
    setIsMemoryEnabled(next);
    await skillioMemoryService.toggleMemory(currentUserId, next);
  };

  const handleDeleteMemory = async (memId) => {
    setMemories((prev) => prev.filter((m) => m.id !== memId));
    await skillioMemoryService.deleteMemory(currentUserId, memId);
  };

  const handleClearAllMemories = async () => {
    if (window.confirm('Clear all active 30-day memories?')) {
      setMemories([]);
      await skillioMemoryService.clearAllMemories(currentUserId);
    }
  };

  const handleCreateCustomMemory = async (e) => {
    if (e) e.preventDefault();
    const text = newMemoryText.trim();
    if (!text || isSavingMemory) return;

    setIsSavingMemory(true);
    try {
      const payload = {
        content: text,
        category: newMemoryCategory || 'directive',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };
      const saved = await skillioMemoryService.saveMemory(currentUserId, payload);
      if (saved) {
        setMemories((prev) => [saved, ...prev]);
      } else {
        const localMemory = {
          id: `mem_${Date.now()}`,
          content: text,
          category: newMemoryCategory || 'directive',
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        };
        setMemories((prev) => [localMemory, ...prev]);
      }
      setNewMemoryText('');
    } catch (_) {
    } finally {
      setIsSavingMemory(false);
    }
  };

  const handleStartEditMemory = (mem) => {
    setEditingMemoryId(mem.id);
    setEditingContent(mem.content);
  };

  const handleSaveEditMemory = async (memId) => {
    if (!editingContent.trim()) return;
    setMemories((prev) =>
      prev.map((m) => (m.id === memId ? { ...m, content: editingContent.trim() } : m))
    );
    setEditingMemoryId(null);
    await skillioMemoryService.updateMemory(currentUserId, memId, editingContent.trim());
  };

  const openHistory = () => {
    loadUserHistory();
    setModalTab('history');
    setShowHistoryModal(true);
  };

  const openMemoryTab = () => {
    setModalTab('memory');
    loadMemories();
    setShowHistoryModal(true);
  };

  if (hideAssistant) return null;

  return (
    <MotionConfig reducedMotion="user">
      {createPortal(
        isMinimized || (isVoiceCallActive && !isOpen) ? (
          <div className="skillio-fab-dock" data-testid="skillo-minimized-orb">
            <MinimizedVoiceOrb
              statusText={displayVoiceStatus}
              onRestore={() => {
                if (!isOpen) toggleOpen();
                else if (isMinimized) toggleMinimize();
                restoreVoiceCall();
              }}
            />
          </div>
        ) : (
          <SkillioFloatingButton isOpen={isOpen} isChatLoading={isLoading} onToggleOpen={toggleOpen} />
        ),
        launcherHost || document.body
      )}

      {/* Skillio Workspace Drawer */}
      <AnimatePresence>
        {isOpen && !isMinimized && (
          <motion.div
            key="skillio-drawer"
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: 10,
              scale: 0.96,
              transition: { duration: 0.15, ease: [0.4, 0, 1, 1] },
            }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed right-3 sm:right-5 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 z-50 rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#0E1422] backdrop-blur-xl shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] dark:shadow-[0_28px_72px_-12px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden w-[calc(100vw-1.5rem)] sm:w-[440px] lg:w-[460px] max-w-[calc(100vw-1.5rem)] h-[min(680px,calc(100dvh-6.25rem))] sm:max-h-[640px] lg:h-[min(640px,calc(100dvh-2.25rem))]"
          >
            {/* Header Bar */}
            <div
              className={`relative z-30 px-3.5 py-2.5 gap-2 bg-white dark:bg-[#11182B] border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between shrink-0 ${isMinimized ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-[#151E35]' : ''
                }`}
              onClick={isMinimized ? toggleMinimize : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isMinimized && (isVoiceCallActive || ['connecting', 'listening', 'thinking', 'speaking', 'reconnecting', 'error'].includes(voiceAgentEngine?.getState?.())) ? (
                  <MinimizedVoiceOrb
                    statusText={displayVoiceStatus}
                    onRestore={() => {
                      toggleMinimize();
                      restoreVoiceCall();
                    }}
                  />
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm flex items-center justify-center shrink-0">
                    <SkillioBrandMark className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex flex-col">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight truncate">
                      Skillio AI
                    </h3>
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${!isOnline ? 'bg-rose-500' : 'bg-emerald-500 dark:bg-emerald-400'}`}
                      title={isOnline ? 'Online' : 'Offline'}
                    />
                    {(isVoiceCallActive || isExecutingAction || pendingSkillioAction) && (
                      <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 truncate">
                        {displayVoiceStatus}
                      </span>
                    )}
                  </div>

                  {!isMinimized && (
                    <div className="relative inline-block mt-0.5" ref={modelPickerRef}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowModelPicker((prev) => !prev);
                        }}
                        className="text-[11px] font-medium text-slate-500 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded"
                        title="Select AI model provider"
                        aria-expanded={showModelPicker}
                      >
                        <span>
                          {modelPreference === 'auto'
                            ? 'Intelligent Assistant'
                            : modelPreference === 'gemini'
                              ? 'Gemini'
                              : modelPreference === 'openai'
                                ? 'OpenAI'
                                : 'Llama (Groq)'}
                        </span>
                        <ChevronDown className={`w-3 h-3 opacity-70 transition-transform duration-150 ${showModelPicker ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {showModelPicker && (
                          <motion.div
                            initial={{ opacity: 0, y: -4, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.97 }}
                            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute left-0 top-full mt-2 z-50 w-52 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white/95 dark:bg-[#151E35]/95 backdrop-blur-xl shadow-xl p-1.5 space-y-0.5"
                          >
                            {[
                              { id: 'auto', label: 'Intelligent Assistant', hint: 'Balanced smart routing' },
                              { id: 'gemini', label: 'Google Gemini', hint: 'Reasoning & diagrams' },
                              { id: 'openai', label: 'OpenAI (GPT-4o)', hint: 'Structured problem solving' },
                              { id: 'llama', label: 'Llama (Groq OSS)', hint: 'Ultra-low latency' },
                            ].map((m) => {
                              const isSelected = modelPreference === m.id;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    setModelPreference(m.id);
                                    setShowModelPicker(false);
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 ${isSelected
                                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 font-medium'
                                    : 'text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45]'
                                    }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs leading-snug">{m.label}</div>
                                    <div className="text-[10px] opacity-60 truncate">{m.hint}</div>
                                  </div>
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>

              {/* Header Action Controls */}
              <div className="flex items-center gap-0.5 text-slate-500 dark:text-slate-400 shrink-0">
                {!isMinimized && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isVoiceCallActive) endVoiceCall();
                        else startVoiceCall();
                      }}
                      className={`h-8 px-2.5 mr-0.5 rounded-lg text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-95 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isVoiceCallActive
                        ? 'bg-rose-500/15 text-rose-500 dark:text-rose-400 border border-rose-500/25 hover:bg-rose-500/25'
                        : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#222E45] border border-[#DCE3EE] dark:border-[#303C50]'
                        }`}
                      title={isVoiceCallActive ? 'Exit voice conversation' : 'Start voice conversation'}
                    >
                      <AudioLines className="w-3.5 h-3.5 shrink-0" />
                      <span>{isVoiceCallActive ? 'Exit voice' : 'Voice'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startNewChat();
                      }}
                      className="w-8 h-8 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="New chat"
                      aria-label="New chat"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openHistory();
                      }}
                      className="w-8 h-8 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Chat history"
                      aria-label="Chat history"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openMemoryTab();
                      }}
                      className="w-8 h-8 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="30-Day Memory"
                      aria-label="30-Day Memory"
                    >
                      <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMinimize();
                  }}
                  className="w-8 h-8 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title={isMinimized ? 'Expand' : 'Minimize'}
                  aria-label={isMinimized ? 'Expand' : 'Minimize'}
                >
                  {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isVoiceCallActive || ['connecting', 'listening', 'thinking', 'speaking'].includes(voiceAgentEngine?.getState?.())) {
                      minimizeVoiceCall();
                      if (!isMinimized) toggleMinimize();
                    } else {
                      setIsOpen(false);
                    }
                  }}
                  className="w-8 h-8 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title="Close"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <AnimatePresence mode="wait">
                {isVoiceCallActive && !isVoiceMinimized ? (
                  <motion.div
                    key="voice-mode-view"
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="flex-1 min-h-0 flex flex-col"
                  >
                    <SkillioVoiceMode
                      onCloseVoiceMode={endVoiceCall}
                      onMinimizeVoiceMode={minimizeVoiceCall}
                      onAppendMessage={appendVoiceTurn}
                      getConversationHistory={() => messages.map((m) => ({ role: m.role, content: m.content }))}
                      activeContext={includeActiveContext ? activeContext : null}
                      modelPreference={modelPreference}
                      onSwitchModelPreference={(pref) => setModelPreference(pref)}
                      pendingConfirmation={Boolean(pendingSkillioAction)}
                      isExecutingAction={isExecutingAction}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="text-chat-view"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="flex-1 min-h-0 flex flex-col"
                  >
                    {/* Context-Aware Question Bar */}
                    {activeContext && (
                      <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-[#101622] border-b border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-[#A8B5CA] shrink-0">
                        <div className="flex items-center gap-2 truncate">
                          <Layers className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300 shrink-0" />
                          <span className="font-medium truncate">
                            {activeContext.type === 'aptitude_question'
                              ? `Aptitude: ${activeContext.topic} (Q${activeContext.questionNumber} of ${activeContext.totalQuestions})`
                              : activeContext.type === 'aptitude_result'
                                ? `Assessment: ${activeContext.topic} (${activeContext.score}/15 Marks)`
                                : activeContext.title}
                          </span>
                        </div>
                        <label className="flex items-center gap-1.5 shrink-0 text-[11px] cursor-pointer font-medium text-slate-600 dark:text-[#B4BFD6] select-none">
                          <input
                            type="checkbox"
                            checked={includeActiveContext}
                            onChange={(e) => setIncludeActiveContext(e.target.checked)}
                            className="peer sr-only"
                          />
                          <span aria-hidden="true" className="h-5 w-9 rounded-full bg-slate-400 dark:bg-slate-600 peer-checked:bg-indigo-600 dark:peer-checked:bg-indigo-500 peer-focus-visible:ring-2 ring-indigo-400 ring-offset-2 after:block after:m-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
                          <span>Use page context</span>
                        </label>
                      </div>
                    )}

                    {/* Messages Area + Centered Unobtrusive Minimized Voice Orb */}
                    <div className="relative flex-1 min-h-0 flex flex-col">
                      <div
                        className={`flex-1 overflow-y-auto px-3.5 py-4 sm:px-3 sm:py-2 space-y-5 sm:space-y-3 overscroll-contain bg-white dark:bg-[#0E1422] ${
                          isVoiceCallActive && isVoiceMinimized ? 'pb-16' : ''
                        }`}
                      >
                      <AnimatePresence initial={false}>
                        {messages.map((message) => {
                          if (message.id?.startsWith?.('welcome_')) {
                            if (messages.length > 1) return null;
                            return (
                              <div key={message.id} className="text-center">
                                {!isVoiceCallActive && <WelcomeOrb onClick={startVoiceCall} />}
                                <h2 className="text-xl sm:text-lg font-semibold tracking-tight text-app-text">What are you working on?</h2>
                                <p className="mt-1 text-sm text-app-muted max-sm:text-xs">
                                  {isVoiceCallActive ? 'Voice chat is active.' : 'Tap the orb to talk or type below.'}
                                </p>
                                <p className="mt-1 text-xs text-app-muted">English · Hindi · Marathi</p>
                              </div>
                            );
                          }
                          const msg = message.role === 'assistant'
                            ? { ...message, content: cleanAssistantText(message.content ?? '') }
                            : message;
                          if (!msg.content) return null;
                          const isUser = msg.role === 'user';
                          const isCopied = copiedMsgId === msg.id;
                          const isVoiceTurn = msg.model === 'Skillio Realtime Voice';
                          const canVisualize =
                            !String(msg.id || '').startsWith('welcome_') &&
                            (!isVoiceTurn ||
                              /```|step|complexity|algorithm|architecture|flow|diagram/i.test(msg.content || '') ||
                              (msg.content || '').length > 160);

                          return (
                            <motion.div
                              key={msg.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                              className={`flex flex-col min-w-0 ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                            >
                              {isUser ? (
                                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-indigo-600 text-white px-3.5 py-2 text-sm leading-[1.55] break-words whitespace-pre-wrap shadow-sm">
                                  {msg.content
                                    ?.replace(/\[Action:\s*visualize_solution\]/gi, 'Visualize solution as a flowchart')
                                    ?.replace(/\[Action:\s*([^\]]+)\]/gi, '$1')
                                    ?.trim() || msg.content}
                                </div>
                              ) : (
                                <div className="w-full min-w-0 max-w-full text-sm leading-relaxed text-slate-800 dark:text-[#E6EDF3] break-words">
                                  <FormattedMessage content={msg.content} onRetry={regenerateLastMessage} />
                                </div>
                              )}

                              {/* Mentor metadata & actions */}
                              {!isUser && (
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-[#77869D] pt-0.5 flex-wrap">
                                  {isVoiceTurn ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-medium">
                                      <AudioLines className="w-2.5 h-2.5" />
                                      <span>Voice</span>
                                    </span>
                                  ) : (
                                    <span title={msg.model} className="text-xs font-medium text-app-muted">
                                      Skillio
                                    </span>
                                  )}
                                  {canVisualize && (
                                    <>
                                      <span aria-hidden="true" className="opacity-50">·</span>
                                      <button
                                        type="button"
                                        onClick={() => handleVisualizeMessage(msg)}
                                        className="px-1.5 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#222E45] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1 cursor-pointer font-medium"
                                        title="Generate flowchart"
                                      >
                                        <Eye className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                        <span>Visualize</span>
                                      </button>
                                    </>
                                  )}
                                  <span aria-hidden="true" className="opacity-50">·</span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyMessage(msg)}
                                    className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-[#222E45] hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                    title="Copy response"
                                    aria-label="Copy response"
                                  >
                                    {isCopied ? (
                                      <Check className="w-3 h-3 text-emerald-500" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isSpeaking) stopSpeaking();
                                      else speakText(msg.content);
                                    }}
                                    className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-[#222E45] hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                    title={isSpeaking ? 'Stop audio' : 'Read aloud'}
                                    aria-label={isSpeaking ? 'Stop audio' : 'Read aloud'}
                                  >
                                    {isSpeaking ? (
                                      <VolumeX className="w-3 h-3 text-rose-500" />
                                    ) : (
                                      <Volume2 className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>

                      {/* Branded Thinking Indicator */}
                      {isLoading && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.16 }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-xs text-[#64748B] dark:text-[#A8B5CA] w-fit"
                        >
                          <motion.span
                            animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.75, 1, 0.75] }}
                            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                            className="text-emerald-600 dark:text-emerald-400 flex items-center"
                          >
                            <SkillioBrandMark className="w-3.5 h-3.5" />
                          </motion.span>
                          <span>Skillio is thinking</span>
                          <span className="flex items-center gap-0.5" aria-hidden="true">
                            {[0, 1, 2].map((idx) => (
                              <motion.span
                                key={idx}
                                className="w-1 h-1 rounded-full bg-emerald-500"
                                animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                                transition={{
                                  duration: 0.9,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: idx * 0.15,
                                }}
                              />
                            ))}
                          </span>
                        </motion.div>
                      )}

                      {/* Error Banner */}
                      {error && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs space-y-2">
                          <p className="leading-relaxed">{error}</p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-rose-600 dark:text-rose-300 font-medium">
                              Switch provider:
                            </span>
                            <button
                              type="button"
                              onClick={() => setModelPreference('auto')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              Intelligent Assistant
                            </button>
                            <button
                              type="button"
                              onClick={() => setModelPreference('gemini')}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#1C2436] text-slate-700 dark:text-slate-200 border border-[#DCE3EE] dark:border-[#303C50] text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              Gemini
                            </button>
                            <button
                              type="button"
                              onClick={() => setModelPreference('llama')}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1B2436] hover:bg-slate-100 dark:hover:bg-[#1C2436] text-slate-700 dark:text-slate-200 border border-[#DCE3EE] dark:border-[#303C50] text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              Llama (Groq)
                            </button>
                          </div>
                        </div>
                      )}

                      {(!messages.length || (messages.length === 1 && String(messages[0].id).startsWith('welcome_'))) && (
                        <div className="pb-2 space-y-2">
                          <h4 className="text-xs font-medium text-app-muted">
                            {includeActiveContext && activeContext?.title ? `Quick actions · ${activeContext.title}` : 'Quick actions'}
                          </h4>
                          <div className="grid grid-cols-2 gap-2">
                            {getContextualSuggestions(includeActiveContext ? activeContext : null, includeActiveContext ? location.pathname : '').map(({ text, desc, Icon }, idx) => (
                              <motion.button
                                key={text}
                                type="button"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2, delay: idx * 0.04 }}
                                onClick={() => sendMessage(text)}
                                className="group flex min-w-0 max-sm:items-center sm:flex-col sm:items-start gap-1.5 p-3 text-left rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.03] hover:border-indigo-400/60 dark:hover:border-indigo-400/45 hover:bg-indigo-50/60 dark:hover:bg-indigo-500/10 text-xs text-app-text transition-all cursor-pointer"
                              >
                                <Icon className="size-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
                                <span className="font-semibold">{text}</span>
                                <span className="hidden sm:block text-app-muted">{desc}</span>
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div ref={messagesEndRef} />
                      </div>

                      <AnimatePresence>
                        {isVoiceCallActive && isVoiceMinimized && (
                          <motion.div
                            initial={{ opacity: 0, y: 12, scale: 0.88 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.88 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex justify-center"
                          >
                            <MinimizedVoiceOrb onRestore={restoreVoiceCall} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {pendingSkillioAction && (
                      <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2 shrink-0">
                        <span className="text-xs font-medium text-amber-900 dark:text-amber-200 truncate">
                          {pendingSkillioAction.confirmationPrompt || `Should I open ${pendingSkillioAction.label || pendingSkillioAction.route}?`}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!pendingSkillioAction) return;
                              if (pendingSkillioAction.expiresAt && Date.now() > pendingSkillioAction.expiresAt) {
                                setPendingSkillioAction(null);
                                appendVoiceTurn?.('assistant', 'That confirmation expired. Please repeat your command.');
                                return;
                              }
                              const actionsToRun = Array.isArray(pendingSkillioAction.actions)
                                ? pendingSkillioAction.actions
                                : [pendingSkillioAction];
                              const completionMsg = pendingSkillioAction.completionPrompt || 'Done.';
                              setPendingSkillioAction(null);
                              const execResult = await executeClientActions(actionsToRun, { confirmed: true });
                              if (execResult?.ok && typeof appendVoiceTurn === 'function') {
                                appendVoiceTurn('assistant', completionMsg);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingSkillioAction(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Unified Modern Message Composer */}
                    <div className="px-3 pt-2.5 pb-2.5 bg-white/90 dark:bg-[#161D2E]/90 backdrop-blur-md border-t border-[#DCE3EE] dark:border-[#303C50] shrink-0 space-y-2">
                      <div className="flex items-end gap-1.5 rounded-2xl shadow-sm border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/90 dark:bg-[#161D2E] focus-within:border-indigo-500/60 dark:focus-within:border-indigo-500/45 focus-within:ring-2 focus-within:ring-indigo-500/15 px-2.5 py-1.5 transition-[border-color,box-shadow] duration-150">
                        {/* Input Field */}
                        <textarea
                          ref={inputRef}
                          rows={1}
                          value={inputVal}
                          onChange={(e) => {
                            setInputVal(e.target.value);
                            e.target.style.height = 'auto';
                            e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                          }}
                          onKeyDown={handleKeyDown}
                          {...{ writingsuggestions: 'false' }}
                          data-ms-editor="false"
                          data-gramm="false"
                          data-enable-grammarly="false"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          placeholder={
                            isListening
                              ? 'Listening...'
                              : 'Ask Skillio…'
                          }
                          className="flex-1 min-w-0 resize-none px-1.5 py-1.5 text-base sm:text-sm bg-transparent border-0 text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-24 leading-snug"
                        />

                        {/* Composer Actions */}
                        <div className="flex items-center gap-1 shrink-0 pb-0.5">
                          <button
                            type="button"
                            onClick={handleVoiceInput}
                            className={`w-8 h-8 rounded-xl transition-colors active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isListening
                                ? 'bg-rose-500/15 text-rose-500 animate-pulse'
                                : 'text-slate-500 dark:text-[#B4BFD6] hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200/70 dark:hover:bg-[#222E45]'
                              }`}
                            title={isListening ? 'Stop dictation' : 'Voice dictation'}
                            aria-label={isListening ? 'Stop dictation' : 'Voice dictation'}
                          >
                            <Mic className="w-4 h-4" />
                          </button>

                          {isLoading ? (
                            <button
                              type="button"
                              onClick={stopGeneration}
                              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                              title="Stop generation"
                              aria-label="Stop generation"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSend()}
                              disabled={!inputVal.trim()}
                              className="w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-white/[0.08] disabled:text-slate-400 dark:disabled:text-slate-500 text-white transition-colors active:scale-95 cursor-pointer disabled:cursor-not-allowed flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                              title="Send message"
                              aria-label="Send message"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Sub-footer Controls */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#B4BFD6] px-0.5">
                        <button
                          type="button"
                          onClick={isVoiceCallActive ? restoreVoiceCall : startVoiceCall}
                          className="flex items-center gap-1.5 text-[#64748B] dark:text-[#A8B5CA] hover:text-emerald-600 dark:hover:text-emerald-400 font-medium cursor-pointer transition-colors"
                        >
                          <AudioLines className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{isVoiceCallActive ? 'Return to voice' : 'Start voice chat'}</span>
                        </button>

                        <div className="flex items-center gap-2.5">
                          {messages.length > 1 && !isLoading && (
                            <button
                              type="button"
                              onClick={regenerateLastMessage}
                              className="hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                              title="Regenerate last response"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Regenerate</span>
                            </button>
                          )}
                          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded border border-[#DCE3EE] dark:border-[#303C50] bg-slate-100/80 dark:bg-[#1B2436] text-slate-400 dark:text-[#77869D]">
                            Ctrl+Shift+K
                          </kbd>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* ================================================================= */}
            {/* DUAL-TAB DRAWER MODAL: HISTORY & 30-DAY PERSISTENT MEMORY */}
            {/* ================================================================= */}
            <AnimatePresence>
              {showHistoryModal && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 z-50 bg-white dark:bg-[#0E1422] p-3.5 flex flex-col space-y-3"
                >
                  {/* Top Bar with Dual Tabs */}
                  <div className="flex items-center justify-between border-b border-[#DCE3EE] dark:border-[#303C50] pb-2.5">
                    <div className="choice-buttons flex items-center">
                      <button
                        type="button"
                        onClick={() => setModalTab('history')}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${modalTab === 'history'
                            ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                            : 'text-slate-500 dark:text-[#B4BFD6] hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                      >
                        <History className="w-3.5 h-3.5 text-emerald-500" />
                        <span>History</span>
                        {sessions.length > 0 && (
                          <span className="text-[10px] px-1 rounded-full bg-slate-200 dark:bg-white/10 text-[#64748B] dark:text-[#A8B5CA] font-mono">
                            {sessions.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setModalTab('memory');
                          loadMemories();
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${modalTab === 'memory'
                            ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                            : 'text-slate-500 dark:text-[#B4BFD6] hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                        <span>30-Day Memory</span>
                        {memories.length > 0 && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono font-medium">
                            {memories.length}
                          </span>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowHistoryModal(false)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#222E45] transition-colors cursor-pointer"
                      aria-label="Close modal"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* TAB 1: CONVERSATION HISTORY */}
                  {modalTab === 'history' && (
                    <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                      {sessions.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500 dark:text-[#B4BFD6]">
                          No saved conversations yet.
                        </div>
                      ) : (
                        sessions.map((s, idx) => {
                          const sid = s.sessionId || s.id;
                          return (
                            <div
                              key={sid || idx}
                              className="group flex items-center justify-between p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] hover:border-emerald-400/60 dark:hover:border-emerald-500/40 bg-slate-50/70 dark:bg-[#161D2E] text-xs transition-colors gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  restoreSession(s);
                                  setShowHistoryModal(false);
                                }}
                                className="flex-1 text-left min-w-0 cursor-pointer space-y-1"
                              >
                                <div className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                                  {s.title || (s.messages?.[0]?.content?.slice(0, 45) ?? 'Skillio conversation')}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-[#B4BFD6] tabular-nums">
                                  {s.updatedAt ? new Date(s.updatedAt).toLocaleString() : `Session ${idx + 1}`}
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteSession(sid);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer shrink-0"
                                title="Delete conversation"
                                aria-label="Delete conversation"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* TAB 2: 30-DAY PERSISTENT USER MEMORY */}
                  {modalTab === 'memory' && (
                    <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 custom-scrollbar flex flex-col">
                      {/* Neural Memory Core Control HUD */}
                      <div className="p-3.5 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/40 via-[#0E1424] to-[#0A0D16] text-xs space-y-3 shadow-sm relative overflow-hidden">
                        {/* Ambient Neural Glow */}
                        <div className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-indigo-500/15 blur-2xl" />

                        <div className="flex items-start justify-between gap-3 relative z-10">
                          <div className="flex items-center gap-2.5">
                            <div className={cn(
                              "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 shadow-sm",
                              isMemoryEnabled
                                ? "bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border-indigo-500/40 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.25)]"
                                : "bg-slate-800/60 border-slate-700/60 text-slate-500"
                            )}>
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs tracking-tight">
                                  Neural Context Core
                                </span>
                                <span className={cn(
                                  "text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider border",
                                  isMemoryEnabled
                                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                                    : "bg-slate-800 border-slate-700 text-slate-400"
                                )}>
                                  {isMemoryEnabled ? '● Online' : '○ Disabled'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] mt-0.5">
                                30-day cross-session cognitive retention
                              </p>
                            </div>
                          </div>

                          {/* Toggle Switch */}
                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
                            {memories.length > 0 && (
                              <button
                                type="button"
                                onClick={handleClearAllMemories}
                                className="text-[11px] text-rose-400 hover:text-rose-300 font-medium cursor-pointer transition-colors mr-1"
                              >
                                Wipe All
                              </button>
                            )}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isMemoryEnabled}
                              onClick={handleToggleMemory}
                              className={cn(
                                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                                isMemoryEnabled ? "bg-indigo-600 shadow-[0_0_12px_rgba(99,102,241,0.5)]" : "bg-slate-700"
                              )}
                            >
                              <span
                                className={cn(
                                  "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                                  isMemoryEnabled ? "translate-x-5" : "translate-x-0"
                                )}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Telemetry Diagnostics Grid */}
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[10px] text-slate-400 font-mono relative z-10">
                          <div className="flex items-center gap-1.5 truncate">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">AES-256 Scoped</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span className="truncate">30d Auto-Prune</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate justify-end">
                            <span className="text-indigo-400 font-bold">{memories.length}</span>
                            <span>Tokens Active</span>
                          </div>
                        </div>
                      </div>

                      {/* Interactive Custom Memory Creator - Real User Functionality */}
                      <form
                        onSubmit={handleCreateCustomMemory}
                        className="p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#1B2436] space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <Plus className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Add Context Memory</span>
                          </span>
                          <div className="flex items-center gap-1">
                            {[
                              { id: 'directive', label: 'Directive' },
                              { id: 'tech_stack', label: 'Tech Stack' },
                              { id: 'learning_goal', label: 'Goal' },
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setNewMemoryCategory(cat.id)}
                                className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer",
                                  newMemoryCategory === cat.id
                                    ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-semibold"
                                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                )}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Type a custom instruction or preference for Skillio..."
                            value={newMemoryText}
                            onChange={(e) => setNewMemoryText(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <button
                            type="submit"
                            disabled={!newMemoryText.trim() || isSavingMemory}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-all shrink-0 flex items-center gap-1.5 active:scale-95"
                          >
                            {isSavingMemory ? (
                              <RotateCcw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Plus className="w-3 h-3" />
                            )}
                            <span>Save</span>
                          </button>
                        </div>
                      </form>

                      {/* Memories List or Autonomous State */}
                      {isMemoryLoading ? (
                        <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                          <RotateCcw className="w-4 h-4 animate-spin text-indigo-500" />
                          <span className="font-mono text-xs">Accessing cognitive graph...</span>
                        </div>
                      ) : memories.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500 dark:text-[#B4BFD6] space-y-2.5 my-auto flex flex-col items-center justify-center">
                          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-inner">
                            <Sparkles className="w-6 h-6" />
                          </div>
                          <div className="space-y-1 max-w-xs">
                            <h4 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-xs sm:text-sm">
                              Autonomous Context Learning Active
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] leading-relaxed">
                              Skillio automatically synthesizes key insights during chats and keeps your career goals in sync across sessions.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {memories.map((mem) => {
                            const daysLeft = Math.max(
                              1,
                              Math.ceil(
                                (new Date(mem.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                              )
                            );
                            const isEditing = editingMemoryId === mem.id;

                            const categoryColor =
                              mem.category === 'tech_stack'
                                ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/25'
                                : mem.category === 'learning_goal'
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                                  : mem.category === 'project_context'
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/25';

                            const isRestrictedMode = Boolean(
    isTestActive || /\/(mock-interviews\/room|interview-room|aptitude\/test)/i.test(location.pathname)
  );
  if (isRestrictedMode) return null;

  return (
                              <div
                                key={mem.id}
                                className="p-2.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50/70 dark:bg-[#161D2E] text-xs space-y-1.5 transition-all"
                              >
                                <div className="flex items-center justify-between text-[10px]">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md border font-medium uppercase tracking-wider text-[9px] ${categoryColor}`}
                                  >
                                    {(mem.category || 'context').replace('_', ' ')}
                                  </span>
                                  <div className="flex items-center gap-1 text-slate-400 tabular-nums">
                                    <Clock className="w-3 h-3" />
                                    <span>{daysLeft}d left</span>
                                  </div>
                                </div>

                                {isEditing ? (
                                  <div className="space-y-1.5 pt-1">
                                    <input
                                      type="text"
                                      value={editingContent}
                                      onChange={(e) => setEditingContent(e.target.value)}
                                      className="w-full px-2 py-1 text-xs rounded-lg border border-indigo-500/50 bg-white dark:bg-[#161D2E] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                      autoFocus
                                    />
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingMemoryId(null)}
                                        className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditMemory(mem.id)}
                                        className="px-2 py-0.5 rounded text-[11px] bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                                      >
                                        Save
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-start justify-between gap-2 pt-0.5">
                                    <p className="text-slate-800 dark:text-slate-200 text-xs leading-relaxed flex-1">
                                      {mem.content}
                                    </p>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditMemory(mem)}
                                        className="p-1 rounded text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-colors cursor-pointer"
                                        title="Edit memory"
                                        aria-label="Edit memory"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMemory(mem.id)}
                                        className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                                        title="Delete memory"
                                        aria-label="Delete memory"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};

export default FloatingAIAssistant;
