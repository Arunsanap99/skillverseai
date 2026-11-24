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
          { key: i, className: 'text-amber-300 font-semibold' },
          part
        );
      }
      return React.createElement(
        'span',
        { key: i, className: 'text-slate-400 dark:text-slate-500 italic' },
        part
      );
    }

    // 2. Strings (soft emerald green)
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'")) ||
      (part.startsWith('`') && part.endsWith('`'))
    ) {
      return React.createElement(
        'span',
        { key: i, className: 'text-emerald-400 dark:text-emerald-300' },
        part
      );
    }

    // 3. Decorators (@decorator)
    if (part.startsWith('@')) {
      return React.createElement(
        'span',
        { key: i, className: 'text-amber-300 dark:text-amber-200 font-medium' },
        part
      );
    }

    // 4. Booleans, Nulls, None, True, False (warm amber)
    if (BOOLEANS_NULLS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-amber-400 font-semibold' },
        part
      );
    }

    // 5. Numbers (warm orange)
    if (/^(?:\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|0x[0-9a-fA-F]+|0b[01]+)$/.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-orange-300 font-mono' },
        part
      );
    }

    // 6. Keywords (refined violet/purple)
    if (KEYWORDS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-purple-400 dark:text-purple-300 font-semibold' },
        part
      );
    }

    // 7. Built-in types & Standard Library (crisp cyan/sky)
    if (BUILTINS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-cyan-400 dark:text-cyan-300 font-medium' },
        part
      );
    }

    // 8. Function or Method Calls (sky blue)
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(part)) {
      const nextPart = parts[i + 1] || '';
      if (nextPart.trim().startsWith('(')) {
        return React.createElement(
          'span',
          { key: i, className: 'text-sky-300 dark:text-sky-200' },
          part
        );
      }
    }

    // 9. Multi-char Operators (light slate)
    if (OPERATORS_REGEX.test(part)) {
      return React.createElement(
        'span',
        { key: i, className: 'text-slate-300 dark:text-slate-400 font-medium' },
        part
      );
    }

    // Plain text / whitespace / delimiters (exact preservation)
    return part;
  });
};

export default {
  getLanguageMeta,
  highlightSyntax,
};
