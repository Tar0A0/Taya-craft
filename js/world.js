// Title screen: the room you can turn, with modules that swap when the life stage changes.
// Light is baked into the textures (see art/), so drawing is plain textured triangles in WebGL.
(() => {
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('worldCanvas');
  const frame = document.getElementById('worldFrame');
  if (!hero || !canvas || !frame) return;

  const STAGES = ['starter', 'family', 'senior'];
  const stageBtns = [...hero.querySelectorAll('.stage-btn')];
  const slots = [...hero.querySelectorAll('.slot')];
  const startBtn = document.getElementById('btnHeroStart');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const base = document.currentScript.src.replace(/world\.js.*$/, 'world/');

  let stage = 'starter';
  let focused = null;

  // ── stage and module buttons work with or without WebGL ──
  function showStage(next) {
    stage = next;
    hero.dataset.stage = next;
    startBtn.dataset.gotoStage = next;
    stageBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.stage === next)));
    slots.forEach(s => { s.closest('.hotbar').hidden = s.closest('.hotbar').dataset.stage !== next; });
    focusOn(null);
    world?.swap(next).catch(() => { hero.classList.remove('has-world'); world = null; });
  }

  function focusOn(name) {
    focused = name;
    slots.forEach(s => s.setAttribute('aria-pressed', String(s.dataset.part === name)));
    hero.classList.toggle('is-close', Boolean(world && name));
    world?.look(name);
  }

  document.getElementById('btnWorldBack').addEventListener('click', () => {
    const slot = slots.find(s => s.dataset.part === focused);
    focusOn(null);
    slot?.focus({ preventScroll: true });
  });
  hero.addEventListener('keydown', e => { if (e.key === 'Escape' && focused) focusOn(null); });
  stageBtns.forEach(b => b.addEventListener('click', () => { if (b.dataset.stage !== stage) showStage(b.dataset.stage); }));
  slots.forEach(s => s.addEventListener('click', () => focusOn(focused === s.dataset.part ? null : s.dataset.part)));

  // ── data ──
  const loaded = {};
  const waiting = {};
  window.TAYA_WORLD = { load(name, data) { loaded[name] = data; waiting[name]?.forEach(f => f(data)); } };
  function need(name) {
    if (loaded[name]) return Promise.resolve(loaded[name]);
    return new Promise((ok, fail) => {
      (waiting[name] ||= []).push(ok);
      if (waiting[name].length > 1) return;
      const s = document.createElement('script');
      s.src = base + name + '.js';
      s.onerror = fail;
      document.head.append(s);
    });
  }
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const picture = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

  // ── WebGL ──
  let world = null;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return;

  function program() {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, `#version 300 es
      in vec3 pos; in vec2 uv;
      uniform mat4 cam; uniform vec3 pivot; uniform float size; uniform float lift;
      centroid out vec2 at;
      void main() { at = uv; vec3 p = pivot + (pos * 0.001 - pivot) * size; p.y += lift; gl_Position = cam * vec4(p, 1.0); }`],
    [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      centroid in vec2 at; out vec4 colour; uniform sampler2D now; uniform float mixed;
      void main() { colour = vec4(texture(now, at).rgb, mixed); }`]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const u = {};
    ['cam', 'pivot', 'size', 'lift', 'now', 'mixed'].forEach(n => { u[n] = gl.getUniformLocation(p, n); });
    gl.uniform1i(u.now, 0);
    gl.enableVertexAttribArray(gl.getAttribLocation(p, 'pos'));
    gl.enableVertexAttribArray(gl.getAttribLocation(p, 'uv'));
    return { u, pos: gl.getAttribLocation(p, 'pos'), uv: gl.getAttribLocation(p, 'uv') };
  }

  function texture(img) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function mesh(data) {
    const raw = bytes(data.geo);
    const vb = gl.createBuffer();
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, raw, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, raw, gl.STATIC_DRAW);
    const parts = data.parts.map(d => {
      const uvAt = d.at + (d.v + d.v % 2) * 6;
      const p = new Int16Array(raw.buffer, d.at, d.v * 3);
      const lo = [1e9, 1e9, 1e9];
      const hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < p.length; i++) {
        const v = p[i] / 1000;
        lo[i % 3] = Math.min(lo[i % 3], v);
        hi[i % 3] = Math.max(hi[i % 3], v);
      }
      const mid = lo.map((v, i) => (v + hi[i]) / 2);
      // floor pieces grow from the floor, wall modules from the wall behind them
      const pivot = lo[1] > 0.35 ? [mid[0], mid[1], lo[2]] : [mid[0], lo[1], mid[2]];
      return { name: d.n, at: d.at, uvAt, idxAt: uvAt + d.v * 4, count: d.i, pivot, mid, reach: Math.hypot(...hi.map((v, i) => v - lo[i])), size: 0, lift: 0 };
    });
    return { vb, ib, parts };
  }

  // ── camera: matches the still pictures at rest (62 mm lens, 17 m away) ──
  const HOME = { x: 2.9, y: 0.95, z: -2.5, far: 17, az: -52, el: 28 };
  const view = { ...HOME };
  const goal = { ...HOME };
  const spin = { az: 0, el: 0, vel: 0 };
  const rad = Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function camera(W, H, fx, fy, fw, t) {
    const sway = calm.matches || dragging ? 0 : Math.sin(t / 2600) * 3.2;
    const az = clamp(view.az + spin.az + sway, -84, -18) * rad;
    const el = clamp(view.el + spin.el, 10, 46) * rad;
    const d = [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)];
    const eye = [view.x + d[0] * view.far, view.y + d[1] * view.far, view.z + d[2] * view.far];
    const r = [d[2], 0, -d[0]];
    const rl = Math.hypot(r[0], r[2]);
    r[0] /= rl; r[2] /= rl;
    const up = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const V = [r[0], up[0], d[0], 0, r[1], up[1], d[1], 0, r[2], up[2], d[2], 0, -dot(r, eye), -dot(up, eye), -dot(d, eye), 1];
    const f = (62 / 36) * fw;
    const n = 2;
    const q = 60;
    const P = [2 * f / W, 0, 0, 0, 0, 2 * f / H, 0, 0, 1 - 2 * fx / W, 2 * fy / H - 1, -(q + n) / (q - n), -1, 0, 0, -2 * q * n / (q - n), 0];
    const M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) M[c * 4 + i] += P[k * 4 + i] * V[c * 4 + k];
    return M;
  }

  // ── swapping modules: old ones drop out, new ones pop in one after another ──
  const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  const rooms = {};
  let shown = null;
  let from = null;
  let since = 0;
  let still = false;

  function pose(now) {
    still = true;
    STAGES.forEach(k => rooms[k]?.parts.forEach((p, i) => {
      const t = now - since;
      if (k === shown) {
        const a = clamp((t - (from ? 240 : 0) - i * 62) / 520, 0, 1);
        p.size = calm.matches ? 1 : a <= 0 ? 0 : back(a);
        p.lift = calm.matches ? 0 : (1 - a) ** 2 * 0.5;
        if (a < 1) still = false;
      } else if (k === from) {
        const a = clamp((t - i * 12) / 200, 0, 1);
        p.size = calm.matches ? 0 : 1 - a * a;
        p.lift = 0;
        if (a < 1) still = false;
      } else p.size = 0;
    }));
    return calm.matches ? 1 : clamp((now - since - 120) / 420, 0, 1);
  }

  let prog;
  let visible = true;
  let running = false;
  let dragging = false;
  let last = 0;

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const box = canvas.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(box.width * dpr);
    const H = Math.round(box.height * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
    Object.keys(view).forEach(k => { view[k] += (goal[k] - view[k]) * ease; });
    if (!dragging) {
      spin.az = clamp(spin.az + spin.vel * dt, -34, 34);
      spin.vel *= Math.exp(-dt * 4);
    }
    const mixed = pose(now);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(prog.u.cam, false, camera(box.width, box.height, fr.left - box.left + fr.width / 2, fr.top - box.top + fr.height / 2, fr.width, now));
    const put = (m, tex, mix = 1) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1f(prog.u.mixed, mix);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
      m.parts.forEach(p => {
        if (p.size <= 0.001) return;
        gl.vertexAttribPointer(prog.pos, 3, gl.SHORT, false, 0, p.at);
        gl.vertexAttribPointer(prog.uv, 2, gl.UNSIGNED_SHORT, true, 0, p.uvAt);
        gl.uniform3fv(prog.u.pivot, p.pivot);
        gl.uniform1f(prog.u.size, p.size);
        gl.uniform1f(prog.u.lift, p.lift);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, p.idxAt);
      });
    };
    // walls and floor stay put; the new light fades in over the old
    if (from && mixed < 1) {
      put(rooms[from].shell, rooms[from].wall);
      gl.enable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      put(rooms[shown].shell, rooms[shown].wall, mixed);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disable(gl.BLEND);
    } else put(rooms[shown].shell, rooms[shown].wall);
    STAGES.forEach(k => { if (rooms[k] && (k === shown || k === from)) put(rooms[k], rooms[k].things); });
  }

  function settled() {
    return still && calm.matches && !dragging;
  }

  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    draw(now);
    if (settled()) { running = false; return; }
    requestAnimationFrame(loop);
  }
  function wake() {
    if (running || !shown) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }

  async function room(k) {
    if (rooms[k]) return rooms[k];
    const d = await need(k);
    const [wall, things] = await Promise.all([picture(d.wall), picture(d.things)]);
    if (!rooms[k]) {
      const shell = mesh(d.shell);
      shell.parts.forEach(p => { p.size = 1; });
      rooms[k] = { ...mesh(d), shell, wall: texture(wall), things: texture(things) };
    }
    delete loaded[k];
    return rooms[k];
  }

  const api = {
    async swap(k) {
      await room(k);
      if (k !== stage || k === shown) return;
      from = shown;
      shown = k;
      since = performance.now();
      hero.classList.add('has-world');
      wake();
    },
    look(name) {
      const p = name && rooms[shown]?.parts.find(q => q.name === name);
      if (p) {
        // keep part of the room around the module in view
        Object.assign(goal, { x: p.mid[0], y: p.mid[1], z: p.mid[2], far: clamp(p.reach * 3.4, 7.5, 11), az: -56, el: 22 });
        spin.vel = 0;
        spin.az = spin.el = 0;
      } else Object.assign(goal, HOME);
      wake();
    }
  };

  // ── drag to turn ──
  let px = 0;
  let py = 0;
  let pt = 0;
  frame.addEventListener('pointerdown', e => {
    dragging = true;
    [px, py, pt] = [e.clientX, e.clientY, e.timeStamp];
    frame.setPointerCapture(e.pointerId);
    hero.classList.add('is-turning');
    wake();
  });
  frame.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = (e.clientX - px) * -0.16;
    spin.az = clamp(spin.az + dx, -34, 34);
    if (e.pointerType === 'mouse') spin.el = clamp(spin.el + (e.clientY - py) * 0.09, -16, 16);
    spin.vel = dx / Math.max(0.008, (e.timeStamp - pt) / 1000);
    [px, py, pt] = [e.clientX, e.clientY, e.timeStamp];
  });
  ['pointerup', 'pointercancel'].forEach(n => frame.addEventListener(n, () => {
    dragging = false;
    spin.vel = clamp(spin.vel, -120, 120);
    hero.classList.remove('is-turning');
  }));
  frame.addEventListener('keydown', e => {
    const step = { ArrowLeft: -8, ArrowRight: 8 }[e.key];
    if (!step) return;
    e.preventDefault();
    spin.az = clamp(spin.az + step, -34, 34);
    wake();
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', wake);
  canvas.addEventListener('webglcontextlost', () => { hero.classList.remove('has-world', 'is-close'); world = null; });

  (async () => {
    try {
      prog = program();
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.depthFunc(gl.LEQUAL);
      gl.polygonOffset(-1, -2);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
      world = api;
      await api.swap(stage);
      if (navigator.connection?.saveData) return;      // the other rooms load when picked
      const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
      idle(async () => { for (const k of STAGES) await room(k).catch(() => {}); });
    } catch {
      world = null;               // the still pictures stay in place
    }
  })();
})();
