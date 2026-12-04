import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Briefcase,
  Building2,
  Radar,
  Plug,
  Users,
  History,
  RefreshCw,
  Plus,
  Play,
  RotateCcw,
  CheckCircle2,
  Archive,
  Eye,
  EyeOff,
  Edit3,
  Sun,
  Moon,
  ArrowLeft,
  Menu,
  X,
  Search,
  Sparkles,
  Zap,
  Terminal,
  Clock,
  Crown,
  Tag,
  Trash2,
  KeyRound,
  ListChecks,
  Save,
  Percent,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { CompanyAvatar } from '../../components/recruitment/CompanyAvatar';
import { AlphabetDirectory } from '../../components/recruitment/AlphabetDirectory';
import { LiveTerminalModal } from '../../components/recruitment/LiveTerminalModal';
import { AutoFindLogosModal } from '../../components/recruitment/AutoFindLogosModal';
import { ScraperSettingsModal } from '../../components/recruitment/ScraperSettingsModal';
import { DailyCronSettingsModal } from '../../components/recruitment/DailyCronSettingsModal';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scanner', label: 'Global Scanner', icon: Radar },
  { id: 'companies', label: 'Companies (A–Z)', icon: Building2 },
  { id: 'jobs', label: 'Job Management', icon: Briefcase },
  { id: 'sources', label: 'Sources & ATS', icon: Plug },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'pricing', label: 'Pricing & Coupons', icon: Tag },
  { id: 'automation', label: 'Automation & Logs', icon: History },
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function RecruitmentAdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [loading, setLoading] = useState(true);

  const [data, setData] = useState({
    stats: {},
    sources: [],
    scans: [],
    errors: [],
    settings: { autoScan: false, cron: '0 3 * * *', timezone: 'Asia/Kolkata', maxConcurrency: 5, maxRetries: 3, timeoutMs: 30000 },
  });
  const [analytics, setAnalytics] = useState(null);
  const [jobsList, setJobsList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [activeScan, setActiveScan] = useState(null);

  // Filters & Edit states
  const [compAlphabet, setCompAlphabet] = useState('All');
  const [compSearch, setCompSearch] = useState('');
  const [compRoleFilter, setCompRoleFilter] = useState('all');
  const [compAutoSyncFilter, setCompAutoSyncFilter] = useState('all');
  const [compSort, setCompSort] = useState('most_open');
  const [editingCompany, setEditingCompany] = useState(null);
  const [showLogosModal, setShowLogosModal] = useState(false);
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [showScraperSettingsModal, setShowScraperSettingsModal] = useState(false);
  const [showCronSettingsModal, setShowCronSettingsModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState(() => new Set());

  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('all');
  const [editingJob, setEditingJob] = useState(null);
  const [jobsSubTab, setJobsSubTab] = useState('bulk');
  const [bulkText, setBulkText] = useState('');
  const [bulkApplyText, setBulkApplyText] = useState('');
  const [bulkParsing, setBulkParsing] = useState(false);

  const [pricingForm, setPricingForm] = useState({ originalPrice: 299, sellingPrice: 59 });
  const [couponsList, setCouponsList] = useState([]);
  const [newCoupon, setNewCoupon] = useState({ code: '', discountPercent: 10, expiresAt: '' });

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  // Scanner controls
  const [scanLetter, setScanLetter] = useState('A');
  const [scanCompanyId, setScanCompanyId] = useState('');
  const [scanCountry, setScanCountry] = useState('India');
  const [scanAts, setScanAts] = useState('greenhouse');
  const [scanPlatform, setScanPlatform] = useState('remotive');
  const [discoverSource, setDiscoverSource] = useState('ycombinator');

  // Add Forms
  const [newJob, setNewJob] = useState({
    companyId: '', companyName: '', companyLogoUrl: '', title: '', category: 'engineering', location: 'Remote', workMode: 'remote', employmentType: 'full-time', experienceLevel: 'fresher', salary: '', eligibleBatch: '', skills: '', applyUrl: '', applyEmail: '', contactPhone: '', applicationDeadline: '', description: '',
  });
  const [newCompany, setNewCompany] = useState({
    name: '', domain: '', country: 'India', industry: 'Technology', atsProvider: 'greenhouse', atsIdentifier: '', careerUrl: '',
  });

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    const [ov, jobsRes, compRes, anRes, usrRes, pricingRes] = await Promise.all([
      recruitmentService.getAdminOverview(),
      recruitmentService.getJobs({ limit: 60, includeAllStatuses: true }),
      recruitmentService.getCompanies({ limit: 60 }),
      recruitmentService.getAdminAnalytics(),
      recruitmentService.getAdminUsers(),
      recruitmentService.getAdminPricing(),
    ]);
    setData(ov);
    setJobsList(jobsRes.items || []);
    setCompaniesList(compRes.items || []);
    setAnalytics(anRes);
    setUsersList(usrRes || []);
    if (pricingRes) {
      setPricingForm({
        originalPrice: pricingRes.originalPrice ?? 299,
        sellingPrice: pricingRes.sellingPrice ?? 59,
      });
      setCouponsList(pricingRes.coupons || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  useEffect(() => {
    if (!activeScan?.scanId || ['completed', 'failed', 'cancelled'].includes(activeScan.status)) return undefined;
    const timer = setInterval(async () => {
      try {
        const updated = await recruitmentService.getScanProgress(activeScan.scanId);
        if (updated) {
          setActiveScan(updated);
          if (['completed', 'failed', 'cancelled'].includes(updated.status)) loadAdmin();
        }
      } catch {
        // ignore transient poll error
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeScan, loadAdmin]);

  const handleTriggerScan = async (mode, extra = {}) => {
    try {
      const res = await recruitmentService.triggerScan({ mode, ...extra });
      setActiveScan(res);
      toast.success(`Scan active (${mode})`);
      loadAdmin();
    } catch (err) {
      toast.error(err?.message || 'Failed to start scan');
    }
  };

  const handleDiscover = async () => {
    try {
      const res = await recruitmentService.discoverCompanies({ source: discoverSource, alphabet: scanLetter, country: scanCountry, limit: 20 });
      toast.success(`Discovered ${res?.discoveredCount || 0} companies`);
      loadAdmin();
    } catch (err) {
      toast.error(err?.message || 'Discovery failed');
    }
  };

  const filteredCompanies = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    const list = companiesList.filter((c) => {
      if (compAlphabet !== 'All' && c.alphabet !== compAlphabet) return false;
      if (compRoleFilter === 'with_roles' && Number(c.activeJobs || 0) <= 0) return false;
      if (compAutoSyncFilter === 'enabled' && !c.autoSync) return false;
      if (compAutoSyncFilter === 'off' && c.autoSync) return false;
      if (q && !`${c.name} ${c.domain} ${c.atsIdentifier}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (compSort === 'most_open') {
      list.sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0));
    } else if (compSort === 'recent') {
      list.sort((a, b) => new Date(b.lastScannedAt || b.firstDiscoveredAt || 0) - new Date(a.lastScannedAt || a.firstDiscoveredAt || 0));
    } else {
      list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }
    return list;
  }, [companiesList, compAlphabet, compSearch, compRoleFilter, compAutoSyncFilter, compSort]);

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return jobsList.filter((j) => {
      if (jobStatusFilter !== 'all' && j.status !== jobStatusFilter) return false;
      if (q && !`${j.title} ${j.companyName} ${j.location}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [jobsList, jobSearch, jobStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (q && !`${u.email} ${u.displayName} ${u.uid}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [usersList, userSearch, userRoleFilter]);

  const stats = data.stats || {};
  const kpis = [
    { label: 'Total Companies', value: stats.totalCompanies || 0 },
    { label: 'Active Companies', value: stats.activeCompanies || 0 },
    { label: 'Total Jobs', value: stats.totalJobs || 0 },
    { label: 'Active Jobs', value: stats.activeJobs || 0 },
    { label: 'Expired / Closed', value: stats.expiredJobs || 0 },
    { label: 'New Jobs Today', value: stats.newJobsToday || 0 },
    { label: 'New Companies Today', value: stats.newCompaniesToday || 0 },
    { label: 'Successful Scans', value: stats.successfulScans || 0 },
    { label: 'Duplicates Skipped', value: stats.duplicateJobs || 0 },
    { label: 'Failed Scans', value: stats.failedScans || 0 },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0D1322] text-slate-900 dark:text-[#F4F6FC]">
      {/* Compact Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white dark:bg-[#161E32] border-r border-slate-200 dark:border-[#34435E] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-200 dark:border-[#34435E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-[#748BFF]" />
            <div>
              <p className="text-sm font-bold leading-tight">Recruitment Admin</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">SkillVerse AI Control</p>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white dark:bg-[#5064F5] dark:text-[#F4F6FC]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B243C]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-[#34435E] space-y-2">
          <Link to="/admin" className="block">
            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
              <LayoutDashboard className="w-3.5 h-3.5" /> Project Admin
            </Button>
          </Link>
          <Link to="/app/recruitment" className="block">
            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
              <ArrowLeft className="w-3.5 h-3.5" /> Student Portal
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white/90 dark:bg-[#161E32]/90 backdrop-blur border-b border-slate-200 dark:border-[#34435E] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-[#34435E]">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-bold truncate">
              {ADMIN_NAV.find((n) => n.id === activeTab)?.label || 'Recruitment Admin'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleTheme} aria-label="Toggle theme" className="h-8 w-8 p-0">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={loadAdmin} className="h-8 gap-1.5 text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {activeScan && (
            <Card variant="glow" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  Scan <strong>{activeScan.scanId}</strong> ({activeScan.mode}):{' '}
                  <Badge variant="outline" className="uppercase text-[10px]">{activeScan.status}</Badge>{' '}
                  — {activeScan.processed || 0}/{activeScan.total || 0} processed, +{activeScan.inserted || 0} new, {activeScan.duplicates || 0} dup, {activeScan.failed || 0} err
                </span>
              </div>
              {(activeScan.status === 'running' || activeScan.status === 'paused') && (
                <div className="flex items-center gap-2 shrink-0">
                  {activeScan.status === 'running' ? (
                    <Button size="sm" variant="outline" onClick={() => recruitmentService.pauseScan(activeScan.scanId).then(setActiveScan)}>Pause</Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => recruitmentService.resumeScan(activeScan.scanId).then(setActiveScan)}>Resume</Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => recruitmentService.cancelScan(activeScan.scanId).then(setActiveScan)}>Cancel</Button>
                </div>
              )}
            </Card>
          )}

          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-wrap justify-end gap-2">
                <a href="/api/v1/recruitment/admin/export?format=csv" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline">Export CSV</Button>
                </a>
                <a href="/api/v1/recruitment/admin/export?format=json" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline">Export JSON</Button>
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {kpis.map((k) => (
                  <Card key={k.label} className="p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{k.label}</p>
                    <p className="text-2xl font-bold mt-1">{Number(k.value).toLocaleString()}</p>
                  </Card>
                ))}
              </div>
              {analytics && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-4 space-y-1.5 text-xs">
                    <h4 className="text-sm font-semibold">Growth &amp; Fresher Roles</h4>
                    <p>Last 24h: <strong>{analytics.growth?.jobsLast24h || 0}</strong> • 7d: <strong>{analytics.growth?.jobsLast7d || 0}</strong> • 30d: <strong>{analytics.growth?.jobsLast30d || 0}</strong></p>
                    <p>Fresher: <strong>{analytics.fresherAndInternship?.fresherCount || 0}</strong> • Internships: <strong>{analytics.fresherAndInternship?.internshipCount || 0}</strong></p>
                  </Card>
                  <Card className="p-4 space-y-1.5 text-xs">
                    <h4 className="text-sm font-semibold">Trending Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(analytics.trendingSkills || []).slice(0, 8).map((s) => (
                        <Badge key={s.skill} variant="secondary" className="text-[11px]">{s.skill} ({s.count})</Badge>
                      ))}
                    </div>
                  </Card>
                  <Card className="p-4 space-y-1.5 text-xs">
                    <h4 className="text-sm font-semibold">API &amp; Firestore Usage</h4>
                    <p>API Calls: <strong>{analytics.totalApiCalls || 0}</strong> • Est. Cost: <strong>${analytics.firestoreEstimate?.estimatedCostUsd || 0}</strong></p>
                    <p>Reads/Writes: <strong>{analytics.firestoreEstimate?.estimatedReads || 0}</strong> / <strong>{analytics.firestoreEstimate?.estimatedWrites || 0}</strong></p>
                  </Card>
                </div>
              )}
            </div>
          )}

          {/* 2. GLOBAL SCANNER */}
          {activeTab === 'scanner' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">Job Scanner Controls</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Trigger targeted ATS or platform scrapes with live terminal progress.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setShowTerminalModal(true)} className="gap-1.5 text-xs whitespace-nowrap shrink-0">
                    <Terminal className="w-3.5 h-3.5" /> Live Terminal
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={async () => { await handleTriggerScan('all'); setShowTerminalModal(true); }}
                    className="gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" /> Scan All Companies
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => { await handleTriggerScan('fresher-global'); setShowTerminalModal(true); }}
                    className="gap-1.5 whitespace-nowrap bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Zap className="w-3.5 h-3.5" /> 0–1 Yrs Global Scrape
                  </Button>
                  <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('a-z'); setShowTerminalModal(true); }} className="whitespace-nowrap">
                    Scan A–Z
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => recruitmentService.retryFailedScans().then(() => { toast.success('Retried failed scans'); loadAdmin(); })} className="whitespace-nowrap">
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry Failed
                  </Button>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <select value={scanLetter} onChange={(e) => setScanLetter(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                        {LETTERS.map((l) => <option key={l} value={l}>{l}</option>)}
                        <option value="#">#</option>
                      </select>
                      <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('letter', { alphabet: scanLetter }); setShowTerminalModal(true); }} className="flex-1 whitespace-nowrap">
                        Scan Letter {scanLetter}
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input value={scanCompanyId} onChange={(e) => setScanCompanyId(e.target.value)} placeholder="Company slug (e.g. stripe)" className="h-9 text-xs flex-1 min-w-0" />
                      <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('company', { companyId: scanCompanyId }); setShowTerminalModal(true); }} className="whitespace-nowrap shrink-0">
                        Scan Company
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <Input value={scanCountry} onChange={(e) => setScanCountry(e.target.value)} placeholder="Country (e.g. India)" className="h-9 text-xs flex-1 min-w-0" />
                      <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('country', { country: scanCountry }); setShowTerminalModal(true); }} className="whitespace-nowrap shrink-0">
                        Scan Country
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <select value={scanAts} onChange={(e) => setScanAts(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs flex-1 min-w-0">
                        <option value="greenhouse">Greenhouse</option>
                        <option value="lever">Lever (Global &amp; EU)</option>
                        <option value="ashby">Ashby</option>
                        <option value="workable">Workable</option>
                        <option value="smartrecruiters">SmartRecruiters</option>
                        <option value="workday">Workday</option>
                      </select>
                      <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('ats', { atsProvider: scanAts }); setShowTerminalModal(true); }} className="whitespace-nowrap shrink-0">
                        Scan ATS
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select value={scanPlatform} onChange={(e) => setScanPlatform(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs flex-1 min-w-0">
                      <option value="remotive">Remotive</option>
                      <option value="remoteok">Remote OK</option>
                      <option value="arbeitnow">Arbeitnow</option>
                      <option value="himalayas">Himalayas</option>
                      <option value="jobicy">Jobicy</option>
                      <option value="adzuna">Adzuna (Key)</option>
                      <option value="usajobs">USAJobs (Key)</option>
                    </select>
                    <Button size="sm" variant="outline" onClick={async () => { await handleTriggerScan('platform', { platform: scanPlatform }); setShowTerminalModal(true); }} className="whitespace-nowrap shrink-0">
                      Scan Platform
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div>
                  <h3 className="text-base font-semibold">Global Company Discovery</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Discover new companies worldwide with domain verification, ATS board probing (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Workday), and automatic branding.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Registry Source</label>
                    <select value={discoverSource} onChange={(e) => setDiscoverSource(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                      <option value="ycombinator">Y Combinator (Public)</option>
                      <option value="wikidata">Wikidata (Public)</option>
                      <option value="gleif">GLEIF (Public)</option>
                      <option value="companies_house">Companies House (Key)</option>
                      <option value="opencorporates">OpenCorporates (Key)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Target Country</label>
                    <Input value={scanCountry} onChange={(e) => setScanCountry(e.target.value)} placeholder="e.g. India, US, Global" className="h-9 text-xs" />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-slate-500">Filter letter: <strong>{scanLetter}</strong></span>
                  <Button size="sm" onClick={handleDiscover} className="gap-1.5 whitespace-nowrap">
                    <Radar className="w-3.5 h-3.5" /> Discover Companies
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {/* 3. COMPANY MANAGEMENT (Reference: Companies & ATS Job Boards) */}
          {activeTab === 'companies' && (
            <div className="space-y-5">
              {/* Header + Reference Action Pills */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                    Companies &amp; ATS Job Boards
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Directory of companies across Greenhouse, Ashby, Lever, Workday, Workable, and SmartRecruiters with live sync &amp; daily scheduler.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => setShowLogosModal(true)}
                    className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white gap-1.5 text-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Auto-Find Logos (WebP)
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await handleTriggerScan('fresher-global');
                      setShowTerminalModal(true);
                    }}
                    className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white gap-1.5 text-xs"
                  >
                    <Zap className="w-3.5 h-3.5" /> 0–1 Yrs Global Scrape
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowTerminalModal(true)}
                    className="rounded-lg gap-1.5 text-xs"
                  >
                    <Terminal className="w-3.5 h-3.5" /> Live Terminal
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowCronSettingsModal(true)}
                    className="rounded-lg gap-1.5 text-xs"
                  >
                    <Clock className="w-3.5 h-3.5" /> Daily Auto-Sync
                  </Button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Directory Companies</p>
                    <p className="text-xl font-bold">{companiesList.length.toLocaleString()}</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">With Open Roles</p>
                    <p className="text-xl font-bold text-emerald-500">{companiesList.filter((c) => Number(c.activeJobs || 0) > 0).length.toLocaleString()}</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Daily Auto-Sync</p>
                    <p className="text-xl font-bold text-violet-500">{companiesList.filter((c) => c.autoSync).length} Active</p>
                  </div>
                </Card>
                <Card className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Active Jobs in DB</p>
                    <p className="text-xl font-bold text-amber-500">{Number(stats.activeJobs || 0).toLocaleString()}</p>
                  </div>
                </Card>
              </div>

              {/* Filter + Alphabet Bar */}
              <Card className="p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input value={compSearch} onChange={(e) => setCompSearch(e.target.value)} placeholder="Search company or slug..." className="h-9 pl-8 text-xs" />
                  </div>
                  <select value={compRoleFilter} onChange={(e) => setCompRoleFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                    <option value="all">Roles: All Companies</option>
                    <option value="with_roles">Roles: With Open Roles</option>
                  </select>
                  <select value={compAutoSyncFilter} onChange={(e) => setCompAutoSyncFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                    <option value="all">Auto-Sync: All</option>
                    <option value="enabled">Auto-Sync: Enabled</option>
                    <option value="off">Auto-Sync: Off</option>
                  </select>
                  <select value={compSort} onChange={(e) => setCompSort(e.target.value)} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                    <option value="most_open">Sort: Most Open Roles</option>
                    <option value="alpha">Sort: Alphabetical</option>
                    <option value="recent">Sort: Recently Scanned</option>
                  </select>
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingCompany(null);
                      setShowCompanyModal(true);
                    }}
                    className="h-9 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Company
                  </Button>
                </div>
                <AlphabetDirectory selected={compAlphabet} onSelect={setCompAlphabet} />
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-[#34435E] text-left text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider">
                        <th className="py-3 pl-4 pr-2 w-8">
                          <input
                            type="checkbox"
                            checked={filteredCompanies.length > 0 && filteredCompanies.every((c) => selectedCompanyIds.has(c.companyId))}
                            onChange={() => {
                              const allChecked = filteredCompanies.length > 0 && filteredCompanies.every((c) => selectedCompanyIds.has(c.companyId));
                              setSelectedCompanyIds(allChecked ? new Set() : new Set(filteredCompanies.map((c) => c.companyId)));
                            }}
                            aria-label="Select all companies"
                            className="rounded border-slate-300 dark:border-slate-600"
                          />
                        </th>
                        <th className="py-3 pr-3">Company</th>
                        <th className="py-3 pr-3">ATS Platform</th>
                        <th className="py-3 pr-3">Open Roles</th>
                        <th className="py-3 pr-3">Synced in DB</th>
                        <th className="py-3 pr-3">Auto-Sync</th>
                        <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#26324B]">
                      {filteredCompanies.map((c) => (
                        <tr key={c.companyId} className="hover:bg-slate-50/70 dark:hover:bg-[#1A233A]/50">
                          <td className="py-3 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedCompanyIds.has(c.companyId)}
                              onChange={() => {
                                setSelectedCompanyIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(c.companyId)) next.delete(c.companyId);
                                  else next.add(c.companyId);
                                  return next;
                                });
                              }}
                              aria-label={`Select ${c.name}`}
                              className="rounded border-slate-300 dark:border-slate-600"
                            />
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-3">
                              <CompanyAvatar name={c.name} logoUrl={c.logoUrl} primaryColor={c.primaryColor} size="sm" />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-[#F4F6FC] truncate max-w-[260px]">{c.name}</p>
                                <p className="text-[11px] text-slate-500 truncate max-w-[260px]">
                                  slug: {c.companyId}{c.atsIdentifier ? ` · token: ${c.atsIdentifier}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <Badge variant="outline" className="text-[10px] capitalize">{c.atsProvider || 'custom'}</Badge>
                          </td>
                          <td className="py-3 pr-3">
                            <Badge className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30">
                              {Number(c.activeJobs || 0)} roles
                            </Badge>
                          </td>
                          <td className="py-3 pr-3">
                            <Badge className="text-[10px] bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30">
                              {Number(c.totalJobs || 0)} in DB
                            </Badge>
                          </td>
                          <td className="py-3 pr-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await recruitmentService.updateAdminCompany(c.companyId, { autoSync: !c.autoSync });
                                loadAdmin();
                              }}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                                c.autoSync
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-100 dark:bg-[#1B243C] text-slate-500 border-slate-200 dark:border-[#34435E]'
                              }`}
                            >
                              {c.autoSync ? 'On' : 'Off'}
                            </button>
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right space-x-1 whitespace-nowrap">
                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" onClick={() => { setEditingCompany(c); setShowCompanyModal(true); }}>Edit</Button>
                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" onClick={async () => { await handleTriggerScan('company', { companyId: c.companyId }); setShowTerminalModal(true); }}>Scan</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* 4. JOBS MANAGEMENT (AI Bulk Parser, Manual Form, Manage Jobs, Companies) */}
          {activeTab === 'jobs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-[#F4F6FC]">Jobs Management</h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Post and manage job listings — Multi-page scraper, WhatsApp sharing &amp; settings
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowScraperSettingsModal(true)}
                  className="gap-1.5 text-xs"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-500" /> Scraper &amp; AI Settings
                </Button>
              </div>

              {/* Sub-tabs */}
              <div className="p-1.5 rounded-xl bg-white dark:bg-[#161E32] border border-slate-200 dark:border-[#34435E] flex flex-wrap gap-1">
                {[
                  { id: 'bulk', label: 'AI Bulk Parser', icon: Sparkles },
                  { id: 'manual', label: 'Manual Form', icon: Edit3 },
                  { id: 'manage', label: 'Manage Jobs', icon: ListChecks },
                  { id: 'companies', label: 'Companies', icon: Building2 },
                ].map((st) => {
                  const Icon = st.icon;
                  const active = jobsSubTab === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        if (st.id === 'companies') setActiveTab('companies');
                        else setJobsSubTab(st.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-[#1F2A44] dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {st.label}
                    </button>
                  );
                })}
              </div>

              {jobsSubTab === 'bulk' && (
                <Card className="p-5 space-y-4">
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" /> AI Bulk Job Parser
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Copy the entire job listing page (or multiple job blocks separated by blank lines) and paste it below. The parser extracts and deduplicates all jobs automatically.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Job Listings Text <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={9}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={`Paste raw job listings here. Example:\n\nCubiktech\nAI Software Engineering Intern\n5h ago\nInternship · Remote · Batches 2026-2028\n₹25,000-30,000/month\n\nIBM\nResearch Software Intern\nRemote · Full-time`}
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#0D1322] font-mono text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-[11px] text-slate-500">{bulkText.length} characters pasted</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Apply Links / Emails (optional — paste the &ldquo;How to apply&rdquo; section)
                    </label>
                    <textarea
                      rows={4}
                      value={bulkApplyText}
                      onChange={(e) => setBulkApplyText(e.target.value)}
                      placeholder={`Mail to hiring@cubiktech.com\nhttps://lseg.wd3.myworkdayjobs.com/...`}
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#0D1322] font-mono text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      disabled={bulkParsing || !bulkText.trim()}
                      onClick={async () => {
                        setBulkParsing(true);
                        try {
                          const res = await recruitmentService.bulkParseJobs({
                            rawText: bulkText,
                            applyLinksText: bulkApplyText,
                            autoPublish: true,
                          });
                          toast.success(`Parsed ${res?.parsedCount || 0} jobs · Published ${res?.publishedCount || 0} (${res?.duplicateCount || 0} duplicates skipped)`);
                          setBulkText('');
                          setBulkApplyText('');
                          loadAdmin();
                        } catch (err) {
                          toast.error(err?.message || 'Bulk parse failed');
                        } finally {
                          setBulkParsing(false);
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {bulkParsing ? 'Parsing & Publishing...' : 'Extract & Publish Jobs'}
                    </Button>
                  </div>
                </Card>
              )}

              {jobsSubTab === 'manual' && (
                <Card className="p-5 space-y-4">
                  <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-blue-500" />
                    {editingJob ? 'Edit Job Listing' : 'Post Job Manually'}
                  </h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        if (editingJob) {
                          await recruitmentService.updateAdminJob(editingJob.jobId, {
                            title: editingJob.title,
                            location: editingJob.location,
                            status: editingJob.status,
                          });
                          toast.success('Job updated');
                          setEditingJob(null);
                        } else {
                          const slug = (newJob.companyId || newJob.companyName || 'company')
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-|-$/g, '');
                          await recruitmentService.createAdminJob({
                            companyId: slug,
                            companyName: newJob.companyName || newJob.companyId,
                            title: newJob.title,
                            category: newJob.category,
                            employmentType: newJob.employmentType,
                            workMode: newJob.workMode,
                            location: newJob.location || 'Remote',
                            experienceLevel: newJob.experienceLevel,
                            eligibleBatches: newJob.eligibleBatch ? newJob.eligibleBatch.split(',').map((s) => s.trim()).filter(Boolean) : [],
                            skills: newJob.skills ? newJob.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
                            applyUrl: newJob.applyUrl || (newJob.applyEmail ? `mailto:${newJob.applyEmail}` : 'https://skillverse.ai'),
                            applicationDeadline: newJob.applicationDeadline || undefined,
                            description: newJob.description || '',
                          });
                          toast.success('Job published');
                          setNewJob({
                            companyId: '', companyName: '', companyLogoUrl: '', title: '', category: 'engineering', location: 'Remote', workMode: 'remote', employmentType: 'full-time', experienceLevel: 'fresher', salary: '', eligibleBatch: '', skills: '', applyUrl: '', applyEmail: '', contactPhone: '', applicationDeadline: '', description: '',
                          });
                        }
                        loadAdmin();
                      } catch (err) {
                        toast.error(err?.message || 'Job operation failed');
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Job Title <span className="text-rose-500">*</span></label>
                        <Input
                          required
                          value={editingJob ? editingJob.title : newJob.title}
                          onChange={(e) => editingJob ? setEditingJob({ ...editingJob, title: e.target.value }) : setNewJob({ ...newJob, title: e.target.value })}
                          placeholder="e.g. Software Engineer Intern"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Company Tag (slug)</label>
                        <Input
                          disabled={Boolean(editingJob)}
                          value={newJob.companyId}
                          onChange={(e) => setNewJob({ ...newJob, companyId: e.target.value })}
                          placeholder="e.g. ibm, flipkart, google"
                        />
                        <p className="text-[11px] text-slate-500">Matches existing Company record to auto-load logo</p>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Company Name (fallback)</label>
                        <Input
                          disabled={Boolean(editingJob)}
                          value={newJob.companyName}
                          onChange={(e) => setNewJob({ ...newJob, companyName: e.target.value })}
                          placeholder="e.g. IBM"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Company Logo URL (fallback)</label>
                        <Input
                          disabled={Boolean(editingJob)}
                          value={newJob.companyLogoUrl}
                          onChange={(e) => setNewJob({ ...newJob, companyLogoUrl: e.target.value })}
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Category <span className="text-rose-500">*</span></label>
                        <select
                          value={newJob.category}
                          onChange={(e) => setNewJob({ ...newJob, category: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs sm:text-sm"
                        >
                          <option value="engineering">Tech Job</option>
                          <option value="non-tech">Non-Tech Job</option>
                          <option value="data">Data &amp; AI</option>
                          <option value="product">Product &amp; Design</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Job Type <span className="text-rose-500">*</span></label>
                        <select
                          value={newJob.employmentType}
                          onChange={(e) => setNewJob({ ...newJob, employmentType: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs sm:text-sm"
                        >
                          <option value="full-time">Full-time</option>
                          <option value="internship">Internship</option>
                          <option value="contract">Contract</option>
                          <option value="part-time">Part-time</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Work Mode <span className="text-rose-500">*</span></label>
                        <select
                          value={newJob.workMode}
                          onChange={(e) => setNewJob({ ...newJob, workMode: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs sm:text-sm"
                        >
                          <option value="remote">Remote</option>
                          <option value="hybrid">Hybrid</option>
                          <option value="onsite">Onsite</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Location</label>
                        <Input
                          required
                          value={editingJob ? editingJob.location : newJob.location}
                          onChange={(e) => editingJob ? setEditingJob({ ...editingJob, location: e.target.value }) : setNewJob({ ...newJob, location: e.target.value })}
                          placeholder="Remote"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Salary / Stipend</label>
                        <Input
                          value={newJob.salary}
                          onChange={(e) => setNewJob({ ...newJob, salary: e.target.value })}
                          placeholder="e.g. ₹25,000-30,000/month"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Experience Required</label>
                        <select
                          value={newJob.experienceLevel}
                          onChange={(e) => setNewJob({ ...newJob, experienceLevel: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs sm:text-sm"
                        >
                          <option value="fresher">Fresher (0-1 Yrs)</option>
                          <option value="internship">Internship</option>
                          <option value="junior">Junior (1-3 Yrs)</option>
                          <option value="experienced">Experienced (3+ Yrs)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Eligible Batch</label>
                        <Input
                          value={newJob.eligibleBatch}
                          onChange={(e) => setNewJob({ ...newJob, eligibleBatch: e.target.value })}
                          placeholder="e.g. 2024, 2025, 2026"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Apply Link</label>
                        <Input
                          value={newJob.applyUrl}
                          onChange={(e) => setNewJob({ ...newJob, applyUrl: e.target.value })}
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Apply Email</label>
                        <Input
                          type="email"
                          value={newJob.applyEmail}
                          onChange={(e) => setNewJob({ ...newJob, applyEmail: e.target.value })}
                          placeholder="hiring@company.com"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Contact Phone / WhatsApp</label>
                        <Input
                          value={newJob.contactPhone}
                          onChange={(e) => setNewJob({ ...newJob, contactPhone: e.target.value })}
                          placeholder="+91 9876543210"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Application Deadline</label>
                        <Input
                          type="date"
                          value={newJob.applicationDeadline}
                          onChange={(e) => setNewJob({ ...newJob, applicationDeadline: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Skills (comma separated)</label>
                        <Input
                          value={newJob.skills}
                          onChange={(e) => setNewJob({ ...newJob, skills: e.target.value })}
                          placeholder="React, Node.js, SQL"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium">Description</label>
                      <textarea
                        rows={4}
                        value={newJob.description}
                        onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                        placeholder="Brief description of the role..."
                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#0D1322] text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      {editingJob && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setEditingJob(null)}>
                          Cancel
                        </Button>
                      )}
                      <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                        {editingJob ? 'Save Job' : 'Publish Job'}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {jobsSubTab === 'manage' && (
                <Card className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Manage Jobs ({filteredJobs.length})</h3>
                    <div className="flex items-center gap-2">
                      <Input value={jobSearch} onChange={(e) => setJobSearch(e.target.value)} placeholder="Search jobs..." className="h-8 w-44 text-xs" />
                      <select value={jobStatusFilter} onChange={(e) => setJobStatusFilter(e.target.value)} className="h-8 px-2 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                        <option value="all">All Statuses</option>
                        <option value="published">Published</option>
                        <option value="unpublished">Unpublished</option>
                        <option value="archived">Archived</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#26324B]">
                    {filteredJobs.map((j) => (
                      <div key={j.jobId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{j.title}</p>
                          <p className="text-slate-500">{j.companyName || j.companyId} • {j.status}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => { setEditingJob(j); setJobsSubTab('manual'); }}><Edit3 className="w-3 h-3" /></Button>
                          <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => recruitmentService.updateAdminJob(j.jobId, { status: 'published' }).then(loadAdmin)}><Eye className="w-3 h-3" /></Button>
                          <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => recruitmentService.updateAdminJob(j.jobId, { status: 'unpublished' }).then(loadAdmin)}><EyeOff className="w-3 h-3" /></Button>
                          <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => recruitmentService.updateAdminJob(j.jobId, { status: 'archived' }).then(loadAdmin)}><Archive className="w-3 h-3" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* 5. SOURCES */}
          {activeTab === 'sources' && (
            <Card className="p-5 space-y-3">
              <h3 className="text-base font-semibold">ATS Providers &amp; Authorized Sources</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(data.sources || []).map((src) => (
                  <div key={src.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-[#34435E] flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{src.name}</p>
                        <p className="text-xs text-slate-500">{src.category} • {src.authRequired ? (src.configured ? 'Key Configured' : 'Needs API Key') : 'Public'}</p>
                      </div>
                      <Badge variant={src.enabled ? 'default' : 'outline'} className="text-[11px] shrink-0">{src.enabled ? 'Enabled' : 'Disabled'}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" disabled={src.authRequired && !src.configured} onClick={() => recruitmentService.toggleSource(src.id, !src.enabled).then(loadAdmin)} className="h-7 px-2.5 text-xs">
                        {src.enabled ? 'Disable' : 'Enable'}
                      </Button>
                      <Button size="sm" variant="outline" disabled={!src.enabled} onClick={() => recruitmentService.testSource(src.id).then((r) => r?.ok ? toast.success(`${src.name}: ${r.fetchedCount} jobs (${r.latencyMs}ms)`) : toast.error(`${src.name}: ${r?.error || 'Failed'}`))} className="h-7 px-2.5 text-xs">
                        Test
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 6. USERS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold">Users</h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {usersList.filter((u) => u.lastSignInTime && (Date.now() - new Date(u.lastSignInTime).getTime()) < 3600000).length} Online Now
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
                  <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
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
                      <tr className="border-b border-slate-200 dark:border-[#34435E] text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Joined</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#26324B]">
                      {filteredUsers.map((u) => {
                        const isOnline = Boolean(u.lastSignInTime && (Date.now() - new Date(u.lastSignInTime).getTime()) < 900000);
                        const joinedDate = u.creationTime
                          ? new Date(u.creationTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : '—';
                        return (
                          <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-[#1A233A]/50">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="relative shrink-0">
                                  <CompanyAvatar name={u.displayName || u.email || u.uid} logoUrl={u.photoURL} size="sm" />
                                  {isOnline && (
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#161E32] absolute -bottom-0.5 -right-0.5" />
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
                                  recruitmentService.updateAdminUser(u.uid, { role: nextRole }).then(() => {
                                    toast.success(nextRole === 'admin' ? 'User promoted to Admin' : 'Role set to User');
                                    loadAdmin();
                                  });
                                }}
                                className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs font-medium"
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
                                title={u.status === 'disabled' ? 'Enable user' : 'Disable user'}
                                className="h-7 w-7 p-0 text-rose-500 hover:bg-rose-500/10 border-rose-500/30"
                                onClick={() => recruitmentService.updateAdminUser(u.uid, { disabled: u.status !== 'disabled' }).then(loadAdmin)}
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

          {/* 6B. PRICING & COUPONS */}
          {activeTab === 'pricing' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold">Pricing &amp; Coupons</h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Adjust premium pricing options and configure discount campaigns.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Package Pricing Settings */}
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

                {/* Create Discount Coupon */}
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

                {/* Active Coupon Campaigns */}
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
                          className="p-3 rounded-xl border border-slate-200 dark:border-[#34435E] flex items-center justify-between gap-2"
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
            </div>
          )}

          {/* 7. AUTOMATION & LOGS */}
          {activeTab === 'automation' && (
            <div className="space-y-6">
              <Card className="p-5 max-w-xl space-y-4">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <h3 className="text-base font-bold">Automated Daily Cron Job Settings</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Configure the daily cron job that automatically crawls and fetches the latest jobs for all companies where{' '}
                  <strong className="text-slate-800 dark:text-slate-200">Daily Auto-Sync</strong> is enabled.
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Daily Execution Time (24h format):</span>
                  </label>
                  <input
                    type="time"
                    value={(() => {
                      const parts = String(data.settings?.cron || '0 3 * * *').trim().split(/\s+/);
                      const m = String(Number(parts[0]) || 0).padStart(2, '0');
                      const h = String(Number(parts[1]) || 0).padStart(2, '0');
                      return /^\d{2}$/.test(h) && /^\d{2}$/.test(m) ? `${h}:${m}` : '03:00';
                    })()}
                    onChange={(e) => {
                      const [hStr = '03', mStr = '00'] = String(e.target.value || '03:00').split(':');
                      const nextCron = `${Number(mStr) || 0} ${Number(hStr) || 0} * * *`;
                      setData((d) => ({ ...d, settings: { ...d.settings, cron: nextCron } }));
                    }}
                    className="h-10 w-44 px-3 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#161F33] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[11px] text-slate-500">Runs automatically every day at this exact time (e.g. 03:00 AM IST).</p>
                </div>

                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(data.settings?.autoScan)}
                    onChange={(e) => setData((d) => ({ ...d, settings: { ...d.settings, autoScan: e.target.checked } }))}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600"
                  />
                  <span className="text-xs sm:text-sm font-medium">Enable Cron Scheduler Active</span>
                </label>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24324D] bg-slate-50/70 dark:bg-[#131C31] space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Default Daily Scrape Filters
                  </p>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-600 dark:text-slate-300">Scrape Jobs Posted Within:</label>
                    <select
                      value={data.settings?.defaultPostedWithin || '2d'}
                      onChange={(e) => setData((d) => ({ ...d, settings: { ...d.settings, defaultPostedWithin: e.target.value } }))}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-xs sm:text-sm"
                    >
                      <option value="2d">Last 2 Days (Recommended)</option>
                      <option value="7d">Last 1 Week</option>
                      <option value="14d">Last 2 Weeks</option>
                      <option value="30d">Last 1 Month</option>
                      <option value="all">All Available Roles</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-600 dark:text-slate-300">Experience Level:</label>
                    <select
                      value={data.settings?.defaultExperienceLevel || 'fresher'}
                      onChange={(e) => setData((d) => ({ ...d, settings: { ...d.settings, defaultExperienceLevel: e.target.value } }))}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-xs sm:text-sm"
                    >
                      <option value="fresher">Fresher / Internship (0 yr)</option>
                      <option value="internship">Internship Only</option>
                      <option value="junior">Junior (1-3 Yrs)</option>
                      <option value="all">All Experience Levels</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
                  <span className="text-slate-500 dark:text-slate-400">Companies currently enabled for auto-sync:</span>
                  <span className="font-bold text-blue-500">{companiesList.filter((c) => c.autoSync).length}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#24324D]">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await handleTriggerScan('auto-sync', {
                        postedWithin: data.settings?.defaultPostedWithin || '2d',
                        experienceLevel: data.settings?.defaultExperienceLevel || 'fresher',
                      });
                      setShowTerminalModal(true);
                    }}
                    className="gap-1.5 text-xs"
                  >
                    <Play className="w-3.5 h-3.5" /> Run Now In Background
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      await recruitmentService.updateAdminSettings({
                        autoScan: Boolean(data.settings?.autoScan),
                        cron: data.settings?.cron || '0 3 * * *',
                        timezone: 'Asia/Kolkata',
                        defaultPostedWithin: data.settings?.defaultPostedWithin || '2d',
                        defaultExperienceLevel: data.settings?.defaultExperienceLevel || 'fresher',
                      });
                      toast.success('Daily cron schedule saved');
                      loadAdmin();
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Save Schedule
                  </Button>
                </div>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-semibold">Scan History</h3>
                  <div className="divide-y divide-slate-100 dark:divide-[#26324B] text-xs">
                    {(data.scans || []).map((s) => (
                      <div key={s.scanId} className="py-2 flex items-center justify-between gap-2">
                        <span><strong>{s.mode}</strong> • {s.startedAt}</span>
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> +{s.inserted || 0} / {s.duplicates || 0} dup
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Source Error Logs</h3>
                    <Button size="sm" variant="outline" onClick={() => recruitmentService.retryFailedScans().then(loadAdmin)}>Retry Failed</Button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#26324B] text-xs">
                    {(data.errors || []).map((err, i) => (
                      <div key={`${err.id || 'err'}-${i}`} className="py-2">
                        <p className="font-medium text-rose-600 dark:text-rose-400">{err.source || err.companyId}: {err.message}</p>
                        <p className="text-slate-500">{err.createdAt}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>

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
      />

      <ScraperSettingsModal
        isOpen={showScraperSettingsModal}
        onClose={() => setShowScraperSettingsModal(false)}
      />

      <DailyCronSettingsModal
        isOpen={showCronSettingsModal}
        settings={data.settings}
        autoSyncCount={companiesList.filter((c) => c.autoSync).length}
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
    </div>
  );
}
