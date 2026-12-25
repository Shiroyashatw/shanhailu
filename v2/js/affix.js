'use strict';
/* V2-HD 詞綴、未鑑定、獨有裝備。資料讀舊版 js/data.js 的 AFFIXES（15 條）、LEGENDS、RARITY；擲法照舊版 game.js newEq，鑑定照 identify。
 * 物品實例的兩個選填欄位：af＝[[詞綴代號, 值], …]、u＝1（未鑑定）。有其中一個的一件一格、不疊（game.js addItem 的 x）。
 * 裝備格另記 P.eqa（詞綴）、P.eql（落款），見 char.js；數值加總 affixSum 接在 char.js、combat.js、gather.js、beast.js 與下面幾個包一層的函式。
 * 稀有品的前綴名不另存：照詞綴算（同一件永遠同一個名字）；傳奇的名字與獨有效果照部位。 */
const AFX = SHL_DATA.AFFIXES, AF_PRE = ['霧紋', '赤石', '枯骨', '淵紋'];
const ixOf = (it) => (it && (it.af || it.u || it.by) ? Object.assign({}, it.af && { af: it.af }, it.u && { u: 1 }, it.by && { by: it.by }) : null);   // by：誰打的（skx_wi.js）
const afText = ([k, v]) => AFX[k].t.replace('{v}', v);
const afList = (it) => (it.af || []).map(afText).join('、');
// 傳奇的獨有（舊版 LEGENDS：主手、胸甲、護符各一件具名的，其他部位叫「遺物・」，效果同護符）
const uniqOf = (it) => { const I = ITEMS[it.id]; return I && I.slot && I.slot !== 'bag' && gradeOf(it) === 'legend' ? I.uniq || (SHL_DATA.LEGENDS[I.slot] || {}).unique || 'sure_retreat' : null; };   // I.uniq：自己有效果的傳奇（gear2.js）
const uniqueOn = (u) => !!P && EQ_SLOTS.some(s => P.eq[s] && uniqOf(slotIt(s)) === u);
function afName(it) {
  const I = ITEMS[it.id]; if (!I.slot || I.slot === 'bag') return I.n;
  if (it.u) return '未鑑定的' + I.n;
  const q = gradeOf(it);
  if (q === 'legend') { if (I.uniq) return I.n; const L = SHL_DATA.LEGENDS[I.slot]; return L ? L.name : '遺物・' + I.n; }
  if (q === 'rare' && it.af) return AF_PRE[it.af.reduce((h, [k, v]) => h + k.length * 7 + v, 0) % AF_PRE.length] + I.n;
  return I.n;
}
function affixSum(k) {
  if (!P || !P.eqa) return 0; let v = 0;
  for (const s of EQ_SLOTS) { const a = P.eq[s] && P.eqa[s]; if (a) for (const [id, x] of a) if (id === k) v += x; }
  return v;
}

/* ---------- 擲詞綴（舊版 newEq）：條數照品級（凡 0、良 1–2、稀 2–3、傳 2–3），同一條不重複，值在區間裡直骰 ---------- */
// bias：偏向的詞綴權重 ×3（打造、皮件，舊版 craft_forge.js affixes 的 biasW）
function afRoll(id, q, bias) {
  const I = ITEMS[id], [lo, hi] = SHL_DATA.RARITY[q].affix, n = ri(lo, hi), out = [];
  const pool = Object.keys(AFX).filter(k => !(k === 'dmg' && !I.dmg && !['ring', 'amulet', 'gloves'].includes(I.slot)) && !(AFX[k].ok && !AFX[k].ok(I, q)));   // 沒有傷害的兵甲不出「+傷害」（戒指、護符、手套除外）
  for (let i = 0; i < n && pool.length; i++) {
    const w = pool.map(k => (bias && bias[k] ? 3 : 1)); let u = rnd() * w.reduce((a, b) => a + b, 0), j = 0;
    for (; j < pool.length - 1; j++) { u -= w[j]; if (u < 0) break; }
    const k = pool.splice(j, 1)[0], r = AFX[k].r; out.push([k, ri(r[0], r[1])]);
    if (AFX[k].cl) for (let m = pool.length - 1; m >= 0; m--) if (AFX[pool[m]].cl === AFX[k].cl) pool.splice(m, 1);   // 同一類的抗性一件只出一條（elem2.js）
  }
  return out;
}
// 一件裝備照它的品級擲詞綴；unid：撿到的良品以上未鑑定（舊版 lootEq）。不是兵甲（材料、包囊）原樣回去
function eqRoll(it, unid) {
  const I = ITEMS[it.id], q = gradeOf(it); if (!I || !I.slot || I.slot === 'bag' || q === 'white') return it;
  const af = afRoll(it.id, q); if (af.length) it.af = af;
  if (unid) it.u = 1;
  return it;
}
// 打造、皮件做出來的兵甲：凡品沒有；用料的性（打造：鋒堅韌沉，皮件：厚柔輕暖）偏向舊版 eqBias 的那幾條
function afCraft(sk, out, q, res) {
  const I = ITEMS[out], B = (SHL_CRAFT_DATA.SKILLS[sk] || {}).eqBias; if (!I || !I.slot || q === 'white' || !SHL_DATA.RARITY[q]) return null;
  const bias = {}; if (B && res) for (const p in B) if ((res.pts[p] || 0) > 0) for (const a of B[p]) bias[a] = 1;
  const af = afRoll(out, q, bias); return af.length ? { af } : null;
}

/* ---------- 數值（舊版 attrVal、weaponDmg、armor、hitChance、carryCap、腳程）：包一層加上詞綴 ---------- */
// 最大生命（char.js maxHp）、疲累（fatMult）、流血抗性（combat.js）、採集（gather.js）、剝皮（beast.js）直接寫在原處
{ const A0 = attrVal; attrVal = function (id) { return A0(id) + affixSum('a_' + id); }; }
{ const W0 = weaponDmg; weaponDmg = function () { const [a, b] = W0(), f = affixSum('dmg'), m = 1 + affixSum('dmgp') / 100; return [Math.max(1, Math.round((a + f) * m)), Math.max(1, Math.round((b + f) * m))]; }; }
{ const R0 = armorVal; armorVal = function () { return R0() + affixSum('armor'); }; }
{ const H0 = hitChance; hitChance = function () { return clamp(H0() + affixSum('acc') / 100, 0.3, 0.98); }; }
{ const C0 = carryCap; carryCap = function () { return C0() + affixSum('cap'); }; }
{ const L0 = loadMult; loadMult = function (t) { return L0(t) * (1 + affixSum('spd') / 100); }; }

SELL_MULTS.push((e, it) => (it.u ? 0.4 : 1));   // 未鑑定的賣價四成（trade.js）

/* ---------- 獨有（舊版 hasUnique） ---------- */
// 鎮淵古刃：敵人蓄著重擊（下一手是重擊）時，你對牠的第一下必定會心
{ const ST0 = strike; strike = function (e, o) {
  const must = e.k === 'mon' && !e.hu && uniqueOn('crit_heavy') && foeIntent(e) === 'heavy';
  const d = ST0(e, must ? Object.assign({}, o, { must: 1 }) : o);
  if (d > 0) { e.hu = 1; if (must) log('鎮淵古刃：重擊的破綻！', 'good'); }
  return d;
}; }
// 沉淵鱗甲：打倒敵人回 8 生命
KILL_HOOKS.push((e) => { if (e.k === 'mon' && uniqueOn('kill_heal') && P.hp > 0) { const h = Math.min(8, maxHp() - P.hp); if (h > 0) { P.hp += h; UI.float(P.x, P.y, '+' + Math.round(h), '#8fd07f'); } } });
// 山海骨符與遺物：撤退率 +25%。第二版沒有撤退擲骰，換成甩掉追兵：看不到你之後放棄的時間少四分之一（beast.js LOST）
{ const MT0 = monTurn; monTurn = function (e) { if (e.aw && !e.dun && e.seen !== undefined && S.t - e.seen > LOST * 0.75 && uniqueOn('sure_retreat')) e.seen = S.t - LOST - 1; return MT0(e); }; }

/* ---------- 舊存檔：裝備格沒有 P.eqa、P.eql，照背包裡同一品級的那件補上落款 ---------- */
{ const LS0 = loadState; loadState = function (o) {
  const r = LS0(o);
  if (r && !P.eqa) { P.eqa = {}; P.eql = {}; for (const s of EQ_SLOTS) if (P.eq[s]) { const it = P.inv.find(x => x.id === P.eq[s] && gradeOf(x) === eqQ(s) && !x.u); P.eql[s] = (it && it.lk) || 0; } }
  return r;
}; }

/* ---------- 鑑定（舊版 identify）：鑑物夠就自己鑑；不夠到天星的店付錢 ---------- */
const ID_NEED = { blue: 0, rare: 25, legend: 50 }, ID_FEE = { blue: 4, rare: 12, legend: 30 }, ID_MINS = 30;
const idNeed = (it) => ID_NEED[gradeOf(it)] || 0;
const idFee = (it) => Math.ceil((ID_FEE[gradeOf(it)] || 0) * (repOf('star') >= 25 ? 0.5 : 1));   // 天星聲望 25 以上半價
function identDone(it) {
  delete it.u; it._idf = performance.now();   // 格子閃一下（grid.js .idf）
  log(`鑑定出${gradeName(gradeOf(it))}「${afName(it)}」${it.af ? '：' + afList(it) : ''}${uniqOf(it) ? '；' + SHL_DATA.UNIQUES[uniqOf(it)] : ''}。`, 'good');
  UI.float(P.x, P.y, afName(it), gradeOf(it) === 'legend' ? '#ffb040' : gradeOf(it) === 'rare' ? '#c79bff' : '#8ac8ff');
  if (typeof sfx === 'function') sfx('up');
}
// 背包裡點「鑑定」：跑條（翻來覆去地看），半小時，鑑物 +8
function selfIdent(idx) {
  const it = P.inv[idx]; if (!it || !it.u) return;
  const need = idNeed(it);
  if (need && !perk('jian', need)) { log(`看不出門道（要鑑物 ${need}）。可到天星的店付 ${idFee(it)} 兩請掌櫃鑑。`, 'bad'); return UI.refresh(); }
  actRing(ID_MINS, '鑑定', () => {
    if (!P.inv.includes(it) || !it.u) return;
    if (!passTime(ID_MINS, { safe: 1 })) { if (!S.over) log('你被打斷了，沒看出什麼。', 'bad'); return; }
    gainProf('jian', 8, need); identDone(it);
    invPanel(); PANEL.sel = invKey(it); renderPanel();
  });
}
// 天星分號、天星關市的掌櫃：頭上一顆「鑑定」，點開一格一格付錢鑑（舊版 B.identify）
const idShop = (e) => { const sh = e && e.k === 'npc' && DEF[e.def].shop; return sh && (SHL_DATA.BUILDINGS[sh] || {}).identify ? sh : null; };
WK_TALK.push((e) => {
  if (!idShop(e)) return [];
  const n = P.inv.filter(x => x.u).length;
  return [{ act: 'ident', label: '鑑定', extra: n ? `${n} 件未鑑定・良 ${Math.ceil(4 * (repOf('star') >= 25 ? .5 : 1))}／稀 ${idFee({ id: 'mail', q: 'rare' })}／傳 ${idFee({ id: 'mail', q: 'legend' })} 兩` : '身上沒有未鑑定的', dis: !n }];
});
WK_ON.ident = function (e) { const m = canTrade(e); if (m) this.line = m; else identPanel(e); };
HB.ident = ['scroll', '鑑定'];
function identPanel(e) {
  const sh = idShop(e);
  openPanel({ live: 1, got: [], sel: null, msg: '',
    list() { return P.inv.filter(x => x.u); },
    render() {
      const L = this.list(), it = P.inv.includes(this.sel) && this.sel.u ? this.sel : null, fee = it && idFee(it);
      const g = gridHTML(L, { act: 'pick', arg: (x) => P.inv.indexOf(x), br: (x) => idFee(x), no: (x) => idFee(x) > P.gold, sel: (x) => x === it, tip: (x) => `鑑定 ${idFee(x)} 兩`, rows: 2 });
      const d = this.got.length ? `<h3 class="sec">剛鑑定的</h3>${gridHTML(this.got, { rows: 1 })}` : '';
      const why = this.msg ? `<span class="bad">${esc(this.msg)}</span>` : it && fee > P.gold ? `<span class="bad">銀兩不夠：要 ${fee} 兩，身上 ${P.gold} 兩</span>` : '';
      const bar = gbarHTML(it, it ? optHTML({ act: 'pay', arg: P.inv.indexOf(it), label: '鑑定', extra: fee + ' 兩', dis: fee > P.gold }) : '', why || (it ? '' : L.length ? '點一件選取，再按「鑑定」；雙擊直接鑑。' : '身上沒有未鑑定的東西了。'));
      const price = `良品 ${idFee({ id: 'mail', q: 'blue' })}、稀有 ${idFee({ id: 'mail', q: 'rare' })}、傳奇 ${idFee({ id: 'mail', q: 'legend' })} 兩${repOf('star') >= 25 ? '（天星聲望 25 以上，已半價）' : '；天星聲望 25 以上半價'}`;
      return { title: `請掌櫃鑑定<small>銀兩 ${P.gold}</small>`, body: `${L.length ? g : ''}${d}<p class="note">${price}。鑑物熟練夠的話也可以在背包裡自己看。</p>${bar}${keyLine('', '鑑定')}` };
    },
    dbl() { if (this.sel) this.on.pay.call(this, P.inv.indexOf(this.sel)); },
    key(c) {
      if (c === 'Enter' || c === 'NumpadEnter') { this.dbl(); renderPanel(); return true; }
      const L = this.list(), n = gridStep(c, L.length, L.indexOf(this.sel)); if (n === null) return false;
      this.sel = n < 0 ? null : L[n]; this.msg = ''; renderPanel(); gridScroll(); return true;
    },
    on: { pick(i) { this.sel = P.inv[+i] || null; this.msg = ''; },
      pay(i) {
        const it = P.inv[+i]; if (!it || !it.u) return;
        const why = canTrade(e); if (why) { this.msg = why; return; }
        const fee = idFee(it); if (P.gold < fee) { this.msg = `銀兩不夠，鑑定要 ${fee} 兩。`; return; }
        P.gold -= fee; S.cash[sh] = shopCash(sh) + fee; if (typeof sfx === 'function') sfx('coin');
        if (typeof facRep === 'function') facRep('star', r2(fee / 50), '鑑定', 1);
        identDone(it); this.got.unshift(it); this.msg = ''; this.sel = this.list()[0] || null;
        say(e, gradeOf(it) === 'legend' ? '「……這東西，你從哪裡弄來的？」' : gradeOf(it) === 'rare' ? '「好東西。收好了。」' : '「尋常貨色，倒也實用。」');
      } } });
}

/* ---------- 說明卡、格子記號（grid.js 呼叫） ---------- */
const afMark = (it) => (typeof yqMark === 'function' ? yqMark(it) : '') + (it.u ? '<i class="afu">？</i>' : it.af || uniqOf(it) ? '<i class="afm"></i>' : '');
const afCls = (it) => (it.u ? ' afu-c' : '') + (it._idf && performance.now() - it._idf < 1500 ? ' idf' : '');
function afTip(it) {
  if (it.u) return `\n<span class="aft">未鑑定：看不出詞綴，不能穿，價值四成。鑑物 ${idNeed(it)} 以上可自己鑑，或到天星的店付 ${idFee(it)} 兩。</span>`;
  const u = uniqOf(it);
  return (it.af || []).map(a => `\n<span class="afl">${afText(a)}</span>`).join('') + (u ? `\n<span class="afx">${SHL_DATA.UNIQUES[u]}</span>` : '');
}
const afBrief = (it) => (it.u ? '・未鑑定' : [ITEMS[it.id].tr, uniqOf(it) && SHL_DATA.UNIQUES[uniqOf(it)], it.af && afList(it)].filter(Boolean).map(t => '・' + t).join(''));   // tr：物品自己的特性（gear2.js）
document.head.insertAdjacentHTML('beforeend', `<style>
.gc .afm { position: absolute; right: 3px; top: 3px; width: 6px; height: 6px; transform: rotate(45deg); background: var(--q, #8ac8ff); box-shadow: 0 0 0 1px #000; pointer-events: none; }
.gc .afu { position: absolute; right: 2px; top: 0; font: 700 13px/1.1 var(--f-ui); font-style: normal; color: #f2d04a; text-shadow: 1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000; pointer-events: none; }
.gc.afu-c img { filter: brightness(.55) sepia(.5); }
.gc.idf { animation: idf 1.2s ease-out; }
@keyframes idf { 0% { box-shadow: 0 0 0 3px #fff6c8, 0 0 14px 4px var(--q, #f2d04a); background: #4a4224; } 100% { box-shadow: none; } }
#gtip .afl { color: #8ac8ff; } #gtip .afx { color: #f2b53c; } #gtip .aft { color: #d8cfb8; font-size: 12px; }
@media (prefers-reduced-motion: reduce) { .gc.idf { animation: none; outline: 2px solid #f2d04a; } }
</style>`);
