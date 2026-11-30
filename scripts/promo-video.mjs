// Render a ~45 s 1080p promo video (dist/penwright-promo.mp4) of the real extension.
// Model replies are scripted by the local mock server; frames come from a CDP
// screencast and are encoded with ffmpeg.
// Usage: node scripts/promo-video.mjs
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startMock, launch, configure } from '../test/harness.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'dist', 'penwright-promo.mp4');
const LOGO = `data:image/png;base64,${readFileSync(join(ROOT, 'pages/assets/logo-300.png')).toString('base64')}`;

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Mail</title><style>
  :root { --band: #24170e; --cream: #f3e6cf; --gold: #c9a063; --muted: #a8936f; --paper: #efe7da; }
  * { box-sizing: border-box; }
  body { margin: 0; height: 100vh; overflow: hidden; background: #eef0f3;
    font: 15px/1.55 system-ui, sans-serif; color: #1f2328; }
  .chrome { height: 74px; background: #dee1e6; border-bottom: 1px solid #c7cbd1; }
  .tabs { height: 36px; display: flex; align-items: flex-end; padding-left: 12px; }
  .tab { background: #fff; height: 30px; width: 220px; border-radius: 8px 8px 0 0; padding: 6px 14px;
    font-size: 12px; color: #3c4043; }
  .omni { display: flex; align-items: center; gap: 10px; height: 38px; background: #fff; padding: 0 12px; }
  .url { flex: 1; background: #f1f3f4; border-radius: 16px; height: 28px; padding: 4px 16px; font-size: 13px; color: #3c4043; }
  .omni img { width: 20px; height: 20px; }
  .card { position: absolute; left: 56px; top: 104px; width: 640px; background: #fff; border: 1px solid #d0d7de;
    border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
  .bar { padding: 10px 16px; border-bottom: 1px solid #eaeef2; font-weight: 600; }
  .row { display: flex; gap: 10px; padding: 8px 16px; border-bottom: 1px solid #eaeef2; color: #57606a; }
  .row span { color: #1f2328; }
  #body { min-height: 210px; padding: 12px 16px 36px; outline: none; }
  #body p { margin: 0 0 10px; }
  .caption { position: absolute; left: 56px; top: 470px; width: 640px; transition: opacity .35s, transform .35s; }
  .caption.hide { opacity: 0; transform: translateY(8px); }
  .caption .label { color: #9a6b2f; font-size: 12px; font-weight: 700; letter-spacing: .24em; text-transform: uppercase; }
  .caption .label::before { content: ''; display: inline-block; width: 28px; height: 2px; background: var(--gold);
    vertical-align: middle; margin-right: 12px; }
  .caption h2 { margin: 10px 0 0; font-size: 38px; line-height: 1.15; color: #24170e; letter-spacing: -.01em; }
  .caption p { margin: 10px 0 0; font-size: 17px; color: #57606a; }
  #cursor { position: fixed; left: 0; top: 0; width: 22px; height: 22px; z-index: 2147483647; pointer-events: none;
    transform: translate(-100px, -100px); }
  #cursor .ring { position: absolute; left: -14px; top: -14px; width: 28px; height: 28px; border-radius: 50%;
    border: 2px solid var(--gold); opacity: 0; }
  #cursor.down .ring { animation: ring .45s ease-out; }
  @keyframes ring { from { opacity: 1; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
  .card-screen { position: fixed; inset: 0; z-index: 2147483646; background: var(--band); color: var(--cream);
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    transition: opacity .7s; }
  .card-screen.hide { opacity: 0; pointer-events: none; }
  .card-screen::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 8px; background: var(--gold); }
  .card-screen .in { opacity: 0; transform: translateY(14px); transition: opacity .7s, transform .7s; }
  .card-screen.show .in { opacity: 1; transform: none; }
  .card-screen.show .in.d1 { transition-delay: .25s; } .card-screen.show .in.d2 { transition-delay: .5s; }
  .card-screen.show .in.d3 { transition-delay: .75s; } .card-screen.show .in.d4 { transition-delay: 1s; }
  .kicker { color: var(--gold); font-size: 13px; font-weight: 700; letter-spacing: .32em; text-transform: uppercase; }
  .rule { width: 0; height: 2px; background: var(--gold); margin: 22px auto; transition: width 1s .4s; }
  .card-screen.show .rule { width: 120px; }
  .card-screen h1 { margin: 18px 0 0; font-size: 72px; letter-spacing: -.01em; }
  .card-screen h3 { margin: 0; font-size: 30px; font-weight: 500; color: var(--cream); }
  .card-screen h3 em { color: var(--gold); font-style: normal; }
  .grid { display: grid; grid-template-columns: repeat(3, 300px); gap: 18px; margin-top: 34px; text-align: left; }
  .cell { border: 1px solid #3d2b1d; border-top: 2px solid var(--gold); padding: 18px 20px; background: #2c1d12; }
  .cell b { display: block; color: var(--gold); font-size: 11px; letter-spacing: .24em; text-transform: uppercase; }
  .cell span { display: block; margin-top: 8px; font-size: 17px; line-height: 1.45; }
  .providers { margin-top: 26px; color: var(--muted); font-size: 15px; letter-spacing: .14em; text-transform: uppercase; }
  .cta { margin-top: 30px; display: inline-block; background: var(--gold); color: var(--band); font-weight: 700;
    padding: 14px 30px; font-size: 18px; letter-spacing: .04em; }
</style></head><body>
<div class="chrome">
  <div class="tabs"><div class="tab">Inbox – Mail</div></div>
  <div class="omni"><span style="color:#5f6368">&#8592; &#8594; &#8635;</span>
    <div class="url">mail.example.com/compose</div><img src="${LOGO}" alt=""></div>
</div>
<div class="card">
  <div class="bar">New message</div>
  <div class="row">To <span>sarah@example.com</span></div>
  <div class="row">Subject <span>Proposal review</span></div>
  <div id="body" contenteditable="true"><p>Hi Sarah,</p><p id="para"><br></p><p>Best,<br>Alex</p></div>
</div>
<div class="caption hide" id="caption"><div class="label" id="capLabel"></div><h2 id="capTitle"></h2><p id="capText"></p></div>

<div class="card-screen show" id="intro">
  <img class="in" src="${LOGO}" width="132" height="132" alt="">
  <h1 class="in d1">Penwright</h1>
  <div class="kicker in d2">Writing assistant for your browser</div>
  <div class="rule"></div>
  <h3 class="in d3">Write clearly, with the <em>language model you choose</em>.</h3>
</div>

<div class="card-screen hide" id="features">
  <div class="kicker in">Your model · your key · your data</div>
  <h3 class="in d1" style="margin-top:16px;font-size:40px;font-weight:700">Bring the LLM <em>you</em> trust.</h3>
  <div class="grid">
    <div class="cell in d2"><b>Any provider</b><span>Free OpenRouter models out of the box, or any OpenAI-compatible endpoint.</span></div>
    <div class="cell in d3"><b>Private</b><span>No analytics. Your text goes only to the endpoint you set, even a local model.</span></div>
    <div class="cell in d4"><b>Lightweight</b><span>Open source, MIT licensed, no runtime dependencies, under 40 KB.</span></div>
  </div>
  <div class="providers in d4">OpenRouter · OpenAI · DeepSeek · Ollama · LM Studio · Custom</div>
</div>

<div class="card-screen hide" id="outro">
  <img class="in" src="${LOGO}" width="110" height="110" alt="">
  <h1 class="in d1">Penwright</h1>
  <div class="rule"></div>
  <h3 class="in d2">Free &amp; open source for <em>Chrome, Edge, Firefox</em> and more.</h3>
  <div class="in d3"><div class="cta">Search “Penwright” in your browser’s add-on store</div></div>
</div>

<div id="cursor"><div class="ring"></div><svg viewBox="0 0 22 22" width="22" height="22">
  <path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13 19.4 L10.1 13 L16 13 Z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg></div>
<script>
  const cur = document.getElementById('cursor');
  addEventListener('mousemove', (e) => {
    if (document.documentElement.lastElementChild !== cur) document.documentElement.append(cur);
    cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
  }, true);
  addEventListener('mousedown', () => { cur.classList.remove('down'); void cur.offsetWidth; cur.classList.add('down'); }, true);
</script>
</body></html>`;

const FIXES = [
  ['for you quick', 'for your quick', 'grammar', 'Possessive "your" is needed before a noun.'],
  ['I has', 'I have', 'grammar', 'Use "have" with the subject "I".'],
  ['their are', 'there are', 'spelling', '"There" introduces existence; "their" is possessive.'],
  ['few point ', 'few points ', 'grammar', '"A few" takes a plural noun.'],
  ['friday', 'Friday', 'spelling', 'Days of the week are capitalized.'],
  ['tomorow', 'tomorrow', 'spelling', 'Misspelled word.'],
];
const FORMAL = [
  ['Thanks for', 'Thank you for'],
  ['quick reply', 'prompt reply'],
  ['proposal and', 'proposal, and'],
  ['Could we meet', 'Would you be available to meet'],
  ['Best,', 'Best regards,'],
];
const TYPED =
  'Thanks for you quick reply. I has reviewed the proposal and their are a few point we should discuss before friday. Could we meet tomorow afternoon?';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function respond(system, text) {
  let out = text;
  const edits = [];
  for (const [from, to, type, why] of FIXES) {
    if (out.includes(from)) {
      out = out.replaceAll(from, to);
      edits.push({ from: from.trim(), to: to.trim(), type, why });
    }
  }
  if (/Rewrite the user's text/.test(system)) {
    await sleep(1600);
    const tone = [];
    for (const [from, to] of FORMAL) {
      if (out.includes(from)) {
        out = out.replace(from, to);
        tone.push({ from, to, type: 'tone', why: 'More professional wording.' });
      }
    }
    return { text: out, edits: tone };
  }
  await sleep(1100);
  return { text: out, edits };
}

const mock = await startMock({ page: PAGE, respond });
const b = await launch({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
await configure(b.sw, {
  provider: 'openrouter',
  connections: {
    openrouter: { baseUrl: `http://localhost:${mock.port}/v1`, apiKey: 'sk-or-demo', model: 'deepseek/deepseek-v4.1-flash', fallbackModel: '' },
  },
  autoCheck: true,
  delayMs: 600,
  minChars: 5,
  tone: 'neutral',
  formality: 4,
  disabledSites: [],
});
const page = await b.context.newPage();
await page.goto(`http://127.0.0.1:${mock.port}/page`);
await page.waitForTimeout(500);

// Screencast: keep every frame with its timestamp.
const frames = [];
const cdp = await b.context.newCDPSession(page);
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  frames.push({ data, t: metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 });

// Helpers ------------------------------------------------------------------
let pos = { x: 1100, y: 640 };
async function moveTo(x, y, ms = 700) {
  const n = Math.max(12, Math.round(ms / 16));
  const from = pos;
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(16);
  }
  pos = { x, y };
}
async function clickOn(locator, ms) {
  const box = await locator.boundingBox();
  await moveTo(box.x + box.width / 2, box.y + box.height / 2, ms);
  await sleep(180);
  await page.mouse.down();
  await sleep(70);
  await page.mouse.up();
}
async function caption(label, title, text = '') {
  await page.evaluate(() => document.getElementById('caption').classList.add('hide'));
  await sleep(380);
  await page.evaluate(
    ([l, t, x]) => {
      document.getElementById('capLabel').textContent = l;
      document.getElementById('capTitle').textContent = t;
      document.getElementById('capText').textContent = x;
      document.getElementById('caption').classList.remove('hide');
    },
    [label, title, text],
  );
}
const screen = (id, on) =>
  page.evaluate(
    ([id, on]) => {
      const el = document.getElementById(id);
      el.classList.toggle('hide', !on);
      if (on) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
      else el.classList.remove('show');
    },
    [id, on],
  );
const badge = page.locator('penwright-root .badge');
const panel = page.locator('penwright-root .panel');

// Script -------------------------------------------------------------------
// 1. Title card.
await sleep(3800);
await screen('intro', false);
await sleep(700);

// 2. Type with mistakes.
await caption('01 · Works where you write', 'Type anywhere on the web.', 'Email, docs, forms, chat boxes and rich-text editors.');
await sleep(900);
await clickOn(page.locator('#para'), 900);
for (const ch of TYPED) {
  await page.keyboard.type(ch);
  await sleep(ch === ' ' ? 55 : 28 + Math.random() * 30);
}
await badge.and(page.locator('[data-state="checking"]')).waitFor();
await caption('02 · Grammar & spelling', 'Penwright checks when you pause.', 'Powered by the LLM you choose.');
await badge.and(page.locator('[data-state="issues"]')).waitFor();
await sleep(1200);

// 3. Review corrections.
await clickOn(badge, 900);
await panel.waitFor();
await caption('03 · Review', 'See every fix as a word-level diff.', 'Each change comes with a short explanation.');
await sleep(2600);
const hunk = panel.locator('.text .hunk').nth(4);
await caption('03 · Review', 'Click a change to skip it.', 'You stay in control of your own words.');
await clickOn(hunk, 800);
await sleep(1300);
await clickOn(hunk, 300);
await sleep(1100);

// 4. Apply.
await caption('04 · Apply', 'One click fixes them all.', 'Keeps your editor’s undo history and formatting.');
await sleep(600);
await clickOn(panel.getByRole('button', { name: /Apply \d+ changes/ }), 800);
await sleep(2600);

// 5. Tone & rewrite.
await caption('05 · Tone & rewrite', 'Rewrite in 8 tones.', 'From casual to formal: friendly, confident, professional, concise…');
await badge.waitFor();
await clickOn(badge, 900);
await panel.waitFor();
await sleep(500);
await clickOn(panel.getByRole('tab', { name: /Tone/ }), 700);
await sleep(700);
await clickOn(panel.getByRole('button', { name: 'Professional' }), 700);
await sleep(600);
await clickOn(panel.getByRole('button', { name: 'Rewrite' }), 700);
await panel.getByRole('button', { name: 'Show clean' }).waitFor({ timeout: 15000 });
await sleep(2800);
await clickOn(panel.getByRole('button', { name: 'Show clean' }), 700);
await sleep(2000);
await clickOn(panel.getByRole('button', { name: /Apply/ }), 800);
await caption('05 · Tone & rewrite', 'Polished, in your voice.', '');
await sleep(2600);

// 6. Features and outro.
await moveTo(1300, 760, 400);
await page.evaluate(() => { document.activeElement.blur(); document.getElementById('cursor').style.display = 'none'; });
await screen('features', true);
await sleep(5600);
await screen('outro', true);
await sleep(300);
await screen('features', false);
await sleep(5000);

const end = Date.now() / 1000;
await cdp.send('Page.stopScreencast');
await b.context.close();
mock.server.close();

// Encode -------------------------------------------------------------------
const tmp = mkdtempSync(join(tmpdir(), 'penwright-promo-'));
let list = '';
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`;
  writeFileSync(join(tmp, name), Buffer.from(f.data, 'base64'));
  const next = frames[i + 1]?.t ?? end;
  list += `file '${name}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
});
list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
writeFileSync(join(tmp, 'list.txt'), list);
mkdirSync(join(ROOT, 'dist'), { recursive: true });
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'),
  '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', OUT,
]);
rmSync(tmp, { recursive: true });
console.log(`${frames.length} frames, ${(end - frames[0].t).toFixed(1)} s -> ${OUT}`);
