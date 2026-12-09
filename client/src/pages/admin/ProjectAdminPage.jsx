import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AdminShell } from '../../components/admin/AdminShell';
import { adminProjectService } from '../../services/adminProjectService';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

const TAB_META = {
  overview: {
    title: 'Project Overview',
    subtitle: 'Monitor platform modules, interview knowledge, aptitude sets, and recruitment metrics.',
    breadcrumbs: ['Admin', 'Workspace', 'Overview'],
  },
  knowledge: {
    title: 'Knowledge & AI',
    subtitle: 'Inspect interview question banks, roles, and RAG knowledge sources.',
    breadcrumbs: ['Admin', 'Workspace', 'Knowledge & AI'],
  },
  aptitude: {
    title: 'Aptitude & Placement',
    subtitle: 'Review aptitude categories, topic coverage, and placement practice banks.',
    breadcrumbs: ['Admin', 'Workspace', 'Aptitude & Placement'],
  },
  users: {
    title: 'Users & Roles',
    subtitle: 'Manage student and administrator roles across SkillVerse AI.',
    breadcrumbs: ['Admin', 'Workspace', 'Users & Roles'],
  },
  system: {
    title: 'System & Security',
    subtitle: 'Verify environment integrations and service readiness.',
    breadcrumbs: ['Admin', 'Workspace', 'System & Security'],
  },
};

export default function ProjectAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && TAB_META[initialTab] ? initialTab : 'overview'
  );
  const [loading, setLoading] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');

  const [overview, setOverview] = useState({ system: { integrations: {}, museTalk: {} }, recruitment: {}, interviews: {}, users: {} });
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
    const q = (userSearch || globalSearch).trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q && !`${u.email} ${u.displayName} ${u.uid}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, userSearch, globalSearch, roleFilter]);

  const sys = overview.system || {};
  const rec = overview.recruitment || {};
  const intv = overview.interviews || {};
  const meta = TAB_META[activeTab] || TAB_META.overview;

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
      loading={loading}
      onRefresh={loadAll}
      headerActions={
        <Link to="/admin/recruitment">
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
            <Briefcase className="w-3.5 h-3.5" /> Recruitment Admin <ExternalLink className="w-3 h-3" />
          </Button>
        </Link>
      }
    >
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Interview Questions', value: intv.totalQuestions || 0, tone: 'text-indigo-600 dark:text-indigo-400' },
                  { label: 'Tech Roles Indexed', value: intv.roles || 0, tone: 'text-blue-600 dark:text-blue-400' },
                  { label: 'Recruitment Companies', value: rec.totalCompanies || 0, tone: 'text-emerald-600 dark:text-emerald-400' },
                  { label: 'Active Recruitment Jobs', value: rec.activeJobs || 0, tone: 'text-violet-600 dark:text-violet-400' },
                  { label: 'Registered Users', value: overview.users?.totalListed || 0, tone: 'text-amber-600 dark:text-amber-400' },
                ].map((k) => (
                  <Card key={k.label} className="p-3.5">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">{k.label}</p>
                    <p className={`text-xl font-bold mt-1 ${k.tone}`}>{Number(k.value).toLocaleString()}</p>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Global Recruitment Module</h3>
                    <Link to="/admin/recruitment">
                      <Button size="sm" variant="outline" className="h-7 text-xs">Open Recruitment Admin</Button>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <p>Active Jobs: <strong>{rec.activeJobs || 0}</strong></p>
                    <p>New Jobs Today: <strong>{rec.newJobsToday || 0}</strong></p>
                    <p>Successful Scans: <strong>{rec.successfulScans || 0}</strong></p>
                    <p>Unresolved Errors: <strong>{rec.failedScans || 0}</strong></p>
                  </div>
                </Card>

                <Card className="p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold">Avatar &amp; AI Runtime Status</h3>
                  <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300">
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
    </AdminShell>
  );
}
