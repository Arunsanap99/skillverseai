import React from 'react';
import { useTheme } from '../../hooks/useTheme';

// Landscape behind the greeting. The foreground pines, ridge and balloon share one viewBox.
export function DashboardLandscape() {
  const { isDark } = useTheme();
  const sky = isDark ? ['#171E45', '#484596', '#E09D9E'] : ['#ADCFFF', '#E1E6FF', '#FFDEB0'];
  const ridges = isDark ? ['#675EAC', '#494687', '#303674', '#212654', '#141936']
    : ['#B7B9F3', '#909EE7', '#646DC7', '#424999', '#292F6A'];

  return (
    <svg aria-hidden="true" viewBox="-400 0 1300 260" preserveAspectRatio="xMaxYMax slice" className="absolute bottom-0 right-0 h-full w-auto min-w-full max-w-none">
      <defs>
        <linearGradient id="sv-sky" x2="0" y2="1">
          <stop stopColor={sky[0]} /><stop offset=".52" stopColor={sky[1]} /><stop offset=".82" stopColor={sky[2]} />
        </linearGradient>
        <linearGradient id="sv-lake">
          <stop stopColor={ridges[2]} /><stop offset=".56" stopColor={sky[1]} />
          <stop offset=".65" stopColor={sky[2]} /><stop offset=".83" stopColor={ridges[1]} />
        </linearGradient>
        <linearGradient id="sv-envelope" x2="0.9" y2="0.5">
          <stop stopColor="#FFCE73" /><stop offset=".48" stopColor="#FF805D" /><stop offset="1" stopColor="#E34665" />
        </linearGradient>
        <path id="sv-pine" d="M0 0l-7 20 4-2-8 15 6-2-10 18 8-4-12 20 17-4v10h4V61l17 4L7 45l8 4L5 31l6 2-8-15 4 2Z" />
        <g id="sv-balloon">
          <path d="M-9 31l4 13H5l4-13" stroke="#503E64" strokeWidth="1.6" fill="none" />
          <path d="M-6 42H6L4 50H-4Z" fill="#573C52" />
          <path d="M-8 36C-13 26-36 10-36-10A36 35 0 0 1 36-10C36 10 13 26 8 36Z" fill="url(#sv-envelope)" />
          <path d="M-4 35C-9 19-23 7-23-12Q-22-39 0-45Q-10-39-10-12C-10 9-5 21-2 35ZM4 35C9 19 23 7 23-12Q22-39 0-45Q10-39 10-12C10 9 5 21 2 35Z" fill="#FFF3CA" />
          <path d="M-30 8Q-4 12 26-32Q49-8 8 36H-8Z" opacity=".12" fill="#9E2947" />
          <rect x="-9" y="33" width="18" height="5" rx="2" fill="#893552" />
        </g>
      </defs>
      <path fill="url(#sv-sky)" d="M-400 0H900v260H-400Z" />
      <circle cx="575" cy="149" r="87" opacity=".14" fill="#FFF1C3" />
      <circle cx="575" cy="149" r="62" opacity=".34" fill="#FFF1C3" />
      <circle cx="575" cy="149" r="43" fill="#FFF9DA" />
      {isDark ? (
        <path fill="#F7F7FF" d="M320 38h3v3h-3zM527 75h2v2h-2zM619 27h3v3h-3zM778 38h2v2h-2zM567 54h2v2h-2zM418 70h2v2h-2zM845 22h3v3h-3zM455 21l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM805 61l1 5 5 1-5 1-1 5-1-5-5-1 5-1z" />
      ) : (
        <path fill="white" opacity=".7" d="M250 79q20-5 47-5c14-24 47-24 58-4q25-4 33 6l45 3ZM711 57l48-3q10-12 26-8c19-27 53-23 66 4l49 7ZM438 104l55-3q16-20 42-3l54 6Z" />
      )}
      <path d="M162 166L297 94L367 148L425 126L463 150L504 132L564 172L616 144L639 154L779 90L900 143V208H0Z" fill={ridges[0]} />
      <path d="M195 181L380 97L434 143L459 130L492 157L551 188L609 175L688 132L719 146L808 74L900 143V207H180Z" fill={ridges[1]} />
      <path d="M380 97l54 46-22-8 14 25-43-37-12 8 5-15-42 15ZM808 74l44 33-30-8 9 20-22-21-5 14-10-9-40 15Z" fill="#FCFAFF" opacity={isDark ? .35 : .82} />
      <path d="M145 138Q263 105 382 150T566 200L631 185Q723 141 787 138L900 84V210H115Z" fill={ridges[2]} />
      <path d="M0 203H900V260H0Z" fill="url(#sv-lake)" />
      <path d="M565 207h31m-57 5h69m-52 6h23m4 0h31m-70 7h52m-30 9h44m-112 7h67m-99-25h35m137-5h27" stroke="#FFF3C4" strokeWidth="2" strokeLinecap="round" opacity=".76" />
      <path d="M-400 170L-230 114L-100 163L0 124Q213 111 397 184L531 205L393 217L477 226L315 250L-400 260ZM900 116Q796 143 740 176L629 205L736 210L675 220L900 240Z" fill={ridges[3]} />
      <g fill={ridges[3]}>
        {[.58,.4,.3,.56,.28,.35,.48,.3,.23,.22,.15].map((s,i) => (
          <use key={i} href="#sv-pine" transform={`translate(${343+i*13} ${173+i*3-s*65}) scale(${s})`} />
        ))}
      </g>
      <g fill={ridges[4]}>
        <path d="M-400 194L-150 153L130 191Q250 173 379 228L531 260H-400ZM900 147Q818 169 767 202T603 260H900Z" />
        {[.27,.18,.37,.24,.5,.26,.45,.62,1,.53,.84,.55,.76,1.52,.61,1.05,.63,1.27].map((s,i) => (
          <use key={i} href="#sv-pine" transform={`translate(${670+i*14} ${243-i*4.5-s*57}) scale(${s})`} />
        ))}
      </g>
      <path d="M502 74q6-3 11 4 3-8 10-8m-52 18q5-2 9 3 2-6 8-7m119-15q4-2 8 3 3-7 9-7" fill="none" stroke={ridges[4]} strokeWidth="2.2" strokeLinecap="round" />
      <use href="#sv-balloon" transform="translate(686 79) scale(1.18)" />
      <use href="#sv-balloon" transform="translate(439 92) scale(.41)" />
    </svg>
  );
}
