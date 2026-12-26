// ═══ TAYACRAFT 立體房間：家具、軌道模組、住戶與房屋模型（room3d-models.js）═══
// 每個模型畫在 (0,0)–(w,d) 的地面範圍內，旋轉 0 度的朝向與 room-canvas.js 的碰撞範圍一致。
const Models3D = (() => {
  const { Part } = Kit3D;
  const C = {
    blue: '#2f7de1', blue2: '#4b93ee', orange: '#ff7a4d', orange2: '#ff9468', yellow: '#ffc53d', teal: '#2fae9d', teal2: '#4cc7b4',
    green: '#2f9e6e', green2: '#45b683', cream: '#fff3dc', white: '#fdfdfb', wood: '#ffd089', wood2: '#e9a55d', wood3: '#c98b5e', dark: '#2b3245',
    ink: '#39404f', steel: '#d5dde4', steel2: '#7b8894', red: '#ff5d5d', pink: '#ff9fb0', sky: '#54c7ff', leaf: '#3f9d5d', leaf2: '#63bd6c', lamp: '#ffd071'
  };
  // 三個人生階段各有一套配色，跟首頁三個房間相同
  const LOOK = {
    starter: { wall: '#bfe0f7', wall2: '#aed4f0', cap: '#ffffff', base: '#ffffff', slab: '#f7fbff', floor: ['#e9b97c', '#e3af70', '#efc48a'], door: '#ffc53d', body: C.blue, body2: C.orange, top: C.cream, handle: '#ffffff', cube: [C.yellow, C.blue, C.orange], sofa: [C.teal, C.teal2, C.yellow, C.orange], bed: ['#5a8ff0', '#fff3dc', C.wood3], rug: [C.pink, '#ffd3da'] },
    family: { wall: '#ffe6bd', wall2: '#ffd89f', cap: '#ffffff', base: '#fffaf0', slab: '#fff6e4', floor: ['#dba36c', '#d39963', '#e2ad78'], door: '#ff8a4c', body: '#fffaf0', body2: C.green, top: C.wood2, handle: C.green, cube: [C.green, C.orange, C.yellow], sofa: ['#ff8a4c', '#ffa56f', C.yellow, C.green], bed: [C.green2, '#ffe9b8', C.wood2], rug: ['#ffc53d', '#ffe29a'] },
    senior: { wall: '#9497e6', wall2: '#8689dc', cap: '#eef0ff', base: '#e4e6ff', slab: '#d9dcfb', floor: ['#b98362', '#b07a5a', '#c28d6b'], door: '#e0a05c', body: '#e9b98a', body2: C.wood3, top: '#fff6e0', handle: '#fff6e0', cube: ['#e9b98a', '#fff6e0', C.teal], sofa: ['#2f9e8e', '#46b8a6', C.yellow, '#ff9fb0'], bed: ['#5a6ff0', '#ffe9b8', C.wood3], rug: ['#c36a8c', '#e79ab2'] }
  };

  // ── 小零件 ──
  function plant(p, x, y, z, s, pot = C.cream, leaf = C.leaf, leaf2 = C.leaf2, n = 11) {
    p.lathe(x, y, z, [[0.13 * s, 0], [0.16 * s, 0.02 * s], [0.2 * s, 0.3 * s], [0.17 * s, 0.3 * s], [0.16 * s, 0.26 * s]], pot, { crease: 0.2 });
    p.cyl(x, y, z + 0.2 * s, 0.165 * s, 0.07 * s, '#5b4334', { n: 16 });
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, t = (24 + (i % 4) * 14) * Math.PI / 180, L = (0.52 - 0.02 * i) * s;
      const d = [Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t), Math.cos(t)];
      p.ball(x + d[0] * L * 0.62, y + d[1] * L * 0.62, z + 0.26 * s + d[2] * L * 0.62, L * 0.52, i % 2 ? leaf : leaf2,
        { s: [0.36, 0.1, 1], rot: [0, 24 + (i % 4) * 14, a * 180 / Math.PI], u: 10, v: 8 });
    }
  }
  function books(p, x, y, z, n = 6, h = 0.24, d = 0.17, cols = [C.red, C.yellow, C.blue, C.cream, '#35b27a', '#8b63d9']) {
    for (let i = 0; i < n; i++) {
      const w = 0.035 + 0.012 * ((i * 7) % 3);
      p.box(x, y, z, w, d, h * (0.82 + 0.09 * ((i * 5) % 3)), cols[i % cols.length], { r: 0.006, seg: 1 });
      x += w + 0.003;
    }
  }
  function stool(p, x, y, c, h = 0.6) {
    p.cyl(x, y, h - 0.07, 0.17, 0.08, c, { bev: 0.03 });
    for (let a = 0; a < 4; a++) {
      const t = Math.PI / 4 + a * Math.PI / 2;
      p.tube([[x + 0.1 * Math.cos(t), y + 0.1 * Math.sin(t), h - 0.08], [x + 0.17 * Math.cos(t), y + 0.17 * Math.sin(t), 0.02]], 0.016, '#e9eef2', { n: 7 });
    }
    p.ring(x, y, 0.2, 0.15, 0.011, '#e9eef2', { n: 20, k: 6 });
  }
  // 掛在牆上的開放格櫃，背面貼牆（y = 0）
  function cube(p, x, z, w, h, c, d = 0.3) {
    const t = 0.028, y = 0.05;
    p.box(x, y, z, w, 0.02, h, C.white, { r: 0.004, seg: 1 });
    p.box(x, y, z, w, d, t, c, { r: 0.01 }).box(x, y, z + h - t, w, d, t, c, { r: 0.01 });
    p.box(x, y, z, t, d, h, c, { r: 0.01 }).box(x + w - t, y, z, t, d, h, c, { r: 0.01 });
  }
  function pan(p, x, z, r, c) {
    p.cyl(x, 0.08, z, r, 0.05, c, { axis: 'Y', bev: 0.015 }).cyl(x, 0.122, z, r * 0.8, 0.014, C.ink, { axis: 'Y', bev: 0.004 });
    p.tube([[x, 0.1, z + r * 0.9], [x, 0.1, z + r + 0.17]], 0.016, C.ink, { n: 7 });
  }
  function cabinetRow(p, x, y, z, w, d, h, body, handle, top) {
    p.box(x + 0.03, y, 0, w - 0.06, d - 0.08, 0.1, '#4b5568', { r: 0.01 });
    const n = Math.max(1, Math.round(w / 0.52));
    p.box(x, y, 0.1, w, d - 0.03, h - 0.1, body, { r: 0.02 });
    for (let i = 0; i < n; i++) {
      p.box(x + i * w / n + 0.012, y + d - 0.06, 0.13, w / n - 0.024, 0.06, h - 0.17, body, { r: 0.022 });
      p.box(x + (i + 0.5) * w / n - 0.08, y + d - 0.005, h - 0.16, 0.16, 0.028, 0.028, handle, { r: 0.012 });
    }
    if (top) p.box(x - 0.02, y, h, w + 0.04, d + 0.03, 0.07, top, { r: 0.022 });
  }
  function hob(p, x, y, z, pot) {
    p.box(x - 0.31, y - 0.22, z, 0.62, 0.44, 0.02, C.dark, { r: 0.02, rough: 0.25 });
    for (const s of [-0.15, 0.15]) p.ring(x + s, y, z + 0.022, 0.09, 0.011, '#ff7a4d', { glow: 1.1, n: 20, k: 6 });
    if (!pot) return;
    p.lathe(x - 0.15, y, z + 0.02, [[0.12, 0], [0.14, 0.02], [0.14, 0.15], [0.13, 0.16]], pot, { rough: 0.3 });
    p.ball(x - 0.15, y, z + 0.18, 0.13, pot, { s: [1, 1, 0.25], rough: 0.3 }).ball(x - 0.15, y, z + 0.225, 0.026, C.white, { u: 10, v: 8 });
  }
  function sink(p, x, y, z) {
    p.box(x - 0.27, y - 0.17, z - 0.005, 0.54, 0.34, 0.022, '#c9d3db', { r: 0.02, rough: 0.3 }).box(x - 0.23, y - 0.13, z + 0.01, 0.46, 0.26, 0.012, '#93a1ad', { r: 0.02, rough: 0.35 });
    p.tube([[x, y - 0.2, z], [x, y - 0.2, z + 0.26], [x, y - 0.03, z + 0.26], [x, y - 0.03, z + 0.2]], 0.017, '#c6d2db', { rough: 0.3 });
  }
  function screen(p, x, y, z, w, h, faceGlow = 1.1) {          // 面向 +y 的螢幕，附幾行內容
    p.box(x, y, z, w, 0.05, h, C.dark, { r: 0.022, rough: 0.35 });
    p.box(x + 0.03, y + 0.046, z + 0.03, w - 0.06, 0.01, h - 0.06, C.sky, { r: 0.004, seg: 1, glow: faceGlow });
    [[0.34, C.white], [0.52, '#ffe27a'], [0.24, C.white], [0.42, '#ff9f7a']].forEach(([k, c], i) =>
      p.box(x + 0.08, y + 0.055, z + h - 0.13 - i * 0.082, (w - 0.16) * k, 0.008, 0.034, c, { r: 0.003, seg: 1, glow: 1.2 }));
  }
  function chair(p, x, y, c) {                                    // 面向 -y 的旋轉椅
    for (let a = 0; a < 5; a++) p.tube([[x, y, 0.06], [x + 0.2 * Math.cos(a * 1.257), y + 0.2 * Math.sin(a * 1.257), 0.04]], 0.022, '#4a5568', { n: 7 });
    p.cyl(x, y, 0.05, 0.032, 0.36, C.steel2, { n: 10 });
    p.box(x - 0.23, y - 0.23, 0.38, 0.46, 0.46, 0.1, c, { r: 0.045 });
    p.tube([[x, y + 0.2, 0.42], [x, y + 0.27, 0.6]], 0.026, '#4a5568');
    p.box(x - 0.21, y + 0.21, 0.55, 0.42, 0.09, 0.42, c, { r: 0.042 });
  }
  function pendant(p, x, y, zTop, z, c) {                        // 由牆軌懸臂吊下的燈
    p.tube([[x, 0.04, zTop], [x, y, zTop + 0.12], [x, y, z + 0.16]], 0.011, C.ink, { n: 6 });
    p.lathe(x, y, z, [[0.17, 0], [0.155, 0.04], [0.06, 0.15], [0.02, 0.18]], c, { crease: 0.3 });
    p.ball(x, y, z + 0.02, 0.075, '#fff2c4', { glow: 1.4, u: 12, v: 8 });
  }
  function lampShade(p, x, y, z, s = 1, off = false) {
    p.lathe(x, y, z, [[0.24 * s, 0], [0.225 * s, 0.03 * s], [0.15 * s, 0.31 * s], [0.14 * s, 0.32 * s]], off ? '#d9c39a' : C.lamp, { glow: off ? 0 : 0.85 });
  }

  // ── 家具與模組 ──（v：{ look, stage, on } ）
  const M = {
    // 四個 TAYA 模組，背面貼牆
    work(p, w, d, { look }) {
      const top = 0.78;
      p.box(0, 0.02, 0.62, w, 0.06, 0.74, C.white, { r: 0.028 });
      p.box(0, 0.02, top, w, 0.7, 0.06, C.wood, { r: 0.025 });
      for (const x of [0.12, w - 0.12]) {
        p.box(x - 0.07, 0.03, 0.88, 0.14, 0.1, 0.24, C.blue, { r: 0.02 });
        p.tube([[x, 0.08, 0.44], [x, 0.58, top]], 0.022, C.blue);
      }
      p.tube([[w * 0.62, 0.08, 1.0], [w * 0.62, 0.2, 1.0]], 0.025, '#4a5568');
      screen(p, w * 0.62 - 0.45, 0.18, 0.96, 0.9, 0.5);
      p.box(w * 0.62 - 0.22, 0.46, top + 0.06, 0.44, 0.15, 0.022, C.white, { r: 0.01 });
      p.box(0.14, 0.34, top + 0.06, 0.38, 0.26, 0.02, '#dbe3ea', { r: 0.01 }).box(0.14, 0.3, top + 0.07, 0.38, 0.02, 0.25, '#dbe3ea', { r: 0.01, rot: [14, 0, 0] });
      p.box(0.165, 0.318, top + 0.09, 0.33, 0.01, 0.2, '#fff0b8', { r: 0.003, seg: 1, glow: 0.9, rot: [14, 0, 0] });
      p.cyl(w - 0.16, 0.56, top + 0.06, 0.045, 0.1, C.red);
      p.tube([[w - 0.14, 0.2, top + 0.06], [w - 0.14, 0.2, top + 0.4], [w - 0.32, 0.32, top + 0.56]], 0.015, C.yellow);
      p.lathe(w - 0.33, 0.33, top + 0.45, [[0.1, 0], [0.09, 0.03], [0.04, 0.12]], C.yellow);
      chair(p, w * 0.55, d - 0.24, C.orange);
      const k = (w - 0.1) / 3;
      cube(p, 0.05, 1.88, k - 0.03, 0.46, look.cube[0]); books(p, 0.1, 0.1, 1.91, 7, 0.32);
      cube(p, 0.05 + k, 2.0, k - 0.03, 0.4, look.cube[1]); plant(p, 0.05 + k * 1.5, 0.2, 2.03, 0.42, C.cream);
      cube(p, 0.05 + k * 2, 1.88, k - 0.03, 0.46, look.cube[2]);
      p.box(0.1 + k * 2, 0.1, 1.91, 0.18, 0.15, 0.2, C.cream, { r: 0.02 }).ball(w - 0.2, 0.2, 2.01, 0.1, '#35b27a');
    },
    family(p, w, d, { look }) {
      const D = 0.62, pw = Math.min(0.92, w * 0.42), px = w - pw;
      cabinetRow(p, 0, 0, 0, w, D, 0.86, look.body, look.handle, look.top);
      sink(p, Math.min(0.42, w * 0.24), 0.34, 0.93);
      hob(p, Math.min(1.08, w * 0.52), 0.33, 0.93, look.body2 === C.orange ? C.red : C.yellow);
      p.cyl(w - 0.42, 0.2, 0.93, 0.055, 0.16, '#35b27a').cyl(w - 0.27, 0.17, 0.93, 0.05, 0.12, C.yellow).cyl(w - 0.14, 0.2, 0.93, 0.045, 0.2, C.red);
      // 往前伸出的中島與吧檯
      p.box(px, D + 0.02, 0, pw, d - D - 0.1, 0.86, look.body2, { r: 0.035 });
      p.box(px - 0.012, D + 0.1, 0.1, 0.03, d - D - 0.26, 0.68, look.body2, { r: 0.012 });
      for (let i = 0; i < 2; i++) p.box(px + 0.04 + i * (pw - 0.06) / 2, d - 0.1, 0.1, (pw - 0.1) / 2, 0.045, 0.68, look.body2, { r: 0.02 }).box(px + 0.04 + (i + 0.5) * (pw - 0.06) / 2 - 0.09, d - 0.06, 0.68, 0.16, 0.026, 0.028, '#ffffff', { r: 0.01 });
      p.box(px - 0.16, D - 0.02, 0.86, pw + 0.2, d - D + 0.02, 0.07, C.cream, { r: 0.03 });
      p.cyl(px + pw * 0.5, D + 0.32, 0.93, 0.17, 0.02, C.white);
      [C.red, C.yellow, '#8fd14f', C.orange].forEach((c, i) => p.ball(px + pw * 0.5 + 0.07 * Math.cos(i * 1.57), D + 0.32 + 0.07 * Math.sin(i * 1.57), 1.0, 0.062, c, { u: 14, v: 10 }));
      p.lathe(px + 0.08, d - 0.28, 0.93, [[0.035, 0], [0.05, 0.02], [0.055, 0.13], [0.05, 0.13]], C.sky);
      if (w > 1.7) { stool(p, px - 0.42, D + 0.3, C.blue, 0.58); stool(p, px - 0.42, d - 0.22, C.yellow, 0.58); }
      // 吊櫃、鍋鏟與吊燈都掛在上層軌道
      const n = 3, k = Math.min(0.58, (w * 0.8) / n);
      if (look.body2 === C.green) {                                // 家庭階段：開放層架加抽油煙機
        cube(p, 0.04, 1.96, k * 1.75, 0.46, C.green);
        [C.yellow, C.orange, C.cream, C.sky].forEach((c, i) => p.cyl(0.18 + i * 0.22, 0.2, 1.99, 0.07, 0.2, c).cyl(0.18 + i * 0.22, 0.2, 2.19, 0.072, 0.03, '#ffffff'));
        const hx = Math.min(1.08, w * 0.52) + 0.02;
        p.box(hx - 0.34 + 0.14, 0.03, 1.72, 0.68, 0.46, 0.13, C.cream, { r: 0.03 }).box(hx - 0.05, 0.03, 1.84, 0.38, 0.32, 0.7, C.cream, { r: 0.03 });
      } else for (let i = 0; i < n; i++) {
        const c = i === 1 ? C.cream : look.body2 === C.orange ? C.blue : look.body2;
        p.box(0.04 + i * k, 0.03, 1.9, k - 0.02, 0.32, 0.54, c, { r: 0.03 }).box(0.04 + (i + 0.5) * k - 0.08, 0.34, 1.95, 0.16, 0.028, 0.028, i === 1 ? C.blue : '#ffffff', { r: 0.01 });
      }
      [[0.3, 0.12, C.yellow], [0.62, 0.105, C.orange], [0.9, 0.09, '#35b27a']].forEach(([x, r, c]) => pan(p, x, 1.44 + r * 0.2, r, c));
      p.box(0.14, 0.03, 1.72, 0.95, 0.06, 0.04, C.blue, { r: 0.014 });
      if (look.body2 === C.orange) pendant(p, px + pw * 0.5, D + 0.42, 2.1, 1.62, C.yellow);
      else for (const v of [0.2, 0.72]) pendant(p, px + pw * 0.5, D + v, 2.1, 1.62, look.body2 === C.green ? C.orange : C.lamp);
    },
    storage(p, w, d, { look }) {
      const n = Math.max(2, Math.round(w / 0.47)), k = w / n, D = Math.min(0.6, d), H = 2.34;
      const sets = look.body2 === C.orange ? [[C.blue, C.cream, C.yellow], [C.cream, null, C.orange], [C.orange, C.blue, C.cream]]
        : look.body2 === C.green ? [[C.green, C.yellow, C.green], [C.cream, null, '#ff8a4c'], [C.green, C.cream, C.green]]
        : [['#e9b98a', '#fff6e0', C.wood3], ['#fff6e0', null, '#e9b98a'], [C.wood3, '#e9b98a', '#fff6e0']];
      p.box(0.02, 0.04, 0, w - 0.04, D - 0.06, 0.07, '#4b5568', { r: 0.01 });
      for (let i = 0; i < n; i++) {
        p.box(i * k, 0.02, 0.06, k - 0.008, D - 0.05, H - 0.08, C.cream, { r: 0.018 });
        let z = 0.09;
        [0.84, 0.62, 0.74].forEach((h, j) => {
          const c = sets[i % 3][j], x = i * k;
          if (c) {
            p.box(x + 0.014, D - 0.05, z, k - 0.036, 0.055, h - 0.025, c, { r: 0.026 });
            p.box(x + (i % 2 ? 0.055 : k - 0.1), D - 0.002, z + h / 2 - 0.1, 0.03, 0.03, 0.2, c === C.cream ? C.blue : '#ffffff', { r: 0.01 });
          } else {
            p.box(x + 0.028, D - 0.045, z, k - 0.06, 0.02, h - 0.03, C.wood3, { r: 0.008 });
            p.box(x + 0.028, D - 0.03, z + 0.33, k - 0.06, 0.1, 0.024, C.white, { r: 0.008 }).box(x + 0.028, D - 0.03, z, k - 0.06, 0.1, 0.024, C.white, { r: 0.008 });
            books(p, x + 0.05, D - 0.025, z + 0.024, Math.floor((k - 0.1) / 0.05), 0.28, 0.08);
            p.ball(x + k * 0.32, D + 0.02, z + 0.42, 0.065, C.red).box(x + k * 0.56, D - 0.01, z + 0.354, 0.13, 0.06, 0.17, C.sky, { r: 0.02 });
          }
          z += h;
        });
      }
    },
    safe(p, w, d) {                                              // 左牆（x = 0），沿 y 方向
      p.tube([[0.17, 0.05, 0.9], [0.17, d - 0.05, 0.9]], 0.042, C.wood2);
      p.box(0.158, 0.06, 0.838, 0.026, d - 0.12, 0.022, '#ffc84d', { r: 0.008, glow: 2.6 });
      for (const y of [0.14, d / 2, d - 0.14]) {
        p.tube([[0.17, y, 0.9], [0.06, y, 0.98]], 0.026, '#fff6e0');
        p.box(0.03, y - 0.06, 0.9, 0.08, 0.12, 0.2, '#fff6e0', { r: 0.02 });
      }
      p.box(0.03, 0, 0.05, 0.03, d, 0.05, '#d6ff8a', { r: 0.01, glow: 1.5 });
      p.box(0.02, d / 2 - 0.26, 1.5, 0.06, 0.52, 0.34, '#fff6e0', { r: 0.03 });
      p.box(0.075, d / 2 - 0.2, 1.68, 0.02, 0.24, 0.1, '#8dffb0', { r: 0.01, glow: 2 }).cyl(0.075, d / 2 + 0.15, 1.67, 0.075, 0.03, C.red, { axis: 'X', glow: 0.6 });
      [C.sky, C.yellow, '#8fd14f'].forEach((c, i) => p.box(0.075, d / 2 - 0.2 + i * 0.09, 1.55, 0.02, 0.07, 0.08, c, { r: 0.01, glow: 0.4 }));
    },

    // 六件基礎家具
    sofa(p, w, d, { look }) {                                    // 靠背在 x = 0，面向 +x
      const [c, c2, a, b] = look.sofa, W = Math.min(1.0, w);
      p.box(0, 0, 0.08, W - 0.04, d, 0.28, c, { r: 0.09 }).box(0, 0, 0.16, 0.27, d, 0.64, c, { r: 0.11 });
      for (const y of [0, d - 0.23]) p.box(0, y, 0.08, W, 0.23, 0.5, c, { r: 0.1 });
      const k = (d - 0.44) / 2;
      for (let i = 0; i < 2; i++) p.box(0.23, 0.22 + i * k + 0.006, 0.32, W - 0.22, k - 0.012, 0.19, c2, { r: 0.075 });
      p.box(0.25, 0.28, 0.49, 0.15, 0.36, 0.35, a, { r: 0.07, rot: [0, -18, 8] }).box(0.26, d - 0.64, 0.49, 0.15, 0.35, 0.33, b, { r: 0.07, rot: [0, -20, -10] });
    },
    tv(p, w, d, { st = 0 }) {                                     // 螢幕面向 +x；st 是目前的頻道
      p.box(0.04, 0, 0.1, w - 0.16, d, 0.34, C.wood3, { r: 0.035 });
      for (const y of [0.1, d - 0.1]) for (const x of [0.12, w - 0.2]) p.cyl(x, y, 0, 0.028, 0.12, C.wood, { n: 10 });
      const n = 2;
      for (let i = 0; i < n; i++) p.box(w - 0.14, 0.03 + i * (d - 0.04) / n, 0.14, 0.035, (d - 0.08) / n, 0.26, C.cream, { r: 0.018 }).ball(w - 0.1, 0.03 + (i + 0.5) * (d - 0.04) / n, 0.27, 0.022, C.orange, { u: 10, v: 8 });
      p.box(0.16, d / 2 - 0.16, 0.44, 0.16, 0.32, 0.03, C.ink, { r: 0.012 }).box(0.21, d / 2 - 0.04, 0.45, 0.05, 0.08, 0.12, C.ink, { r: 0.01 });
      p.box(0.2, 0.06, 0.55, 0.06, d - 0.12, 0.62, C.dark, { r: 0.025, rough: 0.35 }).box(0.255, 0.1, 0.59, 0.012, d - 0.2, 0.54, ['#49b8f5', '#3fae6a', '#ffcf8a'][st], { r: 0.004, seg: 1, glow: 0.9 });
      const flat = { r: 0.003, seg: 1, glow: 0.95 }, disc = { s: [0.08, 1, 1], glow: 1 };
      if (st === 1) {                                              // 足球賽
        p.box(0.262, d / 2 - 0.006, 0.59, 0.008, 0.012, 0.54, '#ffffff', flat).ring(0.268, d / 2, 0.86, 0.1, 0.006, '#ffffff', { rot: [0, 90, 0], glow: 1, n: 24, k: 5 });
        p.ball(0.27, d * 0.57, 0.8, 0.032, '#ffffff', disc).ball(0.268, d * 0.3, 0.93, 0.04, C.red, disc).ball(0.268, d * 0.7, 0.72, 0.04, C.blue, disc).ball(0.268, d * 0.78, 1.0, 0.04, C.red, disc);
      } else if (st === 2) {                                       // 料理節目
        p.ball(0.262, d * 0.42, 0.82, 0.17, '#ffffff', disc).ball(0.268, d * 0.42, 0.82, 0.12, C.red, disc).ball(0.274, d * 0.39, 0.85, 0.035, '#8fd14f', disc).box(0.262, d * 0.68, 0.66, 0.01, 0.14, 0.34, C.orange, flat);
      } else p.ball(0.262, d * 0.5, 0.86, 0.13, '#ffd76a', { s: [0.08, 1, 1], glow: 1.2 }).box(0.262, 0.14, 0.6, 0.01, d - 0.28, 0.13, '#35b27a', flat);
      p.box(0.34, d - 0.36, 0.44, 0.14, 0.2, 0.07, '#4a5568', { r: 0.02 });
    },
    bed(p, w, d, { look }) {                                     // 床頭在 y = 0
      const [duvet, fold, frame] = look.bed;
      p.box(0, 0, 0.02, w, 0.13, 1.08, frame, { r: 0.06 }).box(0.02, 0.06, 0.14, w - 0.04, d - 0.08, 0.2, frame, { r: 0.045 });
      for (const x of [0.1, w - 0.1]) p.cyl(x, d - 0.12, 0, 0.05, 0.16, '#8a5a3c', { n: 12 });
      p.box(0.05, 0.12, 0.3, w - 0.1, d - 0.17, 0.23, C.white, { r: 0.09 });
      p.box(0.01, d * 0.4, 0.36, w - 0.02, d * 0.6 - 0.03, 0.22, duvet, { r: 0.09 }).box(0.01, d * 0.37, 0.41, w - 0.02, 0.28, 0.19, fold, { r: 0.085 });
      const k = Math.min(0.72, w / 2 - 0.14);
      for (const x of [w * 0.27, w * 0.73]) p.box(x - k / 2, 0.17, 0.47, k, 0.42, 0.17, '#ffffff', { r: 0.08, rot: [-12, 0, 0] });
    },
    cart(p, w, d) {
      for (const x of [0.07, w - 0.07]) for (const y of [0.07, d - 0.07]) p.ball(x, y, 0.045, 0.045, C.ink, { u: 12, v: 8 }).cyl(x, y, 0.06, 0.022, 0.72, C.steel, { n: 8 });
      p.box(0.03, 0.03, 0.14, w - 0.06, d - 0.06, 0.04, C.orange, { r: 0.015 }).box(0.03, 0.03, 0.44, w - 0.06, d - 0.06, 0.04, C.orange, { r: 0.015 }).box(0, 0, 0.77, w, d, 0.06, C.wood, { r: 0.025 });
      p.tube([[w + 0.01, 0.1, 0.74], [w + 0.07, 0.1, 0.8], [w + 0.07, d - 0.1, 0.8], [w + 0.01, d - 0.1, 0.74]], 0.016, C.steel2);
      p.cyl(0.18, 0.2, 0.18, 0.08, 0.17, C.yellow).cyl(0.4, 0.22, 0.18, 0.09, 0.13, C.sky).box(0.12, 0.36, 0.48, 0.24, 0.16, 0.16, C.cream, { r: 0.02 }).ball(0.5, 0.42, 0.55, 0.075, '#8fd14f').ball(0.55, 0.28, 0.55, 0.07, C.red);
      p.lathe(0.26, 0.32, 0.83, [[0.11, 0], [0.12, 0.02], [0.1, 0.15], [0.11, 0.17]], C.red, { rough: 0.3 }).tube([[0.36, 0.32, 0.9], [0.45, 0.32, 0.98]], 0.018, C.red).box(0.46, 0.2, 0.83, 0.2, 0.3, 0.02, C.wood2, { r: 0.01 });
    },
    plant(p, w, d) { plant(p, w / 2, d / 2, 0, 1.42, '#ffffff'); },
    shower(p, w, d) {                                             // 角落在 (0,0)
      p.box(0, 0, 0, w, d, 0.1, C.white, { r: 0.035 }).box(0.08, 0.08, 0.09, w - 0.16, d - 0.16, 0.025, '#cfe9f2', { r: 0.02 }).cyl(w / 2, d / 2, 0.112, 0.05, 0.012, C.steel2);
      const cols = ['#a9dcec', '#c5e9f3', '#e6f6fa'];
      for (const side of [0, 1]) {
        const L = side ? d : w, n = 5, m = 7;
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          const a = i * L / n + 0.004, z = 0.1 + j * 0.28, s = L / n - 0.008, c = cols[(i * 2 + j * 3 + side) % 3];
          if (side) p.box(0, a, z, 0.05, s, 0.272, c, { r: 0.012, seg: 1, rough: 0.35 }); else p.box(a, 0, z, s, 0.05, 0.272, c, { r: 0.012, seg: 1, rough: 0.35 });
        }
      }
      p.tube([[0.09, d * 0.5, 0.95], [0.09, d * 0.5, 1.92], [0.42, d * 0.5, 1.92]], 0.018, '#c6d2db', { rough: 0.3 }).cyl(0.42, d * 0.5, 1.87, 0.13, 0.03, '#dfe7ee', { rough: 0.3 });
      p.box(0.05, d * 0.5 - 0.07, 0.98, 0.06, 0.14, 0.1, '#dfe7ee', { r: 0.02 });
      p.box(w * 0.4, 0.05, 0.92, 0.5, 0.13, 0.025, C.white, { r: 0.01 }).cyl(w * 0.4 + 0.1, 0.12, 0.945, 0.035, 0.16, C.orange).cyl(w * 0.4 + 0.22, 0.12, 0.945, 0.035, 0.13, C.yellow).cyl(w * 0.4 + 0.35, 0.12, 0.945, 0.04, 0.1, '#8fd14f');
      p.box(w - 0.045, 0.05, 0.1, 0.022, d * 0.66, 1.84, '#cdefff', { r: 0.006, glass: true, rough: 0.12 }).box(w - 0.055, 0.03, 1.93, 0.042, d * 0.68, 0.035, C.steel, { r: 0.01 }).box(w - 0.055, d * 0.68, 0.1, 0.042, 0.035, 1.86, C.steel, { r: 0.01 });
    },

    // 電競與科技
    'standing-desk'(p, w, d) {
      for (const x of [0.16, w - 0.16]) p.box(x - 0.045, 0.06, 0, 0.09, d - 0.12, 0.05, C.ink, { r: 0.02 }).box(x - 0.04, d / 2 - 0.05, 0.04, 0.08, 0.1, 0.7, C.steel, { r: 0.02 });
      p.box(0, 0, 0.75, w, d, 0.07, C.wood, { r: 0.03 }).box(w - 0.34, d - 0.02, 0.76, 0.18, 0.03, 0.04, C.ink, { r: 0.01 });
    },
    'rgb-pc-rig'(p, w, d) {
      const s = (w - 0.34) / 2;
      p.box(0, 0.1, 0.1, s, 0.04, 0.32, C.dark, { r: 0.015, rot: [0, 0, 10] }).box(0.015, 0.142, 0.115, s - 0.03, 0.008, 0.29, '#7b6cff', { r: 0.003, seg: 1, glow: 1.1, rot: [0, 0, 10] });
      p.box(s + 0.01, 0.1, 0.1, s, 0.04, 0.32, C.dark, { r: 0.015, rot: [0, 0, -10] }).box(s + 0.025, 0.142, 0.115, s - 0.03, 0.008, 0.29, '#3ed0ff', { r: 0.003, seg: 1, glow: 1.1, rot: [0, 0, -10] });
      for (const x of [s / 2, s * 1.5]) p.cyl(x, 0.12, 0, 0.09, 0.015, C.ink).cyl(x, 0.11, 0, 0.018, 0.14, C.ink, { n: 8 });
      p.box(w - 0.28, 0.02, 0, 0.26, d - 0.04, 0.52, C.white, { r: 0.03 }).box(w - 0.255, d - 0.03, 0.04, 0.21, 0.015, 0.44, '#1b2036', { r: 0.02 });
      ['#ff5fa8', '#8b7bff', '#3ed0ff'].forEach((c, i) => p.ring(w - 0.15, d - 0.012, 0.11 + i * 0.145, 0.056, 0.012, c, { rot: [90, 0, 0], glow: 1.8, n: 22, k: 6 }));
      p.box(0.12, d - 0.17, 0, 0.42, 0.13, 0.025, C.white, { r: 0.01 }).ball(0.64, d - 0.11, 0.015, 0.035, C.white, { s: [0.8, 1.2, 0.6], u: 12, v: 8 });
    },
    'ergo-chair'(p, w, d) {                                       // 靠背在 y = d，面向 -y
      const x = w / 2, y = d / 2 - 0.05;
      for (let a = 0; a < 5; a++) { const q = a * 1.257 + 0.3; p.tube([[x, y, 0.08], [x + 0.27 * Math.cos(q), y + 0.27 * Math.sin(q), 0.055]], 0.024, C.ink, { n: 7 }).ball(x + 0.27 * Math.cos(q), y + 0.27 * Math.sin(q), 0.035, 0.035, '#1f2433', { u: 10, v: 8 }); }
      p.cyl(x, y, 0.07, 0.034, 0.34, C.steel2, { n: 10 });
      p.box(x - 0.26, y - 0.26, 0.4, 0.52, 0.52, 0.12, C.red, { r: 0.055 }).box(x - 0.17, y - 0.2, 0.47, 0.34, 0.38, 0.07, '#3a4157', { r: 0.03 });
      p.box(x - 0.24, y + 0.2, 0.5, 0.48, 0.11, 0.62, C.red, { r: 0.055, rot: [-8, 0, 0] }).box(x - 0.13, y + 0.17, 0.56, 0.26, 0.1, 0.4, '#3a4157', { r: 0.045, rot: [-8, 0, 0] }).box(x - 0.14, y + 0.19, 1.0, 0.28, 0.1, 0.14, '#ffd3d3', { r: 0.045, rot: [-8, 0, 0] });
      for (const s of [-1, 1]) p.tube([[x + s * 0.27, y + 0.12, 0.46], [x + s * 0.3, y + 0.12, 0.66]], 0.02, C.ink).box(x + s * 0.3 - 0.045, y - 0.14, 0.65, 0.09, 0.3, 0.045, C.ink, { r: 0.02 });
    },
    pegboard(p, w, d, { h }) {
      p.box(0, 0, 0, w, 0.04, h, C.white, { r: 0.018 });
      for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) p.cyl(0.1 + i * (w - 0.2) / 8, 0.036, 0.1 + j * (h - 0.2) / 4, 0.014, 0.008, '#b9c4d6', { axis: 'Y', n: 8, bev: 0 });
      p.box(0.1, 0.05, 0.16, 0.5, 0.05, 0.17, C.ink, { r: 0.015 });
      for (let i = 0; i < 6; i++) p.box(0.125 + i * 0.077, 0.095, 0.2, 0.06, 0.012, 0.09, i % 2 ? C.sky : C.yellow, { r: 0.008, seg: 1 });
      p.ring(w * 0.66, 0.09, h * 0.62, 0.12, 0.022, C.red, { rot: [90, 0, 0] }).ball(w * 0.66 - 0.12, 0.09, h * 0.55, 0.055, C.ink).ball(w * 0.66 + 0.12, 0.09, h * 0.55, 0.055, C.ink);
      p.box(0.18, 0.05, h * 0.56, 0.24, 0.05, 0.11, C.sky, { r: 0.03 }).ball(0.19, 0.075, h * 0.58, 0.05, C.sky, { s: [1, 0.7, 1.4] }).ball(0.41, 0.075, h * 0.58, 0.05, C.sky, { s: [1, 0.7, 1.4] });
      p.box(w - 0.3, 0.04, 0.12, 0.2, 0.09, 0.025, C.wood, { r: 0.01 }).cyl(w - 0.24, 0.085, 0.145, 0.03, 0.1, C.green).cyl(w - 0.16, 0.085, 0.145, 0.03, 0.13, C.orange);
    },
    'monitor-bar'(p, w, d, { st = 0 }) {
      screen(p, 0, d / 2 - 0.03, 0.1, w, 0.33, 0.8);
      p.cyl(w / 2, d / 2 - 0.01, 0, 0.1, 0.015, C.ink).cyl(w / 2, d / 2 - 0.02, 0, 0.02, 0.14, C.ink, { n: 8 });
      p.tube([[0.06, d / 2 + 0.06, 0.46], [w - 0.06, d / 2 + 0.06, 0.46]], 0.018, C.ink).box(0.07, d / 2 + 0.05, 0.436, w - 0.14, 0.02, 0.01, ['#fff0c4', '#ffd98a', '#c79a5a'][st], { r: 0.004, seg: 1, glow: [2.6, 1.3, 0.3][st] });
    },

    // 收藏與娛樂
    'figure-cab'(p, w, d, { h }) {
      p.box(0, 0, 0, w, d, 0.16, C.blue, { r: 0.03 }).box(0, 0, h - 0.1, w, d, 0.1, C.blue, { r: 0.03 }).box(0.02, 0, 0.14, w - 0.04, 0.03, h - 0.22, '#eaf6ff', { r: 0.008, seg: 1 });
      for (const x of [0, w - 0.04]) for (const y of [0, d - 0.04]) p.box(x, y, 0.14, 0.04, 0.04, h - 0.22, C.blue, { r: 0.012, seg: 1 });
      const k = (h - 0.3) / 3;
      for (let j = 0; j < 3; j++) {
        const z = 0.16 + j * k;
        if (j) p.box(0.03, 0.03, z, w - 0.06, d - 0.06, 0.02, '#d5efff', { r: 0.006, seg: 1 });
        p.box(0.08, 0.05, z + k - 0.03, w - 0.16, 0.03, 0.012, '#fff2c4', { r: 0.004, seg: 1, glow: 2 });
        [[0.2, C.red], [0.5, C.yellow], [0.8, C.green]].forEach(([u, c], i) => {
          const x = w * u, y = d * 0.48, q = z + 0.02, f = [C.sky, '#8b63d9', C.orange][(i + j) % 3];
          p.lathe(x, y, q, [[0.065, 0], [0.07, 0.02], [0.05, 0.15], [0.02, 0.17]], (i + j) % 2 ? f : c, { n: 14 }).ball(x, y, q + 0.22, 0.07, '#f6c9a4', { u: 14, v: 10 }).ball(x, y - 0.015, q + 0.24, 0.074, (i + j) % 2 ? '#3a2a24' : f, { s: [1, 0.95, 0.85], u: 14, v: 10 });
        });
      }
      p.box(0.03, d - 0.018, 0.16, w - 0.06, 0.012, h - 0.26, '#cdefff', { r: 0.003, seg: 1, glass: true, rough: 0.1 });
      p.box(w - 0.018, 0.03, 0.16, 0.012, d - 0.06, h - 0.26, '#cdefff', { r: 0.003, seg: 1, glass: true, rough: 0.1 });
    },
    'vinyl-player'(p, w, d) {
      p.box(0, 0, 0.02, w, d, 0.13, C.wood2, { r: 0.03 });
      for (const x of [0.06, w - 0.06]) for (const y of [0.06, d - 0.06]) p.cyl(x, y, 0, 0.022, 0.03, C.ink, { n: 10 });
      p.cyl(w * 0.4, d / 2, 0.15, 0.17, 0.02, C.ink, { rough: 0.3, n: 32 }).cyl(w * 0.4, d / 2, 0.166, 0.055, 0.01, C.red).ball(w * 0.4, d / 2, 0.18, 0.01, C.steel, { u: 8, v: 6 });
      p.tube([[w - 0.08, 0.08, 0.16], [w - 0.08, 0.08, 0.2], [w - 0.13, d * 0.62, 0.19]], 0.01, C.steel, { n: 7 }).cyl(w - 0.07, d - 0.08, 0.15, 0.022, 0.02, C.yellow, { n: 12 });
      p.box(0.02, 0.0, 0.15, w - 0.04, 0.02, 0.23, C.pink, { r: 0.006, seg: 1, rot: [8, 0, 0] }).cyl(w / 2, 0.02, 0.27, 0.07, 0.012, C.yellow, { axis: 'Y' });
    },
    'mahjong-table'(p, w, d) {
      p.lathe(w / 2, d / 2, 0, [[0.27, 0], [0.27, 0.05], [0.1, 0.1], [0.09, 0.62], [0.2, 0.68]], '#3a5fa8', { crease: 0.3 });
      p.box(0, 0, 0.66, w, d, 0.11, C.wood2, { r: 0.05 }).box(0.09, 0.09, 0.75, w - 0.18, d - 0.18, 0.025, '#37b27c', { r: 0.02 });
      for (let i = 0; i < 9; i++) for (const s of [0, 1]) {
        const t = 0.26 + i * 0.07;
        p.box(t, s ? d - 0.2 : 0.16, 0.775, 0.055, 0.035, 0.075, C.white, { r: 0.01, seg: 1 }).box(s ? w - 0.2 : 0.16, t, 0.775, 0.035, 0.055, 0.075, C.white, { r: 0.01, seg: 1 });
      }
      for (let i = 0; i < 5; i++) p.box(0.42 + (i % 3) * 0.1, 0.46 + ((i * 2) % 3) * 0.08, 0.775, 0.055, 0.075, 0.03, i % 2 ? C.white : '#dff5e8', { r: 0.008, seg: 1, rot: [0, 0, i * 25] });
      p.cyl(w / 2, d / 2, 0.775, 0.06, 0.015, C.ink);
    },
    beanbag(p, w, d) {
      p.lathe(w / 2, d / 2, 0, [[0.26, 0], [0.38, 0.06], [0.41, 0.2], [0.36, 0.33], [0.22, 0.39], [0, 0.37]], C.teal, { crease: 0.1 });   // 坐墊中間微凹，後方有靠背
      p.ball(w / 2, d / 2 - 0.19, 0.4, 0.27, C.teal2, { s: [1.15, 0.62, 0.95] }).tube([[w / 2 - 0.05, d / 2 - 0.3, 0.63], [w / 2, d / 2 - 0.32, 0.72], [w / 2 + 0.05, d / 2 - 0.3, 0.63]], 0.014, C.yellow, { n: 7 });
    },
    projector(p, w, d, { h }) {                                   // 面向 +x 的布幕
      for (const y of [0.06, d - 0.06]) p.tube([[w / 2, y, 0.03], [w / 2, y, h]], 0.022, C.ink).box(0, y - 0.03, 0, w, 0.06, 0.035, C.ink, { r: 0.012 });
      p.box(w / 2 - 0.05, 0, h - 0.04, 0.1, d, 0.09, C.white, { r: 0.03 }).box(w / 2 - 0.01, 0.05, 0.42, 0.02, d - 0.1, h - 0.46, C.white, { r: 0.006, seg: 1 });
      p.box(w / 2 + 0.008, 0.1, 0.48, 0.008, d - 0.2, h - 0.58, '#6fc6f2', { r: 0.002, seg: 1, glow: 0.75 });
      p.ball(w / 2 + 0.014, d * 0.68, h - 0.34, 0.13, '#fff1b0', { s: [0.05, 1, 1], glow: 1 });
      for (const [y, s] of [[0.42, 0.34], [0.75, 0.25], [1.05, 0.3]]) p.ball(w / 2 + 0.013, y, 0.56, s, y === 0.75 ? '#5cc08b' : '#3aa876', { s: [0.03, 1, 0.75], glow: 0.7 });
    },
    'coffee-table'(p, w, d) {
      const x = w / 2, y = d / 2;
      p.cyl(x, y, 0.33, w * 0.47, 0.05, C.cream, { n: 40, bev: 0.022 });
      for (let a = 0; a < 3; a++) p.tube([[x + 0.2 * Math.cos(a * 2.1), y + 0.2 * Math.sin(a * 2.1), 0.33], [x + 0.31 * Math.cos(a * 2.1), y + 0.31 * Math.sin(a * 2.1), 0.02]], 0.022, C.yellow);
      p.box(x - 0.17, y - 0.08, 0.38, 0.3, 0.15, 0.05, '#3a4157', { r: 0.024 });
      for (const s of [-0.13, 0.09]) p.ball(x + s, y + 0.02, 0.39, 0.06, '#3a4157', { s: [1, 1.3, 0.7], u: 12, v: 8 });
      p.ball(x - 0.09, y, 0.432, 0.017, C.red, { u: 8, v: 6 }).ball(x + 0.05, y, 0.432, 0.017, C.sky, { u: 8, v: 6 }).cyl(x + 0.25, y - 0.14, 0.38, 0.045, 0.1, C.red).box(x - 0.06, y - 0.32, 0.38, 0.26, 0.18, 0.022, C.sky, { r: 0.008, rot: [0, 0, 14] });
    },
    'dining-table'(p, w, d) {                                      // 桌子靠 -y，椅子在 +y 側
      const D = d - 0.55;
      p.box(0, 0, 0.7, w, D, 0.07, C.wood2, { r: 0.03 });
      for (const x of [0.09, w - 0.09]) for (const y of [0.09, D - 0.09]) p.box(x - 0.045, y - 0.045, 0, 0.09, 0.09, 0.71, C.cream, { r: 0.02 });
      for (const [x, y, c] of [[0.34, 0.24, C.red], [w - 0.34, 0.24, '#8fd14f'], [0.34, D - 0.24, '#8fd14f'], [w - 0.34, D - 0.24, C.red]]) p.cyl(x, y, 0.77, 0.13, 0.016, '#ffffff').cyl(x, y, 0.784, 0.07, 0.03, c);
      p.lathe(w / 2, D / 2, 0.77, [[0.05, 0], [0.06, 0.03], [0.04, 0.13], [0.05, 0.16]], C.sky).ball(w / 2, D / 2, 0.99, 0.07, C.yellow).ball(w / 2 + 0.06, D / 2 + 0.03, 0.95, 0.05, C.pink);
      for (const x of [w * 0.28, w * 0.72]) {
        const y = d - 0.62;
        p.box(x - 0.2, y, 0.42, 0.4, 0.4, 0.055, C.orange, { r: 0.022 }).box(x - 0.2, y + 0.36, 0.44, 0.4, 0.05, 0.46, C.orange, { r: 0.022 });
        for (const a of [-0.16, 0.16]) for (const b of [0.05, 0.36]) p.cyl(x + a, y + b, 0, 0.022, 0.43, C.cream, { n: 8 });
      }
    },
    'night-chest'(p, w, d, { look }) {                             // 抽屜面向 +x
      const c = C.wood3, f = '#e9b98a';
      p.box(0, 0, 0.1, w - 0.03, d, 0.56, c, { r: 0.03 });
      for (const x of [0.06, w - 0.1]) for (const y of [0.07, d - 0.07]) p.cyl(x, y, 0, 0.028, 0.12, C.cream, { n: 10 });
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) p.box(w - 0.05, 0.03 + i * (d - 0.03) / 2, 0.14 + j * 0.25, 0.035, (d - 0.09) / 2, 0.23, f, { r: 0.018 }).ball(w - 0.01, 0.03 + (i + 0.5) * (d - 0.03) / 2 - 0.02, 0.255 + j * 0.25, 0.022, C.cream, { u: 10, v: 8 });
      p.cyl(w * 0.45, d * 0.24, 0.66, 0.08, 0.025, C.cream).cyl(w * 0.45, d * 0.24, 0.68, 0.018, 0.14, C.cream, { n: 8 });
      lampShade(p, w * 0.45, d * 0.24, 0.79, 0.62);
      p.box(w * 0.3, d * 0.62, 0.66, 0.13, 0.26, 0.2, '#4a3a4a', { r: 0.045 }).box(w * 0.3 + 0.125, d * 0.62 + 0.04, 0.7, 0.012, 0.18, 0.12, '#fff0c0', { r: 0.004, seg: 1, glow: 1.3 });
    },
    'toy-train'(p, w, d) {
      [[0, C.red], [1, C.yellow], [2, '#8fd14f']].forEach(([i, c]) => {
        const x = w - 0.34 - i * 0.35, y = d / 2;
        p.box(x, y - 0.09, 0.07, 0.29, 0.18, i ? 0.12 : 0.09, c, { r: 0.022 });
        if (i) p.box(x + 0.035, y - 0.06, 0.18, 0.09, 0.09, 0.09, [C.sky, C.orange][i - 1], { r: 0.015 }).ball(x + 0.2, y, 0.22, 0.05, C.pink, { u: 12, v: 8 });
        else p.cyl(x + 0.13, y, 0.19, 0.07, 0.16, c, { axis: 'X', bev: 0.015 }).box(x + 0.01, y - 0.08, 0.15, 0.12, 0.16, 0.16, C.sky, { r: 0.02 }).cyl(x + 0.23, y, 0.24, 0.026, 0.09, C.ink, { n: 10 });
        for (const a of [0.06, 0.23]) for (const b of [-0.1, 0.085]) p.cyl(x + a, y + b, 0.055, 0.052, 0.022, C.ink, { axis: 'Y', n: 14, bev: 0.006 });
      });
      for (const x of [0.32, 0.67]) p.box(x - 0.02, d / 2 - 0.015, 0.09, 0.06, 0.03, 0.02, C.ink, { r: 0.005, seg: 1 });
    },
    armchair(p, w, d, { look }) {                                 // 靠背在 y = 0，面向 +y
      const [c, c2] = look.sofa;
      p.box(0.03, 0.02, 0.12, w - 0.06, d - 0.05, 0.28, c, { r: 0.1 }).box(0.03, 0, 0.2, w - 0.06, 0.27, 0.8, c, { r: 0.12 });
      for (const x of [0, w - 0.22]) p.box(x, 0.02, 0.14, 0.22, d - 0.05, 0.47, c, { r: 0.1 });
      p.box(0.2, 0.2, 0.35, w - 0.4, d - 0.22, 0.17, c2, { r: 0.07 }).box(w / 2 - 0.2, 0.22, 0.5, 0.4, 0.15, 0.32, C.yellow, { r: 0.07, rot: [-16, 0, 6] });
      for (const x of [0.13, w - 0.13]) for (const y of [0.12, d - 0.12]) p.cyl(x, y, 0, 0.035, 0.14, '#8a5a3c', { n: 10 });
    },
    bicycle(p, w, d) {                                            // 沿 x 方向
      const y = d / 2, a = [0.34, y, 0.33], b = [w - 0.34, y, 0.33], c = C.red;
      for (const q of [a, b]) {
        p.ring(...q, 0.3, 0.032, C.ink, { rot: [90, 0, 0], n: 36 }).ring(...q, 0.265, 0.012, C.steel, { rot: [90, 0, 0], n: 36, k: 6 });
        for (let t = 0; t < 5; t++) { const s = t * Math.PI / 5; p.tube([[q[0] + 0.26 * Math.cos(s), y, 0.33 + 0.26 * Math.sin(s)], [q[0] - 0.26 * Math.cos(s), y, 0.33 - 0.26 * Math.sin(s)]], 0.005, C.steel, { n: 5 }); }
        p.cyl(q[0], y - 0.05, 0.33, 0.03, 0.1, C.steel, { axis: 'Y', n: 10 });
      }
      const s = [0.58, y, 0.74], h = [w - 0.5, y, 0.78], f = [0.74, y, 0.3];
      p.tube([a, s, h, f, a], 0.024, c).tube([s, f], 0.024, c).tube([b, [w - 0.53, y, 0.95]], 0.024, c);
      p.tube([[w - 0.53, y - 0.24, 1.0], [w - 0.55, y, 0.95], [w - 0.53, y + 0.24, 1.0]], 0.02, C.ink).tube([s, [0.55, y, 0.84]], 0.018, C.steel);
      p.box(0.42, y - 0.075, 0.83, 0.27, 0.15, 0.06, C.ink, { r: 0.028 }).box(w - 0.42, y - 0.16, 0.7, 0.26, 0.32, 0.2, C.wood, { r: 0.03 });
      p.ring(...f, 0.075, 0.012, C.steel2, { rot: [90, 0, 0], n: 20, k: 6 }).tube([[f[0], y - 0.09, 0.3], [f[0] + 0.1, y - 0.09, 0.2]], 0.014, C.ink, { n: 6 }).tube([[f[0], y + 0.02, 0.3], [f[0] - 0.02, y + 0.12, 0.02]], 0.012, C.steel2, { n: 6 });
    },
    'kids-tent'(p, w, d) {
      const cols = [C.yellow, C.pink, '#8fd14f', C.sky], k = w / 3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p.box(i * k, j * d / 3, 0, k - 0.008, d / 3 - 0.008, 0.03, cols[(i + j * 2) % 4], { r: 0.012, seg: 1 });
      const s = Math.min(0.92, w - 0.24), A = [0.08 + s / 2, 0.06 + s / 2, 1.2], B = [[0.08, 0.06], [0.08 + s, 0.06], [0.08 + s, 0.06 + s], [0.08, 0.06 + s]].map(q => [...q, 0.03]);
      B.forEach(b => p.tube([b, A.map((v, i) => v + (v - b[i]) * 0.14)], 0.02, '#c98645'));
      B.forEach((q, i) => {
        const r = B[(i + 1) % 4], at = t => [0, 1, 2].map(a => q[a] + (r[a] - q[a]) * t);
        for (let t = 0; t < 6; t++) if (!(i === 2 && (t === 2 || t === 3))) p.tri(at(t / 6), at((t + 1) / 6), A, t % 2 ? C.cream : C.orange);
      });
      p.solids.push({ k: 1, h: [s * 0.3, 0.1, 0.8], w: new THREE.Matrix4().makeTranslation(A[0], A[1], 0), inv: new THREE.Matrix4().makeTranslation(-A[0], -A[1], 0) });
      p.box(w - 0.2, d - 0.2, 0.03, 0.16, 0.16, 0.16, C.red, { r: 0.02 }).box(w - 0.38, d - 0.18, 0.03, 0.16, 0.16, 0.16, C.sky, { r: 0.02, rot: [0, 0, 12] }).box(w - 0.29, d - 0.19, 0.19, 0.16, 0.16, 0.16, C.yellow, { r: 0.02, rot: [0, 0, -9] });
      p.ball(0.2, d - 0.16, 0.18, 0.15, C.pink).ring(0.2, d - 0.16, 0.18, 0.148, 0.011, '#ffffff', { rot: [20, 40, 0], n: 24, k: 6 });
    },

    // 生活家電
    'kitchen-island-suite'(p, w, d, { look }) {
      p.box(0, 0.02, 0.9, w, 0.025, 0.95, C.white, { r: 0.008, seg: 1 });
      M['fridge-2d'](p, 0.78, 0.74, { h: 1.88 });
      cabinetRow(p, 0.8, 0, 0, w - 0.8, 0.64, 0.86, '#ffffff', C.blue, C.wood2);
      hob(p, 1.3, 0.34, 0.93, C.red);
      p.box(1.02, 0.6, 0.16, 0.56, 0.06, 0.5, C.dark, { r: 0.025, rough: 0.3 }).box(1.08, 0.655, 0.24, 0.44, 0.012, 0.27, '#ffb45e', { r: 0.006, glow: 0.7 }).box(1.08, 0.66, 0.58, 0.44, 0.028, 0.026, C.steel, { r: 0.01 });
      p.box(w - 0.62, 0.62, 0, 0.6, d - 0.66, 0.86, look.body2, { r: 0.03 }).box(w - 0.66, 0.6, 0.86, 0.68, d - 0.62, 0.07, C.wood2, { r: 0.025 });
      p.at(w - 0.32, 1.08, 0, 90, 1, q => sink(q, 0, 0, 0.93));
      p.box(0.86, d - 0.46, 0.86, w - 1.5, 0.44, 0.07, C.wood2, { r: 0.025 }).box(0.9, d - 0.42, 0, 0.06, 0.36, 0.86, '#ffffff', { r: 0.02 });
      stool(p, 1.18, d - 0.62, C.yellow, 0.58); stool(p, 1.52, d - 0.62, C.blue, 0.58);
      p.box(0.95, 0.03, 1.5, 0.7, 0.36, 0.2, C.steel, { r: 0.03 }).box(1.15, 0.03, 1.68, 0.3, 0.24, 0.36, C.steel, { r: 0.02 });
      p.lathe(1.1, d - 0.24, 0.93, [[0.05, 0], [0.15, 0.06], [0.16, 0.08], [0.13, 0.07]], '#ffffff').ball(1.07, d - 0.24, 1.03, 0.06, C.orange).ball(1.15, d - 0.22, 1.03, 0.06, C.yellow);
    },
    'fridge-2d'(p, w, d, { h }) {                                 // 門面向 +y
      p.box(0, 0.02, 0.04, w, d - 0.1, h - 0.04, '#bcd9e8', { r: 0.05 }).box(0.04, 0.05, 0, w - 0.08, d - 0.16, 0.06, C.ink, { r: 0.01 });
      const k = h * 0.38;
      for (const x of [0.01, w / 2 + 0.004]) p.box(x, d - 0.1, k + 0.01, w / 2 - 0.014, 0.08, h - k - 0.03, '#d3ebf6', { r: 0.035 });
      p.box(0.01, d - 0.1, 0.07, w - 0.02, 0.08, k - 0.07, '#d3ebf6', { r: 0.035 });
      for (const x of [w / 2 - 0.05, w / 2 + 0.022]) p.box(x, d - 0.02, k + 0.16, 0.028, 0.035, h * 0.34, '#ffffff', { r: 0.012 });
      p.box(w / 2 - 0.18, d - 0.02, k - 0.1, 0.36, 0.035, 0.028, '#ffffff', { r: 0.012 });
      p.box(0.1, d - 0.022, h * 0.72, 0.12, 0.012, 0.15, C.yellow, { r: 0.006, seg: 1 }).box(0.24, d - 0.022, h * 0.64, 0.08, 0.012, 0.08, C.pink, { r: 0.006, seg: 1 }).ball(w * 0.72, d - 0.02, h * 0.8, 0.025, C.red, { s: [1, 0.4, 1], u: 10, v: 8 });
    },
    'coffee-maker'(p, w, d) {
      p.box(0, 0.02, 0, w, d - 0.04, 0.05, C.ink, { r: 0.02 }).box(0.03, 0.02, 0.03, w - 0.06, d * 0.45, 0.3, C.red, { r: 0.04 }).box(0.03, 0.02, 0.24, w - 0.06, d - 0.08, 0.1, C.red, { r: 0.04 });
      p.cyl(w / 2, d * 0.66, 0.19, 0.03, 0.06, C.steel, { n: 12 }).cyl(w / 2, d * 0.66, 0.05, 0.042, 0.075, C.white, { n: 16 }).ball(w - 0.1, d - 0.075, 0.3, 0.018, C.yellow, { glow: 1, u: 8, v: 6 });
    },
    'air-fryer'(p, w, d) {
      p.lathe(w / 2, d / 2, 0, [[0.13, 0], [0.16, 0.02], [0.172, 0.14], [0.155, 0.28], [0.09, 0.35], [0.02, 0.36]], C.ink, { crease: 0.3, rough: 0.35 });
      p.box(w / 2 - 0.1, d - 0.06, 0.06, 0.2, 0.05, 0.13, '#4a5568', { r: 0.02 }).box(w / 2 - 0.025, d - 0.03, 0.1, 0.05, 0.08, 0.04, C.orange, { r: 0.018 }).cyl(w / 2, d - 0.045, 0.255, 0.035, 0.02, C.sky, { axis: 'Y', glow: 1, n: 16, rot: [18, 0, 0] });
    },
    'robot-vac'(p, w, d) {
      p.cyl(w / 2, d / 2, 0.012, 0.18, 0.075, C.white, { n: 32, bev: 0.022 }).cyl(w / 2, d / 2, 0.085, 0.06, 0.03, C.sky, { bev: 0.01 }).box(w / 2 + 0.09, d / 2 - 0.02, 0.083, 0.05, 0.04, 0.008, '#8dffb0', { r: 0.003, seg: 1, glow: 1.5 }).ring(w / 2, d / 2, 0.05, 0.178, 0.008, C.ink, { n: 32, k: 6 });
    },
    'garment-steamer'(p, w, d, { h }) {
      p.box(0.06, 0.1, 0.02, w - 0.12, d - 0.16, 0.24, C.sky, { r: 0.07 }).cyl(0.12, 0.12, 0.24, 0.02, h - 0.3, C.steel, { n: 10 });
      p.tube([[0.12, 0.12, h - 0.1], [w / 2 + 0.02, 0.12, h - 0.02], [w - 0.04, 0.12, h - 0.12]], 0.014, C.wood2);
      p.lathe(w / 2 + 0.02, 0.14, 0.62, [[0.2, 0], [0.15, 0.3], [0.17, 0.5], [0.05, 0.64]], C.yellow, { crease: 0.2 }).tube([[w - 0.1, 0.24, 0.24], [w - 0.02, 0.3, 0.5], [w - 0.07, 0.26, 0.86]], 0.018, C.ink, { n: 8 }).box(w - 0.14, 0.22, 0.84, 0.15, 0.08, 0.06, C.white, { r: 0.025 });
    },

    // 照明與氛圍
    'floor-lamp'(p, w, d, { h, st = 0 }) {
      p.cyl(w / 2, d / 2, 0, 0.18, 0.04, '#fff6e0', { bev: 0.015 }).tube([[w / 2, d / 2, 0.03], [w / 2, d / 2, h - 0.25]], 0.018, '#fff6e0');
      lampShade(p, w / 2, d / 2, h - 0.34, 0.95, st === 1);
    },
    'neon-sign'(p, w, d, { h, st = 0 }) {
      const c = [['#ff6fb5', '#52e0ff', '#ffd84d', '#8dff9e'], ['#ff4f9a', '#ffc53d', '#ff4f9a', '#ffc53d'], ['#3df0d0', '#6fe06a', '#3df0d0', '#6fe06a']][st];
      p.box(0, 0, 0, w, 0.03, h, '#3b3a86', { r: 0.014 });
      p.tube([[0.12, 0.055, h - 0.1], [0.12, 0.055, 0.1], [0.34, 0.055, 0.1], [0.34, 0.055, h * 0.5], [0.12, 0.055, h * 0.5]], 0.016, c[0], { glow: 2 });
      p.tube([[0.46, 0.055, 0.1], [0.58, 0.055, h - 0.1], [0.7, 0.055, 0.1]], 0.016, c[1], { glow: 2 }).tube([[0.82, 0.055, h - 0.1], [0.93, 0.055, h * 0.5], [0.82, 0.055, 0.1]], 0.016, c[2], { glow: 2 }).tube([[1.0, 0.055, h - 0.1], [1.0, 0.055, 0.1], [w - 0.12, 0.055, 0.1]], 0.016, c[3], { glow: 2 });
    },
    'track-spot'(p, w, d, { st = 0 }) {
      p.box(0, 0.02, 0.09, w, 0.06, 0.06, C.white, { r: 0.018 });
      for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; p.tube([[x, 0.05, 0.1], [x, 0.13, 0.05]], 0.014, C.ink, { n: 7 }).cyl(x, 0.13, -0.05, 0.05, 0.12, [C.orange, C.yellow][i % 2], { r2: 0.036, n: 16 }).ball(x, 0.13, -0.045, 0.04, ['#ffdf9a', '#fff8e6', '#d8ecff'][st], { s: [1, 1, 0.3], glow: 2, u: 12, v: 8 }); }
    },

    // 寵物與植栽
    'cat-tree'(p, w, d, { h, st = 0 }) {                          // st = 1：貓正在外面玩，艙內不畫貓
      p.box(0, 0, 0, w, d, 0.08, C.cream, { r: 0.035 }).cyl(w * 0.32, d * 0.36, 0.06, 0.07, h - 0.14, '#e2bd86').cyl(w * 0.72, d * 0.66, 0.06, 0.06, 0.86, '#e2bd86');
      for (let i = 0; i < 7; i++) p.ring(w * 0.32, d * 0.36, 0.2 + i * 0.27, 0.07, 0.008, '#cfa56b', { n: 18, k: 6 });
      p.cyl(w * 0.66, d * 0.62, 0.52, 0.25, 0.05, C.orange, { bev: 0.02, n: 28 }).cyl(w * 0.66, d * 0.62, 0.9, 0.27, 0.05, C.cream, { bev: 0.02, n: 28 }).cyl(w * 0.36, d * 0.4, h - 0.2, 0.27, 0.05, C.yellow, { bev: 0.02, n: 28 });
      p.ball(w * 0.62, d * 0.6, 1.42, 0.28, '#cdefff', { glass: true, rough: 0.08, u: 28, v: 18 }).ring(w * 0.62, d * 0.6, 1.42, 0.28, 0.02, C.orange, { n: 32 }).tube([[w * 0.32, d * 0.36, 1.42], [w * 0.36, d * 0.4, 1.42]], 0.03, '#e2bd86');
      if (!st) p.at(w * 0.62, d * 0.6, 1.22, 0, 0.85, q => catShape(q, '#3a3f55', '#aab3c8', true));
      p.tube([[w * 0.82, d * 0.8, 0.9], [w * 0.82, d * 0.8, 0.66]], 0.006, C.ink, { n: 5 }).ball(w * 0.82, d * 0.8, 0.63, 0.04, C.pink, { u: 12, v: 8 });
    },
    'monstera-xl'(p, w, d) { plant(p, w / 2, d / 2, 0, 1.42, C.yellow, '#2f8f6b', '#4fae7f', 13); },
    'aqua-tank'(p, w, d, { h }) {
      p.box(0, 0, 0, w, d, 0.05, C.ink, { r: 0.015 }).box(0, 0, h - 0.05, w, d, 0.05, C.ink, { r: 0.015 }).box(0.05, 0.05, h - 0.055, w - 0.1, d - 0.1, 0.01, '#c9fff0', { r: 0.003, seg: 1, glow: 1.6 });
      p.box(0.015, 0.015, 0.05, w - 0.03, d - 0.03, 0.06, C.wood, { r: 0.015 });
      for (let i = 0; i < 6; i++) p.ball(0.1 + i * 0.095, d * (0.35 + 0.3 * (i % 2)), 0.17 + 0.03 * (i % 3), 0.1, i % 2 ? '#4fc97c' : '#2f9e6e', { s: [0.28, 0.22, 1.1], u: 10, v: 8 });
      p.ball(w * 0.42, d * 0.55, 0.3, 0.05, C.orange, { s: [1.3, 0.6, 0.9], u: 12, v: 8, glow: 0.3 }).ball(w * 0.7, d * 0.4, 0.24, 0.04, C.yellow, { s: [1.3, 0.6, 0.9], u: 12, v: 8, glow: 0.3 });
      p.box(0.01, 0.01, 0.05, w - 0.02, d - 0.02, h - 0.1, '#7fe3ee', { r: 0.01, seg: 1, glass: true, rough: 0.08 });
    }
  };

  function catShape(p, c = '#f0a04b', c2 = '#fff4e2', sleep = false) {
    let hx = 0, hy = 0.03, hz = 0.34;
    if (sleep) {
      p.ball(0, 0, 0.1, 0.2, c, { s: [1.15, 0.85, 0.55] }).tube([[0.2, -0.02, 0.06], [0.2, 0.14, 0.06], [0.06, 0.2, 0.06]], 0.035, c);
      hx = -0.15; hy = 0.11; hz = 0.13;
    } else {
      p.lathe(0, 0, 0, [[0.1, 0], [0.14, 0.06], [0.11, 0.2], [0.07, 0.28]], c).tube([[0.05, -0.1, 0.04], [0.2, -0.13, 0.05], [0.25, -0.04, 0.12]], 0.028, c);
      for (const s of [-0.05, 0.05]) p.ball(s, 0.11, 0.035, 0.036, c2, { u: 10, v: 8 });
    }
    p.ball(hx, hy, hz, 0.115, c, { s: [1.08, 0.95, 0.92] }).ball(hx, hy + 0.09, hz - 0.035, 0.046, c2, { s: [1.2, 0.7, 0.8], u: 12, v: 8 });
    for (const s of [-1, 1]) {
      p.cyl(hx + s * 0.066, hy, hz + 0.07, 0.042, 0.075, c, { r2: 0.004, n: 8, bev: 0 });
      if (!sleep) p.ball(hx + s * 0.045, hy + 0.1, hz + 0.018, 0.013, '#2b2430', { u: 8, v: 6 });
    }
    return p;
  }

  // ── 住戶：頭、身體、手、腳分開，才能走路、坐下、揮手 ── 面向 +x
  function person({ top, legs, hair, skin, style, glasses }) {
    const parts = {};
    const mk = (name, fn) => { const p = parts[name] = new Part(); p.at(0, 0, 0, 90, 1, fn); };      // 以 -y 為正面建模，轉成 +x
    mk('body', p => p.lathe(0, 0, 0, [[0.1, -0.02], [0.175, 0.02], [0.19, 0.12], [0.165, 0.3], [0.11, 0.42], [0.05, 0.46]], top, { crease: 0.2 }));
    mk('head', p => {
      const H = 0.17;
      p.ball(0, 0, H - 0.03, 0.235, skin, { s: [1, 0.94, 0.9] });
      p.ball(0, 0.035, H + 0.035, 0.262, hair, { s: [1.01, 0.96, 0.93], u: 36, v: 24, rot: [-14, 0, 0] }).ball(0, -0.06, H - 0.037, 0.224, skin, { s: [1, 0.96, 0.88], u: 36, v: 24 });
      if (style === 'bun') p.ball(0, 0.12, H + 0.27, 0.1, hair);
      if (style === 'long') p.ball(0, 0.13, H - 0.14, 0.2, hair, { s: [1.08, 0.62, 1.15] });
      if (style === 'tails') for (const s of [-1, 1]) p.ball(s * 0.27, 0.04, H + 0.05, 0.085, hair, { s: [0.85, 1, 1.35] });
      for (const s of [-1, 1]) {
        p.ball(s * 0.15, -0.222, H - 0.085, 0.032, '#f2917c', { s: [1, 0.4, 0.7], u: 10, v: 8 });
        if (glasses) p.ring(s * 0.085, -0.275, H - 0.015, 0.058, 0.009, '#54433a', { rot: [90, 0, 0], n: 18, k: 6 });
      }
    });
    mk('eyes', p => { for (const s of [-1, 1]) p.ball(s * 0.082, -0.262, 0, 0.023, '#2b2430', { s: [1, 0.5, 1.35], u: 10, v: 8 }); });
    for (const [n, s] of [['armL', 1], ['armR', -1]]) mk(n, p => {                    // 肩膀為原點
      p.tube([[0, 0, 0], [s * 0.055, -0.03, -0.15], [s * 0.03, -0.12, -0.21]], 0.046, top).ball(s * 0.022, -0.155, -0.215, 0.05, skin, { u: 12, v: 8 });
    });
    for (const n of ['legL', 'legR']) mk(n, p => p.tube([[0, 0, 0.02], [0, 0, -0.26]], 0.07, legs).ball(0, -0.035, -0.31, 0.08, '#fdfdfb', { s: [1, 1.4, 0.7] }));
    for (const n of ['sitL', 'sitR']) mk(n, p => p.tube([[0, 0.02, 0.02], [0, -0.25, 0.02], [0, -0.27, -0.24]], 0.07, legs).ball(0, -0.31, -0.31, 0.078, '#fdfdfb', { s: [1, 1.35, 0.7] }));
    mk('cane', p => p.tube([[0, 0, -0.42], [0, 0, 0.06], [0, 0.03, 0.12], [0, 0.09, 0.1]], 0.02, '#c98645'));
    return parts;
  }

  // ── 房屋外殼 ──
  function floor(w, d, mat, look) {
    const p = new Part(), n = Math.round(d / 0.5), k = d / n;
    if (mat === 'tile') {
      const a = Math.round(w / 0.9), b = Math.round(d / 0.9);
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) p.box(i * w / a + 0.006, j * d / b + 0.006, -0.03, w / a - 0.012, d / b - 0.012, 0.03, ['#e9edf3', '#dfe5ee', '#f3f6fa'][(i * 2 + j) % 3], { r: 0.008, seg: 1, rough: 0.28 });
      return p;
    }
    for (let i = 0; i < n; i++) {                                 // 錯縫鋪的木地板
      const cuts = [0];
      for (let x = 0.9 + (i * 1.37) % 1.5; x < w - 0.5; x += 2.0 + (i * 0.83) % 0.7) cuts.push(x);
      cuts.push(w);
      for (let j = 0; j < cuts.length - 1; j++) p.box(cuts[j] + 0.004, i * k + 0.004, -0.03, cuts[j + 1] - cuts[j] - 0.008, k - 0.008, 0.03, look.floor[(i * 2 + j) % 3], { r: 0.008, seg: 1 });
    }
    if (mat === 'zoned') {
      const ey = Math.max(1.8, d - 1.55), ew = Math.min(2.1, w * 0.4), ed = Math.min(1.5, d - ey - 0.05);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.box(0.05 + i * ew / 4 + 0.005, ey + j * ed / 3 + 0.005, 0, ew / 4 - 0.01, ed / 3 - 0.01, 0.014, (i + j) % 2 ? '#dbe6f3' : '#b8cbe2', { r: 0.005, seg: 1, rough: 0.3 });
      const gx = Math.min(4.2, Math.max(1.8, w - 2.9)), gw = Math.min(2.7, w - gx - 0.15);
      if (gw > 0.6) p.box(gx, 0.22, 0, gw, Math.min(1.75, d * 0.38), 0.02, '#4a48b8', { r: 0.01 }).box(gx + 0.08, 0.3, 0.004, gw - 0.16, Math.min(1.75, d * 0.38) - 0.16, 0.02, '#6a68dc', { r: 0.01 });
    }
    return p;
  }
  function slab(w, d, look, balcony) {
    const p = new Part();
    p.box(-0.3, -0.3, -0.46, w + 0.44, d + 0.44, 0.44, look.slab, { r: 0.13, seg: 4 });
    if (balcony) {                                                // 前緣外推的陽台
      const bw = Math.min(3.4, w - 0.8), x = w - bw - 0.5, y = d + 0.14;
      p.box(x - 0.08, y - 0.1, -0.46, bw + 0.16, 1.1, 0.4, look.slab, { r: 0.1 });
      for (let i = 0; i < 6; i++) p.box(x + 0.02, y + 0.04 + i * 0.148, -0.08, bw - 0.04, 0.138, 0.03, i % 2 ? '#d9a066' : '#cf945a', { r: 0.01, seg: 1 });
      for (const [a, b, c, e] of [[x, y + 0.9, bw, 0.05], [x, y + 0.02, 0.05, 0.9], [x + bw - 0.05, y + 0.02, 0.05, 0.9]]) p.box(a, b, 0.62, c, e, 0.05, '#ffffff', { r: 0.02 }).box(a + 0.01, b + 0.015, -0.05, Math.max(0.02, c - 0.02), Math.max(0.02, e - 0.03), 0.67, '#cdefff', { r: 0.004, seg: 1, glass: true, rough: 0.1 });
      plant(p, x + 0.3, y + 0.62, -0.05, 0.8, C.orange); plant(p, x + bw - 0.3, y + 0.62, -0.05, 0.7, C.yellow);
    }
    return p;
  }
  // 兩條鋁軌：上下唇夾著深色溝槽
  function rail(p, x0, x1, z, glow) {
    p.box(x0, 0, z, x1 - x0, 0.05, 0.14, '#dfe6eb', { r: 0.01, seg: 1, rough: 0.35 }).box(x0, 0.004, z + 0.05, x1 - x0, 0.05, 0.036, glow ? '#54c7ff' : '#77858f', { r: 0.006, seg: 1, rough: 0.35, glow: glow ? 1.4 : 0 });
  }
  // 一面牆：沿 x 方向長 len，室內在 +y。holes：[起, 迄, 下, 上]
  function wall(len, h, look, { holes = [], mat = 'warm', shade = false, tMin = -0.18, rails = [], glow = false } = {}) {
    const p = new Part(), T = 0.18, col = shade ? look.wall2 : look.wall;
    const seg = (a, b, z0, z1) => { if (b - a > 0.01 && z1 - z0 > 0.01) p.box(a, -T, z0, b - a, T, z1 - z0, col, { r: 0 }); };
    let x = tMin;
    for (const [a, b, z0, z1] of [...holes].sort((m, n) => m[0] - n[0])) { seg(x, a, 0, h); seg(a, b, 0, z0); seg(a, b, z1, h); x = b; }
    seg(x, len, 0, h);
    p.box(tMin - 0.05, -T - 0.03, h, len - tMin + 0.09, T + 0.07, 0.075, look.cap, { r: 0.03 });
    let s = 0;
    for (const [a, b, z0] of [...holes, [len, len, 0]]) if (z0 < 0.2) { if (a - 0.06 > s) p.box(s, 0, 0, a - 0.06 - s, 0.035, 0.13, look.base, { r: 0.012 }); s = b + 0.06; }
    if (h > 1 && !shade) {
      const free = (a, b, z0, z1) => !holes.some(q => a < q[1] + 0.1 && b > q[0] - 0.1 && z0 < q[3] + 0.1 && z1 > q[2] - 0.1);
      if (mat === 'stone') for (let j = 0; j < 7; j++) for (let i = 0; i * 0.62 < len; i++) {
        const a = Math.max(0.02, i * 0.62 - (j % 2) * 0.31), b = Math.min(len - 0.02, i * 0.62 - (j % 2) * 0.31 + 0.6), z = 0.16 + j * 0.35;
        if (b - a > 0.1 && free(a, b, z, z + 0.33)) p.box(a, 0, z, b - a, 0.03 + 0.012 * ((i * 3 + j) % 3), 0.335, ['#f1ece2', '#e4ddcf', '#d9d2c4'][(i + j * 2) % 3], { r: 0.022, seg: 1 });
      }
      if (mat === 'acoustic') for (let j = 0; j < 4; j++) for (let i = 0; 0.45 + i * 0.52 < len - 0.3; i++) {
        const cx = 0.45 + i * 0.52, z = 1.32 + j * 0.36 - (i % 2) * 0.18;
        if (z > 1.2 && z < h - 0.2 && free(cx - 0.2, cx + 0.2, z - 0.2, z + 0.2)) p.cyl(cx, 0, z, 0.2, 0.06, [look.body2, '#4b4f8f', C.yellow, '#6f73c9'][(i + j * 2) % 4], { axis: 'Y', n: 6, bev: 0.02 });
      }
    }
    for (const [a, b, z] of rails) rail(p, a, b, z, glow);
    return p;
  }
  function windowFrame(w, h, f = '#ffffff') {                     // 室內在 +y，左下角在原點
    const p = new Part();
    for (const x of [-0.05, w / 2 - 0.03, w - 0.02]) p.box(x, -0.14, -0.05, 0.07, 0.17, h + 0.1, f, { r: 0.016 });
    for (const z of [-0.05, h - 0.02]) p.box(-0.06, -0.145, z, w + 0.12, 0.18, 0.07, f, { r: 0.016 });
    p.box(-0.12, -0.05, -0.11, w + 0.24, 0.2, 0.06, f, { r: 0.02 });
    return p;
  }
  function sky(w, h, period) {
    const p = new Part(), c = { day: ['#8fd4ff', 0.42], dusk: ['#ffb95c', 0.5], night: ['#2b2f78', 0.6] }[period];
    p.box(0, -0.16, 0, w, 0.02, h, c[0], { r: 0, glow: c[1] });
    if (period === 'night') {
      p.ball(w * 0.72, -0.135, h * 0.72, 0.15, '#fff1c2', { s: [1, 0.06, 1], glow: 2 });
      [[0.14, 0.8], [0.24, 0.42], [0.42, 0.7], [0.86, 0.3], [0.58, 0.28], [0.12, 0.18]].forEach(([u, v]) => p.ball(w * u, -0.135, h * v, 0.02, '#ffffff', { s: [1, 0.3, 1], glow: 3, u: 8, v: 6 }));
    } else [[0.24, 0.7, 0.11], [0.33, 0.74, 0.15], [0.43, 0.7, 0.1], [0.68, 0.38, 0.08], [0.76, 0.41, 0.11], [0.84, 0.38, 0.075]].forEach(([u, v, r]) => p.ball(w * u, -0.138, h * v, r, '#ffffff', { s: [1, 0.06, 0.8], glow: 1.2 }));
    return p;
  }
  function blinds(w, h, open) {                                   // open 0–1：百葉由上往下放
    const p = new Part(), n = Math.round(9 * (1 - open));
    p.box(-0.02, 0.0, h - 0.03, w + 0.04, 0.06, 0.07, '#ffffff', { r: 0.02 });
    for (let i = 0; i < n; i++) p.box(0.02, 0.01, h - 0.12 - i * (h - 0.06) / 9, w - 0.04, 0.035, 0.085, '#fffaf0', { r: 0.008, seg: 1, rot: [24, 0, 0] });
    return p;
  }
  function doorLeaf(w, h, c) {
    const p = new Part(), f = '#ffffff';
    p.box(0, -0.13, 0, w, 0.08, h, c, { r: 0.02 });
    for (const z of [0.18, 1.06]) p.box(0.12, -0.07, z, w - 0.24, 0.04, z < 1 ? 0.76 : h - 1.24, c, { r: 0.018 });
    p.ball(0.12, -0.02, 1.0, 0.045, '#fff6e0', { rough: 0.3 });
    for (const x of [-0.065, w - 0.015]) p.box(x, -0.12, 0, 0.08, 0.16, h + 0.05, f, { r: 0.016 });
    p.box(-0.075, -0.12, h, w + 0.15, 0.17, 0.09, f, { r: 0.018 });
    return p;
  }
  // 可移動的隔間牆（沿 x，厚度中心在 y = t/2）
  function partition(g, look, cfg) {
    const p = new Part(), t = g.wallThick, col = cfg.type === 'solid' ? look.wall : look.wall2, low = g.wallH < 1;
    const piece = (a, l) => {
      if (l < 0.02) return;
      p.box(a, 0, 0, l, t, g.wallH, col, { r: 0.012, seg: 1 }).box(a - 0.01, -0.015, 0, l + 0.02, t + 0.03, Math.min(0.1, g.wallH), look.base, { r: 0.012 });
      if (!low) p.box(a - 0.02, -0.025, g.wallH, l + 0.04, t + 0.05, 0.06, look.cap, { r: 0.022 });
    };
    if (cfg.type === 'solid') { piece(0, g.totalLen); return p; }
    piece(0, g.doorOffset); piece(g.doorOffset + g.doorW, g.totalLen - g.doorOffset - g.doorW);
    if (low) return p;
    const a = g.doorOffset, w = g.doorW, H = g.doorH, f = '#ffffff';
    if (cfg.doorStyle === 'open-arch') {
      p.box(a, 0, H, w, t, g.wallH - H, col, { r: 0.004, seg: 1 });
      for (const s of [0, 1]) for (let i = 0; i < 4; i++) p.box(s ? a + w - 0.05 - i * 0.05 : a + i * 0.05, 0.004, H - 0.2 + i * 0.05, 0.05, t - 0.008, 0.2 - i * 0.05, col, { r: 0.004, seg: 1 });
    } else {
      p.box(a, 0, H, w, t, g.wallH - H, col, { r: 0.004, seg: 1 });
      for (const x of [a - 0.03, a + w - 0.04]) p.box(x, -0.03, 0, 0.07, t + 0.06, H, f, { r: 0.016 });
      p.box(a - 0.04, -0.03, H - 0.03, w + 0.08, t + 0.06, 0.08, f, { r: 0.016 });
    }
    p.box(a - 0.02, -0.025, g.wallH, w + 0.04, t + 0.05, 0.06, look.cap, { r: 0.022 });
    return p;
  }
  function partitionDoor(w, h, style) {                            // 門扇本身，鉸鏈在 x = 0
    const p = new Part();
    if (style === 'glass-sliding') {
      p.box(0, -0.02, 0.03, w, 0.04, 0.07, C.wood2, { r: 0.012 }).box(0, -0.02, h - 0.1, w, 0.04, 0.07, C.wood2, { r: 0.012 }).box(0, -0.02, 0.03, 0.06, 0.04, h - 0.06, C.wood2, { r: 0.012 }).box(w - 0.06, -0.02, 0.03, 0.06, 0.04, h - 0.06, C.wood2, { r: 0.012 }).box(0.03, -0.02, h * 0.42, w - 0.06, 0.04, 0.05, C.wood2, { r: 0.012 });
      p.box(0.04, -0.006, 0.08, w - 0.08, 0.012, h - 0.16, '#cdefff', { r: 0.002, seg: 1, glass: true, rough: 0.1 }).box(w - 0.045, -0.05, 0.85, 0.025, 0.1, 0.3, '#ffffff', { r: 0.01 });
    } else {
      p.box(0, -0.025, 0.02, w, 0.05, h - 0.04, C.wood2, { r: 0.018 });
      for (const z of [0.16, 1.02]) p.box(0.1, -0.036, z, w - 0.2, 0.072, z < 1 ? 0.74 : h - 1.2, C.wood3, { r: 0.016 });
      p.ball(w - 0.1, -0.06, 0.95, 0.036, C.yellow, { u: 12, v: 8 }).ball(w - 0.1, 0.06, 0.95, 0.036, C.yellow, { u: 12, v: 8 });
    }
    return p;
  }
  function pillar(w, d, h, look) {
    const p = new Part();
    return p.box(0, 0, 0, w, d, h, look.wall2, { r: 0.03 }).box(-0.02, -0.02, 0, w + 0.04, d + 0.04, 0.12, look.base, { r: 0.015 }).box(-0.03, -0.03, h, w + 0.06, d + 0.06, 0.06, look.cap, { r: 0.025 });
  }
  function rug(w, d, look) {
    const p = new Part(), r = Math.min(w, d) / 2, [a, b] = look.rug;
    return p.at(w / 2, d / 2, 0, 0, 1, q => { q.cyl(0, 0, 0, r, 0.024, a, { n: 56 }).cyl(0, 0, 0.008, r * 0.82, 0.021, b, { n: 56 }).cyl(0, 0, 0.012, r * 0.55, 0.021, a, { n: 56 }); });
  }
  const outlet = () => new Part().box(-0.07, 0, -0.05, 0.14, 0.02, 0.1, '#ffffff', { r: 0.01 }).box(-0.035, 0.016, -0.02, 0.014, 0.008, 0.04, C.ink, { r: 0.002, seg: 1 }).box(0.02, 0.016, -0.02, 0.014, 0.008, 0.04, C.ink, { r: 0.002, seg: 1 });
  function xrayPipes(len) {                                        // 透視模式：骨架、供電與給排水
    const p = new Part();
    for (let x = 0.4; x < len; x += 1.2) p.box(x, -0.14, 0.05, 0.08, 0.08, 2.5, '#9fb4cc', { r: 0.01, seg: 1 });
    p.tube([[0.2, -0.08, 0.42], [len - 0.2, -0.08, 0.42]], 0.03, C.sky, { glow: 1 }).tube([[0.2, -0.08, 0.58], [len - 0.2, -0.08, 0.58]], 0.03, C.orange, { glow: 1 }).tube([[0.2, -0.08, 1.24], [len - 0.2, -0.08, 1.24]], 0.02, C.yellow, { glow: 1.6 });
    return p;
  }

  return { M, LOOK, C, person, catShape, floor, slab, wall, windowFrame, sky, blinds, doorLeaf, partition, partitionDoor, pillar, rug, outlet, xrayPipes, Part };
})();
