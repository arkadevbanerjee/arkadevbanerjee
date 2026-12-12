// Small live drawings, one for each kind of work. Plain 2D canvas.
const BLUE = '#7C88FF', DEEP = '#3346FF', INK = 'rgba(255,255,255,.92)', DIM = 'rgba(255,255,255,.24)', MID = 'rgba(255,255,255,.62)', GREEN = '#53D18B', YELLOW = '#F3D34A';
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x) => Math.max(0, Math.min(1, x));
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const label = (g, s, x, y, c = MID, align = 'left') => { g.fillStyle = c; g.font = '500 12.5px "Geist Mono", monospace'; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };

const scenes = [
  // Orders flow in from the apps, through the order service, out to payment, warehouse and delivery.
  (g, w, h, t) => {
    const cx = w / 2, cy = h / 2 - 12, bw = 104, bh = 54;
    const ins = [cy - 56, cy, cy + 56], outs = [['payment', cy - 56], ['warehouse', cy], ['delivery', cy + 56]];
    g.lineWidth = 1.5; g.strokeStyle = DIM;
    ins.forEach((y) => { g.beginPath(); g.moveTo(24, y); g.bezierCurveTo(cx - 90, y, cx - 110, cy, cx - bw / 2, cy); g.stroke(); });
    outs.forEach(([, y]) => { g.beginPath(); g.moveTo(cx + bw / 2, cy); g.bezierCurveTo(cx + 110, cy, cx + 90, y, w - 92, y); g.stroke(); });
    for (let i = 0; i < 14; i++) {
      const p = (t * 0.32 + i / 14) % 1, lane = i % 3, out = (i * 7) % 3;
      let x, y;
      if (p < 0.5) { const s = p / 0.5; x = 24 + (cx - bw / 2 - 24) * s; y = ins[lane] + (cy - ins[lane]) * ease(s); }
      else { const s = (p - 0.5) / 0.5; x = cx + bw / 2 + (w - 92 - cx - bw / 2) * s; y = cy + (outs[out][1] - cy) * ease(s); }
      if (Math.abs(x - cx) < bw / 2) continue;
      g.fillStyle = p < 0.5 ? BLUE : INK; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
    }
    rr(g, cx - bw / 2, cy - bh / 2, bw, bh, 12); g.fillStyle = DEEP; g.fill();
    label(g, 'orders', cx, cy, '#fff', 'center');
    outs.forEach(([s, y]) => label(g, s, w - 84, y));
    label(g, 'apps', 24, cy + 90);
  },
  // Money and the order move together. If one fails, the other is undone.
  (g, w, h, t) => {
    const p = (t % 4) / 4, s = ease(clamp(p / 0.6)), x0 = 30, xs = 104, x1 = w - 70, y1 = h / 2 - 48, y2 = h / 2 + 22;
    g.strokeStyle = DIM; g.lineWidth = 1.5;
    [y1, y2].forEach((y) => { g.beginPath(); g.moveTo(xs - 14, y); g.lineTo(x1, y); g.stroke(); });
    const x = xs + (x1 - xs) * s;
    g.setLineDash([3, 4]); g.strokeStyle = MID; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke(); g.setLineDash([]);
    g.fillStyle = YELLOW; g.beginPath(); g.arc(x, y1, 11, 0, 7); g.fill();
    label(g, '₹', x, y1 + 1, '#111', 'center');
    rr(g, x - 11, y2 - 11, 22, 22, 5); g.fillStyle = INK; g.fill();
    label(g, 'money', x0, y1); label(g, 'order', x0, y2);
    const done = clamp((p - 0.62) / 0.12);
    if (done > 0) {
      g.globalAlpha = done;
      g.strokeStyle = GREEN; g.lineWidth = 3; g.beginPath(); g.moveTo(x1 + 20, h / 2 - 14); g.lineTo(x1 + 28, h / 2 - 6); g.lineTo(x1 + 42, h / 2 - 22); g.stroke();
      label(g, 'both, or neither', w / 2, h / 2 + 64, GREEN, 'center');
      g.globalAlpha = 1;
    }
  },
  // Each day has room for so many orders. A full day closes and the promise moves to the next one.
  (g, w, h, t) => {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], load = [1, 1, 0.92, 1, 0.7, 0.5, 0.35], n = 7, x0 = 30, gap = (w - 60) / n, base = h - 58, cap = 132, lim = base - cap;
    const p = (t % 8) / 8;
    g.setLineDash([4, 4]); g.strokeStyle = 'rgba(243,211,74,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, lim); g.lineTo(w - x0, lim); g.stroke(); g.setLineDash([]);
    label(g, 'route capacity', w - x0, lim - 12, 'rgba(243,211,74,.85)', 'right');
    let promise = -1;
    for (let i = 0; i < n; i++) {
      const lv = Math.min(load[i], Math.max(0.04, p * 2.4 - i * 0.22)), full = lv >= 1;
      if (!full && promise < 0) promise = i;
      const bh = cap * lv;
      rr(g, x0 + i * gap + 5, base - bh, gap - 10, bh, 6); g.fillStyle = full ? 'rgba(255,255,255,.2)' : BLUE; g.fill();
      if (full) label(g, 'full', x0 + i * gap + gap / 2, base - bh + 14, 'rgba(255,255,255,.6)', 'center');
      label(g, days[i], x0 + i * gap + gap / 2, base + 16, MID, 'center');
    }
    const px = x0 + Math.max(0, promise) * gap + gap / 2;
    rr(g, px - 32, 22, 64, 24, 12); g.fillStyle = GREEN; g.fill();
    label(g, 'promise', px, 34, '#0b0b0c', 'center');
    g.strokeStyle = GREEN; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, 46); g.lineTo(px, lim - 4); g.stroke();
  },
  // Fees are settings the business changes live. No code release needed.
  (g, w, h, t) => {
    const rows = [['delivery', 0.0], ['next day', 1.7], ['high demand', 3.1]], x0 = 30, x1 = w - 30;
    rows.forEach(([s, ph], i) => {
      const y = 70 + i * 62, v = 0.5 + 0.38 * Math.sin(t * 0.8 + ph);
      label(g, s, x0, y - 18);
      rr(g, x0, y - 2, x1 - x0, 4, 2); g.fillStyle = DIM; g.fill();
      rr(g, x0, y - 2, (x1 - x0) * v, 4, 2); g.fillStyle = BLUE; g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + (x1 - x0) * v, y, 9, 0, 7); g.fill();
    });
    rr(g, x0, h - 54, 112, 26, 13); g.fillStyle = 'rgba(83,209,139,.16)'; g.fill();
    g.fillStyle = GREEN; g.beginPath(); g.arc(x0 + 14, h - 41, 4, 0, 7); g.fill();
    label(g, 'live, no deploy', x0 + 26, h - 41, GREEN);
  },
  // Millions of products, ranked again and again for each customer.
  (g, w, h, t) => {
    const cols = 5, rows = 3, gp = 10, tw = (w - 48 - gp * (cols - 1)) / cols, th = 52, y0 = 30;
    const step = Math.floor(t / 1.6), p = ease(clamp((t % 1.6) / 0.8));
    const order = (k) => { const a = [...Array(15).keys()]; let s = k * 9301 + 49297; for (let i = 14; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const A = order(step), B = order(step + 1);
    for (let id = 0; id < 15; id++) {
      const ia = A.indexOf(id), ib = B.indexOf(id), slot = (s) => [24 + (s % cols) * (tw + gp), y0 + Math.floor(s / cols) * (th + gp)];
      const [ax, ay] = slot(ia), [bx, by] = slot(ib), x = ax + (bx - ax) * p, y = ay + (by - ay) * p;
      const top = (p < 0.5 ? ia : ib) < 3;
      rr(g, x, y, tw, th, 10); g.fillStyle = top ? DEEP : 'rgba(255,255,255,.08)'; g.fill();
      rr(g, x + 10, y + th - 16, tw * 0.5, 5, 3); g.fillStyle = top ? 'rgba(255,255,255,.7)' : DIM; g.fill();
    }
    label(g, 'ranked for you', 24, h - 62);
  },
  // Services talk to each other. One fails, traffic goes around it, it comes back.
  (g, w, h, t) => {
    const cx = w / 2, cy = h / 2 - 14, R = 78, n = 6, sick = Math.floor(t / 4) % n, phase = (t % 4) / 4;
    const pts = [...Array(n)].map((_, i) => [cx + Math.cos((i / n) * 6.283 - 1.57) * R, cy + Math.sin((i / n) * 6.283 - 1.57) * R]);
    g.strokeStyle = DIM; g.lineWidth = 1.3;
    pts.forEach(([x, y], i) => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); const [x2, y2] = pts[(i + 1) % n]; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); });
    const bad = phase > 0.2 && phase < 0.65;
    pts.forEach(([x, y], i) => {
      if (bad && i === sick) return;
      const q = (t * 0.7 + i * 0.37) % 1;
      g.fillStyle = BLUE; g.beginPath(); g.arc(cx + (x - cx) * q, cy + (y - cy) * q, 2.6, 0, 7); g.fill();
    });
    pts.forEach(([x, y], i) => {
      const c = i === sick ? (bad ? YELLOW : phase >= 0.65 && phase < 0.85 ? GREEN : INK) : INK;
      g.fillStyle = c; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
    });
    g.fillStyle = DEEP; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
    g.strokeStyle = GREEN; g.lineWidth = 1.6; g.beginPath();
    for (let x = 24; x < w - 24; x += 2) { const k = ((x + t * 90) % 120) / 120, y = h - 44 - (k > 0.45 && k < 0.5 ? -16 : k > 0.5 && k < 0.55 ? 12 : 0); x === 24 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  },
  // An AI agent reviews a pull request, the author answers, the thread is resolved.
  (g, w, h, t) => {
    const p = (t % 7) / 7, widths = [0.55, 0.72, 0.4, 0.66, 0.5, 0.78, 0.35];
    widths.forEach((k, i) => { const y = 34 + i * 22; rr(g, 28, y, (w * 0.5) * k, 8, 4); g.fillStyle = i === 3 ? 'rgba(243,211,74,.75)' : 'rgba(255,255,255,.14)'; g.fill(); });
    const bubble = (x, y, text, who, c, a) => { if (a <= 0) return; g.globalAlpha = a; rr(g, x, y, w - x - 22, 44, 12); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill(); label(g, who, x + 12, y + 14, c); label(g, text, x + 12, y + 30, INK); g.globalAlpha = 1; };
    bubble(w * 0.42, 70, 'retry can charge twice', 'review agent', BLUE, clamp((p - 0.12) / 0.06));
    bubble(w * 0.42, 124, 'fixed, idempotency key', 'author', MID, clamp((p - 0.4) / 0.06));
    const ok = clamp((p - 0.62) / 0.06);
    if (ok > 0) { g.globalAlpha = ok; rr(g, w * 0.42, 180, 98, 26, 13); g.fillStyle = 'rgba(83,209,139,.16)'; g.fill(); label(g, '✓ resolved', w * 0.42 + 14, 193, GREEN); g.globalAlpha = 1; }
  },
];

export function workViz(canvas, still, opt = {}) {
  const g = canvas.getContext('2d');
  let cur = 0, next = 0, fade = 1, on = false, w = 0, h = 0, d = 1;
  const size = () => { const r = canvas.getBoundingClientRect(); d = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; canvas.width = w * d; canvas.height = h * d; };
  size();
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((es) => { on = es[0].isIntersecting; }).observe(canvas);
  const t0 = performance.now();
  let last = t0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = (now - last) / 1000; last = now;
    if (!on || !w) return;
    if (next !== cur) { fade -= dt * 5; if (fade <= 0) { cur = next; fade = 0; } }
    else if (fade < 1) fade = Math.min(1, fade + dt * 4);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    // A big stage scales the drawing up, so it reads at the size of the screen.
    const s = opt.vw ? Math.max(1, Math.min(w / opt.vw, h / opt.vh)) : 1;
    g.setTransform(d * s, 0, 0, d * s, 0, 0);
    g.globalAlpha = fade;
    scenes[cur](g, w / s, h / s, still ? 2.6 : (now - t0) / 1000);
    g.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
  return { set(i) { next = Math.max(0, Math.min(scenes.length - 1, i)); } };
}
