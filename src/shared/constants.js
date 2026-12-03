// Constants shared by the service worker (ES module import), content scripts and
// extension pages (classic <script>). Sets globalThis.PWShared.
globalThis.PWShared = {
  TONES: [
    { id: 'neutral', label: 'Neutral' },
    { id: 'friendly', label: 'Friendly' },
    { id: 'confident', label: 'Confident' },
    { id: 'professional', label: 'Professional' },
    { id: 'diplomatic', label: 'Diplomatic' },
    { id: 'concise', label: 'Concise' },
    { id: 'persuasive', label: 'Persuasive' },
    { id: 'empathetic', label: 'Empathetic' },
  ],
  FORMALITY: ['Very casual', 'Casual', 'Neutral', 'Formal', 'Very formal'],
  DEFAULTS: {
    // Kilo Gateway's free model needs no key, so a fresh install works right away.
    provider: 'kilo',
    // Per-provider connection settings, so switching providers keeps each key.
    connections: {},
    // Provider ids in priority order. Empty means only `provider` is used.
    chain: [],
    // A provider whose models all failed (429, timeout, outage) is skipped for this long.
    cooldownMin: 15,
    // A model request with no full response within this long counts as failed.
    timeoutSec: 30,
    // Off by default: the shared free model is rate limited, so check on badge click.
    autoCheck: false,
    delayMs: 1200,
    minChars: 12,
    // The badge stays hidden (and auto-check waits) until the field has this many words.
    minWords: 8,
    tone: 'neutral',
    formality: 3,
    dialect: '',
    theme: 'priority',
    disabledSites: [],
  },
  MAX_CHARS: 8000,
};
