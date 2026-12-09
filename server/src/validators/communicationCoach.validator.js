import { z } from 'zod';

export const PROFICIENCY_LEVELS = [
  'Beginner',
  'Elementary',
  'Intermediate',
  'Upper Intermediate',
  'Advanced',
];

export const chatTurnSchema = z.object({
  sessionId: z.string().min(1).max(120).optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  topic: z.string().trim().max(120).optional(),
  explainGrammar: z.boolean().optional().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(30)
    .optional()
    .default([]),
});

export const grammarAnalyzeSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  proficiencyLevel: z.enum(PROFICIENCY_LEVELS).optional(),
});

export const createMemorySchema = z.object({
  fact: z.string().trim().min(2).max(300),
  category: z.enum(['personal', 'goal', 'interest', 'preference', 'grammar']).optional().default('personal'),
});

export const voiceSettingsSchema = z.object({
  playbackRate: z.number().min(0.6).max(1.6).optional(),
  preferIndianEnglish: z.boolean().optional(),
  autoSpeak: z.boolean().optional(),
  voicePersona: z.enum(['ananya', 'meera', 'aarav', 'kabir']).optional(),
});

export const voiceSynthesizeSchema = z.object({
  text: z.string().trim().min(1).max(1500),
  emotion: z.string().max(40).optional(),
  personaId: z.enum(['ananya', 'meera', 'aarav', 'kabir']).optional().default('ananya'),
});
