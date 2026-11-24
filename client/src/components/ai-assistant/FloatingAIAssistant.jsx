import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import katex from 'katex';
import {
  Send,
  X,
  RotateCcw,
  Square,
  Mic,
  MicOff,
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
  Sparkles,
  Minimize2,
  Maximize2,
  Radio,
} from 'lucide-react';
import { useAIAssistantStore } from '../../stores/useAIAssistantStore';
import { useAptitudeStore } from '../../stores/useAptitudeStore';
import { auth } from '../../services/firebase';
import { MermaidRenderer } from '../career/MermaidRenderer';
import { SkillioVoiceMode } from './SkillioVoiceMode';
import { highlightSyntax, getLanguageMeta } from '../../utils/codeHighlighter.js';

/**
 * Skillio AI Executive Brand Emblem
 * Bespoke geometric intelligence emblem — harmonized 8-point quantum nexus with faceted inner core.
 * Distinctive, recognizable, and high-contrast for instant recognition at any scale.
 */
const SkillioIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {/* 4-Point Sculpted Astroid Core */}
    <path
      d="M12 2C12 7.523 7.523 12 2 12C7.523 12 12 16.477 12 22C12 16.477 16.477 12 22 12C16.477 12 12 7.523 12 2Z"
      fill="currentColor"
    />
    {/* 4 Diagonal Harmonic Facets */}
    <path
      d="M12 7.5L13.5 10.5L16.5 12L13.5 13.5L12 16.5L10.5 13.5L7.5 12L10.5 10.5L12 7.5Z"
      fill="#FFFFFF"
      fillOpacity="0.4"
    />
    {/* High-Contrast Focal Intelligence Core */}
    <circle cx="12" cy="12" r="2.5" fill="#312E81" />
    <circle cx="12" cy="12" r="1.2" fill="#FFFFFF" />
  </svg>
);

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
  const normalized = text.replace(/\\\\([()\[\]])/g, '\\$1');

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
          className="inline-math px-0.5 text-slate-900 dark:text-slate-100 font-serif"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    // 2. Inline Code: `...`
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-indigo-600 dark:text-indigo-400 font-mono text-[13px] font-medium border border-slate-200/80 dark:border-slate-700/60 break-all"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }

    // 3. Bold: **...**
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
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
            className="text-indigo-600 dark:text-indigo-400 font-medium underline underline-offset-2 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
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
 * Syntax-Highlighted Code Container with Executive Header, One-Click Copy & Perfect Whitespace Preservation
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
    } catch (_) {}
  };

  return (
    <div className="w-full max-w-full rounded-xl border border-slate-800/80 dark:border-white/[0.09] bg-[#0B0F19] text-slate-100 overflow-hidden my-4 shadow-sm">
      {/* Code Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#121826] border-b border-slate-800/80 text-xs select-none">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${meta.dotColor || 'bg-indigo-400'}`} />
          <span className="font-mono font-medium text-xs text-slate-300">
            {meta.name}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer text-xs px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08]"
          title="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>

      {/* Code Body with exact whitespace, line height, and JetBrains/Geist monospace font */}
      <pre className="p-4 sm:p-5 w-full max-w-full overflow-x-auto whitespace-pre text-[13px] sm:text-[13.5px] font-mono leading-[1.65] text-slate-200 selection:bg-indigo-500/40 tab-4">
        <code>{highlightSyntax(cleanCode, language)}</code>
      </pre>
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
    .replace(/\\\\([()\[\]])/g, '\\$1')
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

    // 2. Table row check: starts and ends with | or contains |
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.includes('|')) {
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
    <div className="space-y-3.5 text-[15px] leading-[1.7] break-words font-sans selection:bg-indigo-500/20">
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
              className="my-4 py-2 overflow-x-auto text-center text-slate-900 dark:text-slate-100"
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

          // Syntax Code Block
          return <CodeContainer key={pIdx} language={language} codeBody={codeBody} />;
        }

        // 3. Structured Prose formatting (Headings, Subheadings, Lists, Tables, Blockquotes, Paragraphs)
        const blocks = parseMarkdownBlocks(part);

        return (
          <div key={pIdx} className="space-y-3">
            {blocks.map((block, bIdx) => {
              // Heading H1, H2, H3, H4 with ChatGPT-style breathing room
              if (block.type === 'h') {
                if (block.level === 1) {
                  return (
                    <h1
                      key={bIdx}
                      className="text-xl sm:text-[22px] font-bold text-slate-900 dark:text-white mt-6 mb-3 pb-1.5 border-b border-slate-200/80 dark:border-white/[0.08] leading-tight"
                    >
                      {renderInlineTokens(block.text)}
                    </h1>
                  );
                }
                if (block.level === 2) {
                  return (
                    <h2
                      key={bIdx}
                      className="text-lg sm:text-[18px] font-bold text-slate-900 dark:text-white mt-5 sm:mt-6 mb-2.5 leading-snug"
                    >
                      {renderInlineTokens(block.text)}
                    </h2>
                  );
                }
                if (block.level === 3) {
                  return (
                    <h3
                      key={bIdx}
                      className="text-[15px] sm:text-[16px] font-bold text-slate-900 dark:text-white mt-4 sm:mt-5 mb-2 leading-snug"
                    >
                      {renderInlineTokens(block.text)}
                    </h3>
                  );
                }
                return (
                  <h4
                    key={bIdx}
                    className="text-[14px] sm:text-[15px] font-semibold text-slate-800 dark:text-slate-200 mt-3.5 mb-1.5"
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
                    className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mt-5 mb-2 flex items-center gap-1.5"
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
                        className="flex items-start gap-2.5 text-slate-700 dark:text-[#C9D1D9] leading-[1.7]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2.5 shrink-0 shadow-2xs" />
                        <div className="flex-1 min-w-0">{renderInlineTokens(item)}</div>
                      </li>
                    ))}
                  </ul>
                );
              }

              // Ordered Numbered List
              if (block.type === 'ol') {
                return (
                  <ol key={bIdx} className="space-y-2 my-3 pl-0.5">
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        className="flex items-start gap-2 text-slate-700 dark:text-[#C9D1D9] leading-[1.7]"
                      >
                        <span className="font-mono font-semibold text-[13px] text-indigo-600 dark:text-indigo-400 shrink-0 min-w-[20px]">
                          {itemIdx + 1}.
                        </span>
                        <div className="flex-1 min-w-0">{renderInlineTokens(item)}</div>
                      </li>
                    ))}
                  </ol>
                );
              }

              // Blockquotes: > ...
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={bIdx}
                    className="border-l-3 border-indigo-500/80 dark:border-indigo-400/80 pl-3.5 my-3.5 text-slate-600 dark:text-slate-400 italic text-[14px] leading-relaxed space-y-1"
                  >
                    {block.lines.map((line, lIdx) => (
                      <div key={lIdx}>{renderInlineTokens(line)}</div>
                    ))}
                  </blockquote>
                );
              }

              // Markdown Tables
              if (block.type === 'table') {
                const parseRow = (line) =>
                  line
                    .split('|')
                    .map((c) => c.trim())
                    .filter((c, i, arr) => i > 0 && i < arr.length - 1);

                const headers = parseRow(block.rows[0]);
                const rows = block.rows.slice(2).map(parseRow);

                return (
                  <div
                    key={bIdx}
                    className="overflow-x-auto my-3.5 rounded-xl border border-slate-200 dark:border-[#1E2638] bg-white dark:bg-[#0D121F] shadow-2xs"
                  >
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-slate-100/80 dark:bg-[#151C2C] border-b border-slate-200 dark:border-[#1E2638]">
                          {headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-white"
                            >
                              {renderInlineTokens(h)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E2638]">
                        {rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={
                              rIdx % 2 === 0
                                ? 'bg-transparent'
                                : 'bg-slate-50/50 dark:bg-[#111728]/50'
                            }
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-3.5 py-2 text-slate-700 dark:text-[#C9D1D9]"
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
                <div key={bIdx} className="text-slate-700 dark:text-[#C9D1D9] leading-[1.7] my-3 sm:my-3.5 space-y-1.5">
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

export const FloatingAIAssistant = () => {
  const location = useLocation();

  // STRICT REQUIREMENT: Never show inside Resume Builder
  if (location.pathname.startsWith('/app/career/resume-builder')) {
    return null;
  }

  const {
    isOpen,
    isMinimized,
    messages,
    isLoading,
    error,
    modelPreference,
    includeActiveContext,
    activeContext,
    voiceModeEnabled,
    isListening,
    isSpeaking,
    sessions,
    toggleOpen,
    toggleMinimize,
    setIsOpen,
    setModelPreference,
    setIncludeActiveContext,
    setActiveContext,
    setVoiceModeEnabled,
    startNewChat,
    sendMessage,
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
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [isVoiceCallActive, setIsVoiceCallActive] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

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
        title: 'Data Structures and Algorithms Practice',
      });
    } else {
      setActiveContext(null);
    }
  }, [isTestActive, currentTest, currentIndex, testResult, location.pathname, setActiveContext]);

  // Global keyboard shortcut listener (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleOpen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleOpen]);

  // Auto-scroll messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, isMinimized]);

  const handleSend = (modifier = null) => {
    if (isLoading) return;
    const text = inputVal;
    setInputVal('');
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

  const openHistory = () => {
    loadUserHistory();
    setShowHistoryModal(true);
  };

  return (
    <>
      {/* ================================================================= */}
      {/* 1. DISTINCTIVE SKILLIO FLOATING LAUNCHER (BOTTOM-RIGHT POSITION) */}
      {/* Animated gradient border, breathing halo aura, and levitation physics */}
      {/* ================================================================= */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 select-none skillio-floating-levitate">
          {/* Breathing Ambient Aura Halo */}
          <div className="skillio-aura-halo absolute -inset-2 rounded-full pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity" />

          {/* Animated Gradient Border Outer Wrapper */}
          <button
            type="button"
            onClick={toggleOpen}
            className="relative p-[1.5px] rounded-full skillio-border-shimmer shadow-[0_8px_20px_-4px_rgba(99,102,241,0.32),0_2px_6px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_28px_-4px_rgba(139,92,246,0.45)] transition-all duration-300 ease-out cursor-pointer group hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 overflow-hidden"
            title="Open Skillio AI Mentor (Ctrl+K)"
          >
            {/* Shimmer Light Reflection Sweep */}
            <span className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent pointer-events-none skillio-sweep-light opacity-60" />

            {/* Inner Pill Body — Compact, minimal, executive size */}
            <div className="relative h-9 pl-1.5 pr-3 rounded-full bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-xl flex items-center gap-2">
              {/* Compact Avatar disk with flowing liquid mesh gradient */}
              <div className="w-6.5 h-6.5 rounded-full skillio-mesh-gradient text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform p-1">
                <SkillioIcon className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]" />
              </div>

              {/* Skillio Branding */}
              <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
                Skillio
              </span>

              {/* Anchored Live Online Pulse Indicator */}
              <span className="relative flex h-2 w-2" title="Online & Ready">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </div>
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. SKILLIO DRAWER WINDOW (DOCKING AT BOTTOM-RIGHT) */}
      {/* ================================================================= */}
      {isOpen && (
        <div
          className={`fixed right-4 sm:right-8 bottom-4 sm:bottom-8 z-50 rounded-2xl border border-slate-200/90 dark:border-white/[0.09] bg-white dark:bg-[#0D121D] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.18),0_0_0_1px_rgba(15,23,42,0.04)] dark:shadow-[0_25px_60px_-12px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden transition-all duration-300 ease-out ${isMinimized
            ? 'w-72 sm:w-80 h-14'
            : 'w-[calc(100vw-2rem)] sm:w-[480px] max-w-[calc(100vw-2rem)] h-[86vh] sm:h-[660px]'
            }`}
        >
          {/* Header Bar — Clean, Branded, Minimize/Maximize, Close */}
          <div
            className={`p-3.5 sm:p-4 bg-slate-50/95 dark:bg-[#080B11]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 ${isMinimized ? 'cursor-pointer hover:bg-slate-100/90 dark:hover:bg-[#111728]' : ''
              }`}
            onClick={isMinimized ? toggleMinimize : undefined}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <SkillioIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight truncate flex items-center gap-1.5">
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">Skillio</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                      AI Mentor
                    </span>
                  </h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Online
                  </span>
                </div>

                {!isMinimized && (
                  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                    {/* Model Router Indicator */}
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowModelPicker((prev) => !prev);
                        }}
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-600 dark:text-[#8B949E] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        title="AI Provider Routing"
                      >
                        <span>
                          {modelPreference === 'auto'
                            ? 'Auto Router'
                            : modelPreference === 'gemini'
                              ? 'Gemini'
                              : modelPreference === 'openai'
                                ? 'OpenAI'
                                : 'Llama'}
                        </span>
                        <ChevronDown className="w-2.5 h-2.5 opacity-60" />
                      </button>

                      {showModelPicker && (
                        <div className="absolute left-0 mt-1 z-30 w-52 rounded-xl border border-slate-200 dark:border-[#1C2436] bg-white dark:bg-[#0D121D] shadow-lg p-1 text-[11px] space-y-0.5 animate-in fade-in duration-100">
                          {[
                            { id: 'auto', label: 'Auto (Intelligent Multi-Model)' },
                            { id: 'gemini', label: 'Google Gemini' },
                            { id: 'openai', label: 'OpenAI (GPT-4o)' },
                            { id: 'llama', label: 'Llama (Groq OSS)' },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setModelPreference(m.id);
                                setShowModelPicker(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${modelPreference === m.id
                                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold'
                                : 'text-slate-600 dark:text-[#8B949E] hover:bg-slate-100 dark:hover:bg-[#1C2436]'
                                }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                      Auto-Language Detection
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Header Action Buttons */}
            <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-400">
              {!isMinimized && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsVoiceCallActive((prev) => !prev);
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-semibold transition-all cursor-pointer flex items-center gap-1 ${isVoiceCallActive
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 border border-indigo-200/80 dark:border-indigo-500/30 shadow-2xs'
                      }`}
                    title="Real-Time Two-Way Voice Call (ChatGPT Voice Mode)"
                  >
                    <Radio className="w-3 h-3 text-indigo-500 dark:text-indigo-400 animate-pulse" />
                    <span>{isVoiceCallActive ? 'Exit Voice' : 'Voice Mode'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startNewChat();
                    }}
                    className="w-7 h-7 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center justify-center"
                    title="New Chat Session"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openHistory();
                    }}
                    className="w-7 h-7 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center justify-center"
                    title="Chat History"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMinimize();
                }}
                className="w-7 h-7 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center justify-center"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                }}
                className="w-7 h-7 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition-colors cursor-pointer flex items-center justify-center"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {isVoiceCallActive ? (
                <SkillioVoiceMode
                  onCloseVoiceMode={() => setIsVoiceCallActive(false)}
                  onAppendMessage={(role, content) => {
                    useAIAssistantStore.setState((state) => ({
                      messages: [
                        ...state.messages,
                        {
                          id: `msg_voice_${Date.now()}_${role[0]}`,
                          role,
                          content,
                          model: role === 'assistant' ? 'Skillio Realtime Voice' : undefined,
                          timestamp: new Date().toISOString(),
                        },
                      ],
                    }));
                  }}
                  getConversationHistory={() => messages.map((m) => ({ role: m.role, content: m.content }))}
                  activeContext={includeActiveContext ? activeContext : null}
                />
              ) : (
                <>
                  {/* Context-Aware Question Bar */}
                  {activeContext && (
                    <div className="px-3.5 py-1.5 bg-indigo-50/60 dark:bg-indigo-950/20 border-b border-indigo-100/70 dark:border-indigo-900/30 flex items-center justify-between text-[11px] text-indigo-950 dark:text-indigo-200">
                      <div className="flex items-center gap-1.5 truncate">
                        <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="font-medium truncate">
                          {activeContext.type === 'aptitude_question'
                            ? `Aptitude: ${activeContext.topic} (Q${activeContext.questionNumber} of ${activeContext.totalQuestions})`
                            : activeContext.type === 'aptitude_result'
                              ? `Assessment: ${activeContext.topic} (${activeContext.score}/15 Marks)`
                              : activeContext.title}
                        </span>
                      </div>
                      <label className="flex items-center gap-1 shrink-0 text-[10px] cursor-pointer font-mono select-none">
                        <input
                          type="checkbox"
                          checked={includeActiveContext}
                          onChange={(e) => setIncludeActiveContext(e.target.checked)}
                          className="rounded accent-indigo-600"
                        />
                        <span>Attach Screen Context</span>
                      </label>
                    </div>
                  )}

                  {/* Messages Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FBFBFC] dark:bg-[#090C13]">
                    {messages.map((msg) => {
                      const isUser = msg.role === 'user';
                      const isCopied = copiedMsgId === msg.id;

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                        >
                          {isUser ? (
                            <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-indigo-600 text-white px-3.5 py-2.5 text-xs shadow-xs leading-relaxed break-words whitespace-pre-wrap">
                              {msg.content
                                ?.replace(/\[Action:\s*visualize_solution\]/gi, 'Visualize solution as a flowchart')
                                ?.replace(/\[Action:\s*([^\]]+)\]/gi, '$1')
                                ?.trim() || msg.content}
                            </div>
                          ) : (
                            <div className="w-full text-xs leading-relaxed text-slate-800 dark:text-[#E6EDF3] break-words py-1">
                              <FormattedMessage content={msg.content} onRetry={regenerateLastMessage} />
                            </div>
                          )}

                          {/* Mentor metadata & actions */}
                          {!isUser && (
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 dark:text-[#8B949E] font-mono px-1 flex-wrap pt-0.5">
                              <span>{msg.model || 'Skillio'}</span>
                              <span>•</span>
                              <button
                                type="button"
                                onClick={() => handleVisualizeMessage(msg)}
                                className="hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-500 dark:text-[#8B949E] transition-colors flex items-center gap-1 cursor-pointer font-medium"
                                title="Generate Mermaid flowchart for this solution"
                              >
                                <Eye className="w-2.5 h-2.5 text-indigo-500" />
                                <span>Visualize</span>
                              </button>
                              <span>•</span>
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg)}
                                className="hover:text-slate-900 dark:hover:text-white transition-colors flex items-center gap-0.5 cursor-pointer"
                                title="Copy response"
                              >
                                {isCopied ? (
                                  <Check className="w-2.5 h-2.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-2.5 h-2.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSpeaking) stopSpeaking();
                                  else speakText(msg.content);
                                }}
                                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                                title={isSpeaking ? 'Stop audio' : 'Listen with text-to-speech'}
                              >
                                {isSpeaking ? (
                                  <VolumeX className="w-2.5 h-2.5 text-rose-500" />
                                ) : (
                                  <Volume2 className="w-2.5 h-2.5" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Subtle loading indicator */}
                    {isLoading && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-[#1C2436] text-xs text-slate-500 dark:text-[#8B949E] w-fit shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
                        <span>Skillio is analyzing concept & formulating solution...</span>
                      </div>
                    )}

                    {/* Error Banner */}
                    {error && (
                      <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-2">
                        <p className="leading-relaxed">{error}</p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] text-rose-500 dark:text-rose-400 font-semibold uppercase tracking-wider">
                            Switch provider:
                          </span>
                          <button
                            type="button"
                            onClick={() => setModelPreference('auto')}
                            className="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-medium transition-colors shadow-xs"
                          >
                            ⚡ Auto Mode
                          </button>
                          <button
                            type="button"
                            onClick={() => setModelPreference('gemini')}
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#121826] hover:bg-slate-100 dark:hover:bg-[#1C2436] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#1C2436] text-[11px] font-medium transition-colors"
                          >
                            Gemini
                          </button>
                          <button
                            type="button"
                            onClick={() => setModelPreference('llama')}
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#121826] hover:bg-slate-100 dark:hover:bg-[#1C2436] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#1C2436] text-[11px] font-medium transition-colors"
                          >
                            Llama (Groq)
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Clean prompt starters on empty conversation */}
                    {messages.length <= 1 && (
                      <div className="pt-2 pb-1 space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold block px-1">
                          Quick Questions
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { text: 'Binary Search in Python', desc: 'Code & complexity' },
                            { text: 'Aptitude: Profit & Loss', desc: 'Formulas & shortcuts' },
                            { text: 'TCS NQT Preparation', desc: 'Topic distribution' },
                            { text: 'Explain Two Pointers', desc: 'Array technique' },
                          ].map((starter, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => sendMessage(starter.text)}
                              className="text-left p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.06] hover:border-indigo-300 dark:hover:border-indigo-500/40 bg-white dark:bg-white/[0.03] hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition-all cursor-pointer group shadow-2xs"
                            >
                              <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                                {starter.text}
                              </div>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                {starter.desc}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Composer */}
                  <div className="p-3 bg-white dark:bg-[#0D121D] border-t border-slate-200/80 dark:border-white/[0.07] shrink-0 space-y-2">
                    <div className="flex items-center gap-2">
                      {/* Prominent Voice Mode Button */}
                      <button
                        type="button"
                        onClick={() => setIsVoiceCallActive(true)}
                        className="relative z-10 p-2 rounded-xl border bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200/80 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-all cursor-pointer shadow-2xs shrink-0"
                        title="Start Real-Time Two-Way Voice Call (Voice Mode)"
                      >
                        <Mic className="w-4 h-4" />
                      </button>

                      {/* Input Field */}
                      <div className="relative flex-1 min-w-0">
                        <textarea
                          ref={inputRef}
                          rows={1}
                          value={inputVal}
                          onChange={(e) => setInputVal(e.target.value)}
                          onKeyDown={handleKeyDown}
                          writingsuggestions="false"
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
                              : 'Ask Skillio in English, Hindi, Marathi...'
                          }
                          className="w-full resize-none px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#080B11] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#8B949E] focus:outline-none focus:ring-1 focus:ring-indigo-500 max-h-24 leading-relaxed"
                        />
                      </div>

                      {/* Submit / Stop */}
                      {isLoading ? (
                        <button
                          type="button"
                          onClick={stopGeneration}
                          className="relative z-10 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all cursor-pointer shadow-xs shrink-0"
                          title="Stop generation"
                        >
                          <Square className="w-4 h-4 fill-current" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSend()}
                          disabled={!inputVal.trim()}
                          className="relative z-10 p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-all cursor-pointer shadow-xs disabled:cursor-not-allowed shrink-0"
                          title="Send message"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Sub-footer Controls */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-[#8B949E] font-mono pt-0.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsVoiceCallActive(true)}
                          className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                        >
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>Tap for Live Voice Mode</span>
                        </button>
                      </div>

                      {messages.length > 1 && !isLoading && (
                        <button
                          type="button"
                          onClick={regenerateLastMessage}
                          className="hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                          title="Regenerate last answer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* ================================================================= */}
          {/* HISTORY DRAWER MODAL WITH DELETE CONVERSATION FUNCTIONALITY */}
          {/* ================================================================= */}
          {showHistoryModal && (
            <div className="absolute inset-0 z-50 bg-white dark:bg-[#0D121D] p-4 flex flex-col space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-2.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <History className="w-4 h-4 text-indigo-500" />
                  <span>Skillio Conversation History</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2">
                {sessions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 dark:text-[#8B949E]">
                    No past sessions found.
                  </div>
                ) : (
                  sessions.map((s, idx) => {
                    const sid = s.sessionId || s.id;
                    return (
                      <div
                        key={sid || idx}
                        className="group flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] hover:border-indigo-400 dark:hover:border-indigo-500/40 bg-slate-50/70 dark:bg-[#080B11] text-xs transition-all shadow-2xs gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            restoreSession(s);
                            setShowHistoryModal(false);
                          }}
                          className="flex-1 text-left min-w-0 cursor-pointer space-y-1"
                        >
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {s.title || (s.messages?.[0]?.content?.slice(0, 45) ?? 'Skillio Chat')}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-[#8B949E] font-mono">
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
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default FloatingAIAssistant;
