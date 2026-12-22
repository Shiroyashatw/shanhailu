'use strict';
/* V2-UF 海內・海外的節與活動：飛車會（奇肱國，夏 10 日）、放水燈（黑水渡，秋 15 日入夜）、同面日（三身國，冬 1 日），活動機關鬥（奇肱國試機場，每旬第 5 日）。
 * 節照 fest_local.js 的 FLX 登記（擺設、鎮民聚過去、節裡才來的人）；這三張圖沒有鎮，換日那一句另外包 dawn。
 *   飛車會：飛車場排開各家飛車、滿城彩旗與小飛車；找司令報名飛車競速（一條有門的航道，↑ 拉高、不按往下掉；三個有脾氣的匠人對手），
 *     路南的百工展五個攤（各一樣今年的新機關，試玩一句好笑的話；木鳥、澆水機括可以買走）。
 *   放水燈：碼頭兩家這一夜不動手，人都站到長棧橋上；做燈的桌子寫一個名字（遇過的、死了的人；沒有就寫「不知名的」）放下水；
 *     潮把幾盞燈推回岸邊，撈起來，燈裡有一句話或一樣小東西，有的要帶去給某個人。
 *   同面日：全城戴同一張白面具，名字全顯示成「？」；認人（憑走路的樣子、身形、在哪出沒，把東西交給對的人；認錯只是很客氣地說不是我）；
 *     換骨樓不動刀、藥浴堂免錢；面具架買一張面具戴上，本地人把你當自己人。
 *   機關鬥：鬥台上兩隻機關獸對打。押注，或自己組一隻（腿、臂、芯各三選一，互相剋；用齒輪、發條換），開打前與打到一半各喊一次指令；連打三場，有名次、有獎。
 * 存檔 S.hwx.fx = { race 比過的年, lamp 放燈 { y, n }, drift 撈過的燈, notes 要送的燈箋, tm 認人, bout 機關鬥 }。 */

const hwxFx = () => { const s = hwxS(); for (const [k, v] of [['notes', []], ['drift', {}]]) if (!s.fx[k]) s.fx[k] = v; return s.fx; };
// 物件放到地圖上（idempotent）：want＝[[x, y, 物件, 樣子]]；換掉就還原；有人站著或擋著，下一格畫面再試
const HWX_OS = {};
function hwxObjs(name, want) {
  const cur = HWX_OS[name] || (HWX_OS[name] = { key: '', ks: [], map: '' });
  if (cur.map !== CUR_MAP) { cur.ks = []; cur.key = ''; cur.map = CUR_MAP; for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].hwx === name) LIGHTS.splice(i, 1); }
  const key = want && want.length ? JSON.stringify(want) : '';
  if (key === cur.key && !cur.retry && cur.ks.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o, p, pv] of cur.ks) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].hwx === name) LIGHTS.splice(i, 1);
  cur.ks = []; cur.key = key; cur.retry = 0; if (!key) return;
  let miss = 0;
  for (const [x, y, o, v] of want) {
    const k = K(x, y); if ((OB[k] && OB[k] !== o) || (P.x === x && P.y === y) || entAt(x, y)) { miss = 1; continue; }
    cur.ks.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v || 0;
    if (ODEF[o].l) LIGHTS.push({ x, y, r: ODEF[o].l, o, hwx: name });
  }
  if (miss) cur.retry = 1;   // 有格子被人站著：下一格再試（key 不清掉，收的時候才認得出來）
}

/* ---------- 三個節 ---------- */
Object.assign(FLX, {
  hwx_feiche: { n: '飛車會', where: '奇肱國飛車場', map: 'qigong', at: [1, 10], days: 1, hours: [480, 1080], crowd: [27, 20, 3, 480, 1080], who: (d) => strH(d.id) % 3 !== 0,
    deco: [[16, 12, O.HWX_RACE], [14, 11, O.HWX_BUNT, 0], [30, 11, O.HWX_BUNT, 1], [38, 13, O.HWX_BUNT, 2], [26, 9, O.HWX_KITE], [33, 8, O.HWX_KITE], [19, 10, O.HWX_KITE], [42, 10, O.HWX_KITE],
      [21, 18, O.HWX_EXPO, 0], [24, 18, O.HWX_EXPO, 1], [27, 18, O.HWX_EXPO, 2], [30, 18, O.HWX_EXPO, 3], [33, 18, O.HWX_EXPO, 4], [55, 52, O.HWX_BUNT, 0], [66, 52, O.HWX_BUNT, 1], [58, 30, O.HWX_BUNT, 2], [64, 30, O.HWX_KITE]] },
  hwx_lamp: { n: '放水燈', where: '黑水渡碼頭', map: 'heishui', at: [2, 15], days: 1, night: 1, hours: [1080, 120], crowd: [59, 63, 2, 1080, 1440], who: (d) => !!d.side || strH(d.id) % 2 === 0,
    deco: [[33, 64, O.HWX_WLAMP, 0], [36, 67, O.HWX_WLAMP, 1], [45, 63, O.HWX_WLAMP, 2], [44, 66, O.HWX_WLAMP, 0], [46, 69, O.HWX_WLAMP, 1], [54, 69, O.HWX_WLAMP, 2], [55, 67, O.HWX_WLAMP, 0],
      [62, 64, O.HWX_WLAMP, 1], [64, 69, O.HWX_WLAMP, 2], [72, 64, O.HWX_WLAMP, 0], [72, 67, O.HWX_WLAMP, 1], [82, 63, O.HWX_WLAMP, 2], [42, 70, O.HWX_WLAMP, 2], [68, 71, O.HWX_WLAMP, 0], [52, 60, O.HWX_LDESK]] },
  hwx_same: { n: '同面日', where: '三身國城裡', map: 'sanshen', at: [3, 1], days: 1, hours: [360, 1320], crowd: [60, 34, 3, 480, 1200], who: (d) => strH(d.id) % 2 === 0,
    deco: [[50, 34, O.HWX_MASKST]] }
});
for (const id of ['hwx_feiche', 'hwx_lamp', 'hwx_same']) { FL_IDS.push(id); flExtra(id); }
Object.assign(UD_AT, { hwx_feiche: '奇肱飛車場', hwx_lamp: '黑水渡碼頭', hwx_same: '三身國' });
Object.assign(UD_DO, { hwx_feiche: '飛車競速（跟三個匠人比）、百工展試玩新機關，木鳥、澆水機括買得到。', hwx_lamp: '做一盞燈寫一個名字放下水；撈潮推回來的燈，燈裡有話、有東西、有的要送人。兩家這一夜不動手。',
  hwx_same: '全城戴白面具、名字都是「？」；認人送東西；換骨樓不動刀、藥浴免錢；買面具戴上當自己人。' });
Object.assign(FL_STR.today, { hwx_feiche: '今天是飛車會：飛車場上各家的飛車排開了，滿城都掛著彩旗。找司令報名競速，路南有百工展。', hwx_lamp: '今晚放水燈：入夜以後碼頭兩家不動手，人都到長棧橋上放燈。',
  hwx_same: '今天是同面日：全城戴同一張白面具，認不出誰是誰。換骨樓今天不動刀。' });
Object.assign(FL_STR.eve, { hwx_feiche: '明天飛車會，匠人們在飛車場上連夜上弦。', hwx_lamp: '明晚放水燈，碼頭上有人在糊紙燈。', hwx_same: '明天同面日，面具架上擺滿了白面具。' });
Object.assign(FL_STR.talk, { hwx_feiche: ['今年肱十三那台又改了翅膀，不知道會不會又栽進海裡。', '百工展那個算命的銅人，說我明年會發財。'],
  hwx_lamp: ['今晚誰也別在棧橋上動手，規矩。', '我放的那盞，寫的是我爹。'], hwx_same: ['今天大家都一樣。', '你是誰？……不重要，今天不重要。'] });
// 換日那一句（這三張圖沒有鎮，fest.js 的 festDawn 不叫）
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || !outdoors()) return;
  for (const id of ['hwx_feiche', 'hwx_lamp', 'hwx_same']) { const F = FLX[id]; if (F.map !== mapId()) continue; const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1) log(FL_STR.eve[id], 'sys'); }
}; }

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  hwx_toybird: { n: '會走的木鳥', t: 'tool', v: 18, w: 1, ic: 'hwx_toybird', verb: '上弦', desc: '百工展買的小玩意：上了弦會自己走十步，然後回頭看你一眼。擺在家裡，客人都問。' },
  hwx_waterer: { n: '澆水的機括', t: 'tool', v: 30, w: 2, ic: 'hwx_waterer', verb: '上弦', desc: '百工展買的：一個銅壺接一根銅嘴，上了弦自己點頭澆水。澆得很準，就是常澆到人。' },
  hwx_kmodel: { n: '小飛車模型', t: 'valuable', v: 50, w: 0, ic: 'hwx_kmodel', gift: 8, desc: '飛車會頭名的獎：一架巴掌大的銅飛車，翅膀轉得動。奇肱人看見了都要多看兩眼。' },
  hwx_lantern: { n: '紙燈', t: 'goods', v: 2, w: 0, ic: 'hwx_lantern', desc: '放水燈那夜糊的紙燈，寫著一個名字。' },
  hwx_lampnote: { n: '燈裡的字條', t: 'quest', v: 0, w: 0, ic: 'hwx_lampnote', desc: '漂回岸邊的水燈裡夾著的字條，濕了一角。上頭寫著要給誰。' },
  hwx_trinket: { n: '一樣小東西', t: 'valuable', v: 15, w: 0, ic: 'hwx_trinket', gift: 4, desc: '一顆青色的小石頭，被誰磨得很圓。說不出它原本是什麼，只覺得該好好收著。' },
  hwx_mask: { n: '白面具', t: 'tool', v: 12, w: 0, ic: 'hwx_mask', verb: '戴上', desc: '三身國同面日戴的白面具，每一張都一模一樣。戴著的時候，本地人把你當自己人。' },
  hwx_medal: { n: '機關鬥的銅章', t: 'valuable', v: 35, w: 0, ic: 'hwx_medal', gift: 6, desc: '機關鬥連贏三場才給的銅章，背面刻著你那隻機關獸的名字。' },
  hwx_tmgift: { n: '託你認人的布包', t: 'quest', v: 0, w: 0, ic: 'hwx_trinket', desc: '同面日有人託你交給一個本地人的小布包。人人戴著一樣的面具——只能憑走路的樣子、身形、在哪出沒來認。' }
});
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'hwx_toybird') { log('你上了弦，木鳥搖搖擺擺走了十步，回頭看了你一眼，倒了。'); return; }
  if (it && it.id === 'hwx_waterer') { log('你上了弦，銅嘴點了三下頭，水全澆在你的鞋上。'); return; }
  if (it && it.id === 'hwx_mask') { const s = hwxS(); s.mask = s.mask ? 0 : 1; log(s.mask ? '你戴上白面具。眼前的世界窄了一圈。' : '你摘下白面具。'); UI.refresh(); return; }
  return U0(idx);
}; }
{ const L0 = lightLabel; lightLabel = function (id) { if (id === 'hwx_mask') return S && S.hwx && S.hwx.mask ? '摘下' : '戴上'; return L0(id); }; }

/* ---------- 節裡才來的人 ---------- */
Object.assign(FL_NPC, {
  hwx_fcoff: ['hwx_feiche', '飛車會的司令', '發號令的', 'smith', 'frank', [17, 14], flL({ head: 'topknot', hair: '#3a2e26', skin: 2, body: 'robe', cloth: '#d84a3a', trim: '#e0a868' }), ['「報名競速找我！五道門，穿過越多越好。」', '「誰栽進海裡，自己游回來。」', '「起飛看我的旗，旗子不倒別動。」']],
  hwx_fc1: ['hwx_feiche', '肱九斤', '飛車匠・穩', 'smith', 'stingy', [19, 13], flL({ head: 'band', hair: '#5a5048', skin: 3, body: 'apron', cloth: '#8a6a44', build: 'stout' }), ['「快不快不要緊，不栽就是贏。」', '「我的飛車，連續九年沒掉下來過。」', '「翅膀比別人短三寸，穩。」']],
  hwx_fc2: ['hwx_feiche', '肱十三', '飛車匠・快', 'smith', 'hot', [20, 14], flL({ head: 'wild', hair: '#d84a3a', skin: 1, body: 'vest', cloth: '#3a5a9a' }), ['「今年翅膀加長三寸！」', '「去年那是風的錯！」', '「栽了就游回來，再飛一次！」']],
  hwx_fc3: ['hwx_feiche', '老銅匠肱伯', '飛車匠・精', 'smith', 'quiet', [21, 14], flL({ head: 'bald', hair: '#c8c2b8', skin: 2, body: 'robe', cloth: '#2e6a5e' }), ['「門要穿正中，貼邊的都是傻子。」', '「……你那台，左翼鬆了。」', '「我飛了四十年，掉下來兩回。」']],
  hwx_lmk: ['hwx_lamp', '糊燈的老船工', '放水燈', 'trader', 'mild', [53, 60], flL({ head: 'douli', hair: '#8a847a', skin: 2, body: 'suoyi', cloth: '#7a6a44' }), ['「一盞燈兩兩，名字自己寫。」', '「寫不出名字的，就寫不知名的。水裡的人不挑。」', '「燈芯短的漂得遠，長的半路就滅。」']],
  hwx_tmask: ['hwx_same', '？', '賣面具的', 'trader', 'mild', [51, 34], flL({ head: 'bun', hair: '#e0e0d8', skin: 0, body: 'robe', cloth: '#f6f6f2', mask: 1 }), ['「一張十二兩。每一張都一樣。」', '「戴上了，你就是我們。」', '「你戴上，我就看不出你是外人。」']],
  hwx_task: ['hwx_same', '？', '託人的', 'drifter', 'quiet', [46, 34], flL({ head: 'short', hair: '#c8c8c0', skin: 1, body: 'robe', cloth: '#e8e8e0', mask: 1 }), ['「今天誰也認不出誰。……可我有東西要交給一個人。」', '「他說話的樣子，我閉著眼都認得。」', '「你幫我找找。他不會躲的。」']]
});
for (const id of ['hwx_fcoff', 'hwx_fc1', 'hwx_fc2', 'hwx_fc3', 'hwx_lmk', 'hwx_tmask', 'hwx_task']) flDefNpc(id);

/* ==================== 飛車會 ==================== */
// 競速：五道門，飛車自己往前，↑ 拉高（不按就往下掉）
MGAME_KIND.hwx_race = 'hwx_race'; MGAME_TITLE.hwx_race = '飛車競速'; MGAME_HINT.hwx_race = '按 ↑（或空白鍵）拉高，不按往下掉；穿過門的空檔';
MGK.hwx_race = {
  init(g) { g.y = 20; g.vy = 0; g.lt = 0; g.ok = 0; g.n = 0; g.gates = [26, 46, 66, 86, 106].map((x, i) => ({ x, y: 9 + Math.floor(Math.random() * 22), done: 0 })); },
  tick(g, t) {
    const dt = Math.max(0, t - g.lt); g.lt = t; g.vy = Math.min(26, g.vy + 40 * dt); g.y = Math.max(3, Math.min(37, g.y + g.vy * dt));
    const x = 4 + t * 23;
    for (const G0 of g.gates) if (!G0.done && x >= G0.x) { G0.done = 1; g.n++; if (Math.abs(g.y - G0.y) <= 5) { g.ok++; G0.ok = 1; } }
    if (g.n >= 5) g.res = g.ok >= 5 ? '好' : g.ok >= 3 ? '普' : '差';
  },
  key(g, code) { if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') g.vy = -22; },
  draw(x, g, t) {
    x.fillStyle = '#8ac4e8'; x.fillRect(0, 0, MGW, MGH); x.fillStyle = '#a8d4f0'; x.fillRect(0, 0, MGW, 12); x.fillStyle = '#3a7a9a'; x.fillRect(0, 36, MGW, 4);
    for (let i = 0; i < 6; i++) { x.fillStyle = '#f4f8fc'; x.fillRect(((i * 37 - (t || 0) * 8) % 130 + 130) % 130 - 10, 4 + (i * 7) % 12, 9, 2); }
    for (const G0 of g.gates || []) { x.fillStyle = G0.done ? (G0.ok ? '#7cc4b0' : '#d84a3a') : '#b87a44'; x.fillRect(G0.x, 0, 2, G0.y - 5); x.fillRect(G0.x, G0.y + 6, 2, MGH - G0.y - 6); x.fillStyle = '#e8dcc0'; x.fillRect(G0.x - 1, G0.y - 6, 4, 1); x.fillRect(G0.x - 1, G0.y + 6, 4, 1); }
    const cx = Math.round(4 + (g.idle ? 0 : (g.res ? g.te || t : t)) * 23), cy = Math.round(g.y || 20);
    x.fillStyle = '#2a2233'; x.fillRect(cx - 4, cy - 1, 9, 3); x.fillStyle = '#a88a62'; x.fillRect(cx - 3, cy, 7, 1); x.fillStyle = '#e8dcc0'; x.fillRect(cx - 2, cy - 3 + ((t * 10 | 0) % 2), 5, 1); x.fillStyle = '#d84a3a'; x.fillRect(cx + 4, cy, 1, 1);
  }
};
const HWX_RIV = [{ id: 'hwx_fc1', n: '肱九斤', base: 1.8, sd: 0.2, crash: 0.05 }, { id: 'hwx_fc2', n: '肱十三', base: 2.7, sd: 0.3, crash: 0.35 }, { id: 'hwx_fc3', n: '老銅匠肱伯', base: 2.2, sd: 0.5, crash: 0.1 }];
let HWX_RC = null;
function hwxRaceResult(res) {
  const fx = hwxFx(), me = { n: '你', s: { 好: 3, 普: 2, 差: 0.6 }[res] + rnd() * 0.3, me: 1 };
  const rows = HWX_RIV.map(r => ({ n: r.n, s: rnd() < r.crash ? 0 : r.base + (rnd() - .5) * 2 * r.sd, crash: 0 })).map(r => Object.assign(r, { crash: r.s === 0 })).concat([me]).sort((a, b) => b.s - a.s);
  const place = rows.indexOf(me) + 1; fx.race = flYear(S.t); flMark('hwx_race');
  const pay = [0, 30, 15, 5, 0][place];
  if (pay) P.gold += pay;
  if (place === 1) { addItem('hwx_kmodel', 1); facRep('tiangong', 3, '飛車會頭名'); }
  HWX_RC = { res, place, rows };
  log(`飛車競速：你第 ${place} 名${pay ? `，拿了 ${pay} 兩` : ''}${place === 1 ? '、一架小飛車模型' : ''}。` + (rows.find(r => r.crash) ? `${rows.filter(r => r.crash).map(r => r.n).join('、')}栽進了海裡。` : ''), place <= 2 ? 'good' : 'sys');
  UI.refresh(); return place;
}
const hwxRaceWhy = () => !flOn('hwx_feiche') ? '飛車會不在今天' : flDid('hwx_race') ? '今年比過了' : wxNow && /rain|downpour|storm|typhoon/.test(wxNow()) ? '下雨，今天不飛' : '';
function hwxRacePanel() {
  HWX_RC = null;
  openPanel({
    render() {
      const g = MGAME && MGAME.panel === this ? MGAME : null, R0 = HWX_RC;
      const board = R0 ? `<p class="say">${R0.rows.map((r, i) => `${i + 1}. ${r.me ? '<b>你</b>' : esc(r.n)}${r.crash ? '（栽進海裡）' : ''}`).join('　')}</p>` : `<p class="note">對手：肱九斤（穩，幾乎不栽）、肱十三（最快，常栽）、老銅匠肱伯（精，看天氣）。頭名 30 兩與小飛車模型、二名 15、三名 5。</p>`;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'hwx_race', idle: 1, y: 20, gates: [26, 46, 66, 86, 106].map((x, i) => ({ x, y: [12, 26, 16, 30, 20][i] })) }, 0); });
      return { title: '飛車競速<small>飛車會・五道門</small>', cls: 'wide' + (g ? ' playing' : ''), body: board
        + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${g ? (g.res ? '' : MGAME_HINT.hwx_race) : R0 ? '' : '按「起飛」開始（五秒）'}</p>`
        + (g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">穿過 ${g.ok} 道門</b>` : '') + '</div>'
        + `<div class="acts">${R0 ? '' : `<button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>起飛（空白鍵）</button>`}<button class="btn ghost" type="button" data-act="close">離開</button></div>` };
    },
    key(code) { if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); } if ((code === 'Space' || code === 'Enter') && !HWX_RC) { this.on.go.call(this); renderPanel(); return true; } return false; },
    on: {
      go() {
        if (MGAME || HWX_RC) return; const w = hwxRaceWhy(); if (w) { log(w + '。'); return; }
        if (window.HWX_RACE) { hwxRaceResult(window.HWX_RACE); return; }
        mgameStart('hwx_race', 0, (res) => { hwxRaceResult(res); renderPanel(); });
      },
      close() { mgameStop(); closePanel(); }
    }
  });
}
Object.assign(ODEF[O.HWX_RACE], { use() { const e = S.ents.find(q => q.def === 'hwx_fcoff' && !q.dead); if (e) UI.interact(e); else UI.info('競速的起點台', '紅白的台子，上頭一面方格旗。飛車會那天從這裡起飛。'); }, hint() { return hwxHint('找司令'); } });
Object.assign(ODEF[O.HWX_BUNT], { use() { UI.info('彩旗', ODEF[O.HWX_BUNT].t); }, hint() { return hwxHint('看彩旗'); } });
Object.assign(ODEF[O.HWX_KITE], { use() { UI.info('小飛車', ODEF[O.HWX_KITE].t + '\n飛車會那天，奇肱人把小飛車綁在竿頂，跟風車一起轉。'); }, hint() { return hwxHint('看小飛車'); } });
// 百工展
const HWX_EXPO = [
  { n: '會自己走的木鳥', t: '「上一次弦走十步。第十一步它會回頭看你，那是它在等你誇它。」', try: '木鳥搖搖擺擺走了十步，回頭看你。你誇了它一句，它好像比較高興。', buy: ['hwx_toybird', 18] },
  { n: '算命的銅人', t: '「投一兩，它就告訴你明年的運。」', try: '銅人喀喀轉了兩圈，吐出一張紙條：「明年會比今年老一歲。」', fee: 1 },
  { n: '澆水的機括', t: '「自己點頭澆水，一盆花三天不用管。」', try: '銅嘴點了三下頭，水準準地澆在你的鞋上。匠人說：「它認生。」', buy: ['hwx_waterer', 30] },
  { n: '會唱的風箱', t: '「拉一下，唱一句。拉兩下，唱兩句。拉三下——拉三下就別拉了。」', try: '你拉了三下。風箱唱了一句很長很長的歌，旁邊的人全捂上耳朵。' },
  { n: '自己剝殼的蚌機', t: '「放一顆黑水蚌進去，出來的是蚌肉。」', try: '蚌機咔嚓一聲，出來的是殼。匠人把蚌肉從機子裡挖出來，說：「今年版本反了。」' }
];
Object.assign(ODEF[O.HWX_EXPO], {
  use(x, y, k) {
    const v = OVAR[k] | 0, E = HWX_EXPO[v]; if (!flIs('hwx_feiche')) return UI.info('百工展的攤', '攤子收了。');
    const opts = [[`試玩${E.fee ? `（${E.fee} 兩）` : ''}${flDid('hwx_expo' + v) ? '（試過了）' : ''}`, () => {
      if (flDid('hwx_expo' + v)) return log('你今天試過這一攤了。'); if (E.fee && P.gold < E.fee) return log('銀兩不夠。', 'bad');
      if (E.fee) P.gold -= E.fee; flMark('hwx_expo' + v); passTime(10, {}); log(E.try); UI.refresh();
    }]];
    if (E.buy) opts.push([`買一個${ITEMS[E.buy[0]].n}（${E.buy[1]} 兩）`, () => { if (P.gold < E.buy[1]) return log('銀兩不夠。', 'bad'); P.gold -= E.buy[1]; addItem(E.buy[0], 1); log(`你買了${ITEMS[E.buy[0]].n}。`, 'good'); UI.refresh(); }]);
    UI.choice('百工展・' + E.n, E.t, opts.concat([['離開']]));
  },
  hint(k) { return hwxHint('看新機關', HWX_EXPO[OVAR[k] | 0].buy ? '買得到' : ''); }
});

/* ==================== 放水燈 ==================== */
const HWX_DRIFT = [[35, 62, 0], [47, 62, 1], [57, 62, 2], [74, 62, 3]];
const HWX_DRIFT_T = [
  { t: '燈裡夾著一張字條：「阿娘，今年的魚很多。」沒有寫給誰。你把它放回水裡。' },
  { t: '燈裡夾著一張字條，寫給「碼頭的苦力頭」：「三哥，那年的債不用還了。——老五」', note: 'hs2_porter' },
  { t: '燈底黏著一顆磨圓的小青石。你收了起來。', item: 'hwx_trinket' },
  { t: '燈裡夾著一張字條，寫給「天星的管事」：「爹，我在南邊很好。」', note: 'hs2_star' }
];
const HWX_MYLAMP = [[58, 66], [61, 66], [57, 68], [61, 68], [56, 70]];
function hwxLampSync() {
  if (CUR_MAP !== 'heishui') return;
  const fx = hwxFx(), on = flOn('hwx_lamp'), y = flYear(S.t), want = [];
  if (on) {
    if (hour() >= 20 || hour() < 2) for (const [x, yy, i] of HWX_DRIFT) if (fx.drift[i] !== y) want.push([x, yy, O.HWX_DRIFT, i % 3]);
    if (fx.lamp && fx.lamp.y === y) { const p = HWX_MYLAMP.find(([x, yy]) => !OB[K(x, yy)] || OB[K(x, yy)] === O.HWX_WLAMP); if (p) want.push([p[0], p[1], O.HWX_WLAMP, 2]); }
  }
  hwxObjs('lamp', want);
}
function hwxLampMake() {
  if (!flOn('hwx_lamp')) return '「燈收了，明年再來。」';
  const fx = hwxFx(), y = flYear(S.t); if (fx.lamp && fx.lamp.y === y) return `「你的燈已經下水了，寫的是「${fx.lamp.n}」。」`;
  const dead = (S.npc && S.npc.graves || []).filter(g => g.n).slice(-4).map(g => g.n);
  headClose();
  UI.choice('做一盞燈', '老船工遞給你一張紙、一截蠟。燈上寫一個名字：你遇過的、已經不在的人。沒有就寫「不知名的」。（兩兩）',
    [...dead.map(n => [`寫「${n}」`, () => hwxLampGo(n)]), ['寫「不知名的」', () => hwxLampGo('不知名的')], ['先不寫']]);
  return '';
}
function hwxLampGo(n) {
  if (P.gold < 2) return log('銀兩不夠。', 'bad');
  P.gold -= 2; const fx = hwxFx(); fx.lamp = { y: flYear(S.t), n }; passTime(20, {}); P.fat = Math.max(0, P.fat - 10);
  log(`你在燈上寫了「${n}」，蹲在長棧橋邊放下水。燈晃了兩下，跟著別人的燈慢慢漂遠了。`, 'good'); hwxLampSync(); UI.refresh();
}
Object.assign(ODEF[O.HWX_DRIFT], {
  use(x, y, k) {
    const i = HWX_DRIFT.findIndex(d => d[0] === x && d[1] === y), D = HWX_DRIFT_T[i], fx = hwxFx(); if (i < 0) return;
    fx.drift[i] = flYear(S.t); passTime(5, {}); log('你蹲下身，把漂回岸邊的燈撈了起來。' + D.t, 'good');
    if (D.note) { addItem('hwx_lampnote', 1); fx.notes.push(D.note); }
    if (D.item) addItem(D.item, 1);
    hwxLampSync(); UI.refresh();
  },
  hint() { return hwxHint('撈燈'); }
});
Object.assign(ODEF[O.HWX_LDESK], { use() { const e = S.ents.find(q => q.def === 'hwx_lmk' && !q.dead); if (e) UI.interact(e); else UI.info('做燈的桌子', '桌上一疊紙、一捆竹篾。'); }, hint() { return hwxHint('做一盞燈'); } });
Object.assign(ODEF[O.HWX_WLAMP], { use() { UI.info('水燈', ODEF[O.HWX_WLAMP].t); }, hint() { return null; } });
function hwxNoteGive(e) {
  const fx = hwxFx(), i = fx.notes.indexOf(e.def); if (i < 0 || !countItem('hwx_lampnote')) return '「……？」';
  fx.notes.splice(i, 1); takeItems('hwx_lampnote', 1); P.gold += 10; lawDeed('alms', true);
  if (e.def === 'hs2_porter') { hsRepAdd(2, '送燈裡的字條'); log('苦力頭看完字條，一個大個子背過身去好久。他塞給你 10 兩。', 'good'); return '「……老五這混蛋。」'; }
  facRep('star', 2, '送燈裡的字條'); log('天星的管事看完字條，摺好放進袖裡，給了你 10 兩。', 'good'); return '「……她在南邊。好，好。」';
}

/* ==================== 同面日 ==================== */
const hwxSame = () => !!(S && CUR_MAP === 'sanshen' && flOn('hwx_same'));
// 認人的線索是說話的習慣（面具一樣、名字都是「？」，聽他開口才認得出；他們在同面日說的話寫在 hwx_talk.js 的 fest.hwx_same.on）
const HWX_TMT = [
  { id: 'ss3_herb', d: '他一開口就問人痛不痛，還說痛是好事。' },
  { id: 'ss3_bath', d: '她三句話不離水溫，幾分熱都說得出來。' },
  { id: 'ss3_inn', d: '她說話很輕，見了誰都先問睡得好不好。' },
  { id: 'ss3_doc', d: '他跟誰說話都像在哄小孩，一句一個「乖」。' },
  { id: 'ss3_pawn', d: '他話短，什麼都說「什麼都」。' },
  { id: 'ss3_check', d: '他見人就數，數你身上帶了幾條命。' }
];
const hwxTmT = () => HWX_TMT[Math.floor(wr('hwx:tm', flYear(S.t), 0) * HWX_TMT.length)];
// 名字顯示成「？」：節裡把這張圖的人的名字換掉，過了換回來
let HWX_SSIDS = null, HWX_SSON = false;
function hwxSameSync() {
  const on = hwxSame(); if (on === HWX_SSON) return; HWX_SSON = on;
  if (on) HWX_SSIDS = Object.keys(DEF).filter(id => DEF[id].map === 'sanshen');
  for (const id of HWX_SSIDS) {
    const d = DEF[id];
    if (on && d._hwxN === undefined) { d._hwxN = d.n; d.n = '？'; } else if (!on && d._hwxN !== undefined) { d.n = d._hwxN; delete d._hwxN; }
  }
}
// 臉上一張白面具：同面日的三身國人、戴著面具的你
const HWX_MK = new WeakMap();
{ const LO0 = lookOf; lookOf = function (e) {
  const L = LO0(e); if (!L || !hwxSame() || !e || e.k !== 'npc' || !DEF[e.def] || !(DEF[e.def].map === 'sanshen' || DEF[e.def].flF === 'hwx_same')) return L;
  let m = HWX_MK.get(L); if (!m) { m = Object.assign({}, L, { hwxMask: 1 }); HWX_MK.set(L, m); } return m;
}; }
{ const PL0 = plook; plook = function () { const L = PL0(); if (!S || !S.hwx || !S.hwx.mask || !countItem('hwx_mask')) return L; let m = HWX_MK.get(L); if (!m) { m = Object.assign({}, L, { hwxMask: 1 }); HWX_MK.set(L, m); } return m; }; }
const HWX_MKC = new WeakMap();
{ const CS0 = charSprite; charSprite = function (look, back) {
  const c = CS0(look, back); if (!look || !look.hwxMask || (caDir(back) & 3) === 1 || !c || c.width !== 16) return c;
  let m = HWX_MKC.get(c); if (m) return m;
  const [cv, g] = mkc(c.width, c.height); g.drawImage(c, 0, 0); for (const k in c) if (Object.prototype.hasOwnProperty.call(c, k)) cv[k] = c[k];
  if (caDir(back) & 2) { R(g, OUT, 8, 3, 6, 7); R(g, '#f8f8f4', 8, 3, 5, 6); R(g, '#e8e8e0', 8, 8, 5, 1); R(g, '#1a1a1a', 10, 5, 1, 1); HWX_MKC.set(c, cv); return cv; }
  R(g, OUT, 4, 3, 8, 7); R(g, '#f8f8f4', 5, 3, 6, 6); R(g, '#e8e8e0', 5, 8, 6, 1); R(g, '#1a1a1a', 6, 5, 1, 1); R(g, '#1a1a1a', 9, 5, 1, 1); R(g, '#d8d8d0', 7, 7, 2, 1);
  HWX_MKC.set(c, cv); return cv;
}; }
// 換骨樓不動刀、藥浴堂免錢
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk); if (!hwxSame()) return o;
  for (const x of o) { if (x.act === 'ss3_bone') { x.dis = true; x.extra = '同面日不動刀'; } if (x.act === 'ss3_soak') { x.dis = false; x.extra = '同面日免錢・1 小時'; } }
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!hwxSame() || !HEAD || HEAD.e !== e || !HEAD.on) return;
  if (HEAD.on.ss3_soak) HEAD.on.ss3_soak = function () { passTime(60, {}); P.fat = Math.max(0, P.fat - 40); P.cold = 0; log('同面日，藥浴堂不收錢。你泡進青綠的藥水裡，1 小時後出來，筋骨都鬆了。（疲累 −40、寒意歸零）', 'good'); UI.refresh(); this.line = '「今天大家都一樣，不收錢。」'; };
  if (HEAD.on.ss3_bone) HEAD.on.ss3_bone = function () { this.line = '「今天不動刀。今天是同面日。」'; };
}; }
// 戴著面具：本地人把你當自己人
{ const TL0 = talkLine; talkLine = function (e) {
  // 面具底下，說話的習慣還在：有自己同面日的話的人，多半照自己的習慣說
  const own = hwxSame() && e && e.k === 'npc' && !P.wanted && typeof LN_NP !== 'undefined' && LN_NP[e.def] && LN_NP[e.def]['fest.hwx_same.on'];
  if (own && hwxTR() < .6) { const l = hwxTP(own); return l.startsWith('（') ? l : `「${l}」`; }
  if (hwxSame() && e && e.k === 'npc' && DEF[e.def] && DEF[e.def].map === 'sanshen' && !P.wanted && hwxTR() < .7) {
    const m = S.hwx && S.hwx.mask && countItem('hwx_mask');
    return hwxTP(m ? ['「今天大家都一樣，真好。」', '「你也來了。坐，喝碗白粥。」', '「戴上面具就不用想自己少了哪一塊。」', '「換過的、沒換過的，今天都一樣。」']
      : ['「外面的人？今天別盯著我們的臉看。」', '「今天我們不說自己是誰。」', '「面具在面具架那裡買。」']);
  }
  return TL0(e);
}; }
function hwxTmTake() {
  if (!flOn('hwx_same')) return '「……」'; const fx = hwxFx(), y = flYear(S.t);
  if (fx.tm && fx.tm.y === y) return fx.tm.done ? '「交到了？謝謝你。」' : `「是這樣的一個人：${hwxTmT().d}」`;
  fx.tm = { y, done: 0, wrong: 0 }; addItem('hwx_tmgift', 1); UI.refresh();
  return `「替我把這個交給一個人。今天大家戴著一樣的面具，我也說不出他的名字——${hwxTmT().d}」`;
}
function hwxTmTry(e) {
  const fx = hwxFx(); if (!countItem('hwx_tmgift')) return '「……？」';
  if (e.def !== hwxTmT().id) { fx.tm.wrong++; return pick(['「不是我。」他很客氣地欠了欠身。', '「您認錯了。不是我。」', '「不是我，不過謝謝你來問。」']); }
  takeItems('hwx_tmgift', 1); fx.tm.done = 1; P.gold += 15; addItem('ss3_bath', 1); lawDeed('alms', true);
  log(`你認對了人，把布包交了出去。他塞給你 15 兩和一包藥浴包。${fx.tm.wrong ? '' : '一次就認對。'}`, 'good'); UI.refresh();
  return '「……是我。你怎麼認出來的？」面具底下的聲音笑了。';
}
const hwxMaskBuy = () => { if (P.gold < 12) return '「十二兩。」'; P.gold -= 12; addItem('hwx_mask', 1); log('你買了一張白面具（12 兩）。在背包裡按「戴上」。', 'good'); UI.refresh(); return '「戴上了，你就是我們。」'; };
Object.assign(ODEF[O.HWX_MASKST], { use() { const e = S.ents.find(q => q.def === 'hwx_tmask' && !q.dead); if (e) UI.interact(e); else UI.info('面具架', '一排一模一樣的白面具。'); }, hint() { return hwxHint('買面具', '12 兩'); } });

/* ==================== 機關鬥（奇肱國試機場，每旬第 5 日 14–18 時） ==================== */
const HWX_BT = { at: [63, 57], host: [62, 55], hours: [840, 1080], bet: 10, cost: { qg_gear: 3, qg_spring: 1 } };
const HWX_PART = {
  leg: [['輪', '快，繞得開'], ['足', '穩，側身閃'], ['履', '重，推得動']],
  arm: [['錘', '砸得開盾'], ['剪', '剪得斷錘的關節'], ['盾', '擋得住剪']],
  core: [['發條', '一開始最猛'], ['水輪', '耐打，越打越穩'], ['火爐', '熱起來最兇']]
};
// 相剋：[贏誰]（索引）：輪>履、足>輪、履>足；錘>盾、剪>錘、盾>剪；發條>火爐、水輪>發條、火爐>水輪
const HWX_BEAT = { leg: [2, 0, 1], arm: [2, 0, 1], core: [2, 0, 1] };
const HWX_BOTS = [{ n: '鐵牛', p: { leg: 2, arm: 0, core: 2 } }, { n: '青蜂', p: { leg: 0, arm: 1, core: 0 } }, { n: '老鐘', p: { leg: 1, arm: 2, core: 1 } }, { n: '銅雞', p: { leg: 0, arm: 0, core: 1 } }, { n: '烏龜殼', p: { leg: 2, arm: 2, core: 1 } }];
const hwxBoutOn = () => { const f = hwxForce('bout'); if (f !== undefined) return !!f; const m = SHL_TIME.minOfDay(S.t); return day() % 10 === 5 && m >= HWX_BT.hours[0] && m < HWX_BT.hours[1]; };
const hwxBoutKey = () => Math.floor((day() - 1) / 10);
function hwxBt() { const fx = hwxFx(); if (!fx.bout || fx.bout.c !== hwxBoutKey()) fx.bout = { c: hwxBoutKey(), bet: 0, mine: null, round: 0, won: 0, done: 0, fight: null }; return fx.bout; }
const hwxBoutCard = () => { const c = hwxBoutKey(), ids = [0, 1, 2, 3, 4].sort((a, b) => wr('hwx:bout', c * 9 + a, 0) - wr('hwx:bout', c * 9 + b, 0)); return ids.map(i => HWX_BOTS[i]); };
const hwxEdge = (a, b) => { let n = 0; for (const k of ['leg', 'arm', 'core']) { if (HWX_BEAT[k][a[k]] === b[k]) n++; else if (HWX_BEAT[k][b[k]] === a[k]) n--; } return n; };
// 打三回合（一半）：cmd 指令 atk 猛攻／def 穩守／dodge 繞；回傳雙方剩的血
function hwxHalf(F, rnds, cmd) {
  const e = hwxEdge(F.a, F.b), L = [];
  for (let i = 0; i < rnds; i++) {
    const r = F.r + i, coreA = F.a.core === 0 ? (r < 2 ? 4 : -1) : F.a.core === 2 ? (r >= 3 ? 4 : -1) : 1, coreB = F.b.core === 0 ? (r < 2 ? 4 : -1) : F.b.core === 2 ? (r >= 3 ? 4 : -1) : 1;
    let da = 10 + e * 3 + coreA + Math.floor(rnd() * 5), db = 10 - e * 3 + coreB + Math.floor(rnd() * 5);
    if (cmd === 'atk') { da += 5; db += 3; } if (cmd === 'def') { da -= 2; db -= 4; } if (cmd === 'dodge' && HWX_BEAT.leg[F.a.leg] === F.b.leg) db = Math.round(db * .5);
    F.hb = Math.max(0, F.hb - Math.max(2, da)); F.ha = Math.max(0, F.ha - Math.max(2, db));
    L.push(`第 ${r + 1} 回合：${F.an}打掉 ${Math.max(2, da)}、挨了 ${Math.max(2, db)}`);
    if (!F.ha || !F.hb) break;
  }
  F.r += rnds; F.log.push(...L); return F;
}
const hwxPartsN = (p) => `${HWX_PART.leg[p.leg][0]}腿・${HWX_PART.arm[p.arm][0]}臂・${HWX_PART.core[p.core][0]}芯`;
function hwxBoutCost() { const b = hwxS().badge; return { qg_gear: b ? 2 : 3, qg_spring: 1 }; }
function hwxBoutPanel() {
  const B = hwxBt(), card = hwxBoutCard(); let sel = { leg: 0, arm: 0, core: 0 };
  openPanel({
    render() {
      const F = B.fight, my = B.mine;
      let body = `<p class="note">今天的對手：${card.slice(0, 3).map((b, i) => `${i + 1}. ${b.n}（${hwxPartsN(b.p)}）`).join('　')}。相剋：輪>履>足>輪、錘>盾>剪>錘、發條>火爐>水輪>發條。</p>`;
      if (!my && !B.done) {
        const row = (k, t) => `<div class="row"><b style="display:inline-block;width:2em">${t}</b>${HWX_PART[k].map(([n, d], i) => `<button class="tab${sel[k] === i ? ' on' : ''}" type="button" data-act="p" data-arg="${k},${i}" title="${d}">${n}・${d}</button>`).join('')}</div>`;
        const c = hwxBoutCost();
        body += row('leg', '腿') + row('arm', '臂') + row('core', '芯') + `<div class="acts"><button class="btn" type="button" data-act="build"${countItem('qg_gear') < c.qg_gear || countItem('qg_spring') < c.qg_spring ? ' disabled' : ''}>組好上場（齒輪 ${c.qg_gear}、發條 ${c.qg_spring}）</button>`
          + `<button class="btn ghost" type="button" data-act="bet"${B.bet || P.gold < HWX_BT.bet ? ' disabled' : ''}>押一場（${HWX_BT.bet} 兩：${card[3].n} 對 ${card[4].n}）</button></div>`;
      } else if (my && !B.done) {
        body += `<p class="say">你的「${esc(my.n)}」：${hwxPartsN(my.p)}・已經贏 ${B.won} 場。</p>`;
        if (!F) body += `<div class="acts">${['atk', 'def', 'dodge'].map(c => `<button class="btn" type="button" data-act="fight" data-arg="${c}">開打・喊「${{ atk: '猛攻', def: '穩守', dodge: '繞' }[c]}」</button>`).join('')}</div>`;
        else body += `<p class="say">${F.log.map(esc).join('<br>')}</p><p>${esc(F.an)} ${F.ha}／40　${esc(F.bn)} ${F.hb}／40</p>`
          + (F.end ? '' : `<div class="acts">${['atk', 'def', 'dodge', 'none'].map(c => `<button class="btn" type="button" data-act="half" data-arg="${c}">${c === 'none' ? '不喊' : '喊「' + { atk: '猛攻', def: '穩守', dodge: '繞' }[c] + '」'}</button>`).join('')}</div>`);
        if (F && F.end) body += `<div class="acts"><button class="btn" type="button" data-act="next">${B.round >= 3 || F.lose ? '收工' : '下一場'}</button></div>`;
      } else body += `<p class="say">${B.done === 'lose' ? '你的機關獸散了架。匠人們吵成一團，說你腿配錯了。' : B.won >= 3 ? '連贏三場！匠人們把你抬起來繞台一圈。' : '今天打完了。'}</p>`;
      if (B.betRes) body += `<p class="say me">${esc(B.betRes)}</p>`;
      return { title: '機關鬥<small>奇肱國試機場・每旬第五日</small>', cls: 'wide', body: body + '<div class="acts"><button class="btn ghost" type="button" data-act="close">離開</button></div>' };
    },
    on: {
      p(a) { const [k, i] = a.split(','); sel[k] = +i; },
      build() { const c = hwxBoutCost(); if (countItem('qg_gear') < c.qg_gear || countItem('qg_spring') < c.qg_spring) return; takeItems('qg_gear', c.qg_gear); takeItems('qg_spring', c.qg_spring); B.mine = { n: '你的機關獸', p: Object.assign({}, sel) }; log(`你組了一隻「${hwxPartsN(sel)}」的機關獸上場。`, 'sys'); },
      bet() { if (B.bet || P.gold < HWX_BT.bet) return; P.gold -= HWX_BT.bet; B.bet = 1; const F = hwxHalf({ a: card[3].p, b: card[4].p, an: card[3].n, bn: card[4].n, ha: 40, hb: 40, r: 0, log: [] }, 6), win = F.ha >= F.hb;
        if (win) P.gold += HWX_BT.bet * 2; B.betRes = `${card[3].n}對${card[4].n}：${win ? card[3].n : card[4].n}贏了。${win ? `你押中了，拿回 ${HWX_BT.bet * 2} 兩。` : '你押的輸了。'}`; log(B.betRes, win ? 'good' : 'sys'); passTime(30, {}); UI.refresh(); },
      fight(c) { const o = card[B.round]; B.fight = hwxHalf({ a: B.mine.p, b: o.p, an: B.mine.n, bn: o.n, ha: 40, hb: 40, r: 0, log: [`對上${o.n}（${hwxPartsN(o.p)}），你喊：「${{ atk: '猛攻', def: '穩守', dodge: '繞' }[c]}！」`] }, 3, c); hwxBoutCheck(B); passTime(20, {}); },
      half(c) { const F = B.fight; if (c !== 'none') F.log.push(`你又喊：「${{ atk: '猛攻', def: '穩守', dodge: '繞' }[c]}！」`); hwxHalf(F, 3, c === 'none' ? '' : c); hwxBoutCheck(B, 1); passTime(20, {}); },
      next() { const F = B.fight; B.fight = null; if (F.lose || B.round >= 3) hwxBoutEnd(B); },
      close() { closePanel(); }
    }
  });
}
function hwxBoutCheck(B, last) {
  const F = B.fight; if (!(F.ha <= 0 || F.hb <= 0 || last)) return;
  F.end = 1; const win = F.hb <= 0 ? true : F.ha <= 0 ? false : F.ha >= F.hb; F.lose = !win; B.round++;
  if (win) { B.won++; F.log.push(`${F.bn}倒了！台下一陣叫好。`); } else F.log.push(`${F.an}散了架。台下的匠人吵起來了。`);
}
function hwxBoutEnd(B) {
  B.done = B.fight && B.fight.lose ? 'lose' : 'end'; if (B.won < 3 && B.done !== 'lose') B.done = B.won ? 'end' : 'lose';
  const pay = [0, 8, 20, 40][B.won]; P.gold += pay; if (B.won >= 3) { addItem('hwx_medal', 1); facRep('tiangong', 3, '機關鬥連贏三場'); }
  if (B.won) facRep('tiangong', 1, '機關鬥');
  log(`機關鬥：你贏了 ${B.won} 場${pay ? `，拿了 ${pay} 兩` : ''}${B.won >= 3 ? '、一枚機關鬥的銅章' : ''}。`, B.won ? 'good' : 'sys'); UI.refresh();
}
DEF.hwx_bhost = { id: 'hwx_bhost', n: '肱大嗓', role: '機關鬥的主事', job: 'smith', temper: 'frank', lvl: 4, per: 4, map: 'qigong', look: flL({ head: 'band', hair: '#3a2e26', skin: 2, body: 'vest', cloth: '#d84a3a', build: 'stout' }),
  pos: HWX_BT.host, sched: [[0, HWX_BT.host[0], HWX_BT.host[1], 0]], lines: ['「押！押！鐵牛今天腿換了履帶！」', '「自己組一隻上來也行，齒輪三個、發條一個！」', '「別吵！誰再吵誰上台！」', '「台下退後三尺，零件會飛。」'] };
AFF_GIFT.hwx_bhost = GIFT_JOB.smith || GIFT_JOB.drifter;
const HWX_FANS = [['hwx_bf1', '肱阿木', [61, 59], 'hot', ['「鐵牛！履帶壓過去！」', '「青蜂那對剪子，鬆動得跟爛牙似的。」', '「我押鐵牛三年了，輸了也押。」']],
  ['hwx_bf2', '肱老三', [66, 59], 'stingy', ['「水輪芯撐得久，第六回合見真章。」', '「去年鐵牛腿配錯才輸的，差兩分。」', '「年輕人看熱鬧，我看齒數。」']],
  ['hwx_bf3', '小肱妹', [65, 55], 'frank', ['「青蜂！快繞！繞到後面去！」', '「我也要組一隻，叫小青蜂。」', '「吵什麼吵，看！牠要出剪了！」']]];   // 三個看客：押鐵牛的、算齒數的老匠人、捧青蜂的小姑娘
for (const [id, n, pos, temper, lines] of HWX_FANS) { DEF[id] = { id, n, role: '看機關鬥的匠人', job: 'smith', temper, lvl: 3, per: 4, map: 'qigong', look: flL({ head: 'short', hair: '#3a2e26', skin: 1 + (n.length % 3), body: 'apron', cloth: ['#8a6a44', '#4a9a8a', '#b87a44'][n.length % 3] }), pos, sched: [[0, pos[0], pos[1], 0]],
  lines }; AFF_GIFT[id] = GIFT_JOB.smith || GIFT_JOB.drifter; }
function hwxBoutSync() {
  if (CUR_MAP !== 'qigong') return; const on = hwxBoutOn();
  hwxObjs('bout', on ? [[HWX_BT.at[0], HWX_BT.at[1], O.HWX_ARENA], [HWX_BT.at[0] + 1, HWX_BT.at[1], O.WIDE]] : null);
  for (const id of ['hwx_bhost', ...HWX_FANS.map(f => f[0])]) {
    const e = S.ents.find(x => x.def === id);
    if (on && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && !on && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
Object.assign(ODEF[O.HWX_ARENA], { use() { if (!hwxBoutOn()) return UI.info('機關鬥台', '一圈銅欄的方台。每旬第五日午後開鬥。'); hwxBoutPanel(); }, hint() { return hwxHint('機關鬥', hwxBoutOn() ? '' : '每旬第五日 14–18 時'); } });

/* ---------- 每格畫面：擺設、人 ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; hwxSameSync(); hwxLampSync(); hwxBoutSync(); }; }

/* ---------- 頭上的按鈕 ---------- */
Object.assign(HB, { hwx_race: ['hwx_kmodel', '飛車競速'], hwx_lampmk: ['hwx_lantern', '做一盞燈'], hwx_note: ['hwx_lampnote', '交字條'], hwx_tmtake: ['hwx_trinket', '幫他認人'], hwx_tmtry: ['hwx_trinket', '是你嗎？'],
  hwx_mask: ['hwx_mask', '買面具'], hwx_bout: ['hwx_medal', '機關鬥'] });
WK_TALK.push((e) => {
  const d = e.def, out = [], fx = S.hwx && S.hwx.fx;
  if (d === 'hwx_fcoff') { const w = hwxRaceWhy(); out.push({ act: 'hwx_race', label: '報名飛車競速', extra: w || '五道門・五秒', dis: !!w }); }
  if (d === 'hwx_lmk') out.push({ act: 'hwx_lampmk', label: '做一盞燈', extra: fx && fx.lamp && fx.lamp.y === flYear(S.t) ? '放過了' : '2 兩・寫一個名字' });
  if (fx && fx.notes && fx.notes.includes(d) && countItem('hwx_lampnote')) out.push({ act: 'hwx_note', label: '交燈裡的字條', extra: '寫給他的' });
  if (d === 'hwx_task') out.push({ act: 'hwx_tmtake', label: '幫他認人', extra: fx && fx.tm && fx.tm.y === flYear(S.t) ? (fx.tm.done ? '交到了' : '再聽一次') : '收下布包' });
  if (countItem('hwx_tmgift') && hwxSame() && DEF[d] && DEF[d].map === 'sanshen') out.push({ act: 'hwx_tmtry', label: '是你嗎？', extra: '交布包' });
  if (d === 'hwx_tmask') out.push({ act: 'hwx_mask', label: '買一張白面具', extra: '12 兩', dis: P.gold < 12 });
  if (d === 'hwx_bhost') out.push({ act: 'hwx_bout', label: '機關鬥', extra: hwxBoutOn() ? '押注・自己組一隻' : '收了', dis: !hwxBoutOn() });
  return out;
});
Object.assign(WK_ON, {
  hwx_race() { const w = hwxRaceWhy(); if (w) { this.line = `「${w}。」`; return; } headClose(); hwxRacePanel(); },
  hwx_lampmk() { const r = hwxLampMake(); if (r) this.line = r; },
  hwx_note(e) { this.line = hwxNoteGive(e); }, hwx_tmtake() { this.line = hwxTmTake(); }, hwx_tmtry(e) { this.line = hwxTmTry(e); },
  hwx_mask() { this.line = hwxMaskBuy(); }, hwx_bout() { headClose(); hwxBoutPanel(); }
});

/* ---------- 說明 ---------- */
// 「各地的節」那一頁在主線上已經滿了（1280×800 剛好不用捲），三個節不往 FL_HELP2 加一行；歲時頁、日期旁的提示（UD_AT／UD_DO）照常有。見回報
hwxHelp('奇肱國', [['機關鬥', `每旬第 5 日 14–18 時，試機場找肱大嗓：押一場（${HWX_BT.bet} 兩），或花齒輪、發條組一隻（腿臂芯互剋）連打三場`]]);
