'use strict';
/* V2-QA 剝皮取肉（docs/specs/SPEC-V2-LIFE.md 第 1 節）：有皮或肉的野獸打死後屍體留在原地（e.cp），撞上去（或 F）跑條剝皮取肉。
 * 產物的擲法在 beast.js beastLoot（舊版 victory 的數字），這裡只加刀、鮮度、手生、熟練 50 的肉、異獸肉；之後跑 SKIN_HOOKS（大的升品級、異獸皮、獵手內丹、手廢了）。
 * 存檔：屍體就是死掉的 ent（S.ents 整個存），多 cp 還沒處理、pass 放棄過一次（再撞就跨過去）；deadT 是 killEnt 原本就記的。舊存檔沒有 cp＝沒有屍體。
 * 血腥味引來的野獸 smell＝1，家設在屍體那格（照 beast.js monTurn：走回「家」＝走向屍體，看到人就追），天亮沒在追人的收掉。 */
const BOSKIN = {
  mins: [30, 45, 60], big: 15, perLv: 0.15, floor: 0.4, blade: [1, 1.5, 2],   // 中、大、特大（異獸）；大的 +15；熟練每 25 級 −15%（最低四成）；獵刀、刀劍斧、空手
  fresh: [120, 360],                                                          // 兩小時內全數、六小時內肉減半、之後肉臭皮少一張（夏、熱旱 ×0.5，冬、下雪 ×2）
  botch: [10, 0.3],                                                           // 熟練不到 10：三成剝壞一張皮
  scent: { every: 20, p: 0.15, near: 12, nearP: 0.3 }                         // 每 20 分擲一次：15%，離窩 12 格內 30%，雨雪減半
};
const ROT_WORD = ['還新鮮', '開始發味', '臭了'];

/* ---------- 獵刀：天星分號、山獵盟獵棚 6 兩；石記鐵鋪打得出（凡樣，會打造就會，粗鐵 1） ---------- */
SHL_DATA.ITEMS.hunt_knife = { name: '獵刀', g: '刀', wt: 1, type: 'tool', ic: 'o_dagger', desc: '剝皮取肉用的短刀，帶在背包裡就算。' };
ITEMS.hunt_knife = { n: '獵刀', t: 'tool', v: 4, w: 1, ic: 'o_dagger', desc: SHL_DATA.ITEMS.hunt_knife.desc + '沒有它，用刀劍斧慢一半、少一張皮；連刃器都沒有，皮全毀。' };
SHOPS.hy_market.stock.push(['hunt_knife', 2, 6]); SHOPS.liepeng_0.stock.push(['hunt_knife', 2, 6]);
CK.duan.recipes.push({ id: 'p_hunt_knife', grade: 'fan', name: '獵刀', g: '刀', main: 'feng', min: 3, minCount: 1, items: null, lead: null, method: null, mats: { ore_fe: 1 }, use: {}, src: { start: true }, outItem: 'hunt_knife', ic: 'o_dagger', eff: '剝皮取肉用・背包有就算' });

// 熟練「剝皮」的門檻照這一版的實際效果寫在本事表（skill_ye.js）
PROF.bo.how = '剝皮取肉（不到 10 常剝壞皮）';

/* ---------- 屍體 ---------- */
const isBigBeast = (e) => !!(e.wjBig || /^wjbig_/.test(e.mon));   // 「大的」（wildx.js）
// 天亮前都在：同一個採集日（06:00 換日，gather.js gday）；地城沒有 dawn，也照這個算
const isCorpse = (e) => !!(e.cp && e.dead && e.k === 'mon' && Math.floor((e.deadT - 360) / 1440) === gday());
const corpseAt = (x, y) => entAt(x, y) ? null : S.ents.find(e => e.x === x && e.y === y && isCorpse(e)) || null;
function rotStage(e) {
  const s = SHL_TIME.seasonOf(S.t), m = s === 1 || wxIs('drought', 'strike') ? 0.5 : s === 3 || /snow|blizzard/.test(wxHere()) ? 2 : 1, a = S.t - e.deadT;
  return a < BOSKIN.fresh[0] * m ? 0 : a < BOSKIN.fresh[1] * m ? 1 : 2;
}
// 0 獵刀、1 主手刀劍或斧、2 都沒有（空手、長兵、弓、錘）
function bladeOf() {
  if (countItem('hunt_knife')) return 0;
  const I = eqItem('main'), w = I && (I.wtype || 'dao');
  return w === 'dao' || (w === 'fu' && !/[錘鎚]/.test(I.n)) ? 1 : 2;
}
function skinMins(e) {
  const E = FOE[e.mon], m = (BOSKIN.mins[E.rare ? 2 : E.meat[1] >= 2 ? 1 : 0] + (isBigBeast(e) ? BOSKIN.big : 0)) * Math.max(BOSKIN.floor, 1 - BOSKIN.perLv * Math.floor(profLv('bo') / 25)) * BOSKIN.blade[bladeOf()];
  return Math.max(2, Math.round(m / 2) * 2);
}
// 被打斷、放棄的進度留著（e.skinT 已剝了幾分鐘，存在屍體上）：再撞或 F 接著剝
const skinLeft = (e) => Math.max(2, skinMins(e) - (e.skinT || 0));
// 打死有皮肉的野獸：屍體留著（beast.js 的掉落鉤子已經跳過擲皮肉）；第一次教一句
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !peltOf(FOE[e.mon])) return;
  e.cp = 1;
  if (!S.flags.skinTip) { S.flags.skinTip = 1; log('提示：撞上屍體兩下（或站在旁邊按 F）就能剝皮取肉。屍體放久了肉會臭，越快處理越好。', 'sys'); }
});

/* ---------- 剝皮取肉（跑條，act.js；放棄不拿東西、屍體不變；敵人靠近 passTime 自己打斷） ---------- */
function skinAt(e, go) {
  if (S.over || S.arrest || !isCorpse(e)) return;
  if (dangerNear()) return foeLog('沒辦法專心剝皮');
  const mins = skinLeft(e);
  if (!go) { actRing(mins, e.skinT ? '接著剝皮' : '剝皮取肉', () => skinAt(e, 1)); if (ACT) ACT.corpse = e; return; }
  const t0 = S.t;
  for (let t = 0; t < mins; t += BOSKIN.scent.every) {
    if (!passTime(Math.min(BOSKIN.scent.every, mins - t), {})) { e.skinT = (e.skinT || 0) + Math.min(mins - 2, S.t - t0); if (!S.over && !S.arrest) log(`你被打斷了，${eName(e)}剝到一半：進度留著，回來再撞（或 F）接著剝，還要 ${skinLeft(e)} 分。`, 'bad'); return; }
    if (t + BOSKIN.scent.every < mins) bloodScent(e);
  }
  skinDone(e);
}
function skinDone(e) {
  const E = FOE[e.mon], b = bladeOf(), rot = rotStage(e), notes = [];
  let botch = 0;
  e.inv = [];
  const add = (id, n, q) => { if (!n) return; q = gradeOf({ id, q }); e.inv.push(q === 'white' ? { id, n } : { id, n, q }); };
  const did = beastLoot(E, add, {
    sk: (sk) => {
      if (b === 2) { if (sk) notes.push('沒有刃器，皮全割爛了' + (S.tut || S.flags.vaKnife ? '' : '，天星分號有獵刀')); if (!S.tut) S.flags.vaKnife = 1; return 0; }
      if (b === 1 && sk) { sk--; notes.push('沒帶獵刀，割壞了一張皮'); }
      if (rot === 2 && sk) { sk--; notes.push('放太久，皮也壞了一張'); }
      if (sk && profLv('bo') < BOSKIN.botch[0] && rnd() < BOSKIN.botch[1]) { sk--; botch = 1; notes.push('手生，剝壞了一張'); }
      return sk;
    },
    mt: (mt) => {
      if (perk('bo', 50) && (E.rare || E.meat[1] >= 2)) mt++;   // 熟練 50：大型以上肉多一份
      if (rot && mt) notes.push(rot === 1 ? '肉開始發味，只割得下一半' : '肉臭了，不能要');
      return rot === 2 ? 0 : rot === 1 ? Math.ceil(mt / 2) : mt;
    },
    meat: E.rare ? 'beast_meat' : 'meat' });
  for (const f of SKIN_HOOKS) f(e);
  if (b === 2) e.inv = e.inv.filter(it => it.id !== 'beast_hide');
  if (did) gainProf('bo', 6, E.lv);
  e.cp = 0;
  // 拿得動的進背包（不超過負重上限），其餘留在屍體那格的地上
  const took = [], left = [], nm = (it, n) => itemName(it) + (n > 1 ? ' ×' + n : '');
  for (const it of e.inv) {
    const w = ITEMS[it.id].w || 0, can = w ? Math.max(0, Math.min(it.n, Math.floor((carryCap() - carryNow()) / w))) : it.n;
    if (can) { addItem(it.id, can, 0, it.q); took.push(nm(it, can)); }
    if (it.n > can) { S.gitems.push({ x: e.x, y: e.y, id: it.id, n: it.n - can, z: -1, q: it.q }); left.push(nm(it, it.n - can)); }
  }
  e.inv = [];
  const why = notes.length ? `（${notes.join('；')}）` : '';
  log(took.length || left.length ? `你從${eName(e)}身上剝下了${took.concat(left).join('、')}。${why}` : `${eName(e)}身上沒剝出能用的東西。${why}`, took.length || left.length ? 'good' : 'bad');
  if (left.length) log(`拿不動了：${left.join('、')}留在地上。`);
  UI.refresh();
}

/* ---------- 血腥味：引來最近那個獸窩的一隻野獸，從窩那邊走過來（窩旁看不到的格子放牠，家設在屍體） ---------- */
function bloodScent(c) {
  if (!outdoors()) return;   // 地城沒有窩（怪本來就在遊走）
  const ls = LAIRS.filter(l => FOE[l.m] && FOE[l.m].beast).sort((a, b) => mdist(a, c) - mdist(b, c)), l = ls[0];
  if (!l) return;
  const p = (mdist(l, c) <= BOSKIN.scent.near ? BOSKIN.scent.nearP : BOSKIN.scent.p) / (SHL_DATA.WX.PRECIP.includes(wxHere()) ? 2 : 1);
  if (!(rnd() < p)) return;
  const sp = lairSpot(l, true) || lairSpot(l, false); if (!sp) return;
  const e = mkMon(l.m, sp[0], sp[1], 'B' + S.uid++); e.hx = c.x; e.hy = c.y; e.smell = 1; S.ents.push(e);
}
{ const BD0 = beastDawn; beastDawn = function () { for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.smell && !e.dead && !e.aw) S.ents.splice(i, 1); } BD0(); }; }

/* ---------- 撞、F、放棄、提示列 ---------- */
// 撞屍體：剝皮（點地面自動走、Shift 動武的路過；放棄過一次的再撞就跨過去）
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const c = !atk && !(auto && auto.path.length) && S && !S.over && !S.arrest && corpseAt(P.x + dx, P.y + dy);
  if (c && !c.pass && !dangerNear()) { if (dx) P.fx = dx; P.face = [dx, dy]; stopHold(); MV_N++; if (!bumpAsk(K(c.x, c.y), c.x, c.y, { act: c.skinT ? '接著剝' : '剝皮', t: skinLeft(c) + ' 分' })) skinAt(c); return false; }   // 7Q：走路撞上去第一下只說明，再撞一下（或 F、點滑鼠）才剝（act.js bumpAsk）   // 附近有敵人剝不了：直接跨過去（不然窄路上的屍體會把逃跑的路堵死）；F 照樣會說剝不了
  return TM0(dx, dy, atk);
}; }
{ const TO0 = touchable; touchable = function (d, any) { return !!corpseAt(P.x + d[0], P.y + d[1]) || TO0(d, any); }; }
{ const BD0 = bumpDir; bumpDir = function (d) { const c = corpseAt(P.x + d[0], P.y + d[1]); if (c && canAct()) { P.face = d; if (d[0]) P.fx = d[0]; return skinAt(c); } return BD0(d); }; }
{ const AC0 = actCancel; actCancel = function () {
  const nd = ACT && ACT.node; if (nd) { const d = ACT.pre ? ACT.pre.n * 2 : 0, r = AC0(); if (d) { gatherKeep(nd[0], nd[1] + d); if (!S.over) log(`做到一半，進度留著：今天回來再撞就接著做，還要 ${gatherLeft(nd[0], nd[2])} 分。`); } return r; }   // 採集（gather.js）
  const c = ACT && ACT.corpse; if (!c) return AC0();
  const self = !dangerNear() && !S.arrest; if (self) c.pass = 1;   // 自己停手的：再撞就跨過去（F 照樣剝）；敵人靠近被打斷的不算
  const n = ACT.pre ? ACT.pre.n * 2 : 0, r = AC0(); c.skinT = (c.skinT || 0) + n;
  if (n && !S.over) log(`${eName(c)}剝到一半，進度留著：${self ? '站旁邊按 F' : '再撞（或 F）'}接著剝，還要 ${skinLeft(c)} 分。`);
  return r;
}; }
{ const HT0 = hintText; hintText = function () {
  const t = HT0(), c = DIRS.map(([dx, dy]) => corpseAt(P.x + dx, P.y + dy)).find(Boolean);
  if (!c) return t; const one = `${eName(c)}的屍體（${dangerNear() ? NEED_MK(needFoe()) : (c.skinT ? '接著剝・還要 ' + skinLeft(c) + ' 分・' : '剝皮取肉・') + ROT_WORD[rotStage(c)]}）`;
  return /F 面前：/.test(t) ? t.replace('F 面前：', 'F 面前：' + one + '　') : [t, 'F 面前：' + one].filter(Boolean).join('　｜　');   // 併進同一段，不出兩個「F 面前」
}; }
// 滑鼠說明（input.js tipText）
function corpseTip(c) {
  return `${esc(eName(c))}的屍體 <small>${ROT_WORD[rotStage(c)]}</small>\n<small>撞上去：${c.skinT ? '接著剝' : '剝皮取肉'}（${c.skinT ? '還要 ' : ''}${skinLeft(c)} 分）${['', '，沒帶獵刀：慢、少一張皮', '，沒有刃器：皮全毀'][bladeOf()]}</small>`;
}

/* ---------- 畫：肚皮朝天躺著；跟採集點一樣閃星，兩格內描黃邊（render.js） ---------- */
function drawCorpse(e, p) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), spr = charSprite(eLook(e)), k = K(e.x, e.y);
  const big = isBigBeast(e) ? 1.6 : 1, near = Math.abs(e.x - P.x) <= 2 && Math.abs(e.y - P.y) <= 2;
  R(vg, 'rgba(60,10,10,.35)', sx + 2, sy + 12, 12, 3);   // 一攤血
  vg.save(); vg.translate(sx + 8, sy + 14); vg.scale((e.fx < 0 ? -1 : 1) * big, -big); vg.translate(-8, -2);
  if (near) { const ed = edgeOf(spr); for (const [dx, dy] of DIRS) vg.drawImage(ed, dx, dy); }
  if (rotStage(e) === 2) vg.globalAlpha = .75;
  vg.drawImage(spr, 0, 0); vg.restore(); vg.globalAlpha = 1;
  SPARKS.push(k);
}

/* ---------- 說明面板「野外」：剝皮取肉 ---------- */
HELP_CAT['剝皮取肉'] = 1;
HELP_GROUP[2].splice(HELP_GROUP[2].indexOf('野外') + 1, 0, '剝皮取肉');
HELP_LEAD['剝皮取肉'] = '打死的野獸屍體留在原地，閃星描黃邊；撞兩下（或站旁邊按 F）就剝皮取肉，越快越好。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '野外') + 1 || p.length;
  p.splice(i, 0, ['剝皮取肉', kv([
    ['多久', `灰髯狼這種中型 ${BOSKIN.mins[0]} 分、山豬 ${BOSKIN.mins[1]} 分、異獸 ${BOSKIN.mins[2]} 分，「大的」再 +${BOSKIN.big} 分；剝皮熟練每 25 級快一成半（最快四成）。按移動鍵或 Esc 停手：剝到一半的進度留著，按 F 接著剝（自己停手的，再撞就跨過去）；被敵人打斷的再撞就接著剝`],
    ['刀', '獵刀（天星分號、山獵盟獵棚 6 兩，石記鐵鋪打得出）帶在背包就算。沒有它用刀劍斧：慢一半、少一張皮；連刃器都沒有：慢一倍、皮全毀只拿肉'],
    ['鮮度', '2 小時內全拿；2–6 小時肉剩一半；6 小時以上肉臭了、皮少一張；隔天天亮屍體就沒了。夏天、熱旱快一倍，冬天、下雪慢一倍'],
    ['血腥味', `剝的時候每 ${BOSKIN.scent.every} 分鐘可能引來最近獸窩的一隻野獸（窩旁 ${BOSKIN.scent.near} 格內更容易，雨雪減半），牠走進視野就打斷`],
    ['產物', '皮、肉照野獸的大小；異獸給異獸肉。熟練不到 10 常剝壞皮；25 多一張皮，50 有完整獸皮、大型的肉多一份，75 取得出內丹。拿不動的留在地上'],
    ['肉', '生肉在營火邊烤成乾糧（烹食）、配蘿蔔或辣椒做菜；也能在背包裡「切成餌」釣魚（見「釣魚」）。生肉生吃會鬧肚子']])]);
  return p;
}; }
