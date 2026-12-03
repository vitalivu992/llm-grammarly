// OpenAI-compatible chat client. Every supported provider speaks /chat/completions.
import { buildMessages, parseResult } from './prompt.js';

export class LlmError extends Error {
  constructor(message, status = 0, retryAfterMs = 0) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

// Key → time until which it is skipped. Keys are `provider|baseUrl` for a provider
// whose models all failed and `provider|baseUrl|model` for a model that failed (rate
// limit, timeout, account policy, outage), so nothing is resent to a failing endpoint.
// The service worker persists this map across restarts.
export const cooldown = new Map();

// Retry-After is seconds or an HTTP date.
function retryAfterMs(res) {
  const v = res.headers.get('retry-after');
  if (!v) return 0;
  const ms = /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) * 1000 : Date.parse(v) - Date.now();
  return ms > 0 ? ms : 0;
}

function headers(cfg) {
  const h = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) h.Authorization = `Bearer ${cfg.apiKey}`;
  if (cfg.provider === 'openrouter') {
    h['X-Title'] = 'Penwright';
  }
  // Without it, ClinePass nests non-streaming replies under `data` instead of `choices`.
  if (cfg.provider === 'clinepass') h['X-Response-Format'] = 'openai';
  return h;
}

export function baseUrl(cfg) {
  return String(cfg.baseUrl || '').replace(/\/+$/, '');
}

// Abort when the caller cancels or when no full response arrives in time.
async function chat(cfg, model, messages, { signal, timeoutMs } = {}) {
  if (!timeoutMs) return request(cfg, model, messages, signal);
  const timer = AbortSignal.timeout(timeoutMs);
  try {
    return await request(cfg, model, messages, signal ? AbortSignal.any([signal, timer]) : timer);
  } catch (e) {
    if (timer.aborted && !signal?.aborted) {
      throw new LlmError(`${model}: no full response in ${Math.round(timeoutMs / 1000)} s`, 'timeout');
    }
    throw e;
  }
}

async function request(cfg, model, messages, signal) {
  const body = { model, messages, stream: false };
  // OpenAI's current models only accept the default temperature.
  if (cfg.provider !== 'openai') body.temperature = 0.2;
  // Local servers differ in response_format support (LM Studio rejects json_object),
  // so only ask for JSON mode from hosted APIs that accept it.
  if (['openai', 'openrouter', 'deepseek'].includes(cfg.provider)) {
    body.response_format = { type: 'json_object' };
  }
  if (cfg.provider === 'openrouter') body.reasoning = { exclude: true };
  let res;
  try {
    res = await fetch(`${baseUrl(cfg)}/chat/completions`, {
      method: 'POST',
      headers: headers(cfg),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError' || e.name === 'TimeoutError') throw e;
    throw new LlmError(`Cannot reach ${baseUrl(cfg)} (${e.message})`);
  }
  const textBody = await res.text();
  let data;
  try {
    data = JSON.parse(textBody);
  } catch {
    data = null;
  }
  if (!res.ok || data?.error) {
    const msg = data?.error?.message || data?.error || textBody.slice(0, 200) || res.statusText;
    const status = res.status || data?.error?.code || 0;
    throw new LlmError(
      `${model}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)} (${status})`,
      status,
      retryAfterMs(res),
    );
  }
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new LlmError(`${model}: empty response`);
  return content;
}

function inWords(ms) {
  const sec = Math.ceil(ms / 1000);
  return sec < 60 ? `${sec} s` : `${Math.ceil(sec / 60)} min`;
}

// Run one analysis. `conns` are provider connections in priority order. Each
// provider tries its main model, then its fallback model. A model request that
// fails (rate limit, timeout, outage, unparseable output) cools that model down;
// when no model of a provider answers, the provider cools down too. Cooling
// models and providers are skipped; when everything is cooling, nothing is sent.
export async function analyze(
  conns,
  text,
  opts = {},
  signal,
  { cooldownMs = 15 * 60000, modelCooldownMs = 5 * 60000, timeoutMs = 30000 } = {},
) {
  const messages = buildMessages(text, opts);
  const providers = conns
    .map((cfg) => {
      const key = `${cfg.provider}|${baseUrl(cfg)}`;
      const models = [cfg.model, cfg.fallbackModel].filter((m, i, a) => m && a.indexOf(m) === i);
      return { cfg, key, models: models.map((model) => ({ model, key: `${key}|${model}` })) };
    })
    .filter((p) => p.models.length);
  if (!providers.length) throw new LlmError('No model configured. Open the extension options.');
  let lastErr;
  let nextTry = Infinity;
  const cooling = (key) => {
    const until = cooldown.get(key) || 0;
    if (until <= Date.now()) return false;
    nextTry = Math.min(nextTry, until);
    return true;
  };
  for (const { cfg, key, models } of providers) {
    if (cooling(key)) continue;
    let tried = false;
    let retryAfter = 0;
    for (const { model, key: modelKey } of models) {
      if (cooling(modelKey)) continue;
      tried = true;
      try {
        const raw = await chat(cfg, model, messages, { signal, timeoutMs });
        return { ...parseResult(raw, text), model, provider: cfg.provider };
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        cooldown.set(modelKey, Date.now() + Math.max(modelCooldownMs, e.retryAfterMs || 0));
        retryAfter = Math.max(retryAfter, e.retryAfterMs || 0);
        // The service worker names this provider in the rate limit notice.
        e.provider = cfg.provider;
        lastErr = e;
      }
    }
    if (tried) cooldown.set(key, Date.now() + Math.max(cooldownMs, retryAfter));
  }
  if (lastErr) throw lastErr;
  throw new LlmError(`Every provider is cooling down after failures. Next try in ${inWords(nextTry - Date.now())}.`);
}

export async function listModels(cfg, signal) {
  const res = await fetch(`${baseUrl(cfg)}/models`, { headers: headers(cfg), signal });
  if (!res.ok) throw new LlmError(`Listing models failed (${res.status})`, res.status);
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.data || data.models || [];
  return list.map((m) => m.id || m.name).filter(Boolean).sort();
}
