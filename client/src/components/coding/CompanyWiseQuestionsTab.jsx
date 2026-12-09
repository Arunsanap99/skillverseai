import React, { useState, useMemo } from 'react';
import {
  Search,
  ChevronRight,
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import { DSA_COMPANIES, ALPHABET_LIST } from '../../data/dsaCompaniesData';
import { useCodingPlatformStore } from '../../stores/useCodingPlatformStore';
import { CompanyLogo } from './CompanyLogo';
import { QuestionsWorkspaceView } from './QuestionsWorkspaceView';
import { cn } from '../../utils/cn';

export const CompanyWiseQuestionsTab = () => {
  const {
    companySearchQuery,
    setCompanySearchQuery,
    companyLetterFilter,
    setCompanyLetterFilter,
    companySortBy,
    setCompanySortBy,
    selectedCompanyDetail,
    setSelectedCompanyDetail,
    problems = [],
    solvedMap = {},
  } = useCodingPlatformStore();

  const [companyPage, setCompanyPage] = useState(1);
  const companyPageSize = 20;

  // Filter and sort companies
  const filteredCompanies = useMemo(() => {
    return DSA_COMPANIES.filter((comp) => {
      // Letter filter
      if (companyLetterFilter !== 'All') {
        if (companyLetterFilter === '#') {
          if (/^[a-zA-Z]/.test(comp.name)) return false;
        } else {
          if (comp.name[0].toUpperCase() !== companyLetterFilter) return false;
        }
      }

      // Search query
      if (companySearchQuery.trim()) {
        return comp.name.toLowerCase().includes(companySearchQuery.toLowerCase().trim());
      }

      return true;
    }).sort((a, b) => {
      if (companySortBy === 'alphabetical') {
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      }
      if (companySortBy === 'questions') {
        return b.questionCount - a.questionCount;
      }
      // recent
      return a.id.localeCompare(b.id);
    });
  }, [companyLetterFilter, companySearchQuery, companySortBy]);

  const totalCompanyPages = Math.max(1, Math.ceil(filteredCompanies.length / companyPageSize));
  const paginatedCompanies = filteredCompanies.slice(
    (companyPage - 1) * companyPageSize,
    companyPage * companyPageSize
  );

  // Get matching problems for selected company (with alias support for Facebook/Meta, Twitter/X, etc.)
  const selectedCompanyProblems = useMemo(() => {
    if (!selectedCompanyDetail) return [];
    const targetName = (selectedCompanyDetail.name || '').toLowerCase().trim();
    const targetId = (selectedCompanyDetail.id || '').toLowerCase().trim();

    const allowedNames = new Set([targetName, targetId]);
    if (allowedNames.has('facebook') || allowedNames.has('meta')) {
      allowedNames.add('facebook');
      allowedNames.add('meta');
    }
    if (allowedNames.has('twitter') || allowedNames.has('x')) {
      allowedNames.add('twitter');
      allowedNames.add('x');
    }

    return problems.filter((p) =>
      p.companies?.some((c) => allowedNames.has(c.toLowerCase().trim()))
    );
  }, [problems, selectedCompanyDetail]);

  // Compute smart personalized "CONTINUE LEARNING" company recommendation
  const continueLearningData = useMemo(() => {
    const solvedIds = Object.keys(solvedMap);
    let targetCompany = DSA_COMPANIES.find((c) => c.id === 'amazon') || DSA_COMPANIES[0];
    let recentSolvedTitle = '';

    if (solvedIds.length > 0) {
      const lastSolvedId = parseInt(solvedIds[solvedIds.length - 1], 10);
      const lastProblem = problems.find((p) => p.id === lastSolvedId);
      if (lastProblem) {
        recentSolvedTitle = lastProblem.title;
        if (lastProblem.companies && lastProblem.companies.length > 0) {
          const compMatch = DSA_COMPANIES.find((c) =>
            lastProblem.companies.some(
              (pc) => pc.toLowerCase() === c.name.toLowerCase() || pc.toLowerCase() === c.id.toLowerCase()
            )
          );
          if (compMatch) {
            targetCompany = compMatch;
          }
        }
      }
    }

    const targetName = targetCompany.name.toLowerCase();
    const targetId = targetCompany.id.toLowerCase();
    const targetAliases = new Set([targetName, targetId]);
    if (targetAliases.has('facebook') || targetAliases.has('meta')) {
      targetAliases.add('facebook');
      targetAliases.add('meta');
    }
    if (targetAliases.has('twitter') || targetAliases.has('x')) {
      targetAliases.add('twitter');
      targetAliases.add('x');
    }

    const companyProblems = problems.filter((p) =>
      p.companies?.some((c) => targetAliases.has(c.toLowerCase().trim()))
    );
    const companySolvedCount = companyProblems.filter((p) => !!solvedMap[p.id]).length;
    const companyTotalCount = targetCompany.questionCount || companyProblems.length || 1868;

    return {
      company: targetCompany,
      recentSolvedTitle,
      solvedCount: companySolvedCount,
      totalCount: companyTotalCount,
    };
  }, [solvedMap, problems]);

  // Compute live solved count for each company in real time
  const companySolvedCounts = useMemo(() => {
    const counts = {};
    problems.forEach((p) => {
      if (solvedMap[p.id] && p.companies) {
        p.companies.forEach((c) => {
          const norm = c.toLowerCase().trim();
          counts[norm] = (counts[norm] || 0) + 1;
        });
      }
    });
    return counts;
  }, [problems, solvedMap]);

  const handleSelectLetter = (letter) => {
    setCompanyLetterFilter(letter);
    setCompanyPage(1);
  };

  // When a company is clicked, render the Clean LeetCode-style Problem Table
  if (selectedCompanyDetail) {
    return (
      <div className="space-y-4">
        <QuestionsWorkspaceView
          title={selectedCompanyDetail.name}
          subtitle={`Technical Interview Questions (${selectedCompanyProblems.length} available)`}
          type="company"
          onBack={() => setSelectedCompanyDetail(null)}
          allQuestions={selectedCompanyProblems}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">Companies</h1>
          <p className="text-xs text-slate-500 dark:text-[#B4BFD6] mt-0.5">
            Browse {DSA_COMPANIES.length} verified companies and real interview question sets
          </p>
        </div>
      </div>

      {/* 2. FAANG Quick Access & Continue Learning Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Left: Quick Continue Card */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-3.5 sm:p-4 shadow-xs flex items-center justify-between gap-2.5 sm:gap-3 relative overflow-hidden group">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <CompanyLogo
              name={continueLearningData.company.name}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-xs flex-shrink-0"
            />
            <div className="min-w-0">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#5064F5] dark:text-[#748BFF]">
                Continue Practice
              </span>
              <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {continueLearningData.company.name} Technical Rounds
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] font-mono mt-0.5">
                {continueLearningData.solvedCount} of {continueLearningData.totalCount.toLocaleString()} solved
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCompanyDetail(continueLearningData.company)}
            className="px-3 sm:px-3.5 py-2 rounded-xl bg-[#5064F5] hover:bg-[#4356E0] text-white font-semibold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer flex-shrink-0 whitespace-nowrap"
          >
            <span>Practice</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Quick FAANG Switcher */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] p-2.5 sm:p-3 shadow-xs flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold px-1.5 sm:px-2 flex-shrink-0">
            Top Tech:
          </span>
          {[
            { id: 'google', name: 'Google' },
            { id: 'amazon', name: 'Amazon' },
            { id: 'meta', name: 'Meta' },
            { id: 'microsoft', name: 'Microsoft' },
            { id: 'apple', name: 'Apple' },
            { id: 'netflix', name: 'Netflix' },
            { id: 'uber', name: 'Uber' },
          ].map((c) => {
            const comp =
              DSA_COMPANIES.find(
                (dc) => dc.id === c.id || dc.name.toLowerCase() === c.name.toLowerCase()
              ) || { id: c.id, name: c.name, questionCount: 200 };
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCompanyDetail(comp)}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] hover:border-[#5064F5]/50 hover:bg-slate-100 dark:hover:bg-[#1A2540] transition-all cursor-pointer flex-shrink-0 group"
              >
                <CompanyLogo name={c.name} className="!w-5 !h-5 !rounded-md" />
                <span className="text-xs font-semibold tracking-tight text-slate-800 dark:text-slate-200 group-hover:text-[#5064F5] dark:group-hover:text-[#748BFF] font-sans">
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Search Bar, Sort By & Alphabet Strip */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-[#77869D]" />
            <input
              type="text"
              placeholder="Search companies..."
              value={companySearchQuery}
              onChange={(e) => {
                setCompanySearchQuery(e.target.value);
                setCompanyPage(1);
              }}
              className="w-full bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] rounded-xl pl-9 pr-4 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#5064F5] transition-colors shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B4BFD6] font-medium mr-0.5">Sort:</span>
            {[
              { id: 'alphabetical', label: 'A–Z' },
              { id: 'questions', label: 'Most Qs' },
              { id: 'recent', label: 'Recent' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCompanySortBy(btn.id)}
                className={cn(
                  'px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  companySortBy === btn.id
                    ? 'bg-[#5064F5] text-white shadow-2xs'
                    : 'bg-white dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1A2540]'
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Alphabet Navigation Strip matching SkillVerse Theme */}
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-2xs">
          {ALPHABET_LIST.map((letter) => {
            const isSelected = companyLetterFilter === letter;

            return (
              <button
                key={letter}
                type="button"
                onClick={() => handleSelectLetter(letter)}
                className={cn(
                  'rounded-lg text-xs font-semibold flex items-center justify-center transition-all flex-shrink-0 cursor-pointer',
                  letter === 'All' ? 'px-2.5 sm:px-3 h-7 sm:h-8' : 'w-7 h-7 sm:w-8 sm:h-8',
                  isSelected
                    ? 'bg-[#5064F5] text-white font-bold shadow-2xs'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-[#5064F5] dark:hover:text-[#748BFF] hover:bg-slate-50 dark:hover:bg-[#1A2540]'
                )}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Companies Grid — Compact 2-Col on Android Mobile, 3-4 Col on Desktop */}
      {filteredCompanies.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 bg-white dark:bg-[#11182B] rounded-xl border border-slate-200/90 dark:border-[#24324E] shadow-xs">
          No companies found matching &quot;{companySearchQuery}&quot;. Try a different keyword or alphabet letter.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {paginatedCompanies.map((comp) => {
            const normName = comp.name.toLowerCase().trim();
            const normId = comp.id.toLowerCase().trim();
            const solved =
              companySolvedCounts[normName] ||
              companySolvedCounts[normId] ||
              0;
            const percent = Math.min(100, Math.round((solved / comp.questionCount) * 100));

            return (
              <div
                key={comp.id}
                onClick={() => setSelectedCompanyDetail(comp)}
                className="group p-3 sm:p-3.5 rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] hover:border-[#5064F5]/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <CompanyLogo name={comp.name} className="!w-8 !h-8 sm:!w-9 sm:!h-9" />
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#5064F5] dark:group-hover:text-[#748BFF] transition-colors font-sans truncate">
                        {comp.name}
                      </h3>
                      <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-[#B4BFD6] font-normal block truncate">
                        {comp.questionCount.toLocaleString()} Qs
                      </span>
                    </div>
                  </div>

                  <div className="hidden sm:flex w-6 h-6 rounded-lg bg-slate-100 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] items-center justify-center text-slate-400 group-hover:text-[#5064F5] dark:group-hover:text-[#748BFF] group-hover:translate-x-0.5 transition-all flex-shrink-0">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Real Live Progress Indicator */}
                <div className="pt-2 border-t border-slate-100 dark:border-[#24324E] flex items-center justify-between gap-1.5 text-[10px] font-mono">
                  <span className={solved > 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold truncate' : 'text-slate-400 dark:text-[#77869D] truncate'}>
                    {solved > 0 ? `${solved} (${percent}%)` : 'Not started'}
                  </span>
                  <div className="w-10 sm:w-16 h-1.5 bg-slate-100 dark:bg-[#151E35] rounded-full overflow-hidden shrink-0">
                    <div
                      className="h-full bg-[#5064F5] dark:bg-[#748BFF] rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Pagination Controls */}
      {totalCompanyPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <span className="text-slate-500 dark:text-[#B4BFD6]">
            Showing {(companyPage - 1) * companyPageSize + 1} to{' '}
            {Math.min(companyPage * companyPageSize, filteredCompanies.length)} of{' '}
            {filteredCompanies.length} companies
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompanyPage((p) => Math.max(1, p - 1))}
              disabled={companyPage === 1}
              className="rounded-lg px-3 py-1 cursor-pointer text-xs font-medium border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-2xs"
            >
              Previous
            </button>
            <span className="px-2 font-mono text-slate-700 dark:text-[#A8B5CA]">
              {companyPage} / {totalCompanyPages}
            </span>
            <button
              type="button"
              onClick={() => setCompanyPage((p) => Math.min(totalCompanyPages, p + 1))}
              disabled={companyPage === totalCompanyPages}
              className="rounded-lg px-3 py-1 cursor-pointer text-xs font-medium border border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-700 dark:text-[#A8B5CA] hover:bg-slate-50 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-2xs"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyWiseQuestionsTab;
