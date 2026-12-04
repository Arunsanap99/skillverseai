import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  BookOpen,
  MessageSquare,
  LifeBuoy,
  Cpu,
  Layers,
  ChevronDown,
  ChevronUp,
  Search,
  ExternalLink,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Code2,
  PlayCircle,
  Video,
  FileText,
  Mail,
  ShieldCheck,
  Activity,
  Terminal,
  Zap,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import {
  SYSTEM_WALKTHROUGHS,
  FAQ_CATEGORIES,
  FAQ_ITEMS,
  SYSTEM_ARCHITECTURE,
  getSavedTickets,
  createSupportTicket,
} from '../services/helpSupportService';
import { toast } from 'sonner';
import { cn } from '../utils/cn';

export const HelpSupportPage = () => {
  const navigate = useNavigate();

  // Navigation tab state: 'guides' | 'faqs' | 'architecture' | 'tickets' | 'videos'
  const [activeTab, setActiveTab] = useState('guides');

  // Search filter query
  const [searchQuery, setSearchQuery] = useState('');

  // Walkthrough active card
  const [selectedWalkthroughId, setSelectedWalkthroughId] = useState(SYSTEM_WALKTHROUGHS[0].id);

  // FAQ filters & active accordion items
  const [selectedFaqCategory, setSelectedFaqCategory] = useState('All');
  const [expandedFaqId, setExpandedFaqId] = useState('faq-1');

  // Tickets state
  const [tickets, setTickets] = useState(getSavedTickets);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('DSA & Coding');
  const [ticketPriority, setTicketPriority] = useState('Medium');
  const [ticketDescription, setTicketDescription] = useState('');
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);

  // Video notification state
  const [videoNotificationSubscribed, setVideoNotificationSubscribed] = useState(false);

  // Filter FAQs based on search and category
  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory =
        selectedFaqCategory === 'All' || item.category === selectedFaqCategory;
      const matchesSearch =
        searchQuery === '' ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedFaqCategory, searchQuery]);

  // Handle support ticket creation
  const handleTicketSubmit = (e) => {
    e.preventDefault();
    if (!ticketSubject.trim()) {
      toast.error('Please enter a ticket subject.');
      return;
    }
    if (!ticketDescription.trim()) {
      toast.error('Please provide a description of your issue or inquiry.');
      return;
    }

    setIsSubmittingTicket(true);
    setTimeout(() => {
      const newTicket = createSupportTicket({
        subject: ticketSubject,
        category: ticketCategory,
        priority: ticketPriority,
        description: ticketDescription,
      });

      if (newTicket) {
        setTickets(getSavedTickets());
        setTicketSubject('');
        setTicketDescription('');
        toast.success(`Support Ticket #${newTicket.id} created successfully! Our engineering team will review it.`);
      }
      setIsSubmittingTicket(false);
    }, 600);
  };

  const activeWalkthrough =
    SYSTEM_WALKTHROUGHS.find((w) => w.id === selectedWalkthroughId) || SYSTEM_WALKTHROUGHS[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
        title="Help & Support"
        description="Platform user guides, FAQs, video tutorials, and technical support assistance."
        breadcrumbs={[{ label: 'System' }, { label: 'Help & Support' }]}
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

      {/* Hero Quick Search & Status Banner */}
      <Card className="p-6 border-emerald-500/20 bg-gradient-to-r from-emerald-500/5 via-app-card to-app-card shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Help & Support Workspace · Systems 100% Operational
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-app-text tracking-tight">
              How can we assist your engineering journey today?
            </h2>
            <p className="text-xs sm:text-sm text-app-muted max-w-2xl">
              Search platform documentation, explore interactive module guides, review system architecture, or open a technical support inquiry.
            </p>
          </div>

          {/* Search Bar */}
          <div className="w-full md:w-80 relative flex-shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search guides, FAQs, concepts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800/90 border border-slate-300 dark:border-[#303C50] rounded-xl text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-[#DCE3EE] dark:border-[#303C50] pb-2 overflow-x-auto">
        {[
          { id: 'guides', label: 'Interactive Walkthroughs', icon: BookOpen },
          { id: 'faqs', label: 'Frequently Asked Questions', icon: HelpCircle },
          { id: 'architecture', label: 'Platform Architecture', icon: Cpu },
          { id: 'tickets', label: 'Support Tickets & Helpdesk', icon: LifeBuoy },
          { id: 'videos', label: 'Video Tutorials', icon: Video, badge: 'Phase 6' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer',
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-[#64748B] dark:text-[#A8B5CA] hover:bg-slate-100 dark:hover:bg-[#222E45]/60 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.2 rounded-full font-semibold',
                    isActive ? 'bg-slate-950/20 text-slate-950' : 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: INTERACTIVE MODULE WALKTHROUGHS */}
      {activeTab === 'guides' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-150">
          {/* Guide Selector List */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-bold text-app-muted uppercase tracking-wider px-1 mb-2">
              Select Module Guide
            </div>
            <div className="flex lg:block gap-2.5 lg:gap-0 lg:space-y-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              {SYSTEM_WALKTHROUGHS.map((guide) => {
                const isSelected = selectedWalkthroughId === guide.id;
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => setSelectedWalkthroughId(guide.id)}
                    className={cn(
                      'shrink-0 w-[210px] lg:w-full text-left p-3 lg:p-3.5 rounded-xl border transition-all cursor-pointer group',
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-[#DCE3EE] dark:border-[#303C50] bg-app-card hover:border-slate-300 dark:hover:border-slate-700'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1 gap-1.5">
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">
                        {guide.category}
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-[#B4BFD6] px-2 py-0.5 rounded-full font-mono font-semibold shrink-0">
                        {guide.badge}
                      </span>
                    </div>
                    <div className="text-xs lg:text-sm font-bold text-app-text group-hover:text-emerald-500 transition-colors truncate">
                      {guide.title}
                    </div>
                    <p className="hidden lg:line-clamp-2 text-[11px] text-app-muted mt-1 leading-relaxed">
                      {guide.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guide Details View */}
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-4 sm:p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4 sm:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCE3EE] dark:border-[#303C50] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
                      {activeWalkthrough.category}
                    </Badge>
                    <span className="text-xs text-app-muted">Interactive Module Guide</span>
                  </div>
                  <h3 className="text-xl font-bold text-app-text mt-1">{activeWalkthrough.title}</h3>
                </div>

                <Button
                  size="sm"
                  onClick={() => navigate(activeWalkthrough.route)}
                  className="rounded-xl text-xs font-bold self-start sm:self-auto"
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  Launch Module
                </Button>
              </div>

              <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
                {activeWalkthrough.description}
              </p>

              {/* Step by Step Breakdown */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-app-text">
                  Recommended Workflow & Steps:
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {activeWalkthrough.steps.map((st) => (
                    <div
                      key={st.step}
                      className="p-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-slate-800/20 flex items-start gap-3.5"
                    >
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 text-xs font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                        {st.step}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-app-text">{st.title}</div>
                        <div className="text-[11px] text-app-muted leading-relaxed">{st.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Essential Keyboard Shortcuts */}
              {activeWalkthrough.keyShortcuts && (
                <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#303C50]">
                  <div className="text-xs font-bold text-app-text uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5 text-emerald-500" />
                    Essential Keyboard Shortcuts:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeWalkthrough.keyShortcuts.map((sc, i) => (
                      <span
                        key={i}
                        className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-300 dark:border-[#303C50] px-2.5 py-1 rounded-lg font-semibold"
                      >
                        {sc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: FREQUENTLY ASKED QUESTIONS */}
      {activeTab === 'faqs' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FAQ_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedFaqCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer',
                  selectedFaqCategory === cat
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
                    : 'text-app-muted hover:text-app-text hover:bg-slate-100 dark:hover:bg-[#222E45]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Accordion List */}
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <Card className="p-8 text-center border-[#DCE3EE] dark:border-[#303C50] bg-app-card">
                <HelpCircle className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                <div className="text-sm font-bold text-app-text">No questions match your filter</div>
                <p className="text-xs text-app-muted mt-1">Try clearing your search query or selecting "All".</p>
              </Card>
            ) : (
              filteredFaqs.map((faq) => {
                const isExpanded = expandedFaqId === faq.id;
                return (
                  <Card
                    key={faq.id}
                    className={cn(
                      'transition-all border bg-app-card overflow-hidden',
                      isExpanded
                        ? 'border-emerald-500/40 shadow-sm'
                        : 'border-[#DCE3EE] dark:border-[#303C50]/80 hover:border-slate-300 dark:hover:border-slate-700'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedFaqId(isExpanded ? null : faq.id)}
                      className="w-full p-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                          {faq.category}
                        </span>
                        <div className="text-sm font-bold text-app-text">{faq.question}</div>
                      </div>
                      <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0 text-slate-400">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1 text-xs text-app-muted leading-relaxed border-t border-slate-100 dark:border-[#303C50]/50 bg-slate-50/50 dark:bg-[#161D2E]/30">
                        {faq.answer}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM ARCHITECTURE & SYSTEM TELEMETRY */}
      {activeTab === 'architecture' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Architecture Pillars */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-500" />
                Platform Architectural Pillars
              </h3>
              <p className="text-xs text-app-muted mt-0.5">
                Engineered for deterministic evaluation, vector semantic retrieval, and low-latency client speech execution.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {SYSTEM_ARCHITECTURE.pillars.map((pil, idx) => (
                <Card key={idx} className="p-4 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-app-text">{pil.title}</span>
                    <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px]">
                      {pil.tag}
                    </Badge>
                  </div>
                  <p className="text-xs text-app-muted leading-relaxed">{pil.description}</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Real-time Telemetry Status */}
          <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-500" />
                  Cluster Telemetry & Operational Health
                </h3>
                <p className="text-xs text-app-muted mt-0.5">
                  Live health checks across cloud gateways, compilation sandboxes, and AI inference nodes.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                All Systems Operational
              </div>
            </div>

            <div className="overflow-x-auto pt-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3EE] dark:border-[#303C50] text-app-muted uppercase font-bold text-[10px]">
                    <th className="py-2.5 pr-4">Service Component</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Latency</th>
                    <th className="py-2.5">30-Day Uptime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#303C50]/60">
                  {SYSTEM_ARCHITECTURE.telemetry.map((t, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-[#222E45]/30">
                      <td className="py-3 pr-4 font-semibold text-app-text">{t.service}</td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-500 dark:text-[#B4BFD6]">{t.latency}</td>
                      <td className="py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">{t.uptime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: SUPPORT TICKETS & HELPDESK */}
      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-150">
          {/* Ticket Submission Form */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
              <div>
                <h3 className="text-base font-bold text-app-text flex items-center gap-2">
                  <LifeBuoy className="w-5 h-5 text-emerald-500" />
                  Submit Support Ticket
                </h3>
                <p className="text-xs text-app-muted mt-0.5">
                  Encountered an issue or have a question about tests, compiler runners, or college placement sync?
                </p>
              </div>

              <form onSubmit={handleTicketSubmit} className="space-y-4 pt-1">
                {/* Subject */}
                <div>
                  <label className="text-xs font-bold text-app-text block mb-1">Subject</label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Brief summary of your inquiry..."
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                {/* Category & Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Category / Module</label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value)}
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      <option value="DSA & Coding">DSA & Coding Sandbox</option>
                      <option value="Communication Coach">Communication Coach</option>
                      <option value="AI Study Assistant">AI Study Assistant (RAG)</option>
                      <option value="AI Career Advisor">AI Career Advisor</option>
                      <option value="Campus Placement">Campus Placement Drives</option>
                      <option value="Account & Security">Account & Security</option>
                      <option value="Other">Other Inquiries</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-app-text block mb-1">Priority</label>
                    <select
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value)}
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      <option value="Low">Low (General guidance)</option>
                      <option value="Medium">Medium (Standard question)</option>
                      <option value="High">High (Blocking study progress)</option>
                      <option value="Urgent">Urgent (Placement drive deadline)</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="text-xs font-bold text-app-text block mb-1">Detailed Description</label>
                  <textarea
                    rows={4}
                    value={ticketDescription}
                    onChange={(e) => setTicketDescription(e.target.value)}
                    placeholder="Provide details, test case numbers, or error messages..."
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-[#303C50] rounded-xl px-3 py-2 text-xs text-app-text focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmittingTicket}
                  className="rounded-xl font-bold text-xs"
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  {isSubmittingTicket ? 'Submitting...' : 'Dispatch Support Ticket'}
                </Button>
              </form>
            </Card>
          </div>

          {/* Active Tickets List */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-6 border-[#DCE3EE] dark:border-[#303C50] bg-app-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-app-text">My Active Tickets</h3>
                  <p className="text-xs text-app-muted">Track engineering resolution logs.</p>
                </div>
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
                  {tickets.length} Logged
                </Badge>
              </div>

              <div className="space-y-3 pt-1">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl border border-[#DCE3EE] dark:border-[#303C50]/80 bg-slate-50 dark:bg-slate-800/30 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        #{t.id}
                      </span>
                      <span
                        className={cn(
                          'text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider',
                          t.status === 'Resolved'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                            : t.status === 'In Progress'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                            : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                        )}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-app-text">{t.subject}</div>

                    <div className="flex items-center gap-2 text-[11px] text-app-muted">
                      <span>{t.category}</span>
                      <span>·</span>
                      <span>{t.createdAt}</span>
                    </div>

                    {t.resolutionNotes && (
                      <div className="mt-2 p-2 rounded-lg bg-slate-100 dark:bg-[#161D2E] border border-[#DCE3EE] dark:border-[#303C50] text-[11px] text-[#64748B] dark:text-[#A8B5CA]">
                        <span className="font-bold text-emerald-500">Support Response: </span>
                        {t.resolutionNotes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Direct Contact Card */}
            <Card className="p-4 border-[#DCE3EE] dark:border-[#303C50] bg-app-card text-xs space-y-2">
              <div className="font-bold text-app-text flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-500" />
                Direct Communication Channels
              </div>
              <div className="text-app-muted text-[11px] space-y-1">
                <div>Email: <span className="font-mono text-emerald-600 dark:text-emerald-400">support@skillverse.ai</span></div>
                <div>Priority Placement Hotline: <span className="font-mono text-app-text">+91 20 6890-4400</span></div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 5: VIDEO TUTORIALS (BUILD LATER AS REQUESTED) */}
      {activeTab === 'videos' && (
        <Card className="p-8 border-[#DCE3EE] dark:border-[#303C50] bg-app-card text-center space-y-4 animate-in fade-in duration-150">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-500">
            <Video className="w-7 h-7" />
          </div>

          <div className="max-w-lg mx-auto space-y-2">
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs">
              Phase 6 · Recording In Production
            </Badge>
            <h3 className="text-lg font-bold text-app-text">Video Tutorials & Masterclasses (Coming Soon)</h3>
            <p className="text-xs text-app-muted leading-relaxed">
              Our engineering mentors and placement directors are currently recording high-definition video walkthroughs and algorithmic coding masterclasses.
            </p>
          </div>

          {/* Planned Episode Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2 text-left">
            {[
              { ep: 'EP 01', title: 'Blind 75 & NeetCode 150 Masterclass', dur: '45 mins' },
              { ep: 'EP 02', title: 'RAG Syllabus Vector Ingestion', dur: '30 mins' },
              { ep: 'EP 03', title: 'Executive Voice & Pitch Coaching', dur: '25 mins' },
            ].map((v) => (
              <div key={v.ep} className="p-3 rounded-xl border border-[#DCE3EE] dark:border-[#303C50] bg-slate-50 dark:bg-slate-800/30">
                <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">{v.ep}</span>
                <div className="text-xs font-bold text-app-text mt-1">{v.title}</div>
                <span className="text-[10px] text-app-muted mt-1 block font-mono">{v.dur} · In Studio</span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Button
              size="sm"
              variant={videoNotificationSubscribed ? 'secondary' : 'primary'}
              onClick={() => {
                setVideoNotificationSubscribed(true);
                toast.success('Subscribed! You will be notified as soon as video masterclasses launch.');
              }}
              className="rounded-xl font-bold text-xs"
              icon={<PlayCircle className="w-4 h-4" />}
            >
              {videoNotificationSubscribed ? 'Subscribed to Video Notifications' : 'Notify Me When Videos Are Available'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default HelpSupportPage;

