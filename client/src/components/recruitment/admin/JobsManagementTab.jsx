import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Zap,
  GraduationCap,
  Layers,
  RefreshCw,
  Search,
  RotateCcw,
  Plus,
  Sparkles,
  Edit3,
  Eye,
  EyeOff,
  Archive,
  Download,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { CompanyAvatar } from '../CompanyAvatar';

export function JobsManagementTab({
  jobsList = [],
  stats = {},
  analytics = null,
  onCreateJob,
  onUpdateJob,
  onBulkParse,
  initialSubTab = 'list',
}) {
  const [subView, setSubView] = useState(initialSubTab); // 'list' | 'manual' | 'bulk'
  const [search, setSearch] = useState('');
  const [expFilter, setExpFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [editingJob, setEditingJob] = useState(null);
  const [newJob, setNewJob] = useState({
    companyId: '', companyName: '', title: '', category: 'engineering', location: 'Remote', workMode: 'remote',
    employmentType: 'full-time', experienceLevel: 'fresher', eligibleBatch: '', skills: '', applyUrl: '', applyEmail: '',
    applicationDeadline: '', description: '',
  });
  const [bulkText, setBulkText] = useState('');
  const [bulkApplyText, setBulkApplyText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const sources = useMemo(() => Array.from(new Set(jobsList.map((j) => j.source).filter(Boolean))), [jobsList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobsList.filter((j) => {
      if (expFilter !== 'all' && j.experienceLevel !== expFilter) return false;
      if (sourceFilter !== 'all' && j.source !== sourceFilter) return false;
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (q && !`${j.title} ${j.companyName} ${j.location} ${(j.skills || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [jobsList, search, expFilter, sourceFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const fresherCount = analytics?.fresherAndInternship?.fresherCount ?? jobsList.filter((j) => j.experienceLevel === 'fresher').length;
  const internCount = analytics?.fresherAndInternship?.internshipCount ?? jobsList.filter((j) => j.employmentType === 'internship').length;

  return (
    <div className="space-y-4">
      {/* Sub-view Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#11192E] border border-slate-200 dark:border-[#24324D] gap-1">
          {[
            { id: 'list', label: 'Manage Jobs', icon: Briefcase },
            { id: 'manual', label: 'Manual Form', icon: Edit3 },
            { id: 'bulk', label: 'AI Bulk Parser', icon: Sparkles },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  subView === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <a href="/api/v1/recruitment/admin/export?format=csv" target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export
            </Button>
          </a>
          <Button
            size="sm"
            onClick={() => { setEditingJob(null); setSubView('manual'); }}
            className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Job
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Jobs</p>
            <p className="text-xl font-bold">{Number(stats.totalJobs || jobsList.length).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">New Jobs Today</p>
            <p className="text-xl font-bold">{Number(stats.newJobsToday || 0).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Fresher Jobs</p>
            <p className="text-xl font-bold">{Number(fresherCount).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Internships</p>
            <p className="text-xl font-bold">{Number(internCount).toLocaleString()}</p>
          </div>
        </Card>
        <Card className="p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Active Listed</p>
            <p className="text-xl font-bold">{Number(stats.activeJobs || jobsList.length).toLocaleString()}</p>
          </div>
        </Card>
      </div>

      {subView === 'bulk' && (
        <Card className="p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> AI Bulk Job Parser
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste raw job listing blocks separated by blank lines to parse and deduplicate multiple roles at once.
            </p>
          </div>
          <textarea
            rows={8}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={`Company\nRole Title\nRemote · Full-time · Batches 2025-2026`}
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] font-mono text-xs"
          />
          <textarea
            rows={3}
            value={bulkApplyText}
            onChange={(e) => setBulkApplyText(e.target.value)}
            placeholder="Optional apply links or emails (one per line)"
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] font-mono text-xs"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={bulkBusy || !bulkText.trim()}
              onClick={async () => {
                setBulkBusy(true);
                try {
                  await onBulkParse({ rawText: bulkText, applyLinksText: bulkApplyText, autoPublish: true });
                  setBulkText('');
                  setBulkApplyText('');
                  setSubView('list');
                } finally {
                  setBulkBusy(false);
                }
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" /> {bulkBusy ? 'Parsing...' : 'Extract & Publish Jobs'}
            </Button>
          </div>
        </Card>
      )}

      {subView === 'manual' && (
        <Card className="p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-semibold">{editingJob ? 'Edit Job Listing' : 'Post Job Manually'}</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingJob) {
                await onUpdateJob(editingJob.jobId, { title: editingJob.title, location: editingJob.location, status: editingJob.status });
                setEditingJob(null);
              } else {
                const slug = (newJob.companyId || newJob.companyName || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                await onCreateJob({
                  companyId: slug,
                  companyName: newJob.companyName || newJob.companyId,
                  title: newJob.title,
                  category: newJob.category,
                  employmentType: newJob.employmentType,
                  workMode: newJob.workMode,
                  location: newJob.location || 'Remote',
                  experienceLevel: newJob.experienceLevel,
                  salaryMin: newJob.salaryMin ? Number(newJob.salaryMin) : undefined,
                  salaryMax: newJob.salaryMax ? Number(newJob.salaryMax) : undefined,
                  currency: newJob.salaryMin || newJob.salaryMax ? (newJob.currency || 'INR') : undefined,
                  eligibleBatches: newJob.eligibleBatch ? newJob.eligibleBatch.split(',').map((s) => s.trim()).filter(Boolean) : [],
                  skills: newJob.skills ? newJob.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
                  applyUrl: newJob.applyUrl || (newJob.applyEmail ? `mailto:${newJob.applyEmail}` : 'https://skillverse.ai'),
                  applicationDeadline: newJob.applicationDeadline || undefined,
                  description: newJob.description || '',
                });
              }
              setSubView('list');
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
          >
            <Input required value={editingJob ? editingJob.title : newJob.title} onChange={(e) => editingJob ? setEditingJob({ ...editingJob, title: e.target.value }) : setNewJob({ ...newJob, title: e.target.value })} placeholder="Job Title *" />
            <Input disabled={Boolean(editingJob)} value={newJob.companyId} onChange={(e) => setNewJob({ ...newJob, companyId: e.target.value })} placeholder="Company Slug (e.g. google)" />
            <Input disabled={Boolean(editingJob)} value={newJob.companyName} onChange={(e) => setNewJob({ ...newJob, companyName: e.target.value })} placeholder="Company Name" />
            <Input required value={editingJob ? editingJob.location : newJob.location} onChange={(e) => editingJob ? setEditingJob({ ...editingJob, location: e.target.value }) : setNewJob({ ...newJob, location: e.target.value })} placeholder="Location" />
            <select value={newJob.experienceLevel} onChange={(e) => setNewJob({ ...newJob, experienceLevel: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]">
              <option value="fresher">Fresher (0-1 Yrs)</option>
              <option value="internship">Internship</option>
              <option value="junior">Junior (1-3 Yrs)</option>
              <option value="experienced">Experienced (3+ Yrs)</option>
            </select>
            <select value={newJob.workMode} onChange={(e) => setNewJob({ ...newJob, workMode: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]">
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </select>
            <select value={newJob.employmentType || 'full-time'} onChange={(e) => setNewJob({ ...newJob, employmentType: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]">
              <option value="full-time">Full-time</option>
              <option value="internship">Internship</option>
              <option value="contract">Contract</option>
              <option value="part-time">Part-time</option>
            </select>
            <select value={newJob.category || 'engineering'} onChange={(e) => setNewJob({ ...newJob, category: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120]">
              <option value="engineering">Engineering</option>
              <option value="data">Data &amp; AI</option>
              <option value="product">Product</option>
              <option value="design">Design</option>
              <option value="operations">Operations</option>
              <option value="marketing">Marketing</option>
            </select>
            <Input type="number" min="0" value={newJob.salaryMin || ''} onChange={(e) => setNewJob({ ...newJob, salaryMin: e.target.value })} placeholder="Salary Min (optional, e.g. 600000)" />
            <Input type="number" min="0" value={newJob.salaryMax || ''} onChange={(e) => setNewJob({ ...newJob, salaryMax: e.target.value })} placeholder="Salary Max (optional, e.g. 1200000)" />
            <Input value={newJob.eligibleBatch || ''} onChange={(e) => setNewJob({ ...newJob, eligibleBatch: e.target.value })} placeholder="Eligible Batches (e.g. 2025, 2026)" />
            <Input type="date" value={newJob.applicationDeadline || ''} onChange={(e) => setNewJob({ ...newJob, applicationDeadline: e.target.value })} placeholder="Application Deadline" />
            <Input value={newJob.skills} onChange={(e) => setNewJob({ ...newJob, skills: e.target.value })} placeholder="Skills (comma separated)" />
            <Input value={newJob.applyUrl} onChange={(e) => setNewJob({ ...newJob, applyUrl: e.target.value })} placeholder="Apply URL (https://...)" />
            <textarea
              rows={4}
              value={editingJob ? (editingJob.description || '') : (newJob.description || '')}
              onChange={(e) => editingJob ? setEditingJob({ ...editingJob, description: e.target.value }) : setNewJob({ ...newJob, description: e.target.value })}
              placeholder="Full Job Description (responsibilities, requirements, eligibility, tech stack...)"
              className="md:col-span-2 w-full rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] p-3 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => { setEditingJob(null); setSubView('list'); }}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">{editingJob ? 'Save Job' : 'Publish Job'}</Button>
            </div>
          </form>
        </Card>
      )}

      {subView === 'list' && (
        <>
          {/* Filters */}
          <Card className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by job title, company, skill..."
                className="h-9 pl-8 text-xs"
              />
            </div>
            <select value={expFilter} onChange={(e) => { setExpFilter(e.target.value); setPage(1); }} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs">
              <option value="all">All Experience</option>
              <option value="fresher">Fresher</option>
              <option value="internship">Internship</option>
              <option value="junior">Junior</option>
              <option value="experienced">Experienced</option>
            </select>
            <select value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs">
              <option value="all">All Sources</option>
              {sources.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="flex items-center gap-2">
              <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs flex-1">
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
                <option value="archived">Archived</option>
                <option value="closed">Closed</option>
              </select>
              <Button type="button" size="sm" variant="outline" onClick={() => { setSearch(''); setExpFilter('all'); setSourceFilter('all'); setStatusFilter('all'); setPage(1); }} className="h-9 px-2.5 text-xs">
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>

          {/* Jobs Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#24324D] text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-4 pr-3">Company</th>
                    <th className="py-3 pr-3">Job Title</th>
                    <th className="py-3 pr-3">Location</th>
                    <th className="py-3 pr-3">Experience</th>
                    <th className="py-3 pr-3">Source</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                  {paged.map((j, idx) => (
                    <tr key={j.jobId || idx} className="hover:bg-slate-50/80 dark:hover:bg-[#162038]/60">
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="flex items-center gap-2">
                          <CompanyAvatar name={j.companyName || j.companyId} logoUrl={j.logoUrl} primaryColor={j.primaryColor} size="sm" />
                          <span className="font-medium truncate max-w-[130px]">{j.companyName || j.companyId}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-slate-900 dark:text-[#F4F6FC] truncate max-w-[230px]">{j.title}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {j.employmentType && <Badge variant="outline" className="text-[9px] px-1.5 py-0 capitalize">{j.employmentType}</Badge>}
                          {j.workMode && <Badge variant="outline" className="text-[9px] px-1.5 py-0 capitalize">{j.workMode}</Badge>}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500 truncate max-w-[140px]">
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0" /> {j.location || 'Remote'}</span>
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-slate-600 dark:text-slate-300">{j.experienceLevel || '—'}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="secondary" className="text-[10px] capitalize">{j.source || 'ats'}</Badge>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${
                            j.status === 'published'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {j.status || 'published'}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right space-x-1 whitespace-nowrap">
                        <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => { setEditingJob(j); setSubView('manual'); }} title="Edit"><Edit3 className="w-3 h-3" /></Button>
                        <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => onUpdateJob(j.jobId, { status: 'published' })} title="Publish"><Eye className="w-3 h-3" /></Button>
                        <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => onUpdateJob(j.jobId, { status: 'unpublished' })} title="Unpublish"><EyeOff className="w-3 h-3" /></Button>
                        <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => onUpdateJob(j.jobId, { status: 'archived' })} title="Archive"><Archive className="w-3 h-3" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-[#24324D] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing {filtered.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}–{Math.min(safePage * rowsPerPage, filtered.length)} of {filtered.length} jobs
              </span>
              <div className="flex items-center gap-2">
                <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }} className="h-7 px-2 rounded border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs">
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <Button size="sm" variant="outline" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="h-7 w-7 p-0"><ChevronLeft className="w-3.5 h-3.5" /></Button>
                <span className="px-1 font-medium">{safePage} / {totalPages}</span>
                <Button size="sm" variant="outline" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="h-7 w-7 p-0"><ChevronRight className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
