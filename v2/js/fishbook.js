'use strict';
/* V2-8T 魚譜（接在 fish.js 與各地的 *_food.js 後面）：每尾擲長度、記第一尾與最大一尾、破紀錄、一區集滿得釣具、魚拓與魚拓框、勢力面板（J）的「魚譜」頁。
 * 存檔（用到才建，舊存檔從現在記起）：S.fish.bk = { 魚: { d 第幾日第一尾, m 在哪張圖, n 共幾尾, l 最大幾分, lm 哪張圖, ld 第幾日, tuo 可以拓的那尾幾分 } }、S.fish.tk = { 區: 1 領過釣具 }。
 * 長度以「分」存（10 分＝1 寸、100 分＝1 尺）。測試鉤：FISH_FORCE.len 指定長度。釣具的作用在 fish.js（fishGear），圖在 art_fishbook.js。 */
Object.assign(O, { XT_TUO: 8900 });

/* ---------- 六區的魚與長度範圍（分）、集滿得的釣具 ---------- */
const XT_BOOK = {
  xi: { n: '西山', g: 'xt_qipiao', f: { fish_small: [20, 55], river_fish: [50, 130], fish_carp: [100, 260], fish_eel: [120, 320], fish_silver: [60, 160], xsa_lifish: [90, 240], xsb_sao: [80, 210], xsb_ranyi: [70, 180], xsb_shiban: [25, 70], xsb_xia: [10, 28] } },
  bei: { n: '北山', g: 'xt_guogou', f: { dh_zun: [80, 200], dh_huang: [200, 520], dh_heluo: [110, 290], bsx_hua: [60, 160], bsx_xi: [90, 230], bsx_yi: [120, 300] } },
  dong: { n: '東山', g: 'xt_sixian', f: { dsx_zhuxi: [15, 45], dsx_zhen: [40, 110], dsx_yong: [130, 340], dsx_zhubie: [60, 150] } },
  nan: { n: '南山', g: 'xt_chaowang', f: { qq2_ru: [70, 190], nsa_lu: [140, 360], nsa_riban: [30, 90], nsb_banyu: [70, 210], nsb_wenyao: [80, 220] } },
  hai: { n: '海外', g: 'xt_beizhui', f: { hs2_inkfish: [50, 140], hwx_eel: [130, 340], hwx_puffer: [40, 110], hwx_flyfish: [50, 130], hwx_squid: [60, 200] } },
  klx: { n: '崑崙', g: 'xt_ling', f: { klx_wuzun: [70, 180], klx_banyu: [60, 170], klx_sao: [150, 380] } }
};
const XT_LEN = { fish_red: [120, 280] };   // 赤鱗一季才一尾：記長度，不算進集滿
for (const r in XT_BOOK) { for (const id in XT_BOOK[r].f) if (!FISH_KINDS[id] && !ITEMS[id]) delete XT_BOOK[r].f[id]; Object.assign(XT_LEN, XT_BOOK[r].f); }
const xtRegOf = (id) => Object.keys(XT_BOOK).find(r => XT_BOOK[r].f[id]) || 'xi';
const XT_RODN = 3;   // 集滿幾區得紫竹長竿
const xtLenT = (l) => (l >= 100 ? `${Math.floor(l / 100)} 尺${l % 100 >= 10 ? ` ${Math.floor(l % 100 / 10)} 寸` : ''}` : `${Math.floor(l / 10)} 寸${l % 10 ? ` ${l % 10} 分` : ''}`);
const xtBk = () => (S.fish && S.fish.bk) || {};

Object.assign(ITEMS, {
  xt_qipiao: { n: '漆漂', t: 'tool', v: 10, w: 0, ic: 'fi_rod', desc: '紅白兩截的漆木浮漂。帶在身上，沒上餌的時候魚也肯來咬。' },
  xt_guogou: { n: '骨鉤', t: 'tool', v: 10, w: 0, ic: 'fi_rod', desc: '北地磨的骨鉤，倒刺深，不容易脫。帶在身上，拉竿多一回合。' },
  xt_sixian: { n: '青絲線', t: 'tool', v: 10, w: 0, ic: 'fi_rod', desc: '扶桑的絲搓成的釣線。帶在身上，拉竿時線多撐一格。' },
  xt_chaowang: { n: '竹抄網', t: 'tool', v: 10, w: 1, ic: 'fi_rod', desc: '長柄竹圈的小網。帶在身上，拉竿時魚少拉一格就上岸。' },
  xt_beizhui: { n: '貝墜', t: 'tool', v: 10, w: 0, ic: 'fi_rod', desc: '海貝磨的墜子，沉得穩。帶在身上，釣到水草破靴的少一半。' },
  xt_ling: { n: '竿梢銅鈴', t: 'tool', v: 10, w: 0, ic: 'fi_rod', desc: '拇指大的銅鈴，魚一碰就響。帶在身上，等魚的工夫少兩成半。' },
  xt_tuo: { n: '魚拓', t: 'goods', v: 12, w: 0, ic: 'fi_rod', desc: '破紀錄的那尾，抹墨拓在紙上。家裡有魚拓框就能掛起來。' }
});

/* ---------- 上岸就量：第一尾、破紀錄、集滿 ---------- */
let XT_FX = null;   // 等面板關了才放的一圈金光 { t0, t 字 }
function xtRoll(id, sp) {
  const f = fishF('len'); if (f) return f;
  const [a, b] = XT_LEN[id], u = Math.min(1, Math.pow(rnd(), 1.6) + (sp && sp.deep ? 0.2 : 0));   // 大的少；深水的大一截
  return Math.round(a + (b - a) * u);
}
function xtRecord(id, sp) {
  if (!XT_LEN[id]) return;
  const F = fishS(), B = F.bk || (F.bk = {}), l = xtRoll(id, sp), nm = ITEMS[id].n, [lo, hi] = XT_LEN[id], o = B[id];
  const mark = (q) => { q.l = l; q.lm = mapId(); q.ld = day(); if (l >= lo + (hi - lo) * 0.7 || (FISH_KINDS[id] && FISH_KINDS[id].big)) q.tuo = l; };
  if (!o) {
    mark(B[id] = { d: day(), m: mapId(), n: 1 });
    log(`記進魚譜：${nm}，${xtLenT(l)}。（J 面板「魚譜」）`, 'good'); xtFull(xtRegOf(id)); XT_FX = { t: xtLenT(l) }; return;
  }
  o.n++;
  if (l <= o.l) { XT_FX = { t: xtLenT(l), low: 1 }; return; }
  const old = o.l; mark(o); XT_FX = { t: xtLenT(l) + '！' };
  log(`破紀錄！${nm} ${xtLenT(l)}，比之前那尾（${xtLenT(old)}）還長。${o.tuo ? `在背包點${nm}，可以做成魚拓。` : ''}`, 'good');
}
const xtGot = (r) => Object.keys(XT_BOOK[r].f).filter(id => xtBk()[id]).length;
const xtDone = (r) => xtGot(r) >= Object.keys(XT_BOOK[r].f).length;
function xtFull(r) {
  const F = fishS(), T = F.tk || (F.tk = {}); if (T[r] || !xtDone(r)) return;
  T[r] = 1; addItem(XT_BOOK[r].g, 1);
  log(`${XT_BOOK[r].n}的魚釣齊了！得了一樣釣具：${ITEMS[XT_BOOK[r].g].n}。${ITEMS[XT_BOOK[r].g].desc}`, 'good');
  if (Object.keys(T).length === XT_RODN && !countItem('xt_rod')) { addItem('xt_rod', 1); log(`釣齊了三區的魚，老釣客把一支紫竹長竿送給了你。${ITEMS.xt_rod.desc}`, 'good'); }
}
{ const L0 = fishLand; fishLand = function (id, sp) { const r = L0.apply(this, arguments); xtRecord(id, sp); return r; }; }
WK_FX.push((now) => {
  if (!XT_FX || PANEL) return;
  if (!XT_FX.t0) { XT_FX.t0 = now; UI.float(P.x, P.y, XT_FX.t, XT_FX.low ? '#cfe6f2' : '#ffe08a'); }
  const k = (now - XT_FX.t0) / 900; if (k >= 1 || XT_FX.low) { XT_FX = null; return; }
  const cx = P.x * 16 + 8 - camx, cy = P.y * 16 + 10 - camy;
  for (const d of [0, 0.25]) { const q = k - d; if (q > 0) cdRing(vg, cx, cy, 6 + q * 18, 3 + q * 9, q < 0.4 ? '#fff4c0' : '#ffd75a', q * 0.9, 7); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, r = 6 + k * 16; R(vg, i % 2 ? '#8ad8f4' : '#fff4c0', Math.round(cx + Math.cos(a) * r), Math.round(cy - 6 + Math.sin(a) * r * 0.6 - k * 6 + k * k * 10), 2, 2); }
});

/* ---------- 魚拓：背包裡點那種魚「做魚拓」（黃紙 1、墨 1，魚不少） ---------- */
const xtTuoOf = (it) => { const [id, l] = String((it && it.by) || '').split(':'); return ITEMS[id] ? [id, +l] : null; };
{ const N0 = afName; afName = function (it) { const q = it && it.id === 'xt_tuo' && xtTuoOf(it); return q ? `${ITEMS[q[0]].n}魚拓（${xtLenT(q[1])}）` : N0(it); }; }
{ const a0 = itemActs; itemActs = function (it) { const a = a0(it), o = it && !it.st && xtBk()[it.id]; if (o && o.tuo) a.push(['xt_tuo', '做魚拓']); return a; }; }
{ const i0 = invPanel; invPanel = function () { i0(); if (PANEL && PANEL.on) PANEL.on.xt_tuo = function () { const it = P.inv[this.selIdx()]; if (it) xtMakeTuo(it.id); if (this.selIdx() < 0) this.sel = null; UI.refresh(); }; }; }
function xtMakeTuo(id) {
  const o = xtBk()[id]; if (!o || !o.tuo || !countItem(id)) return false;
  if (!countItem('huangzhi') || !countItem('ink')) { log('做魚拓要黃紙一張、墨一錠，紙墨鋪有賣。', 'bad'); return false; }
  const l = o.tuo; takeItems('huangzhi', 1); takeItems('ink', 1); delete o.tuo; addItem('xt_tuo', 1, 0, 0, 0, { by: `${id}:${l}` }); passTime(20);
  log(`你把${ITEMS[id].n}抹上墨，拓在紙上：${xtLenT(l)}，鱗片一片不少。`, 'good'); return true;
}
HM_SHOWW.tuo = '魚拓';
{ const f0 = homeShowFits; homeShowFits = function (D, it) { return D.showKind === 'tuo' ? !!it && it.id === 'xt_tuo' : f0(D, it); }; }
homeFurn({ id: 'xt_tuo', n: '魚拓框', o: O.XT_TUO, price: 40, comfort: 3, cat: 'show', show: 1, showKind: 'tuo', t: '竹框裱一張素紙，掛一幅魚拓' });

/* ---------- 勢力面板（J）「魚譜」頁：照懸賞錄（bounty2.js），一種魚一格，沒釣過的是剪影 ---------- */
FAC_TABS.splice(FAC_TABS.indexOf('見聞錄'), 0, '魚譜');
const XT_ALL = Object.values(XT_BOOK).flatMap(R => Object.keys(R.f)).concat('fish_red');
function xtBookHTML(sel) {
  const B = xtBk(), T = (S.fish && S.fish.tk) || {}, o = B[sel], mn = (m) => (MAPS[m] && MAPS[m].name) || m;
  const list = Object.keys(XT_BOOK).map(r => { const ids = Object.keys(XT_BOOK[r].f).concat(r === 'xi' ? ['fish_red'] : []), G = ITEMS[XT_BOOK[r].g];
    return `<h4>${XT_BOOK[r].n}<span>${xtGot(r)}/${Object.keys(XT_BOOK[r].f).length}</span></h4>` + cellsHTML(ids.map(id => B[id]
      ? { ic: itemIconURL(id), n: esc(ITEMS[id].n), tip: `最大 ${xtLenT(B[id].l)}`, act: 'xtb', arg: id, sel: id === sel, br: '' }
      : { ic: itemIconURL(id), n: '？？？', tip: typeof VH_FISH !== 'undefined' && VH_FISH[id] || '還沒釣到過', dim: 1 }).concat([{ ic: itemIconURL(XT_BOOK[r].g), n: G.n, tip: T[r] ? '集滿得的' : '集滿這區得這一樣', dim: !T[r] }]), 0); }).join('');
  const tx = o ? `<img class="pt" src="${itemIconURL(sel)}" alt=""><h3>${esc(ITEMS[sel].n)}</h3><p>${esc(ITEMS[sel].desc || '')}</p><dl><dt>最大</dt><dd>${xtLenT(o.l)}（第 ${o.ld} 日・${esc(mn(o.lm))}）</dd><dt>第一尾</dt><dd>第 ${o.d} 日・${esc(mn(o.m))}</dd><dt>共</dt><dd>${o.n} 尾</dd></dl>`
    : '<p class="note">還沒釣到過魚。帶釣竿站在岸邊，對著水面的魚影撞上去。</p>';
  return `<div class="jwhd"><b>魚譜 ${XT_ALL.filter(id => B[id]).length}／${XT_ALL.length}</b><span>集滿一區得一樣釣具，集滿三區得長竿</span></div><div class="jwcx xlbk"><div class="cl">${list}</div><div class="tx">${tx}</div></div>`;
}
{ const T0 = facTabsHTML; facTabsHTML = (pg) => T0(pg).replace('>魚譜<', `>魚譜 ${XT_ALL.filter(id => xtBk()[id]).length}／${XT_ALL.length}<`); }
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'fish' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, me = () => FAC_TABS.indexOf('魚譜'), B = xtBk(); if (tab === 'fish') PANEL.pg = me();
  PANEL.xtSel = XT_ALL.filter(id => B[id]).sort((a, b) => B[b].ld - B[a].ld)[0] || null;
  PANEL.render = function () { return this.pg !== me() ? r0.call(this) : { title: '勢力', cls: 'wide fac', body: facTabsHTML(this.pg) + xtBookHTML(this.xtSel) }; };
  PANEL.on.xtb = function (id) { this.xtSel = id; };
  renderPanel();
}; }

/* ---------- 紫竹長竿：招搖鎮魚市（另兩個來處：魚會頭名 fishmeet.js、集滿三區） ---------- */
if (SHOPS.zy_fish) SHOPS.zy_fish.stock.push(['xt_rod', 1, 180]);
{ const H0 = helpPages; helpPages = function () { return H0().map(([a, h]) => [a, a === '釣魚' ? h.replace('<b>賣魚</b>', '<b>魚譜</b><span>勢力面板（J）：每尾都量長短，集滿一區得一樣釣具；破紀錄的在背包「做魚拓」，掛進家裡的魚拓框</span><b>賣魚</b>') : h]); }; }
