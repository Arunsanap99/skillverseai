import { z } from 'zod';

export const createJobSchema = z.object({
  companyId: z.string().min(1).max(100),
  companyName: z.string().max(150).optional(),
  title: z.string().min(2).max(200),
  description: z.string().max(30000).optional().default(''),
  category: z.string().max(80).optional().default('engineering'),
  skills: z.array(z.string().max(60)).max(40).optional().default([]),
  experienceLevel: z.enum(['fresher', 'internship', 'junior', 'experienced', 'senior']).optional().default('fresher'),
  experienceMin: z.number().min(0).max(30).optional(),
  experienceMax: z.number().min(0).max(40).optional(),
  eligibleDegrees: z.array(z.string().max(80)).optional().default([]),
  eligibleBatches: z.array(z.string().max(20)).optional().default([]),
  employmentType: z.enum(['full-time', 'internship', 'contract', 'part-time']).optional().default('full-time'),
  workMode: z.enum(['remote', 'hybrid', 'onsite']).optional().default('onsite'),
  location: z.string().max(200).optional().default(''),
  country: z.string().max(100).optional().default(''),
  salaryMin: z.number().min(0).optional(),
  salaryMax: z.number().min(0).optional(),
  currency: z.string().max(10).optional(),
  requirements: z.array(z.string().max(500)).optional().default([]),
  applyUrl: z.string().url(),
  applicationDeadline: z.string().max(60).optional(),
  status: z.enum(['published', 'unpublished', 'archived', 'closed', 'expired']).optional().default('published'),
});

export const updateJobStatusSchema = z.object({
  applyUrl: z.string().url().optional(),
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(30000).optional(),
  location: z.string().max(200).optional(),
  skills: z.array(z.string().max(60)).optional(),
  status: z.enum(['published', 'unpublished', 'archived', 'closed', 'expired']).optional(),
});

export const createCompanySchema = z.object({
  name: z.string().min(1).max(160),
  domain: z.string().min(3).max(160),
  industry: z.string().max(100).optional().default('Technology'),
  country: z.string().max(100).optional().default('Global'),
  careerUrl: z.string().url().optional().or(z.literal('')),
  atsProvider: z.enum(['greenhouse', 'lever', 'ashby', 'workable', 'smartrecruiters', 'workday', 'custom']).optional().default('greenhouse'),
  atsIdentifier: z.string().min(1).max(160),
  verified: z.boolean().optional().default(true),
});

export const scanTriggerSchema = z.object({
  mode: z.enum(['all', 'a-z', 'letter', 'company', 'companies', 'country', 'ats', 'platform', 'fresher-global', 'auto-sync']),
  alphabet: z.string().max(4).nullish(),
  companyId: z.string().max(120).nullish(),
  companyIds: z.array(z.string().max(120)).max(50).nullish(),
  country: z.string().max(100).nullish(),
  atsProvider: z.string().max(50).nullish(),
  platform: z.string().max(60).nullish(),
  scanMode: z.enum(['incremental', 'full']).nullish(),
  postedWithin: z.enum(['2d', '7d', '14d', '30d', 'all', '']).nullish(),
  experienceLevel: z.string().max(40).nullish(),
  category: z.string().max(40).nullish(),
});

export const discoverySchema = z.object({
  source: z.enum(['wikidata', 'gleif', 'ycombinator', 'companies_house', 'opencorporates']).optional().default('wikidata'),
  alphabet: z.string().max(2).optional(),
  country: z.string().max(100).optional(),
  industry: z.string().max(100).optional(),
  limit: z.number().int().min(1).max(100).optional().default(20),
});

export const settingsSchema = z.object({
  autoScan: z.boolean().optional(),
  cron: z.string().max(60).optional(),
  timezone: z.string().max(60).optional(),
  maxConcurrency: z.number().int().min(1).max(15).optional(),
  maxRetries: z.number().int().min(0).max(5).optional(),
  timeoutMs: z.number().int().min(3000).max(60000).optional(),
  defaultPostedWithin: z.enum(['2d', '7d', '14d', '30d', 'all']).optional(),
  defaultExperienceLevel: z.string().max(40).optional(),
});
