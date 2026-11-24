import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowUpRight,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

export const SkillGapAnalysis = ({ data = {}, onAddSkillToPlan }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-5 border-app-border bg-app-card space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-app-border/70">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-bold">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-app-text">Skill Gap Diagnostics</h3>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
              {data.targetRole || 'Software Development Engineer'}
            </span>
          </div>
        </div>
      </div>

      {/* Coverage Gauge Bar */}
      <div className="p-3.5 rounded-xl bg-app-bg/60 border border-app-border/80 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-app-text">Role Readiness Match</span>
          <span className="font-mono font-bold text-emerald-400 text-sm">
            {data.overallCoverage || 78}%
          </span>
        </div>

        <div className="w-full bg-app-input rounded-full h-2 overflow-hidden border border-app-border/40">
          <div
            className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${data.overallCoverage || 78}%` }}
          />
        </div>
      </div>

      {/* Missing Skills Section */}
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" /> Missing Target Skills
        </span>
        <div className="space-y-1.5">
          {(data.missingSkills || []).map((skill, idx) => (
            <div
              key={idx}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs flex items-center justify-between"
            >
              <span className="font-semibold">{skill.name}</span>
              {onAddSkillToPlan && (
                <button
                  type="button"
                  onClick={() => onAddSkillToPlan(skill)}
                  title="Add to Today's Tasks"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-slate-950 bg-emerald-500/15 hover:bg-emerald-500 px-2 py-0.5 rounded transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Plan
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Skills to Improve Section */}
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider flex items-center gap-1">
          <ArrowUpRight className="w-3 h-3" /> Skills to Upgrade
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(data.skillsToImprove || []).map((item, idx) => (
            <span
              key={idx}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-xs font-medium"
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>

      {/* Action Button: AI Career Advisor */}
      <Button
        variant="primary"
        size="sm"
        className="w-full"
        onClick={() => navigate('/app/learning/career-advisor')}
        rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
      >
        Open Career Advisor
      </Button>
    </Card>
  );
};
