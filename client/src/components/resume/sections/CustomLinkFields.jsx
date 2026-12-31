import React, { useState } from 'react';
import {
  Link2,
  ArrowUp,
  X,
  Plus,
  Minus,
} from 'lucide-react';
import { LINK_ICON_OPTIONS, getLinkIconComponent } from '../../../utils/resumeLinks';
import { cn } from '../../../utils/cn';

/**
 * CustomLinkFields: Reference-style link rows with per-item icon picker (or blank),
 * custom display label (covers the URL), collapsible URL input, reorder, remove, and + Add field.
 */
export const CustomLinkFields = ({
  items = [],
  onChange,
  title = 'Custom fields',
  addLabel = 'Add field',
}) => {
  const [openIconId, setOpenIconId] = useState(null);
  const [expandedUrlIds, setExpandedUrlIds] = useState({});

  const toggleUrlRow = (id) => {
    setExpandedUrlIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUpdate = (id, patch) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleMoveUp = (idx) => {
    if (idx <= 0) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(idx - 1, 0, moved);
    onChange(next);
  };

  const handleRemove = (id) => {
    onChange(items.filter((item) => item.id !== id));
    if (openIconId === id) setOpenIconId(null);
  };

  const handleAdd = () => {
    const newId = `lnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    onChange([
      ...items,
      { id: newId, label: '', url: '', icon: 'link' },
    ]);
    setExpandedUrlIds((prev) => ({ ...prev, [newId]: true }));
  };

  return (
    <div className="space-y-2.5 pt-2">
      {title && (
        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
          {title}
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const IconComp = getLinkIconComponent(item.icon);
          const isUrlOpen = Boolean(expandedUrlIds[item.id]);
          const hasUrl = Boolean(String(item.url || '').trim());

          return (
            <div key={item.id} className="space-y-1.5">
              {/* Main Row: [Icon] [Label] [Link toggle] [Move up] [Remove] */}
              <div className="flex items-center gap-2">
                {/* Per-field Icon Picker Button */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setOpenIconId(openIconId === item.id ? null : item.id)}
                    title={IconComp ? 'Change icon (or leave blank)' : 'No icon (click to pick)'}
                    className="w-9 h-9 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] hover:border-[#2563EB]/60 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    {IconComp ? (
                      <IconComp className="w-4 h-4" />
                    ) : (
                      <Minus className="w-3.5 h-3.5 opacity-35" />
                    )}
                  </button>

                  {openIconId === item.id && (
                    <div className="absolute left-0 top-10 z-30 w-44 p-1.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] shadow-xl grid grid-cols-5 gap-1">
                      {LINK_ICON_OPTIONS.map((opt) => {
                        const OptIcon = opt.icon;
                        const active = (item.icon || 'none') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.label}
                            onClick={() => {
                              handleUpdate(item.id, { icon: opt.id });
                              setOpenIconId(null);
                            }}
                            className={cn(
                              'w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer',
                              active
                                ? 'bg-[#2563EB] text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                            )}
                          >
                            {OptIcon ? (
                              <OptIcon className="w-3.5 h-3.5" />
                            ) : (
                              <span className="text-[9px] font-semibold leading-none">—</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Label Input (displays in resume & PDF instead of raw URL) */}
                <input
                  type="text"
                  value={item.label || ''}
                  onChange={(e) => handleUpdate(item.id, { label: e.target.value })}
                  placeholder="Label (e.g. Github, Linkedin)"
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                />

                {/* URL Toggle Button */}
                <button
                  type="button"
                  onClick={() => toggleUrlRow(item.id)}
                  title={isUrlOpen ? 'Hide URL' : 'Edit URL'}
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0',
                    hasUrl
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                  )}
                >
                  <Link2 className="w-4 h-4" />
                </button>

                {/* Move Up Button */}
                <button
                  type="button"
                  onClick={() => handleMoveUp(idx)}
                  disabled={idx === 0}
                  title="Move field up"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-25 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>

                {/* Remove Button */}
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  title="Remove field"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Expandable URL Input */}
              {isUrlOpen && (
                <div className="pl-11 pr-2 animate-in fade-in duration-150">
                  <input
                    type="url"
                    value={item.url || ''}
                    onChange={(e) => handleUpdate(item.id, { url: e.target.value })}
                    placeholder="https://example.com/your-profile"
                    autoComplete="off"
                    className="w-full h-9 px-3 rounded-lg border border-[#DCE3EE] dark:border-[#303C50] bg-white dark:bg-[#161D2E] text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Field Action */}
      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 py-1 cursor-pointer transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{addLabel}</span>
      </button>
    </div>
  );
};

