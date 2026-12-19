import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import {
  useSkillioCapabilities,
  registerScreenDataProvider,
  unregisterScreenDataProvider,
} from '../services/skillioCapabilityRegistry';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { useStudentProfileStore } from '../stores/useStudentProfileStore';
import { toast } from 'sonner';
import {
  Building2,
  Calendar,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  Users,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  Send,
  AlertCircle,
} from 'lucide-react';

const INITIAL_DRIVES = [
  {
    id: 'drive-1',
    company: 'Google',
    role: 'Software Engineer (University Graduate)',
    ctcLpa: '32.5 LPA',
    minCgpa: 8.0,
    maxBacklogs: 0,
    eligibleBranches: ['Computer Science', 'Information Technology', 'Electronics & Comm.'],
    registrationDeadline: '2026-11-20',
    driveDate: '2026-11-28',
    status: 'Upcoming',
    rounds: [
      { name: 'Online Coding Assessment (LeetCode Hard)', date: 'Nov 28' },
      { name: 'Technical Interview Round 1 (DSA & Systems)', date: 'Dec 02' },
      { name: 'Googliness & Leadership Round', date: 'Dec 05' },
    ],
    applied: true,
    applicationStatus: 'Eligible & Registered',
  },
  {
    id: 'drive-2',
    company: 'Microsoft',
    role: 'Software Development Engineer (Full Stack)',
    ctcLpa: '26.0 LPA',
    minCgpa: 7.5,
    maxBacklogs: 0,
    eligibleBranches: ['Computer Science', 'Information Technology', 'Data Science', 'Electrical'],
    registrationDeadline: '2026-11-25',
    driveDate: '2026-12-04',
    status: 'Upcoming',
    rounds: [
      { name: 'Online Assessment (Algorithms & Debugging)', date: 'Dec 04' },
      { name: 'Technical Round 1', date: 'Dec 08' },
      { name: 'AA Technical Interview', date: 'Dec 11' },
    ],
    applied: false,
    applicationStatus: 'Not Registered',
  },
  {
    id: 'drive-3',
    company: 'Amazon',
    role: 'SDE 1 (Cloud & Distributed Computing)',
    ctcLpa: '28.0 LPA',
    minCgpa: 7.0,
    maxBacklogs: 1,
    eligibleBranches: ['All Engineering Branches'],
    registrationDeadline: '2026-11-18',
    driveDate: '2026-11-24',
    status: 'Ongoing',
    rounds: [
      { name: 'CodeSignal Assessment (DSA)', date: 'Nov 24' },
      { name: 'Loop Interview 1', date: 'Nov 29' },
      { name: 'Bar Raiser Round', date: 'Dec 02' },
    ],
    applied: true,
    applicationStatus: 'Shortlisted for Round 1',
  },
  {
    id: 'drive-4',
    company: 'Goldman Sachs',
    role: 'Quantitative Engineering Analyst',
    ctcLpa: '24.0 LPA',
    minCgpa: 8.5,
    maxBacklogs: 0,
    eligibleBranches: ['Computer Science', 'Mathematics & Computing'],
    registrationDeadline: '2026-11-15',
    driveDate: '2026-11-22',
    status: 'Upcoming',
    rounds: [
      { name: 'Aptitude & Math Reasoning', date: 'Nov 22' },
      { name: 'DSA & Systems Design', date: 'Nov 26' },
      { name: 'Partner Round', date: 'Nov 30' },
    ],
    applied: false,
    applicationStatus: 'Not Registered',
  },
];

export const PlacementDashboardPage = () => {
  const { profile } = useStudentProfileStore();
  const [drives, setDrives] = useState(INITIAL_DRIVES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDrive, setSelectedDrive] = useState(null);

  useEffect(() => {
    registerScreenDataProvider('placement_dashboard', () => ({
      drivesCount: drives.length,
      searchQuery,
      drives: drives.map((d) => ({ company: d.company, role: d.role, status: d.status, applied: d.applied })),
    }));
    return () => unregisterScreenDataProvider('placement_dashboard');
  }, [drives, searchQuery]);

  useSkillioCapabilities('placement_dashboard', {
    search_drives: (q) => {
      setSearchQuery(String(q || ''));
      return true;
    },
    clearFilters: () => {
      setSearchQuery('');
      return true;
    },
  });

  const studentCgpa = profile?.cgpa || 8.4;
  const studentBranch = profile?.branch || 'Computer Science';
  const studentBacklogs = 0;

  // Deterministic Eligibility Checker
  const checkEligibility = (drive) => {
    const reasons = [];
    if (studentCgpa < drive.minCgpa) {
      reasons.push(`CGPA (${studentCgpa}) is below required ${drive.minCgpa}`);
    }
    if (studentBacklogs > drive.maxBacklogs) {
      reasons.push(`Backlogs exceed limit of ${drive.maxBacklogs}`);
    }
    const isBranchMatch =
      drive.eligibleBranches.includes('All Engineering Branches') ||
      drive.eligibleBranches.some((b) => studentBranch.toLowerCase().includes(b.toLowerCase()) || b.toLowerCase().includes(studentBranch.toLowerCase()));

    if (!isBranchMatch) {
      reasons.push(`Branch '${studentBranch}' is not in approved list`);
    }

    return {
      isEligible: reasons.length === 0,
      reasons,
    };
  };

  const handleRegister = (driveId) => {
    setDrives((prev) =>
      prev.map((d) => (d.id === driveId ? { ...d, applied: true, applicationStatus: 'Eligible & Registered' } : d))
    );
    setSelectedDrive(null);
    toast.success('Practice registration added.');
  };

  const filteredDrives = drives.filter(
    (d) =>
      d.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="Campus placements"
        subtitle="Explore sample drives and eligibility. Practice registrations last until you leave this page."
      >
        <div className="flex items-center gap-2">
          <Badge variant="brand" size="md">
            Placement Season 2026–27
          </Badge>
        </div>
      </PageHeader>

      {/* Institutional Placement Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 border-y border-app-border py-5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-app-muted text-[13px] font-medium">
            <span>Highest Offer</span>
            <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-app-text">₹52 LPA</div>
          <span className="block text-xs leading-5 text-app-muted">International / Tier-1</span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-app-muted text-[13px] font-medium">
            <span>Average CTC</span>
            <Award className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-app-text">₹18.4 LPA</div>
          <span className="block text-xs leading-5 text-app-muted">Engineering batch</span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-app-muted text-[13px] font-medium">
            <span>Placement Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-app-text">92.6%</div>
          <span className="block text-xs leading-5 text-app-muted">420 of 453 placed</span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-app-muted text-[13px] font-medium">
            <span>Upcoming Drives</span>
            <Calendar className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-app-text">14</div>
          <span className="block text-xs leading-5 text-app-muted">Scheduled this semester</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-app-muted">
        <h2 className="w-full md:w-auto font-semibold text-app-text">Your eligibility details</h2>
        <span>CGPA {studentCgpa}</span>
        <span>{studentBranch}</span>
        <span>{studentBacklogs} backlogs</span>
      </div>

      {/* Search Bar */}
      <div className="max-w-md">
        <Input
          aria-label="Filter by company or role"
          placeholder="Company or role"
          leftIcon={<Search className="w-4 h-4" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Drives Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredDrives.map((drive) => {
          const { isEligible, reasons } = checkEligibility(drive);

          return (
            <Card key={drive.id} hover className="p-5 sm:p-6 transition-all">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Info */}
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-app-text">{drive.role}</h3>
                    <Badge variant={isEligible ? 'brand' : 'error'} size="sm">
                      {isEligible ? 'Eligible' : 'Not Eligible'}
                    </Badge>
                    <Badge variant="outline" size="sm">
                      {drive.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-app-muted">
                    <span className="flex items-center gap-1 font-semibold text-app-text">
                      <Building2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      {drive.company}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      Package: {drive.ctcLpa}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Deadline: {drive.registrationDeadline}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Drive Date: {drive.driveDate}
                    </span>
                  </div>

                  {/* Eligibility Criteria Tags */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1">
                    <span className="text-app-muted">Gate Criteria:</span>
                    <span className="px-2 py-1 rounded-md bg-app-input text-app-muted">
                      Min CGPA: {drive.minCgpa}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-app-input text-app-muted">
                      Backlogs Allowed: {drive.maxBacklogs}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-app-input text-app-muted">
                      Branches: {drive.eligibleBranches.join(', ')}
                    </span>
                  </div>

                  {/* Ineligibility alerts if any */}
                  {!isEligible && (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{reasons.join(' • ')}</span>
                    </div>
                  )}

                  {/* Multi-Round Stepper */}
                  <div className="pt-2">
                    <span className="text-[11px] font-semibold text-app-muted block mb-1">
                      Selection Process:
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {drive.rounds.map((round, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-md bg-app-navbar border border-app-border text-app-muted flex items-center gap-1.5"
                        >
                          <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] flex items-center justify-center font-bold">
                            {idx + 1}
                          </span>
                          {round.name} ({round.date})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-app-border">
                  <div className="text-right hidden lg:block text-xs">
                    <div className="text-app-muted">Current Status</div>
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400">{drive.applicationStatus}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {drive.applied ? (
                      <Button variant="secondary" size="sm" disabled>
                        <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-700 dark:text-emerald-400" />
                        Registered
                      </Button>
                    ) : (
                      <Button
                        variant={isEligible ? 'primary' : 'secondary'}
                        size="sm"
                        disabled={!isEligible}
                        onClick={() => setSelectedDrive(drive)}
                      >
                        Register for Drive
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Registration Confirmation Modal */}
      {selectedDrive && (
        <div className="fixed inset-0 !mt-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <Card className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-app-border pb-3">
              <div>
                <h3 className="text-base font-bold text-app-text">Register for Campus Drive</h3>
                <p className="text-xs text-app-muted">{selectedDrive.company} — {selectedDrive.role}</p>
              </div>
              <button aria-label="Close registration" onClick={() => setSelectedDrive(null)} className="text-app-muted p-1">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-app-navbar rounded-xl border border-app-border space-y-1.5">
                <div className="font-semibold text-app-text">Verified Eligibility Status:</div>
                <div className="text-emerald-700 dark:text-emerald-400 font-bold">✓ Criteria Passed (CGPA: {studentCgpa}, Branch: {studentBranch})</div>
                <div className="text-app-muted">Package Offered: {selectedDrive.ctcLpa}</div>
                <div className="text-app-muted">Assessment Date: {selectedDrive.driveDate}</div>
              </div>

              <p className="text-app-muted leading-relaxed">
                This is a practice registration for {selectedDrive.company}. Your details stay on this page.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setSelectedDrive(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleRegister(selectedDrive.id)}>
                <Send className="w-3.5 h-3.5 mr-1" />
                Confirm practice
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PlacementDashboardPage;

