/**
 * SkillVerse AI — Executive Mermaid.js Repair & Validation Engine
 * 
 * Auto-corrects common LLM Mermaid syntax deviations:
 * 1. Converts invalid single-dash arrows: A -> B into valid A --> B
 * 2. Normalizes condition labels: -- Yes --> into standard -->|Yes|
 * 3. Replaces backticks with single quotes
 * 4. Strips curly braces {} inside label text to protect diamond parsing
 * 5. Sanitizes nested brackets: arr[mid] inside unquoted labels to arr(mid)
 * 6. Wraps unquoted node labels: A[text] -> A["text"]
 * 7. Wraps unquoted decision diamonds: A{cond?} -> A{"cond?"}
 * 8. Preserves stadium nodes: A(["Start"])
 * 9. Enforces flowchart TD root declaration if missing or converted from LR
 * 10. Removes non-diagram conversational prefixes
 *
 * Developed by Arun Sanap.
 */

const DIAGRAM_KEYWORDS = [
  'flowchart',
  'graph',
  'sequencediagram',
  'classdiagram',
  'statediagram',
  'erdiagram',
  'gitgraph',
  'pie',
  'mindmap',
  'timeline',
  'quadrantchart',
  'c4context',
  'gantt',
  'sankey-beta',
  'xychart-beta',
];

/**
 * Checks whether an SVG string is a Mermaid parse error / bomb diagram
 */
export const isMermaidBombSvg = (svgText) => {
  if (!svgText || typeof svgText !== 'string') return true;
  // Strip <style> blocks first: Mermaid v12 emits `.error-icon` and `.error-text` rules inside every valid SVG
  const bodyWithoutStyles = svgText.replace(/<style[\s\S]*?<\/style>/gi, '');
  return (
    /aria-roledescription\s*=\s*["']error["']/i.test(bodyWithoutStyles) ||
    /class\s*=\s*["'][^"']*\berror-(?:icon|text|svg)\b/i.test(bodyWithoutStyles) ||
    bodyWithoutStyles.includes('Syntax error in text')
  );
};

/**
 * Purges any rogue Mermaid error bomb elements or SVGs injected into document.body
 */
export const purgeMermaidDomBombs = () => {
  if (typeof document === 'undefined') return;
  try {
    // Only target explicit Mermaid error alert elements, NEVER active rendering containers
    const errorEls = document.querySelectorAll(
      '#dmermaid, .mermaid-error, svg.error-svg, svg[id="error-svg"], [aria-roledescription="error"]'
    );
    errorEls.forEach((el) => {
      try {
        if (
          el.id === 'dmermaid' ||
          el.id === 'error-svg' ||
          el.classList?.contains('mermaid-error') ||
          el.classList?.contains('error-svg') ||
          el.getAttribute?.('aria-roledescription') === 'error'
        ) {
          el.remove();
        }
      } catch (_) {}
    });
  } catch (_) {}
};

/**
 * Deep syntax repair and sanitizer for Mermaid diagrams
 */
export const repairMermaidSyntax = (raw) => {
  if (!raw || typeof raw !== 'string') return '';

  let clean = raw
    .replace(/```mermaid/gi, '')
    .replace(/```/g, '')
    .trim();

  // Strip non-diagram introductory sentences before diagram keyword
  const lines = clean.split('\n');
  const startIdx = lines.findIndex((l) =>
    DIAGRAM_KEYWORDS.some((kw) => l.trim().toLowerCase().startsWith(kw))
  );

  if (startIdx > -1) {
    clean = lines.slice(startIdx).join('\n');
  }

  // Check if diagram begins with any recognized mermaid type
  const firstWord = clean.trim().split(/[\s\n]/)[0].toLowerCase();
  const hasRecognizedType = DIAGRAM_KEYWORDS.some((kw) => firstWord.startsWith(kw));

  if (!hasRecognizedType) {
    clean = `flowchart TD\n${clean}`;
  }

  // Standardize graph / flowchart to flowchart TD for optimal layout in narrow drawers
  clean = clean.replace(/^(flowchart|graph)\s+(LR|TD|TB|BT|RL)\b;?/im, 'flowchart TD');
  clean = clean.replace(/^graph\s*;?$/im, 'flowchart TD');

  // Strip curly quotes & normalize unicode comparison/arrow glyphs globally across all diagram types
  clean = clean
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/→/g, '-->')
    .replace(/⇒/g, '==>')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=');

  // If this is not a flowchart or graph (e.g. sequenceDiagram, classDiagram), normalize markdown noise cleanly
  const isFlowchartOrGraph =
    clean.trim().toLowerCase().startsWith('flowchart') ||
    clean.trim().toLowerCase().startsWith('graph');

  if (!isFlowchartOrGraph) {
    return clean
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .trim();
  }

  // Step 0: Convert -- Condition --> and -- Condition --- arrow labels to standard Mermaid -->|Condition|
  clean = clean.replace(/--\s*((?:(?!->|-->|---).)+?)\s*-->/g, '-->|$1|');
  clean = clean.replace(/--\s*((?:(?!->|-->|---).)+?)\s*---/g, '---| $1 |');

  // Step 1: Convert single dash arrows -> to valid mermaid -->
  clean = clean.replace(/([^\-.=])->([^\-.=>])/g, '$1 --> $2');
  clean = clean.replace(/^->([^\-.=>])/gm, '--> $1');

  // Step 2: Replace backticks with single quotes
  clean = clean.replace(/`/g, "'");

  // Step 2.5: Auto-heal unclosed brackets and quotes on lines caused by truncated outputs
  const autoCloseLine = (raw) => {
    let l = raw.trim();
    if (!l || l.startsWith('%%') || l.startsWith('flowchart') || l.startsWith('graph')) return raw;
    if (l.includes('(["') && !l.includes('"])')) return l.replace(/"?$/, '"])');
    if (l.includes('([') && !l.includes('])')) return l.replace(/"?$/, '"])');
    if (l.includes('[("') && !l.includes('")]')) return l.replace(/"?$/, '")]');
    if (l.includes('[(') && !l.includes(')]')) return l.replace(/"?$/, '")]');
    if (l.includes('["') && !l.includes('"]')) return l.replace(/"?$/, '"]');
    if (l.includes('{"') && !l.includes('"}')) return l.replace(/"?$/, '"}');
    if (l.includes('[') && !l.includes(']')) return l.replace(/"?$/, '"]');
    if (l.includes('{') && !l.includes('}')) return l.replace(/"?$/, '"}');
    return raw;
  };

  clean = clean.split('\n').map(autoCloseLine).join('\n');

  // Step 3: Unchain multi-hop arrows and split multiple concatenated nodes safely
  const regexSplit = /([\]\)\}])[ \t]+(?=[a-zA-Z0-9_]+(?:\s*(?:-->|-\.->|==>|->)|\[|\{|\(|\(\[))/g;
  const expandedLines = [];
  for (const rawLine of clean.split('\n')) {
    const splitLine = rawLine.replace(regexSplit, '$1\n    ');
    for (const subLine of splitLine.split('\n')) {
      const trimmedSub = autoCloseLine(subLine.trim());
      if (!trimmedSub || trimmedSub.startsWith('%%') || trimmedSub.startsWith('flowchart') || trimmedSub.startsWith('graph')) {
        expandedLines.push(subLine);
        continue;
      }

      // Decompose chained arrows: A -->|label| B[text] --> C => A -->|label| B[text] \n B --> C
      let currentLines = [trimmedSub];
      let changed = true;
      while (changed) {
        changed = false;
        const nextBatch = [];
        for (const cur of currentLines) {
          const match = cur.match(/^([\s\S]*?(?:-->|---|==>|\.->)(?:\|[^|\n]+\|)?\s*([a-zA-Z0-9_-]+)(?:\["[^"]*"\]|\{"[^"]*"\}|\(\["[^"]*"\]\)|\([^\(\)\n]+\)|\[[^\]\n]+\])?)\s*(?:-->|---|==>|\.->)\s*(.*)$/);
          if (match) {
            const firstPart = match[1];
            const middleNodeId = match[2];
            const rest = match[3];
            nextBatch.push(firstPart);
            nextBatch.push(`${middleNodeId} --> ${rest}`);
            changed = true;
          } else {
            nextBatch.push(cur);
          }
        }
        currentLines = nextBatch;
      }
      expandedLines.push(...currentLines.map(cl => '    ' + cl.trim()));
    }
  }

  // Step 4: Sanitize line by line with token protection for valid quoted nodes
  const repaired = expandedLines
    .map((line) => {
      let l = line.trimEnd();

      // 1. Protect multi-delimiter shapes (stadium, cylinder/DB, subroutine, circle, hexagon, parallelogram)
      const stadiumTokens = [];
      l = l.replace(/([a-zA-Z0-9_-]+)\(\["([^"]*)"\]\)/g, (_, id, txt) => {
        const ph = `__STADIUM_${stadiumTokens.length}__`;
        const safeTxt = txt.replace(/[{}]/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
        stadiumTokens.push(`${id}(["${safeTxt}"])`);
        return ph;
      });
      l = l.replace(/([a-zA-Z0-9_-]+)\(\[([^"\]\n]+)\]\)/g, (_, id, txt) => {
        const ph = `__STADIUM_${stadiumTokens.length}__`;
        const safeTxt = txt.replace(/["`]/g, "'").replace(/[{}]/g, '').trim();
        stadiumTokens.push(`${id}(["${safeTxt || 'Step'}"])`);
        return ph;
      });
      l = l.replace(/([a-zA-Z0-9_-]+)(\[\(|\[\[|\(\(|\{\{|\[\/|\[\\)"?([^"\]\)\}\/\n]+)"?(\)\]|\]\]|\)\)|\}\}|\/\]|\\\])/g, (_, id, openDelim, txt, closeDelim) => {
        const ph = `__STADIUM_${stadiumTokens.length}__`;
        const safeTxt = txt.replace(/["`]/g, "'").trim();
        stadiumTokens.push(`${id}${openDelim}"${safeTxt || 'Node'}"${closeDelim}`);
        return ph;
      });

      // 2. If line already has valid quoted square brackets, protect them
      const squareTokens = [];
      l = l.replace(/([a-zA-Z0-9_-]+)\["([^"]*)"\]/g, (_, id, txt) => {
        const ph = `__SQUARE_${squareTokens.length}__`;
        const safeTxt = txt.replace(/[{}]/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
        squareTokens.push(`${id}["${safeTxt}"]`);
        return ph;
      });

      // 3. If line already has valid quoted decision diamonds, protect them
      const diamondTokens = [];
      l = l.replace(/([a-zA-Z0-9_-]+)\{"([^"]*)"\}/g, (_, id, txt) => {
        const ph = `__DIAMOND_${diamondTokens.length}__`;
        const safeTxt = txt.replace(/[{}]/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
        diamondTokens.push(`${id}{"${safeTxt}"}`);
        return ph;
      });

      // NOW fix UNQUOTED decision diamonds: Node{unquoted} and protect as tokens
      l = l.replace(/([a-zA-Z0-9_-]+)\{([^"\}\n]+)\}/g, (_, id, label) => {
        const safe = label
          .replace(/["`]/g, "'")
          .replace(/[{}]/g, '')
          .replace(/\[/g, '(')
          .replace(/\]/g, ')')
          .trim();
        const ph = `__DIAMOND_${diamondTokens.length}__`;
        diamondTokens.push(`${id}{"${safe || 'Condition'}"}`);
        return ph;
      });

      // Pre-sanitize nested array indexing like arr[mid] inside unquoted labels (only when enclosed in outer brackets)
      l = l.replace(/([a-zA-Z0-9_]+)\[([a-zA-Z0-9_+\-*/\s]+)\](?=[^\[\]]*\])/g, '$1($2)');

      // NOW fix UNQUOTED square brackets: Node[unquoted] and protect as tokens
      l = l.replace(/(^|\s|-->|---|==>|\.->)([a-zA-Z0-9_-]+)\[([^"\]\n]+)\](?=\s*(?:-->|---|==>|\.->|$))/g, (_, prefix, id, label) => {
        const safe = label
          .replace(/["`]/g, "'")
          .replace(/[{}]/g, '')
          .replace(/\[/g, '(')
          .replace(/\]/g, ')')
          .trim();
        const lowerId = id.toLowerCase();
        const lowerLabel = safe.toLowerCase();
        if (
          lowerId === 'start' ||
          lowerId === 'begin' ||
          lowerId === 'end' ||
          lowerId === 'stop' ||
          lowerLabel.startsWith('start') ||
          lowerLabel.startsWith('end') ||
          lowerLabel.startsWith('return')
        ) {
          const ph = `__STADIUM_${stadiumTokens.length}__`;
          stadiumTokens.push(`${id}(["${safe || 'Endpoint'}"])`);
          return `${prefix}${ph}`;
        }
        const ph = `__SQUARE_${squareTokens.length}__`;
        squareTokens.push(`${id}["${safe || 'Step'}"]`);
        return `${prefix}${ph}`;
      });

      // Fallback for any other unquoted square brackets
      l = l.replace(/(^|\s|-->|---|==>|\.->)([a-zA-Z0-9_-]+)\[([^"\]\n]+)\]/g, (_, prefix, id, label) => {
        const safe = label
          .replace(/["`]/g, "'")
          .replace(/[{}]/g, '')
          .replace(/\[/g, '(')
          .replace(/\]/g, ')')
          .trim();
        const ph = `__SQUARE_${squareTokens.length}__`;
        squareTokens.push(`${id}["${safe || 'Step'}"]`);
        return `${prefix}${ph}`;
      });

      // Fix unquoted rounded nodes: Node(label)
      l = l.replace(/(^|\s|-->|---|==>|\.->)([a-zA-Z0-9_-]+)\(([^"'\(\)\[\]\n]+)\)/g, (_, prefix, id, label) => {
        const safe = label.replace(/["`]/g, "'").replace(/[{}]/g, '').trim();
        return `${prefix}${id}("${safe || 'Process'}")`;
      });

      // Sanitize arrow condition labels: -->|label|
      l = l.replace(/-->\|([^|\n]+)\|/g, (_, label) => {
        const safe = label.replace(/[{}()"'`\[\]]/g, '').trim();
        return `-->|${safe}|`;
      });

      // Convert any lingering single-dash arrows on this line
      l = l.replace(/([^\-.=])->([^\-.=>])/g, '$1 --> $2');

      // Restore protected tokens
      stadiumTokens.forEach((tok, i) => {
        l = l.replace(`__STADIUM_${i}__`, tok);
      });
      squareTokens.forEach((tok, i) => {
        l = l.replace(`__SQUARE_${i}__`, tok);
      });
      diamondTokens.forEach((tok, i) => {
        l = l.replace(`__DIAMOND_${i}__`, tok);
      });

      return l;
    })
    .join('\n');

  // Ensure the entry node connects cleanly to the first processing step if left as an orphan declaration
  const resultLines = repaired.split('\n');
  if (resultLines.length >= 3) {
    const firstContentLine = resultLines[1]?.trim() || '';
    const secondContentLine = resultLines[2]?.trim() || '';
    const firstNodeMatch = firstContentLine.match(/^([a-zA-Z0-9_-]+)(?:\(\[|\{|\[|\()/);
    const secondNodeMatch = secondContentLine.match(/^([a-zA-Z0-9_-]+)/);

    if (
      firstNodeMatch &&
      secondNodeMatch &&
      !firstContentLine.includes('-->') &&
      !firstContentLine.includes('---|') &&
      firstNodeMatch[1] !== secondNodeMatch[1]
    ) {
      const entryId = firstNodeMatch[1];
      const targetId = secondNodeMatch[1];
      const hasIncoming = resultLines.some((ln, idx) => idx > 1 && (ln.includes(`--> ${targetId}`) || ln.includes(`==> ${targetId}`)));
      if (!hasIncoming) {
        resultLines.splice(2, 0, `    ${entryId} --> ${targetId}`);
        return resultLines.join('\n');
      }
    }
  }

  return repaired;
};

export default {
  repairMermaidSyntax,
  isMermaidBombSvg,
  purgeMermaidDomBombs,
};
