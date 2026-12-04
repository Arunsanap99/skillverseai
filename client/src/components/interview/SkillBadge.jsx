import React from 'react';
import {
  Check,
  X,
  Code2,
  Atom,
  FileCode2,
  Terminal,
  Flame,
  Database,
  Container,
  Boxes,
  Cloud,
  Cpu,
  Layers,
  Palette,
  Shield,
  CheckCircle2,
  Smartphone,
  GitBranch,
  Server,
  Wrench,
  Sparkles,
} from 'lucide-react';

/**
 * Centralized technology-specific visual mapping for SkillBadge.
 * Ensures consistent accent colors, tinted backgrounds, borders, and icons
 * across Role-Based, Skill-Based, and Resume-Based Interviews.
 */
const TECH_STYLE_MAP = {
  react: {
    icon: Atom,
    base: 'bg-cyan-500/[0.08] dark:bg-cyan-500/[0.10] text-cyan-800 dark:text-cyan-300 border-cyan-500/25 dark:border-cyan-400/25 hover:border-cyan-500/70 hover:shadow-cyan-500/10',
    selected: 'bg-cyan-600/15 dark:bg-cyan-500/20 text-cyan-900 dark:text-cyan-200 border-cyan-600 dark:border-cyan-400 ring-1 ring-cyan-500/30',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  javascript: {
    icon: FileCode2,
    base: 'bg-amber-400/[0.10] dark:bg-yellow-500/[0.10] text-amber-900 dark:text-yellow-300 border-amber-500/30 dark:border-yellow-400/25 hover:border-amber-500/80 hover:shadow-amber-500/10',
    selected: 'bg-amber-500/20 dark:bg-yellow-500/20 text-amber-950 dark:text-yellow-200 border-amber-600 dark:border-yellow-400 ring-1 ring-amber-500/30',
    iconColor: 'text-amber-600 dark:text-yellow-400',
  },
  typescript: {
    icon: Code2,
    base: 'bg-blue-500/[0.08] dark:bg-blue-500/[0.10] text-blue-800 dark:text-blue-300 border-blue-500/25 dark:border-blue-400/25 hover:border-blue-500/70 hover:shadow-blue-500/10',
    selected: 'bg-blue-600/15 dark:bg-blue-500/20 text-blue-900 dark:text-blue-200 border-blue-600 dark:border-blue-400 ring-1 ring-blue-500/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  python: {
    icon: Terminal,
    base: 'bg-sky-500/[0.08] dark:bg-sky-500/[0.10] text-sky-900 dark:text-sky-300 border-amber-500/30 dark:border-sky-400/30 hover:border-sky-500/70 hover:shadow-sky-500/10',
    selected: 'bg-sky-600/15 dark:bg-sky-500/20 text-sky-950 dark:text-amber-200 border-sky-600 dark:border-amber-400 ring-1 ring-sky-500/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  java: {
    icon: Cpu,
    base: 'bg-orange-500/[0.08] dark:bg-orange-500/[0.10] text-orange-900 dark:text-orange-300 border-orange-500/25 dark:border-orange-400/25 hover:border-orange-500/70 hover:shadow-orange-500/10',
    selected: 'bg-orange-600/15 dark:bg-orange-500/20 text-orange-950 dark:text-orange-200 border-orange-600 dark:border-orange-400 ring-1 ring-orange-500/30',
    iconColor: 'text-orange-600 dark:text-orange-400',
  },
  node: {
    icon: Server,
    base: 'bg-green-500/[0.08] dark:bg-green-500/[0.10] text-green-800 dark:text-green-300 border-green-500/25 dark:border-green-400/25 hover:border-green-500/70 hover:shadow-green-500/10',
    selected: 'bg-green-600/15 dark:bg-green-500/20 text-green-900 dark:text-green-200 border-green-600 dark:border-green-400 ring-1 ring-green-500/30',
    iconColor: 'text-green-600 dark:text-green-400',
  },
  firebase: {
    icon: Flame,
    base: 'bg-amber-500/[0.09] dark:bg-amber-500/[0.10] text-amber-900 dark:text-amber-300 border-amber-500/30 dark:border-amber-400/25 hover:border-amber-500/80 hover:shadow-amber-500/10',
    selected: 'bg-amber-500/20 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 border-amber-600 dark:border-amber-400 ring-1 ring-amber-500/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  mongodb: {
    icon: Database,
    base: 'bg-emerald-500/[0.08] dark:bg-emerald-500/[0.10] text-emerald-800 dark:text-emerald-300 border-emerald-500/25 dark:border-emerald-400/25 hover:border-emerald-500/70 hover:shadow-emerald-500/10',
    selected: 'bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border-emerald-600 dark:border-emerald-400 ring-1 ring-emerald-500/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  docker: {
    icon: Container,
    base: 'bg-sky-500/[0.08] dark:bg-sky-500/[0.10] text-sky-800 dark:text-sky-300 border-sky-500/25 dark:border-sky-400/25 hover:border-sky-500/70 hover:shadow-sky-500/10',
    selected: 'bg-sky-600/15 dark:bg-sky-500/20 text-sky-900 dark:text-sky-200 border-sky-600 dark:border-sky-400 ring-1 ring-sky-500/30',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  kubernetes: {
    icon: Boxes,
    base: 'bg-indigo-500/[0.08] dark:bg-indigo-500/[0.10] text-indigo-800 dark:text-indigo-300 border-indigo-500/25 dark:border-indigo-400/25 hover:border-indigo-500/70 hover:shadow-indigo-500/10',
    selected: 'bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 border-indigo-600 dark:border-indigo-400 ring-1 ring-indigo-500/30',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
};

const CATEGORY_STYLE_MAP = {
  languages: {
    icon: Code2,
    base: 'bg-blue-500/[0.07] dark:bg-blue-500/[0.09] text-blue-800 dark:text-blue-300 border-blue-500/20 dark:border-blue-400/20 hover:border-blue-500/60',
    selected: 'bg-blue-600/15 dark:bg-blue-500/20 text-blue-900 dark:text-blue-200 border-blue-600 dark:border-blue-400 ring-1 ring-blue-500/25',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  frontend: {
    icon: Layers,
    base: 'bg-cyan-500/[0.07] dark:bg-cyan-500/[0.09] text-cyan-800 dark:text-cyan-300 border-cyan-500/20 dark:border-cyan-400/20 hover:border-cyan-500/60',
    selected: 'bg-cyan-600/15 dark:bg-cyan-500/20 text-cyan-900 dark:text-cyan-200 border-cyan-600 dark:border-cyan-400 ring-1 ring-cyan-500/25',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  frameworks: {
    icon: Layers,
    base: 'bg-violet-500/[0.07] dark:bg-violet-500/[0.09] text-violet-800 dark:text-violet-300 border-violet-500/20 dark:border-violet-400/20 hover:border-violet-500/60',
    selected: 'bg-violet-600/15 dark:bg-violet-500/20 text-violet-900 dark:text-violet-200 border-violet-600 dark:border-violet-400 ring-1 ring-violet-500/25',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  backend: {
    icon: Server,
    base: 'bg-indigo-500/[0.07] dark:bg-indigo-500/[0.09] text-indigo-800 dark:text-indigo-300 border-indigo-500/20 dark:border-indigo-400/20 hover:border-indigo-500/60',
    selected: 'bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 border-indigo-600 dark:border-indigo-400 ring-1 ring-indigo-500/25',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  databases: {
    icon: Database,
    base: 'bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09] text-emerald-800 dark:text-emerald-300 border-emerald-500/20 dark:border-emerald-400/20 hover:border-emerald-500/60',
    selected: 'bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border-emerald-600 dark:border-emerald-400 ring-1 ring-emerald-500/25',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  cloud: {
    icon: Cloud,
    base: 'bg-sky-500/[0.07] dark:bg-sky-500/[0.09] text-sky-800 dark:text-sky-300 border-sky-500/20 dark:border-sky-400/20 hover:border-sky-500/60',
    selected: 'bg-sky-600/15 dark:bg-sky-500/20 text-sky-900 dark:text-sky-200 border-sky-600 dark:border-sky-400 ring-1 ring-sky-500/25',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  devops: {
    icon: GitBranch,
    base: 'bg-amber-500/[0.07] dark:bg-amber-500/[0.09] text-amber-800 dark:text-amber-300 border-amber-500/20 dark:border-amber-400/20 hover:border-amber-500/60',
    selected: 'bg-amber-600/15 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-600 dark:border-amber-400 ring-1 ring-amber-500/25',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  'ai-ml': {
    icon: Sparkles,
    base: 'bg-purple-500/[0.07] dark:bg-purple-500/[0.09] text-purple-800 dark:text-purple-300 border-purple-500/20 dark:border-purple-400/20 hover:border-purple-500/60',
    selected: 'bg-purple-600/15 dark:bg-purple-500/20 text-purple-900 dark:text-purple-200 border-purple-600 dark:border-purple-400 ring-1 ring-purple-500/25',
    iconColor: 'text-purple-600 dark:text-purple-400',
  },
  mobile: {
    icon: Smartphone,
    base: 'bg-teal-500/[0.07] dark:bg-teal-500/[0.09] text-teal-800 dark:text-teal-300 border-teal-500/20 dark:border-teal-400/20 hover:border-teal-500/60',
    selected: 'bg-teal-600/15 dark:bg-teal-500/20 text-teal-900 dark:text-teal-200 border-teal-600 dark:border-teal-400 ring-1 ring-teal-500/25',
    iconColor: 'text-teal-600 dark:text-teal-400',
  },
  testing: {
    icon: CheckCircle2,
    base: 'bg-teal-500/[0.07] dark:bg-teal-500/[0.09] text-teal-800 dark:text-teal-300 border-teal-500/20 dark:border-teal-400/20 hover:border-teal-500/60',
    selected: 'bg-teal-600/15 dark:bg-teal-500/20 text-teal-900 dark:text-teal-200 border-teal-600 dark:border-teal-400 ring-1 ring-teal-500/25',
    iconColor: 'text-teal-600 dark:text-teal-400',
  },
  cybersecurity: {
    icon: Shield,
    base: 'bg-rose-500/[0.07] dark:bg-rose-500/[0.09] text-rose-800 dark:text-rose-300 border-rose-500/20 dark:border-rose-400/20 hover:border-rose-500/60',
    selected: 'bg-rose-600/15 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border-rose-600 dark:border-rose-400 ring-1 ring-rose-500/25',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  styling: {
    icon: Palette,
    base: 'bg-rose-500/[0.07] dark:bg-rose-500/[0.09] text-rose-800 dark:text-rose-300 border-rose-500/20 dark:border-rose-400/20 hover:border-rose-500/60',
    selected: 'bg-rose-600/15 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border-rose-600 dark:border-rose-400 ring-1 ring-rose-500/25',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  design: {
    icon: Palette,
    base: 'bg-pink-500/[0.07] dark:bg-pink-500/[0.09] text-pink-800 dark:text-pink-300 border-pink-500/20 dark:border-pink-400/20 hover:border-pink-500/60',
    selected: 'bg-pink-600/15 dark:bg-pink-500/20 text-pink-900 dark:text-pink-200 border-pink-600 dark:border-pink-400 ring-1 ring-pink-500/25',
    iconColor: 'text-pink-600 dark:text-pink-400',
  },
  tools: {
    icon: Wrench,
    base: 'bg-amber-500/[0.07] dark:bg-amber-500/[0.09] text-amber-800 dark:text-amber-300 border-amber-500/20 dark:border-amber-400/20 hover:border-amber-500/60',
    selected: 'bg-amber-600/15 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-600 dark:border-amber-400 ring-1 ring-amber-500/25',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  default: {
    icon: Code2,
    base: 'bg-indigo-500/[0.07] dark:bg-indigo-500/[0.09] text-indigo-800 dark:text-indigo-300 border-indigo-500/20 dark:border-indigo-400/20 hover:border-indigo-500/60',
    selected: 'bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 border-indigo-600 dark:border-indigo-400 ring-1 ring-indigo-500/25',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
};

export const resolveSkillVisual = (skillName = '', category = '') => {
  const normalized = String(skillName).toLowerCase();

  if (normalized.includes('react') || normalized.includes('next')) return TECH_STYLE_MAP.react;
  if (normalized.includes('typescript')) return TECH_STYLE_MAP.typescript;
  if (normalized.includes('javascript') || normalized === 'js') return TECH_STYLE_MAP.javascript;
  if (normalized.includes('python') || normalized.includes('django') || normalized.includes('fastapi')) return TECH_STYLE_MAP.python;
  if (/\bjava\b/.test(normalized) && !normalized.includes('javascript')) return TECH_STYLE_MAP.java;
  if (normalized.includes('spring')) return TECH_STYLE_MAP.node;
  if (normalized.includes('c#') || normalized.includes('.net') || normalized.includes('c++') || normalized === 'go' || normalized.includes('rust')) {
    return CATEGORY_STYLE_MAP.languages;
  }
  if (normalized.includes('node') || normalized.includes('express') || normalized.includes('nest')) return TECH_STYLE_MAP.node;
  if (normalized.includes('firebase')) return TECH_STYLE_MAP.firebase;
  if (normalized.includes('mongo')) return TECH_STYLE_MAP.mongodb;
  if (normalized.includes('docker')) return TECH_STYLE_MAP.docker;
  if (normalized.includes('kubernetes') || normalized === 'k8s') return TECH_STYLE_MAP.kubernetes;
  if (normalized.includes('postgres') || normalized.includes('mysql') || normalized.includes('redis') || normalized.includes('oracle') || normalized.includes('sql')) {
    return CATEGORY_STYLE_MAP.databases;
  }
  if (normalized.includes('aws') || normalized.includes('azure') || normalized.includes('gcp') || normalized.includes('cloud') || normalized.includes('terraform')) {
    return CATEGORY_STYLE_MAP.cloud;
  }
  if (normalized.includes('git') || normalized.includes('kafka') || normalized.includes('linux') || normalized.includes('ci/cd')) {
    return CATEGORY_STYLE_MAP.devops;
  }
  if (normalized.includes('jest') || normalized.includes('playwright') || normalized.includes('cypress') || normalized.includes('pytest') || normalized.includes('junit') || normalized.includes('mocha')) {
    return CATEGORY_STYLE_MAP.testing;
  }
  if (normalized.includes('tailwind') || normalized.includes('figma') || normalized.includes('css') || normalized.includes('html')) {
    return CATEGORY_STYLE_MAP.design;
  }

  return CATEGORY_STYLE_MAP[category] || CATEGORY_STYLE_MAP.default;
};

export const SkillBadge = ({
  skill,
  category = '',
  selected = false,
  disabled = false,
  removable = false,
  onClick,
  onRemove,
  title,
  size = 'md',
}) => {
  const visual = resolveSkillVisual(skill, category);
  const Icon = visual.icon;
  const sizeCls = size === 'sm' ? 'px-2.5 py-1 text-[11px] rounded-lg' : 'px-3 py-1.5 text-xs rounded-xl';

  if (removable) {
    return (
      <span
        className={`group inline-flex items-center gap-1.5 font-semibold border transition-[background-color,border-color,box-shadow,transform] duration-[180ms] motion-reduce:transition-none ${sizeCls} ${visual.selected}`}
      >
        <Icon className={`w-3.5 h-3.5 shrink-0 ${visual.iconColor}`} aria-hidden="true" />
        <span>{skill}</span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${skill}`}
            className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer transition-colors duration-150"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        )}
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      title={title || skill}
      onClick={onClick}
      className={`group inline-flex items-center gap-1.5 font-medium border transition-[background-color,border-color,color,box-shadow,transform] duration-[180ms] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${sizeCls} ${
        selected
          ? `${visual.selected} duration-200 cursor-pointer shadow-xs`
          : disabled
          ? 'opacity-45 cursor-not-allowed bg-slate-100 dark:bg-[#192234] border-[#DCE3EE] dark:border-[#303C50] text-slate-400 dark:text-[#77869D]'
          : `${visual.base} cursor-pointer hover:-translate-y-0.5 hover:shadow-sm`
      }`}
    >
      {selected ? (
        <Check className={`w-3.5 h-3.5 stroke-[2.5] shrink-0 ${visual.iconColor}`} aria-hidden="true" />
      ) : (
        <Icon
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-[180ms] group-hover:scale-110 motion-reduce:transition-none ${
            disabled ? 'text-slate-400' : visual.iconColor
          }`}
          aria-hidden="true"
        />
      )}
      <span>{skill}</span>
    </button>
  );
};

export default SkillBadge;
