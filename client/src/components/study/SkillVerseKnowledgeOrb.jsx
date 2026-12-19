import React, { useEffect, useRef } from 'react';

const STAGE_CONFIG = {
  idle: { speed: 0.22, heading: 'Skillo AI Academic Notes', status: '' },
  analysis: { speed: 0.75, heading: 'Creating your notes', status: 'Analyzing your topic…' },
  research: { speed: 1.35, heading: 'Creating your notes', status: 'Researching and verifying sources…' },
  planning: { speed: 0.95, heading: 'Creating your notes', status: 'Planning chapters and learning objectives…' },
  writing: { speed: 1.15, heading: 'Creating your notes', status: 'Writing explanations and examples…' },
  verify: { speed: 0.65, heading: 'Creating your notes', status: 'Checking accuracy and formatting…' },
  success: { speed: 0, heading: 'Notes ready', status: 'Your academic notes are ready.' },
  failed: { speed: 0, heading: 'Generation failed', status: 'Generation stopped. Try again.' },
};

const SSE_TO_ORB_STAGE = {
  idle: 'idle',
  analyzing: 'analysis',
  researching: 'research',
  verifying: 'research',
  planning: 'planning',
  generating: 'writing',
  visuals: 'verify',
  reviewing: 'verify',
  simplifying: 'verify',
  scoring: 'verify',
  formatting: 'verify',
  success: 'success',
  failed: 'failed',
  cancelled: 'failed',
};

const ORBITS = [
  { angle: -34, rx: 56.5, ry: 22.5, stroke: '#7459ba', nodeFill: '#c7b2ff' },
  { angle: 34, rx: 56.5, ry: 22.5, stroke: '#5c409f', nodeFill: '#a37dff' },
  { angle: 88, rx: 53.5, ry: 18.5, stroke: '#403672', nodeFill: '#b6a4fb' },
];

export const SkillVerseKnowledgeOrb = ({ stage = 'analyzing', statusDetail = '', size = 140, hideText = false }) => {
  const mappedStage = SSE_TO_ORB_STAGE[stage] || (STAGE_CONFIG[stage] ? stage : 'analysis');
  const cfg = STAGE_CONFIG[mappedStage];

  const ellipseRefs = useRef([]);
  const nodeRefs = useRef([]);
  const phaseRef = useRef(0);
  const speedRef = useRef(cfg.speed);
  speedRef.current = cfg.speed;

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const reducedMql = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    const paint = () => {
      const phase = phaseRef.current;
      ORBITS.forEach((orb, i) => {
        const dir = i === 1 ? -1 : 1;
        const rad = (orb.angle * Math.PI) / 180;
        const u = dir * phase * 1.6 + i * 2.1;
        const x = orb.rx * Math.cos(u);
        const y = orb.ry * Math.sin(u);
        const nd = nodeRefs.current[i];
        if (nd) {
          nd.setAttribute('cx', String(80 + x * Math.cos(rad) - y * Math.sin(rad)));
          nd.setAttribute('cy', String(80 + x * Math.sin(rad) + y * Math.cos(rad)));
        }
      });
    };

    const tick = (ms) => {
      const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0;
      last = ms;
      phaseRef.current += dt * speedRef.current * 2;
      paint();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      last = 0;
      paint();
      if (speedRef.current > 0 && !reducedMql?.matches && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    sync();
    const onVisibility = () => sync();
    document.addEventListener('visibilitychange', onVisibility);
    reducedMql?.addEventListener?.('change', sync);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMql?.removeEventListener?.('change', sync);
    };
  }, [mappedStage]);

  const isTerminal = mappedStage === 'success' || mappedStage === 'failed';
  const resultPath = mappedStage === 'failed' ? 'M70 70L90 90M90 70L70 90' : 'M68 80L77 89L94 71';
  const resultStroke = mappedStage === 'failed' ? '#fb7185' : '#67d6a4';

  return (
    <div className="flex flex-col items-center text-center select-none">
      <style>{`
        .sv-orb-outer { stroke: #DDD6FE; }
        .sv-orb-disc { fill: #F5F3FF; stroke: #C4B5FD; }
        .sv-orb-core { fill: #FFFFFF; stroke: #A78BFA; }
        .sv-orb-spark { fill: #6D4AFF; }
        .dark .sv-orb-outer { stroke: #1e1f38; }
        .dark .sv-orb-disc { fill: #141d31; stroke: #312c4c; }
        .dark .sv-orb-core { fill: #161b2f; stroke: #433668; }
        .dark .sv-orb-spark { fill: #e9e2ff; }
        .sv-knowledge-orb { filter: none; }
        .sv-knowledge-orb .sv-book { transform-origin: 80px 80px; transition: opacity .25s; opacity: 1; }
        .sv-knowledge-orb .sv-page-leaf { transform-origin: 80px 82px; opacity: 0; }
        .sv-knowledge-orb .sv-result { opacity: 0; transition: opacity .25s; }
        .sv-knowledge-orb[data-state="success"] .sv-book,
        .sv-knowledge-orb[data-state="failed"] .sv-book { opacity: 0; }
        .sv-knowledge-orb[data-state="success"] .sv-result,
        .sv-knowledge-orb[data-state="failed"] .sv-result { opacity: 1; }
        .sv-knowledge-orb[data-state="success"] .sv-paths,
        .sv-knowledge-orb[data-state="failed"] .sv-paths { opacity: .28; }
        .sv-knowledge-orb:not([data-state="idle"]):not([data-state="success"]):not([data-state="failed"]) .sv-page-leaf {
          animation: sv-page-turn 4s ease-in-out infinite;
        }
        .sv-knowledge-orb:not([data-state="idle"]):not([data-state="success"]):not([data-state="failed"]) .sv-spark {
          animation: sv-spark-breathe 2.2s ease-in-out infinite;
          transform-origin: 87.5px 64.5px;
        }
        @keyframes sv-spark-breathe { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.82); } }
        @keyframes sv-page-turn {
          0%, 12% { opacity: 0; transform: scaleX(1) skewY(0deg); }
          22% { opacity: .9; transform: scaleX(.95) skewY(-3deg); }
          50% { opacity: .95; transform: scaleX(0.08) skewY(-6deg); }
          78% { opacity: .85; transform: scaleX(-0.92) skewY(3deg); }
          90%, 100% { opacity: 0; transform: scaleX(-1) skewY(0deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .sv-knowledge-orb .sv-book,
          .sv-knowledge-orb .sv-page-leaf,
          .sv-knowledge-orb .sv-result,
          .sv-knowledge-orb .sv-spark { transition: none !important; animation: none !important; }
        }
      `}</style>

      <svg
        className="sv-knowledge-orb block mx-auto mb-2"
        data-state={mappedStage}
        style={{ width: `${size}px`, height: `${size}px` }}
        viewBox="0 0 160 160"
        role="img"
        aria-label="SkillVerse Knowledge Orb"
      >
        <circle className="sv-orb-outer" cx="80" cy="80" r="52" fill="none" strokeWidth=".7" />
        <circle className="sv-orb-disc" cx="80" cy="80" r="48" strokeWidth=".9" />
        <g className="sv-paths">
          {ORBITS.map((orb, i) => (
            <g key={i}>
              <ellipse
                ref={(el) => { ellipseRefs.current[i] = el; }}
                cx="80"
                cy="80"
                rx={orb.rx}
                ry={orb.ry}
                fill="none"
                stroke={orb.stroke}
                strokeWidth=".8"
                transform={`rotate(${orb.angle} 80 80)`}
              />
              <circle
                ref={(el) => { nodeRefs.current[i] = el; }}
                className="sv-node"
                cx="80"
                cy="80"
                r="2.6"
                fill={orb.nodeFill}
                style={{ color: orb.nodeFill }}
              />
            </g>
          ))}
        </g>
        <circle className="sv-orb-core" cx="80" cy="80" r="27" strokeWidth=".9" />
        <g className="sv-book" strokeLinecap="round" strokeLinejoin="round">
          <path d="M63.5 69.5Q72 66.5 80 72.5V92Q72 86 63.5 89Z" fill="#7052c1" stroke="#d6caff" strokeWidth="1" />
          <path d="M80 72.5Q88 66.5 96.5 69.5V89Q88 86 80 92Z" fill="#a084eb" stroke="#d6caff" strokeWidth="1" />
          <path d="M68 74.5Q72 73 75.5 75.5M68 80Q72 79 75.5 81M84.5 75.5Q88 73 92 74.5M84.5 81Q88 79 92 80" fill="none" stroke="#f2edff" strokeWidth=".8" />
          <path className="sv-page-leaf" d="M80 72.5Q87.5 67 95 69.5V88.5Q87.5 85.5 80 91.5Z" fill="#c4b5fd" stroke="#f2edff" strokeWidth=".8" />
          <path className="sv-spark sv-orb-spark" d="M87.5 57.5 89.5 62.5 94.5 64.5 89.5 66.5 87.5 71.5 85.5 66.5 80.5 64.5 85.5 62.5Z" />
        </g>
        <g className="sv-result" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5">
          <path d={resultPath} stroke={resultStroke} />
        </g>
      </svg>

      {!hideText && (
        <>
          <h3 className="text-lg font-bold tracking-tight text-[#111827] dark:text-[#f8f7ff] m-0">
            {cfg.heading}
          </h3>
          <p role="status" aria-live="polite" className="text-xs text-[#6B7280] dark:text-[#9da8bf] mt-1 mb-4">
            {!isTerminal && statusDetail ? statusDetail : cfg.status}
          </p>
        </>
      )}
    </div>
  );
};

export default SkillVerseKnowledgeOrb;
