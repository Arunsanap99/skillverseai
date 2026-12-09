import React, { useMemo, useState } from 'react';
import {
  Building2,
  Briefcase,
  RefreshCw,
  CheckCircle2,
  Users,
  Plus,
  Search,
  Sparkles,
  Play,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Edit3,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { CompanyAvatar } from '../CompanyAvatar';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function CompaniesTab({
  companiesList = [],
  stats = {},
  onAddCompany,
  onEditCompany,
  onToggleAutoSync,
  onScanCompany,
  onOpenLogosModal,
  onBulkScan,
  onBulkAutoSync,
}) {
  const [alphabet, setAlphabet] = useState('All');
  const [search, setSearch] = useState('');
  const [atsFilter, setAtsFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [autoSyncFilter, setAutoSyncFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const countries = useMemo(() => {
    const set = new Set(companiesList.map((c) => c.country).filter(Boolean));
    return Array.from(set).sort();
  }, [companiesList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companiesList
      .filter((c) => {
        if (alphabet !== 'All' && c.alphabet !== alphabet) return false;
        if (atsFilter !== 'all' && String(c.atsProvider || '').toLowerCase() !== atsFilter) return false;
        if (statusFilter === 'verified' && !c.verified) return false;
        if (statusFilter === 'pending' && c.verified) return false;
        if (autoSyncFilter === 'on' && !c.autoSync) return false;
        if (autoSyncFilter === 'off' && c.autoSync) return false;
        if (countryFilter !== 'all' && c.country !== countryFilter) return false;
        if (q && !`${c.name} ${c.domain} ${c.atsIdentifier}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0) || String(a.name || '').localeCompare(String(b.name || '')));
  }, [companiesList, alphabet, search, atsFilter, statusFilter, autoSyncFilter, countryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const withOpenRoles = companiesList.filter((c) => Number(c.activeJobs || 0) > 0).length;
  const autoSyncCount = companiesList.filter((c) => c.autoSync).length;
  const verifiedCount = companiesList.filter((c) => c.verified).length;
  const verifiedPct = companiesList.length > 0 ? Math.round((verifiedCount / companiesList.length) * 1000) / 10 : 0;

  const allPageChecked = paged.length > 0 && paged.every((c) => selectedIds.has(c.companyId || c.id));

  const handleReset = () => {
    setAlphabet('All');
    setSearch('');
    setAtsFilter('all');
    setStatusFilter('all');
    setAutoSyncFilter('all');
    setCountryFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Companies</p>
            <p className="text-xl font-bold">{Number(stats.totalCompanies || companiesList.length).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Active Jobs</p>
            <p className="text-xl font-bold">{Number(stats.activeJobs || 0).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">With Open Roles</p>
            <p className="text-xl font-bold">{withOpenRoles}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Auto-Sync Active</p>
            <p className="text-xl font-bold">{autoSyncCount}</p>
            <p className="text-[10px] text-slate-500">of {companiesList.length} listed</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Verified Companies</p>
            <p className="text-xl font-bold">{verifiedCount}</p>
            <p className="text-[10px] text-slate-500">{verifiedPct}% verified</p>
          </div>
        </Card>
      </div>

      {/* A-Z Strip & Filters */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1">
          {['All', ...LETTERS, '#'].map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => { setAlphabet(l); setPage(1); }}
              className={`h-7 min-w-[28px] px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                alphabet === l
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-[#1B243C] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#24324D]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search company (name or domain)..."
              className="h-9 pl-8 text-xs"
            />
          </div>
          <select
            value={atsFilter}
            onChange={(e) => { setAtsFilter(e.target.value); setPage(1); }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
          >
            <option value="all">ATS Provider: All</option>
            <option value="greenhouse">Greenhouse</option>
            <option value="lever">Lever</option>
            <option value="ashby">Ashby</option>
            <option value="workable">Workable</option>
            <option value="smartrecruiters">SmartRecruiters</option>
            <option value="workday">Workday</option>
            <option value="custom">Custom</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
          >
            <option value="all">Status: All</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
          </select>
          <select
            value={autoSyncFilter}
            onChange={(e) => { setAutoSyncFilter(e.target.value); setPage(1); }}
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
          >
            <option value="all">Auto-Sync: All</option>
            <option value="on">Active</option>
            <option value="off">Off</option>
          </select>
          <div className="flex items-center gap-2">
            <select
              value={countryFilter}
              onChange={(e) => { setCountryFilter(e.target.value); setPage(1); }}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs flex-1 min-w-0"
            >
              <option value="all">Country: All</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Button type="button" size="sm" variant="outline" onClick={handleReset} className="h-9 px-2.5 text-xs gap-1 shrink-0">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </Button>
          </div>
        </div>

        {/* Bulk & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#24324D]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">{selectedIds.size} selected</span>
            <Button
              size="sm"
              variant="outline"
              disabled={selectedIds.size === 0}
              onClick={() => onBulkScan(Array.from(selectedIds))}
              className="h-7 px-2.5 text-[11px] gap-1"
            >
              <Play className="w-3 h-3" /> Scan Selected
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenLogosModal} className="h-7 px-2.5 text-[11px] gap-1">
              <Sparkles className="w-3 h-3 text-emerald-500" /> Fetch Logos
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectedIds.size === 0}
              onClick={() => onBulkAutoSync(Array.from(selectedIds), true)}
              className="h-7 px-2.5 text-[11px]"
            >
              Enable Auto-Sync
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectedIds.size === 0}
              onClick={() => onBulkAutoSync(Array.from(selectedIds), false)}
              className="h-7 px-2.5 text-[11px]"
            >
              Disable Auto-Sync
            </Button>
          </div>
          <Button size="sm" onClick={onAddCompany} className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Company
          </Button>
        </div>
      </Card>

      {/* Companies Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#24324D] text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-4 pr-2 w-8">
                  <input
                    type="checkbox"
                    checked={allPageChecked}
                    onChange={() => {
                      if (allPageChecked) {
                        setSelectedIds(new Set());
                      } else {
                        setSelectedIds(new Set(paged.map((c) => c.companyId || c.id)));
                      }
                    }}
                    aria-label="Select all on page"
                  />
                </th>
                <th className="py-3 pr-3">Company</th>
                <th className="py-3 pr-3">ATS Provider</th>
                <th className="py-3 pr-3">Open Jobs</th>
                <th className="py-3 pr-3">Last Sync</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Auto-Sync</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
              {paged.map((c, idx) => {
                const cid = c.companyId || c.id || `comp_${idx}`;
                return (
                  <tr key={cid} className="hover:bg-slate-50/80 dark:hover:bg-[#162038]/60 transition-colors">
                    <td className="py-2.5 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(cid)}
                        onChange={() => {
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(cid)) next.delete(cid);
                            else next.add(cid);
                            return next;
                          });
                        }}
                        aria-label={`Select ${c.name}`}
                      />
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <CompanyAvatar name={c.name} logoUrl={c.logoUrl} primaryColor={c.primaryColor} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-[#F4F6FC] truncate max-w-[220px]">{c.name}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-[220px]">{c.domain || cid}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="outline" className="text-[10px] capitalize">{c.atsProvider || 'custom'}</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold text-[11px]">
                        {Number(c.activeJobs || 0)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                      {c.lastScannedAt ? new Date(c.lastScannedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                          c.verified
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {c.verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onToggleAutoSync(cid, !c.autoSync)}
                        aria-label={`Toggle auto-sync for ${c.name}`}
                        className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                          c.autoSync ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform ${
                            c.autoSync ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right space-x-1 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => onEditCompany({ ...c, companyId: cid })} className="h-7 px-2 text-[11px] gap-1">
                        <Edit3 className="w-3 h-3" /> Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onScanCompany(cid)} className="h-7 px-2 text-[11px]">
                        Scan
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-[#24324D] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}–{Math.min(safePage * rowsPerPage, filtered.length)} of {filtered.length} companies
          </span>
          <div className="flex items-center gap-2">
            <span>Rows:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }}
              className="h-7 px-2 rounded border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <Button size="sm" variant="outline" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="h-7 w-7 p-0">
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <span className="px-1 font-medium">{safePage} / {totalPages}</span>
            <Button size="sm" variant="outline" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="h-7 w-7 p-0">
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
