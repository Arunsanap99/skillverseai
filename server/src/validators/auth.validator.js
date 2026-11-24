import { z } from 'zod';

export const syncSessionSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  role: z
    .enum(['student', 'faculty', 'recruiter', 'placement_officer', 'admin'])
    .default('student'),
  photoURL: z.string().url().optional(),
  preferredLanguage: z.enum(['en', 'hi', 'mr']).default('en'),
});

export const switchRoleSchema = z.object({
  role: z.enum(['student', 'faculty', 'recruiter', 'placement_officer', 'admin']),
});

export const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  headline: z.string().max(200).optional(),
  bio: z.string().max(1000).optional(),
  preferredLanguage: z.enum(['en', 'hi', 'mr']).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  collegeName: z.string().optional(),
  degree: z.string().optional(),
  branch: z.string().optional(),
  graduationYear: z.number().int().min(2000).max(2035).optional(),
  cgpa: z.number().min(0).max(10).optional(),
  skills: z
    .array(
      z.object({
        name: z.string(),
        category: z.string().default('Technical'),
        proficiency: z.number().min(1).max(5).default(1),
        verified: z.boolean().default(false),
      })
    )
    .optional(),
  careerGoals: z.array(z.string()).optional(),
  githubUsername: z.string().optional(),
  linkedinUrl: z.string().url().optional(),
  portfolioSlug: z.string().min(3).max(50).optional(),
  portfolioPublished: z.boolean().optional(),
});

