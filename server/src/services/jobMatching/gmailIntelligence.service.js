import crypto from 'crypto';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { jobMatchingDb, JM_COLLECTIONS } from './jobMatchingDb.service.js';
import { ApplicationTrackerService } from './applicationTracker.service.js';
import { isSafeExternalUrl } from '../recruitment/security.js';

const GMAIL_TOKENS_COLLECTION = 'gmail_oauth_tokens';
const GMAIL_SYNC_LOG_COLLECTION = 'gmail_sync_logs';

const getEncryptionKey = () => {
  const secret =
    env.GMAIL_TOKEN_ENCRYPTION_KEY ||
    env.VOICE_SESSION_SECRET ||
    env.FIREBASE_PRIVATE_KEY ||
    'skillverse-dev-only-gmail-key-change-in-prod';
  return crypto.createHash('sha256').update(String(secret)).digest();
};

export const encryptOAuthPayload = (obj) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const json = JSON.stringify(obj);
  const enc = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
};

export const decryptOAuthPayload = (tokenStr = '') => {
  const [ivHex, tagHex, encHex] = String(tokenStr || '').split(':');
  if (!ivHex || !tagHex || !encHex) return null;
  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const dec = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
  return JSON.parse(dec.toString('utf8'));
};

export const isGoogleOAuthConfigured = () =>
  Boolean(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET && env.GOOGLE_OAUTH_REDIRECT_URI);

const sanitizeEmailText = (text = '') =>
  String(text || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi, '[FILTERED]')
    .replace(/system\s*prompt|assistant\s*instruction|execute\s+command/gi, '[FILTERED]')
    .replace(/\s+/g, ' ')
    .trim();

export const classifyApplicationEmail = ({
  messageId = '',
  from = '',
  subject = '',
  snippet = '',
  bodyText = '',
  receivedAt = new Date().toISOString(),
} = {}) => {
  const cleanSubject = sanitizeEmailText(subject).slice(0, 240);
  const cleanBody = sanitizeEmailText(bodyText || snippet).slice(0, 3000);
  const combined = `${cleanSubject} ${cleanBody}`.toLowerCase();
  const fromLower = String(from || '').toLowerCase();

  let category = 'unrelated';
  let suggestedStatus = null;

  if (/\b(offer letter|pleased to offer|formal offer|compensation package)\b/i.test(combined)) {
    category = 'offer_letter';
    suggestedStatus = 'offer_received';
  } else if (/\b(reschedule|rescheduling|new interview time|moved your interview)\b/i.test(combined)) {
    category = 'interview_reschedule';
    suggestedStatus = 'interview_scheduled';
  } else if (/\b(interview invitation|schedule.*interview|invite you to an interview|technical round|hr round)\b/i.test(combined)) {
    category = 'interview_invitation';
    suggestedStatus = 'interview_scheduled';
  } else if (/\b(coding assessment|online assessment|hackerrank|codility|take-home|assessment link)\b/i.test(combined)) {
    category = 'assessment_invitation';
    suggestedStatus = 'assessment_scheduled';
  } else if (/\b(unfortunately|not moving forward|regret to inform|other candidates|position has been filled)\b/i.test(combined)) {
    category = 'rejection';
    suggestedStatus = 'rejected';
  } else if (/\b(thank you for applying|application received|we have received your application)\b/i.test(combined)) {
    category = 'application_confirmation';
    suggestedStatus = 'applied';
  } else if (/\b(follow up|recruiter|talent acquisition|hiring team|next steps)\b/i.test(combined)) {
    category = 'recruiter_reply';
    suggestedStatus = null;
  }

  // Extract safe meeting links (Meet, Zoom, Teams) and flag suspicious URLs
  const urls = (String(bodyText || '').match(/https?:\/\/[^\s"'<>]+/gi) || []).slice(0, 10);
  const safeMeetingLinks = urls.filter(
    (u) => isSafeExternalUrl(u) && /(meet\.google\.com|zoom\.us|teams\.microsoft\.com)/i.test(u)
  );
  const phishingSignals = [];
  if (/\b(pay.*fee|security deposit|bank account|otp|password)\b/i.test(combined)) {
    phishingSignals.push('Suspicious financial or credential request detected in email body');
  }
  if (/@(gmail|yahoo|outlook)\.com\b/i.test(fromLower) && category === 'offer_letter') {
    phishingSignals.push('Offer-related email sent from a free webmail domain rather than an official company domain');
  }

  const companyMatch = cleanSubject.match(/\b(?:at|from|with)\s+([A-Z][A-Za-z0-9&.\- ]{2,40})/);
  const extractedCompany = companyMatch ? companyMatch[1].trim() : '';

  return {
    messageId: String(messageId || crypto.createHash('sha256').update(`${from}:${cleanSubject}:${receivedAt}`).digest('hex').slice(0, 16)),
    receivedAt,
    senderDomain: (fromLower.match(/@([a-z0-9.-]+)/i) || [])[1] || '',
    subject: cleanSubject,
    category,
    suggestedStatus,
    extractedCompany,
    safeMeetingLinks,
    phishingWarning: phishingSignals.length > 0,
    phishingSignals,
    untrustedDataSanitized: true,
  };
};

export const correlateEmailWithApplications = ({ classifiedEmail, applications = [] }) => {
  const emailComp = String(classifiedEmail.extractedCompany || '').toLowerCase();
  const senderDom = String(classifiedEmail.senderDomain || '').toLowerCase();
  const subjectLower = String(classifiedEmail.subject || '').toLowerCase();

  let bestMatch = null;
  let bestConfidence = 0;

  for (const app of applications) {
    const appComp = String(app.company || app.companyName || '').toLowerCase();
    const appTitle = String(app.jobTitle || app.title || '').toLowerCase();
    if (!appComp && !appTitle) continue;

    let score = 0;
    if (appComp && (emailComp.includes(appComp) || appComp.includes(emailComp) || subjectLower.includes(appComp))) {
      score += 0.55;
    }
    if (appComp && senderDom && senderDom.includes(appComp.replace(/[^a-z0-9]/g, ''))) {
      score += 0.3;
    }
    if (appTitle && subjectLower.includes(appTitle.slice(0, 20))) {
      score += 0.25;
    }

    if (score > bestConfidence) {
      bestConfidence = Math.min(0.98, Number(score.toFixed(2)));
      bestMatch = app;
    }
  }

  const significantChange = ['offer_received', 'rejected'].includes(classifiedEmail.suggestedStatus);
  const requiresConfirmation =
    !bestMatch || bestConfidence < 0.8 || significantChange || classifiedEmail.phishingWarning;

  return {
    matchedApplicationId: bestMatch?.jobId || null,
    matchedCompany: bestMatch?.company || null,
    matchedJobTitle: bestMatch?.jobTitle || null,
    confidence: bestConfidence,
    requiresConfirmation,
    reason: !bestMatch
      ? 'No matching tracked application found'
      : classifiedEmail.phishingWarning
        ? 'Flagged for security review'
        : significantChange
          ? 'Significant status change requires user approval'
          : bestConfidence < 0.8
            ? 'Uncertain match confidence (< 0.80)'
            : 'High-confidence match',
  };
};

export class GmailIntelligenceService {
  static getStatus(uid) {
    const configured = isGoogleOAuthConfigured();
    return {
      configured,
      scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
      optionalCalendarScope: 'https://www.googleapis.com/auth/calendar.events',
      setupInstructions: configured
        ? 'Google OAuth is configured. Authorize your account to sync job application emails.'
        : 'Set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_OAUTH_REDIRECT_URI in server/.env to enable live Gmail & Calendar OAuth.',
      uid,
    };
  }

  static getAuthorizationUrl(uid, { includeCalendar = false } = {}) {
    if (!isGoogleOAuthConfigured()) {
      return {
        configured: false,
        authorizationUrl: null,
        ...this.getStatus(uid),
      };
    }
    const scopes = ['https://www.googleapis.com/auth/gmail.readonly'];
    if (includeCalendar) scopes.push('https://www.googleapis.com/auth/calendar.events');
    const state = crypto.createHash('sha256').update(`${uid}:${Date.now()}`).digest('hex').slice(0, 24);
    const params = new URLSearchParams({
      client_id: env.GOOGLE_OAUTH_CLIENT_ID,
      redirect_uri: env.GOOGLE_OAUTH_REDIRECT_URI,
      response_type: 'code',
      scope: scopes.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      state,
    });
    return {
      configured: true,
      authorizationUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      state,
    };
  }

  static async saveEncryptedTokens(uid, tokenPayload = {}) {
    const encrypted = encryptOAuthPayload({
      accessToken: tokenPayload.access_token || tokenPayload.accessToken || '',
      refreshToken: tokenPayload.refresh_token || tokenPayload.refreshToken || '',
      expiresAt: tokenPayload.expires_in ? Date.now() + Number(tokenPayload.expires_in) * 1000 : null,
      scope: tokenPayload.scope || 'gmail.readonly',
      savedAt: new Date().toISOString(),
    });
    await jobMatchingDb.setDoc(GMAIL_TOKENS_COLLECTION, uid, { uid, encrypted, connected: true, updatedAt: new Date().toISOString() }, true);
    return { connected: true, scope: tokenPayload.scope || 'gmail.readonly' };
  }

  static async disconnectAccount(uid) {
    await jobMatchingDb.setDoc(
      GMAIL_TOKENS_COLLECTION,
      uid,
      { uid, encrypted: '', connected: false, disconnectedAt: new Date().toISOString() },
      true
    );
    return { connected: false, revoked: true };
  }

  static async processEmailsBatch(uid, emails = [], { autoApplyHighConfidence = false } = {}) {
    const applications = await jobMatchingDb.listByUser(JM_COLLECTIONS.jobApplications, uid, 300);
    const seenIds = new Set();
    const results = [];
    const pendingConfirmations = [];

    for (const rawEmail of Array.isArray(emails) ? emails : []) {
      const classified = classifyApplicationEmail(rawEmail);
      if (seenIds.has(classified.messageId)) continue;
      seenIds.add(classified.messageId);
      if (classified.category === 'unrelated') continue;

      const correlation = correlateEmailWithApplications({ classifiedEmail: classified, applications });
      let appliedUpdate = false;

      if (autoApplyHighConfidence && !correlation.requiresConfirmation && correlation.matchedApplicationId && classified.suggestedStatus) {
        await ApplicationTrackerService.upsertApplication(uid, {
          jobId: correlation.matchedApplicationId,
          status: classified.suggestedStatus,
          statusSource: 'gmail_sync',
          statusReason: `Correlated email: ${classified.category}`,
          recruiterCommunication: {
            messageId: classified.messageId,
            category: classified.category,
            subject: classified.subject,
            receivedAt: classified.receivedAt,
          },
        });
        appliedUpdate = true;
      } else if (correlation.requiresConfirmation) {
        pendingConfirmations.push({
          messageId: classified.messageId,
          category: classified.category,
          suggestedStatus: classified.suggestedStatus,
          correlation,
        });
      }

      results.push({ classified, correlation, appliedUpdate });
    }

    await jobMatchingDb.setDoc(
      GMAIL_SYNC_LOG_COLLECTION,
      `${uid}_${Date.now()}`,
      { uid, processedCount: results.length, pendingCount: pendingConfirmations.length, syncedAt: new Date().toISOString() },
      true
    ).catch((err) => logger.debug({ err: err.message }, '[GmailSync] Log skipped'));

    return { processed: results, pendingConfirmations };
  }

  static buildCommunicationDraft({ type = 'recruiter_reply', application = {}, candidate = {} } = {}) {
    const company = application.company || 'Hiring Team';
    const role = application.jobTitle || 'the role';
    const name = candidate.name || 'Candidate';
    const templates = {
      interview_confirmation: {
        subject: `Interview Confirmation — ${role} at ${company}`,
        body: `Dear ${company} Recruiting Team,\n\nThank you for the interview invitation for the ${role} position. I am pleased to confirm my availability for the scheduled slot.\n\nBest regards,\n${name}`,
      },
      thank_you: {
        subject: `Thank You — ${role} Interview at ${company}`,
        body: `Dear ${company} Team,\n\nThank you for taking the time to speak with me regarding the ${role} role. I enjoyed learning more about your engineering work and look forward to the next steps.\n\nBest regards,\n${name}`,
      },
      follow_up: {
        subject: `Follow-Up: ${role} Application at ${company}`,
        body: `Dear ${company} Team,\n\nI hope you are well. I am writing to follow up on my application for ${role} and reiterate my enthusiasm for the opportunity.\n\nBest regards,\n${name}`,
      },
      recruiter_reply: {
        subject: `Re: ${role} Opportunity at ${company}`,
        body: `Dear Recruiter,\n\nThank you for reaching out regarding the ${role} position at ${company}. I would be glad to share any additional details or schedule a conversation.\n\nBest regards,\n${name}`,
      },
    };
    const chosen = templates[type] || templates.recruiter_reply;
    return {
      ...chosen,
      type,
      requiresUserApproval: true,
      autoSent: false,
    };
  }
}
