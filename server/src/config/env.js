import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const optionalBlank = (schema) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  FIREBASE_PROJECT_ID: z.string().default('skillverse-ai-dev'),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  AI_PROVIDER: z.enum(['gemini', 'openai', 'anthropic', 'groq', 'deepseek', 'mock']).default('gemini'),
  AI_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_STUDY_MODEL: z.string().optional(),
  GEMINI_LIVE_MODEL: z.string().default('gemini-2.5-flash-native-audio-latest'),
  GEMINI_LIVE_VOICE: z.string().default('Aoede'),
  VOICE_SESSION_SECRET: z.string().optional(),
  VOICE_SESSION_TTL_MS: optionalBlank(z.coerce.number().int().min(30000).max(3600000).default(900000)),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
  GROQ_API_BASE_URL: z.string().default('https://api.groq.com/openai/v1'),
  DEEPSEEK_API_KEY: z.string().optional(),
  DEEPSEEK_API_BASE_URL: z.string().default('https://api.deepseek.com'),
  LIVEKIT_URL: z.string().optional(),
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),
  LIVEAVATAR_API_KEY: z.string().optional(),
  HEYGEN_API_KEY: z.string().optional(),
  FISH_AUDIO_API_KEY: z.string().optional(),
  FISH_AUDIO_MODEL: z.string().default('s2.1-pro-free'),
  FISH_AUDIO_API_URL: z.string().default('https://api.fish.audio/v1/tts'),
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_VOICE_ID: z.string().optional(),
  YOUTUBE_API_KEY: z.string().optional(),
  YOUTUBE_API_KEYS: z.string().optional(),
  YOUTUBE_DAILY_UNLOCK_LIMIT: optionalBlank(z.coerce.number().int().min(1).max(50).default(10)),
  YOUTUBE_DAILY_QUOTA_BUDGET: optionalBlank(z.coerce.number().int().min(0).max(10000000).default(10000)),
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().optional(),
  GMAIL_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  // Deep Research providers (all optional; free-tier-first fallback routing)
  EXA_API_KEY: z.string().optional(),
  TAVILY_API_KEY: z.string().optional(),
  OPENALEX_API_KEY: z.string().optional(),
  FIRECRAWL_API_KEY: z.string().optional(),
  JINA_API_KEY: z.string().optional(),
  SEMANTIC_SCHOLAR_API_KEY: z.string().optional(),
  CORE_API_KEY: z.string().optional(),
  ARXIV_API_URL: z.string().default('https://export.arxiv.org/api/query'),
  CROSSREF_API_URL: z.string().default('https://api.crossref.org/works'),
  WIKIPEDIA_API_URL: z.string().default('https://en.wikipedia.org/w/api.php'),
  DATACITE_API_URL: z.string().default('https://api.datacite.org/dois'),
  EUROPE_PMC_API_URL: z.string().default('https://www.ebi.ac.uk/europepmc/webservices/rest/search'),
  PUBMED_API_URL: z.string().default('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'),
  DBLP_API_URL: z.string().default('https://dblp.org/search/publ/api'),
  ZENODO_API_URL: z.string().default('https://zenodo.org/api/records'),
  OPEN_LIBRARY_API_URL: z.string().default('https://openlibrary.org/search.json'),
  RESEARCH_DAILY_BUDGET_QUICK: z.coerce.number().int().min(1).max(500).default(40),
  RESEARCH_DAILY_BUDGET_DEEP: z.coerce.number().int().min(1).max(200).default(15),
  RESEARCH_DAILY_BUDGET_ACADEMIC: z.coerce.number().int().min(1).max(200).default(15),
  // OpenRouter & Cloudflare Workers AI (Image Generation)
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_API_BASE_URL: z.string().default('https://openrouter.ai/api/v1'),
  CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_API_TOKEN: z.string().optional(),
  CLOUDFLARE_IMAGE_MODEL: z.string().default('@cf/black-forest-labs/flux-1-schnell'),
  // Remote GPU/CPU Space integrations (optional; ₹0/month HF Spaces)
  VIDEO_RENDERER_URL: z.string().optional(),
  VIDEO_RENDERER_API_KEY: z.string().optional(),
  LIVETALKING_URL: z.string().optional(),
  LIVETALKING_REMOTE_URL: z.string().optional(),
  LIVETALKING_LOCAL_URL: z.string().optional(),
  LIVETALKING_MODE: z.enum(['auto', 'webrtc', 'clip']).optional(),
  LIVETALKING_REMOTE_MODE: z.enum(['auto', 'webrtc', 'clip']).optional(),
  LIVETALKING_LOCAL_MODE: z.enum(['auto', 'webrtc', 'clip']).optional(),
  LIVETALKING_API_KEY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;

