import React, { useState } from 'react';
import { Bell, CheckCheck, Sparkles, Calendar, Award } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { cn } from '../../utils/cn';

export const NotificationMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useClickOutside(() => setIsOpen(false));

  const [notifications, setNotifications] = useState([
    {
      id: '1',
      title: 'Roadmap Milestone Scheduled',
      description: 'Your Graph Traversal & Dijkstra milestone is due this Friday.',
      time: '15m ago',
      unread: true,
      type: 'event',
    },
    {
      id: '2',
      title: 'Google Cloud Drive Criteria Verified',
      description: 'Eligibility passed for SDE-1 role (Required CGPA: 8.5+).',
      time: '2h ago',
      unread: true,
      type: 'alert',
    },
    {
      id: '3',
      title: 'AI Resume Keyword Recommendation',
      description: 'Add "Distributed Caching" and "Kubernetes" to improve ATS heuristic score.',
      time: '1d ago',
      unread: false,
      type: 'ai',
    },
  ]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="View notifications"
        aria-expanded={isOpen}
        className="p-2 rounded-lg text-app-muted hover:text-app-text hover:bg-app-hover transition-colors relative focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-app-navbar" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-app-card border border-app-border shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between px-4 py-3 border-b border-app-border bg-app-navbar/50">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-xs text-app-text">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-950 font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-app-border/40">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-app-muted">
                No notifications right now
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    'p-3.5 flex gap-3 items-start transition-colors hover:bg-app-hover/50',
                    item.unread && 'bg-emerald-500/5'
                  )}
                >
                  <div className="mt-0.5 p-2 rounded-lg bg-emerald-500/10 text-emerald-400 flex-shrink-0">
                    {item.type === 'ai' ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : item.type === 'alert' ? (
                      <Award className="w-3.5 h-3.5" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-app-text leading-tight">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-app-muted mt-1 leading-snug">
                      {item.description}
                    </p>
                    <span className="text-[10px] text-app-muted/60 mt-1.5 block">
                      {item.time}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

