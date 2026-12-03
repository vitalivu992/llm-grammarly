import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/content/diff.js';
import { buildMessages, parseResult } from '../src/lib/prompt.js';
import { PROVIDERS, connectionFor, usableConnections, DEFAULTS } from '../src/lib/config.js';
import { analyze } from '../src/lib/llm.js';

const { diff, apply } = globalThis.PWDiff;

test('diff: identical text has no hunks', () => {
  assert.deepEqual(diff('Hello world.', 'Hello world.'), []);
});

test('diff: word substitutions become separate hunks', () => {
  const a = 'i has went to the store and buyed three apple.';
  const b = 'I went to the store and bought three apples.';
  const h = diff(a, b);
  assert.deepEqual(
    h.map((x) => [x.del, x.ins]),
    [
      ['i has', 'I'],
      ['buyed', 'bought'],
      ['apple', 'apples'],
    ],
  );
  assert.equal(apply(a, h), b);
});

test('diff: offsets point into the original', () => {
  const a = 'Their is a cat.';
  const [h] = diff(a, 'There is a cat.');
  assert.equal(a.slice(h.start, h.end), h.del);
});

test('diff: rejecting a hunk keeps the original fragment', () => {
  const a = 'teh cat sat on teh mat';
  const h = diff(a, 'the cat sat on the mat');
  assert.equal(h.length, 2);
  assert.equal(apply(a, h, [true, false]), 'the cat sat on teh mat');
  assert.equal(apply(a, h, [false, false]), a);
});

test('diff: newlines and punctuation are preserved', () => {
  const a = 'Hi team,\n\nmeeting is thursday.\nThanks';
  const b = 'Hi team,\n\nThe meeting is on Thursday.\nThanks';
  assert.equal(apply(a, diff(a, b)), b);
});

test('diff: unicode words', () => {
  const a = 'Tôi đi họk ở trường.';
  const b = 'Tôi đi học ở trường.';
  const h = diff(a, b);
  assert.deepEqual(h.map((x) => [x.del, x.ins]), [['họk', 'học']]);
});

test('diff: huge inputs fall back to one hunk', () => {
  const a = Array.from({ length: 3000 }, (_, i) => `w${i}`).join(' ');
  const b = Array.from({ length: 3000 }, (_, i) => `x${i}`).join(' ');
  assert.equal(apply(a, diff(a, b)), b);
});

test('parseResult: plain JSON', () => {
  const r = parseResult('{"text":"Fixed.","edits":[{"from":"fixd","to":"Fixed","type":"Spelling","why":"typo"}]}', 'fixd.');
  assert.equal(r.text, 'Fixed.');
  assert.deepEqual(r.edits, [{ from: 'fixd', to: 'Fixed', type: 'spelling', why: 'typo' }]);
});

test('parseResult: fenced JSON with prose and think block', () => {
  const raw = '<think>hmm {"x":1}</think>Sure! Here you go:\n```json\n{"text": "A \\"quoted\\" {brace}", "edits": []}\n```';
  assert.equal(parseResult(raw, 'a').text, 'A "quoted" {brace}');
});

test('parseResult: JSON embedded in prose without fences', () => {
  assert.equal(parseResult('Result: {"text":"ok"} done', 'ok').text, 'ok');
});

test('parseResult: keeps original surrounding whitespace and strips echoed tags', () => {
  assert.equal(parseResult('{"text":"<text>\\nHello.\\n</text>"}', '  hello.\n').text, '  Hello.\n');
});

test('parseResult: rejects garbage', () => {
  assert.throws(() => parseResult('I cannot help with that', 'x'));
  assert.throws(() => parseResult('{"answer":"x"}', 'x'));
});

test('buildMessages: check vs rewrite', () => {
  const c = buildMessages('hi', { mode: 'check' });
  assert.match(c[0].content, /smallest changes/);
  assert.equal(c[1].content, '<text>\nhi\n</text>');
  const r = buildMessages('hi', { mode: 'rewrite', tone: 'friendly', formality: 1, dialect: 'British English' });
  assert.match(r[0].content, /friendly tone at formality level 1 of 5 \(very casual\)/);
  assert.match(r[0].content, /British English/);
});

test('config: presets, keyless Kilo default, per-provider overrides', () => {
  for (const [id, p] of Object.entries(PROVIDERS)) {
    if (id !== 'custom') assert.match(p.baseUrl, /^https?:\/\//, id);
  }
  const d = connectionFor(DEFAULTS);
  assert.equal(d.provider, 'kilo');
  assert.equal(d.model, 'kilo-auto/free');
  assert.equal(PROVIDERS.kilo.needsKey, false);
  assert.equal(DEFAULTS.autoCheck, false);
  const c = connectionFor({ ...DEFAULTS, provider: 'openrouter' });
  assert.equal(c.model, 'openrouter/free');
  assert.equal(c.fallbackModel, 'deepseek/deepseek-v4.1-flash');
  const saved = connectionFor({ ...DEFAULTS, provider: 'openrouter', connections: { openrouter: { apiKey: 'k', model: 'm' } } });
  assert.equal(saved.apiKey, 'k');
  assert.equal(saved.model, 'm');
});

test('config: usableConnections follows the chain and skips providers without a key', () => {
  const ids = (s) => usableConnections({ ...DEFAULTS, ...s }).map((c) => c.provider);
  assert.deepEqual(ids({ provider: 'ollama' }), ['ollama']);
  assert.deepEqual(ids({ provider: 'openrouter' }), []);
  const connections = { groq: { apiKey: 'g' }, requesty: { apiKey: 'r' } };
  assert.deepEqual(ids({ provider: 'ollama', chain: ['groq', 'nvidia', 'requesty'], connections }), ['groq', 'requesty']);
});

// Fake OpenAI-compatible endpoints keyed by model name.
function fakeFetch(calls) {
  return async (url, { body, signal }) => {
    const { model } = JSON.parse(body);
    calls.push(`${new URL(url).host}|${model}`);
    if (model === 'limited') {
      return new Response(JSON.stringify({ error: { message: 'rate limited' } }), {
        status: 429,
        headers: { 'retry-after': '120' },
      });
    }
    if (model === 'slow') {
      // Node unrefs AbortSignal.timeout timers; hold the event loop open until the abort.
      const hold = setInterval(() => {}, 1000);
      return new Promise((_, reject) =>
        signal.addEventListener('abort', () => {
          clearInterval(hold);
          reject(signal.reason);
        }),
      );
    }
    const content = JSON.stringify({ text: 'Fixed.', edits: [] });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }));
  };
}
const conn = (host, model, fallbackModel = '') => ({ provider: 'custom', baseUrl: `http://${host}/v1`, model, fallbackModel });

test('analyze: a rate-limited provider falls back to the next and cools down', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', fakeFetch(calls));
  const conns = [conn('a.test', 'limited'), conn('b.test', 'ok')];
  const r = await analyze(conns, 'fixd.', {}, undefined, { cooldownMs: 1000 });
  assert.equal(r.text, 'Fixed.');
  assert.equal(r.model, 'ok');
  // Retry-After (120 s) outlasts the 1 s cool-down, so the next check skips a.test.
  await analyze(conns, 'fixd.', {}, undefined, { cooldownMs: 1000 });
  assert.deepEqual(calls, ['a.test|limited', 'b.test|ok', 'b.test|ok']);
});

test('analyze: a failed model sits out; a provider sits out once none of its models answer', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', fakeFetch(calls));
  // i.test: main model is rate limited, so later checks go straight to its fallback.
  const half = [conn('i.test', 'limited', 'ok'), conn('k.test', 'ok')];
  for (let n = 0; n < 2; n++) assert.equal((await analyze(half, 'x', {}, undefined, { timeoutMs: 100 })).model, 'ok');
  // Same provider, the fallback now fails too: with its main model still cooling,
  // nothing answered, so the whole provider sits out and k.test takes over.
  await analyze([conn('i.test', 'limited', 'slow'), conn('k.test', 'ok')], 'x', {}, undefined, { timeoutMs: 100 });
  await analyze(half, 'x', {}, undefined, { timeoutMs: 100 });
  assert.deepEqual(calls, ['i.test|limited', 'i.test|ok', 'i.test|ok', 'i.test|slow', 'k.test|ok', 'k.test|ok']);
});

test('analyze: no full response within the timeout moves on', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', fakeFetch(calls));
  const conns = [conn('c.test', 'slow'), conn('d.test', 'ok')];
  const t0 = Date.now();
  const r = await analyze(conns, 'fixd.', {}, undefined, { timeoutMs: 200, cooldownMs: 60000 });
  assert.equal(r.model, 'ok');
  assert.ok(Date.now() - t0 < 2000);
  await analyze(conns, 'fixd.', {}, undefined, { timeoutMs: 200, cooldownMs: 60000 });
  assert.deepEqual(calls, ['c.test|slow', 'd.test|ok', 'd.test|ok']);
});

test('analyze: when every provider is cooling down, nothing is sent until the cool-down ends', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', fakeFetch(calls));
  const conns = [conn('e.test', 'limited'), conn('f.test', 'slow')];
  const limits = { timeoutMs: 100, cooldownMs: 400, modelCooldownMs: 200 };
  await assert.rejects(analyze(conns, 'x', {}, undefined, limits), /no full response in 0 s/);
  // e.test asked for 120 s (Retry-After); f.test sits out 400 ms.
  await assert.rejects(analyze(conns, 'x', {}, undefined, limits), /Every provider is cooling down after failures\. Next try in 1 s\./);
  assert.deepEqual(calls, ['e.test|limited', 'f.test|slow']);
  await new Promise((r) => setTimeout(r, 450));
  await assert.rejects(analyze(conns, 'x', {}, undefined, limits));
  assert.deepEqual(calls, ['e.test|limited', 'f.test|slow', 'f.test|slow']);
});

test('analyze: cancelling stops the chain', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', fakeFetch(calls));
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 50);
  await assert.rejects(analyze([conn('g.test', 'slow'), conn('h.test', 'ok')], 'x', {}, ctrl.signal), { name: 'AbortError' });
  assert.deepEqual(calls, ['g.test|slow']);
});

test('llm: ClinePass gets the OpenAI response format header, Kilo free needs no key', async () => {
  const { analyze } = await import('../src/lib/llm.js');
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push({ url, headers: init.headers });
    const content = JSON.stringify({ text: 'Fine.' });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  };
  try {
    for (const provider of ['clinepass', 'kilo']) {
      const p = PROVIDERS[provider];
      await analyze([{ provider, baseUrl: p.baseUrl, apiKey: provider === 'kilo' ? '' : 'k', model: p.model }], 'Fine.');
    }
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(sent[0].url, 'https://api.cline.bot/api/v1/chat/completions');
  assert.equal(sent[0].headers['X-Response-Format'], 'openai');
  assert.equal(sent[1].url, 'https://ai-gateway.kilo.ai/api/v1/chat/completions');
  assert.equal(sent[1].headers['X-Response-Format'], undefined);
  assert.equal(sent[1].headers.Authorization, undefined);
  assert.equal(PROVIDERS.kilo.needsKey, false);
});
