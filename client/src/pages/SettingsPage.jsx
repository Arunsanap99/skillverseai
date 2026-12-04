import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun,
  Moon,
  Monitor,
  Globe,
  Lock,
  Key,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Download,
  Trash2,
  Bell,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Laptop,
  ArrowLeft,
  Sparkles,
  Save,
  RotateCcw,
  Sliders,
  Database,
  UserCheck,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useStudentProfileStore } from '../stores/useStudentProfileStore';
import { useTheme } from '../hooks/useTheme';
import { toast } from 'sonner';
import { cn } from '../utils/cn';

export const SettingsPage = () => {
  const navigate = useNavigate();
  const { theme, setTheme, language, setLanguage } = usePreferencesStore();
  const { isDark } = useTheme();
  const authUser = useAuthStore((state) => state.user);
  const profileState = useStudentProfileStore();

  // Active section tab: 'appearance' | 'language' | 'security' | 'privacy' | 'notifications'
  const [activeTab, setActiveTab] = useState('appearance');

  // Appearance Extra Options
  const [density, setDensity] = useState('comfortable'); // 'compact' | 'comfortable' | 'spacious'
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [codeLigatures, setCodeLigatures] = useState(true);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // 2FA State
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');

  // Privacy & Data Export State
  const [profileVisibility, setProfileVisibility] = useState('recruiters'); // 'public' | 'recruiters' | 'private'
  const [leaderboardVisible, setLeaderboardVisible] = useState(true);
  const [aiTelemetry, setAiTelemetry] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');

  // Notification Preferences State
  const [notifs, setNotifs] = useState({
    dsaStreak: true,
    placementDrives: true,
    aiStudyPlan: true,
    assessmentResults: true,
    emailDigest: false,
    inAppBanner: true,
  });

  // Calculate password strength
  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, text: 'Empty', color: 'bg-slate-500' };
    let score = 0;
    if (pwd.length >= 8) score += 25;
    if (pwd.length >= 12) score += 20;
    if (/[A-Z]/.test(pwd)) score += 20;
    if (/[0-9]/.test(pwd)) score += 20;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 15;

    if (score < 40) return { score, text: 'Weak', color: 'bg-rose-500' };
    if (score < 70) return { score, text: 'Medium', color: 'bg-amber-500' };
    return { score, text: 'Strong', color: 'bg-emerald-500' };
  };

  const pwdStrength = calculatePasswordStrength(newPassword);

  // Password update submit
  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    setTimeout(() => {
      setIsUpdatingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully! Your account credentials have been secured.');
    }, 800);
  };

  // Export User Profile Data
  const handleExportData = () => {
    try {
      const exportPayload = {
        exportDate: new Date().toISOString(),
        system: 'SkillVerse AI Platform',
        user: {
          name: authUser?.name || profileState?.personalInfo?.fullName || 'Student User',
          email: authUser?.email || profileState?.personalInfo?.email,
          role: authUser?.role || 'Student',
        },
        profile: profileState?.personalInfo,
        education: profileState?.education,
        skills: profileState?.skills,
        projects: profileState?.projects,
        achievements: profileState?.achievements,
        careerPreferences: profileState?.careerPreferences,
        themePreferences: {
          theme,
          language,
          density,
        },
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `skillverse-profile-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Data archive exported successfully (.json downloaded)!');
    } catch (err) {
      toast.error('Could not export profile archive: ' + err.message);
    }
  };

  const navItems = [
    { id: 'appearance', label: 'Appearance & Theme', icon: Sun, desc: 'Display themes, UI density & accessibility' },
    { id: 'language', label: 'Language & Region', icon: Globe, desc: 'English, Hindi, Marathi & time formatting' },
    { id: 'security', label: 'Security & Password', icon: Lock, desc: 'Credentials, 2FA & active sessions' },
    { id: 'privacy', label: 'Privacy & Data Export', icon: Shield, desc: 'Portfolio visibility, telemetry & JSON exports' },
    { id: 'notifications', label: 'Notifications', icon: Bell, desc: 'Alert channels, DSA streaks & drive updates' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
        title="Settings"
        description="Customize theme, display preferences, account security, and notification settings."
        breadcrumbs={[{ label: 'System' }, { label: 'Settings' }]}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/app/dashboard')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to Dashboard
          </Button>
        }
      />

      {/* Main Settings Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Navigation Sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-2">
          <Card className="p-3 border-emerald-500/20 bg-app-card shadow-sm">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
              Settings Workspace
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    type="button"
                    className={cn(
                      'w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all cursor-pointer',
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/30 shadow-sm'
                        : 'text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45]/60 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    <Icon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', isActive ? 'text-emerald-500' : 'text-slate-400')} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium leading-tight">{item.label}</div>
                      <div className="text-[11px] text-slate-400 dark:text-[#77869D] mt-0.5 line-clamp-1">{item.desc}</div>
                    </div>
                    <ChevronRight className={cn('w-3.5 h-3.5 mt-1 transition-transform', isActive ? 'text-emerald-500 translate-x-0.5' : 'text-slate-400 opacity-40')} />
                  </button>
                );
              })}
            </nav>
          </Card>

          {/* Quick Account Info Mini-Card */}
          <Card className="p-4 border-[#DCE3EE] dark:border-[#303C50] bg-app-card text-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-500 dark:text-[#B4BFD6]">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-200">Account Identity</span>
            </div>
            <p className="text-[#64748B] dark:text-[#A8B5CA] font-medium truncate">
              {authUser?.name || profileState?.personalInfo?.fullName || 'Alex Chen'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {authUser?.email || profileState?.personalInfo?.email || 'alex.chen@skillverse.edu'}
            </p>
            <div className="pt-2 border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
                Tier-1 Verified Student
              </span>
              <button
                type="button"
                onClick={() => navigate('/app/learning/student-profile')}
                className="text-[11px] text-slate-400 hover:text-emerald-500 flex items-center gap-1 transition-colors"
              >
                Profile <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </Card>
        </div>

        {/* Right Settings Content */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {/* TAB 1: APPEARANCE & THEME */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Theme Mode Switcher */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                      <Sun className="w-5 h-5 text-emerald-500" />
                      Display Theme Switcher
                    </h3>
                    <p className="text-xs text-app-muted mt-0.5">
                      Choose between Dark Navy (Midnight), Pure Dark, Crisp Light, or automatic system sync.
                    </p>
                  </div>
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
                    Current: {theme.toUpperCase()}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {/* Midnight / Dark Navy */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      toast.success('Switched to Dark Navy theme');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden group',
                      theme === 'dark' || theme === 'midnight'
                        ? 'border-emerald-500 bg-emerald-500/5 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-slate-900/60'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-[#0f172a] border border-slate-700 flex items-center justify-center text-emerald-400">
                        <Moon className="w-4 h-4" />
                      </div>
                      {(theme === 'dark' || theme === 'midnight') && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                    </div>
                    <div className="text-sm font-bold text-white">Dark Navy (Midnight)</div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Our signature executive dark palette with high-contrast emerald highlights.
                    </p>
                  </button>

                  {/* Clean Light */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      toast.success('Switched to Light theme');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden group',
                      theme === 'light'
                        ? 'border-emerald-500 bg-emerald-500/5 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-white text-slate-900'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center text-amber-500">
                        <Sun className="w-4 h-4" />
                      </div>
                      {theme === 'light' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </div>
                    <div className="text-sm font-bold text-slate-900">Crisp Light</div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Clear daytime readability with soft paper-white surfaces and emerald accents.
                    </p>
                  </button>

                  {/* System Auto */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('system');
                      toast.success('Theme synced with your Operating System');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden group',
                      theme === 'system' || theme === 'auto'
                        ? 'border-emerald-500 bg-emerald-500/5 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-slate-800/40'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-700/50 border border-slate-600 flex items-center justify-center text-cyan-400">
                        <Monitor className="w-4 h-4" />
                      </div>
                      {(theme === 'system' || theme === 'auto') && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                    </div>
                    <div className="text-sm font-bold text-app-text">System Sync</div>
                    <p className="text-[11px] text-app-muted mt-1">
                      Automatically follows your OS schedule for daylight and nighttime modes.
                    </p>
                  </button>
                </div>
              </Card>

              {/* Interface Density & Accessibility */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-5">
                <div>
                  <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-emerald-500" />
                    Display Density & Motion
                  </h3>
                  <p className="text-xs text-app-muted mt-0.5">
                    Adjust interface spacing, code editor visual ligatures, and animation smoothness.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'compact', label: 'Compact', desc: 'Maximum information density for large monitors' },
                    { id: 'comfortable', label: 'Comfortable', desc: 'Standard balanced spacing (Recommended)' },
                    { id: 'spacious', label: 'Spacious', desc: 'Extra breathing room for comfortable touch viewing' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDensity(d.id);
                        toast.success(`Density updated to ${d.label}`);
                      }}
                      className={cn(
                        'p-3.5 rounded-xl border text-left transition-all cursor-pointer',
                        density === d.id
                          ? 'border-emerald-500 bg-emerald-500/10 font-bold text-emerald-600 dark:text-emerald-400'
                          : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:bg-slate-50 dark:hover:bg-[#222E45]/40 text-app-text'
                      )}
                    >
                      <div className="text-sm font-semibold">{d.label}</div>
                      <div className="text-[11px] text-app-muted mt-0.5">{d.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Toggles */}
                <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#303C50] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">Reduced Motion</div>
                      <div className="text-[11px] text-app-muted">Disable decorative pulse effects and transitions.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReducedMotion(!reducedMotion);
                        toast.info(reducedMotion ? 'Full animations enabled' : 'Reduced motion enabled');
                      }}
                      className={cn(
                        'w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer',
                        reducedMotion ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      )}
                    >
                      <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">Monaco Code Font Ligatures</div>
                      <div className="text-[11px] text-app-muted">Enable visual arrows (=&gt;) and comparisons in DSA code editor.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCodeLigatures(!codeLigatures);
                        toast.info(codeLigatures ? 'Ligatures disabled' : 'Ligatures enabled');
                      }}
                      className={cn(
                        'w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer',
                        codeLigatures ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      )}
                    >
                      <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: LANGUAGE & REGIONAL PREFERENCES */}
          {activeTab === 'language' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                      <Globe className="w-5 h-5 text-emerald-500" />
                      Interface Language Preferences
                    </h3>
                    <p className="text-xs text-app-muted mt-0.5">
                      Switch platform UI, navigation labels, and assistance prompts across regional languages.
                    </p>
                  </div>
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
                    Active: {language === 'en' ? 'English' : language === 'hi' ? 'हिंदी (Hindi)' : 'मराठी (Marathi)'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {/* English */}
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage('en');
                      toast.success('Interface language set to English');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative group',
                      language === 'en'
                        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-slate-50 dark:bg-slate-800/30'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xl">🌐</span>
                      {language === 'en' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </div>
                    <div className="text-sm font-bold text-app-text">English</div>
                    <div className="text-[11px] text-app-muted mt-0.5">Standard Tech Global (US / India)</div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-2 font-mono">100% Translated</div>
                  </button>

                  {/* Hindi */}
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage('hi');
                      toast.success('भाषा हिंदी में सेट की गई (Language changed to Hindi)');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative group',
                      language === 'hi'
                        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-slate-50 dark:bg-slate-800/30'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xl">🇮🇳</span>
                      {language === 'hi' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </div>
                    <div className="text-sm font-bold text-app-text">हिंदी (Hindi)</div>
                    <div className="text-[11px] text-app-muted mt-0.5">Devanagari Script & Support</div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-2 font-mono">Core Modules Active</div>
                  </button>

                  {/* Marathi */}
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage('mr');
                      toast.success('भाषा मराठीत सेट केली (Language changed to Marathi)');
                    }}
                    className={cn(
                      'p-4 rounded-xl border text-left transition-all cursor-pointer relative group',
                      language === 'mr'
                        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-emerald-500/50 bg-slate-50 dark:bg-slate-800/30'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xl">🚩</span>
                      {language === 'mr' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </div>
                    <div className="text-sm font-bold text-app-text">मराठी (Marathi)</div>
                    <div className="text-[11px] text-app-muted mt-0.5">Maharashtra University Curriculum</div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-2 font-mono">Core Modules Active</div>
                  </button>
                </div>

                {/* Regional Date & Timezone */}
                <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#303C50] grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Timezone</label>
                    <select
                      defaultValue="asia_kolkata"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      <option value="asia_kolkata">Asia/Kolkata (IST · GMT +5:30)</option>
                      <option value="utc">UTC (Coordinated Universal Time)</option>
                      <option value="america_newyork">America/New York (EST · GMT -5:00)</option>
                      <option value="america_losangeles">America/Los Angeles (PST · GMT -8:00)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Date Format</label>
                    <select
                      defaultValue="dd_mm_yyyy"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      <option value="dd_mm_yyyy">DD/MM/YYYY (e.g. 13/11/2026)</option>
                      <option value="yyyy_mm_dd">YYYY-MM-DD (ISO 8601 · e.g. 2026-11-13)</option>
                      <option value="mmm_dd_yyyy">MMM DD, YYYY (e.g. Nov 13, 2026)</option>
                    </select>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 3: SECURITY & PASSWORD MANAGEMENT */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Password Change Form */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card">
                <div className="flex items-center gap-2 mb-4">
                  <Key className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="text-base font-bold text-app-text">Change Password</h3>
                    <p className="text-xs text-app-muted">Ensure your account uses a strong, unique passphrase.</p>
                  </div>
                </div>

                <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-xl">
                  {/* Current Password */}
                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2.5 text-xs text-app-text pr-10 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters with numbers & symbols"
                        className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2.5 text-xs text-app-text pr-10 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Password Strength Indicator */}
                    {newPassword && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-app-muted">Strength:</span>
                          <span className="font-bold text-app-text">{pwdStrength.text}</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={cn('h-full transition-all duration-300', pwdStrength.color)}
                            style={{ width: `${pwdStrength.score}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2.5 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="rounded-xl font-bold text-xs"
                    icon={<Save className="w-4 h-4" />}
                  >
                    {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
                  </Button>
                </form>
              </Card>

              {/* Two-Factor Authentication (2FA) */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-500" />
                      <h3 className="text-base font-bold text-app-text">Two-Factor Authentication (2FA)</h3>
                      <Badge
                        variant={twoFactorEnabled ? 'success' : 'outline'}
                        className={twoFactorEnabled ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'text-slate-400'}
                      >
                        {twoFactorEnabled ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    <p className="text-xs text-app-muted max-w-xl">
                      Require an authenticator app code (Google Authenticator, Authy, 1Password) in addition to your password during sign-in.
                    </p>
                  </div>

                  <Button
                    variant={twoFactorEnabled ? 'destructive' : 'primary'}
                    size="sm"
                    onClick={() => {
                      if (twoFactorEnabled) {
                        setTwoFactorEnabled(false);
                        toast.info('Two-Factor Authentication has been disabled.');
                      } else {
                        setShow2FAModal(true);
                      }
                    }}
                    className="rounded-xl font-bold flex-shrink-0"
                  >
                    {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                  </Button>
                </div>

                {/* 2FA Modal */}
                {show2FAModal && (
                  <div className="mt-4 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                    <div className="text-xs font-bold text-emerald-400">Scan QR Code with Authenticator App</div>
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 bg-white p-2 rounded-lg flex items-center justify-center font-mono text-[10px] text-slate-800 text-center font-bold border border-slate-300">
                        [QR Code Demo]
                      </div>
                      <div className="text-xs space-y-1">
                        <div className="text-app-muted">Manual Key:</div>
                        <div className="font-mono bg-slate-900 px-2 py-1 rounded text-emerald-400 select-all">
                          SKIL-LVRS-AI26-TOTP
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 max-w-xs">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-digit code"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                        className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-1.5 text-xs text-center font-mono tracking-widest text-app-text"
                      />
                      <Button
                        size="sm"
                        onClick={() => {
                          if (twoFactorCode.length >= 6) {
                            setTwoFactorEnabled(true);
                            setShow2FAModal(false);
                            setTwoFactorCode('');
                            toast.success('Two-Factor Authentication activated successfully!');
                          } else {
                            toast.error('Please enter a valid 6-digit code.');
                          }
                        }}
                        className="rounded-xl font-bold text-xs"
                      >
                        Verify
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShow2FAModal(false)}
                        className="rounded-xl text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </Card>

              {/* Active Sessions */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                      <Laptop className="w-5 h-5 text-emerald-500" />
                      Active Devices & Sessions
                    </h3>
                    <p className="text-xs text-app-muted">Locations and browsers currently authorized to access your account.</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.success('Revoked other sessions safely.')}
                    className="text-xs rounded-xl"
                  >
                    Revoke Other Sessions
                  </Button>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                    <div className="flex items-center gap-3">
                      <Laptop className="w-5 h-5 text-emerald-500" />
                      <div>
                        <div className="text-xs font-bold text-app-text flex items-center gap-2">
                          Chrome on Windows 11
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/20 px-1.5 py-0.2 rounded font-semibold">
                            Current Session
                          </span>
                        </div>
                        <div className="text-[11px] text-app-muted">Mumbai, India · IP 103.212.xx.xx · Active Now</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]/60 bg-slate-50 dark:bg-slate-800/20">
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-5 h-5 text-slate-400" />
                      <div>
                        <div className="text-xs font-bold text-app-text">Safari on iPhone 15 Pro</div>
                        <div className="text-[11px] text-app-muted">Pune, Maharashtra, India · 2 days ago</div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">Idle</span>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 4: PRIVACY & DATA EXPORT */}
          {activeTab === 'privacy' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Privacy Controls */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
                <div>
                  <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-500" />
                    Portfolio & Profile Visibility Controls
                  </h3>
                  <p className="text-xs text-app-muted mt-0.5">
                    Control who can view your verified coding stats, benchmark grades, and public portfolio.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'public', label: 'Public Portfolio', desc: 'Visible to anyone with your /p/:slug link' },
                    { id: 'recruiters', label: 'Verified Recruiters Only', desc: 'Accessible only by vetted placement companies' },
                    { id: 'private', label: 'Private (Hidden)', desc: 'Hidden from search and recruiter listings' },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setProfileVisibility(v.id);
                        toast.success(`Profile visibility set to: ${v.label}`);
                      }}
                      className={cn(
                        'p-3.5 rounded-xl border text-left transition-all cursor-pointer',
                        profileVisibility === v.id
                          ? 'border-emerald-500 bg-emerald-500/10 font-bold text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/20'
                          : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:bg-slate-50 dark:hover:bg-[#222E45]/40 text-app-text'
                      )}
                    >
                      <div className="text-xs font-bold">{v.label}</div>
                      <div className="text-[11px] text-app-muted mt-1 leading-snug">{v.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Additional Privacy Toggles */}
                <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#303C50] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">Batch Leaderboard Ranking</div>
                      <div className="text-[11px] text-app-muted">Show your DSA solves and rank on the collegiate leaderboard.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLeaderboardVisible(!leaderboardVisible);
                        toast.info(leaderboardVisible ? 'Leaderboard ranking hidden' : 'Leaderboard ranking enabled');
                      }}
                      className={cn(
                        'w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer',
                        leaderboardVisible ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      )}
                    >
                      <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">AI Telemetry & Diagnostics Opt-In</div>
                      <div className="text-[11px] text-app-muted">Share anonymized error patterns to refine AI study roadmaps.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAiTelemetry(!aiTelemetry);
                        toast.info(aiTelemetry ? 'AI telemetry opted out' : 'AI telemetry opted in');
                      }}
                      className={cn(
                        'w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer',
                        aiTelemetry ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      )}
                    >
                      <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </button>
                  </div>
                </div>
              </Card>

              {/* Data Export Center */}
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
                <div>
                  <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                    <Database className="w-5 h-5 text-emerald-500" />
                    Data Export & Portability
                  </h3>
                  <p className="text-xs text-app-muted mt-0.5">
                    Download a comprehensive offline copy of all your SkillVerse AI data including verified benchmarks and code history.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]/80 bg-slate-50 dark:bg-slate-800/30 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">Complete Student Profile Archive (.JSON)</div>
                      <p className="text-[11px] text-app-muted mt-1">
                        Contains personal details, university coursework, verified skill percentiles, projects, and custom preferences.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={handleExportData}
                      className="mt-4 rounded-xl text-xs font-bold self-start"
                      icon={<Download className="w-4 h-4" />}
                    >
                      Export Profile JSON
                    </Button>
                  </div>

                  <div className="p-4 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]/80 bg-slate-50 dark:bg-slate-800/30 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-bold text-app-text">Verified DSA Code Solutions Archive</div>
                      <p className="text-[11px] text-app-muted mt-1">
                        Export all 140+ accepted algorithmic submissions, runtime test metrics, and streak history.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toast.success('DSA solutions bundle generated (.zip)!')}
                      className="mt-4 rounded-xl text-xs font-bold self-start"
                      icon={<Download className="w-4 h-4" />}
                    >
                      Download Solutions ZIP
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Danger Zone */}
              <Card className="p-6 border-rose-500/30 bg-rose-500/5 space-y-4">
                <div className="flex items-center gap-2 text-rose-500">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="text-base font-bold">Danger Zone</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Actions here are irreversible. Deleting your account removes all verified placement badges, code submissions, and recommendations permanently.
                </p>

                <div className="pt-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowDeleteModal(true)}
                    className="rounded-xl font-bold text-xs"
                    icon={<Trash2 className="w-4 h-4" />}
                  >
                    Delete Account & Purge Data
                  </Button>
                </div>

                {/* Delete Modal */}
                {showDeleteModal && (
                  <div className="p-4 rounded-xl border border-rose-500/40 bg-slate-900 space-y-3">
                    <div className="text-xs font-bold text-rose-400">
                      Type "DELETE" to confirm permanent account removal:
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        value={deleteConfirmationInput}
                        onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                        placeholder="Type DELETE"
                        className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={deleteConfirmationInput !== 'DELETE'}
                        onClick={() => {
                          setShowDeleteModal(false);
                          toast.error('Account deletion requested. Support ticket dispatched.');
                        }}
                        className="rounded-xl text-xs font-bold"
                      >
                        Confirm Permanent Deletion
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowDeleteModal(false)}
                        className="rounded-xl text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 5: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
                <div>
                  <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                    <Bell className="w-5 h-5 text-emerald-500" />
                    Notification Alerts & Channels
                  </h3>
                  <p className="text-xs text-app-muted mt-0.5">
                    Configure which events trigger in-app alerts, browser notifications, and email summaries.
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  {[
                    { key: 'dsaStreak', title: 'Daily DSA Practice Reminders', desc: 'Receive a reminder at 8:00 PM if your daily problem has not been solved yet.' },
                    { key: 'placementDrives', title: 'Campus Placement & Drive Announcements', desc: 'Instant alerts when new Tier-1 hiring drives open for your batch.' },
                    { key: 'aiStudyPlan', title: 'AI Study Assistant Weekly Milestones', desc: 'Updates when new course revision flashcards are ready for review.' },
                    { key: 'assessmentResults', title: 'Skill Benchmark & Assessment Scores', desc: 'Notification when automated test grading and percentiles are finalized.' },
                    { key: 'emailDigest', title: 'Weekly Performance Digest (Email)', desc: 'Consolidated weekly report of hours studied, problems solved, and roadmap progress.' },
                  ].map((n) => (
                    <div key={n.key} className="flex items-center justify-between p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]/80 bg-slate-50 dark:bg-slate-800/20">
                      <div>
                        <div className="text-xs font-bold text-app-text">{n.title}</div>
                        <div className="text-[11px] text-app-muted mt-0.5">{n.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = { ...notifs, [n.key]: !notifs[n.key] };
                          setNotifs(updated);
                          toast.success('Notification preferences updated');
                        }}
                        className={cn(
                          'w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer flex-shrink-0',
                          notifs[n.key] ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                        )}
                      >
                        <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;

