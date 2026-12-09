'use strict';
/* V2-FC 行會暗路：同行的眼線與除名、懸壺社的暗藥與摻水假藥、洪爐會的黑兵器（匠印追查）、山獵盟的活獸、內丹、獸跡（記仇的獵手）、窯幫的私礦口。
 * 數字照舊版 js/black_data.js（RULE_P、BAN_DAYS、BAN_AT）、dark_data.js（善惡）、route_heal.js（暗藥買主、黑攤 HEAL、摻水 craft_data.js dilute）、
 * route_hunt.js 與 dark_hunt.js（活獸 ×2.5、內丹 82、獸跡 15、記仇的獵手）、route_kiln.js（私礦 KD）。畫在 art_gdark.js。
 * 鬼市牙郎、黑攤攤主、鬥坑坑主、鎮衙的人頭上多一個按鈕（guild_work.js 的 WK_TALK，包在 talkOpts 外面）；賣、煉藥面板、稅卡、鬥坑、匪營、說明頁都是包一層。
 * 存檔：S.gdark（見 gkX，舊存檔沒有就補）；除名記在 P.guild[f] 的 xn（第幾次）、xd（哪天）、xr（為什麼）；S.v 不變。
 * 摻水的藥記在物品的 lk 欄位 −2（guild_work.js 的落款欄位；1 匠印、−1 不落款），跟真的分開疊；只有格子右上一個水滴。
 * 測試開關：window.GD_FORCE = { eye, spot, next, trace, hunt } 為 true／false 時那一擲照它，不擲骰（gkRoll）。 */
const GDK = {
  RULE_P: 0.1, BAN_DAYS: 30, BAN_AT: ['hy_apoth', 'dy_apoth', 'px_medic'], SMITH: ['hy_smith', 'dy_smith'], due: [1, 3],
  DL: Object.assign({ hours: 0.5, n: 2, mult: 0.5, sameDay: 0.25, nextDay: 0.15, banDays: 7 }, ((SHL_CRAFT_DATA.SKILLS || {}).yao || {}).dilute || {}),
  KD: { taxRate: 0.2, taxAt: ['hy_board', 'dy_tower'], blackMult: 1.3, cap: 6 },
  PIT: { at: [71, 73], item: 'ore_cu', max: 2, rank: 2 },
  LIVE: ['wolf', 'boar', 'redboar'], liveHp: 0.3, cageDays: 3, CAGE: [19, 72],
  trace: 0.4, hunt: { p: 0.2, days: 30, kill: 15 }, coreRep: -3, hs: 10
};
// 舊版 dark_data.js 的善惡（第二版沒載入那支檔，照抄）；資匪 aid_bandit 在 stall.js
Object.assign(DEED, { supply_renlu: { cls: 'fixed', dk: -6, heavy: true }, supply_kill: { cls: 'fixed', dk: -6, heavy: true }, aid_jiuyou: { cls: 'evil', base: 8 },
  sell_live: { cls: 'evil', base: 8 }, sell_track: { cls: 'evil', base: 2 }, sell_fake: { cls: 'evil', base: 2 } });
Object.assign(DEED_N, { supply_renlu: '供藥給牙行', supply_kill: '供毒給寄魂鋪', aid_jiuyou: '通邪', sell_live: '賣活獸', sell_track: '賣獸跡', sell_fake: '賣假藥' });
MARKS.si = { n: '私礦料', by: [], c: 'evade_tax' };   // 舊版 dark_data.js：一般店不收、稅卡查逃稅、只在被查到時算

/* ---------- 存檔、擲骰、每日上限 ---------- */
function gkX() {
  const x = S.gdark || (S.gdark = {}), D = { eye: [], cap: {}, fsold: [], noMed: {}, arms: [], pitB: [], cage: [], pit: { st: 0, d: -1, n: 0 }, grudge: -1, hs: 0, inK: 0, fd: -1 };
  for (const k in D) if (x[k] === undefined) x[k] = D[k];
  return x;
}
const gkRoll = (p, k) => { const F = window.GD_FORCE; return F && F[k] !== undefined ? !!F[k] : rnd() < p; };
const gkLeft = (id, cap) => { const c = gkX().cap[id]; return cap - (c && c.d === day() ? c.n : 0); };
const gkUse = (id) => { const X = gkX(), c = X.cap[id]; X.cap[id] = c && c.d === day() ? { d: c.d, n: c.n + 1 } : { d: day(), n: 1 }; };
const gkB = () => (typeof twS === 'function' && twS() && twS().reg ? twS().reg.B || 0 : 0);   // 匪勢（towns.js）
const gkFake = (it) => !!it && it.lk === -2;
const gkOwn = (it) => !it.st && !gkFake(it) && ((P.made || {})[it.id] || 0) > 0;   // 自己煉的（guild.js P.made）
const gkArm = (it) => !it.st && (it.lk === 1 || it.lk === -1) && !!ITEMS[it.id].wtype;   // 自己打的兵器（洪爐會的人打的才有落款欄位）
const gkSmith = (it) => Math.floor(ITEMS[it.id].v * gradeMult(it) * 0.6);   // 鐵鋪收購價（裝備六成）
const gkHs = () => (typeof hsRep === 'function' ? hsRep() : (blk().deals || 0) + gkX().hs);   // 黑水聲望（V2-GA evil_hs.js）
const gkBanned = (f) => { const g = P.guild && P.guild[f]; return !!(g && g.xn && g.rank < 0 && day() - g.xd < GDK.BAN_DAYS); };

/* ---------- 黑買主（鬼市牙郎、黑攤攤主、鬥坑坑主）：一條一條，每條照舊版的價、每日上限、善惡、哪個行會的眼線 ---------- */
const GKL = {
  ya: { who: 'gs_ya', n: '暗藥', ic: 'r_mh', price: { r_mh: 34, r_ruanjin: 20, r_dc: 60 }, cap: 4, deed: 'fence_sell', f: 'xuanhu', eye: GDK.RULE_P, evil: '輕惡', say: '「蒙汗、軟筋、斷腸，有多少收多少——一天四份。」' },
  yh: { who: 'gs_ya', n: '牙行', ic: 'r_mh', price: { r_mh: 48 }, cap: 2, deed: 'supply_renlu', f: 'xuanhu', eye: GDK.RULE_P, evil: '重惡', say: '「牙行要蒙汗藥，價錢好。拿去做什麼，你別問。」',
    need: () => gkHs() < GDK.hs ? `黑水聲望不夠（${gkHs()}/${GDK.hs}）` : '' },
  jh: { who: 'gs_ya', n: '寄魂鋪', ic: 'r_dc', price: { r_dc: 84 }, cap: 2, deed: 'supply_kill', f: 'xuanhu', eye: GDK.RULE_P, evil: '重惡', say: '「寄魂鋪的人只要斷腸散。我替你送過去。」' },
  core: { who: 'gs_ya', n: '內丹', ic: 'beast_core', price: { beast_core: 82 }, cap: 1, deed: 'aid_jiuyou', f: 'shanlie', eye: GDK.RULE_P, rule: 'core', evil: '中惡', say: '「內丹？寄魂鋪出八十二。」' },
  arm: { who: 'gs_ya', n: '不落款的兵器', ic: 'blade_short', take: (it) => gkArm(it) && it.lk < 0, pr: (it) => Math.floor(gkSmith(it) * 1.3), cap: 2, deed: 'fence_sell', evil: '輕惡', say: '「沒打印的刀，誰也查不到。」' },
  si: { who: 'gs_ya', n: '私礦料', ic: 'ore_cu', take: (it) => it.st === 'si', pr: (it) => Math.floor((SHL_DATA.PRICES.duyin[it.id] || ITEMS[it.id].v) * GDK.KD.blackMult), cap: GDK.KD.cap, say: '「帶私字的礦？照行情加三成，一天六件。」' },
  heal: { who: 'stall_heitan', n: '自己煉的藥', ic: 'pot_hp', price: { pot_hp: 12, antidote: 10 }, take: gkOwn, dem: 1.2, cap: 5, deed: 'aid_bandit', f: 'xuanhu', eye: GDK.RULE_P, evil: '中惡', say: '「弟兄們要的是你自己煉的藥，藥鋪買的別拿來。」' },
  harm: { who: 'stall_heitan', n: '自己打的兵器', ic: 'saber', take: gkArm, pr: (it) => Math.floor(gkSmith(it) * (gkB() >= 50 ? 1.8 : 1.5)), cap: 2, deed: 'aid_bandit', f: 'honglu', eye: 0.10, evil: '中惡', say: '「好刀。山上的弟兄缺的就是這個。」' },
  track: { who: 'stall_heitan', n: '獸跡', ic: 'hide', track: 1, p: 15, cap: 1, deed: 'sell_track', f: 'shanlie', eye: 0.20, evil: '輕惡', say: '「哪裡有獸？說出來，我們的人會去。」' },
  live: { who: 'eb_kengzhu', n: '活獸', ic: 'live_wolf', price: { live_wolf: 36, live_boar: 54, live_redboar: 160 }, cap: 2, deed: 'sell_live', f: 'shanlie', eye: 0.15, evil: '中惡', say: '「活的？關進籠子，夜場正缺。」' }
};
const gkTake = (L, it) => (L.take ? L.take(it) : !it.st && !gkFake(it) && L.price[it.id] !== undefined);
const gkPrice = (L, it) => L.track ? L.p : L.pr ? L.pr(it) : Math.round(L.price[it.id] * (L.dem && gkB() >= 50 ? L.dem : 1));
const gkTrack = () => S.trk && S.trk.until > S.t && LAIRS[S.trk.lair] ? LAIRS[S.trk.lair].label : '';   // 追蹤過、還新鮮的獸跡（beast.js trackLair）
function gkPanel(e, ln) {
  const lines = Object.keys(GKL).filter(k => GKL[k].who === e.def);
  openPanel({ live: 1, e, ln: ln || lines[0], pick: null, msg: '',
    list() { const L = GKL[this.ln]; return L.track ? [] : P.inv.filter(it => gkTake(L, it)); },
    render() {
      const L = GKL[this.ln], left = gkLeft(this.ln, L.cap), why = (L.need && L.need()) || '', it = this.pick === null ? null : P.inv[this.pick];
      if (it && !gkTake(L, it)) this.pick = null;
      const tabs = lines.map(k => { const M = GKL[k]; return optHTML({ act: 'ln', arg: k, cls: k === this.ln ? 'on' : '', label: `<img src="${itemIconURL(M.ic)}" alt="">${esc(M.n)}`, extra: `${Math.max(0, gkLeft(k, M.cap))}/${M.cap}${M.evil ? '・' + M.evil : ''}` }); }).join('');
      let main, note, dis;
      if (L.track) { const t = gkTrack(); main = `<p class="note gk-tr">${t ? '手上的獸跡：' + esc(t) : '手上沒有新鮮的獸跡（先到獸跡追蹤）'}</p>`; dis = !t; note = t ? `${L.p} 兩` : ''; }
      else {
        main = gridHTML(this.list(), { act: 'pick', arg: (x) => P.inv.indexOf(x), sel: (x) => x === P.inv[this.pick], rows: 2, br: (x) => gkPrice(L, x), tip: (x) => `${gkPrice(L, x)} 兩` });
        dis = this.pick === null; note = this.list().length ? (this.pick === null ? '點一格選貨' : `${gkPrice(L, P.inv[this.pick])} 兩`) : '身上沒有這路貨。';
      }
      dis = dis || left <= 0 || !!why;
      if (left <= 0) note = '今天收夠了'; if (why) note = why;
      const btn = optHTML({ act: 'deal', label: '交貨', extra: L.evil || '', cls: 'crime', dis }) + optHTML({ act: 'back', label: '返回' });
      return { title: whoHTML(e), cls: 'wide gkp', body: `<p class="say">${esc(this.msg || L.say)}</p><div class="opts gk-ln">${tabs}</div>${main}${gbarHTML(L.track ? null : P.inv[this.pick] || null, btn, note)}` };
    },
    dbl() { this.on.deal.call(this); },
    on: {
      ln(k) { this.ln = k; this.pick = null; this.msg = ''; }, pick(i) { this.pick = +i; },
      deal() { const k = this.ln, i = this.pick; if (!GKL[k].track && i === null) return; actRing(10, '交貨', () => gkDeal(e, k, i), { crime: 1, still: 1 }); },
      back() { interactPanel(e); }
    } });
}
// 成交：銀兩、善惡（黑市成交照舊版一律算沒人看見）、每日上限；同行的眼線照那一條的機率擲
function gkDeal(e, k, idx) {
  const L = GKL[k], X = gkX(); if (!e || e.dead || gkLeft(k, L.cap) <= 0 || (L.need && L.need())) return false;
  const it = L.track ? null : P.inv[idx]; if (!L.track && (!it || !gkTake(L, it))) return false;
  if (L.track && !gkTrack()) return false;
  const p = gkPrice(L, it || {}), name = it ? itemName(it) : '獸跡・' + gkTrack();
  if (it) {
    if (k === 'heal') P.made[it.id] = Math.max(0, (P.made[it.id] || 0) - 1);
    if (k === 'live') { const m = it.id.slice(5), c = X.cage.findIndex(r => r.id === m); if (c >= 0) X.cage.splice(c, 1); X.pitB.push({ id: m, d: day() }); }
    if (k === 'harm' && it.lk > 0) X.arms.push({ id: it.id, d: day(), site: null });
    removeItem(idx, 1);
  } else S.trk = null;
  P.gold += p; gkUse(k); if (L.who === 'gs_ya') X.hs++;
  log(`${name}交給了${eName(e)}，得銀 ${p} 兩。`, 'crime'); UI.float(e.x, e.y, '+' + p + ' 兩', '#ffe27a'); say(e, k === 'live' ? '「好牲口。今晚就排牠上場。」' : '「貨收了。」');
  if (L.deed) lawDeed(L.deed, false);
  if (L.f && guildRank(L.f) >= 0 && gkRoll(L.eye, 'eye')) gkSeen(L.f, L.rule || k, e);
  UI.refresh(); return true;
}

/* ---------- 同行的眼線：附近一個人頭上亮紅「！」（沒人就一個行會的路人從旁經過），一到三天內行會的人當面找上門 ---------- */
const GK_WHO = {
  xuanhu: ['懸壺社的採藥人', { head: 'hat', hair: '#3a3028', skin: 2, body: 'robe', cloth: '#4e6a52', trim: '#2e4a34', hat: '#8a7a4a' }],
  honglu: ['洪爐會的爐丁', { head: 'short', hair: '#2a2420', skin: 3, body: 'apron', cloth: '#5a4a3a' }],
  shanlie: ['山獵盟的獵手', { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5434', pants: '#3a3430' }],
  yaobang: ['窯幫的窯工', { head: 'bald', hair: '#555', skin: 3, body: 'tunic', cloth: '#4a4440', pants: '#2a2a2a' }]
};
for (const f in GK_WHO) DEF['gk_' + f] = { id: 'gk_' + f, n: GK_WHO[f][0], role: GUILD[f].n, job: 'drifter', temper: 'quiet', lvl: 4, look: GK_WHO[f][1], pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['……'] };
const GK_SAY = {
  xuanhu: '「社裡有人看見你把藥往黑處送。懸壺社容不下你，名冊上把你劃掉了。」',
  fake: '「你兌了水的藥，喝的人差點送了命。從今天起，你不是懸壺社的人。」',
  honglu: '「爐上的規矩忘了？兵器賣給斷路的匪。洪爐會除你的名。」',
  trace: '「官府從匪營搜出一把刻著你匠印的刀。洪爐會除你的名。」',
  shanlie: '「盟裡有人看見了。山獵盟不要你了——往後在獸徑上小心點。」',
  core: '「內丹往寄魂鋪送？盟裡記下了。」',
  yaobang: '「帶差役去查私坑？窯幫沒有你這號人。」'
};
const GK_RULE = { ya: '賣暗藥', yh: '供藥給牙行', jh: '供毒給寄魂鋪', heal: '賣藥給斷路幫', fake: '賣摻水的假藥', harm: '賣兵器給斷路幫', trace: '匠印被追查', live: '賣活獸', track: '賣獸跡', snitch: '出賣私坑' };
function gkSpawn(f, role) {
  let at = null;
  for (let r = 6; r >= 4 && !at; r--) for (let i = 0; i < 16 && !at; i++) {
    const a = i / 16 * Math.PI * 2, x = Math.round(P.x + Math.cos(a) * r), y = Math.round(P.y + Math.sin(a) * r);
    if (inb(x, y) && passable(x, y) && !entAt(x, y) && findPath({ k: 'npc' }, x, y, P.x, P.y, 600)) at = [x, y];
  }
  if (!at) return null;
  const e = mkNpc(DEF['gk_' + f]); e.id = 'gk' + S.t + '_' + S.ents.length; e.x = at[0]; e.y = at[1]; e.gkRole = role; e.gkFrom = at; e.gkUntil = S.t + 240; e.fx = P.x < e.x ? -1 : 1;
  S.ents.push(e); return e;
}
function gkSeen(f, rule, near) {
  const X = gkX();
  let w = S.ents.find(o => !o.dead && o.k === 'npc' && o !== near && o.st !== 's' && !DEF[o.def].fence && !o.gkRole && !o.pat && mdist(o, P) <= 9 && los(o.x, o.y, P.x, P.y));
  if (!w) w = gkSpawn(f, 'eye');
  if (w) { markOn(w, 'warn', 4500); UI.emote(w, '!'); w.fx = P.x < w.x ? -1 : 1; }
  X.eye.push({ f, rule, due: day() + ri(GDK.due[0], GDK.due[1]) });
  log(`${w ? eName(w) : '有人'}在一旁看見了，轉身就走。${GUILD[f].n}的人遲早會知道。`, 'bad');
  return w;
}
// 被抓到：必除名的（假藥、私坑、匠印）一樣過一到三天才找上門
const gkSure = (f, rule) => { if (guildRank(f) >= 0) gkX().eye.push({ f, rule, due: day() + ri(GDK.due[0], GDK.due[1]), sure: 1 }); };
function gkExpel(f, rule) {
  const g = gd(f), G = GUILD[f]; if (g.rank < 0) return;
  g.rank = -1; g.rep = 0; g.jobs = []; g.xn = (g.xn || 0) + 1; g.xd = day(); g.xr = rule;
  if (f === 'shanlie') gkX().grudge = day() + GDK.hunt.days - 1;
  log(`你被${G.n}除名了：聲望清零、行會的好處收回。${g.xn >= 2 ? '第二次除名，永不再收。' : '再入會要加倍的入門考驗。'}`, 'bad');
  if (f === 'xuanhu') log(`往後 ${GDK.BAN_DAYS} 日，兩處藥鋪與傷兵帳不做你的生意。`, 'bad');
  if (f === 'honglu') log(`往後 ${GDK.BAN_DAYS} 日，兩處鐵鋪不讓你碰爐子、不賣你東西。`, 'bad');
  if (f === 'shanlie') log(`往後 ${GDK.BAN_DAYS} 日，枯骨獸徑上可能有獵手來算帳。`, 'bad');
}
const gkCanMeet = () => !S.over && !S.arrest && !P._away && !PANEL && ['wild', 'guandao', 'fuzhao'].includes(mapId()) && S.t % 1440 >= 360 && S.t % 1440 < 1320;
function gkConfront(e) {
  const X = gkX(), p = e.gkP; e.gkRole = 'leave'; e.gkUntil = S.t + 120; e._path = null;
  if (!p || !X.eye.includes(p)) return;
  X.eye.splice(X.eye.indexOf(p), 1); e.fx = P.x < e.x ? -1 : 1;
  const line = GK_SAY[p.rule] || GK_SAY[p.f];
  markOn(e, 'warn', 5000); say(e, line, { ms: 6000 }); log(`${eName(e)}走到你面前：${line}`, 'npc');
  if (p.rule === 'core') { const g = gd('shanlie'); g.rep = Math.max(0, Math.round((g.rep + GDK.coreRep) * 100) / 100); log(`有人把你往寄魂鋪送內丹的事傳回了山獵盟。聲望 ${GDK.coreRep}。`, 'bad'); }
  else gkExpel(p.f, p.rule);
  UI.refresh();
}
const gkGone = (e) => { const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); };
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.gkRole) return NT0(e);
  if (e.gkRole === 'msg') {
    if (mdist(e, P) <= 1) return gkConfront(e);
    if (!stepTo(e, P.x, P.y, 2000) && (e.gkStuck = (e.gkStuck || 0) + 1) > 6) { e.gkStuck = 0; placeNear(e, P.x, P.y); }
    return;
  }
  // 路過的眼線、說完話的：往遠處走，走遠了或時候到了就收掉
  if (S.t > e.gkUntil || mdist(e, P) > 14) return gkGone(e);
  const to = e.gkTo || (e.gkTo = [clamp(e.x * 2 - P.x, 1, MW - 2), clamp(e.y * 2 - P.y, 1, MH - 2)]);
  if (!stepTo(e, to[0], to[1], 1500) && (e.x === to[0] && e.y === to[1] || (e.gkStuck = (e.gkStuck || 0) + 1) > 8)) gkGone(e);
}; }

/* ---------- 除名的後果：藥鋪、鐵鋪不做生意，鍛爐不讓用；再入加倍、第二次永不收 ---------- */
{ const CT0 = canTrade; canTrade = function (e) {
  const sh = shopOf(e);
  if (sh && GDK.BAN_AT.includes(sh) && gkBanned('xuanhu')) return `${eName(e)}：「懸壺社除了名的人，這裡不做你的生意。」`;
  if (sh && GDK.SMITH.includes(sh) && gkBanned('honglu')) return `${eName(e)}：「洪爐會除了名的，別在這兒買賣。」`;
  return CT0(e);
}; }
{ const GS0 = guildStation; guildStation = function (c, st) { GS0(c, st); if (c.sk === 'duan' && GDK.SMITH.includes(c.place) && gkBanned('honglu') && !st.why) st.why = '洪爐會除了名的人，鐵鋪不讓你碰爐子'; }; }
const gkDouble = (f) => Object.fromEntries(Object.entries(GUILD[f].join).map(([k, n]) => [k, n * 2]));
let GK_JOINING = 0;
{ const JW0 = joinWhy; joinWhy = function (f) {
  const g = P.guild && P.guild[f]; if (GK_JOINING || !g || !g.xn || g.rank >= 0) return JW0(f);
  if (g.xn >= 2) return `你被${GUILD[f].n}除名過兩次，永不再收`;
  const l = lackOf(gkDouble(f)); return l ? `除過名，再入要加倍：交${itemsTxt(gkDouble(f))}，還差：${l}` : '';
}; }
{ const GJ0 = guildJoin; guildJoin = function (f) {
  const g = P.guild && P.guild[f]; if (!g || !g.xn || g.rank >= 0) return GJ0(f);
  const why = joinWhy(f); if (why) return why + '。';
  const G = GUILD[f]; for (const k in G.join) takeItems(k, G.join[k]);   // 加倍的那一份先交，另一份照原本的入會交
  if (G.joinWork && !passTime(G.joinWork * 60, { fat: gatherFat('ore') / 2 })) { for (const k in G.join) addItem(k, G.join[k]); return S.over ? '' : '加倍的幫工被打斷了，東西還你，改天再來。'; }
  GK_JOINING = 1; let r; try { r = GJ0(f); } finally { GK_JOINING = 0; }
  if (r && g.rank < 0) for (const k in G.join) addItem(k, G.join[k]);
  return r;
}; }
{ const GC0 = guildConds; guildConds = function (f, n) {
  const o = GC0(f, n), g = P.guild && P.guild[f];
  if (!n && g && g.xn && g.rank < 0) o[0][1] = g.xn >= 2 ? '入門：除名兩次，永不再收' : `入門（除過名，加倍）：交${itemsTxt(gkDouble(f))}${GUILD[f].joinWork ? `，並幫工 ${GUILD[f].joinWork * 2} 小時` : ''}`;
  return o;
}; }
const gkXTxt = (f) => { const g = gd(f), left = GDK.BAN_DAYS - (day() - g.xd); return `第 ${g.xd} 日除名（${GK_RULE[g.xr] || '犯了會規'}）・${g.xn >= 2 ? '永不再收' : '再入要加倍的入門考驗'}${['xuanhu', 'honglu', 'shanlie'].includes(f) && left > 0 ? `・還有 ${left} 日${f === 'xuanhu' ? '藥鋪不做你的生意' : f === 'honglu' ? '鐵鋪不讓你碰爐子' : '獵手會來算帳'}` : ''}`; };
{ const GP0 = guildPanel; guildPanel = function (e) {
  GP0(e); const f = GUILD_OF[e.def]; if (!PANEL || PANEL.e !== e) return;
  const R0 = PANEL.render;
  PANEL.render = function () {
    const r = R0.call(this), g = gd(f), G = GUILD[f];
    if (!g.xn || g.rank >= 0) return r;
    r.body = r.body.replace('<p class="note">', `<p class="gk-x"><b>已除名</b>${esc(gkXTxt(f))}</p><p class="note">`);
    if (g.xn < 2) r.body = r.body.replace(`交${itemsTxt(G.join)}${G.joinWork ? `・幫工 ${G.joinWork} 小時` : ''}`, `加倍：交${itemsTxt(gkDouble(f))}${G.joinWork ? `・幫工 ${G.joinWork * 2} 小時` : ''}`);
    return r;
  };
  renderPanel();
}; }
{ const GT0 = guildTabHTML; guildTabHTML = function () {
  const out = GKEYS.filter(f => P.guild && P.guild[f] && P.guild[f].xn && P.guild[f].rank < 0);
  return GT0() + out.map(f => `<div class="gd-rk"><div class="gk-xd"><b>${GUILD[f].n}・已除名</b><small>${esc(gkXTxt(f))}</small></div></div>`).join('');
}; }

/* ---------- 懸壺社：摻水假藥（煉藥面板多一個「摻水」；賣給店當天同店第二份起 0.25 當場看穿，隔天每份 0.15 被認出） ---------- */
const gkDilutable = () => P.inv.find(it => !it.st && !gkFake(it) && ITEMS[it.id].t === 'potion' && !DARK.drugs.includes(it.id) && ((P.made || {})[it.id] || 0) > 0);
function gkDilute() {
  const it = gkDilutable(); if (!it) return '身上沒有自己煉的藥水可以摻（店裡買的不行）。';
  const id = it.id, q = it.q; removeItem(P.inv.indexOf(it), 1); P.made[id]--;
  passTime(GDK.DL.hours * 60, {}); if (S.over) return '';
  addItem(id, GDK.DL.n, 0, q, -2);
  const t = `你把一份${ITEMS[id].n}兌了水，分成兩份。看起來跟原來一模一樣。`; log(t, 'bad'); UI.refresh(); return t;
}
{ const CP0 = craftPanel; craftPanel = function (sk, place) {
  CP0(sk, place); if (sk !== 'yao' || !PANEL || !PANEL.c) return;
  const R0 = PANEL.render;
  PANEL.render = function () {
    const r = R0.call(this), it = gkDilutable();
    const b = `<button class="btn ghost gk-dl" type="button" data-act="gk_dilute"${it ? '' : ' disabled'} title="自己煉的藥水 1 份＋水 → 2 份・半小時"><i class="gk-drop"></i>摻水${it ? '・' + esc(ITEMS[it.id].n) : ''}</button>`;
    r.body = r.body.replace('<div class="acts">', '<div class="acts">' + b); return r;
  };
  PANEL.on.gk_dilute = function () { this.msg = gkDilute(); };
  renderPanel();
}; }
// 摻水的藥：效果減半（價值不變，看起來一樣）
{ const IO0 = itemOf; itemOf = function (it) {
  const I = IO0(it); if (!gkFake(it)) return I;
  const o = Object.assign({}, I); for (const k of ['heal', 'sat', 'fat', 'cold']) if (o[k]) o[k] = Math.round(o[k] * GDK.DL.mult); return o;
}; }
// 被看穿或認出：那家店七日不收你的藥、輕惡（有人看見）、懸壺社的人必除名
function gkFakeCaught(sh, what) {
  const X = gkX(); X.noMed[sh] = day() + GDK.DL.banDays - 1;
  lawDeed('sell_fake', true); gkSure('xuanhu', 'fake');
  if (what) log(`${SHOPS[sh].n}托人帶話：你前一天賣的${what}是兌了水的。往後 ${GDK.DL.banDays} 日不收你的藥。`, 'bad');
}
// 掌櫃拿起來對著光看、頭上冒「？」，再翻臉（畫在 art_gdark.js）
function gkSpot(e, sh) {
  closePanel(); e.gkLook = performance.now(); e.fx = P.x < e.x ? -1 : 1; markOn(e, 'sus', 1500);
  const turn = () => { if (e.dead) return; markOn(e, 'warn', 4000); say(e, '「這是兌了水的！」'); e.aff = (e.aff || 0) - 10; };
  if (window.ACT_FAST) turn(); else setTimeout(turn, 1500);
  log(`${eName(e)}把藥水對著光看了看：「這是兌了水的。」把東西推了回來。往後 ${GDK.DL.banDays} 日不收你的藥。`, 'bad');
  gkFakeCaught(sh);
}
{ const SE0 = sell; sell = function (e, idx, n) {
  const sh = shopOf(e), it = P.inv[idx]; if (!sh || !it || canTrade(e)) return SE0(e, idx, n);
  const X = gkX(), fence = SHOPS[sh].fence, med = ['potion', 'drug'].includes(ITEMS[it.id].t);
  if (!fence && med && (X.noMed[sh] === undefined ? -1 : X.noMed[sh]) >= day()) return `${eName(e)}：「你的藥，我們不收了。」`;
  if (it.st === 'si' && !fence) return `${eName(e)}翻過來看見「私」字戳：「私礦的料，這裡不收。」`;
  if (!gkFake(it) || fence || !sellPrice(e, it)) return SE0(e, idx, n);
  const sold = X.fsold.filter(v => v.sh === sh && v.d === day()).reduce((a, v) => a + v.n, 0);
  if (sold && gkRoll(GDK.DL.sameDay, 'spot')) { gkSpot(e, sh); return `${eName(e)}：「這是兌了水的。」`; }
  const what = ITEMS[it.id].n, r = SE0(e, idx, 1);   // 一份一份賣，一份擲一次
  if (!r) X.fsold.push({ sh, d: day(), n: 1, what });
  return r;
}; }
// 活獸一般店不收；鬼市的暗藥只走牙郎（照舊版的價與每日四份）
{ const BM0 = buysMult; buysMult = function (sh, it) { return it.id.startsWith('live_') ? 0 : BM0(sh, it); }; }
{ const SB0 = stallBuys; stallBuys = function (it, sh) { return sh === 'gui_dy' && !it.st && DARK.drugs.includes(it.id) ? 0 : SB0(it, sh); }; }

/* ---------- 山獵盟：活捉（野獸命三成以下、緊鄰、用捕獸夾）、活獸三天咬破籠子、鬥坑的獸籠、記仇的獵手 ---------- */
for (const m of GDK.LIVE) ITEMS['live_' + m] = { n: '籠中獸・' + FOE[m].name, t: 'goods', v: { wolf: 14, boar: 22, redboar: 64 }[m], w: 8, ic: 'parcel', desc: '用粗木籠關著的活獸。鬥坑的坑主收；一般店不收。三日內沒賣掉，牠會咬破籠子跑掉。' };
const gkCatchable = () => S.ents.find(e => e.k === 'mon' && !e.dead && GDK.LIVE.includes(e.mon) && e.hp <= e.mhp * GDK.liveHp && mdist(e, P) === 1);
function gkCatch(e) {
  if (!e || e.dead || !countItem('trap')) return false;
  takeItems('trap', 1); gkGone(e); addItem('live_' + e.mon, 1); gkX().cage.push({ id: e.mon, d: day() });
  UI.float(e.x, e.y, '活捉', '#f2b441'); log(`捕獸夾套住了${FOE[e.mon].name}的腿，你把牠塞進木籠。三日內不賣掉，牠會咬破籠子跑掉。`, 'good'); UI.refresh(); return true;
}
{ const TL0 = trapLay; trapLay = function (idx, at) { const e = !at && gkCatchable(); return e ? actRing(10, '活捉', () => gkCatch(e), { still: 1 }) : TL0(idx, at); }; }
{ const ST0 = strike; strike = function (e, o) {
  const r = ST0(e, o);
  if (e && !e.dead && !e.gkHint && GDK.LIVE.includes(e.mon) && e.hp <= e.mhp * GDK.liveHp && countItem('trap')) { e.gkHint = 1; UI.float(e.x, e.y - 0.6, '可活捉（用捕獸夾）', '#f2b441'); }
  return r;
}; }
// 鬥坑：賣進來的獸排上夜場的獸場（世界擲骰照舊，只換上場的那頭）；打完就沒了
{ const PB0 = pitBouts; pitBouts = function (d, T) {
  const L = PB0(d, T), X = S.gdark; if (!X || !X.pitB.length) return L;
  const b = L.find(q => !pitE(q.b) && FOE['pit_' + q.b]), m = b && (X.pitB.find(x => x.bout === b.id) || X.pitB.find(x => !x.bout && x.d <= d));
  if (b && m) { m.bout = b.id; if (b.w === b.b) b.w = m.id; b.b = m.id; }
  return L;
}; }
{ const PA0 = pitApply; pitApply = function (b, d) { const X = S.gdark; if (X) { const i = X.pitB.findIndex(x => x.bout === b.id); if (i >= 0) X.pitB.splice(i, 1); } return PA0(b, d); }; }
casBuilders.push((put) => put(GDK.CAGE[0], GDK.CAGE[1], O.GK_CAGE, 0));
// 記仇的獵手（舊版 dark_hunt.js FOE sl_hunter；第二版照匪徒的數值）
FOE.gk_hunter = Object.assign({}, FOE.bandit, { name: '山獵盟獵手', silver: [2, 8] });
FOE_SPR.gk_hunter = { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5434', pants: '#3a3430', hat: '#6a5a3a' };
KILL_HOOKS.push((e) => { if (e.mon !== 'gk_hunter') return; const X = gkX(); X.grudge = Math.max(X.grudge, day()) + GDK.hunt.kill; log(`你殺了山獵盟的獵手。這筆仇，盟裡又記長了 ${GDK.hunt.kill} 日。`, 'bad'); });
function gkHunter() {
  let at = null; for (let r = 7; r >= 4 && !at; r--) for (let i = 0; i < 12 && !at; i++) { const a = i / 12 * Math.PI * 2, x = Math.round(P.x + Math.cos(a) * r), y = Math.round(P.y + Math.sin(a) * r); if (inb(x, y) && passable(x, y) && !entAt(x, y)) at = [x, y]; }
  if (!at) return null;
  const e = spawnFoe('gk_hunter', at[0], at[1]); e.aw = 1; if (typeof alertFoe === 'function') alertFoe(e);
  say(e, '「盟裡記著你。」'); log('林子裡一支箭擦著你的耳朵釘進樹幹。是山獵盟的獵手：「盟裡記著你。」', 'bad'); return e;
}

/* ---------- 窯幫：私礦口（赤石廢礦的封坑木板後面；窯頭才知道、才撬得開）、報稅、帶差役查私坑 ---------- */
const gkPitK = () => K(GDK.PIT.at[0], GDK.PIT.at[1]);
const gkPitLeft = () => { const p = gkX().pit; return GDK.PIT.max - (p.d === day() ? p.n : 0); };
const gkSiN = () => P.inv.reduce((a, it) => a + (it.st === 'si' ? it.n : 0), 0);
const gkTaxFee = () => P.inv.reduce((a, it) => a + (it.st === 'si' ? it.n * GDK.KD.taxRate * (SHL_DATA.PRICES.duyin[it.id] || ITEMS[it.id].v) : 0), 0);
function gkPitUse(x, y, k, go) {
  const X = gkX(), p = X.pit;
  if (p.st === 2) return log('木板又釘回去了，上頭貼著鎮衙的封條。');
  if (guildRank('yaobang') < GDK.PIT.rank) return log('幾塊釘死的封坑木板，後面黑黝黝的，透出一股涼氣。');
  if (!go) return actRing(60, p.st ? '挖私礦' : '撬木板', () => gkPitUse(x, y, k, 1));
  if (!p.st) {
    passTime(60, {}); if (S.over) return; p.st = 1; OVAR[k] = 1; UI.float(x, y, '私礦口', '#f2b441');
    log('你撬開兩塊封坑木板：後面是窯幫的私礦口，石壁上露著赤銅。這裡挖的礦帶「私」字，不經稅卡。', 'good'); return UI.refresh();
  }
  if (gkPitLeft() <= 0) return log('今天私礦口挖得夠多了，再挖要塌。');
  passTime(60, { fat: gatherFat('ore') }); if (S.over) return;
  if (p.d !== day()) { p.d = day(); p.n = 0; } p.n++;
  addItem(GDK.PIT.item, 1, 'si'); UI.float(x, y, ITEMS[GDK.PIT.item].n + '「私」', '#f2b441');
  log(`在私礦口鑿下一塊${ITEMS[GDK.PIT.item].n}，帶著「私」字戳。報稅找鎮衙或關樓，不報就走鬼市。`, 'good'); UI.refresh();
}
function gkSync() {
  const X = gkX();
  if (mapId() === 'wild') { const k = gkPitK(); if (OB[k] === O.CLIFF || OB[k] === O.GK_PIT) { OB[k] = O.GK_PIT; OVAR[k] = X.pit.st; } }
  if (mapId() === 'guandao') { const k = K(GDK.CAGE[0], GDK.CAGE[1]); if (OB[k] === O.GK_CAGE) OVAR[k] = X.pitB.length ? GDK.LIVE.indexOf(X.pitB[0].id) + 1 : 0; }
}
WK_SYNC.push(gkSync);
// 鎮衙、關樓的人頭上：報稅、帶差役查私坑；黑買主頭上：收黑貨
Object.assign(HB, { gk_dark: ['ui_coin', '黑貨'], gk_tax: ['ui_coin', '報稅'], gk_snitch: ['dogtag', '告私坑'] });
WK_TALK.push((e) => {
  const o = [];
  if (Object.values(GKL).some(L => L.who === e.def)) o.push({ act: 'gk_dark', label: '收黑貨', extra: Object.values(GKL).filter(L => L.who === e.def).map(L => L.n).join('・'), cls: 'crime' });
  if (YAMEN.includes(e.def)) {
    const n = gkSiN(), fee = Math.ceil(gkTaxFee());
    if (n) o.push({ act: 'gk_tax', label: '報稅', extra: `私礦料 ×${n}・${fee} 兩・記號洗掉`, dis: P.gold < fee });
    if (gkX().pit.st === 1) o.push({ act: 'gk_snitch', label: '帶差役查私坑', extra: guildRank('yaobang') >= 0 ? '犯窯幫幫規・必除名' : '赤石廢礦的私礦口', cls: 'crime' });
  }
  return o;
});
WK_ON.gk_dark = function (e) { gkPanel(e); };
WK_ON.gk_tax = function (e) {
  const n = gkSiN(), fee = Math.ceil(gkTaxFee()); if (!n) return;
  if (P.gold < fee) { this.line = `「稅銀 ${fee} 兩，你帶得不夠。」`; return; }
  P.gold -= fee; if (typeof townShift === 'function') townShift('T', fee);
  for (const it of P.inv.filter(x => x.st === 'si')) { const c = it.n; removeItem(P.inv.indexOf(it), c); addItem(it.id, c, 0, it.q); }
  log(`你把私礦的帳報了，繳稅 ${fee} 兩。${n} 件礦料的記號洗掉了。`, 'good'); UI.float(e.x, e.y, '−' + fee + ' 兩', '#ffe27a');
  this.line = '「報了就是官礦，往後別讓我在稅卡上查到。」'; UI.refresh();
};
WK_ON.gk_snitch = function (e) {
  actRing(60, '帶路', () => {
    passTime(60, {}); if (S.over) return false;
    const X = gkX(); X.pit.st = 2; gkSure('yaobang', 'snitch');
    log(`你帶著${eName(e)}的人到赤石廢礦，私礦口封了回去，貼上鎮衙的封條。${guildRank('yaobang') >= 0 ? '窯幫的人很快就會知道是誰帶的路。' : ''}`, 'bad'); UI.refresh(); return true;
  });
};
// 稅卡：私礦料算逃稅（不是持贓）；照常充公、罰金照逃稅的通緝值（law.js lawChoose）
{ const CC0 = checkCharges; checkCharges = function () {
  const c = CC0(); if (lawSt().pend || !P.inv.some(i => i.st === 'si')) return c;
  const out = P.inv.some(i => i.st && i.st !== 'si') ? c.slice() : c.filter(x => x.id !== 'stolen');
  out.push({ id: 'evade_tax', dw: CHARGE.evade_tax.wang }); return out;
}; }
{ const TS0 = taxStop; taxStop = function (g) {
  const r = TS0(g); if (!r || !P.inv.some(i => i.st === 'si')) return r;
  log(`${eName(g)}翻出一塊戳著「私」字的赤銅：「私礦的料？沒報稅吧。」`, 'npc'); say(g, '「私礦的料？沒報稅吧。」'); return r;
}; }

/* ---------- 洪爐會：賣給黑攤的匠印兵器，之後出現在流寇營的箱子裡；清營時每件 0.4 追查到你 ---------- */
{ const DP0 = dyPopulate; dyPopulate = function (s, opt) {
  const r = DP0(s, opt), X = S && S.gdark; if (!X || s.kind !== 'camp') return r;
  const c = Object.values(S.cont).find(o => o.site === s.id), arms = X.arms.filter(a => !a.site).slice(0, 2);
  for (const a of arms) { a.site = s.id; if (c) c.items.push({ id: a.id, n: 1 }); }
  return r;
}; }
function gkTrace(s) {
  const X = S.gdark; if (!X) return;
  const hit = X.arms.filter(a => a.site === s.id); X.arms = X.arms.filter(a => a.site !== s.id);
  if (hit.some(() => gkRoll(GDK.trace, 'trace'))) { log('剿匪的差役在流寇營裡搜出一把刻著你匠印的兵器。', 'bad'); gkSure('honglu', 'trace'); }
}
{ const DC0 = dyCleared; dyCleared = function (s) { const on = s.st === 'on'; DC0(s); if (on && s.kind === 'camp') gkTrace(s); }; }
{ const DR0 = dyRemove; dyRemove = function (s, why) { if (s.kind === 'camp' && S.gdark) { if (why === 'cleared') gkTrace(s); else S.gdark.arms.forEach(a => { if (a.site === s.id) a.site = null; }); } return DR0(s, why); }; }

/* ---------- 每一步：找上門的人、隔天認出的假藥、跑掉的活獸、獸徑的獵手 ---------- */
function gkTick() {
  const X = gkX(), d = day();
  if (X.fd !== d) {
    X.fd = d;
    const hit = {};
    for (const v of X.fsold.filter(v => v.d < d)) for (let i = 0; i < v.n && !hit[v.sh]; i++) if (gkRoll(GDK.DL.nextDay, 'next')) hit[v.sh] = v.what;
    X.fsold = X.fsold.filter(v => v.d >= d);
    for (const sh in hit) gkFakeCaught(sh, hit[sh]);
    for (const c of X.cage.filter(c => d - c.d >= GDK.cageDays)) {
      X.cage.splice(X.cage.indexOf(c), 1); const i = P.inv.findIndex(it => it.id === 'live_' + c.id);
      if (i >= 0) { removeItem(i, 1); log(`籠子裡的${FOE[c.id].name}咬斷了木條，跑了。`, 'bad'); }
    }
  }
  const p = X.eye.find(q => q.due <= d);
  if (p && guildRank(p.f) < 0) X.eye.splice(X.eye.indexOf(p), 1);   // 自己先退了會：沒什麼好除的
  else if (p && gkCanMeet() && !S.ents.some(e => e.gkRole === 'msg' && !e.dead)) { const m = gkSpawn(p.f, 'msg'); if (m) m.gkP = p; }
  const a = mapId() === 'wild' && areaAt(P.x, P.y), inK = !!(a && a[0] === '枯骨獸徑');
  if (inK && !X.inK && X.grudge >= d && gkRoll(GDK.hunt.p, 'hunt')) gkHunter();
  X.inK = inK;
}
{ const BT0 = blackTick; blackTick = function () { BT0(); if (S && P && !S.over) gkTick(); }; }

/* ---------- 說明頁「行會的活」加暗路 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const ps = HP0(), p = ps.find(x => x[0] === '行會的活');
  if (p) p[1] += kv([['暗路', '鬼市牙郎、黑攤、坑主頭上「收黑貨」：暗藥、自己煉的藥與打的兵器、活獸（捕獸夾套住命三成以下的獸）、內丹、獸跡；窯頭撬開赤石廢礦的私礦口，私礦報稅或走鬼市。同行看見頭上亮「！」，一到三天行會的人找上門除名'],
    ['摻水', '煉藥面板的「摻水」：一份變兩份（格子上有水滴）。同一家店第二份起可能當場被看穿，隔天也可能被認出；行醫餵了沒用']]);
  return ps;
}; }
