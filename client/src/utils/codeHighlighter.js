import React from 'react';

/**
 * SkillVerse AI — Executive Multi-Language Syntax Highlighter
 * 
 * Provides developer-grade syntax highlighting inspired by VS Code and JetBrains:
 * - Accurate token classification for Python, Java, JavaScript, TypeScript, C++, C, SQL, HTML, CSS, JSON, Go, Rust, Bash
 * - Preserves exact original whitespace, indentation, line breaks, and tabs
 * - High-contrast accessible color scheme on refined dark editor background (#0B0F19)
 *
 * Developed by Arun Sanap.
 */

export const getLanguageMeta = (lang = '') => {
  const normalized = (lang || '').toLowerCase().trim();
  switch (normalized) {
    case 'python':
    case 'py':
      return { name: 'Python', dotColor: 'bg-amber-400' };
    case 'javascript':
    case 'js':
    case 'jsx':
      return { name: 'JavaScript', dotColor: 'bg-yellow-400' };
    case 'typescript':
    case 'ts':
    case 'tsx':
      return { name: 'TypeScript', dotColor: 'bg-sky-400' };
    case 'java':
      return { name: 'Java', dotColor: 'bg-orange-500' };
    case 'cpp':
    case 'c++':
      return { name: 'C++', dotColor: 'bg-blue-400' };
    case 'c':
      return { name: 'C', dotColor: 'bg-blue-300' };
    case 'csharp':
    case 'cs':
    case 'c#':
      return { name: 'C#', dotColor: 'bg-purple-500' };
    case 'sql':
    case 'postgresql':
    case 'mysql':
      return { name: 'SQL', dotColor: 'bg-indigo-400' };
    case 'html':
      return { name: 'HTML', dotColor: 'bg-rose-400' };
    case 'css':
    case 'scss':
      return { name: 'CSS', dotColor: 'bg-cyan-400' };
    case 'json':
      return { name: 'JSON', dotColor: 'bg-emerald-400' };
    case 'bash':
    case 'sh':
    case 'shell':
    case 'zsh':
      return { name: 'Shell', dotColor: 'bg-emerald-500' };
    case 'go':
    case 'golang':
      return { name: 'Go', dotColor: 'bg-sky-300' };
    case 'rust':
    case 'rs':
      return { name: 'Rust', dotColor: 'bg-orange-400' };
    case 'php':
      return { name: 'PHP', dotColor: 'bg-indigo-300' };
    case 'ruby':
    case 'rb':
      return { name: 'Ruby', dotColor: 'bg-red-500' };
    case 'kotlin':
    case 'kt':
      return { name: 'Kotlin', dotColor: 'bg-violet-400' };
    case 'swift':
      return { name: 'Swift', dotColor: 'bg-orange-500' };
    case 'yaml':
    case 'yml':
      return { name: 'YAML', dotColor: 'bg-rose-400' };
    case 'xml':
      return { name: 'XML', dotColor: 'bg-amber-500' };
    default:
      return {
        name: normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : 'Code',
        dotColor: 'bg-indigo-400',
      };
  }
};

const KEYWORDS_REGEX =
  /\b(?:def|class|return|function|const|let|var|if|else|elif|for|while|do|switch|case|default|break|continue|import|from|as|export|new|try|catch|finally|throw|throws|typeof|instanceof|async|await|yield|lambda|pass|raise|assert|with|global|nonlocal|in|is|not|and|or|public|private|protected|static|final|abstract|synchronized|volatile|transient|native|interface|implements|extends|package|template|typename|virtual|override|constexpr|extern|inline|namespace|using|struct|union|enum|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|ON|GROUP|BY|HAVING|ORDER|ASC|DESC|LIMIT|OFFSET|UNION|ALL|CREATE|TABLE|DROP|ALTER|ADD|CONSTRAINT|PRIMARY|KEY|FOREIGN|REFERENCES|CHECK|DEFAULT|INDEX|VIEW|DISTINCT|CASE|WHEN|THEN|COUNT|SUM|AVG|MIN|MAX|LIKE|BETWEEN|EXISTS)\b/i;

const BUILTINS_REGEX =
  /\b(?:print|len|range|enumerate|zip|map|filter|sorted|sum|min|max|abs|round|open|input|isinstance|issubclass|type|id|dir|help|super|self|this|int|float|double|char|boolean|bool|string|long|short|byte|void|String|Integer|Boolean|Double|Float|List|ArrayList|Map|HashMap|Set|HashSet|Queue|Stack|System|Math|Arrays|Collections|Optional|Stream|vector|unordered_map|unordered_set|cout|cin|endl|pair|deque|Promise|Array|Object|Function|Symbol|Error|JSON|Date|RegExp|console|window|document)\b/;

const BOOLEANS_NULLS_REGEX = /^(true|false|null|undefined|None|True|False|nil|NULL|nullptr|NaN|Infinity)$/;

const OPERATORS_REGEX = /^([=!<>]=|=>|->|\+\+|--|&&|\|\||[+\-*/%&|^~<>=!?:.]+)$/;

/**
 * Tokenizes and highlights code without modifying indentation or newlines
 */
export const highlightSyntax = (code, language = '') => {
  if (!code) return '';

  const tokenRegex =
    /(\/\/[^\n]*|#[^\n]*|--[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|@\w+|#\w+|\b[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\()|\b[a-zA-Z_$][a-zA-Z0-9_$]*\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|0x[0-9a-fA-F]+\b|[=!<>]=|=>|->|\+\+|--|&&|\|\||[+\-*/%&|^~<>=!?:.]+)/g;

  const parts = code.split(tokenRegex).filter((part) => part !== undefined && part !== '');

  return parts.map((part, i) => {

    // 1. Comments (slate muted italic)
    if (
      part.startsWith('//') ||
      part.startsWith('#') ||
      part.startsWith('--') ||
      part.startsWith('/*')
    ) {
      if (/^#(include|define|ifdef|ifndef|endif)\b/i.test(part)) {
        return React.createElement(
          'span',
          { key: i, className: 'text-amber-700 dark:text-amber-300 font-semibold' },
          part
        );
      }
      return React.createElement(
        'span',
        { key: i, className: 'text-slate-500 dark:text-slate-500 italic' },
        part
      );
    }

    // 2. Strings (emerald)
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'")) ||
      (part.startsWith('`') && part.endsWith('`'))
    ) {
      return React.createElement(
        'span',
        { key: i, className: 'text-emerald-700 dark:text-emerald-300' },
        part
      );
    }

    // 3. Decorators (@decorator)
    if (part.startsWith('@')) {
      return React.createElement(
        'span',
        { key: i, className: 'text-amber-700 dark:text-amber-200 font-medium' },
        part
      );
    }

    // 4. Booleans, Nulls, None, True, False (amber)
    if (BOOLEANS_NULLS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-amber-700 dark:text-amber-400 font-semibold' },
        part
      );
    }

    // 5. Numbers (warm orange)
    if (/^(?:\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|0x[0-9a-fA-F]+|0b[01]+)$/.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-orange-600 dark:text-orange-300' },
        part
      );
    }

    // 6. Keywords (violet / purple)
    if (KEYWORDS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-violet-600 dark:text-purple-300 font-semibold' },
        part
      );
    }

    // 7. Built-in types & Standard Library (teal / cyan)
    if (BUILTINS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-teal-700 dark:text-cyan-300 font-medium' },
        part
      );
    }

    // 8. Function or Method Calls (blue / sky)
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(part)) {
      const nextPart = parts[i + 1] || '';
      if (nextPart.trim().startsWith('(')) {
        return React.createElement(
          'span',
          { key: i, className: 'text-blue-600 dark:text-sky-300' },
          part
        );
      }
    }

    // 9. Multi-char Operators (neutral slate)
    if (OPERATORS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-slate-600 dark:text-slate-400' },
        part
      );
    }

    // Plain text / whitespace / delimiters (exact preservation)
    return part;
  });
};

/**
 * Splits syntax-highlighted tokens cleanly by line while preserving token styling
 * across multi-line comments or strings.
 * @param {string} code
 * @param {string} language
 * @returns {Array<Array<string|React.ReactElement>>}
 */
export const highlightLines = (code, language = '') => {
  if (!code) return [[]];
  const tokens = highlightSyntax(code, language);
  if (!Array.isArray(tokens)) return [[tokens]];

  const lines = [[]];
  tokens.forEach((tok, tokIdx) => {
    if (typeof tok === 'string') {
      const segments = tok.split('\n');
      segments.forEach((seg, sIdx) => {
        if (sIdx > 0) lines.push([]);
        if (seg) lines[lines.length - 1].push(seg);
      });
    } else if (React.isValidElement(tok)) {
      const text = typeof tok.props?.children === 'string' ? tok.props.children : '';
      if (!text.includes('\n')) {
        lines[lines.length - 1].push(tok);
      } else {
        const segments = text.split('\n');
        segments.forEach((seg, sIdx) => {
          if (sIdx > 0) lines.push([]);
          if (seg) {
            lines[lines.length - 1].push(
              React.cloneElement(tok, { key: `${tokIdx}_${sIdx}` }, seg)
            );
          }
        });
      }
    }
  });

  return lines;
};

/**
 * Computes normalized indentation levels for each line (carrying guide continuity across blank lines).
 * @param {string} code
 * @returns {{ indentSize: number, levels: number[], normalizedLines: string[] }}
 */
export const computeIndentGuides = (code = '') => {
  const rawLines = (code || '').split('\n');

  // Detect 2-space vs 4-space indentation naturally from first indented line
  let detectedSize = 4;
  for (const line of rawLines) {
    if (!line.trim()) continue;
    const match = line.match(/^( +)/);
    if (match) {
      const count = match[1].length;
      if (count > 0 && count % 4 !== 0 && count % 2 === 0) {
        detectedSize = 2;
        break;
      }
      if (count >= 4) {
        detectedSize = 4;
        break;
      }
    }
  }

  const normalizedLines = rawLines.map((l) => l.replace(/\t/g, ' '.repeat(detectedSize)));
  const rawCounts = normalizedLines.map((line) => {
    if (!line.trim()) return null;
    const m = line.match(/^( +)/);
    return m ? m[1].length : 0;
  });

  // Carry indentation guide continuity through blank lines inside indented blocks
  const levels = rawCounts.map((cnt, idx) => {
    if (cnt !== null) {
      return Math.floor(cnt / detectedSize);
    }
    let prev = 0;
    for (let i = idx - 1; i >= 0; i--) {
      if (rawCounts[i] !== null) {
        prev = rawCounts[i];
        break;
      }
    }
    let next = 0;
    for (let i = idx + 1; i < rawCounts.length; i++) {
      if (rawCounts[i] !== null) {
        next = rawCounts[i];
        break;
      }
    }
    return Math.floor(Math.min(prev, next) / detectedSize);
  });

  return { indentSize: detectedSize, levels, normalizedLines };
};

export default {
  getLanguageMeta,
  highlightSyntax,
  highlightLines,
  computeIndentGuides,
};
