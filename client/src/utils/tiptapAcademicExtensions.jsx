import React, { useEffect, useRef, useState } from 'react';
import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import katex from 'katex';
import mermaid from 'mermaid';

let mermaidInitDone = false;
function ensureMermaidInit() {
  if (mermaidInitDone) return;
  try {
    mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
    mermaidInitDone = true;
  } catch {}
}

export const UnderlineMark = Mark.create({
  name: 'underline',
  parseHTML() {
    return [{ tag: 'u' }, { style: 'text-decoration', getAttrs: (v) => (String(v).includes('underline') ? {} : false) }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['u', mergeAttributes(HTMLAttributes), 0];
  },
  addCommands() {
    return {
      toggleUnderline: () => ({ commands }) => commands.toggleMark(this.name),
    };
  },
});

export const TextStyleMark = Mark.create({
  name: 'textStyle',
  addAttributes() {
    return {
      color: { default: null, parseHTML: (el) => el.style.color || null, renderHTML: (attrs) => (attrs.color ? { style: `color: ${attrs.color}` } : {}) },
      fontSize: { default: null, parseHTML: (el) => el.style.fontSize || null, renderHTML: (attrs) => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {}) },
      fontFamily: { default: null, parseHTML: (el) => el.style.fontFamily || null, renderHTML: (attrs) => (attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily}` } : {}) },
    };
  },
  parseHTML() {
    return [{ tag: 'span[style]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0];
  },
  addCommands() {
    return {
      setTextStyleAttr: (attrs) => ({ commands }) => commands.setMark(this.name, attrs),
      unsetTextStyleAttr: () => ({ commands }) => commands.unsetMark(this.name),
    };
  },
});

export const TextAlignExtension = Extension.create({
  name: 'textAlign',
  addGlobalAttributes() {
    return [
      {
        types: ['heading', 'paragraph'],
        attributes: {
          textAlign: {
            default: 'left',
            parseHTML: (el) => el.style.textAlign || 'left',
            renderHTML: (attrs) => (attrs.textAlign && attrs.textAlign !== 'left' ? { style: `text-align: ${attrs.textAlign}` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setTextAlign: (alignment) => ({ commands }) =>
        commands.updateAttributes('paragraph', { textAlign: alignment }) ||
        commands.updateAttributes('heading', { textAlign: alignment }),
    };
  },
});

export const PageBreakNode = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'hr[data-page-break="true"]' }];
  },
  renderHTML() {
    return ['hr', { 'data-page-break': 'true', class: 'a4-page-break my-6 border-t-2 border-dashed border-[#CBD5E1]' }];
  },
  addCommands() {
    return {
      insertPageBreak: () => ({ commands }) => commands.insertContent({ type: this.name }),
    };
  },
});

function sanitizeMermaidCode(raw = '') {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .replace(/([A-Za-z0-9_]+)\[([^\]"\n]+)\]/g, (_, id, label) => {
      if (/[():/<>=,+*&]/.test(label)) {
        return `${id}["${label.replace(/"/g, "'")}"]`;
      }
      return `${id}[${label}]`;
    })
    .replace(/([A-Za-z0-9_]+)\{([^}"\n]+)\}/g, (_, id, label) => {
      if (/[():/<>=,+*&]/.test(label)) {
        return `${id}{"${label.replace(/"/g, "'")}"}`;
      }
      return `${id}{${label}}`;
    });
}

const MermaidNodeView = ({ node, updateAttributes, deleteNode }) => {
  const code = node.attrs.code || 'flowchart TD\n  A[Start] --> B[End]';
  const [editing, setEditing] = useState(false);
  const [svg, setSvg] = useState('');
  const [err, setErr] = useState('');
  const idRef = useRef(`mmd_${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    let active = true;
    ensureMermaidInit();
    (async () => {
      try {
        const cleanCode = sanitizeMermaidCode(code);
        const res = await mermaid.render(`${idRef.current}_${Date.now()}`, cleanCode);
        if (active) {
          setSvg(res.svg || '');
          setErr('');
        }
      } catch (e) {
        if (active) setErr(e?.message || 'Diagram syntax error');
      }
    })();
    return () => { active = false; };
  }, [code]);

  return (
    <NodeViewWrapper className="my-3 rounded-xl border border-[#DCE0F2] bg-[#F8FAFC] p-3 text-[#111827]" contentEditable={false}>
      <div className="flex items-center justify-between text-[10.5px] font-bold text-[#6D4AFF] mb-1.5">
        <span>Diagram (Mermaid)</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditing((v) => !v)} className="underline cursor-pointer">{editing ? 'Done' : 'Edit Code'}</button>
          <button type="button" onClick={deleteNode} className="text-rose-500 underline cursor-pointer">Remove</button>
        </div>
      </div>
      {editing ? (
        <textarea
          value={code}
          onChange={(e) => updateAttributes({ code: e.target.value })}
          rows={5}
          className="w-full p-2 rounded border border-[#CBD5E1] bg-white font-mono text-xs text-[#111827]"
        />
      ) : err ? (
        <pre className="text-xs text-rose-600 whitespace-pre-wrap font-mono">{code}</pre>
      ) : (
        <div className="overflow-x-auto flex justify-center" dangerouslySetInnerHTML={{ __html: svg }} />
      )}
    </NodeViewWrapper>
  );
};

export const MermaidBlockNode = Node.create({
  name: 'mermaidBlock',
  group: 'block',
  atom: true,
  addAttributes() {
    return { code: { default: 'flowchart TD\n  A[Concept] --> B[Application]' } };
  },
  parseHTML() {
    return [{
      tag: 'div[data-mermaid-block="true"]',
      getAttrs: (el) => ({ code: el.getAttribute('data-code') || '' }),
    }];
  },
  renderHTML({ node }) {
    return ['div', { 'data-mermaid-block': 'true', 'data-code': node.attrs.code || '' }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeView);
  },
  addCommands() {
    return {
      insertMermaidBlock: (code) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { code } }),
    };
  },
});

const MathNodeView = ({ node, updateAttributes, deleteNode }) => {
  const latex = node.attrs.latex || 'E = mc^2';
  const [editing, setEditing] = useState(false);
  let html = '';
  try {
    html = katex.renderToString(latex, { displayMode: true, throwOnError: false });
  } catch {
    html = `<code>${latex}</code>`;
  }
  return (
    <NodeViewWrapper className="my-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[#111827]" contentEditable={false}>
      <div className="flex items-center justify-between text-[10px] font-semibold text-[#6D4AFF] mb-1">
        <span>Equation (LaTeX)</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditing((v) => !v)} className="underline cursor-pointer">{editing ? 'Done' : 'Edit'}</button>
          <button type="button" onClick={deleteNode} className="text-rose-500 underline cursor-pointer">Remove</button>
        </div>
      </div>
      {editing ? (
        <input
          type="text"
          value={latex}
          onChange={(e) => updateAttributes({ latex: e.target.value })}
          className="w-full px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono text-xs text-[#111827]"
        />
      ) : (
        <div className="overflow-x-auto text-center" dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </NodeViewWrapper>
  );
};

export const MathBlockNode = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  addAttributes() {
    return { latex: { default: 'E = mc^2' } };
  },
  parseHTML() {
    return [{
      tag: 'div[data-math-block="true"]',
      getAttrs: (el) => ({ latex: el.getAttribute('data-latex') || '' }),
    }];
  },
  renderHTML({ node }) {
    return ['div', { 'data-math-block': 'true', 'data-latex': node.attrs.latex || '' }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(MathNodeView);
  },
  addCommands() {
    return {
      insertMathBlock: (latex) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { latex } }),
    };
  },
});
