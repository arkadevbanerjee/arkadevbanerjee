import './site.css';

const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const $ = (id) => document.getElementById(id);
const seen = (el, fn, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting, e)), opts); io.observe(el); return io; };

// Tab title types itself once, and says hello when you come back.
const title = document.title;
if (!still) {
  let i = 0;
  const typeTitle = () => { i++; document.title = title.slice(0, i) + (i < title.length ? ' ▍' : ''); if (i < title.length) setTimeout(typeTitle, 45); };
  document.title = '▍';
  setTimeout(typeTitle, 400);
}
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'psst, the keyboard is waiting' : title; });

// Header turns solid once the page scrolls.
const hd = $('hd');
const onScroll = () => hd.classList.toggle('on', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Light and dark, remembered, with a circle that grows from the switch.
const tgl = $('tgl');
tgl.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
  };
  if (!document.startViewTransition || still) return apply();
  const r = tgl.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
  });
});

// Phone menu.
const ov = $('ov');
const setMenu = (open) => { ov.classList.toggle('open', open); root.classList.toggle('menu-open', open); root.style.overflow = open ? 'hidden' : ''; };
$('mnu').addEventListener('click', () => setMenu(true));
$('ovx').addEventListener('click', () => setMenu(false));
ov.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// Buttons lean toward the cursor.
if (!touch && !still) {
  document.querySelectorAll('.mag').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const b = el.getBoundingClientRect();
      el.style.transition = 'background-color .4s,color .4s';
      el.style.transform = 'translate(' + (e.clientX - b.left - b.width / 2) * 0.22 + 'px,' + (e.clientY - b.top - b.height / 2) * 0.32 + 'px)';
    });
    el.addEventListener('mouseleave', () => {
      el.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1),background-color .4s,color .4s';
      el.style.transform = '';
    });
  });
}

// Numbers carousel.
const car = $('car');
$('prev').addEventListener('click', () => car.scrollBy({ left: -380, behavior: 'smooth' }));
$('next').addEventListener('click', () => car.scrollBy({ left: 380, behavior: 'smooth' }));

// Numbers count up once, when they come into view.
document.querySelectorAll('.cnt').forEach((el) => {
  const io = seen(el, (on) => {
    if (!on) return;
    io.disconnect();
    if (still) return;
    const to = +el.dataset.to, dec = +(el.dataset.dec || 0), t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1500), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
});

// ---------- Hero: a terminal driven by the 3D keyboard ----------
const stage = $('stage'), kt = $('kt');
if (touch) $('kbn').firstChild.textContent = 'go on, tap it and type ';
const kb = { api: null };
const CODE = { ' ': 'Space', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash', '`': 'Backquote' };
const codeOf = (ch) => (/[a-z]/i.test(ch) ? 'Key' + ch.toUpperCase() : /[0-9]/.test(ch) ? 'Digit' + ch : CODE[ch]);
const CHAR = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
const charOf = (code) => (code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : CHAR[code]);
const SECTIONS = { numbers: 'numbers', projects: 'projects', work: 'work', about: 'about', tools: 'tools', words: 'words', contact: 'contact' };
const lines = [];
let input = '';
const maxLines = () => (stage.classList.contains('split') ? 12 : innerWidth < 600 ? 3 : 4);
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
  // Short output sits at the top; long output keeps the newest lines in view and fades the oldest.
  kt.scrollTop = kt.scrollHeight;
  kt.classList.toggle('clip', kt.scrollHeight > kt.clientHeight + 1);
};
const say = (text, cls = 'out') => lines.push([cls, text]);
const go = (id) => { say('opening ' + id + '…'); setTimeout(() => $(id).scrollIntoView({ behavior: still ? 'auto' : 'smooth' }), 500); };
const run = (raw) => {
  const cmd = raw.trim().toLowerCase();
  lines.push(['', raw, true]);
  if (!cmd) return;
  const arg = cmd.split(/\s+/).slice(1).join(' ');
  const word = cmd.split(/\s+/)[0];
  if (word === 'help') say('try: whoami, ls, projects, work, about, tools, contact, clear');
  else if (word === 'whoami') say('Arkadev Banerjee. Backend and AI agents engineer at CityMall since 2021.');
  else if (word === 'ls') say('numbers  projects  work  about  tools  words  contact');
  else if (word === 'clear') lines.length = 0;
  else if (word === 'sudo') say('nice try.', 'warn');
  else if (word === 'rm') say('blocked by a guardrail. I build those.', 'warn');
  else if (word === 'hi' || word === 'hello' || word === 'hey') say('hi! type help to see what I can do.');
  else if (word === 'email' || word === 'mail') say('arkadev220701@gmail.com');
  else if (word === 'exit') say('no exit here. scroll down instead.');
  else if ((word === 'cd' || word === 'open') && SECTIONS[arg]) go(arg);
  else if (SECTIONS[word]) go(word);
  else say('command not found: ' + word + '. type help', 'warn');
};
const typeChar = (ch) => { if (input.length < 42) input += ch; };
const keyAction = (code, key) => {
  if (code === 'Enter') { run(input); input = ''; }
  else if (code === 'Backspace') input = input.slice(0, -1);
  else if (code === 'Escape' || code === 'Backquote' && !key) input = '';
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
// On touch screens a see-through text field covers the box, so a tap opens the phone keyboard.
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
// The box takes the space left on the first screen, so all of it shows.
// Wide screens: the buttons move up into the empty space after "work.", on the same right edge as the box below.
const heroTop = document.querySelector('.hero-top'), btns = heroTop.querySelector('.btns');
const hw = heroTop.querySelectorAll('.h1 .w'), wThat = hw[3], wWork = hw[4];
const BTN_Y = 0.55;
const placeBtns = () => {
  heroTop.classList.remove('cta-up');
  const end = heroTop.clientWidth, w = btns.offsetWidth, h = btns.offsetHeight;
  const room = end - (wWork.offsetLeft + wWork.offsetWidth) - 48;
  if (innerWidth < 900 || wWork.offsetTop <= wThat.offsetTop || room < w) return;
  heroTop.style.setProperty('--bx', end - w + 'px');
  heroTop.style.setProperty('--by', Math.round(wWork.offsetTop + wWork.offsetHeight * BTN_Y - h / 2) + 'px');
  heroTop.classList.add('cta-up');
};
placeBtns();
new ResizeObserver(() => { placeBtns(); fitW = 0; fitStage(); }).observe(heroTop.querySelector('.h1'));
let fitW = 0;
const fitStage = () => {
  if (innerWidth === fitW) return;
  fitW = innerWidth;
  const top = stage.getBoundingClientRect().top + scrollY;
  stage.style.height = Math.round(Math.min(580, Math.max(240, innerHeight - top - 16))) + 'px';
};
fitStage(); document.fonts?.ready.then(() => { placeBtns(); fitW = 0; fitStage(); });
addEventListener('resize', () => { placeBtns(); fitStage(); render(); });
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

// ---------- Projects ----------
// Three agent panes keep printing what they do.
const term = $('term');
if (term) {
  const L = [
    [['reading the checkout flow', ''], ['found a double charge', ''], ['wrote a failing test', 'dim'], ['fixed it, tests pass', 'ok'], ['asked for a review', ''], ['review passed, merged', 'ok']],
    [['plan: 3 steps, 4 files', ''], ['editing the order service', ''], ['go vet ./... clean', 'ok'], ['running benchmarks', 'dim'], ['opened a draft change', ''], ['waiting for checks', 'dim']],
    [['recalled 3 notes', 'dim'], ['no secrets in the diff', 'ok'], ['blocked: delete on prod', 'warn'], ['asked a human for a yes', ''], ['approved, continuing', 'ok'], ['usage logged locally', 'dim']],
  ];
  const mark = { ok: '✓', warn: '!', dim: '·', '': '›' };
  const panes = [...term.querySelectorAll('.pane')].map((p) => { const box = document.createElement('div'); box.className = 'lines'; p.append(box); return box; }), idx = [0, 0, 0];
  let on = false;
  seen(term, (v) => { on = v; });
  const tick = (k, force) => {
    if ((!on && !force) || panes[k].offsetParent === null) return;
    const [text, cls] = L[k][idx[k]++ % L[k].length];
    const d = document.createElement('div');
    d.className = 'ln ' + cls;
    const b = document.createElement('b'); b.textContent = k === 2 ? mark[cls] : '›';
    const s = document.createElement('span'); s.textContent = text;
    d.append(b, s);
    panes[k].appendChild(d);
    const over = () => { const last = panes[k].lastElementChild; return last.offsetTop + last.offsetHeight > panes[k].clientHeight; };
    while (over() && panes[k].querySelectorAll('.ln').length > 1) panes[k].querySelector('.ln').remove();
  };
  [0, 1, 2].forEach((k) => { for (let i = 0; i < 4; i++) tick(k, true); if (!still) setInterval(() => tick(k), 1200 + k * 380); });
}

// The eval card rewinds the code and scores the agent.
const gitm = $('gitm'), gith = $('gith');
if (gitm) {
  const STEPS = [[0, '$ eval run', 'hi'], [700, 'rewinding to just before the real fix…', ''], [2300, 'agent is working on it…', 'dim'], [3500, '✓ found the root cause', 'ok'], [4200, '✓ listed every file the fix touches', 'ok'], [4900, '✓ the fix passes the real tests', 'ok'], [5700, 'scored against the real fix: 3 of 3', 'hi']];
  let on = false, timers = [];
  const cycle = () => {
    timers.forEach(clearTimeout); timers = [];
    gitm.replaceChildren(); gith.style.left = '90%';
    STEPS.forEach(([t, text, cls], i) => timers.push(setTimeout(() => {
      const d = document.createElement('div'); d.className = cls; d.textContent = text; gitm.append(d);
      if (i === 1) gith.style.left = '60%';
    }, t)));
  };
  const show = () => { STEPS.forEach(([, text, cls]) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; gitm.append(d); }); gith.style.left = '60%'; };
  if (still) show();
  else seen(gitm, (v) => { if (v && !on) { cycle(); on = setInterval(cycle, 9000); } else if (!v && on) { clearInterval(on); on = false; } });
}

// ---------- Work: the row in the middle of the screen is lit, and the panel on the left shows it ----------
const wl = document.querySelector('.wl');
if (wl) {
  wl.classList.add('js');
  const rows = [...wl.querySelectorAll('.wr:not(.sm)')];
  let viz = null, active = -1;
  const setActive = (i) => {
    if (i === active) return;
    active = i;
    rows.forEach((r, k) => r.classList.toggle('on', k === i));
    viz?.set(i);
  };
  rows.forEach((r, i) => {
    seen(r, (on) => { if (on) setActive(i); }, { rootMargin: '-45% 0px -45% 0px' });
    r.addEventListener('pointerenter', () => setActive(i));
  });
  setActive(0);
  const wv = $('wv');
  const io = seen(wv, (on) => {
    if (!on) return;
    io.disconnect();
    import('./workviz.js').then((m) => { viz = m.workViz(wv, still); viz.set(active); });
  }, { rootMargin: '300px' });
}

// ---------- About ----------
const mq = $('mq');
let mx = 0, dir = -1, vel = 0, lastY = scrollY, half = 0, mqOn = false;
addEventListener('scroll', () => { const dy = scrollY - lastY; lastY = scrollY; if (dy) dir = dy > 0 ? -1 : 1; vel = Math.min(16, Math.abs(dy) * 0.3); }, { passive: true });
seen(mq, (on) => { mqOn = on; });
const mqLoop = () => {
  requestAnimationFrame(mqLoop);
  if (!mqOn) return;
  if (!half) half = mq.scrollWidth / 2;
  if (!still) { mx += dir * (0.7 + vel); vel *= 0.93; }
  if (mx <= -half) mx += half;
  if (mx > 0) mx -= half;
  mq.style.transform = 'translate3d(' + mx + 'px,0,0)';
};
mqLoop();

const clock = $('clock');
const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const tickClock = () => { clock.textContent = fmt.format(new Date()) + ' IST'; };
tickClock(); setInterval(tickClock, 15000);

// The statement lights up word by word as you scroll past it.
const stmt = $('stmt');
const words = stmt.textContent.trim().split(/\s+/);
stmt.replaceChildren(...words.flatMap((w, i) => { const s = document.createElement('span'); s.className = 'sw'; s.textContent = w; return i < words.length - 1 ? [s, ' '] : [s]; }));
const sws = stmt.querySelectorAll('.sw');
let stmtOn = false, stmtQueued = false;
const lightStmt = () => {
  stmtQueued = false;
  const r = stmt.getBoundingClientRect(), vh = innerHeight;
  const p = still ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5)));
  const n = Math.round(p * sws.length);
  sws.forEach((s, i) => s.classList.toggle('lit', i < n));
};
seen(stmt, (on) => { stmtOn = on; if (on) lightStmt(); });
addEventListener('scroll', () => { if (stmtOn && !stmtQueued) { stmtQueued = true; requestAnimationFrame(lightStmt); } }, { passive: true });
lightStmt();

// ---------- Tools: show all, or only the ones I use most ----------
const seg = $('seg'), tgrid = $('tgrid');
const pill = seg.querySelector('i');
const placePill = () => { const b = seg.querySelector('button.on'); pill.style.width = b.offsetWidth + 'px'; pill.style.transform = 'translateX(' + b.offsetLeft + 'px)'; };
placePill();
document.fonts?.ready.then(placePill);
addEventListener('resize', placePill);
tgrid.querySelectorAll('li').forEach((li, i) => { li.style.viewTransitionName = 't' + i; });
tgrid.querySelectorAll('.tg').forEach((g, i) => { g.style.viewTransitionName = 'g' + i; });
const pickTools = (b, animate) => {
  seg.querySelectorAll('button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  placePill();
  const apply = () => tgrid.classList.toggle('fm', b.dataset.f === 'm');
  if (animate && document.startViewTransition && !still) document.startViewTransition(apply); else apply();
};
// Small screens open on the short list.
if (matchMedia('(max-width: 900px)').matches) pickTools(seg.querySelector('[data-f="m"]'), false);
seg.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b && !b.classList.contains('on')) pickTools(b, true);
});

// ---------- Quotes: a light follows the cursor, the card tilts, words appear ----------
document.querySelectorAll('.q').forEach((q) => {
  const bq = q.querySelector('blockquote');
  const ws = bq.textContent.trim().split(/\s+/);
  bq.replaceChildren(...ws.flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--d', i * 35 + 'ms'); return i < ws.length - 1 ? [s, ' '] : [s]; }));
  const io = seen(q, (on) => { if (on) { q.classList.add('in'); io.disconnect(); } }, { threshold: 0.4 });
  if (touch || still) return;
  q.addEventListener('pointermove', (e) => {
    const b = q.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    q.style.setProperty('--mx', x * 100 + '%'); q.style.setProperty('--my', y * 100 + '%');
    q.style.setProperty('--ry', (x - 0.5) * 6 + 'deg'); q.style.setProperty('--rx', (0.5 - y) * 6 + 'deg');
  });
  q.addEventListener('pointerleave', () => { q.style.setProperty('--rx', '0deg'); q.style.setProperty('--ry', '0deg'); });
});

// ---------- Back to top, with a ring that fills as you read ----------
const totop = $('totop'), topr = $('topr');
let topQueued = false, topY = scrollY, topUp = false;
const placeTop = () => {
  topQueued = false;
  if (Math.abs(scrollY - topY) > 6) { topUp = scrollY < topY; topY = scrollY; }
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? scrollY / max : 0;
  topr.style.strokeDashoffset = String(150.8 * (1 - p));
  totop.classList.toggle('show', scrollY > innerHeight * 0.8 && (innerWidth >= 1440 || topUp || max - scrollY < 80));
};
addEventListener('scroll', () => { if (!topQueued) { topQueued = true; requestAnimationFrame(placeTop); } }, { passive: true });
placeTop();
totop.addEventListener('click', () => scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }));

// ---------- 3D scenes load only when they are about to be seen ----------
const lazy = (el, fn) => {
  if (!el) return;
  const io = seen(el, (on) => {
    if (!on) return;
    io.disconnect();
    import('./scenes.js').then(fn).catch((e) => console.warn('3D unavailable', e));
  }, { rootMargin: '300px' });
};
lazy($('gl'), (m) => { kb.api = m.keyboard($('gl'), stage, still, (code) => { takeOver(); stage.focus({ preventScroll: true }); keyAction(code, ''); }); });
lazy($('gl2'), (m) => m.starling($('gl2'), still));
