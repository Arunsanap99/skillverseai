import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  RefreshCw,
  Globe,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Code2,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { recruitmentService } from '../../services/recruitmentService';

const toText = (item) => {
  if (!item) return '';
  if (typeof item === 'string') return item;
  return item.email || item.display || item.phone || item.address || item.skill || item.name || '';
};

export const CompanyResearchModal = ({ open, companyId, companyName, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  const loadResearch = useCallback(
    async (forceRefresh = false) => {
      if (!companyId && !companyName) return;
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const id = companyId || companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const data = await recruitmentService.getCompanyResearch(id, { forceRefresh });
        if (!data) {
          setError('Unable to load company research right now.');
        } else {
          setReport(data);
        }
      } catch (err) {
        setError(err?.message || 'Failed to research company');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [companyId, companyName]
  );

  useEffect(() => {
    if (open) loadResearch(false);
  }, [open, loadResearch]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const facts = report?.verifiedFacts || {};
  const ai = report?.aiSummary || {};
  const emails = [...(facts.recruitmentEmails || []), ...(facts.publicEmails || [])]
    .map(toText)
    .filter(Boolean);
  const phones = (facts.publicPhoneNumbers || []).map(toText).filter(Boolean);

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Company Research"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 dark:text-[#F4F6FC] truncate">
                {facts.name || companyName || 'Company Research'}
              </h2>
              {report && (
                <Badge variant="outline" className="text-[10px]">
                  Confidence: {Math.round(Number(report.confidence || 0) * 100)}%
                </Badge>
              )}
              {report?.verificationStatus && (
                <Badge variant="outline" className="text-[10px] capitalize">
                  {report.verificationStatus}
                </Badge>
              )}
            </div>
            {report?.retrievedAt && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Last verified: {new Date(report.retrievedAt).toLocaleString()}
                {report.cached ? ' · Cached' : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              disabled={loading || refreshing}
              onClick={() => loadResearch(true)}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close research modal"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151E35] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Researching verified public company sources...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <Button size="sm" variant="outline" onClick={() => loadResearch(false)}>
                Retry
              </Button>
            </div>
          ) : !report ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No research data available yet.
            </div>
          ) : (
            <>
              {/* Verified Facts */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Facts
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {facts.activeJobCount || 0} open roles · {facts.fresherOpportunitiesCount || 0} fresher ·{' '}
                    {facts.internshipOpportunitiesCount || 0} internships
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-700 dark:text-slate-200">
                  {facts.industry && <Badge variant="outline">{facts.industry}</Badge>}
                  {facts.headquarters && (
                    <Badge variant="outline" className="gap-1">
                      <MapPin className="w-3 h-3" /> {facts.headquarters}
                    </Badge>
                  )}
                  {facts.companySize && <Badge variant="outline">Size: {facts.companySize}</Badge>}
                  {facts.atsProvider && <Badge variant="outline">ATS: {facts.atsProvider}</Badge>}
                  {facts.disclosedSalaryRange && (
                    <Badge variant="outline">
                      Salary: {facts.disclosedSalaryRange.currency} {facts.disclosedSalaryRange.min}–{facts.disclosedSalaryRange.max}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {facts.officialWebsite && (
                    <a
                      href={facts.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-[#11182B] border border-slate-200 dark:border-[#24324E] hover:border-indigo-500/50"
                    >
                      <Globe className="w-3.5 h-3.5" /> Official Website
                    </a>
                  )}
                  {facts.careersUrl && (
                    <a
                      href={facts.careersUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/10 text-indigo-600 dark:text-[#8DA2FF] border border-indigo-500/30"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Official Careers
                    </a>
                  )}
                  {facts.linkedinCompanyUrl && (
                    <a
                      href={facts.linkedinCompanyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-sky-500/10 text-sky-600 dark:text-sky-300 border border-sky-500/30"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> LinkedIn
                    </a>
                  )}
                </div>

                {(emails.length > 0 || phones.length > 0) && (
                  <div className="pt-1 flex flex-wrap gap-3 text-xs">
                    {emails.slice(0, 3).map((em) => (
                      <a key={em} href={`mailto:${em}`} className="inline-flex items-center gap-1 text-indigo-600 dark:text-[#8DA2FF] hover:underline">
                        <Mail className="w-3.5 h-3.5" /> {em}
                      </a>
                    ))}
                    {phones.slice(0, 2).map((ph) => (
                      <a key={ph} href={`tel:${ph.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline">
                        <Phone className="w-3.5 h-3.5" /> {ph}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* AI Summary */}
              <div className="p-4 rounded-xl border border-indigo-500/25 bg-indigo-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-[#8DA2FF] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Research Summary
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {ai.sourceType === 'ai_summary' ? 'AI-Summarized from Verified Sources' : 'Deterministic Summary'}
                  </span>
                </div>
                {ai.overview && <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">{ai.overview}</p>}
                {ai.engineeringCulture && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Culture & Work Model:</strong> {ai.engineeringCulture}
                  </p>
                )}
                {ai.hiringProcessSummary && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Hiring Process:</strong> {ai.hiringProcessSummary}
                  </p>
                )}
                {ai.productsAndServices?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ai.productsAndServices.map((prod) => (
                      <Badge key={prod} variant="outline" className="text-[10px]">
                        {prod}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Tech Stack */}
              {facts.techStack?.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-indigo-500" /> Observed Tech Stack
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {facts.techStack.map((t) => (
                      <span
                        key={t.skill}
                        className="px-2 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-[#151E35] border border-slate-200 dark:border-[#24324E] text-slate-700 dark:text-slate-200"
                      >
                        {t.skill} ({t.mentions})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Sources & Unavailable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E]">
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Sources ({report.sources?.length || 0})</p>
                  {(report.sources || []).length === 0 ? (
                    <p>No external sources recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {report.sources.map((s, i) => (
                        <li key={i} className="truncate">
                          <span className="capitalize">{String(s.sourceType || '').replace(/_/g, ' ')}</span> ·{' '}
                          {Math.round(Number(s.reliabilityScore || 0) * 100)}%
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E]">
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1 inline-flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Unavailable Public Fields
                  </p>
                  {(report.unavailableFields || []).length === 0 ? (
                    <p>All primary public fields verified.</p>
                  ) : (
                    <p>{report.unavailableFields.join(', ')}</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
