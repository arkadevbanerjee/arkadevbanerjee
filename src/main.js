const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const film = root.classList.contains('film');
const touch = matchMedia('(hover: none)').matches;
const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seen = (el, fn, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting, e)), opts); io.observe(el); return io; };

// Light and dark, remembered, with a circle that grows from the switch.
const tgl = $('tgl');
tgl.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ } };
  if (!document.startViewTransition || still) return apply();
  const r = tgl.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  });
});

// The statement is split into words so it can light up as you scroll.
const stmt = $('stmt');
const words = stmt.textContent.trim().split(/\s+/);
stmt.replaceChildren(...words.flatMap((w, i) => { const s = document.createElement('span'); s.className = 'sw'; s.textContent = w; return i < words.length - 1 ? [s, ' '] : [s]; }));
const sws = [...stmt.querySelectorAll('.sw')];
if (!film) sws.forEach((s) => s.classList.add('lit'));

// ---------- The film engine ----------
// Each scene has beats. x is how far you are into the scene, in beats: 0 is the first beat, n the end.
// Elements with data-in/data-out fade and rise in and out with x. Elements with data-at get .on once x passes it.
const scenes = [...document.querySelectorAll('.scene')].map((el, i, all) => {
  const n = +el.dataset.beats || 0;
  return {
    el, n, i, last: i === all.length - 1, frame: el.querySelector('.frame') || el, title: el.dataset.title,
    step: (+el.dataset.step || 80) / 100,
    items: [...el.querySelectorAll('[data-in]')].map((e) => {
      const a = +e.dataset.in, o = e.dataset.out;
      return { e, a, b: o === 'end' ? Infinity : o != null ? +o : a + 1, op: -1, mix: e.hasAttribute('data-mix') };
    }),
    steps: [...el.querySelectorAll('[data-at]')].map((e) => ({ e, at: +e.dataset.at, on: null })),
    top: 0, H: 1, sp: 1, x: -9, xs: -9, c: 0, a: 1, live: false, hook: null, dark: () => el.classList.contains('dark'),
  };
});
const byId = Object.fromEntries(scenes.map((s) => [s.el.id, s]));
let H = innerHeight;
const measure = () => {
  H = scenes[0].frame.offsetHeight || innerHeight;
  scenes.forEach((s) => { s.top = s.el.offsetTop; s.H = H; s.sp = s.step * H; });
};
const paintScene = (s) => {
  const x = s.xs;
  for (const it of s.items) {
    // Each item is in, before or past. Crossing a threshold starts a timed transition in CSS,
    // so scrolling can never leave a line half faded or blurred.
    const past = x >= it.b - 0.3, open = it.a === 0 ? it.mix || s.a > 0.3 : x >= it.a - 0.3;
    const st = past ? 2 : open ? 1 : 0;
    if (st === it.op) continue;
    it.op = st;
    it.e.classList.toggle('in', st === 1);
    it.e.classList.toggle('past', st === 2);
  }
  for (const st of s.steps) { const on = x >= st.at; if (on !== st.on) { st.on = on; st.e.classList.toggle('on', on); } }
  s.frame.style.setProperty('--c', s.c.toFixed(3));
  s.frame.style.setProperty('--a', s.a.toFixed(3));
  if (s.hook) s.hook(x, s);
};

const hd = $('hd'), rail = $('rail'), railT = $('railt'), railS = $('rails');
const chapters = scenes.filter((s) => s.title && !s.last);
const segs = chapters.map((s) => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-label', 'Go to ' + s.title);
  b.append(document.createElement('i'));
  b.addEventListener('click', () => go(s.el.id));
  railS.append(b);
  return b;
});
const go = (id) => {
  const s = byId[id];
  if (!s) return;
  scrollTo({ top: s.top + (s.n ? 0 : 0), behavior: still ? 'auto' : 'smooth' });
};

let last = performance.now(), raf = 0, settling = 0;
const tick = (now) => {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const y = scrollY, k = 1 - Math.exp(-dt * 14);
  let moving = false, cur = scenes[0];
  for (const s of scenes) {
    const live = y > s.top - H * 1.05 && y < s.top + s.n * s.sp + H * 1.05;
    if (s.top - y <= 40) cur = s;
    if (!live) {
      if (s.live) { s.live = false; s.xs = s.x = clamp((y - s.top) / s.sp, -2, s.n + 2); s.c = s.last ? 0 : clamp((y - s.top - s.n * s.sp) / H); s.a = clamp(1 - (s.top - y) / H); paintScene(s); }
      continue;
    }
    s.live = true;
    s.x = (y - s.top) / s.sp;
    s.xs += (s.x - s.xs) * (Math.abs(s.x - s.xs) > 6 ? 1 : k);
    if (Math.abs(s.x - s.xs) < 0.0015) s.xs = s.x; else moving = true;
    s.c = s.last ? 0 : clamp((y - s.top - s.n * s.sp) / H);
    s.a = clamp(1 - (s.top - y) / H);
    paintScene(s);
  }
  // Header and rail turn light over dark scenes.
  const dark = cur.dark();
  hd.classList.toggle('on-dark', dark);
  rail.classList.toggle('on-dark', dark);
  const end = scenes[scenes.length - 1];
  rail.classList.toggle('gone', y > end.top - H * 0.8);
  railT.textContent = y < 40 ? 'Scroll to begin' : cur.title || '';
  chapters.forEach((s, j) => {
    const p = clamp((y - s.top + H) / (s.n * s.sp + H));
    segs[j].style.setProperty('--p', p.toFixed(3));
    segs[j].style.color = s === cur ? 'currentColor' : '';
  });
  if (moving || settling-- > 0) raf = requestAnimationFrame(tick);
};
const kick = () => { if (!film) return; settling = 2; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

// ---------- Scene hooks ----------
// Why: the sentence lights word by word through its beat.
if (byId.why) byId.why.hook = (x) => { const n = Math.round(clamp((x + 0.55) / 0.95) * sws.length); sws.forEach((s, i) => s.classList.toggle('lit', i < n)); };

// Path: the line draws as the story moves on.
const tlfill = $('tlfill');
// How I work: the rule for the current beat lights up in the rulebook.
const book = $('book'), rules = [...book.querySelectorAll('li')], ol = book.querySelector('ol');
let hotK = -1;
if (byId.how) byId.how.hook = (x) => {
  const k = clamp(Math.floor(x + 0.3), 0, 5);
  if (k === hotK) return;
  hotK = k;
  book.classList.toggle('focus', k > 0);
  rules.forEach((r) => r.classList.toggle('hot', +r.dataset.r === k));
  // On a short screen the rulebook shows a window of its list, so it scrolls to the lit rule.
  const hot = rules.find((r) => +r.dataset.r === k) || rules[0];
  ol.classList.toggle('fade', ol.scrollHeight > ol.clientHeight + 1);
  if (ol.scrollHeight > ol.clientHeight + 1) ol.scrollTo({ top: Math.max(0, hot.offsetTop - ol.offsetTop - (ol.clientHeight - hot.offsetHeight) / 2), behavior: still ? 'auto' : 'smooth' });
};
if (byId.path) byId.path.hook = (x) => { tlfill.style.setProperty('--f', clamp((x + 0.4) / 3.9).toFixed(3)); };

// AI: the eval head rewinds to the bug.
const git = $('git');
// On a short screen a pane shows the newest lines, like a real terminal.
const feeds = [...document.querySelectorAll('#ai .lines, #ai .git-msg')];
let feedK = -99;
if (byId.ai) byId.ai.hook = (x) => {
  git.classList.toggle('rw', x >= 4.98);
  const k = Math.floor(x * 20);
  if (k === feedK) return;
  feedK = k;
  feeds.forEach((f) => {
    if (f.scrollHeight <= f.clientHeight + 1) return;
    const on = [...f.children].filter((c) => c.classList.contains('on')).pop();
    const top = on ? Math.max(0, on.offsetTop - f.offsetTop + on.offsetHeight - f.clientHeight) : 0;
    f.classList.toggle('fade', top > 0);
    f.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
  });
};

// Starling: the card opens to the full screen, and the fleet changes shape with each beat.
const sky = $('sky'), skyEdge = $('skyedge');
let stars = null;
if (byId.starling) byId.starling.dark = () => (byId.starling.skyTop ?? 999) < 36;
const skyClip = (x, s) => {
  const W = innerWidth, Hh = s.H, e = 1 - Math.pow(1 - clamp((x - 0.35) / 0.55), 3);
  const narrow = W < 900;
  const cw = Math.min(1100, W - (narrow ? 32 : 2 * Math.min(96, W * 0.06))), ch = Math.min(Hh * (narrow ? 0.42 : 0.5), cw * 0.62);
  const t0 = Hh * (narrow ? 0.3 : 0.4), l0 = (W - cw) / 2, b0 = Math.max(0, Hh - t0 - ch);
  const r = 28 * (1 - e);
  s.skyTop = t0 * (1 - e);
  const ins = (t0 * (1 - e)).toFixed(1) + 'px ' + (l0 * (1 - e)).toFixed(1) + 'px ' + (b0 * (1 - e)).toFixed(1) + 'px ' + (l0 * (1 - e)).toFixed(1) + 'px';
  sky.style.clipPath = 'inset(' + ins + ' round ' + r.toFixed(1) + 'px)';
  // The closed card's edge, so a dark card still reads as a card on a dark page.
  skyEdge.style.inset = ins; skyEdge.style.borderRadius = r.toFixed(1) + 'px'; skyEdge.style.opacity = (1 - e).toFixed(3);
};
if (byId.starling) byId.starling.hook = (x, s) => { if (film) skyClip(x, s); stars?.setX(x); };

// Numbers: each beat's count runs up and its bars grow while the beat plays.
const pq = [...document.querySelectorAll('#proof .bt.proof')].map((bt) => ({ k: +bt.dataset.in, cnts: [...bt.querySelectorAll('.cnt')], bars: [...bt.querySelectorAll('.wk i')], rows: [...bt.querySelectorAll('.hist i')] }));
if (byId.proof) byId.proof.hook = (x) => pq.forEach((g) => {
  // The first count starts while its sheet is still rising, so it never sits at zero on screen.
  const u = g.k ? clamp((x - g.k + 0.6) / 0.75) : clamp((x + 1) / 0.9), e = 1 - Math.pow(1 - u, 3);
  g.cnts.forEach((c) => { const d = +(c.dataset.d || 0); c.textContent = (+c.dataset.n * e).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); });
  g.bars.forEach((b, i, a) => { b.style.transform = 'scaleY(' + clamp((u * 1.25 - (i / a.length) * 0.8) / 0.45).toFixed(3) + ')'; });
  g.rows.forEach((r, i, a) => { r.style.transform = 'scaleX(' + clamp((u * 1.25 - (i / a.length) * 0.5) / 0.6).toFixed(3) + ')'; });
});

// Tools: the most-used ones arrive one by one, then the rest fill in.
const tfit = $('tfit'), tgrid = $('tgrid');
const most = [...tgrid.querySelectorAll('li.m')];
most.forEach((li, i) => { li.dataset.at = (-0.55 + i * 0.03).toFixed(3); });
byId.tools?.steps.push(...most.map((e) => ({ e, at: +e.dataset.at, on: null })));
[...tgrid.querySelectorAll('li:not(.m)')].forEach((li, i) => li.style.setProperty('--d', (i * 0.006).toFixed(3) + 's'));
if (byId.tools) byId.tools.hook = (x) => { tfit.classList.toggle('all', x >= 0.82); };
const fitTools = () => {
  // Fit the grid into its box: widen it so it wraps less, then scale it down.
  const fit = () => {
    tgrid.style.transform = ''; tgrid.style.width = '';
    const avail = tfit.clientHeight, wa = tfit.clientWidth;
    if (tgrid.scrollHeight <= avail) return 1;
    // The largest scale at which the grid, widened to fill the width once scaled, still fits the height.
    let lo = 0.3, hi = 1;
    for (let i = 0; i < 7; i++) { const k = (lo + hi) / 2; tgrid.style.width = (wa / k) + 'px'; if (tgrid.scrollHeight * k <= avail) lo = k; else hi = k; }
    tgrid.style.width = (wa / lo) + 'px';
    return lo;
  };
  // All tools at once only while their names stay readable. Else the most-used only, then as one flowing list.
  const cramped = () => parseFloat(getComputedStyle(most[0]).fontSize) * fit() < 10.5 || most.some((li) => li.offsetWidth > li.parentElement.clientWidth + 1);
  tfit.classList.remove('lite', 'flow');
  if (cramped()) tfit.classList.add('lite');
  if (cramped()) tfit.classList.add('flow');
  const s = fit();
  tgrid.style.transform = s < 1 ? 'scale(' + s.toFixed(3) + ')' : '';
};
const sheet = $('sheet');
$('allbtn').addEventListener('click', () => { const g = tgrid.cloneNode(true); g.removeAttribute('id'); g.style.cssText = ''; $('sheetb').replaceChildren(g); sheet.showModal(); });
$('sheetx').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

// Me: the portrait drifts and the words run with your scroll.
const mq = $('mq'), ph = $('ph');
let mx = 0, half = 0;
if (byId.me) byId.me.hook = (x, s) => {
  if (!half) half = mq.scrollWidth / 2;
  mx = -((scrollY * 0.45) % half);
  mq.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,0,0)';
  ph.style.setProperty('--py', (clamp(x + 1, 0, 2.2) * -2).toFixed(2));
};
const clock = $('clock');
const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const tickClock = () => { clock.textContent = fmt.format(new Date()) + ' IST'; };
tickClock(); setInterval(tickClock, 15000);

// Talk: the line under "Let's talk" draws as the sheet arrives.
const ft = $('contact');
const sig = ft.querySelector('.sig');
const talk = scenes[scenes.length - 1];
talk.hook = () => { sig.style.setProperty('--u', clamp((scrollY - (talk.top - H * 0.6)) / (H * 0.55)).toFixed(3)); };

// ---------- Hello: a terminal driven by the 3D keyboard ----------
const stage = $('stage'), kt = $('kt');
const heroSplit = matchMedia('(min-width: 1100px) and (min-height: 600px)');
if (touch) $('kbn').firstChild.textContent = 'go on, tap it and type ';
const kb = { api: null };
const CODE = { ' ': 'Space', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash', '`': 'Backquote' };
const codeOf = (ch) => (/[a-z]/i.test(ch) ? 'Key' + ch.toUpperCase() : /[0-9]/.test(ch) ? 'Digit' + ch : CODE[ch]);
const CHAR = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
const charOf = (code) => (code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : CHAR[code]);
const SECTIONS = { why: 'why', path: 'path', ai: 'ai', agents: 'ai', work: 'ai', how: 'how', rules: 'how', harness: 'how', numbers: 'proof', stats: 'proof', proof: 'proof', starling: 'starling', projects: 'starling', tools: 'tools', about: 'me', me: 'me', contact: 'contact' };
const lines = [];
let input = '';
const maxLines = () => (heroSplit.matches ? 5 : stage.classList.contains('split') ? 12 : innerWidth < 600 ? 3 : 4);
const render = () => {
  kt.replaceChildren(...lines.slice(-maxLines()).map(([cls, text, prompt]) => {
    const d = document.createElement('div');
    d.className = 'kt-l ' + cls;
    if (prompt) { const b = document.createElement('b'); b.textContent = '› '; d.append(b); }
    d.append(text);
    return d;
  }));
  const p = document.createElement('div');
  p.className = 'kt-l';
  const b = document.createElement('b'); b.textContent = '› ';
  const c = document.createElement('i'); c.className = 'caret';
  p.append(b, input, c);
  kt.append(p);
  kt.scrollTop = kt.scrollHeight;
  kt.classList.toggle('clip', kt.scrollHeight > kt.clientHeight + 1 || kt.firstElementChild.offsetTop < 0);
};
const say = (text, cls = 'out') => lines.push([cls, text]);
const jump = (id) => { say('opening ' + id + '…'); setTimeout(() => go(SECTIONS[id]), 500); };
const run = (raw) => {
  const cmd = raw.trim().toLowerCase();
  lines.push(['', raw, true]);
  if (!cmd) return;
  const arg = cmd.split(/\s+/).slice(1).join(' ');
  const word = cmd.split(/\s+/)[0];
  if (word === 'help') say('try: whoami, ls, about, ai, how, numbers, tools, contact, clear');
  else if (word === 'whoami') say('Arkadev Banerjee. Software engineer in Kolkata, deep into AI agents.');
  else if (word === 'ls') say('why  me  path  ai  how  numbers  starling  tools  contact');
  else if (word === 'clear') lines.length = 0;
  else if (word === 'sudo') say('nice try.', 'warn');
  else if (word === 'rm') say('blocked by a guardrail. I build those.', 'warn');
  else if (word === 'hi' || word === 'hello' || word === 'hey') say('hi! type help to see what I can do.');
  else if (word === 'email' || word === 'mail') say('arkadev220701@gmail.com');
  else if (word === 'exit') say('no exit here. scroll down instead.');
  else if ((word === 'cd' || word === 'open') && SECTIONS[arg]) jump(arg);
  else if (SECTIONS[word]) jump(word);
  else say('command not found: ' + word + '. type help', 'warn');
};
const typeChar = (ch) => { if (input.length < 42) input += ch; };
const keyAction = (code, key) => {
  if (code === 'Enter') { run(input); input = ''; }
  else if (code === 'Backspace') input = input.slice(0, -1);
  else if (code === 'Escape' || (code === 'Backquote' && !key)) input = '';
  else if (key && key.length === 1) typeChar(key);
  else if (!key) { const ch = charOf(code); if (ch) typeChar(ch); }
  render();
};
// A ghost types a few commands until you take over.
let ghost = !still, gTimer = 0, stageOn = false;
const SCRIPT = ['whoami', 'rm -rf /', 'help'];
const ghostRun = async () => {
  const wait = (ms) => new Promise((r) => { gTimer = setTimeout(r, ms); });
  while (ghost) {
    for (const cmd of SCRIPT) {
      for (const ch of cmd) {
        while (!stageOn && ghost) await wait(400);
        if (!ghost) return;
        kb.api?.tap(codeOf(ch));
        typeChar(ch); render();
        await wait(70 + Math.random() * 90);
      }
      await wait(260);
      if (!ghost) return;
      kb.api?.tap('Enter');
      run(input); input = ''; render();
      await wait(1700);
    }
    await wait(5200);
    if (ghost) { lines.length = 0; render(); }
  }
};
const takeOver = () => {
  if (!ghost) return;
  ghost = false; clearTimeout(gTimer);
  $('kbn').classList.add('gone');
  lines.length = 0; input = '';
  say('your turn. type help and press return.', 'ok');
  render();
};
seen(stage, (on) => { stageOn = on; });
render();
if (ghost) setTimeout(ghostRun, 1200); else { say('click the keyboard and type help.', 'ok'); render(); }
const kin = $('ktin');
stage.addEventListener('pointerdown', (e) => { takeOver(); if (e.target !== kin) stage.focus({ preventScroll: true }); });
kin.addEventListener('focus', takeOver);
kin.addEventListener('input', () => {
  const v = kin.value.slice(0, 42);
  if (v.startsWith(input)) for (const ch of v.slice(input.length)) { const c = codeOf(ch); if (c) kb.api?.tap(c); }
  input = v; render();
});
kin.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key !== 'Enter') return;
  e.preventDefault(); kb.api?.tap('Enter');
  run(input); input = ''; kin.value = ''; render();
});
stage.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') return;
  if (e.metaKey || e.ctrlKey) { kb.api?.tap(e.code); return; }
  takeOver();
  kb.api?.down(e.code === 'Backquote' ? 'Escape' : e.code);
  e.preventDefault();
  keyAction(e.code, e.key.length === 1 ? e.key : '');
});
stage.addEventListener('keyup', (e) => kb.api?.up(e.code === 'Backquote' ? 'Escape' : e.code));
stage.addEventListener('blur', () => kb.api?.upAll());

// ---------- 3D loads only when it is about to be seen ----------
const lazy = (el, fn) => {
  const io = seen(el, (on) => {
    if (!on) return;
    io.disconnect();
    import('./scenes.js').then(fn).catch((e) => console.warn('3D unavailable', e));
  }, { rootMargin: '400px' });
};
lazy($('gl'), (m) => { kb.api = m.keyboard($('gl'), stage, still, (code) => { takeOver(); stage.focus({ preventScroll: true }); keyAction(code, ''); }); requestAnimationFrame(() => stage.classList.add('ready')); });
lazy($('gl2'), (m) => { stars = m.starling($('gl2'), still, film); kick(); });

// ---------- Start ----------
const relayout = () => { measure(); if (film) fitTools(); render(); scenes.forEach((s) => { s.live = true; s.xs = s.x = (scrollY - s.top) / s.sp; }); kick(); };
if (!film) { tfit.classList.add('all'); git.classList.add('rw'); most.forEach((li) => li.classList.add('on')); }
addEventListener('scroll', kick, { passive: true });
// A phone browser shows and hides its toolbar while you scroll. Nothing here depends on that height
// (frames use the large viewport), so skip the heavy relayout instead of stalling the scroll.
let lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  if (touch && innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) return;
  lastW = innerWidth; lastH = innerHeight; relayout();
});
document.fonts?.ready.then(relayout);
relayout();
