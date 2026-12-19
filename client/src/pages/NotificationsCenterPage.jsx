import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PageHeader } from '../components/ui/PageHeader';
import { toast } from 'sonner';
import {
  Bell,
  CheckCircle2,
  Calendar,
  Building2,
  Sparkles,
  AlertTriangle,
  Info,
  CheckCheck,
  Trash2,
  Clock,
  ArrowRight,
  Filter,
  Sliders,
  Mail,
  Smartphone,
  Shield,
  Volume2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Google Campus Drive Registration Deadline Tomorrow',
    message: 'University placement drive for SWE Graduate (32.5 LPA) closes registrations on Nov 20, 2026 at 11:59 PM.',
    category: 'drives', // 'drives' | 'interviews' | 'ai' | 'system'
    timestamp: '10 minutes ago',
    read: false,
    urgent: true,
    actionUrl: '/app/placement/dashboard',
    actionText: 'View Drive',
  },
  {
    id: 'notif-2',
    title: 'Round 1 Mock Interview Feedback Available',
    message: 'AI Interviewer has finalized your System Design evaluation report: Score 88/100 with 3 actionable improvements.',
    category: 'ai',
    timestamp: '2 hours ago',
    read: false,
    urgent: false,
    actionUrl: '/app/career/mock-interviews',
    actionText: 'Review Score',
  },
  {
    id: 'notif-3',
    title: 'Upcoming Interview with Swiggy',
    message: 'Technical Round 1 for Full Stack Intern is confirmed for tomorrow at 2:00 PM IST via Google Meet.',
    category: 'interviews',
    timestamp: '5 hours ago',
    read: false,
    urgent: true,
    actionUrl: '/app/career/job-matching',
    actionText: 'Check Status',
  },
  {
    id: 'notif-4',
    title: 'New High-Match Job Alert: Stripe Frontend Engineer',
    message: 'Your verified skill profile matched 94% with Stripe React / Next.js engineering requisitions in Bengaluru.',
    category: 'ai',
    timestamp: '1 day ago',
    read: true,
    urgent: false,
    actionUrl: '/app/career/job-matching',
    actionText: 'Explore Role',
  },
  {
    id: 'notif-5',
    title: 'Curriculum Milestone Complete: Dynamic Programming',
    message: 'You have completed all 15 assigned LeetCode Medium/Hard DP patterns with verified test runs.',
    category: 'system',
    timestamp: '2 days ago',
    read: true,
    urgent: false,
    actionUrl: '/app/learning/dsa-platform',
    actionText: 'Continue DSA',
  },
  {
    id: 'notif-6',
    title: 'Placement Cell Announcement: Goldman Sachs PPT',
    message: 'Pre-Placement Talk scheduled at Campus Auditorium A & Virtual Live Stream on Nov 22 at 5:00 PM.',
    category: 'drives',
    timestamp: '3 days ago',
    read: true,
    urgent: false,
    actionUrl: '/app/placement/dashboard',
    actionText: 'Placement Info',
  },
];

const CATEGORY_TABS = [
  { id: 'all', label: 'All Notifications' },
  { id: 'unread', label: 'Unread' },
  { id: 'drives', label: 'Campus Drives' },
  { id: 'interviews', label: 'Interviews' },
  { id: 'ai', label: 'AI Insights' },
  { id: 'system', label: 'System' },
];

export const NotificationsCenterPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [activeCategory, setActiveCategory] = useState('all');
  const [showSettings, setShowSettings] = useState(false);

  // Notification Preferences State
  const [preferences, setPreferences] = useState({
    inAppDriveAlerts: true,
    inAppInterviewReminders: true,
    inAppAiRecommendations: true,
    emailDailyDigest: true,
    emailInstantDriveAlerts: true,
    smsEmergencyAlerts: true,
    soundAlerts: false,
  });

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeCategory === 'unread') return !item.read;
      if (activeCategory === 'all') return true;
      return item.category === activeCategory;
    });
  }, [notifications, activeCategory]);

  const handleMarkAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked as read');
  };

  const handleDelete = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    toast.info('Notification dismissed');
  };

  const handleTogglePref = (key) => {
    setPreferences((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      toast.success('Notification preferences updated');
      return updated;
    });
  };

  const getCategoryIcon = (category, urgent) => {
    if (urgent) return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    switch (category) {
      case 'drives':
        return <Building2 className="w-4 h-4 text-indigo-400" />;
      case 'interviews':
        return <Calendar className="w-4 h-4 text-emerald-400" />;
      case 'ai':
        return <Sparkles className="w-4 h-4 text-cyan-400" />;
      default:
        return <Info className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Notifications"
        description="Preview sample updates for campus drives, interviews and assessments."
      >
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllAsRead}>
              <CheckCheck className="w-4 h-4 mr-1.5 text-emerald-400" />
              Mark All Read ({unreadCount})
            </Button>
          )}
          <Button
            variant={showSettings ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowSettings(!showSettings)}
          >
            <Sliders className="w-4 h-4 mr-1.5" />
            {showSettings ? 'Back to Feed' : 'Preferences'}
          </Button>
        </div>
      </PageHeader>

      {/* Main Grid: Feed or Preferences */}
      {!showSettings ? (
        <div className="space-y-5">
          {/* Category Filter Tabs */}
          <select
            aria-label="Notification category"
            value={activeCategory}
            onChange={(event) => setActiveCategory(event.target.value)}
            className="lg:hidden w-full h-11 px-3 rounded-lg border border-app-border text-app-text bg-app-card text-sm"
          >
            {CATEGORY_TABS.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
          </select>
          <div className="hidden lg:flex flex-wrap items-center gap-2 border-b border-app-border pb-3">
            {CATEGORY_TABS.map((tab) => {
              const count =
                tab.id === 'unread'
                  ? unreadCount
                  : tab.id === 'all'
                  ? notifications.length
                  : notifications.filter((n) => n.category === tab.id).length;

              return (
                <button
                  key={tab.id}
                  aria-pressed={activeCategory === tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                    activeCategory === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-app-bg text-app-muted hover:text-app-text border border-app-border'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      activeCategory === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-app-card text-app-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Notifications Feed */}
          <div className="space-y-3">
            {filteredNotifications.map((notif) => (
              <Card
                key={notif.id}
                className={`p-4 sm:p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 border ${
                  !notif.read
                    ? 'border-indigo-400/50 bg-app-card'
                    : 'border-app-border bg-app-card'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      notif.urgent
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-app-navbar border-app-border'
                    }`}
                  >
                    {getCategoryIcon(notif.category, notif.urgent)}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`text-sm font-bold ${
                          !notif.read ? 'text-app-text' : 'text-app-muted font-medium'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                      )}
                      {notif.urgent && (
                        <Badge variant="amber" className="text-[10px] py-0 px-1.5">
                          Urgent
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs text-app-muted leading-relaxed max-w-2xl">
                      {notif.message}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-app-muted pt-0.5">
                      <Clock className="w-3 h-3 text-app-muted" />
                      <span>{notif.timestamp}</span>
                      <span>•</span>
                      <span className="capitalize">{notif.category}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-app-border justify-between md:justify-end">
                  {!notif.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMarkAsRead(notif.id)}
                      className="text-xs text-app-muted hover:text-app-text"
                    >
                      Mark Read
                    </Button>
                  )}

                  {notif.actionUrl && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        handleMarkAsRead(notif.id);
                        navigate(notif.actionUrl);
                      }}
                    >
                      {notif.actionText || 'View'}
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  )}

                  <button
                    onClick={() => handleDelete(notif.id)}
                    className="p-1.5 text-app-muted hover:text-rose-400 rounded-lg transition-colors"
                    title="Dismiss notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}

            {filteredNotifications.length === 0 && (
              <Card className="p-12 text-center space-y-3">
                <Bell className="w-12 h-12 mx-auto text-app-muted" />
                <h4 className="font-bold text-app-text text-base">You are all caught up!</h4>
                <p className="text-xs text-app-muted max-w-sm mx-auto">
                  No notifications match your current filter. You will be alerted immediately when new placement drives or interview slots open.
                </p>
                {activeCategory !== 'all' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveCategory('all')}
                  >
                    Show All Notifications
                  </Button>
                )}
              </Card>
            )}
          </div>
        </div>
      ) : (
        /* NOTIFICATION PREFERENCES PANEL */
        <div className="max-w-3xl space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <h3 className="font-bold text-app-text text-base">In-App Notification Alerts</h3>
              <p className="text-xs text-app-muted">Choose which real-time notifications show in your portal workspace</p>
            </div>

            <div className="space-y-3 divide-y divide-app-border text-sm">
              <div className="pt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-app-text">Placement Drive Deadlines</div>
                  <div className="text-xs text-app-muted">Get 24h & 2h alerts before college drive registration cutoffs</div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Campus drive alerts"
                  checked={preferences.inAppDriveAlerts}
                  onChange={() => handleTogglePref('inAppDriveAlerts')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-app-text">Interview Calls & Slot Reminders</div>
                  <div className="text-xs text-app-muted">Receive live alerts when recruiters schedule or reschedule rounds</div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Interview reminders"
                  checked={preferences.inAppInterviewReminders}
                  onChange={() => handleTogglePref('inAppInterviewReminders')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-app-text">AI Skill & Recommendation Insights</div>
                  <div className="text-xs text-app-muted">Weekly updates on verified skill score improvements and matching roles</div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Skill recommendations"
                  checked={preferences.inAppAiRecommendations}
                  onChange={() => handleTogglePref('inAppAiRecommendations')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-5">
            <div>
              <h3 className="font-bold text-app-text text-base">External Delivery Channels</h3>
              <p className="text-xs text-app-muted">Configure email digests and urgent SMS alerts</p>
            </div>

            <div className="space-y-3 divide-y divide-app-border text-sm">
              <div className="pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                  <div>
                    <div className="font-medium text-app-text">Instant Email for New Placement Drives</div>
                    <div className="text-xs text-app-muted">Sent immediately when an eligible drive is published</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Instant email alerts"
                  checked={preferences.emailInstantDriveAlerts}
                  onChange={() => handleTogglePref('emailInstantDriveAlerts')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                  <div>
                    <div className="font-medium text-app-text">Daily Career Digest</div>
                    <div className="text-xs text-app-muted">Summary of high-match job openings sent every morning at 8:00 AM</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Daily career digest"
                  checked={preferences.emailDailyDigest}
                  onChange={() => handleTogglePref('emailDailyDigest')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-medium text-app-text">SMS for Critical Interview Updates</div>
                    <div className="text-xs text-app-muted">Direct SMS notifications for same-day schedule updates and emergency venue changes</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="SMS interview updates"
                  checked={preferences.smsEmergencyAlerts}
                  onChange={() => handleTogglePref('smsEmergencyAlerts')}
                  className="w-4 h-4 shrink-0 accent-indigo-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default NotificationsCenterPage;

