'use strict';
/* 第 48 批 8M 寵物加深：年資、四個吩咐（守著、去撿、去嚇、找東西）、貂猴鷹補到八個詞綴、四區各一種本地寵物、窩與食盆與項圈。
 * 底子在 pet.js（pwLv、pwAmt、pwMul 是級數的算法）、beast_fix.js（syKindAdd 登記野外的寵物）；四種新寵物的畫在 art_pet.js。
 * 寵物不受傷、不進傷害結算：去嚇只讓敵人慢一手、退一步。
 * 存檔每隻多幾欄（沒有就是 0，舊存檔的寵物從現在起算）：yd 年資天數、lv { 詞綴: 級 }、wait 1 守著、sc 去嚇冷卻到幾點、q 1 戴了銅鈴項圈；S.pw.xm = { d 哪天, z 今天摘了幾顆, w 示過警的 } */
const XM_N = {
  // 三顆心以後每 YD 天一段，共 YMAX 段；一段升一級
  YD: 10, YMAX: 5,
  // 家裡有窩：在家的年資一天多半天；有食盆：在家的一天親密 +1
  NEST: 0.5, BOWL: 1,
  // 四個吩咐：去撿、找東西、去嚇、守著示警的格數；去嚇的冷卻（分）
  PICK_R: 8, FIND_R: 30, SCARE_R: 5, SCARE_CD: 60, GUARD_R: 6,
  // 詞綴
  YIN: 1.2, YING_R: 16, DIAO: 0.25, AN: 0.7, ZHAI_P: 0.05, ZHAI_MAX: 3, QIAO: 0.15, QING: 0.75, LU_R: 12, WU: 4, JING_R: 9, LI: 0.6, FENG: 1.06,
  DAN: 0.4, SHUI: 1.3, PAO: 0.2, TAO: 1, ZHU: 5, WEN: 0.94, YANG: 3, TUO: 8, QUAN: 40
};

/* ---------- 詞綴 ---------- */
const XM_AF = {
  xm_yin: { n: '引魚', d: '魚更愛咬你的鉤' }, xm_ying: { n: '看魚影', d: '小地圖看得到魚影' }, xm_diao: { n: '叼魚', d: '釣魚偶爾多一條' }, xm_an: { n: '伏岸', d: '水邊不易被察覺' },
  xm_zhai: { n: '摘高', d: '走過樹旁會摘野莓' }, xm_qiao: { n: '手巧', d: '採到的偶爾更好' }, xm_qing: { n: '幫手', d: '採集比較不累' }, xm_lu: { n: '認草', d: '小地圖看得到採集點' },
  xm_wu: { n: '破霧', d: '起霧時看得遠一點' }, xm_jing: { n: '示警', d: '敵人靠近會先叫' }, xm_li: { n: '長鳴', d: '去嚇很快又能用' }, xm_feng: { n: '順風', d: '野外走路快一點' },
  xm_dan: { n: '下蛋', d: '早上偶爾有顆蛋' }, xm_you: { n: '油羽', d: '淋雨不會濕透' }, xm_shui: { n: '水性', d: '涉水走得快一點' }, xm_pao: { n: '刨土', d: '採藥偶爾挖到蘿蔔' },
  xm_tao: { n: '討喜', d: '見面多一點好感' }, xm_zhu: { n: '陪歇', d: '歇腳多消點疲累' }, xm_wen: { n: '沉穩', d: '挨打少痛一點' }, xm_yang: { n: '養氣', d: '歇腳多回一點血' }, xm_tuo: { n: '馱物', d: '背得動多一些' }
};
for (const k in XM_AF) pwAfAdd(k, XM_AF[k]);
SY_KIND.diao.pool.push('xm_yin', 'xm_ying', 'xm_diao', 'xm_an');
SY_KIND.hou.pool.push('xm_zhai', 'xm_qiao', 'xm_qing', 'xm_lu');
SY_KIND.ying.pool.push('xm_wu', 'xm_jing', 'xm_li', 'xm_feng');

/* ---------- 四區的本地寵物：跟貂猴鷹一樣，野外用餌引來、套索套住 ---------- */
Object.assign(SY_KIND, {
  xmya: { n: '鴨', eat: 'veg', pool: ['xm_dan', 'xm_you', 'xm_shui', 'xm_yin', 'xm_an', 'an'], names: ['阿扁', '嘎嘎', '水生', '圓圓'], ph: ['day', '白天'], line: '歪著頭，嘎了一聲', pat: '抖抖尾巴，嘎嘎叫了兩聲',
    c: { maps: ['miaoqun', 'fusang'], ph: ['day'], wx: null, bait: 'fish_weed', rare: 0, rounds: 3 } },
  xmtu: { n: '兔', eat: 'veg', pool: ['xm_jing', 'xm_feng', 'xm_pao', 'sy_xx', 'nuan', 'nie'], names: ['雪團', '長耳', '蹦蹦', '糯米'], ph: ['day', '清晨、白天'], line: '豎著耳朵看你', pat: '把耳朵貼在你手心裡',
    c: { maps: ['danhu', 'hanyuan'], ph: ['dawn', 'day'], wx: null, bait: 'radish', rare: 0, rounds: 3 } },
  xmli: { n: '九節貍', eat: 'veg', pool: ['xm_tao', 'xm_zhu', 'xm_zhai', 'sy_wf', 'an', 'nuan'], names: ['九九', '花尾', '小棗', '阿節'], ph: ['dusk', '黃昏、夜裡'], line: '抱著自己的大尾巴看你', pat: '抱住你的手不放',
    c: { maps: ['qingqiu', 'ganyuan'], ph: ['dusk', 'night'], wx: null, bait: 'qq2_fruit', rare: 1, rounds: 4 } },
  xmgui: { n: '龜', eat: 'veg', pool: ['xm_wen', 'xm_yang', 'xm_tuo', 'xm_yin', 'kan', 'sy_tun'], names: ['慢慢', '石頭', '阿福', '元寶'], ph: ['day', '白天'], line: '慢慢伸出頭來看你', pat: '伸長脖子，瞇起了眼',
    c: { maps: ['qigong', 'sanshen'], ph: ['day'], wx: null, bait: 'ye_cai', rare: 1, rounds: 3 } }
});
for (const id of ['xmya', 'xmtu', 'xmli', 'xmgui']) syKindAdd(id);

/* ---------- 年資 ---------- */
const xmUsed = (e) => Object.values(e.lv || {}).reduce((a, b) => a + b, 0);
const xmYears = (e) => Math.min(XM_N.YMAX, Math.floor((e.yd || 0) / XM_N.YD));
const xmPend = (e) => (pwMine(e) && pwHearts(e) >= 3 && e.af.length ? xmYears(e) - xmUsed(e) : 0);
const xmHomeHas = (e, id) => { const R = homeRec(e.hm); return !!R && R.f.some(f => f[0] === id); };
// 換日（pet.js pwDaily 叫）：n 過了幾天
function xmDaily(n) {
  for (const e of pwAll()) {
    const home = e.ps === 'home', a = xmYears(e), act = pwActive(e);
    if (home && xmHomeHas(e, 'xm_pen')) pwXp(e, XM_N.BOWL * n);
    if (pwHearts(e) >= 3) e.yd = Math.min(XM_N.YD * XM_N.YMAX, (e.yd || 0) + n * (1 + (home && xmHomeHas(e, 'xm_wo') ? XM_N.NEST : 0) + (home ? xuPetYd(e.hm) : 0)));
    if (xmYears(e) > a) log(`${e.n}跟你有 ${xmYears(e)} 段年資了，可以升一個本事（頭上的「升本事」）。`, 'good');
    if (e.ps === 'follow' && !e.wait && act.includes('xm_dan') && pwRnd() < pwAmt('xm_dan', XM_N.DAN)) { addItem('egg', 1); log(`${e.n}腳邊有一顆還溫著的蛋。`, 'good'); }
    // 捕鼠、囤食沒有數字可加：級數換成偶爾多留一塊
    for (const c of ['shu', 'sy_tun']) if (act.includes(c) && pwRnd() < 0.1 * ((e.lv || {})[c] || 0)) { addItem('dry_jerky', 1); log(`${e.n}替你留了一塊${ITEMS.dry_jerky.n}。`, 'good'); }
  }
}
function xmUp(e, c) {
  if (xmPend(e) <= 0 || !e.af.includes(c)) return false; (e.lv || (e.lv = {}))[c] = (e.lv[c] || 0) + 1;
  log(`${e.n}的「${PW_AF[c].n}」升到 ${e.lv[c]} 級，效果多了 ${e.lv[c] * 20}%。`, 'good'); pwHeart(e); return true;
}
function xmUpAsk(e) {
  const lv = e.lv || {}; ACT_AT = [e.x, e.y];
  UI.choice('升本事', `${e.n}還能升 ${xmPend(e)} 級，要升哪一個？`, e.af.map(c => [`${PW_AF[c].n} ${lv[c] || 0} → ${(lv[c] || 0) + 1} 級`, () => { xmUp(e, c); }]).concat([['再想想', () => {}]])); ACT_AT = null;
}
// 夥伴頁：詞綴提示裡的級數、卡片上的年資（五格）
const xmLvTip = (e, c) => (e.lv && e.lv[c] ? `\n${e.lv[c]} 級（效果多 ${e.lv[c] * 20}%）` : '');
function xmYearHTML(e) {
  if (pwHearts(e) < 3) return ''; const y = xmYears(e), left = Math.ceil(XM_N.YD * (y + 1) - (e.yd || 0));
  return `<div class="xmyr" aria-label="年資 ${y} 段"><small>年資</small>${'<i class="on"></i>'.repeat(y)}${'<i></i>'.repeat(XM_N.YMAX - y)}<small>${xmPend(e) > 0 ? '<b>可以升本事</b>' : y < XM_N.YMAX ? `再 ${left} 天一段` : '滿了'}</small></div>`;
}

/* ---------- 吩咐 ---------- */
Object.assign(HB, { xm_cmd: ['xmi_cmd', '吩咐'], xm_up: ['xmi_up', '升本事'], xm_col: ['xm_quan', '戴項圈'], xm_wait: ['xmi_wait', '守著'], xm_pick: ['xmi_pick', '去撿'], xm_scare: ['xmi_scare', '去嚇'], xm_find: ['xmi_find', '找東西'] });
// 第一圈多的幾顆
function xmRow(e) {
  const r = []; if (xmPend(e) > 0) r.push({ act: 'xm_up', label: '升本事', extra: `還能升 ${xmPend(e)} 級` });
  if (!e.q && countItem('xm_quan')) r.push({ act: 'xm_col', label: '戴項圈', extra: '以後每天摸，親密多 1' });
  if (e.ps === 'follow') r.push(e.wait ? { act: 'pw_go', label: '跟上', extra: '別守了，跟我走' } : { act: 'xm_cmd', label: '吩咐', extra: '守著、去撿、去嚇、找東西' });
  return r;
}
const xmWont = (e) => (pwSulky(e) ? '牠在鬧脾氣' : pwHearts(e) < 1 ? '還沒處熟' : '');
const xmMins = (n) => (n >= 60 ? `${Math.ceil(n / 60)} 小時` : `${Math.ceil(n)} 分`);
function xmCmdRow(e) {
  const w = xmWont(e), g = !w && xmPickAt(e), f = !w && xmScareAt(e), cd = (e.sc || 0) - S.t, row = (act, label, extra, dis) => ({ act, label, extra: dis || extra, dis: !!dis });
  return [row('xm_wait', '守著', '留在原地等你'), row('xm_pick', '去撿', g ? `叼回${g.g.id === 'gold' ? '銀子' : itemName(g.g)}` : '', w || (g ? '' : '附近沒有能撿的')),
    row('xm_scare', '去嚇', f ? `嚇退${eName(f)}` : '', w || (e.bad === 'dan' ? '牠膽小，不敢去' : cd > 0 ? `再等 ${xmMins(cd)}` : f ? '' : '附近沒有敵人')), row('xm_find', '找東西', '指出最近能採能撿的', w)];
}
const xmOn = (e) => ({
  xm_cmd() { this.sub = 4; },
  xm_up() { headClose(); xmUpAsk(e); },
  xm_col() { if (e.q || !countItem('xm_quan')) return; takeItems('xm_quan', 1); e.q = 1; log(`你給${e.n}戴上銅鈴項圈，叮叮噹噹的。`, 'good'); pwHeart(e); this.line = pwLine(e); },
  xm_wait() { headClose(); xmWait(e); }, xm_pick() { headClose(); xmPick(e); }, xm_scare() { headClose(); xmScare(e); }, xm_find() { headClose(); xmFind(e); }
});
// 對寵物展開第二圈不是壞事：旁人頭上不出眼睛
{ const G0 = eyesOn; eyesOn = function () { return HEAD && HEAD.e && HEAD.e.pw && !(ACT && ACT.crime) ? false : G0.apply(this, arguments); }; }

// 守著：還算跟著的（換位、窄路照舊），只是不動；換圖就跟過來（pwPlace 清掉）
function xmWait(e) { e.wait = 1; log(`${e.n}在原地守著，這段時間本事不管用。對牠按 F 叫牠跟上。`); pwHeart(e); }
// 每一步：有人走到牠那一格、腳下著火就讓開一格；有敵人靠近會叫
function xmWaitStep(f) {
  if (entAt(f.x, f.y) || pwAvoid(f.x, f.y, f) || (f.x === P.x && f.y === P.y)) { const p = pwNear(f.x, f.y, f); pwMove(f, p[0], p[1]); }
  xmWarn(f, f, XM_N.GUARD_R); return true;
}
// 去撿：最近一處沒有主人的東西，走得到才去
function xmPickAt(e) {
  const seen = (g) => outdoors() || SEEN[K(g.x, g.y)];
  const L = S.gitems.filter(g => !(g.z >= 0) && mdist(g, P) <= XM_N.PICK_R && mdist(g, P) > 0 && seen(g)).sort((a, b) => mdist(a, P) - mdist(b, P)).slice(0, 6);
  for (const g of L) { const p = g.x === e.x && g.y === e.y ? [] : findPath(null, e.x, e.y, g.x, g.y, 400); if (p && p.length <= XM_N.PICK_R * 2) return { g, p }; }
  return null;
}
function xmPick(e) {
  const t = !xmWont(e) && xmPickAt(e); if (!t) return log('附近沒有牠撿得到的東西。'); const g = t.g;
  S.gitems.splice(S.gitems.indexOf(g), 1); addItem(g.id, g.n, g.id === 'gold' ? 0 : g.st || 0, g.q, g.lk, ixOf(g));
  log(`${e.n}跑過去，叼回${g.id === 'gold' ? `銀子 ${g.n} 兩` : `${itemName(g)}${g.n > 1 ? ' ×' + g.n : ''}`}。`, 'good');
  endTurn(); if (S.over) return;
  // 從那一格跑回來
  if (e.x !== g.x) e.fx = e.x > g.x ? 1 : -1; e.dir = 'side'; e._mvT = performance.now(); e._slT = 0;
  UI.anim(e, g.x, g.y); const a = ANIM.get(e.id); if (a) a.dur = 90 * Math.max(2, mdist(g, e)); pwHeart(e); UI.refresh();
}
// 去嚇：看得到、最近的一個敵人慢一手、退一步（頭目不退）
function xmScareAt(e) { let b = null; for (const m of S.ents) if (!m.dead && m.k === 'mon' && isHostile(m) && m.st !== 's' && mdist(m, P) <= XM_N.SCARE_R && los(P.x, P.y, m.x, m.y) && (!b || mdist(m, P) < mdist(b, P))) b = m; return b; }
function xmScare(e) {
  const m = !xmWont(e) && e.bad !== 'dan' && (e.sc || 0) <= S.t && xmScareAt(e); if (!m) return log('牠沒有要嚇的對象。');
  e.sc = S.t + Math.round(XM_N.SCARE_CD * (pwHas('xm_li') ? pwMul('xm_li', XM_N.LI) : 1)); e.fx = m.x >= e.x ? 1 : -1; e.dir = 'side';
  stagger(m); if (!(m.boss || FOE[m.mon].boss)) fleeStep(m); UI.emote(m, '！');
  log(`${e.n}衝著${eName(m)}虛張聲勢，牠愣住了，慢了一手。`, 'good'); endTurn(); UI.bump(e, Math.sign(m.x - e.x), Math.sign(m.y - e.y)); UI.refresh();
}
// 找東西：最近的採集點或地上沒主人的東西；說方向與步數，小地圖上點一個黃點，走到了就收
let XM_MK = null;
function xmFindAt() {
  let b = null; const put = (x, y, n) => { const d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d > 0 && d <= XM_N.FIND_R && (!b || d < b.d)) b = { x, y, n: n(), d }; };
  for (const g of S.gitems) if (!(g.z >= 0) && (outdoors() || SEEN[K(g.x, g.y)])) put(g.x, g.y, () => (g.id === 'gold' ? '銀子' : itemName(g)));
  if (outdoors()) for (const s in NODE_AT) { const k = +s; if (nodeShown(k) && !nodePicked(k)) put(k % MW, (k / MW) | 0, () => ODEF[NODE_AT[k].o].n); }
  return b;
}
function xmFind(e) {
  if (xmWont(e)) return; const t = xmFindAt(); if (!t) return log(`${e.n}聞了一圈，附近沒有能採能撿的。`);
  XM_MK = { S, m: mapId(), x: t.x, y: t.y }; UI.float(t.x, t.y, '！', '#ffe27a'); if (t.x !== e.x) e.fx = t.x > e.x ? 1 : -1; e.dir = 'side'; e._mvT = performance.now();
  log(`${e.n}朝${zqDirTo(t)}邊叫：約 ${t.d} 步有${t.n}（小地圖黃點）。`, 'good'); endTurn(); UI.refresh();
}
{ const D0 = drawMini; drawMini = function () {
  D0.apply(this, arguments); if (!S || !P) return;
  if (XM_MK) { if (XM_MK.S !== S || XM_MK.m !== mapId() || mdist(XM_MK, P) <= 1) XM_MK = null; else wayDot(XM_MK.x, XM_MK.y); }
  if (!outdoors()) return; const dot = (x, y, c) => { mctx.fillStyle = c; mctx.fillRect(x, y, 2, 2); };
  if (pwHas('xm_lu')) { const R = Math.round(pwAmt('xm_lu', XM_N.LU_R)); for (let y = Math.max(0, P.y - R); y <= Math.min(MH - 1, P.y + R); y++) for (let x = Math.max(0, P.x - R); x <= Math.min(MW - 1, P.x + R); x++) { const k = K(x, y); if (NODE_AT[k] && canGather(k)) dot(x, y, '#b8f06a'); } }
  if (pwHas('xm_ying')) for (const s of fishSpotsLive()) if (mdist(s, P) <= pwAmt('xm_ying', XM_N.YING_R)) dot(s.x, s.y, '#a8e8ff');
}; }

/* ---------- 每一步：示警、摘高 ---------- */
const xmDay = () => { const s = pwS(); return s.xm && s.xm.d === day() ? s.xm : (s.xm = { d: day(), z: 0, w: [] }); };
// f 看到離 at 不到 R 格的敵人：每個敵人一天叫一次
function xmWarn(f, at, R) {
  const D = xmDay(), m = S.ents.find(e => !e.dead && e.k === 'mon' && isHostile(e) && e.st !== 's' && mdist(e, at) <= R && !D.w.includes(e.id)); if (!m) return;
  D.w.push(m.id); if (D.w.length > 40) D.w.shift(); say(f, '（豎起耳朵）'); log(`${f.n}朝${zqDirTo(m)}邊叫了一聲：${eName(m)}靠近了。`, 'bad');
}
{ const S0 = pwStep; let lx = -1, ly = -1; pwStep = function () {
  S0.apply(this, arguments); const f = S && S.pw && !S.over && pwCur(); if (!f || f.wait || f.m !== mapId()) return;
  if (pwHas('xm_jing')) xmWarn(f, P, pwAmt('xm_jing', XM_N.JING_R));
  const mv = lx !== P.x || ly !== P.y; lx = P.x; ly = P.y;
  if (mv && pwHas('xm_zhai') && xmDay().z < XM_N.ZHAI_MAX && DIRS.some(([dx, dy]) => inb(P.x + dx, P.y + dy) && [O.TREE, O.PINE].includes(OB[K(P.x + dx, P.y + dy)])) && pwRnd() < pwAmt('xm_zhai', XM_N.ZHAI_P)) {
    xmDay().z++; addItem('berry', 1); log(`${f.n}竄上樹，扔下一顆${ITEMS.berry.n}。`, 'good');
  }
}; }

/* ---------- 詞綴接上去（都是包一層） ---------- */
{ const F0 = fishBiteP; fishBiteP = function () { const v = F0.apply(this, arguments); return pwHas('xm_yin') ? Math.max(v, Math.min(FISH.BITE.max, v * pwMul('xm_yin', XM_N.YIN))) : v; }; }
{ const F0 = fishLand; fishLand = function (id) { const r = F0.apply(this, arguments), f = pwCur(); if (FISH_KINDS[id] && !FISH_KINDS[id].big && pwHas('xm_diao') && pwRnd() < pwAmt('xm_diao', XM_N.DIAO)) { addItem(id, 1); log(`${f.n}一頭扎進水裡，又叼上一條${ITEMS[id].n}。`, 'good'); } return r; }; }
const xmWater = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (inb(x + i, y + j) && elWater(K(x + i, y + j))) return true; return false; };
{ const M0 = SHL_TIME.stealthMult; SHL_TIME.stealthMult = function () { const v = M0.apply(this, arguments); return S && S.pw && pwHas('xm_an') && outdoors() && xmWater(P.x, P.y) ? v * pwMul('xm_an', XM_N.AN) : v; }; }
{ const G0 = gatherGrade; gatherGrade = function () { const g = G0.apply(this, arguments); return g === 'white' && pwHas('xm_qiao') && pwRnd() < pwAmt('xm_qiao', XM_N.QIAO) ? 'blue' : g; }; }
{ const G0 = gatherFat; gatherFat = function () { const v = G0.apply(this, arguments); return pwHas('xm_qing') ? v * pwMul('xm_qing', XM_N.QING) : v; }; }
{ const G0 = gatherYield; gatherYield = function (d) { const r = G0.apply(this, arguments); if (d.kind === 'herb' && pwHas('xm_pao') && pwRnd() < pwAmt('xm_pao', XM_N.PAO)) { addItem('radish', 1); log(`${pwCur().n}在旁邊刨出一根${ITEMS.radish.n}。`, 'good'); } return r; }; }
{ const W0 = wxPace; wxPace = function () {
  let v = W0.apply(this, arguments); if (!S || !S.pw || !outdoors() || inTown(P.x, P.y)) return v;
  if ((GPACE[GR[K(P.x, P.y)]] || 1) < 1 && pwHas('xm_shui')) v = Math.min(1, v * pwMul('xm_shui', XM_N.SHUI));
  return pwHas('xm_feng') ? v * pwMul('xm_feng', XM_N.FENG) : v;
}; }
{ const E0 = elOn; elOn = function (e, st, by, o) { return e === P && st === 'wet' && o && o.rain && pwHas('xm_you') ? '' : E0.apply(this, arguments); }; }
{ const H0 = hurtMult; hurtMult = function () { const v = H0.apply(this, arguments); return pwHas('xm_wen') ? v * pwMul('xm_wen', XM_N.WEN) : v; }; }
{ const C0 = carryCap; carryCap = function () { const v = C0.apply(this, arguments); return pwHas('xm_tuo') ? v + Math.round(pwAmt('xm_tuo', XM_N.TUO)) : v; }; }
{ const R0 = rest; rest = function () {
  const t0 = S.t, r = R0.apply(this, arguments); if (S.over || S.t - t0 < 60) return r; const a = pwHas('xm_zhu'), b = pwHas('xm_yang') && P.sat > 0; if (!a && !b) return r;
  if (a) P.fat = Math.max(0, P.fat - Math.round(pwAmt('xm_zhu', XM_N.ZHU))); if (b) P.hp = Math.min(maxHp(), P.hp + Math.round(pwAmt('xm_yang', XM_N.YANG)));
  UI.refresh(); return r;
}; }
{ const T0 = talkLine; talkLine = function (e) { const a = e && e.talkDay, r = T0.apply(this, arguments); if (e && e.talkDay !== a && pwHas('xm_tao') && e.aff < REL.SRC.meet[1]) e.aff = Math.min(REL.SRC.meet[1], e.aff + Math.round(pwAmt('xm_tao', XM_N.TAO))); return r; }; }
// 巡天沒有數字可加：級數換成嚇跑的早點回來
{ const Z0 = zqScare; zqScare = function (e) { const was = e.fl, r = Z0.apply(this, arguments), n = pwLv('sy_xt'), cd = zqS().cd; if (!was && n && cd[e.zq] > S.t) cd[e.zq] = Math.round(S.t + (cd[e.zq] - S.t) * (1 - 0.1 * n)); return r; }; }
// 破霧：接 8E 的 xeSight()（看得清楚幾格，沒霧是 Infinity）；那支檔可能比這支晚載入，等都載完再包，沒有就不接
document.addEventListener('DOMContentLoaded', () => { if (typeof xeSight !== 'function') return; const X0 = xeSight; xeSight = function () { const v = X0.apply(this, arguments); return S && pwHas('xm_wu') ? v + Math.round(pwAmt('xm_wu', XM_N.WU)) : v; }; });

/* ---------- 窩、食盆（家具）、銅鈴項圈（貓狗攤買） ---------- */
Object.assign(O, { HM_XM_WO: 8480, HM_XM_PEN: 8481 });
homeFurn({ id: 'xm_wo', n: '寵物窩', o: O.HM_XM_WO, price: 60, comfort: 2, cat: 'decor', where: 'any', t: '藤編的軟窩；留在家的寵物年資長得快一點' });
homeFurn({ id: 'xm_pen', n: '食盆', o: O.HM_XM_PEN, price: 30, comfort: 1, cat: 'decor', where: 'any', t: '添得滿滿的；留在家的寵物每天親密多一點' });
Object.assign(ITEMS, { xm_quan: { n: '銅鈴項圈', t: 'goods', v: 24, w: 0, ic: 'xm_quan', desc: '給寵物戴的紅繩銅鈴。對著牠按 F 戴上，以後每天摸牠，親密多 1。' } });
const xmBuyHTML = () => optHTML({ act: 'xm_buy', label: '買銅鈴項圈', extra: P.gold < XM_N.QUAN ? '銀兩不夠' : `${XM_N.QUAN} 兩`, dis: P.gold < XM_N.QUAN });
function xmBuy() { if (P.gold < XM_N.QUAN) return; P.gold -= XM_N.QUAN; addItem('xm_quan', 1); log(`你花 ${XM_N.QUAN} 兩買了一個${ITEMS.xm_quan.n}。對著寵物按 F 給牠戴上。`, 'good'); UI.refresh(); }

ddDef('HM_XM_WO', (g) => {
  ccSh(g, 1, 14, 14);
  ccL(g, (q) => { ddBall(q, 8, 9.5, 7, 5.5, DDT.sk); ddBall(q, 8, 8, 5.4, 3.4, DDT.pk); R(q, DDT.pk[1], 4, 6, 8, 1); R(q, DDT.pk[4], 5, 8, 3, 1); for (const x of [2, 5, 8, 11]) { R(q, DDT.sk[1], x, 12, 1, 2); R(q, DDT.sk[4], x + 1, 12, 1, 1); } });
});
ddDef('HM_XM_PEN', (g) => {
  ccSh(g, 2, 14, 12);
  ccL(g, (q) => { ddBox(q, 2, 9, 12, 5, DDT.bl, 1); ddBall(q, 8, 8.5, 5, 3, DDT.og); R(q, DDT.og[4], 6, 6, 2, 1); R(q, DDT.og[1], 9, 8, 1, 1); R(q, DDT.og[1], 5, 8, 1, 1); R(q, DDT.bl[4], 2, 9, 12, 1); R(q, '#fffdf6', 7, 11, 2, 1); R(q, '#fffdf6', 6, 12, 4, 1); });
});
{ const B0 = buildObjSprites; buildObjSprites = function () { B0.apply(this, arguments); defObj(O.HM_XM_WO, 16, 16, 1, 1, DDD.HM_XM_WO); defObj(O.HM_XM_PEN, 16, 16, 1, 1, DDD.HM_XM_PEN); }; }
{ let c = null; const f = (p) => p.tube([[2.5, 5], [3, 9.5], [8, 11.5], [13, 9.5], [13.5, 5], [8, 3], [2.5, 5]], 1.5, '#d8402e').o().e(8, 12, 3, 3, '#f0b838').d('#5a3410', '7,12x2 8,13').d('#fff4c8', '6,10').o();
  ICON_FIX.xm_quan = EA_FIX.xm_quan = () => c || (c = f(new eaPen()).cv()); }

/* ---------- 圖示：詞綴與吩咐（wbDraw 12×12，跟 icons_cute3.js 的 EC_PW 同一條路） ---------- */
const XM_IC = {
  pwa_xm_yin(d) { d.A(3, 3, 2.4, -180, 0, 1.2, 'L'); d.line(5, 3, 5, 6, 'L1'); d.E(6.5, 8, 3.6, 2.4, 'B'); d.P([[9, 8], [12, 5.6], [12, 11]], 'B'); d.px(4, 7, 'Z0'); },
  pwa_xm_ying(d) { d.E(5.5, 6, 5.2, 4.6, 'C'); d.E(5, 6, 2.6, 1.4, 'B0'); d.P([[7, 6.4], [9.6, 4.6], [9.6, 8.4]], 'B0'); d.px(3, 3, 'C3'); },
  pwa_xm_diao(d) { d.E(4, 3.4, 3.2, 2, 'B'); d.P([[7, 3.4], [9.6, 1], [9.6, 6]], 'B'); d.E(6, 8.6, 3.6, 2, 'O'); d.P([[9, 8.6], [12, 6.4], [12, 11]], 'O'); d.px(2, 3, 'Z0'); d.px(4, 8, 'Z0'); },
  pwa_xm_an(d) { for (const x of [2, 5, 9]) { d.line(x, 7, x, 1, 'G1'); d.px(x + 1, 3, 'G2'); d.B(x, 0, 2, 3, 'K', 0); } d.B(0, 8, 12, 4, 'B', 0); d.line(1, 9, 4, 9, 'C2'); d.line(7, 10, 10, 10, 'C2'); },
  pwa_xm_zhai(d) { d.B(5, 6, 3, 6, 'W', 0); d.E(5.5, 4, 5.2, 3.6, 'G'); for (const [x, y] of [[3, 4], [8, 3], [6, 6]]) d.E(x, y, .9, .9, 'R'); },
  pwa_xm_qiao(d) { d.B(2, 5, 7, 6, 'K', 1); for (const x of [2, 4, 6]) d.B(x, 2, 2, 4, 'K', 0); d.B(8, 6, 3, 2, 'K', 0); d.star(9, 2, 'Y3'); },
  pwa_xm_qing(d) { d.B(1, 5, 10, 6, 'K', 1); d.line(1, 7, 10, 7, 'K0'); d.A(5.5, 5, 3.6, 180, 360, 1.4, 'W'); d.E(3.4, 4, 1.6, 1.4, 'G!'); d.E(7.6, 4, 1.6, 1.4, 'R!'); },
  pwa_xm_lu(d) { d.leaf(5, 8, 1, 'G'); d.leaf(5, 6, -1, 'G'); d.line(5, 11, 5, 4, 'G0'); d.E(5.5, 2.4, 1.8, 1.8, 'Y'); },
  pwa_xm_wu(d) { d.E(4, 5, 3.6, 2.6, 'F'); d.E(8, 6, 3.4, 2.4, 'F'); d.B(1, 9, 5, 2, 'L', 0); d.B(7, 9, 4, 2, 'L', 0); d.P([[5, 0], [8, 0], [6.4, 11.6]], 'Y!'); },
  pwa_xm_jing(d) { d.P([[1, 0], [4.4, 2], [4.4, 8], [2, 8]], 'F'); d.P([[8, 2], [11, 0], [10, 8], [7, 8]], 'F'); d.rect(2, 2, 1, 4, 'E1'); d.rect(9, 2, 1, 4, 'E1'); d.rect(5, 2, 2, 5, 'R1'); d.rect(5, 9, 2, 2, 'R1'); },
  pwa_xm_li(d) { d.P([[0, 4], [5, 1], [5, 10], [0, 7]], 'Y'); for (const r of [3, 6]) d.A(4.5, 5.5, r, -45, 45, 1.2, 'O'); },
  pwa_xm_feng(d) { for (const [y, w] of [[2, 8], [5.5, 10], [9, 6]]) { d.S(1, y, w - 1, y, 1.4, 'C'); d.A(w - 1, y - 1.4, 1.5, -120, 90, 1, 'C'); } },
  pwa_xm_dan(d) { d.E(5.5, 5, 3.6, 4.4, 'F'); d.E(5.5, 9.6, 5, 1.8, 'K!'); d.px(4, 3, 'F3'); },
  pwa_xm_you(d) { d.P([[1, 11], [3, 3], [9, 0], [10, 4], [6, 9]], 'F'); d.line(1, 11, 8, 2, 'L0'); d.drop(9.4, 9.4, 1.4, 'B'); },
  pwa_xm_shui(d) { d.E(6, 4.6, 3.6, 2.4, 'F'); d.E(3, 2.6, 1.8, 1.8, 'F'); d.B(0, 3, 2, 1, 'O', 0); d.px(3, 2, 'Z0'); d.B(0, 7, 12, 4, 'B', 0); d.line(1, 8, 3, 8, 'C2'); d.line(6, 9, 9, 9, 'C2'); },
  pwa_xm_pao(d) { d.P([[3, 4], [9, 4], [6, 12]], 'F'); d.E(5.5, 5, 3.2, 2, 'F'); d.S(5.5, 3, 3, 0, 1.4, 'G'); d.S(5.5, 3, 8, 0, 1.4, 'G'); d.line(4, 7, 6, 7, 'L1'); },
  pwa_xm_tao(d) { d.E(5.5, 5.5, 5, 5, 'Y'); d.px(3, 4, 'Z0'); d.px(8, 4, 'Z0'); d.line(4, 7, 7, 7, 'Z0'); d.px(3, 6, 'E1'); d.px(8, 6, 'E1'); },
  pwa_xm_zhu(d) { for (const x of [2, 7]) { d.B(x, 0, 3, 12, 'G', 0); d.rect(x, 4, 3, 1, 'G0'); d.rect(x, 8, 3, 1, 'G0'); } d.E(10.4, 3, 1.4, .8, 'G'); },
  pwa_xm_wen(d) { d.E(5.5, 6.4, 5.2, 4.4, 'G'); d.P([[4, 4], [8, 4], [9, 7], [6, 9.6], [3, 7]], 'K!'); d.B(0, 9, 12, 2, 'F', 0); },
  pwa_xm_yang(d) { d.heart(5.5, 6, 'R'); d.px(3, 4, 'R3'); d.rect(5, 5, 2, 4, 'F3'); d.rect(4, 6, 4, 2, 'F3'); },
  pwa_xm_tuo(d) { d.B(3, 0, 6, 5, 'W', 1); d.rect(5, 0, 2, 5, 'R1'); d.E(5.5, 7.6, 5, 3, 'G'); d.B(1, 10, 3, 2, 'K', 0); d.B(8, 10, 3, 2, 'K', 0); },
  xmi_cmd(d) { d.P([[0, 4], [6, 1], [6, 10], [0, 7]], 'O'); d.B(6, 0, 2, 11, 'R', 0); for (const y of [2, 5, 8]) d.rect(9, y, 3, 1, 'Y2'); },
  xmi_up(d) { d.P([[6, 0], [11.6, 6], [8, 6], [8, 11.6], [4, 11.6], [4, 6], [0.4, 6]], 'Y'); },
  xmi_wait(d) { d.E(5.5, 8, 4.6, 3, 'K'); for (const [x, y] of [[1, 3], [4, 1], [7, 1], [10, 3]]) d.E(x, y, 1, 1.2, 'K'); },
  xmi_pick(d) { d.S(3, 8, 8, 3, 2, 'F'); for (const [x, y] of [[2, 7], [4, 9.4], [7, 1.6], [9.4, 3.6]]) d.E(x, y, 1.4, 1.4, 'F'); },
  xmi_scare(d) { d.P([[6, 0], [7.6, 3], [11, 1.6], [10, 5], [12, 7], [9, 8], [9, 11.6], [6, 9.6], [3, 11.6], [3, 8], [0, 7], [2, 5], [1, 1.6], [4.4, 3]], 'R'); d.rect(5, 3, 2, 4, 'F3'); d.rect(5, 8, 2, 1, 'F3'); },
  xmi_find(d) { d.S(7.6, 7.6, 10.6, 10.6, 2, 'W'); d.E(4.6, 4.6, 4.2, 4.2, 'L'); d.E(4.6, 4.6, 2.6, 2.6, 'C!'); d.px(3, 3, 'C3'); }
};
// PW_ICONS 只為了讓 SHL_ICONS.has 認得，畫的是 EC_PW
for (const id in XM_IC) { EC_PW[id] = XM_IC[id]; PW_ICONS[id] = PW_ICONS.pwa_jian; }

document.head.insertAdjacentHTML('beforeend', `<style>
.sywild { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; } .sywild .sywcard { gap: 1px; padding: 4px 2px; min-width: 0; } .sywild .pwface { width: 32px; height: 32px; } .sywild .sywc { white-space: normal; gap: 2px; line-height: 1.25; }
.xmyr { display: flex; align-items: center; gap: 4px; } .xmyr small { color: var(--muted); } .xmyr b { color: #f2d27a; }
.xmyr i { width: 9px; height: 9px; border-radius: 50%; border: 1px solid #5a6b75; } .xmyr i.on { background: #f2b441; border-color: #f2b441; }
</style>`);
