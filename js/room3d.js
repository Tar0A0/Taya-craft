// ═══ TAYACRAFT 立體房間：WebGL 畫面（room3d.js）═══
// room-canvas.js 每一格把房間狀態交給 Room3D.draw()；模擬規則、碰撞與點選都留在原本的程式。
const Room3D = (() => {
  const { M, LOOK, Part } = Models3D;
  const WALL_H = 2.65, RAIL_LOW = 0.92, RAIL_HIGH = 2.05;
  const BACKDROP = { day: '#8ed4ff', dusk: '#ffc36b', night: '#25266d' };
  const MOOD = {
    day: { sky: '#dcefff', ground: '#ffe9cf', amb: 2.35, sun: '#fff1d6', pow: 2.75, dir: [3.6, 7.2, 8], glow: 1, lamp: 0 },
    dusk: { sky: '#ffe9c9', ground: '#ffc992', amb: 2.2, sun: '#ffd09a', pow: 2.8, dir: [6.6, 6.6, 6.2], glow: 1, lamp: 0.16 },
    night: { sky: '#868ef2', ground: '#7a6bd0', amb: 1.2, sun: '#aab4ff', pow: 0.6, dir: [3, 6.5, 8], glow: 1.3, lamp: 0.6 }
  };
  const periodOf = m => (m >= 1200 || m < 360 ? 'night' : m >= 1020 ? 'dusk' : 'day');
  // 坐下或躺下的位置（以家具自己的 0 度方向為準）
  const SEATS = {
    sofa: (w, d, i) => [0.56, d / 2 + (i ? 0.36 : -0.36), 0.5, 0, 'sit'],
    work: (w, d) => [w * 0.55, d - 0.22, 0.47, -90, 'sit'],
    'ergo-chair': (w, d) => [w / 2, d / 2 - 0.05, 0.53, -90, 'sit'],
    armchair: (w, d) => [w / 2, 0.48, 0.5, 90, 'sit'],
    beanbag: (w, d) => [w / 2 + 0.04, d / 2 + 0.12, 0.44, 90, 'sit'],
    'dining-table': (w, d, i) => [w * (i ? 0.72 : 0.28), d - 0.42, 0.48, -90, 'sit'],
    bed: (w, d, i) => [w * (i ? 0.73 : 0.27), 0.98, 0.72, 90, 'lie']
  };

  let renderer, scene, cam, hemi, sun, mats, lamps, floorAO, wallAO, sideAO, blobs, glows, grid, mark;
  const SHARED_SEATS = new Set(['sofa', 'bed', 'dining-table']);
  let rug = null, shell = null, shellKey = '', layoutKey = '', ok = false, pr = 1, slow = 0, busyUntil = 0;
  const objects = new Map(), folk = new Map(), thumbs = new Map();
  const mix = { sky: null, ground: null, sun: null, bg: null, amb: 0, pow: 0, dir: [0, 0, 0], glow: 1, lamp: 0 };
  const glowUniform = { value: 1 };

  const put = (o, x, y, z) => { o.position.set(x, z, y); return o; };                    // 遊戲座標 → three.js
  const geo = (p, o) => ({ solid: p.idx.length ? p.geometry(o) : null, glass: p.glass ? p.glass.geometry({ ao: false }) : null });

  function material(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
    m.onBeforeCompile = s => {
      s.uniforms.uGlow = glowUniform;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf;\nvarying vec3 vSurf;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf;\nuniform float uGlow;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vSurf.x * uGlow;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vSurf.z; reflectedLight.directDiffuse *= mix(1.0, vSurf.z, 0.45);');
    };
    m.customProgramCacheKey = () => 'toy';
    return m;
  }

  function mesh(g, o = {}) {
    const h = new THREE.Group();
    if (g.solid) { const a = new THREE.Mesh(g.solid, o.mat || mats.toy); a.castShadow = o.cast !== false; a.receiveShadow = o.receive !== false; h.add(a); h.solid = a; }
    if (g.glass) { const b = new THREE.Mesh(g.glass, mats.glass); b.renderOrder = 5; h.add(b); h.pane = b; }
    return h;
  }
  const free = h => h?.traverse(n => { if (n.geometry && !n.shared) n.geometry.dispose(); });

  function softCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function overlay(order) {                                       // 接觸陰影：疊在地板或牆上的一張半透明圖
    const c = softCanvas(8, 8), t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.renderOrder = order;
    return m;
  }
  // 用畫布的陰影功能畫柔邊方塊（Safari 不支援 filter，但支援 shadowBlur）
  function softRect(g, x, y, w, h, blur, alpha) {
    g.save();
    g.shadowColor = `rgba(58,30,20,${alpha})`; g.shadowBlur = blur; g.shadowOffsetX = 9999;
    g.fillStyle = '#000';
    g.fillRect(x - 9999, y, w, h);
    g.restore();
  }

  function init(canvas) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch { return false; }
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = true;
    scene = new THREE.Scene();
    cam = new THREE.Camera();
    cam.matrixAutoUpdate = false;
    hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
    sun = new THREE.DirectionalLight('#ffffff', 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.028;
    sun.shadow.bias = -0.0006;
    scene.add(hemi, sun, sun.target);
    mats = {
      toy: material(), front: material({ transparent: true, opacity: 0.2, depthWrite: false }),
      ghost: material({ transparent: true, opacity: 0.34, depthWrite: false }),
      hover: material({ emissive: '#ffcf70', emissiveIntensity: 0.16 }), select: material({ emissive: '#6fc4ff', emissiveIntensity: 0.2 }), clash: material({ emissive: '#ff3d3d', emissiveIntensity: 0.45 }),
      glass: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.08, depthWrite: false })
    };
    lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffb765', 0, 7, 1.7); l.visible = false; scene.add(l); return l; });
    floorAO = overlay(1); floorAO.rotation.x = -Math.PI / 2;
    wallAO = overlay(1); sideAO = overlay(1); sideAO.rotation.y = Math.PI / 2;
    scene.add(floorAO, wallAO, sideAO);
    // 人物腳下的影子與夜燈光暈共用一張放射漸層
    const c = softCanvas(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const dot = new THREE.CanvasTexture(c);
    blobs = Array.from({ length: 6 }, () => {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, color: '#3a1e14', transparent: true, opacity: 0.5, depthWrite: false }));
      b.rotation.x = -Math.PI / 2; b.renderOrder = 2; b.visible = false; scene.add(b); return b;
    });
    glows = Array.from({ length: 12 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
      s.renderOrder = 8; s.visible = false; scene.add(s); return s;
    });
    grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#2f7de1', transparent: true, opacity: 0.3, depthWrite: false }));
    grid.renderOrder = 3; scene.add(grid);
    mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false }));
    mark.rotation.x = -Math.PI / 2; mark.renderOrder = 3; mark.visible = false; scene.add(mark);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
    canvas.addEventListener('webglcontextrestored', () => { ok = true; });
    return ok = true;
  }

  // ── 房屋外殼 ──
  function buildShell(f, look, period) {
    if (shell) { scene.remove(shell); free(shell); }
    shell = new THREE.Group();
    const { w, d, hs } = f, low = f.wallMode === 'none', H = low ? 0.08 : WALL_H;
    const add = (p, x, y, z, turn = 0, o = {}) => { const h = mesh(geo(p, { ao: false, ...o.geo }), o); put(h, x, y, z); h.rotation.y = turn; shell.add(h); return h; };
    add(Models3D.slab(w, d, look, hs.shape === 'balcony'), 0, 0, 0, 0, { cast: false });
    add(Models3D.floor(w, d, hs.floorMat, look), 0, 0, 0, 0, { cast: false });
    // 開口位置：門在左牆前段，窗優先開在左牆，深度不夠時改開在後牆
    const doorY = Math.max(2.1, Math.min(5.25, d - 1.15)), doorW = 0.95, doorH = 2.05;
    const y0 = hs.pillar ? 2.72 : 1.95, sideWin = doorY - 0.3 - y0 >= 1.15;
    const win = sideWin ? { w: Math.min(2.3, doorY - 0.3 - y0), z: 1.24, h: 1.12 } : { w: Math.min(1.35, w * 0.32), z: 1.24, h: 0.76 };
    const wy = sideWin ? y0 + (doorY - 0.3 - y0 - win.w) / 2 : 0, wx = 0.65;
    const wallMat = f.xray ? mats.ghost : mats.toy;
    const sideHoles = [[d - doorY - doorW, d - doorY, 0, doorH]];
    if (sideWin) sideHoles.push([d - wy - win.w, d - wy, win.z, win.z + win.h]);
    const backHoles = sideWin ? [] : [[wx, wx + win.w, win.z, win.z + win.h]];
    const pulse = f.railGlow || f.xray;
    const upTo = [[0.06, w - 0.1, RAIL_LOW]];
    if (sideWin) upTo.push([0.06, w - 0.1, RAIL_HIGH]); else upTo.push([wx + win.w + 0.12, w - 0.1, RAIL_HIGH]);
    add(Models3D.wall(w, H, look, { holes: low ? [] : backHoles, mat: hs.wallMat, rails: low ? [] : upTo, glow: pulse }), 0, 0, 0, 0, { mat: wallMat, cast: false });
    const dr = d - doorY - doorW - 0.1, dl = d - doorY + 0.1;
    add(Models3D.wall(d, H, look, { holes: low ? [] : sideHoles, mat: hs.wallMat, shade: true, tMin: 0, rails: low ? [] : [[0.06, dr, RAIL_LOW], [dl, d - 0.06, RAIL_LOW]].filter(r => r[1] - r[0] > 0.2), glow: pulse }), 0, d, 0, Math.PI / 2, { mat: wallMat, cast: false });
    if (!low) {
      add(Models3D.doorLeaf(doorW, doorH, look.door), 0, doorY + doorW, 0, Math.PI / 2);
      const at = sideWin ? [0, wy + win.w, win.z, Math.PI / 2] : [wx, 0, win.z, 0];
      add(Models3D.windowFrame(win.w, win.h), ...at);
      add(Models3D.sky(win.w, win.h, period), ...at, { cast: false, receive: false });
      add(Models3D.blinds(win.w, win.h, (hs.blindsOpen ?? 80) / 100), ...at);
      if (f.xray) { add(Models3D.xrayPipes(w), 0, 0, 0, 0, { cast: false }); add(Models3D.xrayPipes(d), 0, d, 0, Math.PI / 2, { cast: false }); }
      for (const o of f.outlets) if (o.x < w - 0.25 && o.y < d - 0.25) add(Models3D.outlet(), o.y < 0.2 ? o.x : 0, o.y < 0.2 ? 0 : o.y > doorY - 0.2 && o.y < doorY + doorW + 0.2 ? doorY - 0.24 : o.y, o.z, o.y < 0.2 ? 0 : Math.PI / 2, { cast: false });
    }
    if (f.wallMode !== 'cutaway') {                               // 全牆：前方兩面做成半透明；去牆：四邊只留踢腳
      const o = { mat: low ? mats.toy : mats.front, cast: false, receive: low };
      add(Models3D.wall(w + 0.18, H, look, { tMin: -0.18 }), w, d, 0, Math.PI, o);
      add(Models3D.wall(d, H, look, { tMin: 0, shade: true }), w, 0, 0, -Math.PI / 2, o);
    }
    if (hs.cableRaceway) add(new Part().box(0.12, 0.05, 0.13, w - 0.24, 0.05, 0.045, '#ffc53d', { r: 0.014 }), 0, 0, 0);
    if (hs.pillar) add(Models3D.pillar(0.78, 0.58, low ? 0.08 : 2.62, look), 0.02, 1.92, 0);
    if (hs.shape === 'lshape') {
      const lw = Math.min(2.15, w * 0.28), ld = Math.min(1.75, d * 0.28), h = low ? 0.08 : f.wallMode === 'full' ? WALL_H : 0.5;
      add(new Part().box(0, 0, 0, lw, ld, h, look.wall2, { r: 0.02 }).box(-0.03, -0.03, h, lw + 0.06, ld + 0.06, 0.07, look.cap, { r: 0.03 }), w - lw, d - ld, 0, 0, { mat: f.wallMode === 'full' ? mats.front : mats.toy, cast: f.wallMode !== 'full' });
    }
    scene.add(shell);
    const pts = [];
    for (let x = 0; x <= w + 0.01; x += 0.5) pts.push(x, 0.036, 0, x, 0.036, d);
    for (let y = 0; y <= d + 0.01; y += 0.5) pts.push(0, 0.036, y, w, 0.036, y);
    grid.geometry.dispose();
    grid.geometry = new THREE.BufferGeometry();
    grid.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
    const R = Math.hypot(w, d) / 2 + 1.4, s = sun.shadow.camera;
    s.left = -R; s.right = R; s.top = R; s.bottom = -R; s.near = 1; s.far = 30; s.updateProjectionMatrix();
  }

  // ── 家具 ──
  // 碰撞盒離牆有 22 公分；畫面上把靠牆的家具貼齊牆面
  function snug(o) {
    let { x, y, dx, dy } = o;
    if (o.isPartition || (o.z || 0) > 0.1) return { x, y, dx, dy };
    if (o.isDlc) { if (o.id === 'safe') { dx += x; x = 0; } else { dy += y; y = 0; } } else { if (x <= 0.3) x = 0.02; if (y <= 0.3) y = o.isWall ? 0 : 0.02; }
    return { x, y, dx, dy };
  }
  function buildObject(o, f, look, box) {
    if (o.isPartition) {
      const g = f.doorGeo(o), g2 = g || { totalLen: Math.max(o.dx, o.dy), wallThick: 0.16, wallH: f.wallMode === 'none' ? 0.08 : 2.4 };
      const h = new THREE.Group(), side = o.dy > o.dx;
      h.add(mesh(geo(Models3D.partition(g2, look, o.cfg), { ao: false })));
      if (g && g.wallH > 1 && o.cfg.doorStyle !== 'open-arch') {
        const leaf = mesh(geo(Models3D.partitionDoor(g.doorW - 0.08, g.doorH - 0.04, o.cfg.doorStyle), { ao: false }));
        put(leaf, g.doorOffset + 0.04, 0.08, 0);
        h.add(leaf); h.leaf = leaf; h.leafAt = 0;
      }
      // 直向的隔間：模型沿 x 建好後轉 90 度，兩側厚度相同所以外觀不變
      if (side) { h.rotation.y = -Math.PI / 2; h.shift = [g2.wallThick, 0]; }
      return h;
    }
    const odd = (o.rot || 0) % 2 === 1, w = odd ? box.dy : box.dx, d = odd ? box.dx : box.dy, p = new Part();
    const make = M[o.id];
    const wallish = o.isDlc || o.isWall;
    p.at(-w / 2, -d / 2, 0, 0, 1, q => (make ? make(q, w, d, { look, h: o.dz }) : q.box(0, 0, 0, w, d, o.dz || 0.6, look.body2)));
    const h = mesh(geo(p, { floor: (o.z || 0) < 0.1 && !o.isWall, wall: false }));
    h.half = [w / 2, d / 2];
    if (wallish) h.hung = true;
    return h;
  }

  function placeObjects(f, look, now) {
    const seen = new Set();
    for (const o of f.objs) {
      const box = snug(o), c = o.cfg;
      const key = [f.stage, box.dx.toFixed(2), box.dy.toFixed(2), o.rot || 0, (o.z || 0) > 0.1, c ? [c.type, c.length, c.doorPos, c.doorStyle, f.wallMode] : ''].join();
      let h = objects.get(o.id);
      if (!h || h.key !== key) {
        if (h) { scene.remove(h); free(h); }
        h = buildObject(o, f, look, box);
        h.key = key; scene.add(h); objects.set(o.id, h);
      }
      seen.add(o.id);
      h.box = box; h.src = o;
      const lift = f.lift(o.id), z = (o.z || 0) + lift;
      if (o.isPartition) {
        put(h, box.x + (h.shift ? h.shift[0] : 0), box.y, z);
        if (h.leaf) {
          const open = c.doorOpen ? 1 : 0;
          h.leafAt += (open - h.leafAt) * Math.min(1, f.dt * 9);
          if (Math.abs(open - h.leafAt) > 0.004) busyUntil = now + 100;
          const g = f.doorGeo(o), s = c.doorStyle === 'glass-sliding';
          h.leaf.position.x = g.doorOffset + 0.04 - (s ? h.leafAt * Math.min(g.seg1Len - 0.08, g.doorW * 0.82) : 0);
          h.leaf.position.z = s ? -0.03 : 0.08;
          h.leaf.rotation.y = s ? 0 : h.leafAt * ((o.rot || 0) >= 2 ? 1 : -1) * (Math.PI / 2) * (h.shift ? -1 : 1);
        }
      } else {
        put(h, box.x + box.dx / 2, box.y + box.dy / 2, z);
        h.rotation.y = -(o.rot || 0) * Math.PI / 2;
      }
      const m = f.clash === o.id ? mats.clash : f.selected === o.id ? mats.select : f.hovered === o.id ? mats.hover : mats.toy;
      h.traverse(n => { if (n.isMesh && n.material !== mats.glass) n.material = m; });
    }
    for (const [id, h] of objects) if (!seen.has(id)) { scene.remove(h); free(h); objects.delete(id); }
  }

  // 地毯跟著茶几、單人沙發或沙發走
  function placeRug(f, look) {
    const R = Math.min(1.12, f.d * 0.2), key = f.stage + R.toFixed(2);
    if (!rug || rug.key !== key) {
      if (rug) { scene.remove(rug); free(rug); }
      rug = mesh(geo(Models3D.rug(R * 2, R * 2, look), { ao: false }), { cast: false }); rug.key = key; scene.add(rug);
    }
    const h = ['coffee-table', 'armchair', 'sofa', 'tv'].map(id => objects.get(id)).find(Boolean), b = h?.box, a = (h?.src.rot || 0) * Math.PI / 2;
    const out = !h ? 0 : h.src.id === 'coffee-table' ? 0 : h.src.id === 'armchair' ? 0.55 : 1.3, side = h?.src.id === 'armchair' ? a + Math.PI / 2 : a;
    const x = b ? b.x + b.dx / 2 + Math.cos(side) * out : f.w * 0.3, y = b ? b.y + b.dy / 2 + Math.sin(side) * out : f.d * 0.62;
    put(rug, Math.max(R + 0.08, Math.min(f.w - R - 0.1, x)) - R, Math.max(R + 0.08, Math.min(f.d - R - 0.1, y)) - R, 0);
    rug.visible = f.hs.floorMat !== 'zoned' && f.lived;
  }

  // ── 接觸陰影 ──
  function paintContact(f) {
    const { w, d } = f, k = 40;
    const start = (m, cw, ch) => {
      const c = m.material.map.image, W = Math.round(cw * k), H = Math.round(ch * k);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; m.material.map.dispose(); }
      const g = c.getContext('2d'); g.clearRect(0, 0, W, H); m.material.map.needsUpdate = true; m.scale.set(cw, ch, 1);
      return g;
    };
    const walls = f.wallMode !== 'none', H = WALL_H;
    let g = start(floorAO, w, d);
    if (walls) { softRect(g, -40, -40, w * k + 80, 40, 22, 0.42); softRect(g, -40, -40, 40, d * k + 80, 22, 0.42); }
    const rect = (x, y, a, b) => { softRect(g, x * k, y * k, a * k, b * k, 26, 0.34); softRect(g, x * k, y * k, a * k, b * k, 7, 0.4); };
    for (const h of objects.values()) {
      const o = h.src, b = h.box;
      if ((o.z || 0) > 0.1 || o.isWall) continue;
      const leggy = ['standing-desk', 'coffee-table', 'bicycle', 'work', 'garment-steamer', 'floor-lamp', 'dining-table', 'toy-train', 'ergo-chair', 'mahjong-table'].includes(o.id), i = leggy ? 0.22 : 0.05;
      if (o.id === 'safe') continue;
      if (o.id === 'work') { softRect(g, b.x * k, 0, b.dx * k, b.dy * 0.7 * k, 34, 0.26); continue; }
      if (o.id === 'storage') { rect(b.x, 0, b.dx, 0.56); continue; }
      if (o.id === 'family') { const pw = Math.min(0.92, b.dx * 0.42); rect(b.x, 0, b.dx, 0.56); rect(b.x + b.dx - pw, 0.5, pw, b.dy - 0.62); continue; }
      if (leggy) softRect(g, (b.x + i / 2) * k, (b.y + i / 2) * k, (b.dx - i) * k, (b.dy - i) * k, 30, 0.3); else rect(b.x + i, b.y + i, b.dx - 2 * i, b.dy - 2 * i);
    }
    if (f.hs.pillar) rect(0, 1.92, 0.8, 0.58);
    put(floorAO, w / 2, d / 2, 0.034);
    for (const [m, L, side] of [[wallAO, w, 0], [sideAO, d, 1]]) {
      m.visible = walls && !f.xray;
      if (!m.visible) continue;
      g = start(m, L, H);
      const flip = side ? a => L - a : a => a;                    // 左牆由前往後看，左右相反
      softRect(g, -40, H * k - 2, L * k + 80, 42, 20, 0.3);
      softRect(g, side ? L * k : -40, -40, 40, H * k + 80, 24, 0.34);
      for (const h of objects.values()) {
        const o = h.src, b = h.box, near = side ? b.x < 0.3 : b.y < 0.3;
        if (!near || o.isPartition && (side ? b.dx > b.dy : b.dy > b.dx) && false) continue;
        const a = side ? b.y : b.x, l = side ? b.dy : b.dx, x0 = side ? flip(a + l) : a, z0 = o.z || 0;
        const top = o.id === 'storage' ? 2.34 : o.id === 'work' || o.id === 'family' ? 0.92 : z0 + (o.dz || 0.6);
        if (o.id === 'safe') continue;
        softRect(g, x0 * k, (H - top) * k, l * k, (top - z0) * k, 18, 0.34);
        if (o.id === 'work') softRect(g, x0 * k, (H - 2.42) * k, l * k, 0.52 * k, 14, 0.36);
        if (o.id === 'family') softRect(g, x0 * k, (H - 2.46) * k, Math.min(1.74, l * 0.8) * k, 0.56 * k, 14, 0.36);
      }
      if (side && f.hs.pillar) softRect(g, flip(2.5) * k, 0, 0.58 * k, H * k, 18, 0.34);
    }
    put(wallAO, w / 2, 0.006, H / 2);
    put(sideAO, 0.006, d / 2, H / 2);
  }

  // ── 住戶與貓 ──
  function figure(id, look) {
    const key = JSON.stringify(look);
    let g = folk.get(id);
    if (g && g.key === key) return g;
    if (g) { scene.remove(g); free(g); }
    g = new THREE.Group(); g.key = key; g.n = {};
    const parts = Models3D.person(look);
    for (const k in parts) { const h = mesh(geo(parts[k], { floor: false })); g.n[k] = h; g.add(h); }
    const n = g.n;
    put(n.body, 0, 0, 0.3); put(n.head, 0, 0, 0.79); put(n.eyes, 0, 0, 0.94);
    put(n.armL, 0, 0.15, 0.65); put(n.armR, 0, -0.15, 0.65); put(n.legL, 0, 0.085, 0.36); put(n.legR, 0, -0.085, 0.36);
    put(n.sitL, 0, 0.085, 0.36); put(n.sitR, 0, -0.085, 0.36); put(n.cane, 0.2, -0.25, 0.44);
    g.scale.setScalar(look.size || 1);
    scene.add(g); folk.set(id, g);
    return g;
  }
  function placeFolk(f, now) {
    const seen = new Set();
    f.people.forEach((p, i) => {
      const g = figure(p.id, p.look), n = g.n, still = f.calm;
      seen.add(p.id);
      let { x, y, angle } = p, z = 0, pose = 'stand';
      const seatId = p.act?.objId || (p.act ? null : p.restAt), taken = f.people.slice(0, i).some(q => q.seated === seatId);
      const seat = seatId && (!taken || SHARED_SEATS.has(seatId)) && SEATS[seatId], h = seat && objects.get(seatId);
      p.seated = h ? seatId : null;
      if (h) {
        const [w, d] = h.half.map(v => v * 2);
        const [sx, sy, sz, turn, ps] = seat(w, d, taken), a = (h.src.rot || 0) * Math.PI / 2, u = sx - w / 2, v = sy - d / 2;
        x = h.box.x + h.box.dx / 2 + u * Math.cos(a) - v * Math.sin(a);
        y = h.box.y + h.box.dy / 2 + u * Math.sin(a) + v * Math.cos(a);
        z = sz; pose = ps; angle = turn * Math.PI / 180 + a;
      }
      const s = p.look.size || 1, walk = pose === 'stand' ? p.walk : 0, ph = p.phase, sit = pose !== 'stand';
      const breath = still ? 0 : Math.sin(now / 520 + i) * 0.008;
      const bob = Math.abs(Math.sin(ph)) * 0.035 * walk + breath * (1 - walk);
      g.rotation.set(0, -angle, 0);
      if (pose === 'lie') { g.rotation.order = 'YXZ'; g.rotation.z = Math.PI / 2; }
      const drop = sit ? -0.3 * s : 0;                              // 坐下時以臀部對齊椅面
      if (pose === 'lie') put(g, x - Math.cos(angle) * 0.0 + Math.cos(angle) * 0.35, y + Math.sin(angle) * 0.35, z); else put(g, x, y, z + drop + bob);
      n.legL.visible = n.legR.visible = pose !== 'sit'; n.sitL.visible = n.sitR.visible = pose === 'sit';
      n.legL.rotation.z = Math.sin(ph) * 0.6 * walk; n.legR.rotation.z = -Math.sin(ph) * 0.6 * walk;
      const busy = p.act && !still ? Math.sin(now / 130 + i) * 0.22 : 0;
      const raise = p.act && pose !== 'lie' ? 0.75 : 0;
      n.armL.rotation.z = -Math.sin(ph) * 0.55 * walk + raise + busy; n.armR.rotation.z = Math.sin(ph) * 0.55 * walk + raise - busy;
      n.head.rotation.y = still || walk > 0.2 ? 0 : Math.sin(now / 1400 + i * 2) * 0.16; n.eyes.rotation.y = n.head.rotation.y;
      const shut = pose === 'lie' || (!still && (now + i * 900) % 3400 < 130);
      n.eyes.scale.y = shut ? 0.16 : 1;
      n.cane.visible = Boolean(p.look.cane) && pose === 'stand' && !p.act;
      n.cane.rotation.z = Math.sin(ph) * 0.3 * walk;
      const b = blobs[i];
      b.visible = pose === 'stand'; put(b, x, y, 0.04); b.scale.setScalar(0.78 * s);
      p.top = [x, y, pose === 'stand' ? 1.24 * s : z + (pose === 'lie' ? 0.35 : 0.95 * s)];
    });
    for (let i = f.people.length; i < blobs.length; i++) blobs[i].visible = false;
    for (const [id, g] of folk) if (id !== 'cat' && id !== 'vac' && !seen.has(id)) { scene.remove(g); free(g); folk.delete(id); }

    const extra = (id, on, key, make) => {
      let g = folk.get(id);
      if (g && (!on || g.key !== key)) { scene.remove(g); free(g); folk.delete(id); g = null; }
      if (on && !g) { g = mesh(geo(make())); g.key = key; scene.add(g); folk.set(id, g); }
      return g;
    };
    const cat = extra('cat', Boolean(f.cat), String(f.cat?.sleep), () => Models3D.catShape(new Part(), '#f0a04b', '#fff4e2', f.cat.sleep));
    if (cat) { put(cat, f.cat.x, f.cat.y, f.cat.z); cat.rotation.y = -(f.cat.angle - Math.PI / 2); if (!f.calm) cat.scale.y = 1 + Math.sin(now / 700) * 0.018; const b = blobs[4]; b.visible = f.cat.z < 0.1; put(b, f.cat.x, f.cat.y, 0.041); b.scale.setScalar(0.62); }
    const vac = extra('vac', Boolean(f.vac), '', () => { const p = new Part(); p.at(-0.21, -0.21, 0, 0, 1, q => M['robot-vac'](q, 0.42, 0.42)); return p; });
    if (vac) { put(vac, f.vac.x, f.vac.y, 0.03); vac.rotation.y = -Math.atan2(f.vac.vy, f.vac.vx); const b = blobs[5]; b.visible = true; put(b, f.vac.x, f.vac.y, 0.04); b.scale.setScalar(0.6); }
  }

  // ── 光線：日夜以平滑過渡切換 ──
  function light(f, now) {
    const m = MOOD[periodOf(f.minutes)], k = mix.sky && !f.calm ? 1 - Math.exp(-f.dt * 5) : 1;
    let gap = 0;
    for (const n of ['sky', 'ground', 'sun', 'bg']) {
      const c = new THREE.Color(n === 'bg' ? f.plan ? '#1d4f9f' : BACKDROP[periodOf(f.minutes)] : m[n]);
      if (!mix[n]) mix[n] = c.clone();
      gap = Math.max(gap, Math.abs(mix[n].r - c.r), Math.abs(mix[n].b - c.b));
      mix[n].lerp(c, k);
    }
    for (const n of ['amb', 'pow', 'glow', 'lamp']) { gap = Math.max(gap, Math.abs(mix[n] - m[n])); mix[n] += (m[n] - mix[n]) * k; }
    m.dir.forEach((v, i) => { mix.dir[i] += (v - mix.dir[i]) * k; });
    if (gap > 0.004) busyUntil = Math.max(busyUntil, now + 120);
    hemi.color.copy(mix.sky); hemi.groundColor.copy(mix.ground); hemi.intensity = mix.amb;
    sun.color.copy(mix.sun); sun.intensity = mix.pow;
    glowUniform.value = mix.glow;
    renderer.setClearColor(mix.bg, 1);
    const { w, d } = f, L = 14, n = Math.hypot(...mix.dir);
    put(sun.target, w / 2, d / 2, 0.6);
    put(sun, w / 2 + mix.dir[0] / n * L, d / 2 + mix.dir[1] / n * L, 0.6 + mix.dir[2] / n * L);

    // 會發光的家具：最多四盞真正照亮房間，其餘只有光暈
    const spots = [], at = (h, u, v, z) => { const [a, b] = [h.box.x + h.box.dx / 2, h.box.y + h.box.dy / 2]; return [a + u, b + v, (h.src.z || 0) + z]; };
    for (const h of objects.values()) {
      const o = h.src, id = o.id;
      if (id === 'floor-lamp') spots.push([...at(h, 0, 0, 1.38), '#ffb35c', 26, 1.9]);
      if (id === 'night-chest') spots.push([...at(h, 0, -h.box.dy * 0.26, 0.95), '#ffb35c', 14, 1.3]);
      if (id === 'safe') spots.push([0.45, h.box.y + h.box.dy / 2, 0.75, '#ffb84d', 15, 1.5]);
      if (id === 'family') spots.push([h.box.x + h.box.dx - 0.42, 1.12, 1.5, '#ffbe6e', 16, 1.2]);
      if (id === 'work') spots.push([h.box.x + h.box.dx * 0.62, 0.55, 1.2, '#7fd0ff', 8, 1.3]);
      if (id === 'neon-sign') spots.push([...at(h, 0, 0.35, 0.2), '#ff7ad0', 10, 1.9]);
      if (id === 'rgb-pc-rig') spots.push([...at(h, 0, 0.3, 0.3), '#9a7bff', 8, 1.5]);
      if (id === 'aqua-tank') spots.push([...at(h, 0, 0.1, 0.3), '#5cf0c8', 7, 1.2]);
      if (id === 'figure-cab') spots.push([...at(h, 0, 0.35, 1.0), '#ffe0a0', 9, 1.7]);
      if (id === 'track-spot') spots.push([...at(h, 0, 0.4, -0.15), '#ffd9a0', 14, 1.6]);
      if (id === 'projector' || id === 'tv') spots.push([...at(h, 0.3, 0, 0.8), '#8ad4ff', 8, 1.5]);
    }
    if (!spots.length) spots.push([w / 2, d / 2, 2.4, '#ffd9a8', 16, 0]);     // 空屋也留一盞頂燈
    spots.sort((a, b) => b[4] - a[4]);
    const on = mix.lamp > 0.02;
    lamps.forEach((l, i) => {
      const s = spots[i];
      l.visible = on;
      if (!on) return;
      if (s) { put(l, s[0], s[1], s[2]); l.color.set(s[3]); }
      l.intensity = s ? s[4] * mix.lamp : 0;
    });
    glows.forEach((g, i) => {
      const s = spots[i];
      g.visible = Boolean(on && s && s[5]);
      if (g.visible) { put(g, s[0], s[1], s[2]); g.material.color.set(s[3]); g.material.opacity = 0.42 * mix.lamp; g.scale.setScalar(s[5]); }
    });
  }

  // 用與 2D 圖層相同的投影公式組成相機矩陣，兩層才會對齊
  function aim(c, W, H) {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch), D = c.dist;
    const row = (a, b, z) => [a, z, b, -(a * c.cx + b * c.cy)];                    // three 的座標順序是 x、z(高)、y
    const X = row(cy, -sy, 0), Y = row(-sy * sp, -cy * sp, cp), Z = row(sy * cp, cy * cp, sp);
    cam.matrixWorldInverse.set(...X, ...Y, Z[0], Z[1], Z[2], Z[3] - D, 0, 0, 0, 1);
    cam.matrixWorld.copy(cam.matrixWorldInverse).invert();
    cam.matrix.copy(cam.matrixWorld);
    const n = Math.max(1, D - 14), F = D + 16, s = c.scale * D;
    cam.projectionMatrix.set(2 * s / W, 0, -(2 * c.ox / W - 1), 0, 0, 2 * s / H, -(1 - 2 * c.oy / H), 0, 0, 0, (F + n) / (n - F), 2 * F * n / (n - F), 0, 0, -1, 0);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  function draw(f) {
    if (!ok) return false;
    const now = f.now, look = LOOK[f.stage] || LOOK.starter, period = periodOf(f.minutes), hs = f.hs;
    const base = Math.min(2, window.devicePixelRatio || 1);
    pr = Math.min(pr || base, base);
    const sharp = f.live ? pr : base;                                             // 降低解析度只用在會動的時候，靜止畫面一律最清楚
    if (f.W !== draw.W || f.H !== draw.H || sharp !== draw.pr) {
      renderer.setPixelRatio(sharp); renderer.setSize(f.W, f.H, false);
      draw.W = f.W; draw.H = f.H; draw.pr = sharp;
    }
    const sk = [f.stage, period, f.w, f.d, f.wallMode, f.xray, f.railGlow, hs.shape, hs.floorMat, hs.wallMat, hs.pillar, hs.cableRaceway, hs.blindsOpen].join();
    const fresh = sk !== shellKey;
    if (fresh) { buildShell(f, look, period); shellKey = sk; }
    placeObjects(f, look, now);
    placeRug(f, look);
    const lk = f.objs.map(o => `${o.id}:${o.x.toFixed(2)}:${o.y.toFixed(2)}:${o.dx}:${o.dy}:${(o.z || 0) > 0.1}`).join('|');
    if (fresh || lk !== layoutKey) { paintContact(f); layoutKey = lk; }
    placeFolk(f, now);
    light(f, now);
    grid.visible = f.grid;
    const m = f.selected && objects.get(f.selected);
    mark.visible = Boolean(m && !m.src.isWall);
    if (mark.visible) {
      const b = m.box, z = (m.src.z || 0) > 0.1 ? m.src.z + 0.004 : 0.037;
      put(mark, b.x + b.dx / 2, b.y + b.dy / 2, z); mark.scale.set(b.dx + 0.18, b.dy + 0.18, 1);
      mark.material.color.set(f.clash === f.selected ? '#ff4d4d' : '#4bb6ff');
    }
    aim(f.cam, f.W, f.H);
    const t0 = performance.now();
    renderer.render(scene, cam);
    // 跟不上時逐步降低解析度，不降低畫面內容
    if (f.live && f.dt > 0.036) { if (++slow > 24 && pr > 0.6) { pr = Math.max(0.6, pr * 0.8); slow = 0; } } else slow = Math.max(0, slow - 1);
    draw.ms = performance.now() - t0;
    return true;
  }

  // 商城與快捷欄的小圖：直接拍攝同一個模型
  function thumb(id, stage = 'starter') {
    const key = id + stage;
    if (!ok) return '';
    if (thumbs.has(key)) return thumbs.get(key);
    const size = 144, item = V4_SHOP_CATALOG.find(m => m.id === id), dims = thumb.dims[id] || (item ? [item.dx, item.dy, item.dz] : [1, 1, 1]), p = new Part(), look = LOOK[stage];
    let [w, d, h] = dims;
    if (M[id]) p.at(-w / 2, -d / 2, 0, 0, 1, q => M[id](q, w, d, { look, h }));
    else if (id === 'partition') p.at(-1, 0, 0, 0, 1, q => { const g = { totalLen: 2, wallThick: 0.16, wallH: 2.2 }; const s = Models3D.partition(g, look, { type: 'solid' }); q.pos.push(...s.pos); q.nor.push(...s.nor); q.col.push(...s.col); q.mat.push(...s.mat); q.idx.push(...s.idx); });
    else return '';
    const s2 = new THREE.Scene(), hemi2 = new THREE.HemisphereLight('#eef6ff', '#ffe9cf', 2.6), sun2 = new THREE.DirectionalLight('#fff1d6', 2.4);
    put(sun2, 3, 6, 6); const g = mesh(geo(p)); s2.add(hemi2, sun2, sun2.target, g);
    // 依投影後的外框置中縮放
    const yaw = 0.62 + (['sofa', 'tv', 'projector', 'safe'].includes(id) ? 0.35 : 0), pit = 0.5, c = { yaw, pitch: pit, cx: 0, cy: 0, dist: 14, scale: 1, ox: 0, oy: 0 };
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const each = q => { for (let i = 0; i < q.pos.length; i += 3) { const [x, y, z] = [q.pos[i], q.pos[i + 1], q.pos[i + 2]], rx = x * Math.cos(yaw) - y * Math.sin(yaw), ry = x * Math.sin(yaw) + y * Math.cos(yaw), k = 14 / (14 - ry * Math.cos(pit) - z * Math.sin(pit)), sx = rx * k, sy = (ry * Math.sin(pit) - z * Math.cos(pit)) * k; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } };
    each(p); if (p.glass) each(p.glass);
    c.scale = size * 0.9 / Math.max(x1 - x0, y1 - y0);
    c.ox = size / 2 - (x0 + x1) / 2 * c.scale; c.oy = size / 2 - (y0 + y1) / 2 * c.scale;
    aim(c, size, size);
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), px = new Uint8Array(size * size * 4), keep = glowUniform.value;
    glowUniform.value = 1;
    renderer.setRenderTarget(rt); renderer.setClearColor('#000000', 0); renderer.clear(); renderer.render(s2, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    renderer.setRenderTarget(null); glowUniform.value = keep; rt.dispose(); free(g);
    const cv = softCanvas(size, size), g2 = cv.getContext('2d'), im = g2.createImageData(size, size), sr = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const a = ((size - 1 - y) * size + x) * 4, b = (y * size + x) * 4, al = px[a + 3] / 255 || 1;
      for (let q = 0; q < 3; q++) im.data[b + q] = sr(Math.min(1, px[a + q] / 255 / al));
      im.data[b + 3] = px[a + 3];
    }
    g2.putImageData(im, 0, 0);
    const url = cv.toDataURL('image/png');
    thumbs.set(key, url);
    return url;
  }
  thumb.cached = (id, stage) => thumbs.get(id + stage) || '';
  thumb.dims = {
    work: [2, 1.05, 1.55], family: [2.3, 1.55, 1.25], storage: [1.4, 0.82, 2.35], safe: [0.35, 1.35, 1.05], shower: [1.45, 1.55, 2.15],
    sofa: [1.2, 2, 0.95], tv: [0.72, 1.4, 1.15], bed: [2.2, 1.85, 1.05], cart: [0.75, 0.65, 0.85], plant: [0.65, 0.65, 1.45]
  };


  return { init, draw, thumb, periodOf, BACKDROP, get ok() { return ok; }, get canvas() { return renderer?.domElement; }, busy: now => now < busyUntil, debug: () => ({ renderer, scene, objects, pr, ms: draw.ms }) };
})();
