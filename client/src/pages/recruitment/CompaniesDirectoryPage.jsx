import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { AlphabetDirectory } from '../../components/recruitment/AlphabetDirectory';
import { CompanyCard } from '../../components/recruitment/CompanyCard';
import { recruitmentService } from '../../services/recruitmentService';

export default function CompaniesDirectoryPage() {
  const [alphabet, setAlphabet] = useState('All');
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [atsProvider, setAtsProvider] = useState('all');
  const [sortBy, setSortBy] = useState('most_jobs');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    loading: true,
    offline: false,
  });

  const loadCompanies = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    const res = await recruitmentService.getCompanies({
      alphabet: alphabet === 'All' ? undefined : alphabet,
      q,
      country,
      atsProvider,
      page,
      limit: 24,
    });
    setState({
      items: res.items,
      total: res.total,
      totalPages: res.totalPages,
      loading: false,
      offline: res.offline,
    });
  }, [alphabet, q, country, atsProvider, page]);

  useEffect(() => {
    const t = setTimeout(loadCompanies, 180);
    return () => clearTimeout(t);
  }, [loadCompanies]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 sm:pb-6">
      <PageHeader
        title="Companies Directory (A–Z)"
        description="Browse verified hiring companies worldwide with official career boards, ATS providers, and open role counts."
        breadcrumbs={[{ label: 'Recruitment', path: '/app/recruitment' }, { label: 'Companies' }]}
      />

      <RecruitmentNavTabs />

      <AlphabetDirectory
        selected={alphabet}
        onSelect={(letter) => {
          setAlphabet(letter);
          setPage(1);
        }}
      />

      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search companies..."
              className="pl-9 h-10 text-sm sm:text-[13px]"
            />
          </div>
          <Input
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setPage(1);
            }}
            placeholder="Country (e.g. India, US)"
            className="h-10 text-sm sm:text-[13px]"
          />
          <select
            aria-label="Filter by ATS Provider"
            value={atsProvider}
            onChange={(e) => {
              setAtsProvider(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full px-3 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-sm sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="all">All ATS Providers</option>
            <option value="greenhouse">Greenhouse</option>
            <option value="lever">Lever</option>
            <option value="ashby">Ashby</option>
            <option value="workable">Workable</option>
            <option value="smartrecruiters">SmartRecruiters</option>
            <option value="workday">Workday</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1 border-t border-slate-200/70 dark:border-[#24324E]/80 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium shrink-0">Sort by</span>
          <div className="grid grid-cols-3 sm:inline-flex gap-1.5 w-full sm:w-auto">
            {[
              { id: 'most_jobs', label: 'Most Jobs' },
              { id: 'alpha', label: 'A–Z' },
              { id: 'recent', label: 'Recent' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`h-9 sm:h-8 px-3 rounded-lg text-[13px] sm:text-xs font-medium text-center transition-colors cursor-pointer whitespace-nowrap ${
                  sortBy === opt.id
                    ? 'bg-indigo-600 text-white dark:bg-[#5064F5]'
                    : 'bg-slate-100 dark:bg-[#151E35] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1A2540]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="text-xs text-slate-600 dark:text-slate-300">
        {state.loading ? 'Loading companies...' : `${state.total.toLocaleString()} companies`}
      </div>

      {!state.loading && state.items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Building2 className="w-9 h-9 text-indigo-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
            No companies indexed for this filter
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            {state.offline
              ? 'Backend service is offline.'
              : 'Use the Recruitment Admin Panel to discover companies A–Z or add a company manually.'}
          </p>
          <Link to="/app/recruitment/jobs" className="inline-block pt-1">
            <Button size="sm">Explore Jobs</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...state.items]
            .sort((a, b) => {
              if (sortBy === 'most_jobs') return Number(b.activeJobs || 0) - Number(a.activeJobs || 0);
              if (sortBy === 'recent') return new Date(b.lastScannedAt || 0) - new Date(a.lastScannedAt || 0);
              return String(a.name || '').localeCompare(String(b.name || ''));
            })
            .map((comp, idx) => (
              <CompanyCard key={comp.companyId || comp.id || idx} company={comp} />
            ))}
        </div>
      )}

      {state.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="w-4 h-4" /> Prev
          </Button>
          <span className="text-xs font-medium px-3 text-slate-600 dark:text-slate-300">
            {page} / {state.totalPages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= state.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
