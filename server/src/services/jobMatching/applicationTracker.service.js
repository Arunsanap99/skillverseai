import { env } from '../../config/env.js';
import { jobMatchingDb, JM_COLLECTIONS } from './jobMatchingDb.service.js';
import { isSafeExternalUrl } from '../recruitment/security.js';

export const APPLICATION_STATUSES = [
  'saved',
  'interested',
  'preparing',
  'ready_to_apply',
  'applied',
  'assessment_scheduled',
  'assessment_completed',
  'interview_scheduled',
  'interviewing',
  'interview_completed',
  'offer_received',
  'accepted',
  'rejected',
  'withdrawn',
  'expired',
  'archived',
];

const LEGACY_STATUS_MAP = {
  saved: 'saved',
  interested: 'interested',
  preparing: 'preparing',
  'ready to apply': 'ready_to_apply',
  ready_to_apply: 'ready_to_apply',
  applied: 'applied',
  assessment: 'assessment_scheduled',
  'assessment scheduled': 'assessment_scheduled',
  assessment_scheduled: 'assessment_scheduled',
  'assessment completed': 'assessment_completed',
  assessment_completed: 'assessment_completed',
  interview: 'interviewing',
  'interview scheduled': 'interview_scheduled',
  interview_scheduled: 'interview_scheduled',
  interviewing: 'interviewing',
  'interview completed': 'interview_completed',
  interview_completed: 'interview_completed',
  'offer received': 'offer_received',
  offer_received: 'offer_received',
  accepted: 'accepted',
  rejected: 'rejected',
  withdrawn: 'withdrawn',
  expired: 'expired',
  archived: 'archived',
};

export const normalizeApplicationStatus = (raw = 'saved') => {
  const key = String(raw || 'saved').trim().toLowerCase();
  return LEGACY_STATUS_MAP[key] || 'saved';
};

export class ApplicationTrackerService {
  static async upsertApplication(uid, payload = {}) {
    const now = new Date().toISOString();
    const {
      jobId,
      jobTitle = '',
      company = '',
      companyId = '',
      status = 'Saved',
      notes,
      reminderAt,
      followUpAt,
      sourceUrl = '',
      directApplyUrl = '',
      resumeVersionId = '',
      coverLetterId = '',
      interviewSchedule = null,
      assessmentDeadline = null,
      recruiterCommunication = null,
      statusSource = 'manual',
      statusReason = '',
    } = payload;

    const id = `${uid}_${jobId}`;
    const existing = await jobMatchingDb.getDoc(JM_COLLECTIONS.jobApplications, id);
    const normalizedStatus = normalizeApplicationStatus(status);
    const prevNormalized = existing ? normalizeApplicationStatus(existing.normalizedStatus || existing.status) : null;

    const history = Array.isArray(existing?.statusHistory) ? [...existing.statusHistory] : [];
    if (!existing || prevNormalized !== normalizedStatus) {
      history.push({
        from: prevNormalized,
        to: normalizedStatus,
        changedAt: now,
        source: statusSource,
        reason: statusReason || (existing ? 'Status updated' : 'Application created'),
      });
    }

    const interviewSchedules = Array.isArray(existing?.interviewSchedules) ? [...existing.interviewSchedules] : [];
    if (interviewSchedule && interviewSchedule.scheduledAt) {
      interviewSchedules.push({ ...interviewSchedule, recordedAt: now });
    }

    const assessmentDeadlines = Array.isArray(existing?.assessmentDeadlines) ? [...existing.assessmentDeadlines] : [];
    if (assessmentDeadline && assessmentDeadline.dueAt) {
      assessmentDeadlines.push({ ...assessmentDeadline, recordedAt: now });
    }

    const recruiterCommunications = Array.isArray(existing?.recruiterCommunications)
      ? [...existing.recruiterCommunications]
      : [];
    if (recruiterCommunication && (recruiterCommunication.subject || recruiterCommunication.summary)) {
      recruiterCommunications.push({ ...recruiterCommunication, recordedAt: now });
    }

    const next = {
      id,
      uid,
      jobId,
      jobTitle: jobTitle || existing?.jobTitle || '',
      company: company || existing?.company || '',
      companyId: companyId || existing?.companyId || '',
      status,
      normalizedStatus,
      sourceUrl: isSafeExternalUrl(sourceUrl) ? sourceUrl : existing?.sourceUrl || '',
      directApplyUrl: isSafeExternalUrl(directApplyUrl) ? directApplyUrl : existing?.directApplyUrl || '',
      resumeVersionId: resumeVersionId || existing?.resumeVersionId || '',
      coverLetterId: coverLetterId || existing?.coverLetterId || '',
      notes: notes !== undefined ? notes : existing?.notes || '',
      reminderAt: reminderAt !== undefined ? reminderAt : existing?.reminderAt || null,
      followUpAt: followUpAt !== undefined ? followUpAt : existing?.followUpAt || null,
      appliedAt:
        ['applied', 'assessment_scheduled', 'interview_scheduled', 'interviewing', 'offer_received'].includes(
          normalizedStatus
        ) && !existing?.appliedAt
          ? now
          : existing?.appliedAt || null,
      interviewSchedules,
      assessmentDeadlines,
      recruiterCommunications,
      statusHistory: history,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    return jobMatchingDb.setDoc(JM_COLLECTIONS.jobApplications, id, next, true);
  }

  static async queryApplications(uid, { q = '', status = '', company = '', sort = 'recent', page = 1, limit = 50, staleDays = 14 } = {}) {
    const all = await jobMatchingDb.listByUser(JM_COLLECTIONS.jobApplications, uid, 300);
    const now = Date.now();
    const staleMs = Math.max(1, Number(staleDays) || 14) * 86400000;
    const sevenDaysMs = 7 * 86400000;

    const qL = String(q || '').trim().toLowerCase();
    const sL = status ? normalizeApplicationStatus(status) : '';
    const cL = String(company || '').trim().toLowerCase();

    const filtered = all.filter((a) => {
      if (qL && !`${a.jobTitle || ''} ${a.company || ''} ${a.notes || ''}`.toLowerCase().includes(qL)) return false;
      if (sL && normalizeApplicationStatus(a.normalizedStatus || a.status) !== sL) return false;
      if (cL && !String(a.company || '').toLowerCase().includes(cL)) return false;
      return true;
    });

    if (sort === 'company') {
      filtered.sort((a, b) => String(a.company || '').localeCompare(String(b.company || '')));
    } else {
      filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
    }

    const staleFollowUps = all
      .filter((a) =>
        ['applied', 'assessment_scheduled', 'interview_scheduled', 'interviewing'].includes(
          normalizeApplicationStatus(a.normalizedStatus || a.status)
        )
      )
      .filter((a) => {
        const ts = new Date(a.updatedAt || a.appliedAt || a.createdAt || 0).getTime();
        return ts > 0 && now - ts >= staleMs;
      })
      .map((a) => ({
        jobId: a.jobId,
        title: a.jobTitle || a.title || '',
        companyName: a.company || a.companyName || '',
        status: a.status,
        normalizedStatus: normalizeApplicationStatus(a.normalizedStatus || a.status),
        daysSinceUpdate: Math.floor((now - new Date(a.updatedAt || a.appliedAt || a.createdAt).getTime()) / 86400000),
      }));

    const upcomingDeadlines = [];
    for (const a of all) {
      for (const d of a.assessmentDeadlines || []) {
        const ts = new Date(d.dueAt || 0).getTime();
        if (ts >= now && ts - now <= sevenDaysMs) {
          upcomingDeadlines.push({ type: 'assessment', jobId: a.jobId, jobTitle: a.jobTitle, company: a.company, at: d.dueAt });
        }
      }
      for (const iv of a.interviewSchedules || []) {
        const ts = new Date(iv.scheduledAt || 0).getTime();
        if (ts >= now && ts - now <= sevenDaysMs) {
          upcomingDeadlines.push({ type: 'interview', jobId: a.jobId, jobTitle: a.jobTitle, company: a.company, at: iv.scheduledAt });
        }
      }
      if (a.followUpAt) {
        const ts = new Date(a.followUpAt).getTime();
        if (ts >= now && ts - now <= sevenDaysMs) {
          upcomingDeadlines.push({ type: 'follow_up', jobId: a.jobId, jobTitle: a.jobTitle, company: a.company, at: a.followUpAt });
        }
      }
    }

    const byStatus = {};
    for (const a of all) {
      const st = normalizeApplicationStatus(a.normalizedStatus || a.status);
      byStatus[st] = (byStatus[st] || 0) + 1;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const total = filtered.length;
    const items = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return {
      applications: items,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      staleFollowUps,
      upcomingDeadlines,
      progressSummary: {
        totalTracked: all.length,
        byStatus,
        activeCount: all.filter((a) => !['rejected', 'withdrawn', 'expired', 'archived'].includes(normalizeApplicationStatus(a.normalizedStatus || a.status))).length,
      },
    };
  }

  static async generateFollowUpDraft({ application = {}, candidate = {}, tone = 'professional' } = {}) {
    const company = application.company || application.companyName || 'the hiring team';
    const role = application.jobTitle || application.title || 'the open position';
    const appliedDate = application.appliedAt ? new Date(application.appliedAt).toLocaleDateString('en-IN') : 'recently';
    const name = candidate.name || 'Candidate';

    const fallback = {
      requiresUserApproval: true,
      autoSent: false,
      subject: `Following up on my application for ${role} at ${company}`,
      body: [
        `Dear Hiring Team at ${company},`,
        '',
        `I hope you are doing well. I submitted my application for the ${role} position (${appliedDate}) and wanted to reiterate my strong interest in contributing to your team.`,
        candidate.explicitSkills?.length
          ? `With hands-on experience in ${candidate.explicitSkills.slice(0, 4).join(', ')}, I would welcome the opportunity to discuss how my background aligns with your requirements.`
          : 'I would welcome the opportunity to discuss how my skills and project experience align with your team.',
        '',
        'Thank you for your time and consideration.',
        '',
        `Best regards,\n${name}`,
      ].join('\n'),
      sourceType: 'deterministic_template',
    };

    if (!env.GEMINI_API_KEY) return fallback;

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Write a concise ${tone} follow-up email draft for a job application. Never invent facts not listed. Return JSON with keys: subject, body. Role: ${role}, Company: ${company}, Applied: ${appliedDate}, Candidate skills: ${(candidate.explicitSkills || []).slice(0, 6).join(', ')}.`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
          }),
        }
      );
      clearTimeout(timer);
      if (!res.ok) return fallback;
      const json = await res.json();
      const parsed = JSON.parse(json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return {
        requiresUserApproval: true,
        autoSent: false,
        subject: String(parsed.subject || fallback.subject).slice(0, 200),
        body: String(parsed.body || fallback.body).slice(0, 2000),
        sourceType: 'ai_draft',
      };
    } catch {
      return fallback;
    }
  }
}
