// ═══ TAYACRAFT 家具互動內容（item-actions.js）═══
// 每件物品一筆：動作名稱、完成後的說明、數值變化、花費時間（分鐘）、動畫長度與音效。
// 人物姿勢、手上道具與家具反應寫在 room3d-acts.js，兩邊以同一個物品代號對應。
// kind 對應快速行動與每日委託的六種分類；cost 為負數代表賺到的點數。
const ITEM_ACTIONS = {
  // 四個 TAYA 模組
  work: { kind: 'work', label: '接案打字', text: '坐進工作桌趕完一份提案，收到尾款。', changes: { energy: -7, hunger: -5, fun: 2, hygiene: -1 }, cost: -130, minutes: 90, ms: 4200, snd: 't2100 .03 0;t1900 .03 .1;t2200 .03 .19;t1800 .03 .33;s1320 .18 .5' },
  family: { kind: 'eat', label: '煮火鍋', text: '中島擺上一鍋熱湯，大家圍過來邊煮邊聊。', changes: { hunger: 46, energy: 8, social: 14 }, cost: 12, minutes: 35, ms: 4600, snd: 'n500 .5 0;s392 .12 .1;s523 .2 .3' },
  storage: { kind: 'relax', label: '把雜物歸位', text: '紙箱全部收進頂天立地的收納牆，地板空出來了。', changes: { fun: 38, social: 6, energy: 2 }, cost: 0, minutes: 45, ms: 4000, snd: 'q140 .1 0;q180 .1 .22;s784 .16 .5' },
  safe: { kind: 'relax', label: '扶著練起身', text: '扶穩把手慢慢起身，腳邊的地燈跟著一盞盞亮起。', changes: { energy: 12, hygiene: 6, fun: 4 }, cost: 0, minutes: 15, ms: 4200, snd: 's440 .14 0;s554 .14 .2;s659 .14 .4;s880 .26 .6' },

  // 六件基礎家具
  shower: { kind: 'shower', label: '洗熱水澡', text: '沖掉一身疲憊，頭髮還冒著熱氣。', changes: { hygiene: 45, energy: -2, fun: 4 }, cost: 0, minutes: 30, ms: 4800, snd: 'n2600 1.1 0' },
  sofa: { kind: 'relax', label: '窩著看小說', text: '翻完兩章，正好停在最想知道結局的地方。', changes: { fun: 28, social: 4, energy: -3 }, cost: 0, minutes: 45, ms: 4600, snd: 'n3800 .09 0;n3400 .09 .45' },
  tv: { kind: 'relax', label: '看電視', text: '', changes: { fun: 24, social: 4, energy: -2 }, cost: 0, minutes: 40, ms: 4600, snd: 'q880 .05 0;q1175 .05 .08;n900 .2 .16',
    states: ['轉到海邊公路的旅遊節目，開始想請假。', '足球賽踢到延長賽，看得手心冒汗。', '料理節目正在教番茄燉飯，肚子跟著餓了。'] },
  bed: { kind: 'sleep', label: '睡一覺', text: '蓋好棉被一路睡到自然醒。', changes: { energy: 45, hunger: -9, hygiene: -3, fun: 4 }, cost: 0, minutes: 180, ms: 5200, snd: 's330 .35 0;s262 .4 .4;s196 .6 .85' },
  cart: { kind: 'eat', label: '切水果', text: '切了一盤蘋果，端著推車走到哪吃到哪。', changes: { hunger: 18, hygiene: -1, fun: 4 }, cost: 6, minutes: 10, ms: 3600, snd: 'q320 .03 0;q320 .03 .16;q320 .03 .32;q320 .03 .48' },
  plant: { kind: 'relax', label: '幫琴葉榕澆水', text: '土壤喝飽水，新葉又往上抽了一點。', changes: { fun: 12, energy: 3 }, cost: 0, minutes: 8, ms: 3800, snd: 's1200 .05 0;s1500 .05 .13;s1100 .05 .24;s1700 .05 .38' },

  // 電競與科技
  'standing-desk': { kind: 'work', label: '升桌站著回信', text: '桌面升高，站著回完十封信，腰輕鬆多了。', changes: { energy: -4, hunger: -4, fun: 1 }, cost: -45, minutes: 40, ms: 4600, snd: 'w180-360 .7 0;t2000 .03 .8;t2200 .03 .9' },
  'rgb-pc-rig': { kind: 'relax', label: '打一場排位賽', text: '最後一波團戰翻盤，積分終於升上去。', changes: { fun: 34, energy: -8, social: 6 }, cost: 0, minutes: 50, ms: 4600, snd: 'q440 .07 0;q554 .07 .1;q659 .07 .2;q880 .24 .3' },
  'ergo-chair': { kind: 'relax', label: '坐著轉三圈', text: '頭有點暈，不過靈感真的轉出來了。', changes: { fun: 10, energy: 6 }, cost: 0, minutes: 5, ms: 3600, snd: 'w300-900 .45 0;w900-300 .5 .5' },
  pegboard: { kind: 'chat', label: '戴耳機開語音', text: '從洞洞板拿下耳機，和朋友聊到忘記時間。', changes: { social: 26, fun: 10, energy: -2 }, cost: 0, minutes: 30, ms: 4200, snd: 's587 .1 0;s880 .16 .12' },
  'monitor-bar': { kind: 'work', label: '調螢幕掛燈', text: '', changes: { energy: 6, fun: 2 }, cost: 0, minutes: 3, ms: 2800, snd: 't1500 .02 0;t1700 .02 .12;t1900 .02 .24',
    states: ['掛燈調到最亮，桌面看得一清二楚。', '亮度降到一半，眼睛舒服多了。', '只留微光，夜裡趕工也不刺眼。'] },

  // 收藏與娛樂
  'figure-cab': { kind: 'relax', label: '重排公仔隊形', text: '把限量款換到正中央，退後兩步看了很久。', changes: { fun: 20, energy: -1 }, cost: 0, minutes: 20, ms: 4000, snd: 't1300 .04 0;t1560 .04 .3;s2093 .25 .6' },
  'vinyl-player': { kind: 'relax', label: '放黑膠跳舞', text: '唱針落下，整首歌都在客廳轉圈。', changes: { fun: 30, energy: -6, social: 5 }, cost: 0, minutes: 20, ms: 5400, snd: 'n4200 .3 0;s392 .16 .25;s494 .16 .45;s587 .16 .65;s494 .16 .85;s659 .3 1.05' },
  'mahjong-table': { kind: 'chat', label: '洗牌開一圈', text: '東風起手就聽牌，最後自摸一底。', changes: { social: 34, fun: 18, energy: -6 }, cost: -8, minutes: 60, ms: 4600, snd: 'q900 .02 0;q1100 .02 .07;q800 .02 .13;q1200 .02 .2;q950 .02 .27;q1050 .02 .35' },
  beanbag: { kind: 'relax', label: '陷進去滑手機', text: '說好只滑五分鐘，結果看完三十支短片。', changes: { fun: 22, energy: 8, social: 4 }, cost: 0, minutes: 35, ms: 4400, snd: 'n300 .35 0;s1568 .06 .5;s1568 .06 .7' },
  'coffee-table': { kind: 'relax', label: '拿手把闖關', text: '坐在地上挑戰魔王，第七次終於過關。', changes: { fun: 32, energy: -5 }, cost: 0, minutes: 40, ms: 4400, snd: 'q523 .06 0;q784 .06 .08;q523 .06 .2;q1046 .16 .28' },
  armchair: { kind: 'relax', label: '織圍巾', text: '毛線球滾到地上，圍巾又長了一截。', changes: { fun: 18, energy: 8 }, cost: 0, minutes: 50, ms: 4800, snd: 't2600 .02 0;t2400 .02 .2;t2600 .02 .4;t2400 .02 .6' },
  'dining-table': { kind: 'eat', label: '坐下來吃晚餐', text: '三菜一湯擺滿桌，每個人都多添了半碗飯。', changes: { hunger: 40, social: 18, hygiene: -1 }, cost: 14, minutes: 45, ms: 4600, snd: 's1760 .07 0;s1976 .07 .15;s1760 .07 .5' },
  'night-chest': { kind: 'relax', label: '寫日記', text: '拉開抽屜拿出日記本，記下今天最好笑的一件事。', changes: { fun: 12, energy: 6 }, cost: 0, minutes: 15, ms: 4200, snd: 'w220-160 .18 0;n5000 .08 .3;n5200 .08 .45;n4800 .08 .62' },
  bicycle: { kind: 'relax', label: '踩腳踏車暖身', text: '原地踩了兩公里，籃子裡還放著等等要去買菜的袋子。', changes: { energy: -10, fun: 16, hunger: -6 }, cost: 0, minutes: 25, ms: 4400, snd: 's2637 .07 0;s2637 .22 .12;t700 .03 .5;t700 .03 .7' },
  'kids-tent': { kind: 'chat', label: '鑽帳篷說故事', text: '拿手電筒照著臉，說完鬼故事換大人自己怕黑。', changes: { fun: 24, social: 20, energy: -4 }, cost: 0, minutes: 30, ms: 4600, snd: 'w500-260 .5 0;w260-560 .5 .55' },
  'toy-train': { kind: 'relax', label: '開小火車', text: '小火車載著積木在地板來回一趟，嗚嗚進站。', changes: { fun: 18, social: 6 }, cost: 0, minutes: 15, ms: 4600, snd: 'q740 .12 0;q740 .3 .16;n1200 .07 .6;n1200 .07 .8' },
  projector: { kind: 'relax', label: '關燈看電影', text: '片尾名單跑完，爆米花也剛好見底。', changes: { fun: 36, social: 10, energy: -4, hunger: 6 }, cost: 5, minutes: 110, ms: 5400, snd: 'w110-220 .8 0;s330 .3 .7;s440 .5 1' },

  // 生活與家電
  'kitchen-island-suite': { kind: 'eat', label: '煎牛排', text: '帥氣甩鍋翻面，五分熟，切開還是粉紅色。', changes: { hunger: 42, fun: 8, hygiene: -3 }, cost: 18, minutes: 30, ms: 4600, snd: 'n6200 .9 0;q200 .06 .5' },
  'fridge-2d': { kind: 'eat', label: '翻冰箱找布丁', text: '最後一個布丁沒寫名字，那就不客氣了。', changes: { hunger: 14, fun: 8 }, cost: 4, minutes: 5, ms: 4000, snd: 'q120 .09 0;n800 .3 .1;s1046 .18 .6' },
  'coffee-maker': { kind: 'eat', label: '拉花做拿鐵', text: '拉出一顆歪歪的愛心，喝起來一樣香。', changes: { energy: 20, hunger: 5, fun: 6 }, cost: 5, minutes: 6, ms: 4000, snd: 'n1500 .7 0;s988 .16 .8' },
  'air-fryer': { kind: 'eat', label: '炸一籃薯條', text: '叮一聲抽出炸籃，薯條又脆又燙手。', changes: { hunger: 26, fun: 8, hygiene: -2 }, cost: 7, minutes: 18, ms: 4000, snd: 'n2200 .4 0;s2349 .4 .5' },
  'robot-vac': { kind: 'relax', label: '指揮掃地機', text: '指哪掃哪，連沙發底下的毛球都吸乾淨。', changes: { hygiene: 16, fun: 10 }, cost: 0, minutes: 10, ms: 3800, snd: 's659 .08 0;s784 .08 .1;s988 .14 .2;n700 .5 .4' },
  'garment-steamer': { kind: 'shower', label: '燙襯衫', text: '蒸氣推過去，明天面試的襯衫一條皺褶也沒有。', changes: { hygiene: 24, energy: -3 }, cost: 0, minutes: 12, ms: 4000, snd: 'n3200 .35 0;n3600 .35 .5' },

  // 照明與氛圍
  'floor-lamp': { kind: 'relax', label: '拉繩開關燈', text: '', changes: { fun: 6, energy: 3 }, cost: 0, minutes: 1, ms: 2400, snd: 't900 .03 0;t1300 .03 .07', states: ['喀一聲，暖黃的燈又亮了。', '喀一聲關燈，讓眼睛休息一下。'] },
  'neon-sign': { kind: 'relax', label: '拍手換燈色', text: '', changes: { fun: 14, social: 3 }, cost: 0, minutes: 2, ms: 3000, snd: 'n1800 .04 0;n1800 .04 .28;q1318 .12 .45',
    states: ['霓虹回到最初的彩色。', '啪啪兩下，燈牌換成桃紅配金黃。', '再拍兩下，整面牆泛起青綠色。'] },
  'track-spot': { kind: 'relax', label: '轉投射燈角度', text: '', changes: { fun: 10, energy: 2 }, cost: 0, minutes: 5, ms: 3600, snd: 't600 .04 0;t680 .04 .25;t760 .04 .5',
    states: ['燈頭換回暖黃光，牆面像傍晚。', '調成自然光，挑衣服顏色最準。', '轉成冷白光，整面牆亮得像展場。'] },

  // 寵物與植栽
  'cat-tree': { kind: 'chat', label: '拿逗貓棒陪玩', text: '黑貓從太空艙撲出來，一爪命中羽毛。', changes: { fun: 24, social: 14, energy: -4 }, cost: 0, minutes: 15, ms: 4600, snd: 'w700-1050 .16 0;w1050-620 .22 .16;s1976 .06 .6' },
  'monstera-xl': { kind: 'chat', label: '幫龜背芋拍照', text: '挑了三個角度，上傳後朋友都來問品種。', changes: { social: 18, fun: 8 }, cost: 0, minutes: 10, ms: 3400, snd: 'n7000 .04 0;n5000 .05 .07;n7000 .04 .9;n5000 .05 .97' },
  'aqua-tank': { kind: 'relax', label: '餵魚', text: '飼料一撒，兩條魚立刻衝到水面搶食。', changes: { fun: 14, energy: 5 }, cost: 2, minutes: 5, ms: 4000, snd: 's1400 .04 0;s1900 .04 .1;s1600 .04 .24;s2100 .04 .36' },
  'house-cat': { kind: 'chat', label: '摸摸橘貓', text: '從頭摸到尾巴，牠翻過身來要你繼續。', changes: { social: 12, fun: 14 }, cost: 0, minutes: 5, ms: 3800, snd: 'w70-60 .9 0;w800-1100 .15 .9' }
};

// 沒有對應家具時的六種替代動作：站在原地就能完成
const PLAIN_ACTIONS = { work: 'plain-work', eat: 'plain-eat', relax: 'plain-relax', sleep: 'plain-sleep', shower: 'plain-shower', chat: 'plain-chat' };

function getItemAction(obj) {
  const a = obj && ITEM_ACTIONS[obj.id];
  if (!a) return simActions.find(s => s.id === obj?.action) || simActions[0];
  return { ...a, id: a.kind, item: obj.id, targetObj: obj.id };
}

// 有幾段變化的物品（電視頻道、燈色、亮度）：每互動一次換下一段
const itemStateOf = id => simState.itemState?.[id] || 0;
function advanceItemState(id) {
  const list = ITEM_ACTIONS[id]?.states;
  if (!list) return ITEM_ACTIONS[id]?.text;
  const next = (itemStateOf(id) + 1) % list.length;
  simState.itemState = { ...simState.itemState, [id]: next };
  return list[next];
}

// 每件物品的短音效。一段的寫法是「種類+頻率 長度 開始時間」：
// s 柔和、q 復古方波、t 敲擊、w 滑音（起-迄頻率）、n 雜訊（水聲、蒸氣、翻頁）
async function playItemSound(seq) {
  const ctx = await openSimAudio();
  if (!ctx || !seq) return;
  seq.split(';').forEach(part => {
    const [head, len, at] = part.split(' '), kind = head[0], [f0, f1] = head.slice(1).split('-').map(Number), dur = Number(len), t0 = ctx.currentTime + 0.01 + Number(at);
    const gain = ctx.createGain(), peak = kind === 'n' ? 0.05 : kind === 'q' ? 0.022 : kind === 't' ? 0.05 : 0.045;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.012, dur / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.04);
    gain.connect(ctx.destination);
    let src;
    if (kind === 'n') {
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (dur + 0.05)), ctx.sampleRate), d = buf.getChannelData(0), band = ctx.createBiquadFilter();
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      src = ctx.createBufferSource(); src.buffer = buf;
      band.type = 'bandpass'; band.frequency.value = f0; band.Q.value = 0.8;
      src.connect(band); band.connect(gain);
    } else {
      src = ctx.createOscillator();
      src.type = { s: 'sine', q: 'square', t: 'triangle', w: 'sine' }[kind];
      src.frequency.setValueAtTime(f0, t0);
      if (f1) src.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      src.connect(gain);
    }
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  });
}
