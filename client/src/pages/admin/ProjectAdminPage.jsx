import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Database,
  RefreshCw,
  BookOpen,
  ShieldCheck,
  UserCheck,
  Search,
  ChevronDown,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AdminShell } from '../../components/admin/AdminShell';
import { adminProjectService } from '../../services/adminProjectService';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const TAB_META = {
  overview: {
    title: 'Project Overview',
    subtitle: 'Monitor platform modules, knowledge banks, aptitude coverage, and account totals.',
    breadcrumbs: ['Admin', 'Workspace', 'Overview'],
  },
  knowledge: {
    title: 'Knowledge & AI',
    subtitle: 'Inspect interview question banks, run ingestion, and manage RAG sources.',
    breadcrumbs: ['Admin', 'Workspace', 'Knowledge & AI'],
  },
  aptitude: {
    title: 'Aptitude & Placement',
    subtitle: 'Review aptitude categories, topic coverage, and placement practice banks.',
    breadcrumbs: ['Admin', 'Workspace', 'Aptitude & Placement'],
  },
  users: {
    title: 'Users & Roles',
    subtitle: 'Manage standard student accounts and internal administrator privileges.',
    breadcrumbs: ['Admin', 'Workspace', 'Users & Roles'],
  },
  system: {
    title: 'System & Security',
    subtitle: 'Verify environment integrations and runtime service readiness.',
    breadcrumbs: ['Admin', 'Workspace', 'System & Security'],
  },
};

const StatusDot = ({ ok, label }) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
    <span
      className={`w-2 h-2 rounded-full ${
        ok ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'
      }`}
    />
    <span className={ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>
      {label}
    </span>
  </span>
);

const MetricRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3 py-2.5 text-xs border-b last:border-b-0 border-slate-200/70 dark:border-[#24324D]">
    <span className="text-slate-500 dark:text-slate-400">{label}</span>
    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{value}</span>
  </div>
);

export default function ProjectAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && TAB_META[initialTab] ? initialTab : 'overview'
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [syncError, setSyncError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const inFlightRef = useRef(false);
  const lastAttemptRef = useRef(0);
  const retryTimerRef = useRef(null);

  const [overview, setOverview] = useState({
    system: { integrations: {}, museTalk: {} },
    recruitment: {},
    interviews: {},
    users: {},
  });
  const [knowledgeStats, setKnowledgeStats] = useState(null);
  const [knowledgeSources, setKnowledgeSources] = useState([]);
  const [aptitudeCategories, setAptitudeCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const resolved = paramTab && TAB_META[paramTab] ? paramTab : 'overview';
    setActiveTab(resolved);
  }, [searchParams]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'overview') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
  };

  const loadAll = useCallback(async ({ silent = false, fresh = false, isRetry = false } = {}) => {
    if (inFlightRef.current) return;
    if (silent && !fresh && Date.now() - lastAttemptRef.current < 5000) return;

    inFlightRef.current = true;
    lastAttemptRef.current = Date.now();
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [ov, ks, ksrc, apt, usr] = await Promise.allSettled([
        adminProjectService.getOverview({ fresh }),
        adminProjectService.getKnowledgeStats(),
        adminProjectService.getKnowledgeSources(),
        adminProjectService.getAptitudeCategories(),
        recruitmentService.getAdminUsers(),
      ]);

      const errors = [];
      let anySuccess = false;

      if (ov.status === 'fulfilled') {
        anySuccess = true;
        setOverview(ov.value);
        if (ov.value?.sourceStatus?.recruitmentOk === false) errors.push('recruitment stats');
        if (ov.value?.sourceStatus?.usersOk === false) errors.push('user count');
      } else {
        errors.push('project overview');
      }
      if (ks.status === 'fulfilled') {
        anySuccess = true;
        setKnowledgeStats(ks.value);
      } else {
        errors.push('knowledge stats');
      }
      if (ksrc.status === 'fulfilled') {
        anySuccess = true;
        setKnowledgeSources(ksrc.value);
      } else {
        errors.push('knowledge sources');
      }
      if (apt.status === 'fulfilled') {
        anySuccess = true;
        setAptitudeCategories(apt.value);
      } else {
        errors.push('aptitude categories');
      }
      if (usr.status === 'fulfilled') {
        anySuccess = true;
        setUsers(usr.value);
      } else {
        errors.push('user accounts');
        const isTransientNet = usr.reason?.isNetworkError || usr.reason?.code === 'ECONNABORTED';
        if (!silent && (!isTransientNet || isRetry)) {
          toast.error(usr.reason?.message || 'Failed to load user accounts. Please click Refresh.');
        }
      }

      if (anySuccess) {
        setLastUpdated(
          ov.status === 'fulfilled' && ov.value?.fetchedAt
            ? ov.value.fetchedAt
            : new Date().toISOString()
        );
      }

      // If every endpoint failed on initial cold start, auto-retry once after 3s
      if (!anySuccess && !silent && !isRetry) {
        setSyncError('Server is waking up. Retrying automatically…');
        retryTimerRef.current = setTimeout(() => {
          loadAll({ silent: false, fresh: false, isRetry: true });
        }, 3000);
        return;
      }

      setSyncError(
        errors.length > 0
          ? `Unable to sync live ${errors.join(', ')}. Displaying latest available data.`
          : ''
      );
      setLoading(false);
    } finally {
      inFlightRef.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [loadAll]);

  // Real-time background polling (paused while tab is hidden, deduped on focus)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) loadAll({ silent: true });
    }, 30000);
    const onVisible = () => {
      if (!document.hidden) loadAll({ silent: true });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [loadAll]);

  const runKnowledgeAction = async (key, fn, okMsg, errMsg) => {
    setBusyAction(key);
    try {
      await fn();
      toast.success(okMsg);
      await loadAll({ silent: true, fresh: true });
    } catch {
      toast.error(errMsg);
    } finally {
      setBusyAction('');
    }
  };

  const normalizedRole = (u) => (u?.role === 'admin' || u?.admin === true ? 'admin' : 'student');

  const filteredUsers = useMemo(() => {
    const q = (userSearch || globalSearch).trim().toLowerCase();
    return users.filter((u) => {
      const r = normalizedRole(u);
      if (roleFilter !== 'all' && r !== roleFilter) return false;
      if (q && !`${u.email || ''} ${u.displayName || ''} ${u.uid || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, userSearch, globalSearch, roleFilter]);

  const filteredSources = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return knowledgeSources;
    return knowledgeSources.filter((s) =>
      `${s.name || ''} ${s.repo || ''} ${s.category || ''} ${s.type || ''} ${s.id || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [knowledgeSources, globalSearch]);

  const sys = overview.system || {};
  const rec = overview.recruitment || {};
  const intv = overview.interviews || {};
  const meta = TAB_META[activeTab] || TAB_META.overview;

  const integrationEntries = Object.entries(sys.integrations || {});
  const configuredCount = integrationEntries.filter(([, ok]) => Boolean(ok)).length;

  const scalarKnowledgeStats = useMemo(() => {
    if (!knowledgeStats || typeof knowledgeStats !== 'object') return [];
    return Object.entries(knowledgeStats)
      .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
      .slice(0, 8);
  }, [knowledgeStats]);

  return (
    <AdminShell
      mode="project"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      title={meta.title}
      subtitle={meta.subtitle}
      breadcrumbs={meta.breadcrumbs}
      searchValue={globalSearch}
      onSearchChange={setGlobalSearch}
      loading={loading || refreshing}
      onRefresh={() => loadAll({ fresh: true })}
      lastUpdated={lastUpdated}
      syncError={syncError}
      headerActions={
        <Link to="/admin/recruitment">
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Recruitment Admin</span>
            <ExternalLink className="w-3 h-3" />
          </Button>
        </Link>
      }
    >
      {/* ─── OVERVIEW ──────────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Hairline-divided KPI bar (no rainbow boxes) */}
          <div className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#24324D]">
              {[
                { label: 'Interview Questions', value: intv.totalQuestions || 0 },
                { label: 'Tech Roles Indexed', value: intv.roles || 0 },
                { label: 'Companies Listed', value: rec.totalCompanies || 0 },
                { label: 'Active Jobs', value: rec.activeJobs || 0 },
                { label: 'Registered Users', value: overview.users?.totalListed || users.length || 0 },
              ].map((kpi) => (
                <div key={kpi.label} className="p-4 sm:p-5">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {loading ? '—' : Number(kpi.value).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Two-column operational status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-[#24324D]">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Recruitment Pipeline
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Jobs, scans, and error queue
                  </p>
                </div>
                <Link to="/admin/recruitment">
                  <Button size="sm" variant="outline" className="h-7 text-xs">
                    Open
                  </Button>
                </Link>
              </div>
              <div>
                <MetricRow label="Active Jobs" value={Number(rec.activeJobs || 0).toLocaleString()} />
                <MetricRow label="New Jobs Today" value={Number(rec.newJobsToday || 0).toLocaleString()} />
                <MetricRow label="Successful Scans" value={Number(rec.successfulScans || 0).toLocaleString()} />
                <MetricRow label="Unresolved Errors" value={Number(rec.failedScans || 0).toLocaleString()} />
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-[#24324D]">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Runtime &amp; AI Services
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {configuredCount} of {integrationEntries.length} integrations configured
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => handleTabChange('system')}
                >
                  Details
                </Button>
              </div>
              <div>
                <MetricRow
                  label="Firebase Admin"
                  value={
                    <StatusDot
                      ok={Boolean(sys.firebaseInitialized)}
                      label={sys.firebaseInitialized ? 'Connected' : 'Offline'}
                    />
                  }
                />
                <MetricRow
                  label="Legacy MuseTalk (Unused)"
                  value={
                    <StatusDot
                      ok={Boolean(sys.museTalk?.available)}
                      label={sys.museTalk?.available ? sys.museTalk?.device || 'Ready' : 'Skipped'}
                    />
                  }
                />
                <MetricRow label="Interviewer Personas" value={Number(intv.personas || 0).toLocaleString()} />
                <MetricRow label="Coding Problems" value={Number(intv.codingProblems || 0).toLocaleString()} />
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ─── KNOWLEDGE & AI ────────────────────────────────────────────────── */}
      {activeTab === 'knowledge' && (
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Knowledge Base &amp; Training Pipeline
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Run repository ingestion, sync records to Firestore, or reindex training datasets.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  isLoading={busyAction === 'ingest'}
                  onClick={() =>
                    runKnowledgeAction(
                      'ingest',
                      () => adminProjectService.triggerKnowledgeIngest(),
                      'Ingestion triggered',
                      'Ingestion failed'
                    )
                  }
                >
                  <Database className="w-3.5 h-3.5" /> Ingest
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1.5"
                  isLoading={busyAction === 'sync'}
                  onClick={() =>
                    runKnowledgeAction(
                      'sync',
                      () => adminProjectService.syncKnowledgeFirestore(),
                      'Synced to Firestore',
                      'Sync failed'
                    )
                  }
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Firestore
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  isLoading={busyAction === 'reindex'}
                  onClick={() =>
                    runKnowledgeAction(
                      'reindex',
                      () => adminProjectService.reindexTrainingData(),
                      'Training dataset reindexed',
                      'Reindex failed'
                    )
                  }
                >
                  Reindex Dataset
                </Button>
              </div>
            </div>

            {scalarKnowledgeStats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200/70 dark:border-[#24324D]">
                {scalarKnowledgeStats.map(([key, val]) => (
                  <div key={key}>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                    </p>
                    <p className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {typeof val === 'boolean' ? (val ? 'Yes' : 'No') : String(val)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {knowledgeStats && (
              <details className="group pt-2 border-t border-slate-200/70 dark:border-[#24324D]">
                <summary className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer select-none">
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
                  View raw audit payload
                </summary>
                <pre className="mt-3 text-[11px] leading-relaxed bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#24324D] p-3.5 rounded-lg overflow-x-auto text-slate-700 dark:text-slate-300 font-mono">
                  {JSON.stringify(knowledgeStats, null, 2)}
                </pre>
              </details>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Configured Knowledge Sources ({filteredSources.length})
              </h2>
            </div>
            {filteredSources.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                {loading
                  ? 'Loading knowledge sources…'
                  : syncError && knowledgeSources.length === 0
                    ? 'Could not reach the server to load knowledge sources yet. No data was deleted.'
                    : 'No matching knowledge sources found.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-[#24324D] border-t border-slate-200/70 dark:border-[#24324D]">
                {filteredSources.map((s, idx) => (
                  <div
                    key={s.id || s.name || idx}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {s.name || s.repo || s.id}
                    </p>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      {s.category || s.type || 'Repository'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ─── APTITUDE & PLACEMENT ──────────────────────────────────────────── */}
      {activeTab === 'aptitude' && (
        <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Aptitude &amp; Placement Categories ({aptitudeCategories.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Active practice catalogs available inside the student workspace.
              </p>
            </div>
          </div>
          {aptitudeCategories.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <BookOpen className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {loading
                  ? 'Loading aptitude categories…'
                  : 'No categories loaded or backend is still waking up.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-[#24324D] border-t border-slate-200/70 dark:border-[#24324D]">
              {aptitudeCategories.map((c) => (
                <div
                  key={c.id || c.slug || c.name}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {c.name || c.title}
                    </p>
                    {c.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {c.description}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    {Number(c.topicCount || 0)} topics
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ─── USERS & ROLES (Two-Tier Student / Admin) ─────────────────────── */}
      {activeTab === 'users' && (
        <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#24324D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                User Accounts ({filteredUsers.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Standard accounts default to Student; Admin access is granted explicitly here or via Firebase Admin SDK.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filter email or UID..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <select
                aria-label="Filter users by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                <option value="all">All Accounts</option>
                <option value="student">Students</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="py-12 text-center space-y-2 px-4">
              <UserCheck className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {loading
                  ? 'Loading user accounts…'
                  : users.length === 0 && syncError
                    ? 'Could not reach the server to load accounts yet. No accounts were deleted — click Retry now.'
                    : 'No matching accounts found.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile stacked list (thumb-friendly) */}
              <div className="sm:hidden divide-y divide-slate-200 dark:divide-[#24324D]">
                {filteredUsers.map((u) => {
                  const isAdmin = normalizedRole(u) === 'admin';
                  return (
                    <div key={u.uid} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {u.email || u.displayName || u.uid}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {u.uid}
                          </p>
                        </div>
                        <Badge
                          variant={isAdmin ? 'brand' : 'outline'}
                          size="sm"
                          className="shrink-0"
                        >
                          {isAdmin ? 'Admin' : 'Student'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant={isAdmin ? 'outline' : 'primary'}
                          className="h-9 text-xs justify-center"
                          onClick={() =>
                            recruitmentService
                              .updateAdminUser(u.uid, { role: isAdmin ? 'student' : 'admin' })
                              .then(() => {
                                toast.success(isAdmin ? 'Admin revoked' : 'User promoted to Admin');
                                loadAll({ silent: true, fresh: true });
                              })
                              .catch((err) => toast.error(err?.message || 'Failed to update user role'))
                          }
                        >
                          {isAdmin ? 'Revoke Admin' : 'Make Admin'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 text-xs justify-center"
                          onClick={() =>
                            recruitmentService
                              .updateAdminUser(u.uid, { disabled: u.status !== 'disabled' })
                              .then(() => loadAll({ silent: true, fresh: true }))
                              .catch((err) => toast.error(err?.message || 'Failed to update user status'))
                          }
                        >
                          {u.status === 'disabled' ? 'Enable' : 'Disable'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop structured table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#0B1120]/60 text-left text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-5 font-medium">User</th>
                      <th className="py-2.5 px-3 font-medium">Access Level</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#24324D]/70">
                    {filteredUsers.map((u) => {
                      const isAdmin = normalizedRole(u) === 'admin';
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-[#162038]/50 transition-colors">
                          <td className="py-3 px-5">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {u.email || u.displayName || u.uid}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              {u.uid}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                isAdmin
                                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                  : 'bg-slate-100 dark:bg-[#1B243C] text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {isAdmin && <ShieldCheck className="w-3 h-3" />}
                              {isAdmin ? 'Admin' : 'Student'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <Badge variant="outline" className="text-[10px]">
                              {u.status || 'active'}
                            </Badge>
                          </td>
                          <td className="py-3 px-5 text-right space-x-1.5 whitespace-nowrap">
                            <Button
                              size="sm"
                              variant={isAdmin ? 'outline' : 'primary'}
                              className="h-7 px-2.5 text-[11px]"
                              onClick={() =>
                                recruitmentService
                                  .updateAdminUser(u.uid, { role: isAdmin ? 'student' : 'admin' })
                                  .then(() => {
                                    toast.success(isAdmin ? 'Admin revoked' : 'User promoted to Admin');
                                    loadAll({ silent: true, fresh: true });
                                  })
                                  .catch((err) => toast.error(err?.message || 'Failed to update user role'))
                              }
                            >
                              {isAdmin ? 'Revoke Admin' : 'Make Admin'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px]"
                              onClick={() =>
                                recruitmentService
                                  .updateAdminUser(u.uid, { disabled: u.status !== 'disabled' })
                                  .then(() => loadAll({ silent: true, fresh: true }))
                                  .catch((err) => toast.error(err?.message || 'Failed to update user status'))
                              }
                            >
                              {u.status === 'disabled' ? 'Enable' : 'Disable'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {/* ─── SYSTEM & SECURITY ─────────────────────────────────────────────── */}
      {activeTab === 'system' && (
        <section className="rounded-xl border border-slate-200 dark:border-[#24324D] bg-white dark:bg-[#11192E] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#24324D] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Environment &amp; Integration Readiness
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Boolean status only — private API keys are never exposed to the browser.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {configuredCount}/{integrationEntries.length} ready
            </span>
          </div>

          {integrationEntries.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Integration status unavailable.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-[#24324D]">
              {integrationEntries.map(([name, ok]) => (
                <div
                  key={name}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-medium capitalize text-slate-900 dark:text-slate-100">
                    {name}
                  </span>
                  {ok ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-4 h-4" /> Configured
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <XCircle className="w-4 h-4" /> Not Configured
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </AdminShell>
  );
}
