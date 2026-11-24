import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Tooltip } from '../ui/Tooltip';
import { cn } from '../../utils/cn';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from 'sonner';

export const SidebarItem = ({ item, collapsed, onNavigate }) => {
  const Icon = item.icon;
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const handleLogoutClick = async (e) => {
    e.preventDefault();
    if (onNavigate) onNavigate();
    await logout();
    toast.success('Signed out safely');
    navigate('/', { replace: true });
  };

  if (item.id === 'logout') {
    const logoutContent = (
      <button
        type="button"
        onClick={handleLogoutClick}
        aria-label="Sign Out"
        className={cn(
          'group relative w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-all duration-150 select-none outline-none focus-visible:ring-1 focus-visible:ring-rose-500/50 cursor-pointer text-rose-400 hover:text-rose-300 hover:bg-rose-500/10',
          collapsed && 'justify-center px-1.5 py-2'
        )}
      >
        <Icon className="w-3.5 h-3.5 flex-shrink-0 transition-transform duration-150 group-hover:scale-105" />
        {!collapsed && <span className="truncate flex-1 text-left tracking-tight">{item.name}</span>}
      </button>
    );

    if (collapsed) {
      return (
        <Tooltip content="Sign Out" position="right">
          {logoutContent}
        </Tooltip>
      );
    }
    return logoutContent;
  }

  const content = (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-all duration-150 select-none outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50',
          isActive
            ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm shadow-emerald-500/20'
            : 'text-app-muted hover:text-app-text hover:bg-app-hover',
          collapsed && 'justify-center px-1.5 py-2'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'w-3.5 h-3.5 flex-shrink-0 transition-transform duration-150 group-hover:scale-105',
              isActive ? 'text-slate-950 stroke-[2.5]' : 'text-app-muted group-hover:text-emerald-400'
            )}
          />

          {!collapsed && (
            <span className="truncate flex-1 text-left tracking-tight">{item.name}</span>
          )}

          {!collapsed && item.badge && (
            <span
              className={cn(
                'text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider',
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              )}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip content={item.name} position="right">
        {content}
      </Tooltip>
    );
  }

  return content;
};
