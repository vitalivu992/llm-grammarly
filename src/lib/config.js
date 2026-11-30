// Provider presets and settings storage.
import '../shared/constants.js';

export const PROVIDERS = {
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/free',
    fallbackModel: 'deepseek/deepseek-v4.1-flash',
    needsKey: true,
    keyUrl: 'https://openrouter.ai/keys',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-6-luna',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://platform.deepseek.com/api_keys',
  },
  groq: {
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-20b',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://console.groq.com/keys',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-3.5-flash-lite',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://aistudio.google.com/app/apikey',
  },
  nvidia: {
    label: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://build.nvidia.com/settings/api-keys',
  },
  requesty: {
    label: 'Requesty',
    baseUrl: 'https://router.requesty.ai/v1',
    model: 'google/gemma-4-31b-it',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://app.requesty.ai/api-keys',
  },
  cerebras: {
    label: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1',
    model: 'gpt-oss-120b',
    fallbackModel: '',
    needsKey: true,
    keyUrl: 'https://cloud.cerebras.ai/platform',
  },
  ollama: { label: 'Ollama (local)', baseUrl: 'http://localhost:11434/v1', model: '', fallbackModel: '', needsKey: false },
  lmstudio: { label: 'LM Studio (local)', baseUrl: 'http://localhost:1234/v1', model: '', fallbackModel: '', needsKey: false },
  unsloth: { label: 'Unsloth Studio (local)', baseUrl: 'http://localhost:8888/v1', model: '', fallbackModel: '', needsKey: true },
  custom: { label: 'Custom (OpenAI-compatible)', baseUrl: '', model: '', fallbackModel: '', needsKey: false },
};

export const { DEFAULTS } = globalThis.PWShared;

export function connectionFor(settings, provider = settings.provider) {
  const preset = PROVIDERS[provider] || PROVIDERS.custom;
  const saved = settings.connections?.[provider] || {};
  return {
    provider,
    baseUrl: saved.baseUrl ?? preset.baseUrl,
    apiKey: saved.apiKey ?? '',
    model: saved.model ?? preset.model,
    fallbackModel: saved.fallbackModel ?? preset.fallbackModel,
  };
}

// Provider ids in the order they are tried.
export function chainIds(settings) {
  return settings.chain?.length ? settings.chain : [settings.provider];
}

// Connections in priority order, minus providers still missing a required key.
export function usableConnections(settings) {
  return chainIds(settings)
    .map((id) => connectionFor(settings, id))
    .filter((c) => !(PROVIDERS[c.provider]?.needsKey && !c.apiKey));
}

export async function loadSettings() {
  const stored = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...(stored.settings || {}) };
}

export async function saveSettings(patch) {
  const next = { ...(await loadSettings()), ...patch };
  await chrome.storage.local.set({ settings: next });
  return next;
}
