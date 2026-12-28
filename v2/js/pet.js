'use strict';
/* 第 44 批 4B 寵物：貓狗、詞綴、親密、「夥伴」頁。畫在 art_pet.js；給別的工作項用的介面寫在 docs/specs/batch44/api_4B.md。
 * 寵物不放進 S.ents（存在 S.pw.list）：遊戲裡掃 S.ents 的地方（敵人找目標、目擊、律法、人頭數、範圍傷害）自然都碰不到牠。
 * 畫：render.js 一行把 pwDrawList() 排進同一列；drawEnt 包一層，遇到寵物改走 pwDraw。動：passTime 包一層，每一步之後 pwStep。
 * 存檔 S.pw = { list 牠們（跟著的、在家的、街上的流浪貓狗）, seq, shop{圖: {d 哪天, pets 三隻}}, sg{圖: 1 流浪的放過了}, d 上次換日 }，
 * 每隻 { id, kind, c 毛色, n 名字, af 好詞綴, bad 小毛病, xp 親密, ps 'follow'|'home'|'stray', hm 家, m 圖, x, y, full 餓到幾點, fedD/fedN, patD, walk, fd 流浪時餵過的日子 } */

/* ---------- 數字 ---------- */
const PW_N = {
  HEART: [4, 14, 28],   // 親密到這些就是 1、2、3 顆心（一天最多：跟著走 2、摸 2、餵 1 → 約六、七天到第三顆）
  FULL: 2880, FULL_TAN: 720,   // 餵一次撐多久（分鐘）：兩天沒餵就悶悶不樂；貪吃的半天
  PRICE: [30, 80], SHOP_N: 3, OPEN: [7, 19],
  HOME_MAX: 2, ALL_MAX: 3,
  WALK_DAY: 30,   // 一天一起走滿幾步算「一起走了一天」
  TAME: 3,   // 流浪的餵滿幾個不同的日子會跟你走
  HU_EVERY: 3, HU_DMG: [3, 6], XIU_R: 6, LING_R: 10, JIAN_P: 0.35, KAN_H: 4, CAI: [0.95, 1.05], AN: 1.25, JING: 0.5, NUAN: 0.8, NIE: 0.85, JIAO: 1.15, YE: 2, DIAO_P: 0.3, GAN_LV: 20
};

/* ---------- 種類與詞綴 ---------- */
// 種類：n 名、eat 'any'（什麼都吃）或 'meat'（只吃肉和魚）、pool 好詞綴、names 取名用、fur 毛色名（art_pet.js PW_FUR）
const PW_KINDS = {
  dog: { n: '狗', eat: 'any', pool: ['xiu', 'hu', 'jing', 'gan', 'zong', 'diao', 'lie', 'kan'], names: ['小黃', '阿旺', '黑子', '來福', '豆子', '阿虎', '大白', '旺財'] },
  cat: { n: '貓', eat: 'meat', pool: ['shu', 'ye', 'cai', 'an', 'nie', 'ling', 'nuan', 'jian'], names: ['咪咪', '小橘', '煤球', '團子', '阿福', '雪球', '花捲', '湯圓'] }
};
const PW_BADS = ['tan', 'dan', 'nian', 'jiao'];
// 詞綴：n 名（≤4 字）、d 一行效果（≤14 字）、w 誰算數：'f' 跟著的（預設）、'h' 在家的、'b' 都算
const PW_AF = {
  xiu: { n: '嗅藏', d: '附近有礦頭包袱會叫' }, hu: { n: '護主', d: '會咬靠近你的敵人' }, jing: { n: '警醒', d: '露宿被偷襲少一半' },
  gan: { n: '趕獸', d: '小獸貼近才發現你' }, zong: { n: '尋蹤', d: '能看獸跡、懸賞更準' }, diao: { n: '叼箭', d: '射出的箭常叼回來' },
  lie: { n: '獵伴', d: '剝獸多一塊肉' }, kan: { n: '看家', d: '家裡睡得更安穩', w: 'h' },
  shu: { n: '捕鼠', d: '曬的肉魚不會壞', w: 'b' }, ye: { n: '夜眼', d: '夜裡和地城看得遠' }, cai: { n: '招財', d: '買便宜、賣貴一點' },
  an: { n: '安神', d: '露宿睡得更好' }, nie: { n: '躡足', d: '走路不易被察覺' }, ling: { n: '靈覺', d: '邪物靠近會示警' },
  nuan: { n: '暖懷', d: '寒意長得慢一點' }, jian: { n: '撿寶', d: '偶爾叼回小東西' },
  tan: { n: '貪吃', d: '一天要餵兩回', bad: 1 }, dan: { n: '膽小', d: '打起來詞綴不管用', bad: 1 },
  nian: { n: '黏人', d: '留在家裡就不高興', bad: 1, w: 'b' }, jiao: { n: '愛叫', d: '走路容易被察覺', bad: 1 }
};
const pwIc = (code) => (PW_AF[code] && PW_AF[code].ic) || 'pwa_' + code;
// 人看到的東西：DEF 一個毛色一筆（eLook、portraitURL 要），流浪的沒有項圈另一筆
function pwDefs(kind) {
  const K = PW_KINDS[kind], F = (typeof PW_FUR !== 'undefined' && PW_FUR[kind]) || PW_FUR.dog;
  for (let c = 0; c < F.length; c++) for (const s of ['', 's', 'q']) DEF['pw_' + kind + c + s] = { id: 'pw_' + kind + c + s, n: F[c].n + K.n, spr: 'pw_' + kind + c + s, pwPet: 1 };
}
for (const k in PW_KINDS) pwDefs(k);
// 新種類（4E 的野生貂、猴、鷹）：pool 自己的詞綴（先用 pwAfAdd 登記），fur 三種毛色，draw/sleep/face 自己的畫法（沒給用狗的）
function pwKindAdd(id, def) {
  PW_KINDS[id] = Object.assign({ n: id, eat: 'any', pool: [], names: ['小' + (def.n || id)] }, def);
  if (def.fur) PW_FUR[id] = def.fur; if (def.draw) PW_DRAW[id] = def.draw;
  pwDefs(id); return PW_KINDS[id];
}
function pwAfAdd(code, def) { PW_AF[code] = Object.assign({ n: code, d: '' }, def); return PW_AF[code]; }

/* ---------- 存檔與讀 ---------- */
function pwS() {
  const s = S.pw || (S.pw = {});
  if (!s.list) s.list = []; if (!s.shop) s.shop = {}; if (!s.sg) s.sg = {}; if (!s.seq) s.seq = 1; if (s.d === undefined) s.d = day();
  return s;
}
const pwIs = (e) => !!(e && e.pw);
const pwMine = (e) => e.ps === 'follow' || e.ps === 'home';
const pwAll = () => (S && S.pw ? S.pw.list.filter(pwMine) : []);
const pwCur = () => (S && S.pw ? S.pw.list.find(e => e.ps === 'follow') || null : null);
const pwHomeList = () => pwAll().filter(e => e.ps === 'home');
const pwHouse = () => typeof HOME_SITES !== 'undefined' && HOME_SITES.some(s => homeMine(s.id));
const pwHearts = (e) => PW_N.HEART.filter(v => (e.xp || 0) >= v).length;
const pwSulky = (e) => pwMine(e) && (S.t > (e.full || 0) || (e.bad === 'nian' && e.ps === 'home'));
const pwKindName = (e) => DEF[pwDefId(e)].n;
const pwDefId = (e) => 'pw_' + e.kind + e.c + (e.ps === 'stray' ? 's' : e.q ? 'q' : '');
const pwColOf = (t) => (t === 's' ? 0 : t === 'q' ? 2 : 1);
// 項圈：0 沒有、1 紅的、2 銅鈴的（pet2.js）
const pwCol = (e) => (e.ps === 'stray' ? 0 : e.q ? 2 : 1);
// 這隻現在管用的詞綴：好詞綴照心數一個一個開（三顆心全開）；悶悶不樂全關；膽小的打起來全關；小毛病一直都在
function pwActive(e) {
  if (!pwMine(e)) return [];
  const h = pwHearts(e), good = pwSulky(e) || (e.bad === 'dan' && dangerNear()) ? [] : e.af.slice(0, h >= 3 ? e.af.length : h);
  return e.bad ? good.concat(e.bad) : good;
}
// 這個詞綴現在有沒有在幫你（誰算數照 PW_AF.w）
function pwHas(code) {
  if (!S || !S.pw) return false; const w = (PW_AF[code] && PW_AF[code].w) || 'f';
  return S.pw.list.some(e => ((w === 'f' && e.ps === 'follow' && !e.wait) || (w === 'h' && e.ps === 'home') || (w === 'b' && pwMine(e))) && pwActive(e).includes(code));
}

// 本事的級數（年資升的，pet2.js；存在 e.lv = { 詞綴: 級 }）：管用的那幾隻裡最高的。每一級效果多兩成：pwAmt 給加的數字、pwMul 給倍率（0 級跟原本一樣）
const PW_LV = 0.2;
function pwLv(code) {
  if (!pwHas(code)) return 0; const w = (PW_AF[code] && PW_AF[code].w) || 'f'; let n = 0;
  for (const e of S.pw.list) if (e.lv && e.lv[code] > n && (w === 'f' ? e.ps === 'follow' : w === 'h' ? e.ps === 'home' : pwMine(e)) && pwActive(e).includes(code)) n = e.lv[code];
  return n;
}
const pwAmt = (code, v) => v * (1 + PW_LV * pwLv(code));
const pwMul = (code, v) => Math.max(0.1, 1 + (v - 1) * (1 + PW_LV * pwLv(code)));

/* ---------- 擲詞綴、做一隻 ---------- */
// 寵物自己的亂數（不吃 Math.random：別的系統、測試的種子序列不會因為多了貓狗而整串錯開）；測試可以換掉 pwRnd
let PW_RS = (Date.now() ^ 0x5bd1e995) | 0;
function pwRnd() { PW_RS = (PW_RS + 0x6D2B79F5) | 0; let t = Math.imul(PW_RS ^ (PW_RS >>> 15), PW_RS | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pwRi = (a, b) => a + Math.floor(pwRnd() * (b - a + 1));
const pwPick = (a) => a[Math.floor(pwRnd() * a.length)];
// 好的 1 個 60%、2 個 30%、3 個 10%；30% 帶小毛病，帶的多給一個好的
function pwRoll(kind) {
  const pool = PW_KINDS[kind].pool.slice(), r = pwRnd(), n0 = r < 0.6 ? 1 : r < 0.9 ? 2 : 3, bad = pwRnd() < 0.3 ? pwPick(PW_BADS) : '';
  const n = Math.min(pool.length, n0 + (bad ? 1 : 0)), af = [];
  while (af.length < n) af.push(pool.splice(Math.floor(pwRnd() * pool.length), 1)[0]);
  return { af, bad };
}
function pwNew(kind, o) {
  o = o || {}; const s = pwS(), K = PW_KINDS[kind], nf = ((PW_FUR[kind] || PW_FUR.dog).length);
  const r = o.af ? { af: o.af.slice(), bad: o.bad || '' } : pwRoll(kind), c = o.c !== undefined ? o.c : pwRi(0, nf - 1);
  return pwFix({ id: 'pwp' + s.seq++, pw: 1, k: 'ani', kind, c, n: o.n || pwPick(K.names), af: r.af, bad: r.bad, xp: o.xp || 0, ps: o.ps || 'stray',
    m: mapId(), x: P.x, y: P.y, full: S.t + PW_N.FULL, fedD: -1, fedN: 0, patD: -1, walk: 0, fd: [], hp: 1, mhp: 1 });
}
// def 是算出來的（不存）：讀檔後補回 getter
function pwFix(e) { const d = Object.getOwnPropertyDescriptor(e, 'def'); if (!d || !d.get) { delete e.def; Object.defineProperty(e, 'def', { get() { return pwDefId(this); }, enumerable: false, configurable: true }); } e.pw = 1; e.k = 'ani'; if (!e.af) e.af = []; if (!e.fd) e.fd = []; return e; }
const pwPrice = (p) => clamp(PW_N.PRICE[0] + (p.af.length - 1) * 18 + ((p.id.charCodeAt(p.id.length - 1) * 7) % 9) - (p.bad ? 6 : 0), PW_N.PRICE[0], PW_N.PRICE[1]);
// 給玩家一隻（買到、收服；4E 抓到的野生的也走這裡）：有跟著的又有房子就送回家；回傳那一隻，放不下回 null
function pwAdd(kind, o) {
  o = o || {}; const s = pwS(), mine = pwAll();
  if (!PW_KINDS[kind] || mine.length >= PW_N.ALL_MAX || (mine.length && !pwHouse())) return null;
  const home = pwCur() ? pwHomeSite() : null; if (pwCur() && (!home || pwHomeList().length >= PW_N.HOME_MAX)) return null;
  const e = o.pet || pwNew(kind, o); e.ps = home ? 'home' : 'follow'; if (e.full < S.t) e.full = S.t + PW_N.FULL;
  if (home) pwSendHome(e, home); else { e.m = mapId(); const p = pwNear(P.x, P.y); e.x = p[0]; e.y = p[1]; }
  if (!s.list.includes(e)) s.list.push(e);
  return pwFix(e);
}
// 家：第一處自己的宅子
const pwHomeSite = () => (typeof HOME_SITES !== 'undefined' && HOME_SITES.find(s => homeMine(s.id))) || null;
function pwSendHome(e, site) {
  e.ps = 'home'; e.hm = site.id; e.m = site.map;
  const cs = homeCells(site, 'in').filter(([x, y]) => site.map !== mapId() || (passable(x, y) && !entAt(x, y))); const c = cs.length ? pwPick(cs) : [site.x + 1, site.y + 1];
  e.x = c[0]; e.y = c[1];
}

/* ---------- 吃 ---------- */
const PW_NOEAT = /茶|酒|燒刀|釀|丸|霉|水囊|窮奇燒|關後燒|不認得|祭/;
const PW_VEG = /菜|蘿蔔|水草|筍|果/;
const PW_MEAT = /肉|魚|鱔|鯉|梭|鱗|蝦|鱬|鱧|乾貝|海膽|鯨/;
function pwEats(kind, id) {
  const I = ITEMS[id]; if (!I || PW_NOEAT.test(I.n) || /^mold_/.test(id)) return false;
  const meat = PW_MEAT.test(I.n) && (I.t === 'food' || I.t === 'material');
  if ((PW_KINDS[kind] || {}).eat === 'veg') return !meat && !/種子/.test(I.n) && (I.t === 'food' || (I.t === 'material' && PW_VEG.test(I.n)));
  return (PW_KINDS[kind] || PW_KINDS.dog).eat === 'meat' ? meat : meat || I.t === 'food';
}
// 背包裡最便宜、牠肯吃的
function pwFood(e) { let best = null; for (const it of P.inv) if (pwEats(e.kind, it.id) && (!best || ITEMS[it.id].v < ITEMS[best.id].v)) best = it; return best; }
const pwFeedCap = (e) => (e.bad === 'tan' ? 2 : 1);
function pwFeed(e) {
  if (e.ps !== 'stray' && e.fedD === day() && e.fedN >= pwFeedCap(e)) return log(`${e.n}今天吃過了。`);
  if (e.ps === 'stray' && e.fd.includes(day())) return log('牠今天吃過了，明天再來。');
  const it = pwFood(e); if (!it) return log(e.kind === 'cat' || (PW_KINDS[e.kind] || {}).eat === 'meat' ? '背包裡沒有肉或魚，牠不吃別的。' : (PW_KINDS[e.kind] || {}).eat === 'veg' ? '背包裡沒有菜、果或乾糧，牠不吃葷的。' : '背包裡沒有吃的。', 'bad');
  const nm = ITEMS[it.id].n; takeItems(it.id, 1);
  if (e.ps === 'stray') { e.fd.push(day()); if (e.fd.length > PW_N.TAME) e.fd.shift(); log(`你餵牠吃了${nm}。牠吃得狼吞虎嚥（餵過 ${e.fd.length}／${PW_N.TAME} 天）。`); UI.emote(e, '♥'); if (e.fd.length >= PW_N.TAME) pwTame(e); return; }
  const was = pwSulky(e); if (e.fedD !== day()) { e.fedD = day(); e.fedN = 0; pwXp(e, 1); } e.fedN++;
  e.full = S.t + (e.bad === 'tan' ? PW_N.FULL_TAN : PW_N.FULL);
  log(was && !pwSulky(e) ? `${e.n}吃了${nm}，又黏過來了。` : `${e.n}吃了${nm}。`, 'good'); pwHeart(e);
}
// 流浪的跟你走：沒有房子又已經有一隻就不肯（頭上說一句）
function pwTame(e) {
  const mine = pwAll();
  if ((mine.length && !pwHouse()) || mine.length >= PW_N.ALL_MAX || (pwCur() && pwHomeList().length >= PW_N.HOME_MAX)) { say(e, mine.length >= PW_N.ALL_MAX || pwHouse() ? '（牠看看你家那幾隻，縮了回去。）' : `（牠看看${pwCur() ? pwCur().n : '你身邊那隻'}，不肯跟來。）`); return false; }
  e.fd = []; e.xp = PW_N.HEART[0]; const s = pwS(); s.list.splice(s.list.indexOf(e), 1);
  const r = pwAdd(e.kind, { pet: e }); if (!r) { s.list.push(e); e.ps = 'stray'; return false; }
  log(r.ps === 'home' ? `牠認得你了。你身邊已經有${pwCur().n}，就讓牠回你家去。` : `牠認得你了，搖搖晃晃跟在你腳邊。給牠取個名字吧（頭上的按鈕）。`, 'good'); pwHeart(r); return true;
}

/* ---------- 親密 ---------- */
function pwXp(e, n) {
  const h0 = pwHearts(e); e.xp = (e.xp || 0) + n; const h1 = pwHearts(e);
  if (h1 > h0) {
    const opened = e.af.slice(h0 >= 3 ? e.af.length : h0, h1 >= 3 ? e.af.length : h1).map(c => '「' + PW_AF[c].n + '」').join('');
    log(`${e.n}跟你更親了（${'♥'.repeat(h1)}）${opened ? '：' + opened + '開了' : ''}。`, 'good'); pwHeart(e);
  }
}
function pwPat(e) {
  if (e.ps === 'stray') { UI.emote(e, '♥'); return log('牠讓你摸了一下，又縮回去。'); }
  pwHeart(e);
  if (e.patD === day()) return log(`${e.n}瞇起眼睛。`);
  e.patD = day(); pwXp(e, e.q ? 3 : 2); log(pwSulky(e) ? `${e.n}讓你摸了，還是悶悶的。` : e.kind === 'cat' ? `${e.n}呼嚕呼嚕地蹭你的手。` : `${e.n}${(PW_KINDS[e.kind] || {}).pat || '搖著尾巴，舔了舔你的手'}。`);
}
const pwHeart = (e) => { e._ht = performance.now(); };

/* ---------- 位置 ---------- */
// 寵物要避開的格子（4E 的火）：PW_AVOID.push((x, y, e) => true 就不站上去)
const PW_AVOID = [];
const pwAvoid = (x, y, e) => PW_AVOID.some(f => { try { return f(x, y, e); } catch (er) { return false; } });
const pwFree = (x, y, e) => inb(x, y) && passable(x, y) && !entAt(x, y) && !(x === P.x && y === P.y) && !pwAvoid(x, y, e) && !S.pw.list.some(o => o !== e && o.m === mapId() && o.x === x && o.y === y);
// 人旁邊的空格：先找背後（臉朝的反方向）
function pwNear(x, y, e) {
  const f = P.face || [P.fx || 1, 0], back = [-f[0], -f[1]];
  const ring = [back].concat(DIRS.filter(d => d[0] !== back[0] || d[1] !== back[1]), [[1, 1], [-1, 1], [1, -1], [-1, -1]]);
  for (const r of [1, 2]) for (const [dx, dy] of ring) { const nx = x + dx * r, ny = y + dy * r; if (pwFree(nx, ny, e)) return [nx, ny]; }
  return [x, y];
}
function pwMove(e, x, y) {
  if (e.x === x && e.y === y) return;
  const dx = x - e.x, dy = y - e.y; if (Math.abs(dx) + Math.abs(dy) <= 3) UI.anim(e, e.x, e.y);
  e.dir = Math.abs(dx) >= Math.abs(dy) ? 'side' : dy > 0 ? 'down' : 'up'; if (dx) e.fx = dx > 0 ? 1 : -1;
  e.x = x; e.y = y; e._mvT = performance.now(); e._slT = 0;
}
function pwPlace(e) { e.wait = 0; e.m = mapId(); const p = pwNear(P.x, P.y, e); e.x = p[0]; e.y = p[1]; e._mvT = performance.now(); e._slT = 0; ANIM.delete(e.id); PW_TR.length = 0; }

/* ---------- 每一步 ---------- */
let PW_TR = [], PW_LAST = null, PW_TURN = 0;   // 玩家走過的格子（跟著的照這條路走）、上一步玩家在哪
function pwStep() {
  if (!S || !P || S.over) return; const s = pwS(); PW_TURN++;
  if (s.d !== day()) { const d0 = s.d; s.d = day(); if (day() > d0) pwDaily(day() - d0); }
  const here = mapId(), moved = !PW_LAST || PW_LAST[0] !== P.x || PW_LAST[1] !== P.y || PW_LAST[2] !== here;
  if (moved && PW_LAST && PW_LAST[2] === here) { PW_TR.push([PW_LAST[0], PW_LAST[1]]); if (PW_TR.length > 6) PW_TR.shift(); }
  if (PW_LAST && PW_LAST[2] !== here) PW_TR.length = 0;
  PW_LAST = [P.x, P.y, here];
  const f = pwCur();
  if (f && !(f.wait && f.m === here && xmWaitStep(f))) {
    if (f.m !== here || Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) > 4) pwPlace(f);
    else if (moved) {
      const t = PW_TR[PW_TR.length - 1], on = f.x === P.x && f.y === P.y;
      if (on || Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) >= 2) {   // 跟在後面一兩格：踩到牠就換位（窄路上自然走在後面）
        if (t && pwFree(t[0], t[1], f)) pwMove(f, t[0], t[1]); else if (on || mdist(f, P) > 2) { const p = pwNear(P.x, P.y, f); pwMove(f, p[0], p[1]); }
        f.walk = (f.walk || 0) + 1;
      }
    } else if (entAt(f.x, f.y) || pwAvoid(f.x, f.y, f)) { const p = pwNear(P.x, P.y, f); pwMove(f, p[0], p[1]); }   // 鎮民走到牠那一格、腳下著火：讓開
    if (f.m === here) pwHelp(f);
  }
  if (PW_TURN % 3 === 0) for (const e of s.list) if (e.m === here && e !== f) pwWander(e);
  if (PW_TURN % 3 === 1 && f) pwKids(f);
}
// 在家的在屋裡走走；流浪的在鎮上晃（不進屋）
function pwWander(e) {
  if (pwRnd() < 0.5 || (HEAD && HEAD.e === e) || mdist(e, P) <= 1) return;
  const d = pwPick(DIRS), nx = e.x + d[0], ny = e.y + d[1];
  if (!pwFree(nx, ny, e)) return;
  if (e.ps === 'home') { const site = HOME_BY[e.hm]; if (!site || !homeCells(site, 'in').some(([x, y]) => x === nx && y === ny)) return; }
  else if (e.ps === 'stray' && (!inTown(nx, ny) || BIN[K(nx, ny)] >= 0 || OB[K(nx, ny)] === O.DOOR)) return;
  pwMove(e, nx, ny);
}
// 孩子走近：一天一次說一句，寵物頭上跳心（孩子只摸、只看，不買不抓）
const PW_KID = ['哇，是{k}！好可愛。', '牠叫什麼名字呀？', '我可以摸摸牠嗎？'];
function pwKids(f) {
  if (typeof childIs !== 'function') return; const s = pwS(); s.kid = s.kid || {}; if (s.kid.d !== day()) s.kid = { d: day(), n: [] };
  for (const e of S.ents) {
    if (e.dead || !childIs(e) || e.st === 's' || mdist(e, f) > 2 || s.kid.n.includes(e.id)) continue;
    s.kid.n.push(e.id); if (s.kid.n.length > 8) s.kid.n.shift();
    say(e, pwPick(PW_KID).replace('{k}', PW_KINDS[f.kind].n)); pwHeart(f); return;
  }
}
// 換日：一起走滿一天 +2；撿寶
function pwDaily(n) {
  for (const e of pwAll()) {
    if (e.ps === 'follow' && (e.walk || 0) >= PW_N.WALK_DAY) pwXp(e, 2);
    e.walk = 0;
    if (e.ps === 'follow' && pwActive(e).includes('jian') && pwRnd() < pwAmt('jian', PW_N.JIAN_P)) pwJian(e);
  }
  xmDaily(n || 1);
  for (const k in S.pw.shop) if (S.pw.shop[k].d !== day()) delete S.pw.shop[k];   // 過期的貨收掉（不一直長）
}
function pwJian(e) {
  const g = pwPick([['berry', 2], ['herb_zx', 1], ['wood', 2], ['gold', 0]]);
  if (g[0] === 'gold') { const n = pwRi(3, 8); P.gold += n; log(`${e.n}叼回來一個小錢袋，裡面有 ${n} 兩。`, 'good'); }
  else { addItem(g[0], g[1]); log(`${e.n}叼回來${ITEMS[g[0]].n} ×${g[1]}。`, 'good'); }
  pwHeart(e);
}
// 跟著的每一步會做的事：護主、嗅藏、靈覺
function pwHelp(f) {
  const act = pwActive(f); if (!act.length) return;
  const s = pwS(); if (!s.seen || s.seen.d !== day()) s.seen = { d: day(), k: [] };
  if (act.includes('hu') && PW_TURN % PW_N.HU_EVERY === 0) {
    const t = S.ents.find(e => !e.dead && e.k === 'mon' && isHostile(e) && mdist(e, P) <= 1 && mdist(e, f) <= 2);
    if (t) { const d = Math.round(pwAmt('hu', pwRi(PW_N.HU_DMG[0], PW_N.HU_DMG[1]))); t.hp -= d; UI.float(t.x, t.y, '-' + d, '#ffb0a0'); log(`${f.n}撲上去咬了${eName(t)}一口（${d}）。`); if (t.hp <= 0) killEnt(t, P); }
  }
  if (act.includes('xiu') && PW_TURN % 2 === 0) {
    const R = Math.round(pwAmt('xiu', PW_N.XIU_R)); let hit = null;
    for (const g of S.gitems) if (!(g.z >= 0) && Math.abs(g.x - f.x) <= R && Math.abs(g.y - f.y) <= R && !s.seen.k.includes('g' + g.x + ',' + g.y)) { hit = ['g' + g.x + ',' + g.y, g.x, g.y, '地上有東西']; break; }
    if (!hit && typeof NODE_AT !== 'undefined' && outdoors()) {
      for (let y = f.y - R; y <= f.y + R && !hit; y++) for (let x = f.x - R; x <= f.x + R; x++) {
        if (!inb(x, y)) continue; const k = K(x, y), N = NODE_AT[k]; if (!N || GN[N.o].kind !== 'ore' || nodePicked(k) || nodeHidden(k) || s.seen.k.includes('n' + k)) continue;
        hit = ['n' + k, x, y, '那邊有礦頭']; break;
      }
    }
    if (hit) { s.seen.k.push(hit[0]); if (s.seen.k.length > 40) s.seen.k.shift(); UI.float(hit[1], hit[2], '！', '#ffe27a'); say(f, f.kind === 'cat' ? '喵！' : '汪汪！'); log(`${f.n}朝${COMPASS[(Math.round(Math.atan2(hit[2] - P.y, hit[1] - P.x) / (Math.PI / 4)) + 8) % 8]}邊叫：${hit[3]}。`); }
  }
  if (act.includes('ling')) {
    const t = S.ents.find(e => !e.dead && e.k === 'mon' && FOE[e.mon] && !FOE[e.mon].beast && !WD_HUMAN(e) && mdist(e, P) <= pwAmt('ling', PW_N.LING_R) && !s.seen.k.includes('l' + e.id));
    if (t) { s.seen.k.push('l' + t.id); if (s.seen.k.length > 40) s.seen.k.shift(); say(f, '（毛全豎了起來）'); log(`${f.n}弓起背，朝${eName(t)}那邊低吼：有邪物靠近。`, 'bad'); }
  }
}

/* ---------- 掛到遊戲上 ---------- */
{ const T0 = passTime; passTime = function (mins, o) {
  const t0 = S ? S.t : 0, r = T0.apply(this, arguments);
  try { if (S && S.t - t0 >= 240) { const now = performance.now(); for (const e of (S.pw ? S.pw.list : [])) e._slT = now; } pwStep(); } catch (er) { console.error('pwStep', er); }
  return r;
}; }
{ const G0 = gotoMap; gotoMap = function () { const r = G0.apply(this, arguments); const f = S && S.pw && pwCur(); if (f) pwPlace(f); pwSpawnMap(); pwVendSync(); PW_LAST = null; return r; }; }
{ const R0 = revive; revive = function () { const r = R0.apply(this, arguments); const f = S && S.pw && pwCur(); if (f && !S.over && !S.arrest) { pwPlace(f); pwHeart(f); log(`${f.n}守在你身邊，一直沒走開。`); } return r; }; }
{ const L0 = loadState; loadState = function () { const r = L0.apply(this, arguments); if (r && S) { pwS().list.forEach(pwFix); PW_TR.length = 0; PW_LAST = null; pwSpawnMap(); pwVendSync(); } return r; }; }
{ const N0 = newGame; newGame = function () { const r = N0.apply(this, arguments); pwS(); PW_TR.length = 0; PW_LAST = null; pwSpawnMap(); pwVendSync(); return r; }; }
{ const M0 = mapTick; mapTick = function (o) { M0(o); pwVendSync(); }; }

// 流浪的：每張有鎮的圖第一次來，舊城區放 1–2 隻、新市區放 1 隻（舊存檔補上新市區那隻；s.sg 1＝只放過舊城區）
function pwSpawnMap() {
  const s = pwS(), m = mapId(), T = MAPS[m] && MAPS[m].town; if (!T) return;
  const drop = (n, [x0, y0, x1, y1]) => {
    for (let i = 0, put = 0; i < 400 && put < n; i++) {
      const x = pwRi(x0, x1), y = pwRi(y0, y1); if (!inTown(x, y) || BIN[K(x, y)] >= 0 || OB[K(x, y)] || !pwFree(x, y, null) || mdist({ x, y }, P) < 4) continue;
      const e = pwNew(pwPick(['dog', 'cat'])); e.ps = 'stray'; e.m = m; e.x = x; e.y = y; s.list.push(pwFix(e)); put++;
    }
  };
  if (!s.sg[m]) { s.sg[m] = 1; drop(pwRi(1, 2), T.rect); }
  if (T.market && s.sg[m] < 2) { s.sg[m] = 2; drop(1, T.market.rect); }
}

/* ---------- 畫 ---------- */
// render.js：玩家之後把同一張圖上的寵物排進列（地城只畫看得到的）
function pwDrawList() {
  if (!S || !S.pw) return []; const m = mapId(), dn = !outdoors();
  return S.pw.list.filter(e => e.m === m && (!dn || VIS[K(e.x, e.y)]));
}
{ const DE0 = drawEnt; drawEnt = function (e, p, now) { if (e && e.pw) return pwDraw(e, p, now); return DE0.apply(this, arguments); }; }
function pwPose(e, now) {
  const a = ANIM.get(e.id), idle = now - (e._mvT || 0);
  if (a && a.type === 'move') return [e.dir || 'side', ((now - a.t0) / a.dur < 0.5 ? 0 : 1)];
  const night = isNight() && outdoors();
  if (e._slT || ((e.ps === 'home' || e.ps === 'stray') && night && idle > 1200) || (e.ps === 'follow' && idle > (night ? 6000 : 25000))) return ['sleep', ((now / 900) | 0) % 2];
  if (idle > 1200) return ['sit', ((now / (e.kind === 'cat' || /^xm/.test(e.kind) ? 700 : 260)) | 0) % 2 && !pwSulky(e) ? 1 : 0];
  return [e.dir || 'side', 0];
}
function pwDraw(e, p, now) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy) - Math.round(p[2] || 0), [pose, fr] = pwPose(e, now);
  const spr = pwSpr(e.kind, e.c, pwCol(e)), im = spr[pose][fr];
  if (pose === 'side' && (e.fx || -1) > 0) { vg.save(); vg.translate(sx + 16, sy); vg.scale(-1, 1); vg.drawImage(im, 0, 0); vg.restore(); } else vg.drawImage(im, sx, sy);
  if (pose === 'sleep' && ((now / 1200) | 0) % 3 === 0) { vg.fillStyle = '#e8eef4'; vg.font = '6px monospace'; vg.fillText('z', sx + 12, sy + 6 - ((now / 200) % 6)); }
  if (pwSulky(e)) pwCloudPx(vg, sx + 3, sy - 8 + (pose === 'sleep' ? 6 : pose === 'sit' ? 0 : 2), ((now / 300) | 0) % 2);
  const ht = now - (e._ht || -9e9);
  if (ht < 1100) { const t = ht / 1100; vg.globalAlpha = t > 0.75 ? (1 - t) / 0.25 : 1; pwHeartPx(vg, sx + 4, sy - 4 - Math.round(Math.sin(Math.min(1, t * 1.6) * Math.PI) * 6) - Math.round(t * 3)); vg.globalAlpha = 1; }
}
// 頭像：bustURL 遇到 pw_ 開頭的 spr 改用寵物的臉
{ const B0 = bustURL; bustURL = function (look) {
  if (look && typeof look.spr === 'string' && look.spr.startsWith('pw_')) { const m = /^pw_([a-z]+)(\d)([sq]?)$/.exec(look.spr); if (m) return pwFaceURL(m[1], +m[2], pwColOf(m[3])); }
  return B0.apply(this, arguments);
}; }
const PW_LOOK0 = charSprite;
charSprite = function (look) { if (look && typeof look.spr === 'string' && look.spr.startsWith('pw_')) { const m = /^pw_([a-z]+)(\d)([sq]?)$/.exec(look.spr); if (m) return pwSpr(m[1], +m[2], pwColOf(m[3])).down[0]; } return PW_LOOK0.apply(this, arguments); };

/* ---------- 碰到牠：走上去、按 F、滑鼠 ---------- */
const pwAt = (x, y) => (S && S.pw ? S.pw.list.find(e => e.m === mapId() && e.x === x && e.y === y) || null : null);
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const nx = P.x + dx, ny = P.y + dy, e = !S.over && !S.arrest && inb(nx, ny) && !entAt(nx, ny) ? pwAt(nx, ny) : null;
  if (e && e.ps !== 'follow' && !(HEAD && HEAD.e === e)) { if (dx) P.fx = dx; P.face = [dx, dy]; stopHold(); pwRing(e); return false; }   // 不是跟著的：走上去就是互動；按鈕開著再走一步才換位
  const px = P.x, py = P.y, r = TM0.apply(this, arguments);
  if (e && r && P.x === nx && P.y === ny) { if (HEAD && HEAD.e === e) headClose(); pwMove(e, px, py); PW_TR.length = 0; }   // 換位
  return r;
}; }
{ const TC0 = touchable; touchable = function (d, any) {
  if (TC0(d, any)) return true;
  const e = pwAt(P.x + d[0], P.y + d[1]); if (!e || entAt(e.x, e.y)) return false;
  const f = P.face || [P.fx || 1, 0]; return e.ps !== 'follow' || (f[0] === d[0] && f[1] === d[1]);   // 跟著的那隻一直在旁邊：只有臉朝著牠才算，免得 F 每次都問方向
}; }
{ const BD0 = bumpDir; bumpDir = function (d) {
  const e = pwAt(P.x + d[0], P.y + d[1]);
  if (e && !entAt(e.x, e.y) && canAct()) { P.face = d; if (d[0]) P.fx = d[0]; return pwRing(e); }
  return BD0.apply(this, arguments);
}; }
document.addEventListener("DOMContentLoaded", () => { if (typeof childCare === "function") childCare("pw_pet", "pw_feed"); const TT0 = tipText; tipText = function (x, y) {   // input.js 在本檔之後才載入：等頁面的檔都載完再包
  const e = pwAt(x, y), t = TT0.apply(this, arguments); if (!e || (!outdoors() && !VIS[K(x, y)])) return t;
  const st = e.ps === 'stray' ? '流浪的・按 F 餵' : `${'♥'.repeat(pwHearts(e))}${pwSulky(e) ? '・悶悶不樂' : ''}${e.ps === 'home' ? '・在家' : ''}`;
  return `${esc(e.ps === 'stray' ? pwKindName(e) : e.n)} <small>${esc(st)}</small>` + (t ? '\n' + t : '');
}; });

// 提示列：身邊有能按 F 的貓狗（流浪的、在家的；跟著的那隻只在臉朝著牠時）
{ const HT0 = hintText; hintText = function () {
  const t = HT0.apply(this, arguments); if (!S || !S.pw) return t;
  const f = P.face || [P.fx || 1, 0], ps = DIRS.map(d => [d, pwAt(P.x + d[0], P.y + d[1])]).filter(([d, e]) => e && !entAt(e.x, e.y) && (e.ps !== 'follow' || (d[0] === f[0] && d[1] === f[1]))).map(([, e]) => e);
  if (!ps.length) return t;
  const w = ps.map(e => e.ps === 'stray' ? `${pwKindName(e)}（餵）` : `${e.n}（摸摸）`).join('　');
  return /F 面前：/.test(t) ? t.replace('F 面前：', 'F 面前：' + w + '　') : (t ? t + '　｜　' : '') + 'F 面前：' + w;
}; }

/* ---------- 頭上的按鈕 ---------- */
Object.assign(HB, { pw_pet: ['pwi_heart', '摸摸'], pw_feed: ['meat', '餵'], pw_go: ['ui_explore', '跟上'], pw_stay: ['bedroll', '留下'], pw_name: ['pwi_name', '取名'], pw_shop: ['pwa_kan', '看貓狗'] });
// 頭上按鈕的名片：名字、種類、三顆心、心情（貓狗沒有好感那五顆心）
{ const TW0 = talkCardWho; talkCardWho = function (e) {
  if (!e || !e.pw) return TW0.apply(this, arguments);
  if (e.ps === 'stray') return `<div class="rgh" tabindex="0"><b>${esc(pwKindName(e))}</b><span>・流浪的</span></div><div class="rgc"><div class="st">餵過 ${e.fd.length}／${PW_N.TAME} 天</div></div>`;
  const h = pwHearts(e), act = pwActive(e).filter(c => !PW_AF[c].bad);
  return `<div class="rgh" tabindex="0"><b>${esc(e.n)}</b><span>・${esc(pwKindName(e))}</span><span class="hearts" aria-label="親密 ${h}">${'♥'.repeat(h)}<i>${'♥'.repeat(3 - h)}</i></span>${pwSulky(e) ? '<em class="bad">悶悶不樂</em>' : ''}</div>`
    + `<div class="rgc"><div class="st">${act.length ? act.map(c => PW_AF[c].n).join('・') : pwSulky(e) ? '本事都不管用' : '還沒處熟'}</div></div>`;
}; }
function pwLine(e) {
  if (e.ps === 'stray') return e.fd.length ? `（牠認得你，湊過來聞你的背包。）` : `（一隻瘦瘦的${pwKindName(e)}，遠遠盯著你的背包。）`;
  if (pwSulky(e)) return `（${e.n}背對著你，不理人。）`;
  return e.kind === 'cat' ? `（${e.n}瞇著眼，尾巴繞著你的腳。）` : `（${e.n}${(PW_KINDS[e.kind] || {}).line || '搖著尾巴看你'}。）`;
}
function pwRing(e) {
  if (typeof childCare === 'function' && !pwRing.cc) { childCare('pw_pet', 'pw_feed'); pwRing.cc = 1; }
  headOpen({ kind: 'ent', e, line: pwLine(e),
    rows() {
      const food = pwFood(e), feed = { act: 'pw_feed', label: '餵', extra: food ? `餵${ITEMS[food.id].n}` : PW_KINDS[e.kind].eat === 'meat' ? '要肉或魚' : PW_KINDS[e.kind].eat === 'veg' ? '要菜或果' : '要吃的', dis: !food };
      if (e.ps === 'stray') return [[feed, { act: 'walk', label: '走開' }]];
      const r = [{ act: 'pw_pet', label: '摸摸', extra: e.patD === day() ? '今天摸過了' : `親密 +${e.q ? 3 : 2}` }, feed, { act: 'pw_name', label: '取名' }];
      if (HEAD && HEAD.sub && e.ps === 'follow') return [[], xmCmdRow(e)];
      r.push(...xmRow(e));
      if (e.ps === 'follow') { const h = homeHere(); if (h) r.push({ act: 'pw_stay', label: '留下', extra: pwHomeList().length >= PW_N.HOME_MAX ? '家裡住滿了' : '留在家裡', dis: pwHomeList().length >= PW_N.HOME_MAX }); }
      else r.push({ act: 'pw_go', label: '跟上', extra: pwCur() ? `${pwCur().n}留在家` : '跟你出門' });
      return [r.concat({ act: 'walk', label: '走開' })];
    },
    on: Object.assign(xmOn(e), {
      pw_pet() { pwPat(e); this.line = pwLine(e); },
      pw_feed() { pwFeed(e); this.line = pwLine(e); if (e.ps !== 'stray' && !S.pw.list.includes(e)) headClose(); },
      pw_name() { headClose(); pwName(e); },
      pw_stay() { const h = homeHere(); if (!h) return; e.ps = 'home'; e.wait = 0; e.hm = h.id; e.m = mapId(); log(`${e.n}留在家裡了。`); headClose(); },
      pw_go() { if (e.ps === 'follow') { e.wait = 0; log(`${e.n}站起來，跟上來了。`); pwHeart(e); return headClose(); } const f = pwCur(); if (f) { f.ps = 'home'; f.wait = 0; f.hm = e.hm; f.m = e.m; } e.ps = 'follow'; e.hm = undefined; log(f ? `${e.n}跟你出門，${f.n}留下看家。` : `${e.n}跟上來了。`); pwHeart(e); headClose(); },
      walk() { headClose(); }
    }) });
}
function pwName(e) {
  const K = PW_KINDS[e.kind], ns = K.names.filter(n => n !== e.n).sort(() => pwRnd() - 0.5).slice(0, 4);
  ACT_AT = [e.x, e.y]; UI.choice('取名', `現在叫${e.n}。`, ns.map(n => [n, () => { log(`你叫牠「${n}」，牠歪著頭看你。`); e.n = n; pwHeart(e); }]).concat([['不改了', () => {}]])); ACT_AT = null;
}

/* ---------- 貓狗攤 ---------- */
// 攤子一格、攤主站在攤子左邊；位置是市集邊上的空地：不在路上、門口三格內沒有、兩格擋住不會把哪裡隔開、不會多出一格寬的夾道（reach、town 測試會檢查）
const PW_VEND = {
  wild: { at: [95, 20], id: 'pw_v_hy', n: '賣狗的老秦', look: { head: 'short', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#6a5238', pants: '#2a2622' },
    lines: ['窯上看門、山裡趕獸，都靠牠們。', '狗不挑嘴，貓要吃葷，別記錯了。', '天天摸一摸，牠就認你了。'] },
  zhenxi: { at: [76, 45], id: 'pw_v_zx', n: '牧犬阿古', look: { head: 'hood', hair: '#2a2420', skin: 2, body: 'robe', cloth: '#a8845a', pants: '#4a3a2a' },
    lines: ['關外的狗，鼻子靈，耐得住風沙。', '貓兒抓鼠，糧倉少不了牠。', '挑一隻吧，跟著你走遍西邊。'] },
  zhenbei: { at: [69, 31], id: 'pw_v_zb', n: '養犬的鐵頭', look: { head: 'hat', hair: '#1a1a1e', skin: 1, body: 'tunic', cloth: '#4a4e58', pants: '#2a2a30' },
    lines: ['北邊冷，懷裡揣隻貓，夜裡暖和。', '這狗見過狼，不怕。', '餓上兩天牠就鬧脾氣，記得餵。'] },
  zhendong: { at: [78, 33], id: 'pw_v_zd', n: '貓娘子', look: { head: 'bun', hair: '#2a2028', skin: 0, body: 'dress', cloth: '#7a9a8a', pants: '#3a4a44' },
    lines: ['這幾隻都是我一手帶大的。', '貓兒親人，慢慢就熟了。', '帶回家去，可要好好待牠喲。'] },
  zhennan: { at: [79, 24], id: 'pw_v_zn', n: '貓狗販阿鸞', look: { head: 'long', hair: '#1a1418', skin: 2, body: 'dress', cloth: '#b8604a', pants: '#4a2a24' },
    lines: ['南邊濕熱，狗兒耐得住。', '這隻貓夜裡眼睛亮，能看路。', '價錢公道，挑隻順眼的。'] }
};
for (const m in PW_VEND) {
  const v = PW_VEND[m], pos = [v.at[0] - 1, v.at[1]];   // 攤主站在攤子左邊（站後面的話名牌會蓋住攤子）
  DEF[v.id] = { id: v.id, n: v.n, role: '貓狗攤', job: 'trader', temper: 'mild', lvl: 3, map: m, pos, sched: [[0, pos[0], pos[1], 0]], look: v.look, lines: v.lines.slice(), pwV: m };
  if (typeof AFF_GIFT !== 'undefined') AFF_GIFT[v.id] = GIFT_JOB[DEF[v.id].job] || GIFT_JOB.drifter;
  const put = () => { OB[K(v.at[0], v.at[1])] = O.PW_STALL; };
  if (m === 'wild') { const W0 = buildWorld; buildWorld = function () { const r = W0.apply(this, arguments); put(); return r; }; }
  const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); put(); return r; };
}
const pwOpen = (t) => { const h = ((t === undefined ? S.t : t) % 1440) / 60; return h >= PW_N.OPEN[0] && h < PW_N.OPEN[1]; };
// 攤主白天在、晚上收攤回去（跟骰寶的人一樣）
function pwVendSync() {
  if (!S || !P) return; const v = PW_VEND[mapId()]; if (!v) return;
  const e = S.ents.find(x => x.def === v.id), on = pwOpen();
  if (on && !e) { const n = mkNpc(DEF[v.id]); placeNear(n, DEF[v.id].pos[0], DEF[v.id].pos[1]); S.ents.push(n); }
  else if (!on && e && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
}
ODEF[O.PW_STALL].use = function () { pwShop(mapId()); };
ODEF[O.PW_STALL].hint = () => ({ how: '撞上去', act: '看貓狗', t: '', st: pwOpen() ? '' : `收攤了，${PW_N.OPEN[0]} 點再來`, off: !pwOpen() });
{ const UI0 = UI.interact; UI.interact = (e) => (e && DEF[e.def] && DEF[e.def].pwV ? pwVendRing(e) : UI0(e)); }
function pwVendRing(e) {
  headOpen({ kind: 'ent', e, line: pwPick(DEF[e.def].lines), rows() { return [[{ act: 'pw_shop', label: '看貓狗', extra: '今天的三隻' }, { act: 'walk', label: '走開' }]]; },
    on: { pw_shop() { headClose(); pwShop(DEF[e.def].pwV); }, walk() { headClose(); } } });
}
// 今天的三隻（每天換一批，換掉不累積）
function pwOffers(m) {
  const s = pwS(); let o = s.shop[m];
  if (!o || o.d !== day()) { o = s.shop[m] = { d: day(), pets: [] }; for (let i = 0; i < PW_N.SHOP_N; i++) { const p = pwNew(i === 2 ? 'cat' : i === 0 ? 'dog' : pwPick(['dog', 'cat'])); p.ps = 'shop'; o.pets.push(pwFix(p)); } }
  o.pets.forEach(pwFix); return o.pets;
}
// 能不能帶走：回空字串＝可以；不然是原因
function pwBuyWhy(p) {
  const mine = pwAll();
  if (!pwOpen()) return '收攤了。';
  if (mine.length && !pwHouse()) return '沒有自己的房子，只能養一隻。';
  if (mine.length >= PW_N.ALL_MAX || (pwCur() && pwHomeList().length >= PW_N.HOME_MAX)) return '家裡住滿了。';
  if (P.gold < pwPrice(p)) return '銀兩不夠。';
  return '';
}
function pwShop(m) {
  if (!pwOpen()) return say(ACT_AT || [P.x, P.y], `攤子收了，明早 ${PW_N.OPEN[0]} 點再來。`, { info: 1 });
  openPanel({ live: 1, sel: 0, m,
    render() {
      const ps = pwOffers(this.m); if (this.sel >= ps.length) this.sel = 0;
      const cards = ps.map((p, i) => {
        const a0 = p.af[0], more = p.af.length - 1 + (p.bad ? 1 : 0);
        return `<button class="pwcard${i === this.sel ? ' sel' : ''}" type="button" data-act="pick" data-arg="${i}"><img class="pwface" src="${pwFaceURL(p.kind, p.c, 1)}" alt=""><b>${esc(DEF[pwDefId(p)].n)}</b>`
          + `<span class="pwafs"><img src="${icoURL(pwIc(a0))}" alt="" data-g="${GTIP.push([null, `<b>${PW_AF[a0].n}</b>\n${PW_AF[a0].d}`]) - 1}">${'<i class="pwq">？</i>'.repeat(more)}</span><span class="pwpr">${pwPrice(p)} 兩</span></button>`;
      }).join('') || '<div class="empty">今天的都賣掉了。</div>';
      const p = ps[this.sel], why = p ? pwBuyWhy(p) : '賣完了。';
      return { title: '貓狗攤', cls: 'pwshop', body: `<p class="note">買的時候只看得出第一個本事，其餘要處熟了才知道。</p><div class="pwcards">${cards}</div>`
        + `<div class="acts">${optHTML({ act: 'buy', label: '帶走', extra: why || (p ? `${pwPrice(p)} 兩` : ''), dis: !!why, cls: 'main' })}${xmBuyHTML()}</div>` };
    },
    on: {
      pick(i) { this.sel = +i; },
      xm_buy() { xmBuy(); },
      buy() {
        const ps = pwOffers(this.m), p = ps[this.sel]; if (!p || pwBuyWhy(p)) return;
        const price = pwPrice(p); P.gold -= price; ps.splice(this.sel, 1); p.ps = 'stray'; p.xp = 0; p.full = S.t + PW_N.FULL;
        const r = pwAdd(p.kind, { pet: p });
        log(r.ps === 'home' ? `你花 ${price} 兩買下一隻${DEF[pwDefId(r)].n}，叫「${r.n}」，先送回家裡。` : `你花 ${price} 兩買下一隻${DEF[pwDefId(r)].n}，叫「${r.n}」。牠跟在你腳邊。`, 'good');
        pwHeart(r); closePanel();
      }
    } });
}

/* ---------- 詞綴接到各系統（都是包一層，不改別人的算式） ---------- */
// 警醒：露宿被偷襲少一半（camp.js campRisk）；安神：露宿睡得更好（sleepInfo().rec）
{ const C0 = campRisk; campRisk = function () { const v = C0.apply(this, arguments); return pwHas('jing') ? v * pwMul('jing', PW_N.JING) : v; }; }
{ const SI0 = sleepInfo; sleepInfo = function () { const r = SI0.apply(this, arguments); if (r && pwHas('an')) r.rec *= pwMul('an', PW_N.AN); return r; }; }
// 趕獸：小獸（等級 20 以下的野獸）貼到身邊才發現你（beast.js notices）
{ const N0 = notices; notices = function (e) { if (pwHas('gan') && e && e.k === 'mon' && FOE[e.mon] && FOE[e.mon].beast && (FOE[e.mon].lv || 0) <= pwAmt('gan', PW_N.GAN_LV) && mdist(e, P) > 1) return false; return N0.apply(this, arguments); }; }
// 尋蹤：沒學辨痕也看得到獸跡往哪走；懸賞的線索偏得少一半（bounty.js TRK_LEAD 那一條）
{ const TR0 = trackRead; trackRead = function () { if (!pwHas('zong') || hasSk('zong_trace')) return TR0.apply(this, arguments); const h0 = hasSk; hasSk = (id) => id === 'zong_trace' || h0(id); try { return TR0.apply(this, arguments); } finally { hasSk = h0; } }; }
if (typeof TRK_LEAD !== 'undefined') for (let i = 0; i < TRK_LEAD.length; i++) if (String(TRK_LEAD[i]).includes("'lbt'")) {
  const L0 = TRK_LEAD[i]; TRK_LEAD[i] = function () {
    const r = L0.apply(this, arguments); if (!pwHas('zong')) return r;
    for (const l of r) { const b = (S.bt || []).find(x => 'lbt' + x.id === l.k); if (b && l.go) { const q = pwMul('zong', 0.5); l.go.x = clamp(b.x + Math.round(b.ox * q), 2, MW - 3); l.go.y = clamp(b.y + Math.round(b.oy * q), 2, MH - 3); } }
    return r;
  };
}
// 叼箭：射出去的翎羽箭打完架常被叼回來（跟 skx_we.js 的省箭同一條路：P.weArw）
{ const PS0 = playerShoot; playerShoot = function () { const n0 = countItem('s3_arrow'), r = PS0.apply(this, arguments); if (countItem('s3_arrow') < n0 && pwHas('diao') && pwRnd() < pwAmt('diao', PW_N.DIAO_P)) P.weArw = (P.weArw || 0) + 1; return r; }; }
// 獵伴：剝獸多一塊肉（beast.js beastLoot 的 o.mt）
{ const BL0 = beastLoot; beastLoot = function (E, add, o) { if (!pwHas('lie')) return BL0.apply(this, arguments); o = Object.assign({}, o); const mt0 = o.mt; o.mt = (mt) => { mt = mt0 ? mt0(mt) : mt; return mt > 0 ? mt + 1 + (pwRnd() < PW_LV * pwLv('lie') ? 1 : 0) : mt; }; return BL0.call(this, E, add, o); }; }
// 看家：在家的那隻有這個，在家睡的「睡得好」多 4 小時（home.js homeSleep）
{ const HS0 = homeSleep; homeSleep = function () { const r = HS0.apply(this, arguments); const R = S.home && S.home.rest; if (R && R.until > S.t && pwHas('kan') && !R.pw) { R.until += Math.round(pwAmt('kan', PW_N.KAN_H) * 60); R.pw = 1; log('家裡有貓狗守著，睡得更沉。', 'good'); } return r; }; }
// 捕鼠：曬架上的不發霉、不生蛆（dry.js dryDawn；跟抹了鹽一樣跳過）
{ const DD0 = dryDawn; dryDawn = function (r) { if (!pwHas('shu') || !r || !r.slots) return DD0.apply(this, arguments); const tmp = r.slots.filter(s => !s.salt); tmp.forEach(s => { s.salt = 1; }); try { return DD0.apply(this, arguments); } finally { tmp.forEach(s => { delete s.salt; }); } }; }
// 夜眼：夜裡、地城裡多看 2 格（dun.js lightVal）
{ const LV0 = lightVal; lightVal = function () { const v = LV0.apply(this, arguments); return pwHas('ye') && (!outdoors() || isNight()) ? Math.min(DLT.max, v + Math.round(pwAmt('ye', PW_N.YE))) : v; }; }
// 招財：買便宜、賣貴一點（trade.js 的倍率表）
PRICE_MULTS.push(() => (pwHas('cai') ? pwMul('cai', PW_N.CAI[0]) : 1));
SELL_MULTS.push(() => (pwHas('cai') ? pwMul('cai', PW_N.CAI[1]) : 1));
// 躡足／愛叫：被察覺的距離（SHL_TIME.stealthMult，野獸、敵人的視野都吃這個）
{ const SM0 = SHL_TIME.stealthMult; SHL_TIME.stealthMult = function () { const v = SM0.apply(this, arguments); if (!S || !S.pw) return v; return v * (pwHas('nie') ? pwMul('nie', PW_N.NIE) : 1) * (pwHas('jiao') ? PW_N.JIAO : 1); }; }
// 暖懷：寒意長得慢（clime.js coldRate，只縮正的）
{ const CR0 = coldRate; coldRate = function () { const v = CR0.apply(this, arguments); return v > 0 && pwHas('nuan') ? v * pwMul('nuan', PW_N.NUAN) : v; }; }

/* ---------- 人物面板「夥伴」頁 ---------- */
const PW_TABS = [];   // 別的系統往這一頁加一段：pwTabAdd(() => html 或 '')
const pwTabAdd = (fn) => { PW_TABS.push(fn); };
NPC_TABS.push({ id: 'pw', name: '夥伴' });
function pwCardHTML(e) {
  const h = pwHearts(e), act = pwActive(e), sul = pwSulky(e);
  const afs = e.af.map((c, i) => { const open = i < (h >= 3 ? e.af.length : h); return open ? `<img class="pwaf${act.includes(c) ? '' : ' off'}" src="${icoURL(pwIc(c))}" alt="${PW_AF[c].n}" data-g="${GTIP.push([null, `<b>${PW_AF[c].n}</b>\n${PW_AF[c].d}${xmLvTip(e, c)}${act.includes(c) ? '' : '\n（現在不管用）'}`]) - 1}">` : `<i class="pwq" data-g="${GTIP.push([null, `<b>還不知道</b>\n${i + 1 >= 3 ? 3 : i + 1} 顆心就知道了`]) - 1}">？</i>`; }).join('')
    + (e.bad ? `<img class="pwaf bad" src="${icoURL(pwIc(e.bad))}" alt="${PW_AF[e.bad].n}" data-g="${GTIP.push([null, `<b>${PW_AF[e.bad].n}</b>（小毛病）\n${PW_AF[e.bad].d}`]) - 1}">` : '');
  const mood = `<img class="pwmood" src="${icoURL(sul ? 'pwi_cloud' : 'pwi_heart')}" alt="" data-g="${GTIP.push([null, sul ? `<b>悶悶不樂</b>\n${e.bad === 'nian' && e.ps === 'home' ? '留在家裡不高興' : '兩天沒吃東西'}，本事都不管用` : '<b>開心</b>'])- 1}">`;
  const where = e.ps === 'follow' ? (e.wait ? '在原地守著' : '跟著你') : `在家・${HOME_BY[e.hm] ? HOME_BY[e.hm].place : ''}`;
  return `<div class="pwc"><img class="pwface" src="${pwFaceURL(e.kind, e.c, pwCol(e))}" alt=""><div class="pwci"><div class="pwch"><b>${esc(e.n)}</b><small>${esc(pwKindName(e))}・${esc(where)}</small>${mood}</div>`
    + `<div class="pwch"><span class="hearts" aria-label="親密 ${h}">${'♥'.repeat(h)}<i>${'♥'.repeat(3 - h)}</i></span><button class="pwnm" type="button" data-act="pwName" data-arg="${e.id}">取名</button>${e.ps === 'follow' ? wePetFeedBtn(e) : ''}</div><div class="pwafs">${afs}</div>${xmYearHTML(e)}</div></div>`;
}
function pwTabHTML() {
  const ps = pwAll(), extra = PW_TABS.map(f => { try { return f() || ''; } catch (er) { console.error(er); return ''; } }).join('');
  return `<div class="sec">貓狗</div>` + (ps.length ? `<div class="pwcs">${ps.map(pwCardHTML).join('')}</div>` : '<div class="empty">到鎮上貓狗攤買，或餵街上的流浪貓狗。</div>') + extra;
}
{ const CP0 = charPanel; charPanel = function () {
  CP0.apply(this, arguments); if (!PANEL) return; const pn = PANEL, r0 = pn.render;
  pn.render = function () { const o = r0.call(this); if (this.tab === 'pw' && !this.sp) o.body = o.body.replace('<div class="empty">這一類的本事還沒練過。</div>', pwTabHTML()); return o; };
  pn.on.pwName = function (id) { const e = pwAll().find(x => x.id === id); if (!e) return; const K = PW_KINDS[e.kind], ns = K.names.filter(n => n !== e.n).sort(() => pwRnd() - 0.5).slice(0, 4); this.pwN = { id, ns }; };
  pn.on.pwNameSet = function (n) { const e = this.pwN && pwAll().find(x => x.id === this.pwN.id); if (e && n) { log(`你叫牠「${n}」。`); e.n = n; } this.pwN = null; };
  pn.on.pwFeed = function (id) { const e = pwAll().find(x => x.id === id && x.ps === 'follow'); if (e && pwFood(e)) pwFeed(e); };
  const r1 = pn.render; pn.render = function () { const o = r1.call(this); if (this.tab === 'pw' && this.pwN) o.body = o.body.replace('<div class="pwcs">', `<div class="pwnms">${this.pwN.ns.map(n => `<button class="opt" type="button" data-act="pwNameSet" data-arg="${n}"><span>${n}</span></button>`).join('')}<button class="opt" type="button" data-act="pwNameSet" data-arg=""><span>不改了</span></button></div><div class="pwcs">`); return o; };
  renderPanel();
}; }

document.head.insertAdjacentHTML('beforeend', `<style>
.pwcards { display: flex; gap: 10px; margin: 8px 0; }
.pwcard { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 6px; background: rgba(255,255,255,.04); border: 2px solid #3b4d57; border-radius: 6px; color: inherit; font: inherit; cursor: pointer; }
.pwcard.sel { border-color: #f2b441; background: rgba(242,180,65,.1); }
.pwcard b { font: 700 15px var(--f-story); }
.pwface { width: 48px; height: 48px; image-rendering: pixelated; }
.pwafs { display: flex; gap: 4px; align-items: center; min-height: 24px; }
.pwafs img, .pwaf { width: 24px; height: 24px; image-rendering: pixelated; }
.pwaf.off { opacity: .35; } .pwaf.bad { outline: 2px solid #c8402c; outline-offset: -1px; border-radius: 3px; }
.pwq { display: inline-grid; place-items: center; width: 24px; height: 24px; border: 1px dashed #5a6b75; border-radius: 3px; color: #8a9aa4; font-style: normal; font-size: 13px; }
.pwpr { color: #f2d27a; font-weight: 700; }
.pwcs { display: flex; flex-direction: column; gap: 8px; }
.pwc { display: flex; gap: 10px; align-items: center; padding: 6px 8px; background: rgba(255,255,255,.04); border-radius: 6px; }
.pwci { display: flex; flex-direction: column; gap: 3px; flex: 1; }
.pwch { display: flex; gap: 8px; align-items: center; } .pwch b { font: 700 15px var(--f-story); } .pwch small { color: var(--muted); }
.pwmood { width: 18px; height: 18px; image-rendering: pixelated; margin-left: auto; }
.pwnm { font: inherit; font-size: 12px; padding: 1px 8px; background: #2a3a44; color: inherit; border: 1px solid #4a5b65; border-radius: 4px; cursor: pointer; }
.pwnms { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; } .pwnms .opt { flex: 0 0 auto; width: auto; }
</style>`);
