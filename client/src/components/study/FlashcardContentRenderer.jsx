import React, { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import mermaid from 'mermaid';
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, Eye, EyeOff, GripVertical, Mic, XCircle } from 'lucide-react';

function renderMath(tex, displayMode = false) {
  try {
    return katex.renderToString(String(tex || '').trim(), { displayMode, throwOnError: false });
  } catch {
    return String(tex || '');
  }
}

function renderInlineRich(text = '', { isBack = false } = {}) {
  const clozeProcessed = String(text || '').replace(/\{\{c\d+::([^}]+)\}\}/g, (_, ans) =>
    isBack ? `==${ans}==` : '`[...]`'
  );
  const parts = clozeProcessed.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|==[^=]+==|`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((tok, i) => {
    if (!tok) return null;
    if (tok.startsWith('$$') && tok.endsWith('$$')) {
      return <div key={i} className="my-1.5 overflow-x-auto" dangerouslySetInnerHTML={{ __html: renderMath(tok.slice(2, -2), true) }} />;
    }
    if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
      return <span key={i} className="inline-block align-middle px-0.5" dangerouslySetInnerHTML={{ __html: renderMath(tok.slice(1, -1), false) }} />;
    }
    if (tok.startsWith('==') && tok.endsWith('==') && tok.length > 4) {
      return <mark key={i} className="bg-[#FEF08A] text-[#111827] px-1 rounded-sm font-semibold">{tok.slice(2, -2)}</mark>;
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 rounded bg-[#EDE9FE] dark:bg-[#28213F] text-[#6D4AFF] dark:text-[#C4B5FD] font-mono text-[12px]">{tok.slice(1, -1)}</code>;
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return <strong key={i} className="font-bold">{tok.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function MiniMermaid({ chart }) {
  const ref = useRef(null);
  useEffect(() => {
    let active = true;
    const el = ref.current;
    if (!el || !chart) return;
    mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
    const id = `fc_m_${Math.random().toString(36).slice(2, 8)}`;
    mermaid
      .render(id, String(chart).trim())
      .then(({ svg }) => {
        if (active && el) el.innerHTML = svg;
      })
      .catch(() => {
        if (active && el) el.textContent = chart;
      });
    return () => { active = false; };
  }, [chart]);

  if (!chart) return null;
  return (
    <div
      ref={ref}
      className="mt-2 p-2 rounded-lg bg-white border border-[#E2E8F0] max-h-40 overflow-auto flex justify-center text-[11px]"
    />
  );
}

export function FlashcardContentRenderer({
  card = null,
  text = '',
  codeSnippet = '',
  mermaidChart = '',
  isBack = false,
  replaySignal = 0,
  onInteractiveResult,
}) {
  const cardType = String(card?.interactionType || card?.type || 'concept').toLowerCase();
  const viz = card?.visualizationData || {};

  const [selectedOpt, setSelectedOpt] = useState(null);
  const [tfChoice, setTfChoice] = useState(null);
  const [blankInput, setBlankInput] = useState('');
  const [blankResult, setBlankResult] = useState(null);
  const [occlusionHidden, setOcclusionHidden] = useState(true);
  const [selLeft, setSelLeft] = useState(null);
  const [matchedLefts, setMatchedLefts] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [orderChecked, setOrderChecked] = useState(null);
  const [clickedIndex, setClickedIndex] = useState(null);
  const [treeSeq, setTreeSeq] = useState([]);
  const [stepCount, setStepCount] = useState(1);
  const [feedbackBadge, setFeedbackBadge] = useState(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);

  const pairs = useMemo(() => (Array.isArray(card?.pairs) ? card.pairs : []), [card?.pairs]);
  const shuffledRights = useMemo(
    () => pairs.map((p, i) => ({ text: p.right, origIdx: i })).sort((a, b) => a.text.localeCompare(b.text)),
    [pairs]
  );

  useEffect(() => {
    setSelectedOpt(null);
    setTfChoice(null);
    setBlankInput('');
    setBlankResult(null);
    setOcclusionHidden(true);
    setSelLeft(null);
    setMatchedLefts([]);
    setOrderChecked(null);
    setClickedIndex(null);
    setTreeSeq([]);
    setStepCount(1);
    setFeedbackBadge(null);
    setVoiceTranscript('');
    if (Array.isArray(card?.items) && card.items.length > 1) {
      setOrderItems([...card.items].sort(() => Math.random() - 0.5));
    } else {
      setOrderItems([]);
    }
  }, [card?.id, card?.items, replaySignal]);

  const clozeAnswer = useMemo(() => {
    const m = String(card?.front || text || '').match(/\{\{c\d+::([^}]+)\}\}/);
    return m ? m[1].trim() : '';
  }, [card?.front, text]);

  const cells = useMemo(() => {
    if (Array.isArray(viz.chars)) return viz.chars.map(String);
    if (Array.isArray(viz.array)) return viz.array.map(String);
    return [];
  }, [viz.chars, viz.array]);

  const emitResult = (ok, chosenVal) => {
    setFeedbackBadge({
      ok,
      text: ok
        ? card?.explanation || `Correct! ${chosenVal}`
        : `Not quite (${chosenVal}). ${card?.hint ? `Hint: ${card.hint}` : 'Check the explanation or Ask AI.'}`,
    });
    onInteractiveResult?.(ok, chosenVal);
  };

  const handleVoiceCheck = (e) => {
    e.stopPropagation();
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) {
      setVoiceTranscript('Voice input not supported in this browser.');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListeningVoice(true);
    rec.onresult = (ev) => {
      const spoken = String(ev.results?.[0]?.[0]?.transcript || '').trim();
      setVoiceTranscript(spoken);
      const backWords = String(card?.back || '').toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      const hit = backWords.some((w) => spoken.toLowerCase().includes(w));
      emitResult(hit, spoken);
    };
    rec.onerror = () => setListeningVoice(false);
    rec.onend = () => setListeningVoice(false);
    rec.start();
  };

  return (
    <div className="space-y-3 text-center w-full">
      <div className="text-base sm:text-xl font-extrabold leading-snug text-[#111827] dark:text-[#F8F7FF] break-words">
        {renderInlineRich(text, { isBack })}
      </div>

      {codeSnippet && (
        <pre className="mx-auto max-w-xl p-3 rounded-xl bg-[#0D1323] text-[#E2E8F0] font-mono text-xs text-left overflow-x-auto border border-[#2B3755] shadow-inner">
          <code>{codeSnippet}</code>
        </pre>
      )}

      {/* Clickable String Characters / Array Indexes / Binary Search Pointer */}
      {!isBack && (cardType === 'string_index' || cardType === 'array_index' || cardType === 'binary_search_pointer') && cells.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="space-y-2 pt-1">
          {cardType === 'binary_search_pointer' && viz.target !== undefined && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6D4AFF]/15 border border-[#6D4AFF]/30 text-[11px] font-bold text-[#6D4AFF] dark:text-[#C4B5FD]">
              <span>Target: {String(viz.target)}</span>
              {viz.low !== undefined && <span>• low={viz.low}</span>}
              {viz.high !== undefined && <span>• high={viz.high}</span>}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {cells.map((ch, idx) => {
              const isClicked = clickedIndex === idx;
              const expected = String(card?.correctAnswer ?? '').trim();
              const isMatch = expected === String(idx) || expected.toLowerCase() === String(ch).toLowerCase();
              const tileCls =
                clickedIndex === null
                  ? 'border-[#334155] dark:border-[#3A4362] bg-white dark:bg-[#19223A] text-[#111827] dark:text-white hover:border-[#6D4AFF]'
                  : isClicked && isMatch
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                    : isClicked && !isMatch
                      ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                      : 'border-[#334155]/60 dark:border-[#2B3450] bg-white/70 dark:bg-[#151C30] text-[#6B7280] dark:text-[#CBD5E1]';
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <span className="text-[11px] font-mono font-bold text-[#6B7280] dark:text-[#94A3B8]">{idx}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setClickedIndex(idx);
                      emitResult(isMatch, `${ch} (index ${idx})`);
                    }}
                    className={`relative min-w-[44px] h-11 px-3 rounded-xl border-2 text-sm font-extrabold transition-all cursor-pointer flex items-center justify-center ${tileCls}`}
                  >
                    <span>{ch}</span>
                    {isClicked && isMatch && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 absolute -top-1.5 -right-1.5 bg-[#0F172A] rounded-full" />}
                    {isClicked && !isMatch && <XCircle className="w-3.5 h-3.5 text-rose-400 absolute -top-1.5 -right-1.5 bg-[#0F172A] rounded-full" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Linked List Interactive Nodes */}
      {!isBack && cardType === 'linked_list' && Array.isArray(viz.nodes) && viz.nodes.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          {viz.nodes.map((nd, idx) => {
            const label = typeof nd === 'object' ? String(nd.label || nd.id) : String(nd);
            const isClicked = clickedIndex === idx;
            const ok = String(card?.correctAnswer ?? '').trim().toLowerCase() === label.toLowerCase() || String(card?.correctAnswer) === String(idx);
            return (
              <React.Fragment key={idx}>
                <button
                  type="button"
                  onClick={() => {
                    setClickedIndex(idx);
                    emitResult(ok, label);
                  }}
                  className={`px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all ${
                    isClicked
                      ? ok ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-rose-400 bg-rose-500/20 text-rose-300'
                      : 'border-[#3A4362] bg-white dark:bg-[#19223A] hover:border-[#6D4AFF]'
                  }`}
                >
                  {label}
                </button>
                {idx < viz.nodes.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#6D4AFF]" />}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Interactive Tree / Graph Traversal */}
      {!isBack && (cardType === 'tree_traversal' || cardType === 'graph_traversal') && Array.isArray(viz.nodes) && viz.nodes.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="space-y-2 pt-1">
          <div className="relative mx-auto w-[280px] h-[140px] rounded-xl bg-[#0D1323] border border-[#2B3755]">
            <svg viewBox="0 0 280 140" className="w-full h-full">
              {(viz.edges || []).map(([u, v], idx) => {
                const n1 = viz.nodes.find((n) => String(n.id) === String(u));
                const n2 = viz.nodes.find((n) => String(n.id) === String(v));
                if (!n1 || !n2) return null;
                return (
                  <line
                    key={idx}
                    x1={Number(n1.x || 0.5) * 280}
                    y1={Number(n1.y || 0.5) * 140}
                    x2={Number(n2.x || 0.5) * 280}
                    y2={Number(n2.y || 0.5) * 140}
                    stroke="#475569"
                    strokeWidth="2"
                  />
                );
              })}
              {viz.nodes.map((nd) => {
                const lbl = String(nd.label || nd.id);
                const visited = treeSeq.includes(lbl);
                return (
                  <g
                    key={nd.id}
                    onClick={() => {
                      if (visited) return;
                      const next = [...treeSeq, lbl];
                      setTreeSeq(next);
                      const expectedArr = Array.isArray(card?.correctAnswer)
                        ? card.correctAnswer.map(String)
                        : String(card?.correctAnswer || '').split(/[\s,->]+/).filter(Boolean);
                      if (next.length >= expectedArr.length && expectedArr.length > 0) {
                        const ok = JSON.stringify(next) === JSON.stringify(expectedArr);
                        emitResult(ok, next.join(' → '));
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={Number(nd.x || 0.5) * 280}
                      cy={Number(nd.y || 0.5) * 140}
                      r="16"
                      fill={visited ? '#6D4AFF' : '#1E293B'}
                      stroke={visited ? '#14F1D9' : '#6D4AFF'}
                      strokeWidth="2"
                    />
                    <text
                      x={Number(nd.x || 0.5) * 280}
                      y={Number(nd.y || 0.5) * 140 + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="bold"
                    >
                      {lbl}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            Selected order: <span className="font-mono text-[#C4B5FD]">{treeSeq.join(' → ') || 'Click nodes in order'}</span>
          </div>
        </div>
      )}

      {isBack && card?.expectedOutput && (
        <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-left font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
          Output: {card.expectedOutput}
        </div>
      )}

      {/* Math Progressive Steps */}
      {Array.isArray(card?.steps) && card.steps.length > 0 && (isBack || cardType === 'math_steps') && (
        <div onClick={(e) => e.stopPropagation()} className="text-left space-y-1.5 pt-1 max-w-lg mx-auto">
          {card.steps.slice(0, isBack ? card.steps.length : stepCount).map((st, idx) => (
            <div key={idx} className="px-3 py-1.5 rounded-lg bg-white/80 dark:bg-[#0F172A]/80 border border-[#E6E8F5] dark:border-[#24324E] text-xs">
              <span className="font-bold text-[#6D4AFF] mr-1.5">Step {idx + 1}:</span>
              {renderInlineRich(st, { isBack: true })}
            </div>
          ))}
          {!isBack && stepCount < card.steps.length && (
            <button
              type="button"
              onClick={() => setStepCount((s) => s + 1)}
              className="px-3 py-1 rounded-lg bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px] font-bold cursor-pointer"
            >
              Next Step ({stepCount}/{card.steps.length})
            </button>
          )}
        </div>
      )}

      {mermaidChart && <MiniMermaid chart={mermaidChart} />}

      {!isBack && card?.occlusionLabel && (
        <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOcclusionHidden((h) => !h)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#6D4AFF]/40 bg-[#6D4AFF]/10 text-xs font-bold text-[#6D4AFF] dark:text-[#C4B5FD] cursor-pointer"
          >
            {occlusionHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{occlusionHidden ? 'Reveal Occluded Label' : card.occlusionLabel}</span>
          </button>
        </div>
      )}

      {/* Interactive MCQ / Code Output */}
      {!isBack && (cardType === 'mcq' || cardType === 'code_output' || cardType === 'code_debug') && Array.isArray(card?.options) && card.options.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-left max-w-2xl mx-auto">
          {card.options.map((opt, idx) => {
            const chosen = selectedOpt === idx;
            const isCorrect = idx === Number(card.correctIndex);
            const cls =
              selectedOpt === null
                ? 'border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] hover:border-[#6D4AFF]'
                : isCorrect
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : chosen
                    ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'border-[#DCE0F2] dark:border-[#2D3A54] opacity-60';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedOpt(idx);
                  emitResult(isCorrect, opt);
                }}
                className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-start justify-between gap-2 text-left cursor-pointer transition-colors ${cls}`}
              >
                <span className="break-words whitespace-normal leading-snug">{String.fromCharCode(65 + idx)}. {opt}</span>
                {selectedOpt !== null && isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />}
                {selectedOpt !== null && chosen && !isCorrect && <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      )}

      {/* True / False */}
      {!isBack && cardType === 'true_false' && typeof card?.isTrue === 'boolean' && (
        <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center gap-2 pt-1">
          {[true, false].map((val) => {
            const chosen = tfChoice === val;
            const ok = val === card.isTrue;
            const cls =
              tfChoice === null
                ? 'border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] hover:border-[#6D4AFF]'
                : ok
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  : chosen
                    ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : 'opacity-55 border-[#DCE0F2] dark:border-[#2D3A54]';
            return (
              <button
                key={String(val)}
                type="button"
                onClick={() => {
                  setTfChoice(val);
                  emitResult(ok, val ? 'True' : 'False');
                }}
                className={`px-4 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${cls}`}
              >
                {val ? 'True' : 'False'}
              </button>
            );
          })}
        </div>
      )}

      {/* Fill-in-the-Blank */}
      {!isBack && (cardType === 'cloze' || cardType === 'fill_blank') && clozeAnswer && (
        <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center gap-1.5 pt-1 max-w-xs mx-auto">
          <input
            type="text"
            value={blankInput}
            onChange={(e) => setBlankInput(e.target.value)}
            placeholder="Type missing term..."
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const ok = blankInput.trim().toLowerCase() === clozeAnswer.toLowerCase();
              setBlankResult(ok);
              emitResult(ok, blankInput.trim());
            }}
            className="px-3 py-1.5 rounded-lg bg-[#6D4AFF] text-white text-xs font-bold cursor-pointer"
          >
            Check
          </button>
          {blankResult !== null && (
            blankResult ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
        </div>
      )}

      {/* Matching Pairs */}
      {!isBack && cardType === 'matching' && pairs.length > 0 && (
        <div onClick={(e) => e.stopPropagation()} className="grid grid-cols-2 gap-2 pt-1 text-left max-w-md mx-auto">
          <div className="space-y-1">
            {pairs.map((p, idx) => {
              const matched = matchedLefts.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={matched}
                  onClick={() => setSelLeft(idx)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    matched
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : selLeft === idx
                        ? 'border-[#6D4AFF] bg-[#6D4AFF]/15'
                        : 'border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A]'
                  }`}
                >
                  {p.left}
                </button>
              );
            })}
          </div>
          <div className="space-y-1">
            {shuffledRights.map((r, idx) => {
              const matched = matchedLefts.includes(r.origIdx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={matched || selLeft === null}
                  onClick={() => {
                    const ok = selLeft === r.origIdx;
                    if (ok) {
                      const next = [...matchedLefts, r.origIdx];
                      setMatchedLefts(next);
                      setSelLeft(null);
                      if (next.length === pairs.length) emitResult(true, 'All pairs matched');
                    } else {
                      emitResult(false, `${pairs[selLeft]?.left} ≠ ${r.text}`);
                      setSelLeft(null);
                    }
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                    matched
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] hover:border-[#6D4AFF]'
                  }`}
                >
                  {r.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Drag-and-Drop Sorting / Ordering */}
      {!isBack && (cardType === 'ordering' || cardType === 'drag_sort') && orderItems.length > 1 && (
        <div onClick={(e) => e.stopPropagation()} className="space-y-1.5 pt-1 max-w-md mx-auto text-left">
          {orderItems.map((it, idx) => (
            <div
              key={idx}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx === null || dragIdx === idx) return;
                const copy = [...orderItems];
                const [moved] = copy.splice(dragIdx, 1);
                copy.splice(idx, 0, moved);
                setOrderItems(copy);
                setDragIdx(null);
              }}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#2D3A54] bg-white dark:bg-[#0F172A] text-[11px] cursor-grab"
            >
              <span className="inline-flex items-center gap-1.5"><GripVertical className="w-3 h-3 text-[#94A3B8]" /> {idx + 1}. {it}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    const copy = [...orderItems];
                    [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                    setOrderItems(copy);
                  }}
                  className="p-0.5 rounded hover:bg-[#6D4AFF]/15 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === orderItems.length - 1}
                  onClick={() => {
                    const copy = [...orderItems];
                    [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                    setOrderItems(copy);
                  }}
                  className="p-0.5 rounded hover:bg-[#6D4AFF]/15 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const ok = JSON.stringify(orderItems) === JSON.stringify(card.items);
              setOrderChecked(ok);
              emitResult(ok, orderItems.join(' → '));
            }}
            className="px-3 py-1 rounded-lg bg-[#6D4AFF] text-white text-[11px] font-bold cursor-pointer"
          >
            {orderChecked === null ? 'Check Order' : orderChecked ? 'Correct Order!' : 'Try Again'}
          </button>
        </div>
      )}

      {!isBack && cardType === 'voice' && (
        <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center gap-1 pt-1">
          <button
            type="button"
            onClick={handleVoiceCheck}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              listeningVoice ? 'border-rose-500 bg-rose-500/15 text-rose-500' : 'border-[#6D4AFF]/40 bg-[#6D4AFF]/10 text-[#6D4AFF] dark:text-[#C4B5FD]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{listeningVoice ? 'Listening...' : 'Speak Answer'}</span>
          </button>
          {voiceTranscript && <span className="text-[11px] text-[#6B7280]">Heard: &ldquo;{voiceTranscript}&rdquo;</span>}
        </div>
      )}

      {/* Inline Interactive Feedback Pill (matching reference UI) */}
      {!isBack && feedbackBadge && (
        <div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold ${
            feedbackBadge.ok
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300'
          }`}
        >
          {feedbackBadge.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
          <span>{feedbackBadge.text}</span>
        </div>
      )}
    </div>
  );
}

export default FlashcardContentRenderer;
