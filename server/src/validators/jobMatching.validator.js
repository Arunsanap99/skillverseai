import { z } from 'zod';

export const parseResumeSchema = z.object({
  rawText: z.string().max(30000).optional(),
  fileName: z.string().max(200).optional(),
  mimeType: z.string().max(120).optional(),
  fileBase64: z.string().max(7500000).optional(), // ~5MB base64
});

export const saveProfileSchema = z.object({
  summary: z.string().max(2000).optional(),
  explicitSkills: z.array(z.string().max(80)).max(60).optional(),
  inferredSkills: z.array(z.string().max(80)).max(30).optional(),
  skills: z.array(z.string().max(80)).max(60).optional(),
  softSkills: z.array(z.string().max(60)).max(20).optional(),
  yearsOfExperience: z.number().min(0).max(50).optional(),
  currentRole: z.string().max(120).optional(),
  previousRoles: z.array(z.string().max(120)).max(15).optional(),
  workExperience: z.array(z.any()).max(20).optional(),
  projects: z.array(z.any()).max(20).optional(),
  internships: z.array(z.any()).max(15).optional(),
  education: z.array(z.any()).max(10).optional(),
  certifications: z.array(z.any()).max(20).optional(),
  links: z.record(z.string().max(300)).optional(),
  domains: z.array(z.string().max(80)).max(15).optional(),
  suitableRoles: z.array(z.string().max(100)).max(10).optional(),
  estimatedSeniority: z.enum(['fresher', 'junior', 'mid', 'senior']).optional(),
  source: z.string().max(40).optional(),
  confirmedByUser: z.boolean().optional(),
});

export const savePreferencesSchema = z.object({
  preferredRoles: z.array(z.string().max(100)).max(15).optional(),
  preferredIndustries: z.array(z.string().max(80)).max(15).optional(),
  preferredLocations: z.array(z.string().max(80)).max(20).optional(),
  workModes: z.array(z.enum(['remote', 'hybrid', 'onsite'])).max(3).optional(),
  employmentTypes: z.array(z.enum(['full-time', 'internship', 'part-time', 'contract', 'freelance'])).max(5).optional(),
  minSalary: z.number().min(0).nullable().optional(),
  salaryCurrency: z.string().max(10).optional(),
  openToRelocation: z.boolean().optional(),
  workAuthorization: z.string().max(80).optional(),
  requiresVisaSponsorship: z.boolean().optional(),
  careerTransition: z.boolean().optional(),
  experienceLevel: z.string().max(40).optional(),
  availability: z.string().max(40).optional(),
  strictFilters: z.record(z.boolean()).optional(),
  notificationPrefs: z.record(z.any()).optional(),
});

export const feedbackSchema = z.object({
  jobId: z.string().min(1).max(120),
  company: z.string().max(120).optional(),
  action: z.enum(['view', 'save', 'apply', 'dismiss', 'thumbs_up', 'thumbs_down']),
});

export const applicationSchema = z.object({
  jobId: z.string().min(1).max(120),
  jobTitle: z.string().max(180).optional(),
  company: z.string().max(120).optional(),
  companyId: z.string().max(120).optional(),
  status: z.enum([
    'Saved',
    'Applied',
    'Assessment',
    'Interview',
    'Offer Received',
    'Rejected',
    'Withdrawn',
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
  ]),
  notes: z.string().max(2000).optional(),
  reminderAt: z.string().max(60).nullable().optional(),
  followUpAt: z.string().max(60).nullable().optional(),
  sourceUrl: z.string().max(500).optional(),
  directApplyUrl: z.string().max(500).optional(),
  resumeVersionId: z.string().max(120).optional(),
  coverLetterId: z.string().max(120).optional(),
  interviewSchedule: z.any().optional(),
  assessmentDeadline: z.any().optional(),
  recruiterCommunication: z.any().optional(),
});

export const adminConfigSchema = z.object({
  enabled: z.boolean().optional(),
  fresherWeights: z.record(z.number().min(0).max(1)).optional(),
  experiencedWeights: z.record(z.number().min(0).max(1)).optional(),
});
