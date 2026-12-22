import React, { useState } from 'react';
import { UserAvatar } from '../common/UserAvatar';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, User, Settings, LogOut, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useTheme } from '../../hooks/useTheme';
import { useClickOutside } from '../../hooks/useClickOutside';
import { toast } from 'sonner';
import { THEME_OPTIONS } from '../ui/ThemeToggle';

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
  const avatarUrl = authUser?.photoURL || prefUser?.avatarUrl;

  const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
  const isAdmin = Boolean(
    authUser?.role === 'admin' ||
      authUser?.admin === true ||
      role === 'admin'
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
        className="flex items-center gap-2 p-1 sm:pl-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#23314D] transition-colors border border-transparent hover:border-slate-200 dark:hover:border-white/[0.08] focus:outline-none focus:ring-1 focus:ring-emerald-500/40 cursor-pointer"
      >
        <div className="hidden min-[1360px]:flex max-w-32 flex-col items-end">
          <span className="truncate max-w-full text-[13px] font-semibold text-app-text leading-tight">
            {name}
          </span>
          <span className="text-[11px] text-app-muted font-medium">
            {formattedRole}
          </span>
        </div>

        <UserAvatar name={name} src={avatarUrl} className="w-7 h-7 sm:w-8 sm:h-8 rounded-full text-xs ring-1 ring-app-border" />
        <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-app-muted" />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Account menu"
          onKeyDown={event => {
            if (event.key === 'Escape') {
              setIsOpen(false);
              containerRef.current?.querySelector('button')?.focus();
            }
          }}
          className="absolute -right-9 sm:right-0 mt-2 w-80 sm:w-72 max-w-[calc(100vw-2.5rem)] max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain rounded-2xl border border-app-border bg-app-card text-app-text shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 max-sm:[&_button]:min-h-11 max-sm:[&_button]:text-[13px]"
        >
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-app-border">
            <p className="text-sm font-semibold text-app-text truncate">{name}</p>
            <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">{email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium">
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
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-app-input p-1">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = (theme === 'midnight' ? 'dark' : theme === 'auto' ? 'system' : theme) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTheme(opt.id)}
                    className={`flex items-center justify-center gap-1 px-1 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-app-card text-purple-primary font-semibold shadow-sm ring-1 ring-app-border'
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
