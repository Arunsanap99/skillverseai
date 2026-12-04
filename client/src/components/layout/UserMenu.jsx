import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, User, Settings, LogOut, ShieldCheck, Sun, Moon, Monitor } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useTheme } from '../../hooks/useTheme';
import { useClickOutside } from '../../hooks/useClickOutside';
import { toast } from 'sonner';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export const UserMenu = () => {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { user: prefUser } = usePreferencesStore();
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useClickOutside(() => setIsOpen(false));

  const name = authUser?.displayName || authUser?.name || prefUser?.name || 'Student User';
  const role = authUser?.role || prefUser?.role || 'student';
  const email = authUser?.email || prefUser?.email || '';
  const avatarUrl =
    authUser?.photoURL ||
    prefUser?.avatarUrl ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80';

  const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
  const isAdmin = Boolean(
    authUser?.role === 'admin' ||
      authUser?.admin === true ||
      role === 'admin' ||
      (import.meta.env.DEV && typeof sessionStorage !== 'undefined' && sessionStorage.getItem('skillverse_demo_role') === 'admin')
  );

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    toast.success('Signed out safely');
    navigate('/', { replace: true });
  };

  return (
    <div ref={containerRef} className="relative select-none">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="User account menu"
        aria-expanded={isOpen}
        className="flex items-center gap-2 p-1 pl-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#23314D] transition-colors border border-transparent hover:border-slate-200 dark:hover:border-white/[0.08] focus:outline-none focus:ring-1 focus:ring-emerald-500/40 cursor-pointer"
      >
        <div className="hidden sm:flex flex-col text-right">
          <span className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
            {name}
          </span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
            {formattedRole}
          </span>
        </div>

        <img
          src={avatarUrl}
          alt={name}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover ring-1 ring-emerald-500/30 flex-shrink-0"
        />

        <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-[#B4BFD6]" />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-[#34435E] bg-white dark:bg-[#161E32] text-slate-900 dark:text-[#EDEDED] shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* User Info Header */}
          <div className="px-4 py-2 border-b border-slate-100 dark:border-[#34435E]">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{name}</p>
            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">{email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-medium">
              <ShieldCheck className="w-3 h-3" />
              <span>{formattedRole} Account</span>
            </div>
          </div>

          {/* Links */}
          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/app/learning/student-profile');
              }}
              className="w-full px-4 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D] flex items-center gap-2.5 transition-colors cursor-pointer group"
            >
              <User className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors" />
              <span>Student Profile</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/app/system/settings');
              }}
              className="w-full px-4 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D] flex items-center gap-2.5 transition-colors cursor-pointer group"
            >
              <Settings className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors" />
              <span>Settings</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/admin');
                }}
                className="w-full px-4 py-2 text-left text-xs font-semibold text-indigo-600 dark:text-[#748BFF] hover:bg-indigo-50 dark:hover:bg-[#23314D] flex items-center gap-2.5 transition-colors cursor-pointer group"
              >
                <ShieldCheck className="w-4 h-4 text-indigo-500 dark:text-[#748BFF] transition-colors" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>

          {/* Theme Selector with Icons inside User Menu */}
          <div className="px-3 py-2 border-t border-slate-100 dark:border-[#34435E]">
            <span className="text-[10px] text-slate-500 dark:text-[#B4BFD6] uppercase tracking-wider font-semibold block mb-1.5">
              Theme Mode
            </span>
            <div className="grid grid-cols-2 gap-1">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#23314D]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-[#34435E] pt-1">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full px-4 py-2 text-left text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors cursor-pointer font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
