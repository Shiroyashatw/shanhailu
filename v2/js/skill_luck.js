'use strict';
/* V2-WD 奇遇：五十九條隱藏本事「怎麼碰上」。效果與登記（skDef 的 lv、luck.n）在各熟練的工作項；這裡只管在對的地方叫 skLuck(id)。
 * 一律走 skLuck：次數、門檻都讀 SKT（沒登記的照樣記次數，skill.js）。熟練不夠先記著，升到門檻那一刻領悟（skLvUp）；讀檔時補一次（skFix）。
 *   累積型（_h1）：包住來源的函式（strike、foeAct、craftMake…）或掛 KILL_HOOKS／SKIN_HOOKS／DEED_HOOKS；要記狀態的放 P.skq（舊檔沒有就補預設）。
 *   遭遇型（_h2 event）：每步（mapTick）看各事件檔的狀態，事件檔一行不改；沒有的動作（退水的坑、施粥棚多架的鍋）各做一件物件、一種互動、一句話。
 *   探索型（_h2 find）：悟處。物件 1440–1479（art_luck.js），換圖、每步時擺上去（不動 map_*.js 的佈局）；地城兩處是牆面上的圖（牆還是牆）。
 *     不發光、不上小地圖；三格內（探幽、追蹤、鑑物任一 40 起六格）變體 1 有一點不同。撞上去細看 20 分：懂了就領悟，不夠就記進見聞錄「看不透的地方」，
 *     寫差幾級；熟練到了當場領悟，不必再跑一趟。限時的：瘴裡的花只在起瘴的日子、雷打木在雷雨後一兩天（每次換一棵樹）、裂口要從入夜守到天亮。
 *   模糊的傳言：WD_LINES（id → 兩三句），打聽、圍爐、洗衣埠、說書偶爾冒一句，聽到就 skHeard(id)。
 * 存檔：P.skq = { once 去重的鍵, fight 第幾場, dodge [場, 連閃], rt 撤退, jd [日, 圖], nong 收過的季, nd 枯死的畦數, ice 冰釣時刻, rock 落石時刻, curse 發作時刻,
 *   lad 掌杓次數, pg 餵藥人數, brew 疫裡自煉的時刻, king 剝了獸王的皮, kw [波, 殺數], silt 淤田, seen 悟處見過的 { id: [圖, 地點] }, tdn 守火盆那夜, pud 撿魚那天, ladd 掌杓那天 }。
 * 測試鉤：window.WD_FORCE = { fog, storm（雷雨後第幾天）, hear: 1 傳言必冒 }。 */

// 規格表（SPEC-V2-SKILL 7.1–7.6）：[熟練, 門檻, 型]。只在 SKT 還沒登記時拿來寫「差幾級」；次數一律讀 SKT
const WD_SPEC = {
  dao_h1: ['dao', 70], qiang_h1: ['qiang', 70], fu_h1: ['fu', 70], gong_h1: ['gong', 60], quan_h1: ['quan', 70], dun_h1: ['dun', 60], shan_h1: ['shan', 60],
  cai_h1: ['cai', 60], kuang_h1: ['kuang', 60], zong_h1: ['zong', 60], bo_h1: ['bo', 60], ying_h1: ['ying', 60], tanyou_h1: ['tanyou', 60], diao_h1: ['diao', 60],
  nong_h1: ['nong', 60], yao_h1: ['yao', 60], peng_h1: ['peng', 50], jian_h1: ['jian', 60], duan_h1: ['duan', 70], zhifu_h1: ['zhifu', 60], zhipi_h1: ['zhipi', 60],
  jiao_h1: ['jiao', 60], fuz_h1: ['fuz', 60], yi_h1: ['yi', 60], tan_h1: ['tan', 60], shuo_h1: ['shuo', 60], tou_h1: ['tou', 60], zhufa_h1: ['zhufa', 60], zhoufa_h1: ['zhoufa', 60],
  dao_h2: ['dao', 50, 'find'], qiang_h2: ['qiang', 50, 'event'], fu_h2: ['fu', 45, 'find'], gong_h2: ['gong', 50, 'find'], quan_h2: ['quan', 40, 'event'], dun_h2: ['dun', 40, 'event'],
  shan_h2: ['shan', 45, 'event'], qing_h2: ['qing', 50, 'find'], zhong_h2: ['zhong', 50, 'event'], cai_h2: ['cai', 50, 'find'], kuang_h2: ['kuang', 45, 'event'], zong_h2: ['zong', 50, 'event'],
  bo_h2: ['bo', 45, 'event'], ying_h2: ['ying', 40, 'event'], tanyou_h2: ['tanyou', 45, 'find'], diao_h2: ['diao', 40, 'event'], nong_h2: ['nong', 40, 'event'], yao_h2: ['yao', 45, 'event'],
  peng_h2: ['peng', 35, 'event'], jian_h2: ['jian', 45, 'find'], duan_h2: ['duan', 50, 'event'], zhifu_h2: ['zhifu', 45, 'find'], zhipi_h2: ['zhipi', 50, 'event'], jiao_h2: ['jiao', 45, 'event'],
  fuz_h2: ['fuz', 40, 'event'], yi_h2: ['yi', 40, 'event'], tan_h2: ['tan', 45, 'event'], shuo_h2: ['shuo', 45, 'event'], tou_h2: ['tou', 45, 'event'], zhufa_h2: ['zhufa', 50, 'event'], zhoufa_h2: ['zhoufa', 50, 'find'] };
const wdProf = (id) => (SKT[id] || {}).prof || WD_SPEC[id][0];
const wdNeed = (id) => (SKT[id] ? SKT[id].lv : WD_SPEC[id][1]) - profLv(wdProf(id));
const wdF = () => window.WD_FORCE || {};

/* ---------- 狀態 ---------- */
const WD_Q0 = () => ({ once: {}, fight: 0, dodge: [0, 0], rt: null, jd: [0, []], nong: [], nd: 0, ice: -1e9, rock: 0, curse: 0, lad: 0, pg: 0, brew: -1e9, king: 0, kw: ['', 0], silt: {}, seen: {}, tdn: 0, pud: 0, ladd: 0 });
function wdQ() { const q = P.skq || (P.skq = {}), d = WD_Q0(); for (const k in d) if (q[k] === undefined) q[k] = d[k]; return q; }
// 碰上一次：學會了就不再記；key 給了就去重（同一隻鳥、同一塊碑不算兩次）
function wdHit(id, key, n) {
  if (hasSk(id)) return false;
  if (key !== undefined) { const o = wdQ().once, a = o[id] || (o[id] = []); if (a.includes(key)) return false; a.push(key); }
  return skLuck(id, n);
}
{ const F0 = skFix; skFix = function () { F0.apply(this, arguments); wdQ();
  for (const D of Object.values(SKT)) if (D.luck && !hasSk(D.id) && ((P.skp || {})[D.id] || 0) >= D.luck.n && profLv(D.prof) >= D.lv) learnSk(D.id, 'luck');   // 次數早夠、熟練也到了（合併前記的）
  WD_PUT_RESET(); wdSync(); }; }

/* ---------- 累積型（_h1） ---------- */
const WD_HUMAN = (e) => e.k === 'npc' || (e.k === 'mon' && FOE[e.mon] && !FOE[e.mon].beast && !/corpse|serpent|wraith|soldier_dead|rooster|golem|tomblord|xiao|puppet/.test(e.mon));
const WD_KO = new WeakSet();
// 刀劍：〈奪命〉收掉流血的；斧錘：一下打掉半條以上的命
{ const S0 = strike; strike = function (e, o) {
  const bl = e.bleed > 0, d = S0(e, o);
  if (bl && e.hp <= 0 && o && o.label === TECH.t_execute.name) wdHit('dao_h1');
  if (d && weaponType() === 'fu' && d >= e.mhp / 2) wdHit('fu_h1');
  return d;
}; }
// 拳腳：空手打倒拿兵器的人
{ const H0 = hitOn; hitOn = function (e, o) {
  const armed = WD_HUMAN(e) && (e.k === 'mon' || (DEF[e.def] && (DEF[e.def].guard || DEF[e.def].brave))), d = H0(e, o);
  if (armed && weaponType() === 'quan' && (e.dead || e.down || e.hp <= 0) && !WD_KO.has(e)) { WD_KO.add(e); wdHit('quan_h1'); }
  return d;
}; }
// 開打：第幾場（閃躲連閃用）；撤退後一小時內回頭打同一群（長兵回馬槍）
{ const F0 = fightOpen; fightOpen = function (e, byYou) { const q = wdQ(); q.fight++; q.dodge = [q.fight, 0];
  if (q.rt && q.rt.lair === e.lair && q.rt.m === mapId() && S.t - q.rt.t <= 60) q.rt.back = 1;
  return F0.apply(this, arguments); }; }
{ const M0 = monTurn; monTurn = function (e) {
  const was = e.aw && !e.ret; M0(e);
  if (was && e.ret && !e.aw && !P._away && !S.over && e.lair !== undefined) wdQ().rt = { lair: e.lair, m: mapId(), t: S.t };
}; }
KILL_HOOKS.push((e) => {
  const q = wdQ();
  if (q.rt && q.rt.back && e.lair === q.rt.lair && mapId() === q.rt.m && weaponType() === 'qiang' && !S.ents.some(o => o !== e && !o.dead && o.k === 'mon' && o.lair === e.lair && o.aw)) { q.rt = null; wdHit('qiang_h1'); }
  if (e.k === 'mon' && (e.core || (S.npc && (S.npc.fx || []).some(f => f.k === 'beast' && f.id === e.id)))) wdHit('tan_h1', 'b' + e.id);   // 照傳聞找到的獸
  if (outdoors() && typeof mistPhase === 'function' && mistPhase() === 'strike') wdHit('shan_h2');   // 紅霧裡打贏
  if (typeof kngWaveOn === 'function' && kngWaveOn() && e.k === 'mon' && FOE[e.mon].beast && onWild() && weaponType() === 'qiang') {
    const ev = kngEv(), w = ev.born + ':' + ev.d.wave; if (q.kw[0] !== w) q.kw = [w, 0];
    if (++q.kw[1] >= 3) wdHit('qiang_h2', w);
  }
});
// 盾防：舉盾硬吃首領的重擊；閃躲：一場裡連閃三下
{ const A0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e), boss = !!(e.boss || FOE[e.mon].boss), hp0 = P.hp, l0 = S.log[S.log.length - 1], r = A0(e), l1 = S.log[S.log.length - 1], q = wdQ();
  if (!r || l1 === l0) return r;
  if (/^你閃過了/.test(l1.t)) { if (q.dodge[0] !== q.fight) q.dodge = [q.fight, 0]; if (++q.dodge[1] === 3) wdHit('shan_h1', q.fight); }
  else if (P.hp < hp0) { q.dodge[1] = 0; if (k === 'heavy' && boss && P.defend && hasShield() && P.hp > 0) wdHit('dun_h1'); }
  return r;
}; }
// 弓弩：射水鳥（一次射中一群算一次）
{ const B0 = s3Shoot; s3Shoot = function (k, go) { const n0 = go ? countItem('s3_bird') : 0, r = B0.apply(this, arguments); if (go && countItem('s3_bird') > n0) wdHit('gong_h1'); return r; }; }
// 採藥：嚐過的草（一種算一次）
{ const T0 = craftTaste; craftTaste = function (id) { const r = T0(id); if (r && !S.over) wdHit('cai_h1', id); return r; }; }
// 挖礦：挖到玄石
{ const G0 = gatherYield; gatherYield = function (d) { const n = G0(d); if (d.item === 'ore_xs') wdHit('kuang_h1'); return n; }; }
// 剝皮：剝過幾種野獸；圍獵那天剝了最大的那頭；剝了獸王的皮（製皮的王皮）
SKIN_HOOKS.push((e) => {
  const E = FOE[e.mon] || {}; wdHit('bo_h1', e.mon);
  if (typeof flIs === 'function' && flIs('weilie') && onWild() && (isBigBeast(e) || E.rare || E.boss || e.core)) wdHit('bo_h2');
  if (E.boss || e.boss) wdQ().king = 1;
});
// 野營：暴雪夜在外頭睡過；春汛的夜裡在灰窯原露宿
{ const C0 = campSleep; campSleep = function () {
  const t0 = S.t, bz = typeof bzPh === 'function' && bzPh() === 'strike', fl = typeof floEv === 'function' && !!floEv() && onWild(), r = C0.apply(this, arguments);
  if (!S.over && S.t - t0 >= 240 && outdoors()) { if (bz || bzPh() === 'strike') wdHit('ying_h1', day()); if (fl && (isNight() || hour() < 8)) wdHit('ying_h2'); }
  return r;
}; }
// 探幽：三處地城走到最底層；腳力：一天走三張圖；雪線：暴雪裡走圖（不騎）
const WD_DEEP = () => { const o = {}; for (const id in MAPS) { const m = /^([a-z]+)(\d+)$/.exec(id); if (m && !MAPS[id].out) o[m[1]] = Math.max(o[m[1]] || 0, +m[2]); } return o; };
{ const G0 = gotoMap; gotoMap = function (id, x, y) {
  const r = G0.apply(this, arguments), q = wdQ(), m = /^([a-z]+)(\d+)$/.exec(id);
  if (m && !MAPS[id].out && WD_DEEP()[m[1]] === +m[2]) wdHit('tanyou_h1', m[1]);
  if (MAPS[id].out) { if (q.jd[0] !== day()) q.jd = [day(), []]; if (!q.jd[1].includes(id)) { q.jd[1].push(id); if (q.jd[1].length === 3) wdHit('jiao_h1', day()); } }
  wdSync(); return r;
}; }
{ const E0 = exitGo; exitGo = function (e) {
  const bz = typeof bzPh === 'function' && bzPh() === 'strike' && !(typeof mountRiding === 'function' && mountRiding()), r = E0.apply(this, arguments);
  if (bz && mapId() === e.to && !S.over) wdHit('jiao_h2');
  return r;
}; }
// 釣魚：暴雪後的厚冰上釣起肥鯉
{ const I0 = seIceFish; seIceFish = function (k, go) { if (go) wdQ().ice = S.t; return I0.apply(this, arguments); }; }
{ const L0 = fishLand; fishLand = function (id, sp) { const r = L0.apply(this, arguments); if (id === 'fish_carp' && S.t - wdQ().ice <= 90 && seThick()) wdHit('diao_h1'); return r; }; }
// 跑條的事：收尾那一刻再看（actRing 在 ACT_FAST 是同步的，平常是之後才跑）
function wdRing(run, done) {
  const A0 = actRing;
  actRing = function (m, l, cb, o) { return A0.call(this, m, l, function () { const r = cb.apply(this, arguments); done(); return r; }, o); };
  try { return run(); } finally { actRing = A0; }
}
// 農事：四季都有收成、中間沒有一畦枯死；淤田清了再收一季
const wdPlotK = (p) => p.m + ':' + p.x + ',' + p.y;
{ const H0 = fmHarvest; fmHarvest = function (p) {
  const crop = p.crop, k = wdPlotK(p);
  return wdRing(() => H0(p), () => {
    if (p.crop === crop && p.st !== 'grow') return;   // 沒收成（被打斷）
    const q = wdQ(), s = fmSid(S.t) % 4; if (!q.nong.includes(s)) q.nong.push(s);
    if (q.nong.length >= 4) { q.nong = []; wdHit('nong_h1'); }
    if (q.silt[k] === 2) { delete q.silt[k]; wdHit('nong_h2'); }
  });
}; }
// 煉藥：自己配出方子；烹食：煮過的肉魚種數；打造：打出稀有以上；製符：三種符都畫過；製皮：整張獸皮做東西、獸王的皮；疫裡自己煉的藥
const WD_MEAT = ['meat', 'beast_meat', 'river_fish', 'fish_small', 'fish_carp', 'fish_eel', 'fish_silver', 'fish_red', 's3_snake_meat', 's3_bird'];
{ const M0 = craftMake; craftMake = function (c) {
  let pl = null; try { pl = craftPlan(c); } catch (e) { pl = null; }
  const sk = c.sk, ins = Object.keys(inputIds(c.input)), got = [], A0 = addItem;
  addItem = function (id, n, st, q) { got.push([id, q]); return A0.apply(this, arguments); };
  let r; try { r = M0(c); } finally { addItem = A0; }
  if (!pl || pl.why.length || S.over || !got.length) return r;
  const q = wdQ();
  if (sk === 'yao' && pl.learn) wdHit('yao_h1', pl.learn.id);
  if (sk === 'yao' && typeof pgEv === 'function' && pgEv()) q.brew = S.t;
  if (sk === 'peng') for (const id of ins) if (WD_MEAT.includes(id)) wdHit('peng_h1', id);
  if (sk === 'duan' && got.some(([, g]) => g === 'rare' || g === 'legend')) wdHit('duan_h1');
  if (sk === 'fu' && pl.R && r) wdHit('zhifu_h1', pl.R.id);
  if (sk === 'pi' && ins.includes('hide_fine')) wdHit('zhipi_h1');
  if (sk === 'pi' && q.king && (ins.includes('hide_fine') || ins.includes('beast_hide'))) { q.king = 0; wdHit('zhipi_h2'); }
  return r;
}; }
// 鑑物：自己鑑出來的
{ const S0 = selfIdent; selfIdent = function (idx) { const it = P.inv[idx]; return wdRing(() => S0(idx), () => { if (it && !it.u) wdHit('jian_h1'); }); }; }
// 負重：蹣跚著走
{ const J0 = jiaoStep; jiaoStep = function () { const r = J0.apply(this, arguments); if (loadTier() === 3) wdHit('fuz_h1'); return r; }; }
// 議價：漲價的日子（囤冬、旱、疫）賣出去的銀子；開秤那天的頭一筆
const wdDear = () => (typeof s3HoardOn === 'function' && s3HoardOn()) || (typeof droDry === 'function' && droDry()) || (typeof pgEv === 'function' && !!pgEv());
const wdKaicheng = () => mapId() === 'xibei' && typeof flOn === 'function' && flOn('kaicheng') && S.t % 1440 < FLX.kaicheng.hours[0] + 60;
{ const S0 = sell; sell = function () { const g0 = P.gold, r = S0.apply(this, arguments); if (P.gold > g0) { if (wdDear()) wdHit('yi_h1', undefined, P.gold - g0); if (wdKaicheng()) wdHit('yi_h2'); } return r; }; }
{ const B0 = buy; buy = function () { const g0 = P.gold, r = B0.apply(this, arguments); if (P.gold < g0 && wdKaicheng()) wdHit('yi_h2'); return r; }; }
// 說服：勸散打架的（鎮上的對打）
{ const W0 = stWin; stWin = function (e, text) { W0.apply(this, arguments); if (/散了|架開/.test(text || '')) wdHit('shuo_h1'); }; }
// 偷竊：守衛三格內得手
DEED_HOOKS.push((kind, o) => { if (kind === 'steal' && !o.seen && S.ents.some(e => !e.dead && e.k === 'npc' && e.st !== 's' && DEF[e.def] && DEF[e.def].guard && mdist(e, P) <= 3)) wdHit('tou_h1'); });
// 祝法：命不到兩成時唸止血祝
{ const H0 = healFx; healFx = function (sp) { const low = sp === SP.zhixue && P.hp < maxHp() * 0.2; H0.apply(this, arguments); if (low) wdHit('zhufa_h1'); }; }
// 咒法：反噬發作，撐過一個時辰
{ const C0 = curseBurst; curseBurst = function () { C0.apply(this, arguments); wdQ().curse = S.t || 1; }; }
// 挖礦：落石（坑道、地城的落石陷阱），撐過半個時辰；盾防：換防、獸潮時守滿一夜
{ const T0 = trapSpring; trapSpring = function (kind) { const r = T0.apply(this, arguments); if (kind === 'rock' && P.hp > 0) wdQ().rock = S.t || 1; return r; }; }
{ const L0 = log; log = function (t, c) { L0(t, c); if (!S || !P || typeof t !== 'string') return;
  if (/^坑道落石/.test(t)) wdQ().rock = S.t || 1;
  if (/^你買了一份/.test(t) && wdKaicheng()) wdHit('yi_h2');   // 開秤的鹽攤（fest_local.js flStallBuy）
  if (/四個時辰守滿了/.test(t) && ((typeof tideOn === 'function' && tideOn()) || (typeof rotaEv === 'function' && rotaEv()))) wdHit('dun_h2');
}; }
// 重甲：前線穿重甲撐過一波
{ const F0 = frontWaveEnd; frontWaveEnd = function () { F0.apply(this, arguments); if ((eqItem('chest') || {}).ac === 'heavy') wdHit('zhong_h2'); }; }
// 煉藥：疫裡自己煉的藥，餵好五個病人
{ const T0 = pgTend; pgTend = function (e) { const ev = pgEv(), c0 = ev && ev.d.cured, r = T0(e), q = wdQ();
  if (r && ev && ev.d.cured > c0 && S.t - q.brew <= 1440 * 10) { if (++q.pg >= 5) wdHit('yao_h2'); }
  return r; }; }
// 探聞：說書整套聽完
{ const T0 = seTale; seTale = function (go) { const r = T0.apply(this, arguments); const l = S.log[S.log.length - 1]; if (go && l && /長板凳上坐下/.test(l.t)) { if (SE_TALE_IDS.tale.every(c => jwCx().includes(c))) wdHit('tan_h2'); wdHear('tale', 1); } return r; }; }
// 烹食：舀粥（鎮西冬天的粥棚、旱疫時官道施粥棚多架的鍋），三回
{ const L0 = s3Ladle; s3Ladle = function (go) { const z0 = s3S().ladle, r = L0.apply(this, arguments); if (go && s3S().ladle !== z0) wdLadle(); return r; }; }
function wdLadle() { const q = wdQ(); if (++q.lad >= 3) wdHit('peng_h2'); }
// 主墓室的槨：每件都看過、一件不拿就關上
{ const C0 = coffinPanel; coffinPanel = function (r, o) {
  C0.apply(this, arguments); if (!o || o.title !== '主室的槨' || !PANEL || !PANEL.on) return;
  const n = (o.items || []).length, saw = new Set(), pk = PANEL.on.pick, cl = PANEL.on.close;
  PANEL.on.pick = function (a) { saw.add(+a); return pk.apply(this, arguments); };
  PANEL.on.close = function () { const ok = n > 0 && !r.rec.took && saw.size >= n; const v = cl.apply(this, arguments); if (ok) wdSaw('jian_h2', r.x, r.y); return v; };
}; }

/* ---------- 每步：事件的狀態、咒與落石撐過了沒、悟處 ---------- */
function wdTick() {
  if (!S || S.over || !P) return;
  const q = wdQ();
  if (q.curse && S.t - q.curse >= 60) { q.curse = 0; wdHit('zhoufa_h1'); }
  if (q.rock && S.t - q.rock >= 30) { q.rock = 0; wdHit('kuang_h2'); }
  // 追蹤：下風處摸到沒察覺的獵物身邊
  const w = typeof wxWind === 'function' ? wxWind() : { level: 0 }, V = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[w.dir];
  if (w.level > 0 && V && outdoors()) for (const e of S.ents) if (e.k === 'mon' && !e.dead && !e.aw && FOE[e.mon].beast && mdist(e, P) === 1 && (P.x - e.x) * -V[0] + (P.y - e.y) * -V[1] > 0) wdHit('zong_h1', e.id);
  // 探聞：傳聞裡的礦脈
  if (onWild() && S.npc) for (const f of S.npc.fx || []) if (f.k === 'vein' && Math.abs(f.x - P.x) <= 3 && Math.abs(f.y - P.y) <= 3) wdHit('tan_h1', 'v' + f.x + ',' + f.y);
  // 事件（各事件檔的狀態，一行不改）
  const kv = typeof kngEv === 'function' && S.evt && kngEv();
  if (kv && kv.d.found && !kv.d.hired && (kv.d.track || []).length >= KNG.TRACK) wdHit('zong_h2');
  if (kv && kv.d.box) wdHit('tou_h2');
  const rv = typeof rotaEv === 'function' && S.evt && rotaEv(); if (rv && rv.d.crate > 0) wdHit('tou_h2');
  const fv = typeof floEv === 'function' && S.evt && floEv(); if (fv && fv.d.bags >= FLO.NEED) wdHit('fuz_h2');
  const dv = typeof feudEv === 'function' && S.evt && feudEv(); if (dv && dv.d.truce) wdHit('shuo_h2');
  const pit = S.eb && S.eb.pit && S.eb.pit.me; if (pit && pit.streak >= 5) wdHit('quan_h2');
  if (S.tourn && (S.tourn.mh || []).some(h => h[2] === 'forge' && h[3] <= 3)) wdHit('duan_h2');
  // 淤田：有淤泥的記下，清掉了等下一次收成
  if (S.farm) for (const p of S.farm.plots) { const k = wdPlotK(p); if (p.silt) q.silt[k] = 1; else if (q.silt[k] === 1) q.silt[k] = 2; }
  // 枯死了一畦：四季重算
  if (S.farm) { const nd = S.farm.plots.filter(p => p.st === 'dead').length; if (nd > q.nd) q.nong = []; q.nd = nd; }
  wdSync();
}
{ const T0 = mapTick; mapTick = function (o) { T0.apply(this, arguments); wdTick(); }; }

/* ---------- 悟處 ---------- */
// see：看得出的那一點（不夠時寫「…，可是看不出門道——某某還差 n 級」）；look：細看時的兩三句；got：看懂的那一刻
const WD_SPOTS = {
  dao_h2: { o: O.WD_STELE, see: '看得出這塊碑是一刀劈開的', look: '碑上沒有字。從頂上一道縫直到底，兩半各往外歪了一指寬。你伸手摸那道切口：平得像磨過的鏡面，一點崩口都沒有。',
    got: '手指順著刀痕滑下去，你忽然知道那一刀是怎麼起、怎麼落的——不是砍，是讓刀自己走過去。' },
  fu_h2: { wall: 'kiln', see: '看得出這一排錘印是同一個人、同一把錘打的', look: '窯壁最裡頭，一排拳頭大的凹印，深淺一樣、間距一樣，窯磚燒得發亮的那層釉都被震碎了。地上散著幾截燒斷的錘柄。',
    got: '你掄起手上的傢伙，照著那排印子的位置空揮了一遍。第三下，肩膀和腰忽然對上了——原來力是從腳底下來的。' },
  gong_h2: { o: O.WD_ARROW, see: '看得出這支箭是從很遠的地方、頂著風射上來的', look: '烽燧頂上塌下來的這塊夯土裂成三瓣，縫裡斜插著一支舊箭，羽毛爛光了，箭頭鏽成褐色，卻插得紋絲不動。',
    got: '你握住箭桿往外一拔，拔出來了。箭頭偏了半寸——射箭的人算準了風，讓它自己拐進縫裡。你掂了掂，懂了那一偏。' },
  qing_h2: { o: O.WD_SLOUGH, see: '看得出這張蛇蛻是整張蛻下來的，一處都沒破', look: '歪脖子老樹的橫枝上，垂下一條灰白的蛇蛻，比人還長，鱗紋一片片都還在。底下的瘴氣繞著它走。',
    got: '你把蛇蛻取下來，往肩上披了一回。輕得像沒有，瘴氣碰到它就滑開了——身上的皮甲要像這樣穿，貼著、讓著，不跟毒氣硬頂。' },
  cai_h2: { o: O.WD_FLOWER, see: '看得出這株花是在瘴氣最濃的時候才開的', look: '墨綠的死水邊，一叢黑草裡開著一朵白花，花瓣上沾著水珠。四周的瘴氣濃得化不開，它卻開得乾乾淨淨。',
    got: '你蹲下來看它怎麼呼吸：瘴氣一濃，葉子就收；一淡，又張開。你學著那個節奏換了幾口氣，胸口一點都不悶。' },
  tanyou_h2: { wall: 'mural', see: '看得出這面壁畫是從右往左畫的，畫的是一件事的前後', look: '祭窟最底一面牆，顏料大半剝落了。一列跪著的人，頭頂上一道金色的光往下墜；再往左，跪著的人都抬起了頭。',
    got: '你從頭看到尾，又從尾看回頭。看到第三遍，那些跪著的人在指什麼，你看懂了——這窟裡每一處機關，都照著這面牆排。' },
  jian_h2: { see: '看得出槨裡每一件都是照著墓主生前的樣子擺的', look: '你一件一件拿起來看，又一件一件放回原處：銅鏡、玉琀、一柄沒開刃的劍，擺的位置跟墓主生前的起居一模一樣。',
    got: '一件都沒拿。蓋上槨蓋的時候，你忽然明白這些東西的光是從哪裡來的——不在東西上，在擺東西的人心裡。' },
  zhifu_h2: { o: O.WD_CHAR, see: '看得出這棵樹是被雷從頂上劈到腰的，焦木裡還存著一點火氣', look: '雷雨過後，林邊一棵樹從頂上裂到腰，兩半焦黑往外張，劈開的地方露出白木，裂口深處還有一點暗紅。',
    got: '你從裂口裡掰下一截焦木，燙手。紋路裡那道火走過的痕，跟符上的筆路是一個走法——雷落下來的時候不拐彎。' },
  zhoufa_h2: { o: O.WD_RIFT, where: '南荒・酉神裂口邊', see: '看得出裂口裡的紅霧是一陣一陣往上湧的，有它自己的節拍', look: '裂口邊一塊石唇探出去，底下的紅霧一陣一陣往上冒，冒一陣，石縫裡的紅光就亮一下。',
    got: '你在石唇上站了一整夜。紅霧湧上來、退下去，湧上來、退下去；天亮的時候，你的心跳已經跟著它走了。咒也是這樣，借一口，還一口。' } };
// 擺在哪：戶外圖的固定處（就近找一格空地）、換樹的（蛇蛻、雷打木）、限時的
const WD_AT = { dao_h2: ['zhangze', 105, 50], gong_h2: ['wild', 72, 46], qing_h2: ['zhangze', 85, 60, 'tree'], cai_h2: ['zhangze', 28, 70], zhoufa_h2: ['nanhuang', 38, 66] };
const WD_TREES = () => [O.TREE, O.PINE, O.DEADTREE, O.ZZ_DEADTREE];
const WD_PUT = {};   // 這張圖擺上去的：名 → { m, k, o0 }
function WD_PUT_RESET() { for (const n in WD_PUT) delete WD_PUT[n]; }
function wdPut(name, o, find) {
  const r = WD_PUT[name];
  if (r && r.m === CUR_MAP) { if (OB[r.k] === o) return r.k; if (OB[r.k] === r.o0) { OB[r.k] = o; return r.k; } }
  const k = find(); if (k < 0) return -1;
  WD_PUT[name] = { m: CUR_MAP, k, o0: OB[k] }; OB[k] = o; return k;
}
function wdTake(name) { const r = WD_PUT[name]; if (!r) return; if (r.m === CUR_MAP && OB[r.k] !== r.o0 && ODEF[OB[r.k]] && OB[r.k] >= 1440 && OB[r.k] < 1480) { OB[r.k] = r.o0; delete OVAR[r.k]; } delete WD_PUT[name]; }
const wdSpotAt = (x, y) => { const p = ksSpot(x, y); return p ? K(p[0], p[1]) : -1; };
function wdTreeNear(x, y, box) {
  let best = -1, bd = 1e9;
  for (let b = box[1]; b < box[1] + box[3]; b++) for (let a = box[0]; a < box[0] + box[2]; a++) { const k = K(a, b); if (!WD_TREES().includes(OB[k]) || !DIRS.some(([dx, dy]) => passable(a + dx, b + dy))) continue; const d = Math.abs(a - x) + Math.abs(b - y); if (d < bd) { bd = d; best = k; } }
  return best;
}
const wdArea = (name) => (AREAS.find(a => a[0] === name) || []).slice(1, 5);
// 起瘴的日子：瘴澤那天有起霧
const wdFog = () => wdF().fog !== undefined ? !!wdF().fog : [8, 12, 16].some(h => /fog/.test(SHL_TIME.weatherHere(S.t - S.t % 1440 + h * 60, 'zhangze')));
// 雷雨後第幾天（1、2 天內有雷打木）
const wdStorm = () => wdF().storm !== undefined ? wdF().storm : SHL_TIME.wxSince('thunder', S.t);
// 退水的坑：春汛退水那幾天，灰窯南邊田邊；施粥棚多架的鍋：旱年、時疫時官道的施粥棚
const wdEbb = () => { const v = typeof floEv === 'function' && S.evt && floEv(); return !!v && floSt(v) === 'ebb'; };
const wdDole = () => (typeof droDry === 'function' && droDry()) || (typeof pgEv === 'function' && !!pgEv());
const wdR = () => Math.max(profLv('tanyou'), profLv('zong'), profLv('jian')) >= 40 ? 6 : 3;
let WD_WALL = null;   // 地城牆面上的悟處：{ m, k, art, id }
function wdSync() {
  if (!S || !P || !S.ents || typeof OB === 'undefined') return;
  if (!OBJSPR[O.WD_STELE]) wdArt();
  const m = CUR_MAP, want = {};
  if (MAPS[m] && MAPS[m].out) {
    for (const id in WD_AT) { const [mm, x, y, t] = WD_AT[id]; if (mm !== m) continue; if (id === 'cai_h2' && !wdFog()) continue;
      want[id] = [WD_SPOTS[id].o, () => t === 'tree' ? wdTreeNear(x, y, wdArea('瘴澤')) : wdSpotAt(x, y)]; }
    const st = wdStorm();
    if (st >= 1 && st <= 2) { const nm = 'zhifu_h2:' + m + ':' + Math.floor(S.t / 1440 - st);   // 這一場雷雨的那棵
      want[nm] = [O.WD_CHAR, () => { const L = []; for (const A of AREAS) for (let y = A[2]; y < A[2] + A[4]; y++) for (let x = A[1]; x < A[1] + A[3]; x++) if (x > 2 && y > 2 && x < MW - 3 && y < MH - 3 && WD_TREES().includes(OB[K(x, y)]) && !inTown(x, y) && DIRS.some(([dx, dy]) => passable(x + dx, y + dy))) L.push(K(x, y));
        return L.length ? L[(h2(Math.floor(S.t / 1440 - st), m.length, 1447) * L.length) | 0] : -1; }]; }   // 野外地點裡的樹，每一場雷雨換一棵
    if (m === 'wild' && wdEbb() && wdQ().pud !== day()) want.pud = [O.WD_PUDDLE, () => wdSpotAt(92, 57)];
    if (m === 'guandao' && wdDole() && wdQ().ladd !== day()) want.ladle = [O.WD_LADLE, () => wdSpotAt(76, 50)];
  }
  for (const n in WD_PUT) if (!want[n] || WD_PUT[n].m !== m) wdTake(n);
  const R = wdR();
  for (const n in want) { const k = wdPut(n, want[n][0], want[n][1]); if (k >= 0) OVAR[k] = Math.max(Math.abs(k % MW - P.x), Math.abs(((k / MW) | 0) - P.y)) <= R ? 1 : 0; }
  if (WD_WALL && WD_WALL.m === m) WD_WALL.v = Math.max(Math.abs(WD_WALL.k % MW - P.x), Math.abs(((WD_WALL.k / MW) | 0) - P.y)) <= R ? 1 : 0;
}
// 地城：最裡面那間（從上樓梯走過去最遠的一格）北邊的牆
function wdWallPick(m, art, id, up) {
  WD_WALL = null; let s = -1; for (let k = 0; k < MW * MH; k++) if (OB[k] === up) { s = k; break; } if (s < 0) return;
  const dist = new Map([[s, 0]]), Q = [s]; let far = -1, fd = -1;
  while (Q.length) { const k = Q.shift(), x = k % MW, y = (k / MW) | 0, d = dist.get(k);
    if (OB[k - MW] === O.DWALL && d > fd && !OB[k]) { fd = d; far = k - MW; }
    for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy, kk = K(a, b); if (!inb(a, b) || dist.has(kk) || OB[kk] === O.DWALL || !passable(a, b)) continue; dist.set(kk, d + 1); Q.push(kk); } }
  if (far >= 0) WD_WALL = { m, k: far, art, id, v: 0 };
}
for (const [m, art, id, up] of [['guyao2', 'kiln', 'fu_h2', O.DSTAIR_UP], ['jiku4', 'mural', 'tanyou_h2', O.JK_UP]]) if (MAPS[m]) { const b0 = MAPS[m].build; MAPS[m].build = function () { const r = b0.apply(this, arguments); CUR_MAP = m; wdWallPick(m, art, id, up); return r; }; }
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) {
  D0.apply(this, arguments);
  if (WD_WALL && k === WD_WALL.k && CUR_MAP === WD_WALL.m && WD_WALL_ART[WD_WALL.art]) vg.drawImage(WD_WALL_ART[WD_WALL.art][WD_WALL.v][((NOW / 500) | 0) % 2], x * 16 - camx, y * 16 - camy);
}; }
const wdSpotOf = (k) => { if (WD_WALL && k === WD_WALL.k && CUR_MAP === WD_WALL.m) return WD_WALL.id; const o = OB[k]; for (const id in WD_SPOTS) if (WD_SPOTS[id].o === o) return id; return null; };
const wdNear = (k) => Math.max(Math.abs(k % MW - P.x), Math.abs(((k / MW) | 0) - P.y)) <= wdR();
const wdH = (act, t, st) => ({ how: '撞上去', act, t: t || '', st: st || '', off: false, need: '' });
{ const H0 = objHint; objHint = function (k) {
  if (WD_WALL && k === WD_WALL.k && CUR_MAP === WD_WALL.m) return wdNear(k) ? wdH('細看', '20 分', '牆上有東西') : H0.apply(this, arguments);
  return H0.apply(this, arguments);
}; }
{ const I0 = interactObj; interactObj = function (x, y) { if (WD_WALL && K(x, y) === WD_WALL.k && CUR_MAP === WD_WALL.m) return wdLook(WD_WALL.id, x, y); return I0.apply(this, arguments); }; }
for (const id of ['dao_h2', 'gong_h2', 'qing_h2', 'cai_h2', 'zhifu_h2']) {
  const o = WD_SPOTS[id].o;
  ODEF[o].hint = (k) => wdNear(k) ? wdH('細看', '20 分') : null;
  ODEF[o].use = (x, y) => wdLook(id, x, y);
}
ODEF[O.WD_RIFT].hint = (k) => wdNear(k) ? wdH('守著看', wdRiftOk() ? '到天亮' : '', wdRiftOk() ? '要從入夜站到天亮，中途倒下就白站' : '天黑以後再來，要站到天亮') : null;
ODEF[O.WD_RIFT].use = (x, y) => {
  if (!wdRiftOk()) { log(WD_SPOTS.zhoufa_h2.look + '白天看，就只是一道冒紅霧的裂口。要看懂，得從入夜守到天亮。'); wdSeen('zhoufa_h2', x, y); return; }
  const mins = ((360 - S.t % 1440) + 1440) % 1440;
  actRing(mins, '守在裂口邊', () => { if (!passTime(mins, {}) || S.over) { if (!S.over) log('你沒能守到天亮。裂口還在，下回入夜再來。', 'bad'); return; } wdSaw('zhoufa_h2', x, y); }, { still: 1 });
};
const wdRiftOk = () => hour() >= 17 || hour() < 2;   // 入夜（17 時）到半夜開始守都算
// 退水的坑：撿魚
ODEF[O.WD_PUDDLE].hint = () => wdH('撿魚', '10 分');
ODEF[O.WD_PUDDLE].use = () => actRing(10, '撿魚', () => { if (!passTime(10, {}) || S.over) return; wdQ().pud = day(); addItem('river_fish', 2);
  log('你挽起褲腳踩進泥坑，兩手一合按住一條翻白肚的魚，又摸出一條。退水留下的坑，魚自己跑不掉。', 'good'); wdHit('diao_h2'); wdSync(); UI.refresh(); }, { still: 1 });
// 施粥棚多架的鍋：掌杓
ODEF[O.WD_LADLE].hint = () => wdH('幫忙掌杓', '1 小時');
ODEF[O.WD_LADLE].use = () => actRing(60, '掌杓', () => { if (!passTime(60, { fat: 3 }) || S.over) return; wdQ().ladd = day();
  log('你接過老漢手裡的大杓，一勺一勺舀給排隊的人，稀的稠的分得勻勻的。老漢在旁邊點頭：「手穩。」', 'good'); wdLadle(); wdSync(); UI.refresh(); }, { still: 1 });
// 紅霧大潮的夜裡，在西門的火盆旁守到天亮（祝法）：火盆還在、上不了牆的那幾夜（天發紅；霧過關時照舊上牆守關）
{ const G0 = ODEF[O.TD_FIRE].go, H0 = ODEF[O.TD_FIRE].hint;
  const night = () => isNight() && tdOn() && wdQ().tdn !== day() + (hour() < 6 ? -1 : 0);
  const stay = () => { const mins = ((360 - S.t % 1440) + 1440) % 1440;
    actRing(mins, '守火盆', () => { if (!passTime(mins, {}) || S.over) { if (!S.over) log('火盆邊沒守到天亮。', 'bad'); return; } wdQ().tdn = day() - 1;
      log('你守著火盆唸了一夜的祝，霧貼著牆頭一陣一陣往上爬，火盆一亮，它就退一步。天邊發白的時候，霧退了。', 'good'); wdHit('zhufa_h2'); }, { still: 1 }); };
  ODEF[O.TD_FIRE].hint = function () { const h = H0.apply(this, arguments); return night() && (!h || (h.off && !h.need)) ? wdH('守著火盆到天亮', '到 06:00', '紅霧大潮的夜裡') : h; };
  ODEF[O.TD_FIRE].go = function () { const h = H0.apply(this, arguments); if (night() && (!h || (h.off && !h.need))) return stay(); return G0.apply(this, arguments); }; }   // 上得了牆就照舊上牆

function wdLook(id, x, y) { actRing(20, '細看', () => { if (!passTime(20, { safe: 1 }) || S.over) { if (!S.over) log('你被打斷了，沒看完。', 'bad'); return; } wdSaw(id, x, y); }, { still: 1 }); }
function wdSeen(id, x, y) { const q = wdQ(), first = !q.seen[id]; q.seen[id] = [mapId(), WD_SPOTS[id].where || regionName(x, y)]; if (!loreAdd('c_wd_luck', '奇遇') && first) log('（記進見聞錄「看不透的地方」）'); }
function wdSaw(id, x, y) {
  const s = WD_SPOTS[id]; log(s.look);
  if (hasSk(id)) { log('這一處你早就看懂了。'); return; }
  const need = wdNeed(id);
  if (need > 0) log(`${s.see}，可是看不出門道——${PROF[wdProf(id)].name}還差 ${need} 級。`, 'sys'); else log(s.got, 'good');
  wdSeen(id, x, y); wdHit(id, 'spot');
}
// 見聞錄：一條，內文照見過的悟處現寫
SHL_LORE.CODEX.c_wd_luck = { cat: '異象', title: '看不透的地方', get text() {
  const q = (typeof P !== 'undefined' && P && P.skq && P.skq.seen) || {}, ids = Object.keys(q);
  if (!ids.length) return '有些地方，看一眼就知道裡頭有門道，只是還看不懂。';
  return '有些地方，看一眼就知道裡頭有門道，只是還看不懂。記下來，等哪天看得懂了：\n' + ids.map(id => { const [m, a] = q[id], s = WD_SPOTS[id], n = wdNeed(id);
    return `・${a || (MAPS[m] || {}).name || ''}：${s.see}。${hasSk(id) ? `後來想通了——〈${SKT[id].n}〉。` : n > 0 ? `${PROF[wdProf(id)].name}還差 ${n} 級。` : '現在該看得懂了。'}`; }).join('\n'); } };

/* ---------- 模糊的傳言：打聽、圍爐、洗衣埠、說書偶爾冒一句 ---------- */
const WD_LINES = {
  dao_h1: ['早年有個使刀的，專挑淌血的收尾，一刀下去從不補第二刀。', '刀快不如刀準。人家說見了血的東西，最後那一下要乾脆。'],
  qiang_h1: ['使槍的老兵說，退一步不丟人，退完了回頭再捅，才叫本事。', '聽說有人被一群狼攆跑了，沒一頓飯工夫又殺回去，一群全撂倒了。'],
  fu_h1: ['劈柴的都知道，一斧子劈不開的，十斧子也是碎的。', '有個掄錘的，一錘把熊的半條命砸沒了。'],
  gong_h1: ['河灘上的水鳥最精，射得中的人，射什麼都中。', '老獵戶說，練弓先練射鳥，鳥飛起來那一下最難。'],
  quan_h1: ['空著兩隻手把拿刀的人撂倒？有，我親眼見過。', '拳頭硬不算什麼，敢迎著刀口上去才算。'],
  dun_h1: ['頭目那一下重的，有人舉盾硬吃，腳底下一寸沒挪。', '盾不是拿來躲的，是拿來站住的。'],
  shan_h1: ['有人跟野獸打，一連讓了三下，那畜生自己先慌了。', '閃得好的人，閃完第三下就知道下一下打哪。'],
  cai_h1: ['藥鋪的老師傅說，百草都得自己嚐過，書上寫的不算。', '嚐草的人舌頭是最好的秤。'],
  kuang_h1: ['挖礦的說，玄石挖多了，眼睛會變，看得見石頭裡的紋。', '赤石廢礦裡出玄石，可不是誰都挖得到。'],
  zong_h1: ['追獸要走下風，風從牠那邊來，牠就聞不到你。', '好獵戶摸到獸身邊，獸還在吃草。'],
  bo_h1: ['剝過的獸多了，刀就自己知道關節在哪。', '庖丁解牛的故事聽過沒？灰窯原上也有那種人。'],
  ying_h1: ['暴雪那幾夜還在外頭睡、天亮爬得起來的人，天地都當他是自家人。', '雪夜露宿，不是膽大，是懂得怎麼睡。'],
  tanyou_h1: ['古窯、古塚、祭窟，最底下那層都走過的人，閉著眼也認得路。', '下過三處地底最深的地方，人就不會迷路了。'],
  diao_h1: ['暴雪以後冰最厚，肥鯉都沉在底下，釣得上來的是高手。', '冰上釣鯉，要的是耐性跟一雙不怕凍的手。'],
  nong_h1: ['一年四季都有收、一棵都沒枯死，老天爺都拿他沒辦法。', '種田的說，看天吃飯，看懂了天就不怕。'],
  yao_h1: ['方子是人想出來的，自己配出幾張，就成一家了。', '藥鋪那些方子，當初也是有人瞎配配出來的。'],
  peng_h1: ['什麼肉都燒過的廚子，鼻子一聞就知道火候。', '百味百味，燒過八種肉魚才算入門。'],
  jian_h1: ['東西看多了，打眼不過三次。', '鑑物的說，自己看出來的才算數，請人鑑的不算。'],
  duan_h1: ['好鐵匠一輩子打出幾件像樣的，件件都該落款。', '打出稀罕的兵器，鐵匠鋪都要留名。'],
  zhifu_h1: ['定魄、護身、歸土三種符都畫過的人，提筆就有。', '畫符講究信手，手熟了才敢信。'],
  zhipi_h1: ['一整張獸皮，裁得一點不剩，那叫物盡其用。', '皮匠說，整張皮做東西才看得出手藝。'],
  jiao_h1: ['一天走三張圖的腳，跑幾天就換了一雙。', '有人一天從灰窯走到官道又走到別處，腳底板都不帶起泡的。'],
  fuz_h1: ['挑得過重的擔子走上兩千步，肩膀就換了一副。', '扛重的不怕重，怕的是不肯走。'],
  yi_h1: ['東西漲價那幾天賣得出去，才叫會做生意。', '囤冬、旱年、時疫，有人愁有人賺。'],
  tan_h1: ['傳聞聽了要去找，找到十回，人家說什麼你就知道真假。', '順藤摸瓜，摸到的才是真瓜。'],
  shuo_h1: ['廣場上打架的，有人兩句話就勸散了。', '喝止一聲，兩邊都停手，那是本事。'],
  tou_h1: ['燈下最黑，守衛眼皮底下最好下手。', '有人就在差役三步遠的地方摸走了錢袋。'],
  zhufa_h1: ['人快不行的時候唸止血祝，比平常靈。', '福至心靈，祝法也一樣。'],
  zhoufa_h1: ['反噬發作還撐得住的人，咒就養起來了。', '咒傷人也傷己，撐過去的人才用得長。'],
  dao_h2: ['瘴澤東邊的亂葬崗，有塊碑讓人一刀劈成兩半。', '殃宅外頭墳堆裡，有一塊碑裂得太整齊了。', '劈碑的人沒留名字，刀痕倒留下了。'],
  qiang_h2: ['獸王出山那幾波，有人拿長槍守在路口，親手放倒好幾頭。', '守隘守隘，一桿槍守住一條路。'],
  fu_h2: ['亂葬古窯最裡頭那間，窯壁上有一排錘印。', '老窯工說，下層最深的窯室裡，留著窯頭當年的錘法。'],
  gong_h2: ['岔口北邊那座塌了的烽燧，頂上掉下來的土塊裡插著一支箭。', '烽燧底下的土堆裡有支老箭，沒人拔得動。'],
  quan_h2: ['鬥坑裡連贏五場的，坑底的規矩就懂了。', '坑底有坑底的規矩，打得夠久才明白。'],
  dun_h2: ['換防、獸潮的夜裡在城頭守滿一夜的，天亮就不一樣了。', '城頭上站過一夜，盾就重了一分。'],
  shan_h2: ['紅霧起的時候還在外頭打贏的，眼睛不靠看了。', '霧裡什麼都看不見，有人偏偏打得比平常好。'],
  qing_h2: ['瘴澤的老樹上掛著一張蛇蛻，比人還長。', '瘴澤中段有棵歪脖子樹，底下瘴氣都繞著走。'],
  zhong_h2: ['前線上穿著重甲撐過一波的，就是鐵打的人了。', '重甲壓人，壓得住的才叫鐵人。'],
  cai_h2: ['瘴澤西南的死水邊，起瘴那幾天會開一朵白花。', '毒沼裡有朵花，霧不起就不開。'],
  kuang_h2: ['礦道落石、地底塌方，撐過去的人會聽見地在響。', '地鳴之前，石頭會先說話。'],
  zong_h2: ['山君出山那年，有人不靠合獸門，自己循著腳印找到了巢。', '比臉盆大的腳印，一個一個跟下去就到了。'],
  bo_h2: ['圍獵那天，剝最大那頭的人，刀要先祭過。', '圍獵的頭獸，不是誰都有資格下刀。'],
  ying_h2: ['春汛那幾夜還睡在灰窯原上的，水聲都聽成了歌。', '水漲的夜裡在外頭睡一夜，什麼地方都睡得著了。'],
  tanyou_h2: ['沉淵祭窟最底下有面牆，畫著沒人提過的事。', '祭窟最深那層，牆上的畫要從頭看到尾。'],
  diao_h2: ['春汛退水以後，田邊的泥坑裡有魚自己撲騰。', '水退了，魚留下了，撿魚也是一門學問。'],
  nong_h2: ['淤過的田清乾淨了，種一季比原來還肥。', '春汛的淤泥是禍也是福。'],
  yao_h2: ['時疫那年，有人自己熬藥、一個一個餵，救了五個。', '疫裡的方子，是熬給病人喝出來的。'],
  peng_h2: ['施粥棚掌杓的，杓子一舀就知道夠不夠分。', '百家飯，是掌杓的人分出來的。'],
  jian_h2: ['無名古塚主墓室的槨裡，東西一件都不拿的人才看得見那道光。', '墓裡的東西，看過放回去，比拿走值錢。'],
  duan_h2: ['鍛劍大會拿過名次的，鐵匠都要敬三分。', '劍會上打出來的名，比劍還硬。'],
  zhifu_h2: ['雷雨過後一兩天，野地裡總有一棵樹給劈焦了。', '雷打過的木頭，畫符的人搶著要。'],
  zhipi_h2: ['剝過獸王的皮、親手做成東西的皮匠，世上沒幾個。', '王皮要配好手藝，不然糟蹋了。'],
  jiao_h2: ['暴雪裡還在兩張圖之間走的，腳下就有一條雪線。', '雪封山也有人走，走過的人說那叫雪線。'],
  fuz_h2: ['春汛扛沙包，十包扛下來，肩膀就成了堤。', '堤上扛過沙包的人，什麼擔子都挑得起。'],
  yi_h2: ['鹽井村開秤那天，頭一筆生意最有講究。', '開秤的頭一筆，做成了一年都順。'],
  tan_h2: ['說書先生那三段聽全的人，最後一回就輪到他自己了。', '書聽全了，故事就是你的了。'],
  shuo_h2: ['斷路幫火併那回，有人坐下來把兩邊都說服了。', '刀子底下也能談，就看你敢不敢坐下來。'],
  tou_h2: ['獸潮、換防的時候，軍營是空的。', '空營裡的軍需箱，沒人看著。'],
  zhufa_h2: ['紅霧大潮那夜，西門的火盆旁有人唸祝唸到天亮。', '潮退的那一夜，火盆不能滅。'],
  zhoufa_h2: ['南荒酉神裂口邊上，有人站了一整夜沒倒下。', '裂口的紅霧一陣一陣的，站到天亮的人聽得懂它。'] };
// 挑一條：沒學會、熟練有一點的優先（沒聽過的再優先）；偶爾隨便一條沒學會的
function wdPickLine() {
  const ids = Object.keys(WD_LINES).filter(id => !hasSk(id)); if (!ids.length) return null;
  const mine = ids.filter(id => profLv(wdProf(id)) > 0), fresh = mine.filter(id => !(P.skh || {})[id]);
  const id = rnd() < 0.15 || !mine.length ? pick(ids) : pick(fresh.length ? fresh : mine);
  return [id, pick(WD_LINES[id])];
}
const WD_HEAR_P = { rumor: 0.25, hearth: 0.4, wash: 0.35, tale: 0.35 };
function wdHear(where, go, who) {
  if (!go || !S || S.over || !(wdF().hear || rnd() < WD_HEAR_P[where])) return;
  const r = wdPickLine(); if (!r) return; const [id, t] = r; skHeard(id);
  if (where === 'rumor') log(`酒過三巡，${who || '對方'}又壓低了聲音：「${t}」`, 'npc');
  else if (where === 'hearth') log(`${SE_GUEST_N[(rnd() * 3) | 0]}又補了一段：${t}`, 'npc');
  else if (where === 'wash') log(`旁邊一個搥衣的婆子接口：「${t}」`, 'good');
  else log(`說書的末了一拍醒木，閒閒加了一句：「${t}」`, 'good');
}
{ const R0 = hearRumor; hearRumor = function (e) { const g0 = P.gold, t0 = S.t, r = R0.apply(this, arguments); if (S.t > t0 || P.gold < g0) wdHear('rumor', 1, eName(e)); return r; }; }
{ const H0 = seHearthTales; seHearthTales = function () { const n = H0.apply(this, arguments); wdHear('hearth', 1); return n; }; }
{ const W0 = s3Hear; s3Hear = function (go) { const w0 = s3S().wash, r = W0.apply(this, arguments); if (go && s3S().wash !== w0) wdHear('wash', 1); return r; }; }
