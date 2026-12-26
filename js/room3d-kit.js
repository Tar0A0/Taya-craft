// ═══ TAYACRAFT 立體房間：積木式建模工具（room3d-kit.js）═══
// 座標沿用遊戲：x 向右、y 朝向觀看者、z 向上，單位公尺；輸出時才轉成 three.js 的 (x, z, y)。
const Kit3D = (() => {
  const { Matrix4, Vector3, Euler, BufferGeometry, BufferAttribute, Color } = THREE;
  const RAD = Math.PI / 180;
  const linear = new Map();
  const lin = hex => {
    if (!linear.has(hex)) { const c = new Color(hex); linear.set(hex, [c.r, c.g, c.b]); }
    return linear.get(hex);
  };

  // 單位圓角方塊的網格快取：同一種細緻度只算一次
  const cubeGrids = new Map();
  function cubeGrid(seg) {
    if (cubeGrids.has(seg)) return cubeGrids.get(seg);
    const n = 2 * (seg + 1);
    const ramp = [];                                  // [角的正負號, 圓角角度 0..1]
    for (let i = 0; i <= seg; i++) ramp.push([-1, seg ? 1 - i / seg : 0]);
    for (let i = 0; i <= seg; i++) ramp.push([1, seg ? i / seg : 0]);
    const pts = [], idx = [];
    for (let ax = 0; ax < 3; ax++) for (const side of [-1, 1]) {
      const b0 = pts.length, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const sign = [0, 0, 0], dir = [0, 0, 0];
        sign[ax] = side; sign[u] = ramp[i][0]; sign[v] = ramp[j][0];
        dir[ax] = side;
        dir[u] = ramp[i][0] * Math.tan(ramp[i][1] * Math.PI / 4);
        dir[v] = ramp[j][0] * Math.tan(ramp[j][1] * Math.PI / 4);
        const l = Math.hypot(...dir);
        pts.push([sign, dir.map(d => d / l)]);
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
        const a = b0 + i * n + j, b = a + n, c = b + 1, d = a + 1;
        if (side > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
      }
    }
    const g = { pts, idx };
    cubeGrids.set(seg, g);
    return g;
  }

  class Part {
    constructor() {
      this.pos = []; this.nor = []; this.col = []; this.mat = []; this.idx = [];
      this.glass = null;                              // 半透明面另外成一個網格
      this.solids = [];                               // 給環境遮蔽用的簡化形狀
      this.base = new Matrix4();
    }

    // 暫時換一個座標原點與朝向（度）
    at(x, y, z, turn, scale, fn) {
      const keep = this.base;
      this.base = keep.clone().multiply(new Matrix4().makeTranslation(x, y, z))
        .multiply(new Matrix4().makeRotationZ(turn * RAD)).multiply(new Matrix4().makeScale(scale, scale, scale));
      fn(this);
      this.base = keep;
      return this;
    }

    _add(points, normals, idx, m, color, o = {}, solid = null) {
      const t = o.glass ? (this.glass ||= new Part()) : this;
      const w = this.base.clone().multiply(m), e = w.elements;
      const it = w.clone().invert().transpose().elements;
      const c = lin(color), b0 = t.pos.length / 3;
      for (let i = 0; i < points.length; i++) {
        const [x, y, z] = points[i], [a, b, d] = normals[i];
        t.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const nx = it[0] * a + it[4] * b + it[8] * d, ny = it[1] * a + it[5] * b + it[9] * d, nz = it[2] * a + it[6] * b + it[10] * d;
        const l = Math.hypot(nx, ny, nz) || 1;
        t.nor.push(nx / l, ny / l, nz / l);
        t.col.push(c[0], c[1], c[2]);
        t.mat.push(o.glow || 0, o.rough ?? 0.62);
      }
      for (const i of idx) t.idx.push(b0 + i);
      if (solid && !o.glass) this.solids.push({ inv: w.clone().invert(), w, ...solid });
      return this;
    }

    static place(x, y, z, rot) {
      const m = new Matrix4().makeTranslation(x, y, z);
      return rot ? m.multiply(new Matrix4().makeRotationFromEuler(new Euler(rot[0] * RAD, rot[1] * RAD, rot[2] * RAD))) : m;
    }

    // 圓角方塊：給最小角與三邊長
    box(x, y, z, dx, dy, dz, color, o = {}) {
      const r = Math.min(o.r ?? 0.03, dx * 0.49, dy * 0.49, dz * 0.49);
      const g = cubeGrid(r > 0.001 ? (o.seg ?? (r > 0.05 ? 3 : r > 0.02 ? 2 : 1)) : 0);
      const h = [dx / 2, dy / 2, dz / 2];
      const pts = g.pts.map(([s, d]) => s.map((v, i) => v * (h[i] - r) + d[i] * r));
      return this._add(pts, g.pts.map(p => p[1]), g.idx, Part.place(x + h[0], y + h[1], z + h[2], o.rot), color, o, { k: 0, h });
    }

    // 旋轉體：[半徑, 高度] 一路往上；sharp 內的層會有銳利的邊
    lathe(x, y, z, prof, color, o = {}) {
      const n = o.n ?? 24, pts = [], nor = [], idx = [];
      const rows = [];
      for (let i = 0; i < prof.length - 1; i++) {
        const [r0, z0] = prof[i], [r1, z1] = prof[i + 1];
        const l = Math.hypot(r1 - r0, z1 - z0) || 1;
        rows.push([(z1 - z0) / l, -(r1 - r0) / l]);
      }
      const ring = (r, h, nr, nz) => {
        const b = pts.length;
        for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; pts.push([r * Math.cos(a), r * Math.sin(a), h]); nor.push([nr * Math.cos(a), nr * Math.sin(a), nz]); }
        return b;
      };
      const join = (A, B) => { for (let k = 0; k < n; k++) { const q = (k + 1) % n; idx.push(A + k, A + q, B + q, A + k, B + q, B + k); } };
      const soft = (p, q) => p && q && p[0] * q[0] + p[1] * q[1] > (o.crease ?? 0.5);
      for (let i = 0; i < rows.length; i++) {
        const cur = rows[i], a = soft(rows[i - 1], cur) ? [cur[0] + rows[i - 1][0], cur[1] + rows[i - 1][1]] : cur;
        const b = soft(cur, rows[i + 1]) ? [cur[0] + rows[i + 1][0], cur[1] + rows[i + 1][1]] : cur;
        const na = Math.hypot(...a), nb = Math.hypot(...b);
        join(ring(prof[i][0], prof[i][1], a[0] / na, a[1] / na), ring(prof[i + 1][0], prof[i + 1][1], b[0] / nb, b[1] / nb));
      }
      const cap = (r, h, s) => {
        if (r < 0.002) return;
        const b = ring(r, h, 0, s), c = pts.length;
        pts.push([0, 0, h]); nor.push([0, 0, s]);
        for (let k = 0; k < n; k++) { const q = (k + 1) % n; if (s > 0) idx.push(c, b + k, b + q); else idx.push(c, b + q, b + k); }
      };
      cap(...prof[0], -1); cap(...prof[prof.length - 1], 1);
      const m = Part.place(x, y, z, o.rot);
      if (o.axis === 'X') m.multiply(new Matrix4().makeRotationY(Math.PI / 2));
      if (o.axis === 'Y') m.multiply(new Matrix4().makeRotationX(-Math.PI / 2));
      const rs = prof.map(p => p[0]), zs = prof.map(p => p[1]);
      return this._add(pts, nor, idx, m, color, o, { k: 1, h: [Math.max(...rs) * 0.92, Math.min(...zs), Math.max(...zs)] });
    }

    cyl(x, y, z, r, h, color, o = {}) {
      const b = Math.min(o.bev ?? 0.012, h * 0.4, r * 0.4), r2 = o.r2 ?? r;
      const prof = b > 0.001
        ? [[r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r2, h - b], [r2 - b * 0.3, h - b * 0.3], [r2 - b, h]]
        : [[r, 0], [r2, h]];
      return this.lathe(x, y, z, prof, color, { n: 22, crease: -0.2, ...o });
    }

    ball(x, y, z, r, color, o = {}) {
      const u = o.u ?? 20, v = o.v ?? 14, s = o.s || [1, 1, 1], pts = [], nor = [], idx = [];
      for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) {
        const a = i / u * 2 * Math.PI, b = j / v * Math.PI - Math.PI / 2;
        const d = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
        pts.push(d); nor.push(d);
      }
      for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) {
        const a = j * (u + 1) + i, b = a + 1, c = b + u + 1, d = a + u + 1;
        idx.push(a, b, c, a, c, d);
      }
      const m = Part.place(x, y, z, o.rot).multiply(new Matrix4().makeScale(r * s[0], r * s[1], r * s[2]));
      return this._add(pts, nor, idx, m, color, o, { k: 2 });
    }

    // 沿折線的圓管，轉折處補圓球
    tube(path, r, color, o = {}) {
      const p = path.map(v => new Vector3(...v));
      if (o.closed) p.push(p[0]);
      const n = o.n ?? 10, up = new Vector3(0, 0, 1);
      for (let i = 0; i < p.length - 1; i++) {
        const d = p[i + 1].clone().sub(p[i]), len = d.length();
        if (len < 1e-4) continue;
        const q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize());
        const m = new Matrix4().compose(p[i], q, new Vector3(1, 1, 1));
        const pts = [], nor = [], idx = [];
        for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; pts.push([r * Math.cos(a), r * Math.sin(a), j * len]); nor.push([Math.cos(a), Math.sin(a), 0]); }
        for (let k = 0; k < n; k++) { const s = (k + 1) % n; idx.push(k, s, n + s, k, n + s, n + k); }
        this._add(pts, nor, idx, m, color, o, r > 0.03 ? { k: 1, h: [r, 0, len] } : null);
      }
      for (const v of o.closed ? p.slice(1) : p) this.ball(v.x, v.y, v.z, r, color, { ...o, u: n, v: 6, s: undefined, rot: undefined });
      return this;
    }

    ring(x, y, z, R, r, color, o = {}) {
      const n = o.n ?? 28, k = o.k ?? 8, pts = [], nor = [], idx = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
        const a = i / n * 2 * Math.PI, b = j / k * 2 * Math.PI;
        pts.push([(R + r * Math.cos(b)) * Math.cos(a), (R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)]);
        nor.push([Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]);
        const p = (i + 1) % n, q = (j + 1) % k;
        idx.push(i * k + j, p * k + j, p * k + q, i * k + j, p * k + q, i * k + q);
      }
      return this._add(pts, nor, idx, Part.place(x, y, z, o.rot), color, o);
    }

    // 平面三角形（帳篷布、旗子），雙面
    tri(a, b, c, color, o = {}) {
      const A = new Vector3(...a), B = new Vector3(...b), C = new Vector3(...c);
      const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(), f = [n.x, n.y, n.z], g = f.map(v => -v);
      return this._add([a, b, c, a, b, c], [f, f, f, g, g, g], [0, 1, 2, 3, 5, 4], new Matrix4(), color, o);
    }

    // 每個頂點朝外打出幾條短光線，被自己的零件或地板擋住越多就越暗
    occlusion(floor, wall) {
      const n = this.pos.length / 3, ao = new Float32Array(n).fill(1);
      if (!this.solids.length) return ao;
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const v = this.pos[i * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
      const cell = Math.max(0.03, Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 72);
      const N = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / cell) + 1), grid = new Uint8Array(N[0] * N[1] * N[2]);
      for (const s of this.solids) {
        const c = [], e = s.w.elements, f = s.inv.elements;
        const H = s.k === 0 ? s.h : s.k === 1 ? null : [1, 1, 1];
        for (let i = 0; i < 8; i++) {
          const q = H ? H.map((h, a) => (i >> a & 1 ? h : -h)) : [i & 1 ? s.h[0] : -s.h[0], i & 2 ? s.h[0] : -s.h[0], i & 4 ? s.h[2] : s.h[1]];
          c.push([0, 1, 2].map(a => e[a] * q[0] + e[4 + a] * q[1] + e[8 + a] * q[2] + e[12 + a]));
        }
        const a0 = [0, 1, 2].map(a => Math.max(0, Math.floor((Math.min(...c.map(v => v[a])) - lo[a]) / cell)));
        const a1 = [0, 1, 2].map(a => Math.min(N[a] - 1, Math.ceil((Math.max(...c.map(v => v[a])) - lo[a]) / cell)));
        for (let i = a0[0]; i <= a1[0]; i++) for (let j = a0[1]; j <= a1[1]; j++) for (let k = a0[2]; k <= a1[2]; k++) {
          const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell;
          const p = f[0] * x + f[4] * y + f[8] * z + f[12], q = f[1] * x + f[5] * y + f[9] * z + f[13], r = f[2] * x + f[6] * y + f[10] * z + f[14];
          const inside = s.k === 0 ? Math.abs(p) < s.h[0] && Math.abs(q) < s.h[1] && Math.abs(r) < s.h[2]
            : s.k === 1 ? p * p + q * q < s.h[0] * s.h[0] && r > s.h[1] && r < s.h[2] : p * p + q * q + r * r < 0.85;
          if (inside) grid[i + N[0] * (j + N[1] * k)] = 1;
        }
      }
      const dirs = Part.dirs ||= (() => {
        const d = [];
        for (let i = 0; i < 40; i++) { const z = 1 - (2 * i + 1) / 40, a = i * 2.39996, r = Math.sqrt(1 - z * z); d.push([r * Math.cos(a), r * Math.sin(a), z]); }
        return d;
      })();
      const steps = 8, reach = 0.5;
      for (let i = 0; i < n; i++) {
        const X = this.pos[i * 3], Y = this.pos[i * 3 + 1], Z = this.pos[i * 3 + 2], a = this.nor[i * 3], b = this.nor[i * 3 + 1], c = this.nor[i * 3 + 2];
        let sum = 0, hit = 0;
        for (const d of dirs) {
          const w = d[0] * a + d[1] * b + d[2] * c;
          if (w < 0.08) continue;
          sum += w;
          for (let s = 1; s <= steps; s++) {
            const t = cell * 1.3 + reach * (s / steps) * (s / steps);
            const x = X + a * cell * 0.6 + d[0] * t, y = Y + b * cell * 0.6 + d[1] * t, z = Z + c * cell * 0.6 + d[2] * t;
            const I = Math.round((x - lo[0]) / cell), J = Math.round((y - lo[1]) / cell), K = Math.round((z - lo[2]) / cell);
            const solid = (floor && z < 0) || (wall && y < 0) || (I >= 0 && J >= 0 && K >= 0 && I < N[0] && J < N[1] && K < N[2] && grid[I + N[0] * (J + N[1] * K)]);
            if (solid) { hit += w * (1 - 0.6 * (s - 1) / steps); break; }
          }
        }
        ao[i] = sum ? 1 - 0.78 * hit / sum : 1;
      }
      return ao;
    }

    // 輸出成 three.js 幾何；y、z 對調會翻面，所以三角形順序也對調
    geometry(o = {}) {
      const n = this.pos.length / 3, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), M = new Float32Array(n * 3);
      const ao = o.ao === false ? null : this.occlusion(o.floor !== false, o.wall);
      for (let i = 0; i < n; i++) {
        P[i * 3] = this.pos[i * 3]; P[i * 3 + 1] = this.pos[i * 3 + 2]; P[i * 3 + 2] = this.pos[i * 3 + 1];
        Q[i * 3] = this.nor[i * 3]; Q[i * 3 + 1] = this.nor[i * 3 + 2]; Q[i * 3 + 2] = this.nor[i * 3 + 1];
        M[i * 3] = this.mat[i * 2]; M[i * 3 + 1] = this.mat[i * 2 + 1]; M[i * 3 + 2] = ao ? ao[i] : 1;
      }
      const I = n > 65535 ? new Uint32Array(this.idx.length) : new Uint16Array(this.idx.length);
      for (let i = 0; i < I.length; i += 3) { I[i] = this.idx[i]; I[i + 1] = this.idx[i + 2]; I[i + 2] = this.idx[i + 1]; }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(P, 3));
      g.setAttribute('normal', new BufferAttribute(Q, 3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
      g.setAttribute('surf', new BufferAttribute(M, 3));
      g.setIndex(new BufferAttribute(I, 1));
      return g;
    }
  }

  return { Part };
})();
