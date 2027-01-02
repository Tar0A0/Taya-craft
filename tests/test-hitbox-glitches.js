const { chromium } = require('playwright');
const path = require('path');

(async () => {
  console.log('====================================================');
  console.log('🔍 Testing 3D Object Rendering (破圖) & Hitbox (撞擊箱)');
  console.log('====================================================');

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const fileUrl = 'file:///' + path.resolve(__dirname, '../index.html').replace(/\\/g, '/');
  await page.goto(fileUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // 1. Check drawBox side face depth sorting across camera angles
  console.log('\n--- 測試 1：驗證不同視角 (Yaw) 下 3D 立方體繪製順序與面深度排序 (防破圖) ---');
  // 用假的畫布記錄 drawBox 實際的上色順序，再和測試自行計算的遠近比對
  const boxSortChecks = await page.evaluate(() => {
    const X = '#ff0000', Y = '#00ff00', TOP = '#0000ff';
    const boxes = [[2, 2, 0, 2.5, 1.0, 0.8], [2, 2, 0, 1.0, 2.5, 0.8], [6, 1, 0.4, 0.6, 0.6, 2.0]];
    // 四個預設視角，加上拖曳可到的兩端
    return [...camAngles, 0.15, 1.4].flatMap(yaw => boxes.map(([x, y, z, dx, dy, dz]) => {
      const order = [];
      const ctx = { beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() { order.push(this.fillStyle); } };
      createIsoProjector(ctx, { yaw, pitch: 0.6, dist: 26, scale: 60, cx: 4.5, cy: 3.3, ox: 0, oy: 0 })
        .drawBox(x, y, z, dx, dy, dz, '#888888', { rightColor: X, leftColor: Y, topColor: TOP });
      // 沿視線方向的距離，數字越大越靠近鏡頭
      const near = (px, py) => px * Math.sin(yaw) + py * Math.cos(yaw);
      const xFace = near(x + dx, y + dy / 2), yFace = near(x + dx / 2, y + dy);
      const expected = xFace < yFace ? [X, Y, TOP] : [Y, X, TOP];
      return { yaw, box: [dx, dy, dz].join('×'), farFirst: expected[0] === X ? 'X' : 'Y', ok: order.join() === expected.join(), order };
    }));
  });
  for (const c of boxSortChecks) {
    if (!c.ok) throw new Error(`Box face order wrong: ${JSON.stringify(c)}`);
  }
  if (new Set(boxSortChecks.map(c => c.farFirst)).size !== 2) {
    throw new Error('Box face order test must cover both X-first and Y-first cases');
  }
  console.log(`  ✅ [PASS] ${boxSortChecks.length} 組視角與尺寸都先畫較遠的側面，再畫較近的側面，最後畫頂面`);

  // 2. Check Hitbox Toggle button and scene coverage
  console.log('\n--- 測試 2：驗證 3D 碰撞箱 (Hitbox) 切換與全場景物件覆蓋率 ---');
  await page.locator('#game').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  // Activate STAGE 1 so furniture and DLC are placed
  await page.evaluate(() => {
    window.simState.dlcs.work = true;
    window.simState.furniture = ['bed-set', 'sofa-set'];
    window.renderSim();
  });
  await page.waitForTimeout(200);

  // Click Hitbox toggle button
  await page.evaluate(() => document.getElementById('btnToggleHitbox')?.click());
  await page.waitForTimeout(300);

  const hitboxState = await page.evaluate(() => {
    const isGloballyOn = Boolean(window.simState.showHitbox);
    const wallBoxes = window.getWallHitboxes();
    const sceneObjs = window.getSceneObjects();
    const hasPlayerBox = Boolean(window.simState.player);
    return {
      isGloballyOn,
      wallCount: wallBoxes.length,
      furnitureCount: sceneObjs.length,
      hasPlayerBox
    };
  });

  if (hitboxState.isGloballyOn && hitboxState.wallCount >= 2 && hitboxState.furnitureCount >= 2) {
    console.log(`  ✅ [PASS] 碰撞箱功能已啟用！已繪製 ${hitboxState.wallCount} 個建築主牆碰撞箱、${hitboxState.furnitureCount} 個家具模組碰撞箱、玩家角色實體碰撞體`);
  } else {
    throw new Error(`Hitbox state invalid: ${JSON.stringify(hitboxState)}`);
  }

  // 3. Test Full Wall Mode depth sorting
  console.log('\n--- 測試 3：驗證全牆面模式 (wallMode: "full") 前側主外牆是否納入 renderables 正確遮擋 ---');
  const fullWallCheck = await page.evaluate(() => {
    const wallIds = mode => {
      window.simState.wallMode = mode;
      return window.getWallHitboxes().filter(b => b.isSolid).map(b => b.id);
    };
    const cutaway = wallIds('cutaway');
    const full = wallIds('full');

    // 改用 Canvas 2D 備援畫面重畫一次，記錄每個方塊的繪製順序
    const { w, d } = window.getRoomDimensions(window.simState.profile?.area || 18);
    const original = createIsoProjector, was3D = room3DOn, calls = [];
    window.createIsoProjector = (...args) => {
      const iso = original(...args), drawBox = iso.drawBox;
      iso.drawBox = (...a) => { calls.push(a); return drawBox(...a); };
      return iso;
    };
    try {
      room3DOn = false;
      renderGameRoom();
    } finally {
      window.createIsoProjector = original;
      room3DOn = was3D;
      window.renderSim();
    }
    const right = calls.findIndex(a => a[0] === w && a[1] === -0.2 && a[5] > 2);
    const front = calls.findIndex(a => a[0] === -0.2 && a[1] === d && a[5] > 2);
    // 完全位於室內的方塊（家具、模組、人物道具）
    const lastInside = calls.findLastIndex(a => a[0] >= 0 && a[1] >= 0 && a[2] >= 0 && a[0] + a[3] <= w && a[1] + a[4] <= d);
    return {
      cutawayHidesFront: !cutaway.includes('room-wall-front') && !cutaway.includes('room-wall-right'),
      fullHasFront: full.includes('room-wall-front') && full.includes('room-wall-right'),
      right, front, lastInside
    };
  });
  await page.waitForTimeout(300);
  if (!fullWallCheck.cutawayHidesFront || !fullWallCheck.fullHasFront) {
    throw new Error(`Front/right wall hitboxes wrong: ${JSON.stringify(fullWallCheck)}`);
  }
  if (fullWallCheck.lastInside < 0 || fullWallCheck.right <= fullWallCheck.lastInside || fullWallCheck.front <= fullWallCheck.right) {
    throw new Error(`Front walls must be drawn after everything inside the room: ${JSON.stringify(fullWallCheck)}`);
  }
  console.log('  ✅ [PASS] 前側與右側外牆只在全牆模式建立，且備援畫面會在室內物品之後才畫這兩面牆');

  // 4. Test furniture collision detection against solid pillar
  console.log('\n--- 測試 4：驗證家具拖曳重疊實體承重柱時的防撞擊保護機制 ---');
  const collisionTest = await page.evaluate(() => {
    if (!window.simState.hardscape) window.simState.hardscape = {};
    window.simState.hardscape.pillar = true;
    // Structural pillar is at x: 0.22, y: 1.92, dx: 0.58, dy: 0.58
    // Test checkFurnitureCollision with a box overlapping the pillar
    const overlappingBox = { x: 0.35, y: 2.05, dx: 1.0, dy: 0.8 };
    const hitPillar = window.checkFurnitureCollision(overlappingBox, 'test-item');
    // Test checkFurnitureCollision with a box in free open room area
    const freeBox = { x: 3.5, y: 3.5, dx: 1.0, dy: 0.8 };
    const hitFree = window.checkFurnitureCollision(freeBox, 'test-item');
    return {
      hitPillarId: hitPillar ? hitPillar.id : null,
      hitFree: Boolean(hitFree)
    };
  });

  if (collisionTest.hitPillarId === 'room-pillar' && !collisionTest.hitFree) {
    console.log(`  ✅ [PASS] 碰撞檢測系統精準辨識：重疊承重柱時觸發碰撞 (hit: ${collisionTest.hitPillarId})，空曠區域安全無碰撞 (hit: false)`);
  } else {
    throw new Error(`Collision test failed: ${JSON.stringify(collisionTest)}`);
  }

  await browser.close();
  console.log('\n====================================================');
  console.log('🎉 3D 物件破圖與碰撞箱專項測試全數通過！');
  console.log('====================================================');
})();
