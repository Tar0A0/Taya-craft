// ═══ TAYACRAFT 立體房間：每件家具的互動演出（room3d-acts.js）═══
// ACTS 的代號與 item-actions.js 相同。座標以家具自己的左後角為原點：x 向右、y 朝向觀看者、z 向上（公尺）。
//   at    住戶站或坐的位置 [x, y, z, 面向角度, 姿勢]；沒寫就用走到的位置，面向家具
//   side  站在物品側面，讓鏡頭看得到臉和手上的動作；旁邊沒空位時退回正面
//   prop  手上的道具 [名稱, 位置]：R 右手、L 左手、B 雙手之間、H 頭上
//   parts 只在互動時出現的零件；go 每一格更新零件與姿勢；fx 飄出的小圖案
const Acts3D = (() => {
  const { Part } = Kit3D;
  const { catShape } = Models3D;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;
  const K = { red: '#f0524d', orange: '#ff7a4d', yellow: '#ffc53d', green: '#2f9e6e', lime: '#8fd14f', blue: '#2f7de1', sky: '#6fc6f2', pink: '#ff8fb0', white: '#fdfdfb', cream: '#fff3dc', wood: '#e9a55d', wood2: '#c98b5e', ink: '#2b3245', steel: '#c6d2db', violet: '#8b63d9' };
  const clamp = v => Math.max(0, Math.min(1, v));
  const ramp = (q, a, b) => { const t = clamp((q - a) / (b - a)); return t * t * (3 - 2 * t); };     // q 從 a 到 b 時由 0 緩升到 1
  const beat = (t, hz) => 0.5 + 0.5 * sin(t * hz * 2 * PI);

  // ── 道具：以手掌為原點，+x 是住戶的正前方 ──
  const PROPS = {
    book: p => { for (const s of [-1, 1]) p.box(-0.01, s > 0 ? 0 : -0.15, 0, 0.21, 0.15, 0.024, K.red, { r: 0.008, rot: [s * 16, -28, 0] }).box(0, s > 0 ? 0.004 : -0.142, 0.022, 0.19, 0.138, 0.012, '#fffdf4', { r: 0.004, seg: 1, rot: [s * 16, -28, 0] }); },
    remote: p => p.box(-0.02, -0.024, -0.01, 0.16, 0.048, 0.028, K.ink, { r: 0.012 }).ball(0.09, 0, 0.018, 0.012, K.red, { u: 8, v: 6 }),
    knife: p => p.box(-0.03, -0.014, -0.012, 0.09, 0.028, 0.03, K.ink, { r: 0.01 }).box(0.055, -0.004, -0.03, 0.15, 0.008, 0.055, '#eef4f8', { r: 0.003, seg: 1, rough: 0.25 }),
    ladle: p => p.tube([[0, 0, 0.12], [0.03, 0, -0.2]], 0.011, K.wood2).lathe(0.05, 0, -0.26, [[0.02, 0], [0.052, 0.03], [0.056, 0.05]], K.wood2),
    can: p => p.cyl(0.08, 0, -0.1, 0.085, 0.15, K.sky, { r2: 0.07 }).tube([[0.14, 0, -0.06], [0.28, 0, 0.05]], 0.016, K.sky).cyl(0.27, 0, 0.03, 0.03, 0.025, K.blue, { n: 12 }).tube([[0.02, 0, 0.05], [0.0, 0, 0.12], [0.1, 0, 0.12], [0.14, 0, 0.05]], 0.012, K.blue),
    phone: p => p.box(0, -0.045, -0.05, 0.016, 0.09, 0.17, K.ink, { r: 0.008, rot: [0, -20, 0] }).box(-0.006, -0.038, -0.035, 0.008, 0.076, 0.14, '#9fe3ff', { r: 0.003, seg: 1, glow: 1.4, rot: [0, -20, 0] }),
    camera: p => p.box(0.02, -0.075, -0.03, 0.07, 0.15, 0.1, K.ink, { r: 0.018 }).cyl(0.085, 0, 0.018, 0.038, 0.05, K.steel, { axis: 'X', n: 18 }).box(0.03, -0.055, 0.065, 0.04, 0.045, 0.022, K.red, { r: 0.008 }),
    figure: p => p.lathe(0.02, 0, 0, [[0.06, 0], [0.065, 0.02], [0.045, 0.14], [0.02, 0.16]], K.blue, { n: 14 }).ball(0.02, 0, 0.21, 0.062, '#f6c9a4', { u: 14, v: 10 }).ball(0.012, 0, 0.23, 0.066, K.red, { s: [0.95, 1, 0.8], u: 14, v: 10 }).tri([-0.03, -0.06, 0.14], [-0.03, 0.06, 0.14], [-0.12, 0, 0.0], K.yellow),
    pad: p => { p.box(-0.03, -0.09, -0.015, 0.09, 0.18, 0.04, '#3a4157', { r: 0.018 }); for (const s of [-1, 1]) p.ball(-0.02, s * 0.09, -0.02, 0.04, '#3a4157', { s: [1.3, 1, 0.8], u: 12, v: 8 }).ball(0.03, s * 0.055, 0.03, 0.014, s > 0 ? K.sky : K.red, { u: 8, v: 6, glow: 0.6 }); },
    chopsticks: p => { for (const s of [-1, 1]) p.tube([[-0.03, s * 0.006, 0.05], [0.13, s * 0.012, -0.07]], 0.007, K.red, { n: 6 }); p.ball(0.135, 0, -0.075, 0.026, K.cream, { u: 10, v: 8 }); },
    bowl: p => p.lathe(0.05, 0, -0.03, [[0.035, 0], [0.075, 0.045], [0.08, 0.07], [0.07, 0.065]], K.sky).ball(0.05, 0, 0.035, 0.066, '#ffffff', { s: [1, 1, 0.5], u: 14, v: 8 }),
    pencil: p => p.tube([[-0.02, 0, 0.09], [0.05, 0, -0.06]], 0.011, K.yellow, { n: 7 }).ball(0.053, 0, -0.066, 0.01, K.ink, { u: 7, v: 5 }),
    diary: p => p.box(-0.02, -0.09, 0, 0.17, 0.18, 0.03, K.violet, { r: 0.01 }).box(-0.01, -0.08, 0.028, 0.15, 0.16, 0.01, '#fffdf4', { r: 0.004, seg: 1 }),
    needles: p => { for (const s of [-1, 1]) p.tube([[-0.02, s * 0.09, 0.09], [0.05, s * -0.03, -0.01]], 0.007, K.wood, { n: 6 }).ball(-0.02, s * 0.09, 0.09, 0.015, K.red, { u: 8, v: 6 }); },
    popcorn: p => { p.lathe(0, 0, -0.08, [[0.055, 0], [0.085, 0.15]], K.red, { n: 18 }); for (let i = 0; i < 9; i++) p.ball(0.05 * cos(i * 2.4), 0.05 * sin(i * 2.4), 0.08 + (i % 3) * 0.018, 0.028, i % 2 ? '#fff6d8' : '#ffe39a', { u: 8, v: 6 }); },
    pan: p => p.cyl(0.25, 0, -0.01, 0.13, 0.035, K.ink, { r2: 0.145, n: 24 }).tube([[-0.03, 0, 0.01], [0.13, 0, 0.01]], 0.015, K.wood2),
    pudding: p => p.cyl(0.04, 0, -0.03, 0.075, 0.012, '#ffffff', { n: 20 }).lathe(0.04, 0, -0.02, [[0.055, 0], [0.042, 0.06]], '#ffd76a', { n: 18 }).cyl(0.04, 0, 0.038, 0.043, 0.014, '#a8602c', { n: 18 }),
    mug: p => p.cyl(0.04, 0, -0.05, 0.045, 0.09, '#ffffff', { n: 18 }).ring(0.04, 0.055, -0.005, 0.026, 0.009, '#ffffff', { rot: [0, 90, 0], n: 14, k: 6 }).cyl(0.04, 0, 0.036, 0.038, 0.006, '#c98b5e', { n: 18 }),
    fries: p => { p.box(0, -0.05, -0.06, 0.05, 0.1, 0.11, K.red, { r: 0.012 }); for (let i = 0; i < 6; i++) p.box(0.012 + (i % 2) * 0.016, -0.042 + i * 0.014, 0.02, 0.013, 0.013, 0.1 + (i % 3) * 0.02, '#ffd25a', { r: 0.004, seg: 1, rot: [(i - 2.5) * 4, 0, 0] }); },
    nozzle: p => p.box(-0.02, -0.02, -0.02, 0.1, 0.04, 0.045, K.white, { r: 0.018 }).box(0.075, -0.055, -0.03, 0.03, 0.11, 0.06, K.sky, { r: 0.014 }),
    wand: p => p.tube([[-0.02, 0, 0], [0.34, 0, 0.18]], 0.009, K.wood2, { n: 7 }).tube([[0.34, 0, 0.18], [0.37, 0, 0.0]], 0.004, K.ink, { n: 5 }).ball(0.37, 0, -0.03, 0.035, K.pink, { s: [0.7, 0.7, 1.5], u: 10, v: 8 }).ball(0.385, 0.02, -0.06, 0.022, K.yellow, { u: 8, v: 6 }),
    jar: p => p.cyl(0.03, 0, -0.04, 0.042, 0.08, K.orange, { n: 16 }).cyl(0.03, 0, 0.04, 0.044, 0.02, '#ffffff', { n: 16 }),
    torch: p => p.tube([[-0.02, 0, -0.08], [0.0, 0, 0.05]], 0.024, K.ink).lathe(0.004, 0, 0.05, [[0.026, 0], [0.045, 0.05]], K.yellow, { n: 16 }).ball(0.004, 0, 0.1, 0.038, '#fff7d0', { s: [1, 1, 0.4], glow: 2.4, u: 12, v: 8 }),
    whistle: p => p.box(0, -0.015, -0.01, 0.07, 0.03, 0.028, K.yellow, { r: 0.012 }).ball(0.012, 0, 0.0, 0.026, K.yellow, { u: 10, v: 8 }),
    box: p => p.box(-0.02, -0.13, -0.09, 0.2, 0.26, 0.18, '#d9a066', { r: 0.014 }).box(-0.022, -0.02, -0.092, 0.204, 0.04, 0.186, '#f3d9a8', { r: 0.006, seg: 1 }),
    laptop: p => p.box(0, -0.14, 0, 0.2, 0.28, 0.018, '#dbe3ea', { r: 0.008 }).box(0.19, -0.14, 0.005, 0.016, 0.28, 0.2, '#dbe3ea', { r: 0.008, rot: [0, 14, 0] }).box(0.182, -0.125, 0.025, 0.008, 0.25, 0.165, '#9fe3ff', { r: 0.003, seg: 1, glow: 1.2, rot: [0, 14, 0] }),
    noodles: p => { p.lathe(0.03, 0, -0.06, [[0.04, 0], [0.065, 0.11]], K.red, { n: 18 }).cyl(0.03, 0, 0.045, 0.06, 0.008, '#ffe39a', { n: 18 }); },
    towel: p => p.box(-0.04, -0.12, -0.02, 0.12, 0.24, 0.05, K.sky, { r: 0.022 }).box(-0.03, -0.12, -0.12, 0.05, 0.24, 0.13, K.sky, { r: 0.02 }),
    // 頭上：以頭部中心為原點
    headset: p => { p.ring(0, 0, 0.17, 0.27, 0.02, K.red, { rot: [0, 90, 0], n: 32 }); for (const s of [-1, 1]) p.ball(0, s * 0.265, 0.13, 0.075, K.ink, { s: [1, 0.55, 1], u: 14, v: 10 }); p.tube([[0.02, 0.29, 0.1], [0.2, 0.2, 0.02]], 0.01, K.ink, { n: 6 }).ball(0.21, 0.19, 0.02, 0.022, K.ink, { u: 8, v: 6 }); },
    foam: p => { [[0, 0, 0.42, 0.12], [0.08, 0.09, 0.37, 0.09], [-0.09, 0.07, 0.38, 0.1], [0.06, -0.1, 0.38, 0.09], [-0.06, -0.1, 0.36, 0.1], [0.02, 0.02, 0.5, 0.07]].forEach(([x, y, z, r]) => p.ball(x, y, z, r, '#ffffff', { u: 14, v: 10, rough: 0.3 })); },
    nightcap: p => p.lathe(-0.02, 0, 0.3, [[0.2, 0], [0.19, 0.06], [0.05, 0.24], [0.01, 0.27]], K.blue, { n: 20 }).ball(-0.04, 0, 0.58, 0.05, '#ffffff', { u: 10, v: 8 })
  };

  // 兩手捧著東西的基本手勢
  const hold = (o, up = 0.85, inn = 0.42) => { o.L = o.R = up; o.Ly = o.Ry = inn; };
  const newPart = fn => { const p = new Part(); fn(p); return p; };

  const ACTS = {
    // ── 四個 TAYA 模組 ──
    work: {
      fx: [{ k: 'page', n: 4, life: 1.5, size: 0.15, from: (w, d) => [w * 0.62, 0.4, 1.3], rise: 0.75, spread: 0.32 }],
      go: ({ o, t, q }) => { o.L = 0.95 + sin(t * 26) * 0.09; o.R = 0.95 + sin(t * 26 + 2) * 0.09; o.Ly = o.Ry = 0.12; o.nod = -0.08; if (q > 0.84) { o.L = o.R = 2.5; o.nod = 0.15; } }
    },
    family: {
      at: (w, d) => [w - Math.min(0.92, w * 0.42) / 2, d + 0.28, 0, -90],
      prop: [['ladle', 'R']],
      parts: (w, d, mk) => {
        mk('pot', p => p.lathe(0, 0, 0, [[0.15, 0], [0.17, 0.03], [0.175, 0.15], [0.16, 0.15]], K.red, { rough: 0.3 }).cyl(0, 0, 0.125, 0.155, 0.012, '#ff9a4d', { n: 26, glow: 0.35 }).ball(0.06, 0.04, 0.14, 0.035, K.cream, { u: 10, v: 8 }).ball(-0.07, 0.02, 0.14, 0.032, K.lime, { u: 10, v: 8 }).ball(0.0, -0.08, 0.14, 0.03, '#fff', { u: 10, v: 8 }).tube([[-0.19, 0, 0.11], [-0.23, 0, 0.11]], 0.02, K.ink).tube([[0.19, 0, 0.11], [0.23, 0, 0.11]], 0.02, K.ink));
      },
      fx: [{ k: 'puff', n: 6, life: 1.7, size: 0.32, from: (w, d) => [w - Math.min(0.92, w * 0.42) / 2, d - 0.34, 1.12], rise: 0.75, spread: 0.12 }],
      go: ({ o, t, w, d, set }) => { set('pot', w - Math.min(0.92, w * 0.42) / 2, d - 0.34, 0.93); o.R = 1.15 + sin(t * 6) * 0.14; o.Ry = 0.15 + cos(t * 6) * 0.35; o.L = 0.5; o.nod = -0.1; }
    },
    storage: {
      at: (w, d) => [w * 0.4, Math.min(0.6, d) + 0.42, 0, -90],
      prop: [['box', 'B']],
      parts: (w, d, mk) => mk('door', p => p.box(0, 0, 0, 0.42, 0.04, 0.6, K.yellow, { r: 0.02 }).ball(0.36, 0.05, 0.3, 0.022, '#fff', { u: 8, v: 6 })),
      fx: [{ k: 'star', n: 5, life: 0.9, size: 0.17, from: (w, d) => [w * 0.4, d - 0.05, 1.4], rise: 0.35, spread: 0.45, when: [0.62, 1], col: K.yellow }],
      go: ({ o, q, t, set, D = 0.6 }) => { const m = set('door', 0.02, D + 0.02, 0.95); m.rotation.y = ramp(q, 0.05, 0.25) * 1.9 * (1 - ramp(q, 0.7, 0.9)); const up = ramp(q, 0.25, 0.55); hold(o, 0.75 + up * 0.85, 0.3); o.hold = q < 0.66; o.reach = up * 0.22; if (q > 0.72) { o.L = 0.9 + sin(t * 14) * 0.3; o.R = 0.9 - sin(t * 14) * 0.3; o.Ly = o.Ry = 0.6; } }
    },
    safe: {
      at: (w, d) => [0.62, d * 0.55, 0, 90],
      parts: (w, d, mk) => { for (let i = 0; i < 5; i++) mk('step' + i, p => p.cyl(0, 0, 0, 0.09, 0.012, '#ffe07a', { glow: 1.8, n: 20 })); },
      go: ({ o, t, q, d, set }) => { for (let i = 0; i < 5; i++) set('step' + i, 0.9, 0.1 + i * (d - 0.2) / 4, 0.035).scale.setScalar(0.35 + 0.65 * ramp(q, i * 0.13, i * 0.13 + 0.12)); const low = 1 - ramp(q, 0.05, 0.4) + ramp(q, 0.45, 0.58) * (1 - ramp(q, 0.62, 0.85)); o.squat = low * 0.16; o.R = 0.25; o.Ry = -0.9; o.L = 1.05; o.Ly = -0.25; }
    },

    // ── 基礎家具 ──
    shower: {
      at: (w, d) => [w * 0.44, d * 0.52, 0.12, 55],
      prop: [['foam', 'H']],
      parts: (w, d, mk) => mk('curtain', p => { const n = 11; for (let i = 0; i < n; i++) p.box(0.06 + i * (w - 0.12) / n, d - 0.06 + (i % 2) * 0.03, 0.14, (w - 0.12) / n + 0.01, 0.03, 0.98, i % 2 ? '#ffffff' : K.sky, { r: 0.012, seg: 1 }); p.tube([[0.04, d - 0.03, 1.14], [w - 0.04, d - 0.03, 1.14]], 0.014, K.steel); }),
      fx: [{ k: 'drop', n: 14, life: 0.55, size: 0.07, from: (w, d) => [0.45, d * 0.5, 1.84], rise: -0.75, spread: 0.24, solid: true, col: '#7fd0ff' }, { k: 'puff', n: 5, life: 1.9, size: 0.42, from: (w, d) => [w * 0.5, d * 0.6, 1.35], rise: 0.8, spread: 0.4 }, { k: 'bubble', n: 5, life: 1.6, size: 0.14, from: 'head', rise: 0.55, spread: 0.3 }],
      go: ({ o, t, set }) => { set('curtain', 0, 0, 0); o.L = 2.55 + sin(t * 15) * 0.12; o.R = 2.55 - sin(t * 15) * 0.12; o.Ly = o.Ry = 0.55; o.shut = true; o.look = sin(t * 3) * 0.2; }
    },
    sofa: { prop: [['book', 'B']], go: ({ o, t, q }) => { hold(o, 0.95, 0.38); o.nod = -0.16; o.look = sin(t * 1.6) * 0.14; if ((q > 0.38 && q < 0.46) || (q > 0.74 && q < 0.82)) o.R = 1.35; } },
    tv: {
      at: (w, d) => [w + 0.85, d * 0.5, 0, 180, 'floor'],
      prop: [['remote', 'R']],
      parts: (w, d, mk) => mk('flash', p => p.box(0, 0, 0, 0.01, d - 0.2, 0.54, '#e8f7ff', { r: 0.003, seg: 1, glow: 1.6 })),
      fx: [{ k: 'wave', n: 3, life: 0.8, size: 0.24, from: (w, d) => [w - 0.1, d * 0.5, 0.95], rise: 0.05, spread: 0.02, out: [0.4, 0], when: [0, 0.3], col: K.sky }],
      go: ({ o, q, t, set }) => { const f = set('flash', 0.272, 0.1, 0.59); f.visible = q < 0.16 && (t * 14 | 0) % 2 === 0; o.R = q < 0.24 ? 1.25 : 0.55; o.L = q > 0.6 ? 1.0 + sin(t * 10) * 0.25 : 0.35; o.look = sin(t * 2) * 0.06; }
    },
    bed: {
      prop: [['nightcap', 'H']],
      parts: (w, d, mk, look) => mk('cover', p => p.box(-0.36, 0, 0, 0.72, d * 0.52, 0.36, look.bed[0], { r: 0.14 }).box(-0.37, -0.12, 0.05, 0.74, 0.22, 0.31, look.bed[1], { r: 0.09 })),
      fx: [{ k: 'z', n: 3, life: 2.2, size: 0.3, from: w => [w * 0.27, 0.35, 1.0], rise: 0.7, spread: 0.1, out: [0.35, 0], col: '#ffffff', top: true }], go: ({ o, w, d, t, set, taken }) => { set('cover', w * (taken ? 0.73 : 0.27), d * 0.46, 0.55).scale.y = 1 + 0.05 * sin(t * 2.2); o.shut = true; }
    },
    cart: {
      side: true, prop: [['knife', 'R']],
      parts: (w, d, mk) => { for (let i = 0; i < 4; i++) mk('slice' + i, p => p.ball(0, 0, 0.03, 0.05, K.red, { s: [0.5, 1, 0.9], u: 14, v: 10 }).ball(0.008, 0, 0.03, 0.046, '#fff6d8', { s: [0.5, 1, 0.88], u: 14, v: 10 })); },
      fx: [{ k: 'drop', n: 4, life: 0.4, size: 0.05, from: () => [0.55, 0.36, 0.9], rise: 0.18, spread: 0.12, solid: true, col: '#ffd2c2' }],
      go: ({ o, t, q, set }) => { for (let i = 0; i < 4; i++) { const m = set('slice' + i, 0.5 + (i % 2) * 0.09, 0.27 + (i >> 1) * 0.13, 0.85); m.visible = q > 0.14 + i * 0.18; } const c = abs(sin(t * 11)); o.R = 0.75 + c * 0.42; o.Ry = 0.2; o.L = 0.85; o.Ly = 0.45; o.nod = -0.18; }
    },
    plant: {
      side: true, prop: [['can', 'R']],
      fx: [{ k: 'drop', n: 9, life: 0.6, size: 0.075, from: 'hand', rise: -0.55, spread: 0.07, out: [0.3, 0], solid: true, when: [0.15, 0.85], col: '#6fc6f2' }, { k: 'leaf', n: 3, life: 1.4, size: 0.16, from: (w, d) => [w / 2, d / 2, 1.3], rise: 0.4, spread: 0.3, when: [0.5, 1] }],
      go: ({ o, q, t, host }) => { const k = ramp(q, 0.06, 0.2) * (1 - ramp(q, 0.85, 0.97)); o.R = 0.75 + k * 0.45; o.tilt = -0.75 * k; o.L = 0.2; host.scale.y = 1 + 0.05 * ramp(q, 0.4, 0.8) * (1 - ramp(q, 0.9, 1)); host.rotation.z = sin(t * 2.4) * 0.02; }
    },

    // ── 電競與科技 ──
    'standing-desk': {
      parts: (w, d, mk) => { for (const [n, x] of [['a', 0.16], ['b', w - 0.16]]) mk(n, p => p.box(-0.032, d / 2 - 0.04, 0, 0.064, 0.08, 0.36, K.blue, { r: 0.014 }).box(-0.045, 0.06, 0, 0.09, d - 0.12, 0.05, K.ink, { r: 0.02 })); },
      fx: [{ k: 'mail', n: 4, life: 1.2, size: 0.18, from: (w, d) => [w / 2, d / 2, 1.35], rise: 0.6, spread: 0.35, when: [0.25, 0.85] }],
      go: ({ o, q, t, w, set, raise }) => { const up = ramp(q, 0.02, 0.22) * (1 - ramp(q, 0.84, 1)); raise(up * 0.24); set('a', 0.16, 0, 0); set('b', w - 0.16, 0, 0); const typing = q > 0.2 && q < 0.84; o.L = 1.02 + (typing ? sin(t * 24) * 0.09 : 0); o.R = 1.02 + (typing ? sin(t * 24 + 2) * 0.09 : 0); }
    },
    'rgb-pc-rig': {
      parts: (w, d, mk) => [K.red, K.yellow, '#3ed0ff', K.violet].forEach((c, i) => mk('bar' + i, p => p.box(0, 0, 0, w * 0.9, 0.012, 0.02, c, { r: 0.005, seg: 1, glow: 2.6 }))),
      fx: [{ k: 'star', n: 9, life: 1, size: 0.2, from: 'head', rise: 0.55, spread: 0.6, when: [0.78, 1], many: [K.yellow, K.pink, '#3ed0ff', K.lime], top: true }],
      go: ({ o, q, t, w, d, set }) => { for (let i = 0; i < 4; i++) { const m = set('bar' + i, w * 0.05, d + 0.004, 0.03 + ((t * 0.5 + i / 4) % 1) * 0.42); m.visible = true; } if (q < 0.78) { o.L = 0.9 + sin(t * 31) * 0.1; o.R = 0.95 + sin(t * 23) * 0.14; o.Ry = sin(t * 9) * 0.3; o.lean = -0.1; o.look = sin(t * 7) * 0.12; } else { o.L = o.R = 2.7; o.hop = abs(sin(t * 9)) * 0.16; } }
    },
    'ergo-chair': { fx: [{ k: 'swirl', n: 3, life: 1.1, size: 0.24, from: 'head', rise: 0.3, spread: 0.3, when: [0.55, 1], top: true, col: K.yellow }], go: ({ o, q, host }) => { const a = ramp(q, 0.05, 0.85) * PI * 6; host.rotation.y -= a; o.spin = a; o.L = o.R = 0.7 + 0.7 * sin(q * PI); o.Ly = o.Ry = -1.0; o.nod = 0.2; } },
    pegboard: {
      at: () => [-0.25, 0.8, 0, -55],
      prop: [['headset', 'H']],
      fx: [{ k: 'talk', n: 3, life: 1.3, size: 0.27, from: 'head', rise: 0.45, spread: 0.35, top: true, many: ['#ffffff', K.sky, K.yellow] }],
      go: ({ o, t, q }) => { if (q < 0.22) { o.L = o.R = 2.35; o.Ly = o.Ry = 0.1; } else { o.R = 0.9 + sin(t * 5) * 0.35; o.Ry = -0.25; o.L = 0.3; o.nod = sin(t * 6) * 0.09; } o.turn = q > 0.22 ? PI * 0.8 : 0; }
    },
    'monitor-bar': {
      parts: (w, d, mk) => mk('cone', p => p.lathe(0, 0, 0, [[w * 0.6, 0], [w * 0.38, 0.4]], '#ffe9a8', { glass: true, n: 24, rough: 0.9 })),
      go: ({ o, q, t, w, d, set }) => { const m = set('cone', w / 2, d / 2 + 0.12, 0.03); m.scale.setScalar(0.75 + 0.3 * beat(t, 0.9)); o.R = 1.5 + sin(t * 5) * 0.06; o.Ry = 0.1 + sin(t * 2.5) * 0.35; o.lean = -0.14; o.L = 0.15; }
    },

    // ── 收藏與娛樂 ──
    'figure-cab': {
      side: true, prop: [['figure', 'B']],
      fx: [{ k: 'spark', n: 5, life: 0.9, size: 0.2, from: (w, d, h) => [w / 2, d + 0.1, h * 0.62], rise: 0.2, spread: 0.4, when: [0.5, 1], col: '#fff2b0' }],
      go: ({ o, q, t }) => { const up = ramp(q, 0.1, 0.45); hold(o, 0.8 + up * 0.55, 0.42); o.hold = q < 0.62; o.look = q > 0.62 ? sin(t * 4) * 0.22 : 0; o.reach = up * 0.1 * (1 - ramp(q, 0.6, 0.7)); if (q > 0.66) { o.back = 0.22 * ramp(q, 0.66, 0.8); o.L = 0.45; o.R = 1.55; o.Ly = 0.6; o.Ry = 0.75; } }
    },
    'vinyl-player': {
      side: true, parts: (w, d, mk) => mk('disc', p => p.cyl(0, 0, 0, 0.172, 0.014, '#1b2036', { rough: 0.25, n: 32 }).cyl(0, 0, 0.012, 0.06, 0.008, K.red).box(0.08, -0.012, 0.0135, 0.07, 0.024, 0.004, '#5a6488', { r: 0.001, seg: 1 }).box(0.015, -0.01, 0.0195, 0.035, 0.02, 0.003, K.yellow, { r: 0.001, seg: 1 })),
      fx: [{ k: 'note', n: 6, life: 1.6, size: 0.24, from: (w, d) => [w * 0.4, d / 2, 0.35], rise: 0.95, spread: 0.45, many: [K.red, K.blue, K.green, K.violet], top: true }],
      go: ({ o, t, w, d, set }) => { set('disc', w * 0.4, d / 2, 0.172).rotation.y = -t * 5; const s = sin(t * 7); o.L = 1.7 + s * 0.8; o.R = 1.7 - s * 0.8; o.Ly = o.Ry = -0.5; o.hop = abs(s) * 0.1; o.spin = t * 2.3; o.sway = s * 0.1; }
    },
    'mahjong-table': {
      side: true, parts: (w, d, mk) => { for (let i = 0; i < 12; i++) mk('m' + i, p => p.box(-0.028, -0.038, 0, 0.056, 0.076, 0.032, i % 3 ? '#fffef6' : '#bfe8d2', { r: 0.008, seg: 1 })); },
      go: ({ o, t, q, w, d, set }) => { const line = ramp(q, 0.62, 0.78); for (let i = 0; i < 12; i++) { const a = i * 2.1 + t * (i % 2 ? 2.6 : -2.1), r = 0.1 + (i % 4) * 0.055, x = w / 2 + cos(a) * r, y = d / 2 + sin(a) * r, X = w / 2 - 0.34 + i * 0.062, Y = d - 0.3; const m = set('m' + i, x + (X - x) * line, y + (Y - y) * line, 0.8); m.rotation.y = a * 2 * (1 - line); m.rotation.x = 0; } if (q < 0.62) { o.L = 0.85 + sin(t * 8) * 0.12; o.R = 0.85 + cos(t * 8) * 0.12; o.Ly = 0.2 + cos(t * 8) * 0.45; o.Ry = 0.2 - sin(t * 8) * 0.45; } else { hold(o, 0.95, 0.15); if (q > 0.84) { o.R = 2.4; o.hop = abs(sin(t * 10)) * 0.08; } } o.nod = -0.12; },
      fx: [{ k: 'star', n: 6, life: 0.8, size: 0.18, from: 'head', rise: 0.4, spread: 0.45, when: [0.84, 1], col: K.yellow, top: true }]
    },
    beanbag: { prop: [['phone', 'B']], fx: [{ k: 'heart', n: 5, life: 1.3, size: 0.17, from: 'hand', rise: 0.7, spread: 0.25, col: '#ff5f7e', top: true }], go: ({ o, t }) => { hold(o, 1.05, 0.5); o.R += sin(t * 5) > 0.75 ? 0.14 : 0; o.nod = -0.06; o.lean = 0.22; } },
    'coffee-table': {
      at: (w, d) => [w / 2, -0.34, 0, 90, 'floor'],
      prop: [['pad', 'B']],
      fx: [{ k: 'tri', n: 2, life: 1.1, size: 0.2, from: 'head', rise: 0.5, spread: 0.42, col: '#2fc796', top: true }, { k: 'circ', n: 2, life: 1.3, size: 0.2, from: 'head', rise: 0.45, spread: 0.5, col: '#ff5f5f', top: true }, { k: 'cross', n: 2, life: 1.2, size: 0.2, from: 'head', rise: 0.55, spread: 0.38, col: '#5b8cff', top: true }],
      go: ({ o, t, q }) => { hold(o, 0.85 + sin(t * 17) * 0.05, 0.46); o.sway = sin(t * 3.4) * 0.2; o.look = -o.sway; if (q > 0.86) { o.L = o.R = 2.5; o.sway = 0; } }
    },
    armchair: {
      prop: [['needles', 'B']],
      parts: (w, d, mk) => { mk('yarn', p => p.ball(0, 0, 0, 0.1, K.pink).ring(0, 0, 0, 0.1, 0.008, '#e86f95', { rot: [30, 20, 0], n: 22, k: 6 }).ring(0, 0, 0, 0.1, 0.008, '#ffb3cb', { rot: [80, 40, 0], n: 22, k: 6 })); mk('scarf', p => { for (let i = 0; i < 6; i++) p.box(-0.09, -0.02, -0.06 * (i + 1), 0.18, 0.035, 0.062, i % 2 ? '#ffffff' : K.pink, { r: 0.012, seg: 1 }); }); },
      go: ({ o, t, q, w, d, set, s }) => { o.L = 0.95 + sin(t * 9) * 0.12; o.R = 0.95 - sin(t * 9) * 0.12; o.Ly = o.Ry = 0.5; o.nod = -0.18; const r = set('yarn', w / 2 + 0.32 + sin(t * 1.3) * 0.16, d + 0.3, 0.12); r.rotation.z = -sin(t * 1.3) * 2; const f = set('scarf', w / 2, 0.83, 0.93); f.scale.y = 0.35 + ramp(q, 0, 0.95) * 0.75; }
    },
    'dining-table': {
      prop: [['chopsticks', 'R'], ['bowl', 'L']],
      parts: (w, d, mk) => mk('soup', p => p.lathe(0, 0, 0, [[0.09, 0], [0.15, 0.07], [0.155, 0.1], [0.14, 0.09]], '#ffffff').cyl(0, 0, 0.075, 0.13, 0.008, '#ff9a4d', { n: 24, glow: 0.3 })),
      fx: [{ k: 'puff', n: 4, life: 1.6, size: 0.24, from: (w, d) => [w / 2 - 0.02, (d - 0.55) / 2 + 0.24, 0.95], rise: 0.5, spread: 0.08 }],
      go: ({ o, t, w, d, set }) => { set('soup', w / 2, (d - 0.55) / 2 + 0.24, 0.772); const m = beat(t, 0.75); o.R = 0.85 + m * 0.72; o.Ry = 0.12 + m * 0.5; o.L = 1.05; o.Ly = 0.35; o.nod = -0.06 - m * 0.06; }
    },
    'night-chest': {
      at: (w, d) => [w * 0.75, -0.36, 0, 90],
      prop: [['pencil', 'R'], ['diary', 'L']],
      parts: (w, d, mk) => mk('drawer', p => p.box(-0.3, 0, 0, 0.3, (d - 0.09) / 2, 0.19, '#c98b5e', { r: 0.012 }).box(-0.28, 0.02, 0.16, 0.26, (d - 0.13) / 2, 0.034, '#8a5a3c', { r: 0.004, seg: 1 }).box(0, -0.005, -0.02, 0.035, (d - 0.07) / 2, 0.23, '#f3cba3', { r: 0.016 }).ball(0.045, (d - 0.09) / 4, 0.1, 0.024, K.cream, { u: 10, v: 8 })),
      go: ({ o, t, q, w, d, set }) => { set('drawer', w - 0.03 + 0.24 * ramp(q, 0, 0.14) * (1 - ramp(q, 0.88, 1)), d / 2 + 0.02, 0.41); o.L = 0.95; o.Ly = 0.45; o.R = 1.02 + sin(t * 19) * 0.05; o.Ry = 0.5 + sin(t * 3.2) * 0.13; o.nod = -0.2; }
    },
    bicycle: {
      at: (w, d, s) => [0.6, d / 2, 0.89 - 0.33 * s, 0, 'ride'],
      parts: (w, d, mk) => { for (const n of ['fw', 'bw']) mk(n, p => { for (let t = 0; t < 4; t++) p.tube([[0.26 * cos(t * PI / 4), 0, 0.26 * sin(t * PI / 4)], [-0.26 * cos(t * PI / 4), 0, -0.26 * sin(t * PI / 4)]], 0.007, '#ffffff', { n: 5 }); p.ball(0.2, 0, 0, 0.035, K.yellow, { s: [1, 0.5, 1], u: 10, v: 8 }); }); },
      fx: [{ k: 'puff', n: 4, life: 0.8, size: 0.2, from: (w, d) => [0.1, d / 2, 0.12], rise: 0.14, spread: 0.06, out: [-0.5, 0] }],
      go: ({ o, t, w, d, set, host }) => { set('bw', 0.34, d / 2, 0.33).rotation.z = -t * 11; set('fw', w - 0.34, d / 2, 0.33).rotation.z = -t * 11; o.pedal = t * 8; o.L = o.R = 1.12; o.Ly = o.Ry = -0.05; o.lean = -0.24; o.hop = abs(sin(t * 8)) * 0.02; }
    },
    'kids-tent': {
      at: (w, d, s) => [0.08 + Math.min(0.92, w - 0.24) / 2, 0.06 + Math.min(0.92, w - 0.24) + 0.12, 0.02, 90, 'floor'],
      prop: [['torch', 'B']],
      parts: (w, d, mk) => mk('glow', p => { const s = Math.min(0.92, w - 0.24); p.lathe(0.08 + s / 2, 0.06 + s / 2, 0.05, [[s * 0.42, 0], [0.03, 0.95]], '#ffe07a', { n: 4, glow: 1.5 }); }),
      fx: [{ k: 'ghost', n: 3, life: 1.9, size: 0.3, from: (w, d) => [w * 0.42, w * 0.4, 1.3], rise: 0.5, spread: 0.42, top: true }],
      go: ({ o, t, set }) => { const g = set('glow', 0, 0, 0); g.scale.setScalar(0.97 + 0.02 * sin(t * 20)); hold(o, 1.35 + sin(t * 2) * 0.08, 0.62); o.look = sin(t * 1.8) * 0.35; o.sway = sin(t * 1.8) * 0.06; }
    },
    'toy-train': {
      at: (w, d) => [w / 2 - 0.1, -0.42, 0, 90, 'floor'],
      prop: [['whistle', 'R']],
      fx: [{ k: 'puff', n: 6, life: 1.1, size: 0.2, from: 'host', local: (w, d) => [w - 0.11, d / 2, 0.36], rise: 0.55, spread: 0.05, out: [-0.3, 0] }],
      go: ({ o, t, q, shift }) => { const x = sin(q * 2 * PI) * 0.42; shift(x, 0, abs(sin(t * 22)) * 0.008); o.look = x * 0.8; o.R = q < 0.24 ? 1.6 : 0.5; o.Ry = q < 0.24 ? 0.85 : 0; o.L = 1.1 + sin(t * 6) * 0.3; o.Ly = -0.3; }
    },
    projector: {
      at: (w, d) => [w + 1.15, d * 0.5, 0, 180, 'floor'],
      prop: [['popcorn', 'L']],
      parts: (w, d, mk, look, h) => {
        mk('sky', p => { p.box(0, 0, 0, 0.012, d - 0.2, h - 0.58, '#2a2f7a', { r: 0.002, seg: 1, glow: 0.9 }); for (let i = 0; i < 12; i++) p.ball(0.014, 0.1 + (i * 0.37) % (d - 0.4), 0.08 + (i * 0.23) % (h - 0.74), 0.012, '#fff6c8', { s: [0.4, 1, 1], glow: 2, u: 6, v: 5 }); });
        mk('rocket', p => p.ball(0, 0, 0, 0.09, '#ffffff', { s: [0.12, 1.7, 0.8], glow: 1 }).ball(0.006, 0.03, 0.01, 0.034, K.sky, { s: [0.3, 1, 1], glow: 1.4 }).ball(0, -0.17, 0, 0.05, K.orange, { s: [0.12, 1.5, 0.7], glow: 2 }));
      },
      go: ({ o, t, w, d, h, set }) => { set('sky', w / 2 + 0.012, 0.1, 0.48); const u = (t * 0.32) % 1; set('rocket', w / 2 + 0.034, 0.3 + u * (d - 0.6), 0.62 + u * (h - 0.98)).rotation.x = -0.5; const m = beat(t, 0.8); o.L = 0.85; o.Ly = 0.5; o.R = 0.7 + m * 0.9; o.Ry = 0.45 + m * 0.25; o.nod = 0.06; }
    },

    // ── 生活與家電 ──
    'kitchen-island-suite': {
      at: (w, d) => [1.36, d + 0.36, 0, -90],
      prop: [['pan', 'R']],
      parts: (w, d, mk) => { mk('steak', p => p.ball(0, 0, 0, 0.075, '#8f4a35', { s: [1.15, 0.8, 0.32], u: 14, v: 8 }).ball(0.02, 0, 0.012, 0.05, '#c97a5e', { s: [1, 0.7, 0.3], u: 12, v: 8 })); mk('stove', p => p.box(-0.17, -0.16, 0, 0.34, 0.32, 0.05, K.ink, { r: 0.018 }).ball(0.12, 0.165, 0.025, 0.014, K.red, { u: 8, v: 6 })); mk('fire', p => { for (let i = 0; i < 6; i++) p.lathe(0.07 * cos(i * 1.05), 0.07 * sin(i * 1.05), 0, [[0.018, 0], [0.012, 0.04], [0.002, 0.075]], i % 2 ? '#5b8cff' : '#ff9a4d', { n: 8, glow: 2 }); }); },
      fx: [{ k: 'puff', n: 4, life: 1.2, size: 0.24, from: (w, d) => [1.36, d - 0.2, 1.2], rise: 0.6, spread: 0.1 }, { k: 'spark', n: 4, life: 0.5, size: 0.1, from: (w, d) => [1.36, d - 0.2, 1.12], rise: 0.25, spread: 0.2, col: '#ffd76a' }],
      go: ({ o, t, d, set }) => { const c = (t * 0.9) % 1, fly = c > 0.35 ? (c - 0.35) / 0.65 : 0, z = sin(fly * PI) * 0.5; o.R = 1.02 + (c < 0.35 ? -0.12 : 0.16 * sin(fly * PI)); o.Ry = 0.35; o.L = 0.4; o.nod = fly ? z * 0.5 : -0.1; const m = set('steak', 1.36, d - 0.17, 1.12 + z); m.rotation.x = fly * PI * 2; set('stove', 1.36, d - 0.22, 0.93); set('fire', 1.36, d - 0.22, 0.98).scale.y = 0.8 + 0.3 * beat(t, 6); }
    },
    'fridge-2d': {
      at: (w, d) => [w * 0.55, d + 0.34, 0, -90],
      prop: [['pudding', 'B']],
      parts: (w, d, mk, look, h) => {
        const k = h * 0.38;
        mk('inside', p => { p.box(0.03, 0, k + 0.03, w - 0.06, 0.02, h - k - 0.08, '#fffbe8', { r: 0.006, seg: 1, glow: 0.7 }); for (let i = 0; i < 3; i++) { const z = k + 0.06 + i * (h - k - 0.1) / 3; p.box(0.05, 0.01, z, w - 0.1, 0.05, 0.014, '#bcd9e8', { r: 0.004, seg: 1 }); [K.red, K.lime, K.orange, K.sky].forEach((c, j) => p.cyl(0.14 + j * (w - 0.28) / 3, 0.04, z + 0.014, 0.04, 0.1 + ((i + j) % 3) * 0.045, [c, K.yellow, K.pink][(i + j) % 3], { n: 12 })); } });
        for (const s of [0, 1]) mk('door' + s, p => p.box(s ? -(w / 2 - 0.014) : 0, 0, 0, w / 2 - 0.014, 0.075, h - k - 0.03, '#d3ebf6', { r: 0.03 }).box(s ? -(w / 2 - 0.06) : w / 2 - 0.09, 0.07, 0.15, 0.028, 0.035, h * 0.34, '#ffffff', { r: 0.012 }));
      },
      fx: [{ k: 'flake', n: 5, life: 1.5, size: 0.13, from: (w, d, h) => [w / 2, d + 0.12, h * 0.7], rise: -0.45, spread: 0.32, when: [0.12, 0.7], col: '#ffffff' }],
      go: ({ o, q, t, w, d, h, set }) => { const a = ramp(q, 0.02, 0.18) * (1 - ramp(q, 0.72, 0.9)), k = h * 0.38; set('inside', 0, d - 0.015, 0).visible = a > 0.03; set('door0', 0.012, d - 0.01, k + 0.01).rotation.y = -(-a * 1.9); set('door1', w - 0.012, d - 0.01, k + 0.01).rotation.y = -a * 1.9; o.hold = q > 0.66; if (q < 0.62) { o.lean = -0.16; o.look = sin(t * 4) * 0.4; o.R = 1.0 + sin(t * 4) * 0.25; o.L = 0.6; } else { hold(o, 0.95, 0.45); o.turn = PI * ramp(q, 0.64, 0.76); o.hop = abs(sin(t * 7)) * 0.05; } }
    },
    'coffee-maker': {
      side: true, prop: [['mug', 'R']],
      parts: (w, d, mk) => mk('flow', p => p.cyl(w / 2, d * 0.66, 0.12, 0.009, 0.09, '#8a5230', { n: 8, bev: 0 })),
      fx: [{ k: 'puff', n: 5, life: 1.4, size: 0.2, from: (w, d) => [w / 2, d * 0.6, 0.34], rise: 0.5, spread: 0.07 }, { k: 'heart', n: 1, life: 1.5, size: 0.24, from: 'hand', rise: 0.35, spread: 0, when: [0.6, 1], col: '#e9a55d', top: true }],
      go: ({ o, q, t, set }) => { set('flow', 0, 0, 0).visible = q < 0.5; o.R = 0.95; o.Ry = 0.4; if (q > 0.5) { o.L = 1.2; o.Ly = 0.45 + sin(t * 12) * 0.12; o.nod = -0.18; } else o.L = 0.25; if (q > 0.86) o.R = 1.55; }
    },
    'air-fryer': {
      side: true, prop: [['fries', 'B']],
      parts: (w, d, mk) => { mk('basket', p => { p.box(-0.11, 0, 0, 0.22, 0.2, 0.12, '#4a5568', { r: 0.02 }).box(-0.025, 0.2, 0.05, 0.05, 0.1, 0.04, K.orange, { r: 0.018 }); for (let i = 0; i < 10; i++) p.box(-0.09 + (i % 5) * 0.036, 0.03 + (i > 4 ? 0.08 : 0), 0.1, 0.02, 0.07, 0.022, '#ffd25a', { r: 0.005, seg: 1, rot: [0, 0, i * 37] }); }); for (let i = 0; i < 4; i++) mk('fry' + i, p => p.box(-0.01, -0.045, -0.01, 0.02, 0.09, 0.02, '#ffc93d', { r: 0.005, seg: 1 })); },
      fx: [{ k: 'puff', n: 4, life: 1.1, size: 0.18, from: (w, d) => [w / 2, d + 0.1, 0.25], rise: 0.45, spread: 0.08, when: [0.1, 0.7] }],
      go: ({ o, q, t, w, d, set }) => { const out = ramp(q, 0.05, 0.2) * (1 - ramp(q, 0.7, 0.85)); set('basket', w / 2, d - 0.2 + out * 0.2, 0.06).visible = out > 0.02; for (let i = 0; i < 4; i++) { const c = (t * 1.6 + i * 0.25) % 1, m = set('fry' + i, w / 2 - 0.07 + i * 0.045, d + 0.1, 0.18 + sin(c * PI) * 0.3); m.rotation.x = c * 9 + i; m.visible = out > 0.8; } o.hold = q > 0.66; if (q < 0.66) { o.R = 0.9 + sin(t * 13) * 0.18 * (q > 0.2 ? 1 : 0); o.Ry = 0.3; o.L = 0.3; } else { hold(o, 1.0 + 0.3 * beat(t, 1.4), 0.5); } }
    },
    'robot-vac': {
      side: true, fx: [{ k: 'spark', n: 6, life: 0.9, size: 0.17, from: () => [0.21, 0.21, 0.16], rise: 0.35, spread: 0.45, col: '#8fe8ff' }, { k: 'swirl', n: 3, life: 0.8, size: 0.16, from: () => [0.21, 0.21, 0.12], rise: 0.05, spread: 0.4, col: '#b9a38c' }],
      go: ({ o, t, spinHost }) => { spinHost(t * 7); o.R = 1.0 + sin(t * 4) * 0.1; o.Ry = sin(t * 4) * 0.55; o.L = 0.35; o.Ly = -0.8; o.nod = -0.2; }
    },
    'garment-steamer': {
      side: true, prop: [['nozzle', 'R']],
      fx: [{ k: 'puff', n: 8, life: 1, size: 0.26, from: 'hand', rise: 0.35, spread: 0.12, out: [0.28, 0] }],
      go: ({ o, t }) => { const m = beat(t, 0.55); o.R = 0.45 + m * 1.35; o.Ry = 0.1; o.L = 1.2; o.Ly = 0.1; o.squat = (1 - m) * 0.05; o.nod = (m - 0.5) * 0.3; }
    },

    // ── 照明與氛圍 ──
    'floor-lamp': {
      side: true, parts: (w, d, mk) => mk('cord', p => p.tube([[0, 0, 0], [0, 0, -0.34]], 0.006, K.wood2, { n: 6 }).ball(0, 0, -0.36, 0.024, K.red, { u: 10, v: 8 })),
      go: ({ o, q, w, d, h, set, host }) => { const pull = ramp(q, 0.25, 0.4) * (1 - ramp(q, 0.42, 0.55)); set('cord', w / 2, d / 2 + 0.17, h - 0.32 - pull * 0.09); o.R = 1.75 - pull * 0.35; o.Ry = 0.25; o.L = 0.1; o.hop = -pull * 0.02; host.rotation.z = pull * 0.05; }
    },
    'neon-sign': {
      at: () => [-0.35, 1.0, 0, -55],
      fx: [{ k: 'spark', n: 8, life: 0.8, size: 0.26, from: (w, d, h) => [w / 2, 0.2, h / 2], rise: 0.12, spread: 0.7, when: [0.4, 1], many: ['#ff6fb5', '#52e0ff', '#ffd84d'], top: true }, { k: 'clap', n: 1, life: 0.42, size: 0.32, from: 'hand', rise: 0, spread: 0, when: [0.05, 0.42], col: '#ffffff', top: true }],
      go: ({ o, t, q }) => { const c = q < 0.45 ? abs(cos(t * 7.4)) : 1; o.L = o.R = 1.35; o.Ly = o.Ry = 0.62 - c * 0.7; if (q > 0.5) { o.L = o.R = 1.9 + sin(t * 9) * 0.2; o.Ly = o.Ry = -0.5; } o.nod = 0.14; }
    },
    'track-spot': {
      parts: (w, d, mk) => { for (let i = 0; i < 4; i++) mk('beam' + i, p => p.lathe(0, 0, -1.5, [[0.3, 0], [0.045, 1.45]], '#fff2c0', { glass: true, n: 20, rough: 1 })); },
      go: ({ o, t, w, set }) => { for (let i = 0; i < 4; i++) set('beam' + i, (i + 0.5) * w / 4, 0.13, -0.05).rotation.z = sin(t * 1.9 + i * 0.7) * 0.3; o.R = 2.45; o.Ry = sin(t * 1.9) * 0.4; o.L = 0.25; o.Ly = -0.5; o.nod = 0.28; o.look = sin(t * 1.9) * 0.3; o.squat = -0.0; }
    },

    // ── 寵物與植栽 ──
    'cat-tree': {
      side: true, prop: [['wand', 'R']],
      parts: (w, d, mk) => mk('cat', p => catShape(p, '#3a3f55', '#aab3c8')),
      fx: [{ k: 'heart', n: 4, life: 1.2, size: 0.2, from: (w, d) => [w * 0.66, d * 0.8, 1.35], rise: 0.45, spread: 0.3, when: [0.45, 1], col: '#ff5f7e', top: true }],
      go: ({ o, t, w, d, set }) => { const j = abs(sin(t * 4.2)); const m = set('cat', w * 0.66, d * 0.66, 0.96 + j * 0.22); m.rotation.y = sin(t * 2.1) * 0.5; m.rotation.x = -j * 0.25; o.R = 1.45 + sin(t * 4.2) * 0.35; o.Ry = sin(t * 2.1) * 0.4; o.L = 0.2; o.squat = 0.03; }
    },
    'monstera-xl': {
      side: true, prop: [['camera', 'B']],
      fx: [{ k: 'flash', n: 1, life: 0.34, size: 0.9, from: 'hand', rise: 0, spread: 0, when: [0.2, 0.32], top: true, col: '#ffffff' }, { k: 'flash', n: 1, life: 0.34, size: 0.9, from: 'hand', rise: 0, spread: 0, when: [0.66, 0.78], top: true, col: '#ffffff' }, { k: 'thumb', n: 3, life: 1.2, size: 0.2, from: 'head', rise: 0.55, spread: 0.3, when: [0.74, 1], col: K.blue, top: true }],
      go: ({ o, q }) => { hold(o, 1.42, 0.5); const b = q > 0.45; o.side = b ? 0.28 : -0.18; o.squat = b ? 0.12 : 0; o.sway = b ? 0.1 : -0.08; }
    },
    'aqua-tank': {
      side: true, prop: [['jar', 'L']],
      parts: (w, d, mk) => [K.orange, K.yellow, K.red].forEach((c, i) => mk('fish' + i, p => p.ball(0, 0, 0, 0.042, c, { s: [1.4, 0.55, 0.9], u: 12, v: 8, glow: 0.5 }).tri([-0.05, 0, 0], [-0.1, 0, 0.04], [-0.1, 0, -0.04], c))),
      fx: [{ k: 'crumb', n: 7, life: 0.9, size: 0.05, from: (w, d, h) => [w / 2, d / 2, h + 0.22], rise: -0.32, spread: 0.13, solid: true, col: '#b9602c' }, { k: 'bubble', n: 5, life: 1, size: 0.08, from: (w, d) => [w * 0.3, d * 0.6, 0.12], rise: 0.3, spread: 0.12 }],
      go: ({ o, t, w, d, h, set }) => { for (let i = 0; i < 3; i++) { const a = t * (2.6 + i * 0.5) + i * 2, m = set('fish' + i, w / 2 + cos(a) * w * 0.32, d / 2 + sin(a) * d * 0.24, h - 0.13 - i * 0.05 + sin(t * 5 + i) * 0.02); m.rotation.y = a + PI / 2 + PI; m.rotation.y = -(a + PI / 2); } o.R = 1.35 + sin(t * 16) * 0.05; o.Ry = 0.25; o.L = 0.8; o.Ly = 0.35; o.nod = -0.12; o.lean = -0.06; }
    },
    'house-cat': {
      at: () => [-0.34, -0.3, 0, 42, 'floor'],
      fx: [{ k: 'heart', n: 4, life: 1.4, size: 0.19, from: () => [0, 0, 0.45], rise: 0.6, spread: 0.24, col: '#ff5f7e', top: true }],
      go: ({ o, t, spinHost }) => { o.R = 0.55 + sin(t * 5) * 0.16; o.Ry = 0.35 + sin(t * 5) * 0.25; o.L = 0.2; o.nod = -0.2; o.look = -0.1; spinHost(null, sin(t * 5) * 0.05); }
    },

    // ── 沒有對應家具時的替代動作 ──
    'plain-work': { free: true, at: () => [0, 0, 0, null, 'floor'], prop: [['laptop', 'B']], go: ({ o, t }) => { o.L = 0.75 + sin(t * 25) * 0.08; o.R = 0.75 + sin(t * 25 + 2) * 0.08; o.Ly = o.Ry = 0.2; o.nod = -0.2; } },
    'plain-eat': { free: true, prop: [['noodles', 'L'], ['chopsticks', 'R']], fx: [{ k: 'puff', n: 3, life: 1.3, size: 0.17, from: 'hand', rise: 0.4, spread: 0.05 }], go: ({ o, t }) => { const m = beat(t, 1.1); o.L = 1.05; o.Ly = 0.45; o.R = 1 + m * 0.5; o.Ry = 0.4; } },
    'plain-relax': { free: true, fx: [{ k: 'note', n: 3, life: 1.5, size: 0.2, from: 'head', rise: 0.45, spread: 0.3, col: K.blue, top: true }], go: ({ o, t }) => { o.L = o.R = 2.7; o.Ly = o.Ry = -0.2 + sin(t * 2) * 0.15; o.sway = sin(t * 2) * 0.16; } },
    'plain-sleep': { free: true, at: () => [0, 0, 0, null, 'floor'], fx: [{ k: 'z', n: 3, life: 1.8, size: 0.22, from: 'head', rise: 0.6, spread: 0.1, col: '#ffffff', top: true }], go: ({ o, t }) => { o.shut = true; o.nod = -0.32 + sin(t * 1.6) * 0.08; o.L = o.R = 0.4; } },
    'plain-shower': { free: true, prop: [['towel', 'B']], fx: [{ k: 'bubble', n: 4, life: 1.3, size: 0.12, from: 'head', rise: 0.4, spread: 0.3 }], go: ({ o, t }) => { hold(o, 1.45 + sin(t * 9) * 0.16, 0.5); o.shut = true; } },
    'plain-chat': { free: true, prop: [['phone', 'R']], fx: [{ k: 'talk', n: 2, life: 1.4, size: 0.25, from: 'head', rise: 0.4, spread: 0.3, many: ['#ffffff', K.yellow], top: true }], go: ({ o, t }) => { o.R = 1.65; o.Ry = 0.75; o.L = 0.7 + sin(t * 4) * 0.4; o.Ly = -0.3; o.nod = sin(t * 5) * 0.06; } }
  };

  // ── 飄出的小圖案 ── 畫在 96×96 的畫布上，白色部分可由程式染色
  const PICS = {
    puff: g => { const r = g.createRadialGradient(48, 48, 4, 48, 48, 44); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); },
    flash: g => { const r = g.createRadialGradient(48, 48, 2, 48, 48, 47); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); },
    drop: g => { g.beginPath(); g.moveTo(48, 8); g.bezierCurveTo(62, 34, 78, 48, 78, 62); g.arc(48, 62, 30, 0, PI); g.bezierCurveTo(18, 48, 34, 34, 48, 8); g.fill(); },
    crumb: g => { g.beginPath(); g.arc(48, 48, 34, 0, 7); g.fill(); },
    bubble: g => { g.lineWidth = 6; g.globalAlpha = 0.35; g.beginPath(); g.arc(48, 48, 38, 0, 7); g.fill(); g.globalAlpha = 1; g.stroke(); g.beginPath(); g.arc(36, 34, 8, 0, 7); g.fill(); },
    heart: g => { g.beginPath(); g.moveTo(48, 84); g.bezierCurveTo(-8, 44, 18, 4, 48, 30); g.bezierCurveTo(78, 4, 104, 44, 48, 84); g.fill(); edge(g); },
    star: g => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 42, a = i * PI / 5 - PI / 2; g.lineTo(48 + r * cos(a), 50 + r * sin(a)); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.stroke(); g.fill(); },
    spark: g => { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 10 : 44, a = i * PI / 4 - PI / 2; g.lineTo(48 + r * cos(a), 48 + r * sin(a)); } g.closePath(); g.fill(); },
    note: g => { g.beginPath(); g.ellipse(32, 72, 17, 13, -0.35, 0, 7); g.fill(); g.fillRect(41, 14, 8, 58); g.beginPath(); g.moveTo(45, 12); g.quadraticCurveTo(80, 22, 70, 52); g.quadraticCurveTo(68, 34, 45, 34); g.fill(); },
    z: g => { g.font = '900 84px sans-serif'; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = '#3c4a9c'; g.strokeText('Z', 48, 78); g.fillText('Z', 48, 78); },
    page: g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, 10, 56, 76, 7); g.fill(); g.fillStyle = '#7fa8e8'; for (let i = 0; i < 4; i++) g.fillRect(30, 26 + i * 14, i === 3 ? 20 : 36, 5); },
    mail: g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(8, 22, 80, 54, 8); g.fill(); g.strokeStyle = '#2f7de1'; g.lineWidth = 6; g.beginPath(); g.moveTo(12, 28); g.lineTo(48, 54); g.lineTo(84, 28); g.stroke(); },
    leaf: g => { g.fillStyle = '#45b683'; g.beginPath(); g.moveTo(14, 82); g.quadraticCurveTo(10, 20, 84, 12); g.quadraticCurveTo(84, 78, 14, 82); g.fill(); g.strokeStyle = '#2f8f6b'; g.lineWidth = 5; g.beginPath(); g.moveTo(16, 80); g.lineTo(64, 32); g.stroke(); },
    talk: g => { g.beginPath(); g.roundRect(8, 12, 80, 54, 22); g.fill(); g.beginPath(); g.moveTo(26, 60); g.lineTo(24, 86); g.lineTo(50, 62); g.fill(); g.fillStyle = '#2b3245'; for (const x of [30, 48, 66]) { g.beginPath(); g.arc(x, 39, 6, 0, 7); g.fill(); } },
    swirl: g => { g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.32, r = 4 + i; g.lineTo(48 + r * cos(a), 48 + r * sin(a) * 0.8); } g.stroke(); },
    wave: g => { g.lineWidth = 8; g.lineCap = 'round'; for (const r of [14, 28, 42]) { g.beginPath(); g.arc(48, 74, r, -PI * 0.78, -PI * 0.22); g.stroke(); } },
    tri: g => { g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(48, 16); g.lineTo(82, 76); g.lineTo(14, 76); g.closePath(); g.stroke(); },
    circ: g => { g.lineWidth = 12; g.beginPath(); g.arc(48, 48, 32, 0, 7); g.stroke(); },
    cross: g => { g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 20); g.lineTo(76, 76); g.moveTo(76, 20); g.lineTo(20, 76); g.stroke(); },
    flake: g => { g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = i * PI / 3; g.beginPath(); g.moveTo(48 + 36 * cos(a), 48 + 36 * sin(a)); g.lineTo(48 - 36 * cos(a), 48 - 36 * sin(a)); g.stroke(); } },
    clap: g => { g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.beginPath(); g.moveTo(48 + 26 * cos(a), 48 + 26 * sin(a)); g.lineTo(48 + 43 * cos(a), 48 + 43 * sin(a)); g.stroke(); } },
    ghost: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(16, 84); g.lineTo(16, 42); g.arc(48, 42, 32, PI, 0); g.lineTo(80, 84); g.lineTo(69, 74); g.lineTo(58, 84); g.lineTo(48, 74); g.lineTo(38, 84); g.lineTo(27, 74); g.closePath(); g.fill(); g.fillStyle = '#2b3245'; for (const x of [37, 59]) { g.beginPath(); g.ellipse(x, 44, 5, 7, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(48, 60, 6, 5, 0, 0, 7); g.fill(); },
    thumb: g => { g.beginPath(); g.roundRect(12, 42, 18, 42, 5); g.fill(); g.beginPath(); g.moveTo(36, 44); g.lineTo(50, 12); g.quadraticCurveTo(64, 12, 60, 38); g.lineTo(80, 38); g.quadraticCurveTo(88, 40, 84, 54); g.lineTo(78, 78); g.quadraticCurveTo(76, 84, 68, 84); g.lineTo(36, 82); g.closePath(); g.fill(); }
  };
  function edge(g) { g.globalCompositeOperation = 'source-over'; }

  return { ACTS, PROPS, PICS, newPart };
})();
