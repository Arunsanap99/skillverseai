import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Briefcase,
  Database,
  Brain,
  Users,
  Server,
  RefreshCw,
  Sun,
  Moon,
  ArrowLeft,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { adminProjectService } from '../../services/adminProjectService';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const NAV_ITEMS = [
  { id: 'overview', label: 'Project Overview', icon: LayoutDashboard },
  { id: 'knowledge', label: 'Knowledge & AI', icon: Database },
  { id: 'aptitude', label: 'Aptitude & Placement', icon: Brain },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'system', label: 'System & Security', icon: Server },
];

export default function ProjectAdminPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState({ system: { integrations: {}, museTalk: {} }, recruitment: {}, interviews: {}, users: {} });
  const [knowledgeStats, setKnowledgeStats] = useState(null);
  const [knowledgeSources, setKnowledgeSources] = useState([]);
  const [aptitudeCategories, setAptitudeCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [ov, ks, ksrc, apt, usr] = await Promise.all([
      adminProjectService.getOverview(),
      adminProjectService.getKnowledgeStats(),
      adminProjectService.getKnowledgeSources(),
      adminProjectService.getAptitudeCategories(),
      recruitmentService.getAdminUsers(),
    ]);
    setOverview(ov);
    setKnowledgeStats(ks);
    setKnowledgeSources(ksrc);
    setAptitudeCategories(apt);
    setUsers(usr);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q && !`${u.email} ${u.displayName} ${u.uid}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, userSearch, roleFilter]);

  const sys = overview.system || {};
  const rec = overview.recruitment || {};
  const intv = overview.interviews || {};

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0D1322] text-slate-900 dark:text-[#F4F6FC]">
      {/* Compact Project Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white dark:bg-[#161E32] border-r border-slate-200 dark:border-[#34435E] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-200 dark:border-[#34435E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-[#748BFF]" />
            <div>
              <p className="text-sm font-bold leading-tight">SkillVerse Admin</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Platform Control Center</p>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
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

          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-[#34435E]">
            <Link
              to="/admin/recruitment"
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-indigo-600 dark:text-[#748BFF] hover:bg-indigo-50 dark:hover:bg-[#1B243C]"
            >
              <span className="flex items-center gap-2">
                <Briefcase className="w-4 h-4" /> Recruitment Admin
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-[#34435E]">
          <Link to="/app/dashboard">
            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
              <ArrowLeft className="w-3.5 h-3.5" /> Student Portal
            </Button>
          </Link>
        </div>
      </aside>

      {/* Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white/90 dark:bg-[#161E32]/90 backdrop-blur border-b border-slate-200 dark:border-[#34435E] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-[#34435E]">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-bold truncate">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Project Admin'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleTheme} aria-label="Toggle theme" className="h-8 w-8 p-0">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={loadAll} className="h-8 gap-1.5 text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Interview Questions', value: intv.totalQuestions || 0 },
                  { label: 'Tech Roles Indexed', value: intv.roles || 0 },
                  { label: 'Recruitment Companies', value: rec.totalCompanies || 0 },
                  { label: 'Active Recruitment Jobs', value: rec.activeJobs || 0 },
                  { label: 'Registered Users', value: overview.users?.totalListed || 0 },
                ].map((k) => (
                  <Card key={k.label} className="p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{k.label}</p>
                    <p className="text-2xl font-bold mt-1">{Number(k.value).toLocaleString()}</p>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Global Recruitment Module</h3>
                    <Link to="/admin/recruitment">
                      <Button size="sm" variant="outline">Open Recruitment Admin</Button>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <p>Active Jobs: <strong>{rec.activeJobs || 0}</strong></p>
                    <p>New Jobs Today: <strong>{rec.newJobsToday || 0}</strong></p>
                    <p>Successful Scans: <strong>{rec.successfulScans || 0}</strong></p>
                    <p>Unresolved Errors: <strong>{rec.failedScans || 0}</strong></p>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-semibold">Avatar &amp; AI Runtime Status</h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <p>Firebase Admin: <strong>{sys.firebaseInitialized ? 'Connected' : 'Offline/Stub'}</strong></p>
                    <p>MuseTalk GPU: <strong>{sys.museTalk?.available ? sys.museTalk?.device || 'Ready' : sys.museTalk?.status || 'Offline'}</strong></p>
                    <p>Interviewer Personas: <strong>{intv.personas || 0}</strong></p>
                    <p>Coding Problems: <strong>{intv.codingProblems || 0}</strong></p>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'knowledge' && (
            <div className="space-y-6">
              <Card className="p-5 space-y-4">
                <h3 className="text-base font-semibold">Knowledge Base &amp; Training Pipeline</h3>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => adminProjectService.triggerKnowledgeIngest().then(() => { toast.success('Ingestion triggered'); loadAll(); }).catch(() => toast.error('Ingestion failed'))}>
                    Trigger Repository Ingestion
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adminProjectService.syncKnowledgeFirestore().then(() => { toast.success('Synced to Firestore'); loadAll(); }).catch(() => toast.error('Sync failed'))}>
                    Sync to Firestore
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adminProjectService.reindexTrainingData().then(() => { toast.success('Reindexed training dataset'); loadAll(); }).catch(() => toast.error('Reindex failed'))}>
                    Reindex Training Dataset
                  </Button>
                </div>
                {knowledgeStats && (
                  <pre className="text-xs bg-slate-100 dark:bg-[#0D1322] p-3 rounded-lg overflow-x-auto">
                    {JSON.stringify(knowledgeStats, null, 2)}
                  </pre>
                )}
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-semibold">Configured Knowledge Sources ({knowledgeSources.length})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {knowledgeSources.map((s, idx) => (
                    <div key={s.id || s.name || idx} className="p-3 rounded-lg border border-slate-200 dark:border-[#34435E]">
                      <p className="font-medium truncate">{s.name || s.repo || s.id}</p>
                      <p className="text-slate-500 truncate">{s.category || s.type || 'Repository'}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'aptitude' && (
            <Card className="p-5 space-y-3">
              <h3 className="text-base font-semibold">Aptitude &amp; Placement Categories ({aptitudeCategories.length})</h3>
              {aptitudeCategories.length === 0 ? (
                <p className="text-sm text-slate-500">No categories loaded or backend offline.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {aptitudeCategories.map((c) => (
                    <div key={c.id || c.slug || c.name} className="p-3.5 rounded-xl border border-slate-200 dark:border-[#34435E]">
                      <p className="font-semibold text-sm">{c.name || c.title}</p>
                      <p className="text-slate-500 mt-1">{c.description || `${c.topicCount || 0} topics`}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'users' && (
            <Card className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">User &amp; Role Management ({filteredUsers.length})</h3>
                <div className="flex gap-2">
                  <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search email or UID..." className="h-8 w-48 text-xs" />
                  <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-8 px-2 rounded-lg border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs">
                    <option value="all">All Roles</option>
                    <option value="student">Student</option>
                    <option value="recruiter">Recruiter</option>
                    <option value="faculty">Faculty</option>
                    <option value="placement_officer">Placement Officer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#34435E] text-left text-slate-500">
                      <th className="py-2 pr-3">User</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#26324B]">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium">{u.email || u.uid}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{u.uid}</p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            aria-label={`Role for ${u.uid}`}
                            value={u.role || 'student'}
                            onChange={(e) => recruitmentService.updateAdminUser(u.uid, { role: e.target.value }).then(() => { toast.success('Role updated'); loadAll(); })}
                            className="h-7 px-2 rounded border border-slate-200 dark:border-[#34435E] bg-slate-50 dark:bg-[#1B243C] text-xs"
                          >
                            <option value="student">student</option>
                            <option value="recruiter">recruiter</option>
                            <option value="faculty">faculty</option>
                            <option value="placement_officer">placement_officer</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge variant="outline" className="text-[10px]">{u.status}</Badge>
                        </td>
                        <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant={u.role === 'admin' ? 'outline' : 'default'}
                            className="h-7 px-2 text-[11px]"
                            onClick={() =>
                              recruitmentService
                                .updateAdminUser(u.uid, { role: u.role === 'admin' ? 'student' : 'admin' })
                                .then(() => {
                                  toast.success(u.role === 'admin' ? 'Admin revoked' : 'User promoted to Admin');
                                  loadAll();
                                })
                            }
                          >
                            {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => recruitmentService.updateAdminUser(u.uid, { disabled: u.status !== 'disabled' }).then(loadAll)}>
                            {u.status === 'disabled' ? 'Enable' : 'Disable'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeTab === 'system' && (
            <Card className="p-5 space-y-4">
              <h3 className="text-base font-semibold">Environment &amp; Integration Readiness</h3>
              <p className="text-xs text-slate-500">Boolean configuration status only — secret API key values are never exposed to the client.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {Object.entries(sys.integrations || {}).map(([name, ok]) => (
                  <div key={name} className="p-3 rounded-xl border border-slate-200 dark:border-[#34435E] flex items-center justify-between">
                    <span className="font-medium capitalize">{name}</span>
                    {ok ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <XCircle className="w-4 h-4" /> Not Configured
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
