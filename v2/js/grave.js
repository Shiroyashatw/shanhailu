'use strict';
/* V2-DB 盜墓：窯外墳場（十六座舊墳＋V2-BB 的新墳）、守墓人與巡夜、遺屬掃墓、挖墳流程、屍變、後果、買通與歸還、鐵鏟、墓中物記號、沼地渡口，
 * 以及腐骨沼的古塚外觀（泥脊、石門、盜洞、摸金頭）。古塚裡的三層在 dun_tomb.js，畫在 art_grave.js。
 * 數字照舊版 js/grave_data.js（那支檔綁著舊介面的 D.SITES，沒載入，照抄）與 docs/specs/SPEC-GRAVE.md。
 * 舊版每小時擲一次目擊率；這裡改成真的看不看得見（witnesses：視線＋距離），夜裡只看得到燈籠照到的範圍。
 * 存檔：S.grave = { yard[16] 舊墳的狀態, grudge 義莊嫌隙, alert 警戒到哪天, bribe 買通的那一夜, rep 被看見的時刻（天亮報官）,
 *   ferry 知道渡口, ridge 知道泥脊, fd { d, n } 渡口今天收了多少行情, tomb（dun_tomb.js） }；新墳的狀態記在 S.npc.graves[i]（dug 等欄位）。缺了就補，S.v 不變。 */
const GV = {
  LOOT: { nameless: [[0.40, 'coin', 4, 10], [0.90, 'relic_lo'], [1, 'dogtag']], commoner: [[0.35, 'coin', 5, 13], [0.70, 'relic_lo'], [0.95, 'relic_mid'], [1, 'dogtag']], child: [[0.60, 'coin', 1, 3], [1, 'relic_lo']] },
  SLOTS: { nameless: 3, commoner: 3, child: 2 }, TIER: [15, 35], T: { nameless: 1, commoner: 1.5, child: 2, bb: 1.5, tomb: 0.25 },
  DIG: 120, DIG_FAT: 20, NO_TOOL: 2, WINTER: 1.5, RAIN: 1.2, PROF_K: 0.004,
  OPEN: { quick: { m: 30, broke: 0.25, rise: 0.05, cor: 2 }, fine: { m: 60, broke: 0, rise: -0.03, cor: 1 } },
  PROBE: 30, FILL: 30, TAKE: { nameless: 3, commoner: 3, child: 2 },
  PATROL: [[21, 22], [25, 26]], ALERT_DAYS: 7, BRIBE: 15, BRIBE_GRUDGE: 2, W_REPORT: 10, GRUDGE_MAX: 5, NOGRAVE: 3,
  RISE: { base: 0.08, item: 0.10, nameless: 0.05, alert: 0.05, summer: 0.03, min: 0.02, max: 0.60 },
  FERRY_M: 0.65, FERRY_CAP: 100, FERRY_H: [17, 8], MOJIN_H: [19, 5], INFO: 10, KIN_P: 0.25
};
const GK = 'gv_keeper';
// 十六座舊墳：[x, y, 種類, 變體（木牌歪倒）, 碑文, 有沒有遺屬]
const GV_OLD = [
  [48, 19, 'nameless', 0], [48, 21, 'nameless', 1], [48, 23, 'nameless', 3], [48, 27, 'nameless', 2], [48, 29, 'nameless', 0],
  [50, 20, 'nameless', 2], [50, 22, 'nameless', 0], [50, 26, 'nameless', 1], [50, 28, 'nameless', 3], [50, 30, 'nameless', 0],
  [53, 30, 'commoner', 1, '陳阿福之墓\n永和七年冬卒\n子 陳二 立', 1], [55, 30, 'commoner', 1, '李門王氏之墓\n永和九年春卒\n夫 李大 立', 1],
  [57, 30, 'commoner', 0, '窯工 趙鐵柱之墓\n永和三年秋卒'], [59, 30, 'commoner', 0, '孫老七之墓\n永和元年卒'],
  [52, 32, 'child', 0, '', 1], [58, 32, 'child', 0, '']
];
const GV_ROUTE = [[57, 17], [51, 18], [51, 28], [49, 32], [56, 29], [57, 18]];   // 守墓人巡夜的路線（窯邊廬門口出發，繞墳場一圈）
const GV_HUT = { door: [57, 16], lamp: [56, 14], bed: [58, 14], pos: [57, 15] };

/* ---------- 狀態 ---------- */
function gv() {
  const s = S.grave || (S.grave = {});
  if (!s.yard) s.yard = GV_OLD.map(() => ({ dug: 0 }));
  for (const [k, v] of [['grudge', 0], ['alert', 0], ['bribe', -9], ['rep', 0], ['ferry', 0], ['ridge', 0]]) if (s[k] === undefined) s[k] = v;
  if (!s.fd) s.fd = { d: -1, n: 0 };
  if (S.shops && !S.shops.fz_ferry) S.shops.fz_ferry = [];
  return s;
}
const gvAlert = () => gv().alert >= day();
const nightId = () => { const n = Math.floor((S.t - 720) / 1440); return hour() >= 6 && hour() < 12 ? n + 1 : n; };   // 「今晚」：中午到隔天中午算一夜；早上問的是今天晚上
// 今晚兩趟巡夜的起點（時，從當天 0 點算，>24 是隔天凌晨）
const patrolsOf = (n) => GV.PATROL.map((p, i) => p[wr('grave:pat', n, i) < 0.5 ? 0 : 1]);
function patrolNow() {
  const n = Math.floor((S.t - 720) / 1440), m = S.t - (n * 1440 + 720), dur = gvAlert() ? 90 : 60;   // 警戒：一趟走一個半時辰
  if (gv().bribe === n) return false;
  return patrolsOf(n).some(h => m >= (h - 12) * 60 && m < (h - 12) * 60 + dur);
}
// 墳的資料：舊墳 { rec, x, y, kind, var, text, kin }；新墳（V2-BB）用 S.npc.graves 那筆當 rec
function graveRecs() {
  const out = GV_OLD.map(([x, y, kind, v, text, kin], i) => ({ rec: gv().yard[i], x, y, kind, v, text, kin: !!kin, i }));
  if (S.npc) for (const g of S.npc.graves) if (g.x !== undefined) out.push({ rec: g, x: g.x, y: g.y, kind: 'bb', table: g.goods === 'poor' ? 'nameless' : 'commoner', g });
  return out;
}
const graveOf = (x, y) => graveRecs().find(r => r.x === x && r.y === y);
const tOf = (r) => GV.T[r.kind];
const tableOf = (r) => r.table || r.kind;
const kinName = (r) => r.kind === 'bb' ? r.g.n : r.kin ? (r.kind === 'child' ? '這家人' : r.text.split('\n')[2].replace(/ 立$/, '').replace(/^(子|夫) /, '')) : '';

/* ---------- 窯外墳場的佈置（dun.js guyaoPlace 之後；buildWorld 每次蓋地圖都叫） ---------- */
{ const GP0 = guyaoPlace; guyaoPlace = function () {
  GP0();
  const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  const clear = new Set([O.TREE, O.PINE, O.BUSH, O.ROCK, O.BERRY, O.FLOWER, O.HERB, O.MUSHROOM, O.MOUND, O.GRAVEPOST, O.SHARDS, O.BONES, O.DEADTREE]);
  for (let y = 13; y <= 33; y++) for (let x = 47; x <= 59; x++) { const k = K(x, y); if (clear.has(OB[k]) && (y >= 16 || x >= 55)) { OB[k] = 0; delete OVAR[k]; } }
  // 窯邊廬：土牆圍一間（不畫頂），門朝南；床、油燈、牆上靠一把鏟
  for (let x = 55; x <= 59; x++) { put(x, 13, O.GHUT, x === 57 ? 2 : 0); if (x !== GV_HUT.door[0]) put(x, 16, O.GHUT, 0); else put(x, 16, 0); }
  for (const y of [14, 15]) { put(55, y, O.GHUT, 1); put(59, y, O.GHUT, 1); for (let x = 56; x <= 58; x++) put(x, y, 0); }
  put(...GV_HUT.lamp, O.GLAMP); put(...GV_HUT.bed, O.BEDROLL);
  // 矮籬：西邊（留門）、北邊（留口，接窯前空地）、南邊（留口）；東邊是鎮的木柵
  for (let y = 18; y <= 33; y++) if (y !== 24 && y !== 25) put(47, y, O.GFENCE, 1);
  for (let x = 47; x <= 54; x++) if (x !== 50 && x !== 51) put(x, 17, O.GFENCE, 0);
  for (let x = 48; x <= 59; x++) if (x !== 53 && x !== 54) put(x, 33, O.GFENCE, 0);
  put(56, 32, O.DEADTREE);   // 枯槐
  for (const [x, y] of GRAVE_AT) put(x, y, 0);   // V2-BB 的墳位：npcSync 立碑
  GV_OLD.forEach(([x, y, kind, v, , kin]) => put(x, y, kind === 'nameless' ? O.GWOOD : kind === 'commoner' ? O.GSTONE : O.GKID, kind === 'nameless' ? v : kind === 'commoner' ? (kin ? 1 : 0) : 0));
}; }
// 每格（npcSync 之後）：墳的樣子跟著狀態（挖開、撬開、回填）；守墓人、遺屬、渡口的人跟著時刻出現
const pitO = (r) => r.rec.dug === 1 ? [O.GPIT, 0] : r.rec.dug === 2 ? [O.GPIT, r.rec.quick ? 2 : 1] : r.rec.dug === 3 ? [O.GFILL, 0] : null;
function graveSync() {
  if (!S || CUR_MAP !== 'wild' || !S.npc) return;
  for (const r of graveRecs()) {
    const k = K(r.x, r.y), w = pitO(r);
    if (w && (OB[k] !== w[0] || OVAR[k] !== w[1])) { OB[k] = w[0]; OVAR[k] = w[1]; }
    if (r.rec.dug === 2 && r.rec.took && r.rec.rose === undefined && !PANEL) graveRise(r);   // 面板用 Esc 關掉的也要擲
    const o0 = r.kind === 'nameless' ? O.GWOOD : r.kind === 'commoner' ? O.GSTONE : O.GKID;
    if (!w && r.kind !== 'bb' && OB[k] !== o0) { OB[k] = o0; OVAR[k] = r.kind === 'nameless' ? r.v : r.kind === 'commoner' ? (r.kin ? 1 : 0) : 0; }
  }
  if (!S.ents.some(e => e.def === GK)) { const e = mkNpc(DEF[GK]); e.x = GV_HUT.pos[0]; e.y = GV_HUT.pos[1]; S.ents.push(e); }
  // 遺屬：黃昏 17:00–18:30、清晨 06:00–07:30，一天各擲一次，站在自家墳前
  const m = S.t % 1440, half = m >= 1020 && m < 1110 ? 1 : m >= 360 && m < 450 ? 0 : -1;
  GV_KIN.forEach((gi, j) => {
    const id = 'gv_kin' + j, e = S.ents.find(x => x.def === id), on = half >= 0 && kinComes(j, day(), half) && gv().yard[gi].dug !== 1 && gv().yard[gi].dug !== 2;
    if (on && !e) { const m2 = mkNpc(DEF[id]); placeNear(m2, GV_OLD[gi][0], GV_OLD[gi][1] + 1); S.ents.push(m2); }
    else if (!on && e && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  });
  // 守墓人的燈籠：跟著人走的光
  const kp = S.ents.find(e => e.def === GK), L = LIGHTS.find(l => l.gv);
  if (kp && kp._lamp && !kp.dead) { if (L) { L.x = kp.x; L.y = kp.y; } else LIGHTS.push({ x: kp.x, y: kp.y, r: 3.6, gv: 1 }); }
  else if (L) LIGHTS.splice(LIGHTS.indexOf(L), 1);
}
const kinComes = (j, d, half) => wr('grave:kin' + j, d, half) < GV.KIN_P;
const GV_KIN = GV_OLD.map((g, i) => (g[5] ? i : -1)).filter(i => i >= 0);   // 有遺屬的舊墳

/* ---------- 人：守墓人、遺屬、渡口的撐篙人、摸金頭 ---------- */
DEF[GK] = { id: GK, n: '守墓人', role: '窯邊廬', job: 'drifter', temper: 'timid', lvl: 4, per: 7,
  look: { head: 'hat', hair: '#8a8478', skin: 1, body: 'tunic', cloth: '#5a5448', hat: '#6a5a40', pants: '#3e3a32' },
  pos: GV_HUT.pos, bed: GV_HUT.bed, sleep: [20, 6], sched: [[6, 57, 15, 1], [8, 53, 24, 5], [11, 57, 15, 1], [14, 51, 26, 5], [18, 57, 15, 1]],
  lines: ['「掃一掃，土裡的人也乾淨些。」', '「夜裡別往這邊走，我提著燈會看見你的。」', '「木牌倒了的，名字我也記不得了。」', '「有人來上香，我就把香灰掃到一邊。」'] };
AFF_GIFT[GK] = ['bread', 2];
GV_KIN.forEach((gi, j) => {
  const id = 'gv_kin' + j, kid = GV_OLD[gi][2] === 'child';
  DEF[id] = { id, n: kid ? '掃墓的婦人' : kinName({ kind: 'commoner', kin: 1, text: GV_OLD[gi][4] }), role: '遺屬', job: 'drifter', temper: 'timid', lvl: 2, per: 5,
    look: kid ? { head: 'bun', hair: '#3a2a22', skin: 1, body: 'dress', cloth: '#6a5a5a' } : { head: j ? 'short' : 'beard', hair: '#4a3a2a', skin: 2, body: 'tunic', cloth: '#5a5a48', pants: '#3a3430' },
    pos: [GV_OLD[gi][0], GV_OLD[gi][1] + 1], sched: [[0, GV_OLD[gi][0], GV_OLD[gi][1] + 1, 0]],
    lines: kid ? ['「……娘來看你了。」', '（她把一支新的風車插在土堆上。）'] : ['「來給老人家上炷香。」', '（他把碑前的雜草一根一根拔掉。）'] };
  AFF_GIFT[id] = ['bread', 2];
});
// 守墓人巡夜：照路線走，提著燈籠（燈籠的光在 graveSync）；其他時候照作息表（game.js npcTurn）
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (e.def === GK && !e.dead && !e.down && e.st !== 'h' && e.st !== 'f' && onWild() && patrolNow()) {
    if (!e._lamp) { e._lamp = 1; e._ri = 0; }
    e.st = 'n'; e.awake = S.t + 4;
    const t = GV_ROUTE[e._ri % GV_ROUTE.length];
    if (e.x === t[0] && e.y === t[1]) e._ri++; else if (!stepTo(e, t[0], t[1])) e._ri++;
    return;
  }
  if (e.def === GK) e._lamp = 0;
  return NT0(e);
}; }
// 提燈籠的人：手邊畫一盞燈；從坑裡爬出來的窯屍：一點一點冒出地面
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (e._rise && now - e._rise < 1600) {   // 從坑底爬上來：先在坑裡冒出頭，再爬到坑邊那一格
    const t = Math.max(0, (now - e._rise) / 1600), [fx, fy] = e._riseFrom || [e.x, e.y], u = Math.min(1, t * 1.6), w = Math.max(0, t * 1.6 - .6) / 1;
    const q = [fx + (p[0] - fx) * Math.min(1, w), fy + (p[1] - fy) * Math.min(1, w) + (1 - u) * .8, p[2]];
    const by = Math.round(fy * 16 - camy) + 14, sx = Math.round(fx * 16 - camx);
    vg.save(); vg.beginPath(); vg.rect(sx - 24, by - 64, 64, t < .6 ? 64 : 96); vg.clip(); DE0(e, q, now); vg.restore();
    for (let i = 0; i < 6; i++) R(vg, i % 2 ? '#4e3828' : '#2a1e16', sx + 3 + ((i * 37 + (now / 70 | 0)) % 11), by - 3 - ((now / 80 + i * 3) % 7 | 0), 2, 2);   // 翻起的土
    return;
  }
  if (e.def === 'fz_mojin' && !e._path) {   // 摸金頭蹲著，耳朵貼地
    const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
    vg.save(); vg.beginPath(); vg.rect(sx - 8, sy - 24, 32, 37); vg.clip(); DE0(e, [p[0], p[1] + .3, p[2]], now); vg.restore(); return;
  }
  DE0(e, p, now);
  if (e._lamp && e.def === GK) {
    const sx = Math.round(p[0] * 16 - camx) + (e.fx < 0 ? 1 : 12), sy = Math.round(p[1] * 16 - camy) + 1 + (((now / 300) | 0) % 2);
    R(vg, OUT, sx - 1, sy - 3, 5, 7); R(vg, '#f6c050', sx, sy - 2, 3, 5); R(vg, '#fff0b0', sx + 1, sy - 1, 1, 2); R(vg, '#6a5030', sx + 1, sy - 5, 1, 2);
  }
}; }

/* ---------- 誰看得見：白天照 witnesses；夜裡燈籠照得到 7 格、摸黑只看得到 3 格 ---------- */
function graveWatch() {
  const ws = witnesses().filter(e => !isNight() || mdist(e, P) <= (e._lamp ? 7 : 3));
  const kp = S.ents.find(e => e.def === GK && e._lamp && !e.dead);
  return { ws, lamp: kp && !ws.includes(kp) && mdist(kp, P) <= 13 ? kp : null };
}
function graveCaught(r, ws) {
  const rec = r.rec; rec.seen = 1; gv().rep = gv().rep || S.t;
  for (const w of ws) {
    markOn(w, 'warn', 4000); UI.emote(w, w.def === GK ? '誰在那裡！' : '你在做什麼！');
    if ((w.def === GK || DEF[w.def].role === '遺屬') && !rec.grudged) { rec.grudged = 1; gv().grudge = Math.min(GV.GRUDGE_MAX, gv().grudge + 1); log(`義莊那邊記下了你（嫌隙 ${gv().grudge}）。`, 'bad'); }
  }
  log(`${eName(ws[0])}看見你在挖墳！天亮之後一定會去報官。`, 'bad'); UI.stopAuto();
}
// 花時間：每 10 分鐘看一次；被看見就停（回 'seen'），燈光靠近就停（回 'lamp'），被打斷回 'stop'，做完回 'ok'
function graveSpend(r, mins, onStep) {
  for (let m = 0; m < mins; m += 10) {
    const st = Math.min(10, mins - m); if (!passTime(st, {})) return 'stop';
    if (onStep) onStep(st);
    const w = graveWatch();
    if (w.ws.length) { graveCaught(r, w.ws); return 'seen'; }
    if (w.lamp && m + st < mins) { log('遠處一點燈光晃過來——守墓人在巡夜。你趴低了身子，停下手。', 'bad'); UI.stopAuto(); say(w.lamp, '……'); return 'lamp'; }
  }
  return 'ok';
}

/* ---------- 撞墳：小選單（做壞事的那幾項跑條時看得到你的人頭上有眼睛） ---------- */
const epitaph = (r) => r.kind === 'bb' ? graveText(r.g) : r.kind === 'nameless' ? '（木牌上的字早就被雨水沖掉了。）' : r.kind === 'child' ? (r.kin ? '（小土堆，沒有碑。插著一支新的紙風車。）' : '（小土堆，沒有碑。插著一支褪了色的紙風車。）') : r.text;
const kindName = (r) => r.kind === 'bb' ? '新墳' : r.kind === 'nameless' ? '無名的墳' : r.kind === 'child' ? '孩童的墓' : '手寫石碑';
function digMins(r) {
  const wx = SHL_TIME.weatherHere(S.t), rain = /rain|downpour/.test(wx);
  let m = GV.DIG * (countItem('shovel') ? 1 : GV.NO_TOOL) * (SEASON === 3 ? GV.WINTER : 1) * (rain ? GV.RAIN : 1) * Math.max(.5, 1 - profLv('kuang') * GV.PROF_K);
  return Math.max(60, Math.ceil(m / 30) * 30);
}
const hm = (m) => (m % 60 ? (m / 60).toFixed(1) : m / 60) + ' 小時';
function graveMenu(r) {
  const rec = r.rec, d = rec.dug || 0, opts = [], add = (label, fn, cls) => opts.push({ label, fn, cls });
  if (d) add('看碑', () => UI.info(kindName(r), epitaph(r)));   // 沒動過的墳：碑文直接寫在選單上
  if (d === 0) {
    add(rec.probed ? '探墳（探過了）' : '探墳・半小時', rec.probed ? () => graveProbeInfo(r) : () => graveProbe(r), 'crime');
    const need = digMins(r), left = need - (rec.prog || 0);
    add(`${rec.prog ? '接著挖' : '挖'}・${hm(left)}${countItem('shovel') ? '' : '（沒有鏟子）'}`, () => graveDig(r), 'crime');
  } else if (d === 1) {
    add('開棺：快撬・半小時（容易撬壞、屍變，侵蝕 +2）', () => graveOpen(r, 'quick'), 'crime');
    add('開棺：細撬・1 小時（侵蝕 +1）', () => graveOpen(r, 'fine'), 'crime');
  } else if (d === 2) {
    const max = GV.TAKE[tableOf(r)] || 3;
    if (rec.took < max && rec.loot.length) add(`取物（還能拿 ${max - rec.took} 件）`, () => coffinPanel(r), 'crime');
    add('回填・半小時', () => graveFill(r));
  }
  const text = d === 1 ? '坑挖開了，棺材露在底下。' : d === 2 ? '棺蓋撬開了。不回填，天亮就會被發現。' : d === 3 ? '土是新翻的。' : epitaph(r) + (rec.probed ? `\n（探過：陪葬${gvTier(r)}。）` : '');
  headOpen({ kind: 'obj', at: [r.x, r.y], crime: d !== 3, title: kindName(r), text, opts });
}
const gvTier = (r) => { const v = lootVal(r.rec.loot); return v < GV.TIER[0] ? '寒薄' : v < GV.TIER[1] ? '尋常' : '豐厚'; };
const lootVal = (L) => (L || []).reduce((s, it) => s + (it.id === 'gold' ? it.n : ITEMS[it.id].v * it.n), 0);
function rollLoot(r) {
  const T = GV.LOOT[tableOf(r)], out = [];
  for (let i = 0; i < (GV.SLOTS[tableOf(r)] || 3); i++) {
    const x = rnd(), row = T.find(q => x < q[0]);
    if (row[1] === 'coin') out.push({ id: 'gold', n: ri(row[2], row[3]) });
    else out.push({ id: row[1], n: 1, st: row[1] === 'dogtag' || r.kin ? 'family' : 'tomb' });
  }
  return out;
}
function graveProbe(r) {
  actRing(GV.PROBE, '探墳', () => {
    const res = graveSpend(r, GV.PROBE); if (res !== 'ok') return;
    r.rec.probed = 1; if (!r.rec.loot) r.rec.loot = rollLoot(r);
    graveProbeInfo(r);
  }, { crime: true });
}
function graveProbeInfo(r) {
  const n = nightId(), [a, b] = patrolsOf(n), hh = (h) => String(h % 24).padStart(2, '0') + ':00';
  const kin = r.kin ? (() => { const j = GV_KIN.indexOf(r.i), t = []; if (kinComes(j, day() + 1, 0)) t.push('明早'); if (hour() < 17 && kinComes(j, day(), 1)) t.push('今天黃昏'); return t.length ? `\n${t.join('、')}會有人來掃這座墳。` : '\n這兩天沒有人會來掃墓。'; })() : '';
  const pat = gv().bribe === n ? '今晚守墓人收了錢，不巡夜。' : `今晚巡夜：${hh(a)}、${hh(b)} 起各一趟${gvAlert() ? '（墳場警戒中，一趟走 1.5 小時）' : ''}。`;
  UI.info('探墳', `用鐵釺往下探，碰到的是${r.kind === 'child' ? '一口小棺' : '棺木'}。陪葬${gvTier(r)}。\n${pat}${kin}`);
}
function graveDig(r) {
  const rec = r.rec, need = digMins(r), left = need - (rec.prog || 0);
  actRing(left, '挖墳', () => {
    const res = graveSpend(r, left, (m) => { rec.prog = (rec.prog || 0) + m; });
    if (res === 'stop' || res === 'lamp') { if (!S.over) log(`挖到一半（還要 ${hm(Math.max(0, need - rec.prog))}）。`); return; }
    if (rec.prog < need) return;
    rec.dug = 1; rec.prog = 0; rec.t = S.t; if (!rec.loot) rec.loot = rollLoot(r);
    P.fat = clamp(P.fat + GV.DIG_FAT, 0, 100); gainProf('kuang', 2);
    log('你把墳土挖開了，鏟子碰到了棺蓋。', res === 'seen' ? 'bad' : 'crime');
    graveFerry();
  }, { crime: true });
}
// 開棺那一刻算善惡：−8 × 墳的輕重 ×（被看見 1／沒被看見 0.5）
function graveOpen(r, how) {
  const O2 = GV.OPEN[how], rec = r.rec;
  actRing(O2.m, how === 'quick' ? '快撬棺蓋' : '細撬棺蓋', () => {
    const res = graveSpend(r, O2.m); if (res === 'stop' || res === 'lamp') return;
    rec.dug = 2; rec.quick = how === 'quick' ? 1 : 0; rec.took = 0; if (!rec.loot) rec.loot = rollLoot(r);
    if (O2.broke) for (const it of rec.loot) if ((it.id === 'relic_lo' || it.id === 'relic_mid') && rnd() < O2.broke) it.id += '_x';
    const id = deedOf(tOf(r)), ws = res === 'seen' ? graveWatch().ws : [];
    if (ws.length) crime(id, { seenBy: ws }); else lawDeed(id, !!rec.seen);
    corruptAdd(O2.cor, '棺裡的屍氣撲上臉');
    log(rec.quick ? '棺蓋「喀」的一聲被你撬開了，木屑掉進棺裡。' : '你一寸一寸撬開棺蓋。', 'crime');
    coffinPanel(r);
  }, { crime: true });
}
const deedOf = (t) => 'grave_rob_' + String(t).replace('.', '');
for (const t of [GV.T.tomb, 1, 1.5, 2]) { DEED[deedOf(t)] = { cls: 'evil', base: 8 * t, charge: 'grave_rob' }; DEED_N[deedOf(t)] = '盜墓'; }
DEED.fence_family = { cls: 'fixed', dk: -4 }; DEED_N.fence_family = '收贓成交（遺屬之物）';
DEED.return_grave = { cls: 'good_light', base: 0.5 }; DEED_N.return_grave = '把墓中物還回去';
// 取物：棺裡的東西排成格子，拿一件算一件（一座最多三件，孩童兩件）；關上時擲屍變
function coffinPanel(r, o) {
  o = o || {}; const rec = r.rec, max = o.max || GV.TAKE[tableOf(r)] || 3, items = o.items || rec.loot;
  openPanel({ live: 1, sel: null,
    render() {
      const left = max - rec.took, it = this.sel !== null ? items[this.sel] : null;
      const L = gridHTML(items, { act: 'pick', sel: (x) => x === it, rows: 2 }), Rg = gridHTML(bagList(), { mark: bagMark, rows: 4 });
      const note = `<p class="note warn tline">${o.note || '棺裡的東西。拿得越多，越容易驚動棺裡的人。'}還能拿 ${left} 件。</p>`;
      const btn = it && left > 0 ? optHTML({ act: 'take', label: '拿走', cls: 'crime' }) : '';
      return { title: o.title || '棺裡', cls: 'g2w', body: `${note}${g2HTML([o.title || '棺裡', '', L], ['你的背包', '', Rg])}${gbarHTML(it, btn + optHTML({ act: 'close', label: '關上' }))}` };
    },
    dbl() { this.on.take.call(this); },
    on: {
      pick(a) { this.sel = +a; },
      take() { const it = items[this.sel]; if (!it || rec.took >= max) return; items.splice(this.sel, 1); this.sel = null; rec.took++;
        addItem(it.id, it.n, it.id === 'gold' ? 0 : it.st, it.q, it.lk, ixOf(it)); log(`你拿了${it.id === 'gold' ? `銅錢 ${it.n} 兩` : itemName(it)}。`, 'crime'); if (o.onTake) o.onTake(rec.took); },
      close() { closePanel(); (o.onClose || graveRise)(r); }
    } });
}
// 屍變：舊版 RISE；拿三件以上爬出兩具
function graveRise(r) {
  const rec = r.rec; if (rec.rose !== undefined || !rec.took) return;
  const R2 = GV.RISE, p = clamp(R2.base + R2.item * Math.max(0, rec.took - 1) + (r.kind === 'nameless' ? R2.nameless : 0) + (gvAlert() ? R2.alert : 0) + (SEASON === 1 ? R2.summer : 0) + GV.OPEN[rec.quick ? 'quick' : 'fine'].rise, R2.min, R2.max);
  rec.rose = rnd() < p ? 1 : 0; if (!rec.rose) return;
  riseCorpses(r.x, r.y, rec.took >= 3 ? 2 : 1, '棺裡的東西坐了起來！（屍變）');
}
function riseCorpses(x, y, n, text) {
  for (let i = 0; i < n; i++) {
    const p = [[x, y + 1], [x + 1, y], [x - 1, y], [x + 1, y + 1], [x - 1, y + 1]].find(([a, b]) => passable(a, b) && !OB[K(a, b)] && !entAt(a, b) && !(P.x === a && P.y === b)) || freeNear(x, y) || [x, y + 1];
    const e = spawnFoe('corpse', p[0], p[1]);
    Object.assign(e, { camp: 1, aw: 1, seen: S.t, _rise: performance.now() + i * 600, _riseFrom: [x, y] }); setTimeout(() => UI.emote(e, '!'), 1400 + i * 600);
  }
  log(text, 'bad'); corruptAdd(1, '屍氣纏上了你'); UI.stopAuto();
}
function graveFill(r) {
  actRing(GV.FILL, '回填', () => { if (graveSpend(r, GV.FILL) === 'stop') return; r.rec.dug = 3; log('你把土填了回去，拿腳踩實。', ''); });
}
// 第一次挖開墳：渡口的人找上門（舊版 known.ferry 的第二條）
function graveFerry() { if (gv().ferry) return; gv().ferry = 1; log('收工時，有個撐篙的沼民蹲在籬外看你：「土裡出來的東西，腐骨沼北岸東邊的渡口收。天黑以後來。」', 'sys'); }

// 物件的用法與提示
for (const o of [O.GWOOD, O.GSTONE, O.GKID, O.GPIT, O.GFILL]) Object.assign(ODEF[o], {
  use(x, y) { const r = graveOf(x, y); if (r) graveMenu(r); },
  hint(k, x, y) { const r = graveOf(x, y); if (!r) return null; const d = r.rec.dug || 0; return { how: '撞上去', act: ['看碑、探墳、挖', '開棺', '取物、回填', '看碑'][d], t: '', st: '', off: false }; }
});
{ const TU = ODEF[O.TOMB].use; ODEF[O.TOMB].use = function (x, y, k) {
  const r = onWild() && graveOf(x, y); if (r) return graveMenu(r);
  if (TU) return TU(x, y, k); const g = graveAt(k); UI.info('墓碑', g ? graveText(g) : EPITAPHS[(h2(x, y, 3) * EPITAPHS.length) | 0]);
}; }
ODEF[O.GHUT].use = () => log(ODEF[O.GHUT].t);
ODEF[O.GLAMP].use = () => log(ODEF[O.GLAMP].t);

/* ---------- 天亮：被挖開沒回填的墳被發現（警戒七天、守墓人填回去）；被看見的去報官 ---------- */
{ const DW0 = dawn; dawn = function () { DW0(); if (S && outdoors() && onWild()) graveDawn(); }; }
function graveDawn() {
  const s = gv();
  for (const r of graveRecs()) {
    const rec = r.rec; if (rec.dug !== 1 && rec.dug !== 2) continue;
    rec.dug = 3; s.alert = day() + GV.ALERT_DAYS - 1;
    if (!P._away) log('清晨，守墓人發現墳場有座墳被挖開了，罵罵咧咧地把土填了回去。墳場這七天會盯得緊。', 'bad');
  }
  if (s.rep && s.rep < S.t) { s.rep = 0; addW('grave_rob', null, GV.W_REPORT); }
}
{ const NS0 = npcSync; npcSync = function () { NS0(); graveSync(); fzSync(); }; }

/* ---------- 守墓人：買通、歸還 ---------- */
Object.assign(HB, { bribe: ['ui_coin', '塞錢'], ret: ['parcel', '歸還'], hole: ['ui_explore', '探洞'], info: ['ui_rumor', '打聽'] });
const graveGoods = () => P.inv.filter(it => it.st === 'tomb' || it.st === 'family');
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk); if (sub || e.st === 's' || e.k !== 'npc') return o;
  const at = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), add = (act, label, extra, cls, dis) => o.splice(at < 0 ? o.length : at, 0, { act, label, extra, cls, dis });
  if (e.def === GK) {
    const s = gv(); add('bribe', `塞錢・${GV.BRIBE} 兩`, s.grudge >= GV.BRIBE_GRUDGE ? '他不收你的錢' : '今晚不巡夜', 'crime', s.grudge >= GV.BRIBE_GRUDGE || P.gold < GV.BRIBE);
    add('ret', '把東西還回去', graveGoods().length ? `墓中物 ${graveGoods().reduce((a, b) => a + b.n, 0)} 件・不給錢` : '身上沒有墓中物', '', !graveGoods().length);
  }
  if (e.def === 'fz_mojin') add('hole', `探洞・${GZ_HOLE.fee} 兩`, '直通第二層（俑坑）', 'crime', P.gold < GZ_HOLE.fee);
  if (e.def === 'fz_keeper' && !gv().ridge) add('info', `打聽古塚・${GV.INFO} 兩`, '東南那座孤墩', '', P.gold < GV.INFO);
  return o;
}; }
{ const IP0 = interactPanel; interactPanel = function (e, line) {
  IP0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  Object.assign(HEAD.on, {
    bribe() {
      const s = gv(); if (s.grudge >= GV.BRIBE_GRUDGE) { this.line = '「你這種人的錢，我不收。」'; return; }
      if (P.gold < GV.BRIBE) { this.line = '銀兩不夠。'; return; }
      P.gold -= GV.BRIBE; s.bribe = nightId(); this.line = '收了錢：「今晚我睡得沉。」'; log('你塞給守墓人 15 兩，他今晚不巡夜。', 'crime'); UI.refresh();
    },
    ret() {
      const gs = graveGoods(); if (!gs.length) return; let n = 0;
      for (const it of gs) { n += it.n; P.inv.splice(P.inv.indexOf(it), 1); } fixEq();
      for (let i = 0; i < Math.min(n, 3); i++) lawDeed('return_grave', true);
      gv().grudge = Math.max(0, gv().grudge - 1); this.line = '「……會替他們放回去。」'; log(`你把 ${n} 件墓中物交給守墓人。`, 'good'); UI.refresh();
    },
    hole() { headClose(); tombHole(); },
    info() {
      if (P.gold < GV.INFO) { this.line = '銀兩不夠。'; return; }
      P.gold -= GV.INFO; this.line = '「東南那座孤墩？退水的時候，東邊有一道泥脊，顏色比深水淡一點，踩得過去。別說是我講的。」'; ridgeKnow(); UI.refresh();
    }
  });
  headRender();
}; }

/* ---------- 記號、鐵鏟、說明 ---------- */
// 圖示（物品在 art_grave.js；icons.js 比它晚載入，圖示放這裡）
Object.assign(ICONS, {
  shovel: [['......oo', '.....omo', '....omo.', '...hoo..', '..hh....', 'ommo....', 'ommmo...', '.ooo....'], { m: '#b8bcc8', h: '#8a5c34' }],
  relic_lo: [['......y.', '.....yY.', '....yY..', '...yY...', '..yY....', '.rY.....', 'rr......', '.r......'], { y: '#c8a050', Y: '#8a6a30', r: '#c84a3a' }],
  relic_mid: [['..oooo..', '.oyyyyo.', 'oyGggyyo', 'oyggGgyo', 'oygggGyo', '.oyyyyo.', '..oyyo..', '...oo...'], { y: '#b08a3a', g: '#7a9a8a', G: '#c8dcd0' }],
  relic_hi: [['.o....o.', '.oooooo.', 'oggGgggo', '.ogggGo.', '..oggo..', '...oo...', '..o..o..', '.o....o.'], { g: '#4a7a6a', G: '#8ac0a8' }]
});

Object.assign(MARKS, { tomb: { n: '墓中物', by: [], c: 'grave_rob' }, family: { n: '遺屬之物', by: [], c: 'grave_rob' } });
SHOPS.hy_smith.stock.push(['shovel', 3, 20]);   // 石記鐵鋪（舊版 grave_data.js：鐵鏟 20 兩）；渡陰關軍械坊的在 map_guandao.js
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '古窯');
  p.splice(i + 1, 0, ['盜墓', kv([['窯外墳場', '古窯東南、鎮的木柵外。撞墳出小選單：看碑、探墳（半小時，看陪葬厚薄、今晚巡夜的時刻）、挖（2 小時；沒鏟子、冬天、下雨更久）'],
    ['開棺', '快撬半小時（容易撬壞、屍變，侵蝕 +2）、細撬 1 小時（侵蝕 +1）。一座最多拿三件，孩童的兩件；拿越多越容易屍變'],
    ['回填', '半小時。不回填，天亮就被發現，墳場警戒七天'],
    ['守墓人', '白天在窯邊廬或墳間；夜裡提燈籠巡兩趟。看見燈光過來就停手躲開。塞 15 兩今晚不巡；把墓中物還給他，加善、消嫌隙'],
    ['後果', '開棺那一刻善惡 −8×墳的輕重（有名有姓、有遺屬、孩童更重），沒人看見減半；被看見天亮報官。守墓人或遺屬看見，義莊嫌隙 +1'],
    ['墓中物', '一般的店不收。腐骨沼北岸東邊的渡口（17:00–08:00）收行情的六成五，一天 100 兩為止'],
    ['無名古塚', '腐骨沼東南的孤墩。打聽到泥脊才過得去；從丘頂的盜洞下去，三層，主室的槨別貪']])]);
  return p;
}; }

/* ---------- 沼地渡口（腐骨沼北岸東側）：撐篙人 17:00–08:00，只收墓中物 ×0.65，一天行情 100 兩 ---------- */
const FERRY = { boat: [91, 13], pole: [92, 12], man: [93, 12] };
SHOPS.fz_ferry = { n: '沼地渡口', buys: 'all', fence: 1, ferry: 1, stock: [] }; SHOP_CASH.fz_ferry = 150;
DEF.fz_ferry = { id: 'fz_ferry', n: '撐篙人', role: '沼地渡口', job: 'drifter', temper: 'stingy', lvl: 5, per: 5, shop: 'fz_ferry', brave: 1, fence: 1,
  look: { head: 'hat', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#3e4a44', hat: '#8a7a50', pants: '#2e2a26' }, pos: FERRY.man, sched: [[0, ...FERRY.man, 0]],
  lines: ['「只收土裡出來的。」', '「天亮前走，我不認得你。」', '「上頭沒人管這片水。」'] };
DEF.fz_mojin = { id: 'fz_mojin', n: '摸金頭', role: '發丘門', job: 'drifter', temper: 'frank', lvl: 8, per: 6, brave: 1,
  look: { head: 'hood', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#3a3a30', pants: '#2a2824' }, pos: [100, 65], sched: [[0, 100, 65, 0]],
  lines: ['（他耳朵貼著土，比了個噤聲的手勢。）', '「石門推不開。從上頭下去。」', '「主室那口槨，拿兩件就收手。拿多了，墓主睡不安穩。」'] };
AFF_GIFT.fz_ferry = ['bread', 2]; AFF_GIFT.fz_mojin = ['bread', 2];
const ferryDay = () => Math.floor((S.t - 300) / 1440);   // 05:00 歸零
const ferryLeft = () => { const f = gv().fd; return f.d === ferryDay() ? Math.max(0, GV.FERRY_CAP - f.n) : GV.FERRY_CAP; };
{ const SB0 = stallBuys, SL0 = stallLeft, SS0 = stallSold, SN0 = stallNote;
  stallBuys = (it, sh) => (SHOPS[sh].ferry ? (it.st === 'tomb' || it.st === 'family' ? GV.FERRY_M : 0) : SB0(it, sh));
  stallLeft = (sh, it, p) => (SHOPS[sh].ferry ? Math.floor(ferryLeft() / ITEMS[it.id].v) : SL0(sh, it, p));   // 逐件：行情超過今天剩下的就整件不收
  stallSold = (sh, it, k, p) => { if (!SHOPS[sh].ferry) return SS0(sh, it, k, p); const f = gv().fd; if (f.d !== ferryDay()) { f.d = ferryDay(); f.n = 0; } f.n += ITEMS[it.id].v * k; lawDeed(it.st === 'family' ? 'fence_family' : 'fence_sell', false); };
  stallNote = (sh) => (SHOPS[sh].ferry ? `；只收墓中物，行情 ×${GV.FERRY_M}，今天還收 ${ferryLeft()} 兩（行情）` : SN0(sh)); }
const inH = (h, r) => (r[0] < r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
// 腐骨沼每格：渡口與摸金頭照時刻出現
function fzSync() {
  if (!S || CUR_MAP !== 'fuzhao') return;
  const want = { fz_ferry: gv().ferry && inH(hour(), GV.FERRY_H), fz_mojin: inH(hour(), GV.MOJIN_H) };
  for (const id in want) {
    const e = S.ents.find(x => x.def === id);
    if (want[id] && !e) { const m = mkNpc(DEF[id]); placeNear(m, ...DEF[id].pos); S.ents.push(m); if (DEF[id].shop) refreshBag(m); }
    else if (!want[id] && e && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  if (gv().ferry && OB[K(...FERRY.pole)] !== O.FPOLE) fzFerryPut();
}
function fzFerryPut() {
  OB[K(...FERRY.boat)] = O.FBOAT; OB[K(...FERRY.pole)] = O.FPOLE;
  if (!LIGHTS.some(l => l.o === O.FPOLE)) LIGHTS.push({ x: FERRY.pole[0], y: FERRY.pole[1], r: ODEF[O.FPOLE].l, o: O.FPOLE });
}
ODEF[O.FBOAT].use = () => UI.info('平底船', ODEF[O.FBOAT].t + (inH(hour(), GV.FERRY_H) ? '' : '\n撐篙人天黑才來。'));
ODEF[O.FPOLE].use = () => UI.info('掛燈的竹竿', ODEF[O.FPOLE].t + '\n燈亮著，渡口就開著（17:00–08:00）。');
ODEF[O.FBOAT].hint = () => ({ how: '撞上去', act: '看渡船', t: '', st: inH(hour(), GV.FERRY_H) ? '' : '撐篙人天黑才來', off: false });
ODEF[O.FPOLE].hint = () => ({ how: '撞上去', act: '看', t: '', st: '燈亮著渡口就開（17:00–08:00）', off: false });

/* ---------- 古塚外觀（腐骨沼東南的孤墩）：泥脊、石門、無字碑、石翁仲、盜洞 ---------- */
const GZ = { door: [99, 68], cells: [97, 66, 101, 68], stele: [99, 71], weng: [[97, 70, 0], [97, 71, 1], [101, 70, 2], [101, 71, 0]], out: [102, 68], lamp: [99.5, 65.2] };
const GZ_HOLE = { fee: 10, trap: 0.15, hp: 0.2, cor: 1 };
const GZ_RIDGE = (() => { const pts = [[99, 52], [101, 55], [103, 58], [103, 65]], out = []; let [x, y] = pts[0];
  out.push([x, y]); for (const [tx, ty] of pts.slice(1)) while (x !== tx || y !== ty) { if (x !== tx && (y === ty || Math.abs(tx - x) >= Math.abs(ty - y))) x += Math.sign(tx - x); else y += Math.sign(ty - y); out.push([x, y]); }
  return out; })();
{ const FB0 = MAPS.fuzhao.build; MAPS.fuzhao.build = function () {
  FB0();
  const [x0, y0, x1, y1] = GZ.cells, put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  put(99, 68, 0); put(101, 70, 0); put(97, 69, 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, O.TBARROW, x === GZ.door[0] && y === GZ.door[1] ? 0 : 1);
  for (const [x, y, v] of GZ.weng) put(x, y, O.TWENG, v);
  put(...GZ.stele, O.TSTELE);
  for (let y = 69; y <= 70; y++) put(99, y, 0);
  LIGHTS.push({ x: GZ.lamp[0], y: GZ.lamp[1], r: 2.6, gz: 1 });
  if (S && gv().ridge) ridgeLay();
  if (S && gv().ferry) fzFerryPut();
}; }
function ridgeLay() { for (const [x, y] of GZ_RIDGE) { const k = K(x, y); if (GR[k] === G.DEEP) GR[k] = G.SHALLOW; if (OB[k] === O.REED) OB[k] = 0; } }
function ridgeKnow() {
  const s = gv(); if (s.ridge) return; s.ridge = 1;
  log('你記下了：腐骨沼東南的孤墩，東邊有一道水面下的泥脊。', 'good');
  if (CUR_MAP === 'fuzhao') { ridgeLay(); for (const k of [...GCACHE.keys()]) if (k.startsWith('fuzhao:')) GCACHE.delete(k); renderGround(); buildMini(); }
}
RUMOR_NAME.tomb = '古塚';
{ const RN0 = rumorNew; rumorNew = function () {
  if (S && !gv().ridge && feelTest() && rnd() < 0.12) {   // 測試（ACT_FAST）不擲：別支測試問傳聞時不被搶走（同 guide.js、skx_wj.js）
    const r = { d: day(), kind: 'tomb', text: '聽說腐骨沼東南那座孤墩是座古墓，退水時東邊會露出一道泥脊，踩得過去。', a: null };
    S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); ridgeKnow(); return r;
  }
  return RN0();
}; }
Object.assign(ODEF[O.TBARROW], {
  use(x, y) {
    if (x === GZ.door[0] && y === GZ.door[1]) return UI.info('石墓門', '兩扇青石門，門縫灌了鐵水。你用肩膀頂了一下，紋絲不動。\n丘頂有人挖了個盜洞。');
    const mj = S.ents.find(e => e.def === 'fz_mojin' && !e.dead);
    UI.choice('無名古塚', '沼裡一座圓土丘。丘頂一個盜洞，插著竹梯，吊著一盞油燈；旁邊丟著鏟子與一捆繩。\n往下三層：墓道、俑坑、主室。' + (mj ? '\n摸金頭蹲在洞邊，耳朵貼著地。' : ''),
      [['順著竹梯下到墓道（第一層）', () => tombEnter(1)], mj ? ['找摸金頭探洞（' + GZ_HOLE.fee + ' 兩，直通俑坑）', () => UI.interact(mj)] : ['', null]]);
  },
  hint(k, x, y) { return x === GZ.door[0] && y === GZ.door[1] ? { how: '撞上去', act: '推石門', t: '', st: '推不開', off: true } : { how: '撞上去', act: '從盜洞下去', t: '', st: '', off: false }; }
});
ODEF[O.TSTELE].use = () => UI.info('無字碑', '碑很高，碑面原本刻著墓主的名字，被人一鑿一鑿鑿掉了，只剩一片坑坑疤疤。碑腳還認得一個「王」字。');
ODEF[O.TSTELE].hint = ODEF[O.TWENG].hint = () => ({ how: '撞上去', act: '看', t: '', st: '', off: false });   // V2-LD：撞上去有說明可看，描邊
ODEF[O.TWENG].use = (x, y) => UI.info('石翁仲', OVAR[K(x, y)] === 3 ? '陶俑的臉被燻黑了，眼睛的地方兩個洞。' : '石人缺了頭，脖子的切口很平，是被人砍的。手裡還捧著笏板。');
function tombHole() {
  if (P.gold < GZ_HOLE.fee) return log('銀兩不夠。', 'bad');
  P.gold -= GZ_HOLE.fee; log('摸金頭收了錢，指了一條盜洞：「直通俑坑。」', 'crime');
  tombEnter(2, true);
}
// 地名：墳場、窯邊廬
{ const RN0 = regionName; regionName = function (x, y) {
  if (onWild() && x >= 47 && x <= 59 && y >= 13 && y <= 33) return x >= 55 && y <= 16 ? '窯邊廬' : '窯外墳場';
  if (mapId() === 'fuzhao' && x >= 95 && x <= 104 && y >= 64 && y <= 73) return '無名古塚';
  if (mapId() === 'fuzhao' && Math.abs(x - FERRY.pole[0]) <= 3 && Math.abs(y - FERRY.pole[1]) <= 2 && gv().ferry) return '沼地渡口';
  return RN0(x, y);
}; }
// 墳場的夜：貼地的薄霧（光影前）、一兩點磷火（光影後）
{ const FX0 = MAPS.wild.fx; MAPS.wild.fx = function (now, x0, y0, x1, y1, na, post) {
  if (FX0) FX0.call(this, now, x0, y0, x1, y1, na, post);
  if (na < .15 || x1 < 46 || x0 > 60 || y1 < 15 || y0 > 34) return;
  if (!post) {
    for (let i = 0; i < 9; i++) {
      const r = 30 + h2(i, 1, 690) * 26, cx = (47 + ((h2(i, 2, 690) * 13 + now / (9000 + i * 700)) % 13)) * 16 - camx, cy = (18 + h2(i, 3, 690) * 15) * 16 - camy;
      vg.save(); vg.translate(cx, cy); vg.scale(2.2, .5); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(196,204,214,${.42 * na})`); gr.addColorStop(1, 'rgba(196,204,214,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
    }
    return;
  }
  if (na < .3) return;
  const gs = graveRecs(); vg.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const T = 6400, u = now + i * 3100, c = Math.floor(u / T), t = (u % T) / T, g = gs[Math.floor(h2(i, c, 691) * gs.length)];
    const a = Math.sin(t * Math.PI) * Math.min(1, na * 1.4), sx = Math.round(g.x * 16 + 8 + Math.sin(t * 4 + i) * 5 - camx), sy = Math.round(g.y * 16 - 2 - t * 12 - camy);
    const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 10); gr.addColorStop(0, `rgba(120,230,200,${a * .5})`); gr.addColorStop(1, 'rgba(120,230,200,0)'); vg.fillStyle = gr; vg.fillRect(sx - 10, sy - 10, 20, 20);
    R(vg, `rgba(210,255,240,${a})`, sx, sy, 2, 2); R(vg, `rgba(160,240,220,${a * .6})`, sx, sy - 2, 1, 2);
  }
  vg.globalCompositeOperation = 'source-over';
}; }
