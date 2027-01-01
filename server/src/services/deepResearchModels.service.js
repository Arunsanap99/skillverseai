import { env } from '../config/env.js';

const CATALOG_TTL_MS = 30 * 60 * 1000;
let catalogCache = { ts: 0, data: null };
const providerCooldowns = new Map(); // provider -> timestamp ms
const modelCooldowns = new Map(); // modelId -> timestamp ms

function isProviderCoolingDown(provider) {
  return Date.now() < (providerCooldowns.get(provider) || 0);
}

function isModelCoolingDown(modelKey) {
  return Date.now() < (modelCooldowns.get(modelKey) || 0);
}

function noteProviderFailure(provider, status) {
  if (!provider) return;
  if (status === 401 || status === 403) {
    providerCooldowns.set(provider, Date.now() + 30 * 60 * 1000);
  } else if (status === 429) {
    providerCooldowns.set(provider, Date.now() + 2 * 60 * 1000);
  }
}

function noteModelFailure(modelKey, reason) {
  if (!modelKey) return;
  if (reason === 404) {
    modelCooldowns.set(modelKey, Date.now() + 60 * 60 * 1000);
  } else if (reason === 'timeout') {
    modelCooldowns.set(modelKey, Date.now() + 5 * 60 * 1000);
  }
}

function inferCapabilities(id = '', extra = {}) {
  const low = String(id || '').toLowerCase();
  const caps = new Set();
  if (!/(whisper|tts|transcribe|orpheus|embedding|aqa)/.test(low)) caps.add('text');
  if (extra.vision || /(vision|pixtral|llava|-vl|multimodal|gemini-.*(flash|pro))/.test(low)) caps.add('vision');
  if (extra.audio || /(whisper|tts|audio|transcribe|orpheus|speech|voice)/.test(low)) caps.add('audio');
  if (extra.safety || /(guard|moderation|shield|safety)/.test(low)) caps.add('safety');
  if (extra.reasoning || /(r1|reason|think|o1\b|o3\b|o4\b|120b|70b|gemini-(3|4))/.test(low)) caps.add('reasoning');
  if (extra.tools || (/(gemini|gpt-oss|llama-3|qwen|mistral|claude|gpt-4|deepseek)/.test(low) && !caps.has('safety') && !caps.has('audio'))) {
    caps.add('tools');
  }
  return [...caps];
}

function classifyCategory(id = '', caps = []) {
  const low = String(id || '').toLowerCase();
  if (caps.includes('safety') || /(guard|moderation|shield|safety)/.test(low)) return 'safety';
  if (caps.includes('audio') || /(whisper|tts|audio|transcribe|orpheus|speech|voice)/.test(low)) return 'audio';
  if (caps.includes('vision') && /(image|vision|vl\b|pixtral|llava)/.test(low)) return 'vision';
  if (caps.includes('reasoning') && /(r1|reason|think|o1|o3|o4|120b|pro)/.test(low)) return 'reasoning';
  return 'chat';
}

async function discoverGeminiModels() {
  if (!env.GEMINI_API_KEY) return { models: [], status: 'missing_key', error: '' };
  try {
    const url = new URL('https://generativelanguage.googleapis.com/v1beta/models');
    url.searchParams.set('pageSize', '200');
    const signal = AbortSignal.timeout(9000);
    const discovered = new Map();
    const pages = new Set();
    do {
      const res = await fetch(url, { headers: { 'x-goog-api-key': env.GEMINI_API_KEY }, signal });
      if (!res.ok) return { models: [], status: 'error', error: 'HTTP ' + res.status };
      const data = await res.json();
      for (const model of data.models || []) discovered.set(model.name, model);
      if (!data.nextPageToken || pages.has(data.nextPageToken)) break;
      pages.add(data.nextPageToken);
      url.searchParams.set('pageToken', data.nextPageToken);
    } while (!signal.aborted);
    const models = [...discovered.values()]
      .filter((m) => {
        const name = String(m.name || '').toLowerCase();
        const methods = m.supportedGenerationMethods || [];
        return methods.includes('generateContent') && !/embedding|aqa/.test(name);
      })
      .map((m) => {
        const modelId = String(m.name || '').replace(/^models\//, '');
        const low = modelId.toLowerCase();
        const caps = inferCapabilities(modelId, {
          audio: /tts|audio|transcribe/.test(low),
          vision: /image|flash|pro/.test(low) && !/tts|transcribe/.test(low),
          tools: !/tts|transcribe|image/.test(low),
        });
        return {
          id: `gemini:${modelId}`,
          provider: 'gemini',
          providerLabel: 'Gemini',
          modelId,
          label: m.displayName || modelId,
          category: classifyCategory(modelId, caps),
          tier: /flash|lite|gemma/.test(low) ? 'free' : 'paid',
          accessStatus: 'ready',
          capabilities: caps,
          contextWindow: m.inputTokenLimit || null,
        };
      });
    return { models, status: 'ready', error: '' };
  } catch (err) {
    return { models: [], status: 'error', error: err.message || 'Network error' };
  }
}

async function discoverGroqModels() {
  if (!env.GROQ_API_KEY) return { models: [], status: 'missing_key', error: '' };
  try {
    const base = (env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
    const res = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return { models: [], status: 'error', error: `HTTP ${res.status}` };
    const data = await res.json();
    const models = (data.data || [])
      .filter((m) => m.active !== false)
      .map((m) => {
        const id = String(m.id || '');
        const caps = inferCapabilities(id);
        return {
          id: `groq:${id}`,
          provider: 'groq',
          providerLabel: 'Groq',
          modelId: id,
          label: id,
          category: classifyCategory(id, caps),
          tier: 'free',
          accessStatus: 'ready',
          capabilities: caps,
          contextWindow: m.context_window || null,
        };
      });
    return { models, status: 'ready', error: '' };
  } catch (err) {
    return { models: [], status: 'error', error: err.message || 'Network error' };
  }
}

async function discoverOpenRouterModels() {
  if (!env.OPENROUTER_API_KEY) return { models: [], status: 'missing_key', error: '' };
  try {
    const base = (env.OPENROUTER_API_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
    const res = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { models: [], status: 'error', error: `HTTP ${res.status}` };
    const data = await res.json();
    const models = (data.data || []).filter(m => !m.architecture?.output_modalities || m.architecture.output_modalities.includes('text')).map((m) => {
      const promptPrice = Number(m.pricing?.prompt ?? 1);
      const completionPrice = Number(m.pricing?.completion ?? 1);
      const isFree = promptPrice === 0 && completionPrice === 0 && Number(m.pricing?.request ?? 0) === 0;
      const mods = String(m.architecture?.modality || '').toLowerCase();
      const caps = inferCapabilities(m.id, {
        vision: /image/.test(mods),
        audio: /audio/.test(mods),
        tools: Array.isArray(m.supported_parameters) && m.supported_parameters.includes('tools'),
      });
      return {
        id: `openrouter:${m.id}`,
        provider: 'openrouter',
        providerLabel: 'OpenRouter',
        modelId: m.id,
        label: m.name || m.id,
        category: classifyCategory(m.id, caps),
        tier: isFree ? 'free' : 'paid',
        accessStatus: 'ready',
        capabilities: caps,
        contextWindow: m.context_length || null,
      };
    });
    // Sort free models first within OpenRouter
    models.sort((a, b) => (a.tier === b.tier ? a.label.localeCompare(b.label) : a.tier === 'free' ? -1 : 1));
    return { models, status: 'ready', error: '' };
  } catch (err) {
    return { models: [], status: 'error', error: err.message || 'Network error' };
  }
}

function buildConfiguredFallbackModels(geminiRes, groqRes) {
  const fallback = [];
  if (env.GEMINI_API_KEY && geminiRes.models.length === 0) {
    for (const [modelId, label] of [
      ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite'],
      ['gemini-3-flash-preview', 'Gemini 3 Flash Preview'],
      ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite'],
    ]) {
      const caps = inferCapabilities(modelId, { vision: true, tools: true });
      fallback.push({
        id: `gemini:${modelId}`,
        provider: 'gemini',
        providerLabel: 'Gemini',
        modelId,
        label,
        category: classifyCategory(modelId, caps),
        tier: 'free',
        accessStatus: 'fallback',
        capabilities: caps,
        contextWindow: null,
      });
    }
  }
  if (env.GROQ_API_KEY && groqRes.models.length === 0) {
    for (const modelId of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
      const caps = inferCapabilities(modelId, { tools: true, reasoning: true });
      fallback.push({
        id: `groq:${modelId}`,
        provider: 'groq',
        providerLabel: 'Groq',
        modelId,
        label: modelId,
        category: classifyCategory(modelId, caps),
        tier: 'free',
        accessStatus: 'fallback',
        capabilities: caps,
        contextWindow: null,
      });
    }
  }
  return fallback;
}

export async function getDynamicModelCatalog({ forceRefresh = false } = {}) {
  if (!forceRefresh && catalogCache.data && Date.now() - catalogCache.ts < CATALOG_TTL_MS) {
    return { ...catalogCache.data, cached: true };
  }

  const prevIds = new Set((catalogCache.data?.models || []).map((m) => m.id));
  const [geminiRes, groqRes, openrouterRes] = await Promise.all([
    discoverGeminiModels(),
    discoverGroqModels(),
    discoverOpenRouterModels(),
  ]);

  const discovered = [...geminiRes.models, ...groqRes.models, ...openrouterRes.models];
  const fallback = buildConfiguredFallbackModels(geminiRes, groqRes);
  const models = [...discovered, ...fallback].map((m) => ({ ...m, researchEligible: eligibleResearchModel(m) }));
  const nextIds = new Set(models.map((m) => m.id));
  const added = prevIds.size ? [...nextIds].filter((id) => !prevIds.has(id)) : [];
  const removed = prevIds.size ? [...prevIds].filter((id) => !nextIds.has(id)) : [];

  const categoryCounts = {};
  for (const m of models) {
    categoryCounts[m.category] = (categoryCounts[m.category] || 0) + 1;
  }

  const data = {
    models,
    groups: [
      { id: 'gemini', label: 'Gemini', configured: Boolean(env.GEMINI_API_KEY), accessStatus: geminiRes.status, error: geminiRes.error || null, count: geminiRes.models.length },
      { id: 'groq', label: 'Groq', configured: Boolean(env.GROQ_API_KEY), accessStatus: groqRes.status, error: groqRes.error || null, count: groqRes.models.length },
      { id: 'openrouter', label: 'OpenRouter', configured: Boolean(env.OPENROUTER_API_KEY), accessStatus: openrouterRes.status, error: openrouterRes.error || null, count: openrouterRes.models.length },
    ],
    categoryCounts,
    diff: { added: added.length, removed: removed.length },
    defaultModel: 'auto',
    imageModel: {
      configured: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN),
      modelId: env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell',
      provider: 'Cloudflare Workers AI',
    },
    fetchedAt: new Date().toISOString(),
  };

  // Only cache when live discovery returned eligible models so transient outages never poison the cache for 30 min.
  const anyLiveReady = [geminiRes, groqRes, openrouterRes].some((r) => r.status === 'ready' && r.models.length > 0);
  if (anyLiveReady && discovered.some((m) => eligibleResearchModel(m))) {
    catalogCache = { ts: Date.now(), data };
  }
  return { ...data, cached: false };
}

// Provider catalogs describe capabilities. Actual account quotas are enforced upstream.
export function eligibleResearchModel(m) {
  return m.tier === 'free' && m.capabilities.includes('text') &&
    !['audio', 'safety'].includes(m.category) &&
    !/embedding|image-generation|native-image|imagen|gemini-.*-image|live-|rerank/i.test(m.modelId);
}

export async function readResearchStream(response, provider, onChunk) {
  const decoder = new TextDecoder();
  let pending = '', text = '';
  function consume(line) {
    if (!line.startsWith('data:')) return;
    const data = line.slice(5).trim();
    if (!data || data === '[DONE]') return;
    const event = JSON.parse(data);
    if (event.error) throw new Error('Model stream failed');
    const delta = provider === 'gemini'
      ? event.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('')
      : event.choices?.[0]?.delta?.content;
    if (typeof delta === 'string' && delta) {
      text += delta;
      onChunk(delta);
    }
  }
  for await (const bytes of response.body) {
    const lines = (pending + decoder.decode(bytes, { stream: true })).split('\n');
    pending = lines.pop();
    lines.forEach(consume);
  }
  consume(pending + decoder.decode());
  return text.trim();
}

export async function callSelectedModel({
  selectedModel = 'auto',
  systemPrompt,
  userPrompt,
  tier = 'synthesis',
  maxTokens = 3200,
  temperature = 0.25,
  json = false,
  onChunk,
  signal,
}) {
  if (signal?.aborted) throw Object.assign(new Error('Research cancelled'), { name: 'AbortError' });

  let rateLimited = false;
  const attemptTimeoutMs = tier === 'fast' ? 10000 : 22000;
  const tryGemini = async (modelId) => {
    const modelKey = `gemini:${modelId}`;
    if (!env.GEMINI_API_KEY || !modelId || isProviderCoolingDown('gemini') || isModelCoolingDown(modelKey)) return null;
    const isLite = /flash-lite/i.test(modelId);
    const isThinkingFlash = /gemini-(?:2\.5|3(?:\.\d+)?)-flash(?!-lite)/i.test(modelId);
    // Give thinking Flash models headroom so internal reasoning never truncates user-visible output.
    const outputBudget = isThinkingFlash && tier === 'synthesis'
      ? Math.min(maxTokens + 1500, 8192)
      : maxTokens;
    const generationConfig = {
      temperature,
      maxOutputTokens: outputBudget,
      ...(json ? { responseMimeType: 'application/json' } : {}),
      ...(isThinkingFlash && !isLite && tier === 'fast' ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    };
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:${onChunk ? 'streamGenerateContent?alt=sse&' : 'generateContent?'}key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig,
        }),
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(attemptTimeoutMs)]) : AbortSignal.timeout(attemptTimeoutMs),
      });
    } catch (err) {
      if (!signal?.aborted && (err?.name === 'TimeoutError' || /timeout/i.test(err?.message || ''))) {
        noteModelFailure(modelKey, 'timeout');
      }
      throw err;
    }
    if (res.status === 429) {
      rateLimited = true;
      noteProviderFailure('gemini', 429);
    } else if (res.status === 401 || res.status === 403) {
      noteProviderFailure('gemini', res.status);
    } else if (res.status === 404) {
      noteModelFailure(modelKey, 404);
    }
    if (!res.ok) return null;
    if (onChunk) {
      try {
        const text = await readResearchStream(res, 'gemini', onChunk);
        return text ? { text, usedModel: modelKey } : null;
      } catch (err) {
        if (!signal?.aborted && (err?.name === 'TimeoutError' || /timeout/i.test(err?.message || ''))) {
          noteModelFailure(modelKey, 'timeout');
        }
        throw err;
      }
    }
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
    return text ? { text, usedModel: modelKey } : null;
  };

  const tryOpenAiCompat = async (base, apiKey, provider, modelId, extraHeaders = {}) => {
    if (!apiKey || !modelId || isProviderCoolingDown(provider)) return null;
    const isGroqReasoning = provider === 'groq' && /gpt-oss|o1|o3|r1/i.test(modelId);
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, ...extraHeaders },
      body: JSON.stringify({
        model: modelId,
        stream: Boolean(onChunk),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        ...(isGroqReasoning ? { reasoning_effort: 'low' } : {}),
        temperature,
        max_tokens: Math.min(maxTokens, 6000),
        ...(json && provider === 'groq' ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(attemptTimeoutMs)]) : AbortSignal.timeout(attemptTimeoutMs),
    });
    if (res.status === 429) {
      rateLimited = true;
      noteProviderFailure(provider, 429);
    } else if (res.status === 401 || res.status === 403) {
      noteProviderFailure(provider, res.status);
    }
    if (!res.ok) return null;
    if (onChunk) {
      const text = await readResearchStream(res, provider, onChunk);
      return text ? { text, usedModel: provider + ':' + modelId } : null;
    }
    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    return text ? { text, usedModel: `${provider}:${modelId}` } : null;
  };

  const invoke = (m) => {
    if (m.provider === 'gemini') return tryGemini(m.modelId);
    if (m.provider === 'groq') return tryOpenAiCompat(env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1', env.GROQ_API_KEY, 'groq', m.modelId);
    if (m.provider === 'openrouter') {
      return tryOpenAiCompat(env.OPENROUTER_API_BASE_URL || 'https://openrouter.ai/api/v1', env.OPENROUTER_API_KEY, 'openrouter', m.modelId, {
        'HTTP-Referer': env.CLIENT_ORIGIN || 'http://localhost:5173',
        'X-Title': 'SkillVerse Deep Research Studio',
      });
    }
    return Promise.resolve(null);
  };

  const catalog = await getDynamicModelCatalog({ forceRefresh: false });
  let fallbackNotice = '';
  if (selectedModel && selectedModel !== 'auto' && selectedModel.includes(':')) {
    if (!catalog.models.some(m => m.id === selectedModel && eligibleResearchModel(m))) {
      throw new Error('Selected model is unavailable for free research.');
    }
    const [provider, ...rest] = selectedModel.split(':');
    const modelId = rest.join(':');
    try {
      const manual = await invoke({ provider, modelId });
      if (manual) return { ...manual, fallbackUsed: false, fallbackNotice: '' };
      fallbackNotice = `Selected model ${selectedModel} was unavailable; fell back to a compatible free model.`;
    } catch (err) {
      if (signal?.aborted) throw err;
      onChunk?.('', true);
      fallbackNotice = `Selected model ${selectedModel} failed; fell back to a compatible free model.`;
    }
  }

  // Strictly dynamic free-tier-first ranking from live discovered catalog (no hardcoded lists)
  const modelQualityScore = (m) => {
    const id = String(m.modelId || '').toLowerCase();
    let score = 0;
    // Deprioritize tiny or specialized regional models for general research synthesis
    if (/allam|tiny|(?:^|[^0-9])[123478]b\b|nano|mini/.test(id)) score -= 40;
    if (/latest$/.test(id)) score += 10;
    if (m.capabilities.includes('tools')) score += 12;
    if (m.capabilities.includes('reasoning')) score += 18;
    // Prefer verified low-latency, non-truncating models based on live TTFT & finishReason benchmarks.
    if (tier === 'synthesis') {
      if (m.provider === 'gemini') score += 30;
      else if (m.provider === 'groq') score += 24;
      else score += 8;
      if (/gemini-.*flash-lite|gemini-flash-lite/.test(id)) score += 42;
      else if (/gemini-3-flash-preview/.test(id)) score += 18;
      else if (/gemini-3\.5-flash|gemini-flash-latest/.test(id)) score -= 18;
      else if (/gemini-2\.5-flash/.test(id)) score -= 25;
      else if (/flash/.test(id)) score += 16;
      if (/gemma/.test(id)) score -= 25;
      if (/120b|70b|72b|671b/.test(id)) score += 28;
      if (/27b|32b|20b/.test(id)) score += 14;
      if (/preview|exp/.test(id)) score -= 4;
    } else {
      // Fast tier: prioritize low-latency Gemini Flash-Lite & Groq instant models over thinking models
      if (m.provider === 'groq') score += 28;
      else if (m.provider === 'gemini') score += 26;
      else score += 4;
      if (/gemini-.*flash-lite|gemini-flash-lite/.test(id)) score += 50;
      else if (/gemini-3\.5-flash|gemini-flash-latest/.test(id)) score -= 18;
      else if (/gemini-2\.5-flash/.test(id)) score -= 25;
      else if (/gemini-.*flash/.test(id)) score += 24;
      if (/instant/.test(id)) score += 30;
      if (/gemma/.test(id)) score -= 35;
      if (/preview|exp/.test(id)) score -= 6;
    }
    return score;
  };
  const ranked = catalog.models
    .filter((m) => eligibleResearchModel(m) && m.id !== selectedModel && !isProviderCoolingDown(m.provider) && !isModelCoolingDown(m.id))
    .sort((a, b) => modelQualityScore(b) - modelQualityScore(a));
  // Try one candidate per available provider before retrying the same endpoint.
  const first = ranked.filter((m, i) => ranked.findIndex(n => n.provider === m.provider) === i);
  const compatible = [...first, ...ranked.filter(m => !first.includes(m))].slice(0, 6);

  for (const candidate of compatible) {
    try {
      const out = await invoke(candidate);
      if (out) return { ...out, fallbackUsed: Boolean(fallbackNotice), fallbackNotice };
    } catch (err) {
      if (signal?.aborted) throw err;
      onChunk?.('', true);
    }
  }

  return { text: '', usedModel: '', fallbackUsed: false, fallbackNotice: '', rateLimited };
}
