import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Play,
  X,
  Search,
  Sparkles,
  Edit3,
  Crown,
  Tag,
  Trash2,
  Save,
  Percent,
  Terminal,
  SlidersHorizontal,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AdminShell } from '../../components/admin/AdminShell';
import { CompanyAvatar } from '../../components/recruitment/CompanyAvatar';
import { LiveTerminalModal } from '../../components/recruitment/LiveTerminalModal';
import { AutoFindLogosModal } from '../../components/recruitment/AutoFindLogosModal';
import { ScraperSettingsModal } from '../../components/recruitment/ScraperSettingsModal';
import { DailyCronSettingsModal } from '../../components/recruitment/DailyCronSettingsModal';
import { RecruitmentOverviewTab } from '../../components/recruitment/admin/RecruitmentOverviewTab';
import { JobMatchingAdminCard } from '../../components/recruitment/admin/JobMatchingAdminCard';
import { GlobalScannerTab } from '../../components/recruitment/admin/GlobalScannerTab';
import { CompaniesTab } from '../../components/recruitment/admin/CompaniesTab';
import { JobsManagementTab } from '../../components/recruitment/admin/JobsManagementTab';
import { SourcesTab } from '../../components/recruitment/admin/SourcesTab';
import { AutomationLogsTab } from '../../components/recruitment/admin/AutomationLogsTab';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const TAB_META = {
  dashboard: {
    title: 'Recruitment Overview',
    subtitle: 'Monitor global job collection, company discovery and recruitment performance.',
    breadcrumbs: ['Admin', 'Recruitment', 'Overview'],
  },
  scanner: {
    title: 'Global Scanner',
    subtitle: 'Discover companies and fetch real job openings from global ATS and job platforms.',
    breadcrumbs: ['Admin', 'Recruitment', 'Global Scanner'],
  },
  companies: {
    title: 'Companies (A–Z)',
    subtitle: 'Manage companies, ATS integrations, branding and job sync status.',
    breadcrumbs: ['Admin', 'Recruitment', 'Companies'],
  },
  jobs: {
    title: 'Job Management',
    subtitle: 'Review compensation, check employer links and manage published roles.',
    breadcrumbs: ['Admin', 'Recruitment', 'Job Management'],
  },
  sources: {
    title: 'Sources & ATS',
    subtitle: 'Manage ATS providers, job platforms and data sources for automated job collection.',
    breadcrumbs: ['Admin', 'Recruitment', 'Sources & ATS'],
  },
  automation: {
    title: 'Automation & Logs',
    subtitle: 'Schedule automated scans, monitor execution, and view scan history & error reports.',
    breadcrumbs: ['Admin', 'Recruitment', 'Automation & Logs'],
  },
  users: {
    title: 'Users & Roles',
    subtitle: 'Manage registered student and admin accounts.',
    breadcrumbs: ['Admin', 'Workspace', 'Users'],
  },
  pricing: {
    title: 'Billing & Coupons',
    subtitle: 'Adjust premium pricing options and configure discount campaigns.',
    breadcrumbs: ['Admin', 'System', 'Billing & Coupons'],
  },
};

export default function RecruitmentAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && TAB_META[initialTab] ? initialTab : 'dashboard'
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [retryingFailed, setRetryingFailed] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [syncError, setSyncError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');
  const inFlightRef = useRef(false);
  const lastAttemptRef = useRef(0);
  const retryTimerRef = useRef(null);
  const [jobsInitialSubTab, setJobsInitialSubTab] = useState('list');

  const [data, setData] = useState({
    stats: {},
    sources: [],
    scans: [],
    errors: [],
    settings: { autoScan: true, cron: '0 3 * * *' },
  });
  const [jobsList, setJobsList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [analytics, setAnalytics] = useState({ trendingSkills: [], topCompanies: [] });
  const [usersList, setUsersList] = useState([]);
  const [activeScan, setActiveScan] = useState(null);

  // Modals
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [showLogosModal, setShowLogosModal] = useState(false);
  const [showScraperSettingsModal, setShowScraperSettingsModal] = useState(false);
  const [showCronSettingsModal, setShowCronSettingsModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);

  // Users & Pricing filters/state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [pricingForm, setPricingForm] = useState({ originalPrice: 299, sellingPrice: 59 });
  const [couponsList, setCouponsList] = useState([]);
  const [newCoupon, setNewCoupon] = useState({ code: '', discountPercent: 10, expiresAt: '' });

  const [newCompany, setNewCompany] = useState({
    name: '',
    domain: '',
    country: 'India',
    industry: 'Technology',
    atsProvider: 'greenhouse',
    atsIdentifier: '',
    careerUrl: '',
  });

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const resolved = paramTab && TAB_META[paramTab] ? paramTab : 'dashboard';
    setActiveTab(resolved);
  }, [searchParams]);

  const handleTabChange = (nextTab) => {
    if (nextTab !== 'jobs') setJobsInitialSubTab('list');
    setActiveTab(nextTab);
    if (nextTab === 'dashboard') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
  };

  const loadAdmin = useCallback(async ({ silent = false, fresh = false, isRetry = false } = {}) => {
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
      const [ovRes, jobsRes, compRes, anRes, usrRes, pricingRes] = await Promise.allSettled([
        recruitmentService.getAdminOverview({ fresh }),
        recruitmentService.getJobs({ limit: 1500, includeAllStatuses: true }),
        recruitmentService.getCompanies({ limit: 120 }),
        recruitmentService.getAdminAnalytics(),
        recruitmentService.getAdminUsers(),
        recruitmentService.getAdminPricing(),
      ]);

      const errors = [];
      let anySuccess = false;

      if (ovRes.status === 'fulfilled' && ovRes.value) {
        if (ovRes.value.offline) {
          errors.push('recruitment overview');
          setData((prev) =>
            prev?.stats?.totalJobs || prev?.stats?.totalCompanies ? prev : ovRes.value
          );
        } else {
          anySuccess = true;
          setData(ovRes.value);
          const runningScan = (ovRes.value.scans || []).find((s) =>
            ['running', 'paused'].includes(s?.status)
          );
          if (runningScan) {
            setActiveScan((prev) =>
              prev && prev.scanId === runningScan.scanId
                ? { ...prev, ...runningScan }
                : prev && ['running', 'paused'].includes(prev.status)
                  ? prev
                  : runningScan
            );
          }
        }
      } else {
        errors.push('recruitment overview');
      }

      if (jobsRes.status === 'fulfilled') {
        anySuccess = true;
        setJobsList(jobsRes.value?.items || []);
      } else {
        errors.push('jobs');
      }

      if (compRes.status === 'fulfilled') {
        if (!compRes.value?.offline) {
          anySuccess = true;
          setCompaniesList(compRes.value?.items || []);
        } else {
          errors.push('companies');
        }
      } else {
        errors.push('companies');
      }

      if (anRes.status === 'fulfilled' && anRes.value) {
        anySuccess = true;
        setAnalytics(anRes.value);
      } else {
        errors.push('analytics');
      }

      if (usrRes.status === 'fulfilled') {
        anySuccess = true;
        setUsersList(usrRes.value || []);
      } else {
        errors.push('users');
        const isTransientNet = usrRes.reason?.isNetworkError || usrRes.reason?.code === 'ECONNABORTED';
        if (!silent && (!isTransientNet || isRetry)) {
          toast.error(usrRes.reason?.message || 'Failed to load user accounts');
        }
      }

      if (pricingRes.status === 'fulfilled' && pricingRes.value) {
        anySuccess = true;
        setPricingForm({
          originalPrice: pricingRes.value.originalPrice ?? 299,
          sellingPrice: pricingRes.value.sellingPrice ?? 59,
        });
        setCouponsList(pricingRes.value.coupons || []);
      }

      if (anySuccess) {
        setLastUpdated(
          ovRes.status === 'fulfilled' && ovRes.value?.fetchedAt
            ? ovRes.value.fetchedAt
            : new Date().toISOString()
        );
        setRefreshTick((t) => t + 1);
      }

      if (!anySuccess && !silent && !isRetry) {
        setSyncError('Server is waking up. Retrying automatically…');
        retryTimerRef.current = setTimeout(() => {
          loadAdmin({ silent: false, fresh: false, isRetry: true });
        }, 3000);
        return;
      }

      setSyncError(
        errors.length > 0
          ? `Unable to sync live ${errors.join(', ')}. Showing latest available data.`
          : ''
      );
      setLoading(false);
    } finally {
      inFlightRef.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [loadAdmin]);

  // Real-time background polling (paused when tab is hidden, deduped on focus)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) loadAdmin({ silent: true });
    }, 30000);
    const onVisible = () => {
      if (!document.hidden) loadAdmin({ silent: true });
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [loadAdmin]);

  useEffect(() => {
    if (!activeScan?.scanId || ['completed', 'failed', 'cancelled'].includes(activeScan.status)) {
      return undefined;
    }
    const timer = setInterval(async () => {
      try {
        const updated = await recruitmentService.getScanProgress(activeScan.scanId);
        if (updated) {
          setActiveScan(updated);
          if (['completed', 'failed', 'cancelled'].includes(updated.status)) {
            loadAdmin();
          }
        }
      } catch (err) {
        if (err?.status === 404 || err?.response?.status === 404 || /not found/i.test(err?.message || '')) {
          setActiveScan((prev) => (prev ? { ...prev, status: 'failed' } : null));
        }
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [activeScan, loadAdmin]);

  const scanTriggeringRef = useRef(false);
  const handleTriggerScan = async (mode, extra = {}) => {
    if (scanTriggeringRef.current) return null;
    scanTriggeringRef.current = true;
    try {
      const res = await recruitmentService.triggerScan({ mode, ...extra });
      setActiveScan(res);
      setShowTerminalModal(true);
      toast.success(`Scan started (${mode})`);
      loadAdmin();
      return res;
    } catch (err) {
      toast.error(err?.message || 'Failed to start scan');
      return null;
    } finally {
      scanTriggeringRef.current = false;
    }
  };

  const handleDiscover = async (opts = {}) => {
    try {
      const res = await recruitmentService.discoverCompanies({
        source: opts.source || 'all',
        alphabet: opts.alphabet || 'All',
        country: opts.country || 'Worldwide',
        limit: opts.limit || 20,
      });
      toast.success(`Discovered ${res?.discoveredCount || 0} companies`);
      loadAdmin();
      return res;
    } catch (err) {
      toast.error(err?.message || 'Discovery failed');
      return null;
    }
  };

  const handleRetryFailed = async () => {
    if (retryingFailed) return;
    setRetryingFailed(true);
    try {
      const res = await recruitmentService.retryFailedScans();
      if (res?.retried > 0) {
        toast.success(res.message || `Retried ${res.retried} failed scan(s).`);
        if (res.primaryScan) {
          setActiveScan(res.primaryScan);
          setShowTerminalModal(true);
        }
      } else {
        toast.info(res?.message || 'No unresolved failed scans to retry.');
      }
      await loadAdmin({ silent: true });
    } catch (err) {
      toast.error(err?.message || 'Failed to retry failed scans.');
    } finally {
      setRetryingFailed(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = (userSearch || globalSearch).trim().toLowerCase();
    return usersList.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (q && !`${u.email} ${u.displayName} ${u.uid}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [usersList, userSearch, globalSearch, userRoleFilter]);

  const meta = TAB_META[activeTab] || TAB_META.dashboard;
  const stats = data.stats || {};
  const autoSyncCount = useMemo(
    () => companiesList.filter((c) => c.autoSync).length,
    [companiesList]
  );

  const renderHeaderActions = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLogosModal(true)}
              className="h-8 gap-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Auto-Find Logos
            </Button>
            <Button
              size="sm"
              onClick={() => handleTabChange('scanner')}
              className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play className="w-3.5 h-3.5" /> Start Scan
            </Button>
          </>
        );
      case 'scanner':
        return (
          <>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${
                syncError
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncError ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'
                }`}
              />
              {syncError ? 'Scanner Service: Offline' : 'Scanner Service: Online'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTerminalModal(true)}
              className="h-8 gap-1.5 text-xs"
            >
              <Terminal className="w-3.5 h-3.5" /> Terminal
            </Button>
          </>
        );
      case 'companies':
        return (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLogosModal(true)}
              className="h-8 gap-1.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Fetch Logos
            </Button>
            <Button
              size="sm"
              onClick={() => setShowCompanyModal(true)}
              className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Add Company
            </Button>
          </>
        );
      case 'jobs':
        return null;
      case 'sources':
        return (
          <>
            <Button
              size="sm"
              onClick={() => handleTriggerScan('platform', { platform: 'hiredoor', category: 'all', scanMode: 'incremental' })}
              className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Scrape HireDoor
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowScraperSettingsModal(true)}
              className="h-8 gap-1.5 text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Scraper Settings
            </Button>
          </>
        );
      case 'automation':
        return (
          <>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${
                data.settings?.autoScan
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  data.settings?.autoScan ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {data.settings?.autoScan ? 'Automation: Active' : 'Automation: Paused'}
            </span>
            <Button
              size="sm"
              onClick={async () => {
                await handleTriggerScan('auto-sync', {
                  postedWithin: data.settings?.defaultPostedWithin || '2d',
                  experienceLevel: data.settings?.defaultExperienceLevel || 'fresher',
                });
                setShowTerminalModal(true);
              }}
              className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play className="w-3.5 h-3.5" /> Run Manual Scan
            </Button>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <AdminShell
        mode="recruitment"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        title={meta.title}
        subtitle={meta.subtitle}
        breadcrumbs={meta.breadcrumbs}
        headerActions={renderHeaderActions()}
        searchValue={globalSearch}
        onSearchChange={setGlobalSearch}
        loading={loading || refreshing}
        onRefresh={() => loadAdmin({ fresh: true })}
        lastUpdated={lastUpdated}
        syncError={syncError}
      >
        {activeTab === 'dashboard' && (
          <>
            <RecruitmentOverviewTab
              stats={stats}
              analytics={analytics}
              scans={data.scans || []}
              activeScan={activeScan}
              onStartScan={() => handleTabChange('scanner')}
              onAddCompany={() => {
                handleTabChange('companies');
                setShowCompanyModal(true);
              }}
              onAddJob={() => {
                setJobsInitialSubTab('manual');
                handleTabChange('jobs');
              }}
            />
            <JobMatchingAdminCard refreshTick={refreshTick} />
          </>
        )}

        {activeTab === 'scanner' && (
          <GlobalScannerTab
            activeScan={activeScan}
            scans={data.scans || []}
            isOnline={!syncError}
            unresolvedErrorsCount={(data.errors || []).filter((e) => !e.resolved).length}
            retryingFailed={retryingFailed}
            onTriggerScan={handleTriggerScan}
            onDiscover={handleDiscover}
            onPauseScan={(id) => recruitmentService.pauseScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to pause scan'))}
            onResumeScan={(id) => recruitmentService.resumeScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to resume scan'))}
            onCancelScan={(id) => recruitmentService.cancelScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to cancel scan'))}
            onRetryFailed={handleRetryFailed}
            onOpenFullTerminal={() => setShowTerminalModal(true)}
            onViewAllHistory={() => handleTabChange('automation')}
          />
        )}

        {activeTab === 'companies' && (
          <CompaniesTab
            companiesList={companiesList}
            stats={stats}
            onAddCompany={() => setShowCompanyModal(true)}
            onEditCompany={(comp) => setEditingCompany(comp)}
            onToggleAutoSync={(comp) =>
              recruitmentService
                .updateAdminCompany(comp.companyId, { autoSync: !comp.autoSync })
                .then(() => {
                  toast.success(
                    `${comp.name} auto-sync ${!comp.autoSync ? 'enabled' : 'disabled'}`
                  );
                  loadAdmin();
                })
                .catch((err) => toast.error(err?.message || 'Failed to update company'))
            }
            onScanCompany={(comp) =>
              handleTriggerScan('company', { companyId: comp.companyId })
            }
            onOpenLogosModal={() => setShowLogosModal(true)}
            onBulkScan={(ids) =>
              handleTriggerScan('companies', { companyIds: ids })
            }
            onBulkAutoSync={async (ids, enabled) => {
              await Promise.all(
                ids.map((id) =>
                  recruitmentService.updateAdminCompany(id, { autoSync: enabled })
                )
              );
              toast.success(
                `${ids.length} companies auto-sync ${enabled ? 'enabled' : 'disabled'}`
              );
              loadAdmin();
            }}
          />
        )}

        {activeTab === 'jobs' && (
          <JobsManagementTab
            jobsList={jobsList}
            search={globalSearch}
            setSearch={setGlobalSearch}
            initialSubTab={jobsInitialSubTab}
            onCreateJob={async (payload) => {
              await recruitmentService.createAdminJob(payload);
              toast.success('Job published');
              loadAdmin();
            }}
            onUpdateJob={async (jobId, patch) => {
              await recruitmentService.updateAdminJob(jobId, patch);
              toast.success('Job updated');
              loadAdmin();
            }}
            onBulkParse={async (rawText) => {
              const res = await recruitmentService.bulkParseJobs(rawText);
              toast.info(`Published ${res.publishedCount} · Duplicates ${res.duplicateCount} · Skipped ${res.skipped || 0}`);
              loadAdmin();
              return res;
            }}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesTab
            sources={data.sources || []}
            stats={stats}
            scans={data.scans || []}
            offline={Boolean(data.offline)}
            errorMessage={data.errorMessage || ''}
            onToggleSource={(src) =>
              recruitmentService
                .toggleSource(src.id, !src.enabled)
                .then(() => {
                  toast.success(`${src.name} ${!src.enabled ? 'enabled' : 'disabled'}`);
                  loadAdmin();
                })
                .catch((err) => toast.error(err?.message || 'Failed to toggle source'))
            }
            onTestSource={(src) =>
              recruitmentService.testSource(src.id).then((r) => {
                if (r?.ok) {
                  toast.success(`${src.name}: ${r.fetchedCount} jobs (${r.latencyMs}ms)`);
                } else {
                  toast.error(`${src.name}: ${r?.error || 'Failed'}`);
                }
              })
            }
            onScanAll={() => handleTriggerScan('all')}
            onScanSource={(src) => {
              if (src.category === 'ATS Provider') return handleTriggerScan('ats', { atsProvider: src.id });
              return handleTriggerScan('platform', { platform: src.id });
            }}
            onConfigure={() => setShowScraperSettingsModal(true)}
            onRefresh={loadAdmin}
          />
        )}

        {activeTab === 'automation' && (
          <AutomationLogsTab
            settings={data.settings}
            stats={stats}
            scans={data.scans || []}
            errors={data.errors || []}
            autoSyncCount={autoSyncCount}
            totalCompaniesCount={companiesList.length}
            onSaveSettings={async (nextSettings) => {
              try {
                await recruitmentService.updateAdminSettings(nextSettings);
                toast.success('Daily cron schedule saved');
                loadAdmin();
              } catch (err) {
                toast.error(err?.message || 'Failed to save daily cron schedule');
              }
            }}
            onRunManualScan={async (filters) => {
              await handleTriggerScan('auto-sync', filters);
              setShowTerminalModal(true);
            }}
            onRetryFailed={handleRetryFailed}
            onOpenTerminal={() => setShowTerminalModal(true)}
          />
        )}

        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {usersList.filter((u) => u.lastSignInTime && (Date.now() - new Date(u.lastSignInTime).getTime()) < 3600000).length} Online Now
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {filteredUsers.length} users
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users..."
                    className="h-9 pl-8 w-56 text-xs"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs"
                >
                  <option value="all">All Roles</option>
                  <option value="student">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#24324E] text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Joined</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#24324E]">
                    {filteredUsers.map((u, idx) => {
                      const isOnline = Boolean(u.lastSignInTime && (Date.now() - new Date(u.lastSignInTime).getTime()) < 900000);
                      const joinedDate = u.creationTime
                        ? new Date(u.creationTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '—';
                      return (
                        <tr key={u.uid || u.email || idx} className="hover:bg-slate-50/70 dark:hover:bg-[#1A233A]/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="relative shrink-0">
                                <CompanyAvatar name={u.displayName || u.email || u.uid} logoUrl={u.photoURL} size="sm" />
                                {isOnline && (
                                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#11182B] absolute -bottom-0.5 -right-0.5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC] inline-flex items-center gap-1.5">
                                  <span className="truncate">{u.displayName || u.email?.split('@')[0] || u.uid}</span>
                                  {u.role === 'admin' && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">{u.email || u.uid}</p>
                                <p className={`text-[10px] ${isOnline ? 'text-emerald-500 font-medium' : 'text-slate-400'}`}>
                                  {isOnline ? 'Online' : u.lastSignInTime ? `Active: ${new Date(u.lastSignInTime).toLocaleDateString()}` : 'Offline'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={u.role === 'admin' ? 'admin' : 'student'}
                              onChange={(e) => {
                                const nextRole = e.target.value;
                                recruitmentService.updateAdminUser(u.uid, { role: nextRole })
                                  .then(() => {
                                    toast.success(nextRole === 'admin' ? 'User promoted to Admin' : 'Role set to User');
                                    loadAdmin();
                                  })
                                  .catch((err) => toast.error(err?.message || 'Failed to update user role'));
                              }}
                              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#24324E] bg-slate-50 dark:bg-[#151E35] text-xs font-medium"
                            >
                              <option value="student">User</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                u.status === 'disabled'
                                  ? 'bg-rose-500/10 text-rose-500 border-rose-500/30'
                                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                              }`}
                            >
                              {u.status === 'disabled' ? 'Disabled' : 'Active'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{joinedDate}</td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={u.role === 'admin' && u.status !== 'disabled'}
                              title={
                                u.role === 'admin' && u.status !== 'disabled'
                                  ? 'Admin accounts cannot be disabled'
                                  : u.status === 'disabled'
                                    ? 'Enable user'
                                    : 'Disable user'
                              }
                              className="h-7 w-7 p-0 text-rose-500 hover:bg-rose-500/10 border-rose-500/30"
                              onClick={() => recruitmentService.updateAdminUser(u.uid, { disabled: u.status !== 'disabled' }).then(loadAdmin).catch((err) => toast.error(err?.message || 'Failed to update user status'))}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'pricing' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-blue-500" /> Package Pricing Settings
              </h3>
              <div className="space-y-1">
                <label className="text-xs font-medium">Original Price (₹)</label>
                <Input
                  type="number"
                  min="0"
                  value={pricingForm.originalPrice}
                  onChange={(e) => setPricingForm({ ...pricingForm, originalPrice: e.target.value })}
                />
                <p className="text-[11px] text-slate-500">Shown struck out (e.g. ₹299) to display value discount.</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Actual Selling Price (₹)</label>
                <Input
                  type="number"
                  min="0"
                  value={pricingForm.sellingPrice}
                  onChange={(e) => setPricingForm({ ...pricingForm, sellingPrice: e.target.value })}
                />
                <p className="text-[11px] text-slate-500">The base checkout price that users pay before coupons.</p>
              </div>
              <Button
                size="sm"
                onClick={async () => {
                  await recruitmentService.updateAdminPricing({
                    originalPrice: Number(pricingForm.originalPrice),
                    sellingPrice: Number(pricingForm.sellingPrice),
                  });
                  toast.success('Pricing updated');
                  loadAdmin();
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Pricing
              </Button>
            </Card>

            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-400" /> Create Discount Coupon
              </h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await recruitmentService.createAdminCoupon(newCoupon);
                    toast.success(`Coupon ${newCoupon.code.toUpperCase()} created`);
                    setNewCoupon({ code: '', discountPercent: 10, expiresAt: '' });
                    loadAdmin();
                  } catch (err) {
                    toast.error(err?.message || 'Failed to create coupon');
                  }
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-xs font-medium">Coupon Code</label>
                  <Input
                    required
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    placeholder="LUNCH10"
                  />
                  <p className="text-[11px] text-slate-500">Unique alphanumeric string (e.g. PROMO20).</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Discount Percent (%)</label>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={newCoupon.discountPercent}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountPercent: Number(e.target.value) })}
                  />
                  <p className="text-[11px] text-slate-500">Percentage value subtracted from the actual price.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Expiry Date (Optional)</label>
                  <Input
                    type="date"
                    value={newCoupon.expiresAt}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
                  />
                </div>
                <Button type="submit" size="sm" className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                  <Percent className="w-3.5 h-3.5" /> Create Coupon
                </Button>
              </form>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-500" /> Active Coupon Campaigns
              </h3>
              {couponsList.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No active coupons yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {couponsList.map((c) => (
                    <div
                      key={c.code}
                      className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold tracking-wide flex items-center gap-2">
                          <span>{c.code}</span>
                          <span className="text-emerald-500 font-semibold">{c.discountPercent}% Off</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {c.expiresAt ? `Expires ${new Date(c.expiresAt).toLocaleDateString()}` : 'Never expires'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => recruitmentService.deleteAdminCoupon(c.code).then(() => { toast.success(`Deleted ${c.code}`); loadAdmin(); })}
                        className="h-7 w-7 p-0 text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </AdminShell>

      <AutoFindLogosModal
        isOpen={showLogosModal}
        onClose={() => setShowLogosModal(false)}
        onStart={async (opts) => {
          setShowLogosModal(false);
          try {
            const scan = await recruitmentService.autoFindLogos(opts);
            setActiveScan(scan);
            setShowTerminalModal(true);
          } catch {
            toast.error('Failed to start Auto-Find Logos');
          }
        }}
      />

      <LiveTerminalModal
        isOpen={showTerminalModal}
        scan={activeScan}
        onClose={() => setShowTerminalModal(false)}
        onPause={(id) => recruitmentService.pauseScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to pause scan'))}
        onResume={(id) => recruitmentService.resumeScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to resume scan'))}
        onCancel={(id) => recruitmentService.cancelScan(id).then(setActiveScan).catch((err) => toast.error(err?.message || 'Failed to stop scan'))}
      />

      <ScraperSettingsModal
        isOpen={showScraperSettingsModal}
        onClose={() => setShowScraperSettingsModal(false)}
      />

      <DailyCronSettingsModal
        isOpen={showCronSettingsModal}
        settings={data.settings}
        autoSyncCount={autoSyncCount}
        onClose={() => setShowCronSettingsModal(false)}
        onSaved={loadAdmin}
        onRunNow={async (filters) => {
          setShowCronSettingsModal(false);
          await handleTriggerScan('auto-sync', filters);
          setShowTerminalModal(true);
        }}
      />

      {(showCompanyModal || editingCompany) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCompany ? `Edit ${editingCompany.name}` : 'Add Company'}
        >
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold flex items-center gap-2">
                {editingCompany ? <Edit3 className="w-4 h-4 text-blue-500" /> : <Plus className="w-4 h-4 text-indigo-500" />}
                {editingCompany ? `Edit ${editingCompany.name}` : 'Add Company'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCompanyModal(false);
                  setEditingCompany(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  if (editingCompany) {
                    await recruitmentService.updateAdminCompany(editingCompany.companyId, editingCompany);
                    toast.success('Company updated');
                  } else {
                    await recruitmentService.createAdminCompany(newCompany);
                    toast.success('Company added');
                    setNewCompany({ name: '', domain: '', country: 'India', industry: 'Technology', atsProvider: 'greenhouse', atsIdentifier: '', careerUrl: '' });
                  }
                  setShowCompanyModal(false);
                  setEditingCompany(null);
                  loadAdmin();
                } catch {
                  toast.error('Company operation failed');
                }
              }}
              className="space-y-3"
            >
              <Input required value={editingCompany ? editingCompany.name : newCompany.name} onChange={(e) => editingCompany ? setEditingCompany({ ...editingCompany, name: e.target.value }) : setNewCompany({ ...newCompany, name: e.target.value })} placeholder="Company Name" />
              <Input required value={editingCompany ? editingCompany.domain : newCompany.domain} onChange={(e) => editingCompany ? setEditingCompany({ ...editingCompany, domain: e.target.value }) : setNewCompany({ ...newCompany, domain: e.target.value })} placeholder="Domain (e.g. stripe.com)" />
              <Input value={editingCompany ? editingCompany.country : newCompany.country} onChange={(e) => editingCompany ? setEditingCompany({ ...editingCompany, country: e.target.value }) : setNewCompany({ ...newCompany, country: e.target.value })} placeholder="Country" />
              <Input value={editingCompany ? editingCompany.atsIdentifier : newCompany.atsIdentifier} onChange={(e) => editingCompany ? setEditingCompany({ ...editingCompany, atsIdentifier: e.target.value }) : setNewCompany({ ...newCompany, atsIdentifier: e.target.value })} placeholder="ATS Identifier / Slug" />
              <Input value={editingCompany ? editingCompany.careerUrl : newCompany.careerUrl} onChange={(e) => editingCompany ? setEditingCompany({ ...editingCompany, careerUrl: e.target.value }) : setNewCompany({ ...newCompany, careerUrl: e.target.value })} placeholder="Career URL" />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowCompanyModal(false);
                    setEditingCompany(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {editingCompany ? 'Save Changes' : 'Add & Fetch Logo'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
