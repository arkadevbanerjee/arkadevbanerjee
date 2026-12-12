import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

function watch(canvas, renderer, camera, onSize) {
  const state = { visible: true, w: 1, h: 1 };
  const size = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    state.w = r.width; state.h = r.height;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    if (onSize) onSize();
    camera.updateProjectionMatrix();
  };
  size();
  // If the browser drops the 3D drawing, hide the canvas so the dark panel shows, not a blank box.
  canvas.addEventListener('webglcontextlost', () => { canvas.style.visibility = 'hidden'; });
  canvas.addEventListener('webglcontextrestored', () => { canvas.style.visibility = ''; });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((es) => { state.visible = es[0].isIntersecting; }).observe(canvas);
  return state;
}

function studio(renderer) {
  const pm = new T.PMREMGenerator(renderer);
  const room = new T.Scene();
  room.add(new T.Mesh(new T.BoxGeometry(12, 12, 12), new T.MeshBasicMaterial({ color: 0x18191d, side: T.BackSide })));
  const panel = (w, h, x, y, z, rx, ry, k) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); room.add(m);
  };
  panel(9, 2.2, 0, 5.8, 1, Math.PI / 2, 0, 5);
  panel(2.2, 7, -5.8, 0.5, 2, 0, Math.PI / 2, 2.6);
  panel(1.1, 7, 5.8, 1, -1, 0, -Math.PI / 2, 2);
  panel(7, 1.2, 0, -1.5, 5.8, 0, 0, 1.2);
  return pm.fromScene(room, 0.03).texture;
}

// A glossy keyboard. Hover presses keys, a click types, and so does your real keyboard.
const ROWS = [
  [['esc', 'Escape', 1, 'a'], ...'1234567890'.split('').map((c) => [c, 'Digit' + c]), ['-', 'Minus'], ['=', 'Equal'], ['delete', 'Backspace', 2, 'm']],
  [['tab', 'Tab', 1.5, 'm'], ...'QWERTYUIOP'.split('').map((c) => [c, 'Key' + c]), ['[', 'BracketLeft'], [']', 'BracketRight'], ['\\', 'Backslash', 1.5]],
  [['caps', 'CapsLock', 1.75, 'm'], ...'ASDFGHJKL'.split('').map((c) => [c, 'Key' + c]), [';', 'Semicolon'], ["'", 'Quote'], ['return', 'Enter', 2.25, 'a']],
  [['shift', 'ShiftLeft', 2.25, 'm'], ...'ZXCVBNM'.split('').map((c) => [c, 'Key' + c]), [',', 'Comma'], ['.', 'Period'], ['/', 'Slash'], ['shift', 'ShiftRight', 2.75, 'm']],
  [['ctrl', 'ControlLeft', 1.25, 'm'], ['opt', 'AltLeft', 1.25, 'm'], ['cmd', 'MetaLeft', 1.25, 'm'], ['arka', 'Space', 6.25, 's'], ['cmd', 'MetaRight', 1.25, 'm'], ['opt', 'AltRight', 1.25, 'm'], ['fn', 'Fn', 1.25, 'm'], ['ctrl', 'ControlRight', 1.25, 'm']],
];
const KW = 15, KD = 5, CAP_H = 0.62, REST = 0.1, DOWN = -0.08;

export function keyboard(canvas, stage, still, onTap) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x111216);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.85;
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 200);

  const sun = new T.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-5, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6, near: 1, far: 40 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rim = new T.DirectionalLight(0x8a96ff, 1.4);
  rim.position.set(2, 4, -10);
  scene.add(rim);

  const kbd = new T.Group();
  scene.add(kbd);
  const caseMat = new T.MeshPhysicalMaterial({ color: 0x1a1b20, metalness: 0.6, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const body = new T.Mesh(new RoundedBoxGeometry(KW + 0.75, 0.9, KD + 0.75, 6, 0.3), caseMat);
  body.position.y = -0.37;
  body.receiveShadow = true;
  kbd.add(body);
  const ledMat = new T.MeshBasicMaterial({ color: 0x3346ff, toneMapped: false });
  const led = new T.Mesh(new T.BoxGeometry(KW - 1, 0.05, 0.04), ledMat);
  led.position.set(0, -0.55, KD / 2 + 0.38);
  kbd.add(led);

  // Soft blue light under the keyboard, brighter while you type.
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  const gx = gc.getContext('2d'), grd = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(70,90,255,0.9)'); grd.addColorStop(1, 'rgba(70,90,255,0)');
  gx.fillStyle = grd; gx.fillRect(0, 0, 128, 128);
  const glowMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.3 });
  const glow = new T.Mesh(new T.PlaneGeometry(KW * 1.7, KD * 2.6), glowMat);
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.83;
  kbd.add(glow);

  const COLORS = { k: [0xeeeef2, '#15161a'], m: [0x2a2b31, '#e9e9ee'], a: [0x3346ff, '#ffffff'], s: [0x3346ff, '#ffffff'] };
  const geoms = new Map();
  const capGeom = (w) => {
    if (!geoms.has(w)) { const g = new RoundedBoxGeometry(w - 0.12, CAP_H, 0.88, 4, 0.14); g.translate(0, CAP_H / 2, 0); geoms.set(w, g); }
    return geoms.get(w);
  };
  const keys = new Map(), hitList = [];
  const labels = [];
  const drawLabel = (lb) => {
    const { cx, label, type, w } = lb;
    const g = cx.getContext('2d');
    g.clearRect(0, 0, cx.width, cx.height);
    g.fillStyle = COLORS[type][1];
    g.globalAlpha = type === 'k' ? 0.9 : 0.95;
    if (type === 's') { g.font = '700 64px Caveat, cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx.width / 2, cx.height / 2 + 4); }
    else if (label.length === 1) { g.font = '600 50px Geist, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx.width / 2, cx.height / 2 + 2); }
    else { g.font = '500 26px Geist, Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(label, 16, cx.height - 18); }
    lb.tex.needsUpdate = true;
  };
  ROWS.forEach((row, ri) => {
    let x = -KW / 2;
    row.forEach(([label, code, w = 1, t]) => {
      const type = t || 'k';
      const grp = new T.Group();
      grp.position.set(x + w / 2, REST, ri - (ROWS.length - 1) / 2);
      x += w;
      const mat = new T.MeshPhysicalMaterial({ color: COLORS[type][0], roughness: type === 'k' ? 0.4 : 0.32, clearcoat: 0.55, clearcoatRoughness: 0.25, emissive: 0x3346ff, emissiveIntensity: 0 });
      const cap = new T.Mesh(capGeom(w), mat);
      cap.castShadow = true; cap.receiveShadow = true;
      cap.userData.code = code;
      grp.add(cap);
      const cx = document.createElement('canvas'); cx.width = Math.round(128 * w); cx.height = 112;
      const tex = new T.CanvasTexture(cx);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const lb = { cx, tex, label, type, w };
      labels.push(lb); drawLabel(lb);
      const face = new T.Mesh(new T.PlaneGeometry(w - 0.34, 0.66), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      face.rotation.x = -Math.PI / 2; face.position.y = CAP_H + 0.002;
      grp.add(face);
      kbd.add(grp);
      keys.set(code, { grp, mat, y: REST, v: 0, held: false, until: 0, glow: 0, hover: false });
      hitList.push(cap);
    });
  });
  keys.set('Backquote', keys.get('Escape'));
  document.fonts?.ready.then(() => labels.forEach(drawLabel));

  let pulse = 0;
  const now = () => performance.now() / 1000;
  const hit = (code) => { const k = keys.get(code); if (k) { k.glow = 1; pulse = Math.min(1.4, pulse + 0.3); } return k; };
  const api = {
    down(code) { const k = hit(code); if (k) k.held = true; },
    up(code) { const k = keys.get(code); if (k) k.held = false; },
    upAll() { keys.forEach((k) => { k.held = false; }); },
    tap(code) { const k = hit(code); if (k) k.until = now() + 0.12; },
  };

  // Pointer: hover presses a key a little, a click types it.
  const ray = new T.Raycaster(), ndc = new T.Vector2(), look = new T.Vector2();
  let pointerIn = false, hovered = null, dirty = false;
  const toNdc = (e) => { const b = canvas.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(hitList, false)[0]; return h ? h.object.userData.code : null; };
  stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; toNdc(e); look.copy(ndc); pointerIn = true; dirty = true; });
  stage.addEventListener('pointerleave', () => { pointerIn = false; look.set(0, 0); if (hovered) { hovered.hover = false; hovered = null; } canvas.style.cursor = ''; });
  canvas.addEventListener('click', (e) => { toNdc(e); const code = pick(); if (code) { api.tap(code); onTap(code); } });

  // Fit the keyboard to the panel and leave room for the terminal at the top.
  const target = new T.Vector3();
  const view = watch(canvas, renderer, camera, () => {
    const a = camera.aspect, t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const wide = a > 1.25;
    // Wide panels split in two: the terminal on the left, a bigger keyboard on the right.
    const split = wide && canvas.clientWidth >= 860;
    stage.classList.toggle('split', split);
    if (split) {
      const vw = canvas.clientWidth, vh = canvas.clientHeight;
      camera.setViewOffset(vw, vh, -vw * 0.2, 0, vw, vh);
      const dW2 = (KW + 0.8) / 0.46 / (2 * t * a), dH2 = 5.4 / 0.6 / (2 * t);
      const d2 = Math.max(dW2, dH2), el2 = T.MathUtils.degToRad(50);
      target.set(0, 0, -0.25);
      camera.position.set(0, target.y + Math.sin(el2) * d2, target.z + Math.cos(el2) * d2);
      camera.lookAt(target);
      return;
    }
    camera.clearViewOffset();
    const dW = (KW + 0.8) / (wide ? 0.68 : 0.94) / (2 * t * a);
    // A short panel gives the keyboard a smaller share, so it clears the terminal and the bottom edge.
    const dH = 5.4 / (wide ? (canvas.clientHeight < 450 ? 0.44 : 0.52) : 0.5) / (2 * t);
    const d = Math.max(dW, dH);
    const el = T.MathUtils.degToRad(wide ? 54 : 58);
    // The tall box beside the words on wide screens: the keyboard sits lower, under a longer terminal.
    const tall = !wide && canvas.clientHeight > 500;
    target.set(0, 0, wide ? -1.9 : tall ? -2.9 : -2.1);
    camera.position.set(0, target.y + Math.sin(el) * d, target.z + Math.cos(el) * d);
    camera.lookAt(target);
  });

  const clock = new T.Clock();
  let rx = 0, ry = 0;
  const frame = () => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, clock.getDelta());
    if (!view.visible) return;
    const t = now();
    if (dirty && pointerIn) {
      dirty = false;
      const code = pick(), k = code ? keys.get(code) : null;
      if (k !== hovered) { if (hovered) hovered.hover = false; hovered = k; if (k) k.hover = true; }
      canvas.style.cursor = k ? 'pointer' : '';
    }
    keys.forEach((k, code) => {
      if (code === 'Backquote') return;
      const down = k.held || t < k.until;
      const goal = down ? DOWN : k.hover ? REST - 0.05 : REST;
      k.v += (goal - k.y) * 560 * dt; k.v *= Math.exp(-24 * dt); k.y += k.v * dt;
      k.grp.position.y = k.y;
      k.glow *= Math.exp(-4 * dt);
      k.mat.emissiveIntensity = k.glow * 0.9 + (k.hover ? 0.12 : 0);
    });
    pulse *= Math.exp(-1.8 * dt);
    glowMat.opacity = 0.28 + pulse * 0.35;
    ledMat.color.setRGB(0.2 + pulse * 0.3, 0.27 + pulse * 0.3, 1);
    const sway = still ? 0 : Math.sin(t * 0.35) * 0.025;
    ry += (look.x * 0.1 + sway - ry) * 0.06;
    rx += (-look.y * 0.05 - rx) * 0.06;
    kbd.rotation.set(rx, ry, 0);
    renderer.render(scene, camera);
  };
  frame();
  return api;
}

// A drone light show. The fleet flies between shapes; your cursor is an obstacle it steers around.
export function starling(canvas, still, scrub) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(pixelRatio());
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38, 1, 0.1, 300);
  const n = innerWidth < 700 ? 1000 : 1700;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), off = new Float32Array(n * 3);
  const side = Math.ceil(Math.sqrt(n)), cube = Math.ceil(Math.cbrt(n)), ground = [], sphere = [], text = [], wave = [], lattice = [];
  for (let i = 0; i < n; i++) {
    ground.push([(i % side - side / 2) * 0.55, -4.6, (Math.floor(i / side) - side / 2) * 0.55]);
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    sphere.push([Math.cos(th) * r * 5.8, y * 5.8 + 0.6, Math.sin(th) * r * 5.8]);
    const gx = (i % 64) / 63 - 0.5, gz = Math.floor(i / 64) / (n / 64) - 0.5;
    wave.push([gx * 22, Math.sin(gx * 9) * 1.5 + Math.cos(gz * 7) * 1.1 + 0.6, gz * 10]);
    // Every drone keeps the same distance from its neighbours.
    const lx = i % cube, ly = Math.floor(i / cube) % cube, lz = Math.floor(i / (cube * cube));
    lattice.push([(lx - (cube - 1) / 2) * 0.95, (ly - (cube - 1) / 2) * 0.95 + 0.6, (lz - (cube - 1) / 2) * 0.95]);
  }
  const c2 = document.createElement('canvas'); c2.width = 1000; c2.height = 220;
  const cx = c2.getContext('2d');
  cx.fillStyle = '#fff'; cx.font = '700 168px Geist, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText('STARLING', 500, 115);
  const data = cx.getImageData(0, 0, 1000, 220).data, tp = [];
  for (let y = 0; y < 220; y += 3) for (let x = 0; x < 1000; x += 3) if (data[(y * 1000 + x) * 4 + 3] > 140) tp.push([(x - 500) / 45, (110 - y) / 45 + 0.8, 0]);
  for (let i = 0; i < n; i++) { const p = tp[Math.floor((i * tp.length) / n)] || [0, 0, 0]; text.push([p[0], p[1], (Math.random() - 0.5) * 0.25]); }
  // Scrolled: ground, the name, a sphere, a wave, then the even lattice. Unscrolled: the old loop.
  const forms = scrub ? [ground, text, sphere, wave, lattice] : [ground, sphere, text, wave];
  const cols = scrub ? [[0.55, 0.62, 1], [1, 1, 1], [0.8, 0.85, 1], [0.55, 0.62, 1], [0.9, 1, 0.95]] : [[0.55, 0.62, 1], [0.8, 0.85, 1], [1, 1, 1], [0.55, 0.62, 1]];
  const delay = new Float32Array(n);
  for (let i = 0; i < n; i++) delay[i] = Math.random() * 0.35 + (i / n) * 0.25;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('aCol', new T.BufferAttribute(col, 3));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: renderer.getPixelRatio() }, uSize: { value: 150 } },
    vertexShader: 'attribute vec3 aCol; varying vec3 vC; uniform float uPx; uniform float uSize; void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = uPx * uSize / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.24, 0.0, d); float glow = smoothstep(0.5, 0.0, d) * 0.6; float a = core + glow; gl_FragColor = vec4(vC * a, a); }',
  });
  scene.add(new T.Points(geo, mat));
  let dist = 22, lowWas = -1;
  const view0 = { w: 1, h: 1 };
  const view = watch(canvas, renderer, camera, () => {
    const rc = canvas.getBoundingClientRect(); view0.w = rc.width; view0.h = rc.height;
    const t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const wide = camera.aspect > 1.4;
    const a = wide ? camera.aspect * 0.56 : camera.aspect;
    dist = Math.max(22 / (0.92 * 2 * t * a), 12.5 / (0.86 * 2 * t)) * (scrub && camera.aspect >= 0.9 ? 0.84 : 1);
    // Points keep the same size on screen however far the camera sits, so a phone still sees a bright fleet.
    mat.uniforms.uSize.value = (scrub ? 230 : 150) * (dist / 26);
    lowWas = -1;
    if (wide) camera.setViewOffset(view0.w, view0.h, -view0.w * 0.2, 0, view0.w, view0.h);
    // Tall screens: lift the fleet into the top half, above the words.
    else if (camera.aspect < 0.9) camera.setViewOffset(view0.w, view0.h, 0, view0.h * 0.17, view0.w, view0.h);
    else camera.clearViewOffset();
  });

  const ptr = { x: 9, y: 9, on: false };
  canvas.addEventListener('pointermove', (e) => { const b = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - b.left) / b.width) * 2 - 1; ptr.y = -((e.clientY - b.top) / b.height) * 2 + 1; ptr.on = true; });
  canvas.addEventListener('pointerleave', () => { ptr.on = false; });
  const HOLD = 2.6, MOVE = 3.2, CYCLE = HOLD + MOVE;
  let shift = 0, sx = 0;
  const t0 = performance.now();
  canvas.addEventListener('click', () => { const t = (performance.now() - t0) / 1000 + shift, ph = (t % CYCLE) - HOLD; if (ph < 0) shift += -ph; });
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const m = new T.Matrix4(), v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), clock = new T.Clock();
  const R = 0.2;
  const frame = () => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, clock.getDelta());
    if (!view.visible) return;
    const t = still ? CYCLE * 2 - 0.1 : (performance.now() - t0) / 1000 + shift;
    const sw = Math.sin(t * 0.12) * 0.45;
    // Narrow screens sit far back to fit the name, which flattens the parked fleet into stripes.
    // Before the card opens, the camera starts close, as on a wide screen, and pulls back as the fleet rises.
    const low = scrub && camera.aspect < 0.9 ? Math.max(0, Math.min(1, 0.6 - sx)) : 0;
    const d = dist + (Math.min(dist, 28) - dist) * low;
    if (low !== lowWas) { lowWas = low; mat.uniforms.uSize.value = 230 * (d / 26) * (1 - 0.55 * low); }
    camera.position.set(Math.sin(sw) * d, 3 + Math.sin(t * 0.2) * 1.0 + low * 5, Math.cos(sw) * d);
    camera.lookAt(0, 0.4, 0);
    camera.updateMatrixWorld();
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
    let k = Math.floor(t / CYCLE) % forms.length, ph = (t % CYCLE) - HOLD, kb = (k + 1) % forms.length;
    if (scrub) {
      // Each beat brings the next shape; the move happens between beats, the shape holds while you read.
      const s = Math.max(0, Math.min(forms.length - 1, sx)), j = Math.max(0, Math.min(forms.length - 1, Math.floor(s + 0.5)));
      k = Math.max(0, j - 1); kb = j;
      ph = j === 0 ? 0 : Math.max(0, Math.min(1, (s - (j - 0.5)) / 0.6)) * MOVE;
    }
    const A = forms[k], B = forms[kb], ca = cols[k], cb = cols[kb];
    const decay = Math.exp(-2.4 * dt), a = camera.aspect;
    for (let i = 0; i < n; i++) {
      const u = scrub && k === kb ? 0 : ph <= 0 ? 0 : ease(Math.min(1, Math.max(0, (ph / MOVE - delay[i] * 0.5) / 0.7)));
      const p = A[i], q = B[i], lift = Math.sin(u * Math.PI) * 1.6, j = i * 3;
      let x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u + lift, z = p[2] + (q[2] - p[2]) * u;
      off[j] *= decay; off[j + 1] *= decay; off[j + 2] *= decay;
      if (ptr.on) {
        v.set(x + off[j], y + off[j + 1], z + off[j + 2]).applyMatrix4(m);
        const dx = (v.x - ptr.x) * a, dy = v.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 1e-4, f = (1 - d / R) * 26 * dt;
          off[j] += (right.x * dx + up.x * dy) / d * f; off[j + 1] += (right.y * dx + up.y * dy) / d * f; off[j + 2] += (right.z * dx + up.z * dy) / d * f;
        }
      }
      pos[j] = x + off[j]; pos[j + 1] = y + off[j + 1]; pos[j + 2] = z + off[j + 2];
      const pushed = Math.min(1, Math.abs(off[j]) + Math.abs(off[j + 1]) + Math.abs(off[j + 2]));
      const tw = (0.85 + 0.15 * Math.sin(t * 3 + i)) * (1 + pushed * 0.8);
      col[j] = (ca[0] + (cb[0] - ca[0]) * u) * tw; col[j + 1] = (ca[1] + (cb[1] - ca[1]) * u) * tw; col[j + 2] = (ca[2] + (cb[2] - ca[2]) * u) * tw;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aCol.needsUpdate = true;
    renderer.render(scene, camera);
  };
  frame();
  return { setX(x) { sx = x; } };
}
