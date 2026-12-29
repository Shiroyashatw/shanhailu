'use strict';
/* 第 48 批 8U 家宅第二輪：牆面與地板、熟人上門、舒適在白天的好處、賣房、水井。底子在 home.js、home_furn.js；牆與地板的畫在 art_home3.js。
 * 存檔（都是用到才有，舊存檔照原樣）：S.home.s[宅地].wl、.fl 牆面、地板的代號；
 *   S.home.vd 最近哪幾天有人來過；S.home.v 正在上門的人 { d 誰, s 哪一處, x, y 站哪, f 看哪件家具, t 幾點出門, u 待到幾點（到了才有）, c 說過的評語, n 說過幾句 }；S.home.kp 寄放的家具（賣房時沒處放、又不能折現的）。 */
const XU_N = {
  // 上門：交情、宅子的舒適級、幾點到幾點出門、路最遠幾步；每半小時擲一次，像樣的宅子 P0，每高一級多 P1；一週最多 WEEK 次、待 STAY 分、多熟 AFF、帶禮的機會
  AFF: 30, LV: 1, H: [8, 18], FAR: 90, P0: .2, P1: .08, WEEK: 2, STAY: 40, UP: 2, GIFT: .4,
  // 舒適到某級之後（照 HOME_N.LV 的序號）：失敗率乘多少、品級升一級的機會多多少、歇一小時多消多少疲累、多回多少血、留在家的寵物年資一天多幾天
  DAY: [null, null, { bad: .85, up: .03, fat: 2, hp: 2, yd: .1 }, { bad: .75, up: .05, fat: 4, hp: 4, yd: .15 }, { bad: .6, up: .08, fat: 6, hp: 6, yd: .2 }, { bad: .5, up: .12, fat: 8, hp: 8, yd: .3 }],
  // 賣房：房價 ×（BASE＋繁榮／PER），夾在 MIN–MAX（買房最多打八折，MAX 要比它低）；沒有市面的地方算 P 分；家具折現
  SELL: { BASE: .45, PER: 250, MIN: .5, MAX: .75, P: 35, FURN: .5 }
};

/* ---------- 牆面與地板：佈置的「牆地」那一類 ---------- */
// id 代號（寫進存檔）；k 哪一種（wl 牆、fl 地板）；i 第幾款（art_home3.js XU_WALL、XU_FLOOR）；i 是 −1 的是換回原本的，換過才列出來
const xuSkinDef = (id, k, i, n, price, comfort, t) => { HOME_FURN[id] = { id, n, o: k === 'wl' ? (i < 0 ? O.XU_W : O.XU_W0 + i) : i < 0 ? O.XU_F : O.XU_F0 + i, skin: k, i, price, comfort, t, size: [1, 1], rot: false, cat: 'skin', where: 'in', tiers: null, local: false }; };
[['xw_plaster', '粉牆腰板', 80, 3, '米白粉牆，下半截蜜色木板'], ['xw_bamboo', '青竹牆', 100, 3, '一根根青竹排成的牆，南方的做法'], ['xw_ochre', '赭土牆', 100, 3, '暖橘的泥牆，畫一道連山紋，西邊的做法'],
  ['xw_pine', '松木牆', 120, 4, '圓木疊的牆，北邊人家擋風用'], ['xw_wave', '海浪牆', 140, 4, '一層一層的藍浪，東邊水鄉的花樣'], ['xw_bloom', '桃花牆', 160, 5, '粉牆上散著桃花，青丘傳來的花樣']]
  .forEach(([id, n, p, c, t], i) => xuSkinDef(id, 'wl', i, n, p, c, t));
[['xf_wood', '拼花木地', 100, 3, '一橫一直拼的蜜色木條'], ['xf_clay', '紅陶花磚', 100, 3, '灰窯燒的花磚，一塊素一塊花'], ['xf_slate', '青石磚地', 120, 3, '大塊青石，四角嵌白石'],
  ['xf_mat', '藺草蓆', 120, 4, '鋪滿屋的草蓆，深綠布邊'], ['xf_felt', '暖氈地', 150, 4, '奶油色的厚氈，織著紅菱花'], ['xf_wave', '海紋磚', 160, 5, '青綠的圓浪一片疊一片']]
  .forEach(([id, n, p, c, t], i) => xuSkinDef(id, 'fl', i, n, p, c, t));
xuSkinDef('xw_0', 'wl', -1, '原本的牆', 0, 0, '拆掉牆面，換回原本的樣子');
xuSkinDef('xf_0', 'fl', -1, '原本的地', 0, 0, '拆掉地板，換回原本的樣子');
HM_TABS.splice(5, 0, ['牆地', ['skin']]);

const xuPicked = (sid) => { const D = HM_ED && HM_ED.sid === sid ? hmSelDef() : null; return D && D.skin ? D : null; };
// 這處宅子現在畫哪一款（沒換過回 null）；佈置時挑著哪一款牆就先畫成那一款（地板的試看在 xuFloorTry）
function xuSkin(sid, k) {
  const R = homeRec(sid); if (!R) return null; const D = k === 'wl' && xuPicked(sid), E = D && D.skin === k ? D : HOME_FURN[R[k]];
  return E && E.i >= 0 ? E : null;
}
// 試看地板：整張地面重畫一次要半秒以上，試看只抄一份現成的、把屋裡那幾格蓋上去；換上才真的重畫
let XU_TRY = null;
function xuFloorTry(D) {
  renderGround(); if (!D) { XU_TRY = null; return; }
  const s = hmSite(), T = homeTier(s), st = (HOME_STYLE[s.style] || HOME_STYLE.plain).floor, now = xuFloor(s, st), to = D.i < 0 ? st : G.XU_F0 + D.i, nb = [to, to, to, to];
  GROUND = XU_TRY = GROUND.map((c0, i) => {
    const [c, g] = XU_TRY ? [XU_TRY[i], XU_TRY[i].getContext('2d')] : mkc(c0.width, c0.height); g.drawImage(c0, 0, 0);
    for (let y = s.y; y < s.y + (T.house || T.h); y++) for (let x = s.x; x < s.x + T.w; x++) if (GR[K(x, y)] === now) drawGround(g, to, x * 16, y * 16, x, y, nb);
    return c;
  });
}
const xuFloor = (s, g) => { const D = xuSkin(s.id, 'fl'); return D ? G.XU_F0 + D.i : g; };   // home.js homeBuildSite、homeGKey 叫
// 牆：屋裡看得到的那幾排換牆面的底色與花樣，牆頂照原來；朝街那一排（屋子最南一排）不動
{ const H0 = homeStyleAt; homeStyleAt = function (tx, ty) {
  const st = H0(tx, ty), s = HOME_SITES.find(q => q.map === CUR_MAP && homeIn(q, tx, ty)), D = s && xuSkin(s.id, 'wl'), T = D && homeTier(s);
  return !D || ty >= s.y + (T.house || T.h) - 1 ? st : { wall: st ? st.wall : WALLPAL[O.WALL_S], xu: D.i };
}; }
{ const S0 = homeShop; homeShop = function (s) {
  const R = homeRec(s.id) || {}; return S0(s).concat(['wl', 'fl'].filter(k => R[k]).map(k => HOME_FURN[k === 'wl' ? 'xw_0' : 'xf_0']));
}; }
{ const W0 = homeWhy; homeWhy = function (s, D, x, y, r, skip) {
  const R = homeRec(s.id);
  if (D.skin) return (R[D.skin] || '') === (D.i < 0 ? '' : D.id) ? '現在就是這一款' : '';
  if (D.id === 'xu_well') {
    if (R.f.some((f, i) => f[0] === 'xu_well' && i !== skip)) return '一處宅子一口井就夠';
    if (homeTier(s).house && y < s.y + homeTier(s).house) return '要打在院子裡';
  }
  return W0(s, D, x, y, r, skip);
}; }
{ const P0 = homePlace; homePlace = function (sid, fid, x, y, r, from) {
  const D = HOME_FURN[fid], s = HOME_BY[sid], R = homeRec(sid); if (!D || !D.skin || !s || !R) return P0.apply(this, arguments);
  const why = homeWhy(s, D); if (why) return why; if (P.gold < D.price) return `銀兩不夠，差 ${D.price - P.gold} 兩`;
  P.gold -= D.price; if (D.i < 0) delete R[D.skin]; else R[D.skin] = D.id; homeSync(); return '';
}; }
{ const C0 = homeComfort; homeComfort = function (sid) { const R = homeRec(sid), c = C0(sid); return R ? c + ['wl', 'fl'].reduce((n, k) => n + ((HOME_FURN[R[k]] || {}).comfort || 0), 0) : c; }; }
// 挑到哪一款就先換給你看，放下手就換回來
{ const B0 = hmBarRender; let last = ''; hmBarRender = function () {
  B0(); const D = HM_ED && xuPicked(HM_ED.sid), k = D ? D.id : '', is = (id, w) => (HOME_FURN[id] || {}).skin === w; if (k === last) return;
  const a = last; last = k; if (!S || !P) return;
  if (is(a, 'wl') || is(k, 'wl')) homeSync(); if (is(a, 'fl') || is(k, 'fl')) xuFloorTry(is(k, 'fl') ? D : null);
}; }
{ const D0 = hmDo; hmDo = function (c) {
  const D = hmSelDef(); D0(c); if (HM_ED && D && D.skin && c === 'place' && /^放好了/.test(HM_ED.msg)) { HM_ED.msg = `換成${D.n}了${D.price ? `（${D.price} 兩）` : ''}`; if (D.i < 0) HM_ED.sel = null; hmBarRender(); }
}; }
{ const H0 = hmHint; hmHint = function () {
  const D = hmSelDef(); if (!D || !D.skin) return H0(); const why = hmWhyNow();
  return (HM_ED.msg ? HM_ED.msg + '　｜　' : '') + `${D.n}${D.price ? `（${D.price} 兩）` : ''}：` + (why ? `⟦${why}⟧` : '先換給你看') + '　Enter 或點一下換上　Q、E 看別款　Esc 或右鍵不換';
}; }
{ const D0 = hmDraw; hmDraw = function (now) {
  const D = hmSelDef(); if (!D || !D.skin) return D0(now); const s = hmSite();
  vg.save(); vg.setLineDash([3, 3]); vg.strokeStyle = hmWhyNow() ? '#ff5a4a' : '#6fdc6f'; vg.strokeRect(s.x * 16 - camx + .5, s.y * 16 - camy + .5, s.w * 16 - 1, (homeTier(s).house || s.h) * 16 - 1); vg.restore();
}; }

{ const T0 = TIPS.home; TIPS.home = (w) => {
  const D = HOME_FURN[String(w || '').slice(2)]; if (!D || !D.skin) return T0(w);
  return { t: D.n, what: D.t + '。', now: `${D.comfort ? `舒適 +${D.comfort}・` : ''}整間屋的${D.skin === 'wl' ? '牆面' : '地板'}一起換`, fix: D.price ? `${D.price} 兩，換上那一刻才收錢${P.gold < D.price ? `（銀兩不夠，差 ${D.price - P.gold} 兩）` : ''}` : '不收錢' };
}; }

/* ---------- 水井：中宅打在屋裡、大宅打在院子；在自己家裡就算身邊有水（煮食、煉藥、澆田、裝水囊） ---------- */
homeFurn({ id: 'xu_well', n: '水井', o: O.HM_XU_WELL, price: 180, comfort: 3, cat: 'decor', where: 'any', tiers: ['mid', 'big'], t: '自家的井：煮食、澆田、裝水囊都不用出門',
  use() {
    P.sat = Math.min(100, P.sat + 2); const fire = elHas(P, 'fire'), sk = countItem('waterskin'); if (fire) elOn(P, 'wet', P); if (sk) fmS().skin = 2;
    log((fire ? '你舀起一桶井水從頭澆下，身上的火滅了。' : '你喝了一口自家的井水。') + (sk ? '水囊也裝滿了。' : '')); endTurn();
  },
  hint: () => ({ how: '撞上去', act: elHas(P, 'fire') ? '澆熄身上的火' : '喝水、裝水囊', t: '', st: '', off: false }) });
const xuWell = () => { const s = homeHere(); return !!s && homeRec(s.id).f.some(f => f[0] === 'xu_well'); };
{ const F0 = fmNearWater; fmNearWater = function (x, y) { return F0(x, y) || xuWell(); }; }
{ const W0 = waterHere; waterHere = function () { return W0() || xuWell(); }; }

/* ---------- 舒適在白天的好處 ---------- */
const xuDay = (sid) => (homeMine(sid) && XU_N.DAY[homeLevel(sid)]) || null;
const xuDayText = (lv) => { const d = XU_N.DAY[lv]; return d ? `在家做東西失手少 ${Math.round((1 - d.bad) * 100)}%、品級易升 ${Math.round(d.up * 100)}%；歇一小時疲累再 −${d.fat}、多回 ${d.hp} 血；在家的寵物年資一天多 ${d.yd} 天` : ''; };
const xuCraft = (c) => (/^home_/.test(c.place || '') ? xuDay(c.place.slice(5)) : null);
{ const S0 = craftStation; craftStation = function (c) { const st = S0(c), d = xuCraft(c); return d ? Object.assign({}, st, { mut: (st.mut || 0) + d.up }) : st; }; }
{ const P0 = craftPlan; craftPlan = function (c) { const p = P0(c), d = xuCraft(c); if (d) p.pOk = 1 - (1 - p.pOk) * d.bad; return p; }; }
{ const R0 = rest; rest = function () {
  const t0 = S.t, s = homeHere(), r = R0.apply(this, arguments), d = s && xuDay(s.id); if (!d || S.over || S.t - t0 < 60) return r;
  P.fat = Math.max(0, P.fat - d.fat); if (P.sat > 0) P.hp = Math.min(maxHp(), P.hp + d.hp); UI.refresh(); return r;
}; }
const xuPetYd = (sid) => (xuDay(sid) || { yd: 0 }).yd;   // pet2.js xmDaily 叫：跟窩的加成相加，不相乘
// 離下一級還差幾分（這一等宅子到頂了回 0）
function xuNext(sid) { const lv = homeLevel(sid); return lv >= homeTier(HOME_BY[sid]).cap ? 0 : HOME_N.LV[lv + 1][1] - homeComfort(sid); }

/* ---------- 熟人上門 ---------- */
// 評語：[家具代號或判斷, 一句]。判斷拿到 (家具, 架上的東西數)；每句 20 字內，看到什麼說什麼
const XU_SAY = [
  [(D) => /^cup_|獎盃|獎座/.test(D.id + D.n) || (D.item && D.price === 0), '這座獎盃是你贏的？了不起！'], [(D) => D.n.includes('魚拓'), '好大一條魚！拓得真清楚。'], [(D) => /^tr_/.test(D.id), '這東西是你打倒的？我腿都軟了。'],
  ['xm_wo', '這窩軟綿綿的，牠睡得真香吧。'], ['xm_pen', '食盆添得滿滿的，牠有福氣。'], [(D, n) => D.showKind === 'book' && n > 0, '你也讀書？改天借我一本。'], [(D, n) => D.showKind === 'book' && !n, '好書架，就等你把書擺上來。'],
  [(D, n) => D.showKind === 'weapon' && n > 0, '這兵器擦得真亮，我不敢碰。'], [(D, n) => D.showKind === 'armor' && n > 0, '這身行頭掛著，真有氣勢。'], [(D, n) => D.showKind === 'any' && n > 0, '架上這些寶貝，哪裡找來的？'],
  ['bed_carve', '雕花大床！睡上去捨不得起來吧。'], ['couch', '這矮榻真軟，我坐一下就好。'], ['screen', '這屏風上的山水，看著就涼快。'], ['painting', '這幅月亮畫得真好，掛得也正。'], ['vase', '瓶裡的花真香，是今天換的？'],
  ['lantern', '這燈籠紅通通的，看了就喜氣。'], ['candle', '三支蠟燭一點，屋裡暖起來了。'], ['pot', '這盆養得好，教教我怎麼澆水。'], ['rug', '這地毯真厚，我先把鞋擦乾淨。'], ['cabinet', '這麼大的櫃子，藏得下一個人！'],
  ['med_cab', '一格一格的藥斗，像藥鋪似的。'], [(D) => D.craft === 'peng', '灶上有香味，今天煮什麼？'], [(D) => D.craft === 'yao', '聞到藥香了，你在家煉藥呀。'], ['forge', '在家就能打鐵，鄰居不嫌吵？'], ['workbench', '桌上筆墨都齊，是要畫符嗎？'],
  [(D) => !!D.dry, '自己曬的肉乾最香了。'], ['table', '這方桌剛好擺得下一壺茶。'], ['chair', '那我就不客氣，坐下啦。'], ['xu_well', '自家有井，真叫人羨慕。'], [(D) => !!D.warm, '這裡真暖和，都不想回去了。'],
  [(D) => D.skin === 'wl', '牆面換過了？整間屋都亮了。'], [(D) => D.skin === 'fl', '這地板真好看，我都捨不得踩。'], [(D) => D.local && !D.dry && !D.warm, (D) => `這${D.n}真好看，哪裡買的？`]
];
const XU_BYE = ['我該回去了，下次換你來坐。', '坐久了，家裡還有事，先走啦。', '謝謝招待，改天再來。'];
const XU_POOL = ['berry', 'egg', 'bread', 'yam'];
const xuV = () => (S && S.home && S.home.v) || null;
// 門不擋的人：正要上門的、已經在屋裡的（讓他出得來）；home.js passable 叫
const xuPass = (e) => { if (e.def && jiaPass(e)) return true; const v = xuV(), s = v && v.d === e.def ? null : homeSiteAt(e.x, e.y); return !!(v && v.d === e.def) || !!(s && homeMine(s.id)); };
// 這處宅子說得出口的評語：[第幾句, 句子, 第幾件家具（牆地是 −1）]
function xuSays(s) {
  const R = homeRec(s.id), L = R.f.map((f, i) => [HOME_FURN[f[0]], i, ((R.sh || {})[hmShowKey(f)] || []).length]).concat(['wl', 'fl'].map(k => [HOME_FURN[R[k]], -1, 0])).filter(x => x[0]), out = [];
  XU_SAY.forEach(([m, t], j) => { const h = L.find(([D, , n]) => (typeof m === 'string' ? D.id === m : m(D, n))); if (h) out.push([j, typeof t === 'string' ? t : t(h[0]), h[1]]); });
  return out;
}
// 挑一句還沒說過的（跟上一個客人說的也不重複；都說過了就不挑）
function xuSayPick(s, v) { const L = xuSays(s).filter(([j]) => !v.c.includes(j)), M = L.filter(([j]) => !(S.home.vc || []).includes(j)), Q = M.length ? M : L; return Q.length ? Q[Math.floor(wr('xu-say', S.t, v.c.length) * Q.length)] : null; }
// 站哪：那件家具旁邊的空地（沒有就屋裡任一格），不堵路、不擋門
function xuSpot(s, fi) {
  const R = homeRec(s.id), f = R.f[fi], cs = f ? homeFoot(HOME_FURN[f[0]], s.x + f[1], s.y + f[2], f[3]) : [], ds = homeDoors(s);
  const free = homeCells(s, 'in').filter(([x, y]) => { const o = OB[K(x, y)]; return (!o || !ODEF[o].b) && !entAt(x, y) && !(P.x === x && P.y === y) && !ds.some(d => d.ix === x && d.iy === y); });
  const near = (c) => (cs.length ? Math.min(...cs.map(([a, b]) => Math.abs(a - c[0]) + Math.abs(b - c[1]))) : 0);
  return free.sort((a, b) => near(a) - near(b)).find(c => !homeBlocks(s, [c])) || null;
}
const xuBadWx = () => /downpour|blizzard|heavyfog/.test(SHL_TIME.weatherHere(S.t));
const xuWeek = () => (S.home.vd || []).filter(d => d > day() - 7);
// 誰肯來：成年、夠熟、醒著閒著、不在別的事情裡。牙行與九尾樓的人不接
const XU_NOB = ['dy_yahang', 'dy_jiuwei'];
function xuOk(e) {
  const d = e.k === 'npc' && DEF[e.def]; if (!d || e.dead || e.gone || e.follow || e.down || e.st !== 'n' || e.xam || e.sev || (e.aff || 0) < XU_N.AFF || e.hurt >= day() || !childOk(e)) return false;
  // 臨時的人（看病的、趕集的…）走自己的路，不聽 anchorOf；上回走了半天沒走到的也不再找
  if (e.pat || LN_TEMP.test(e.def) || S.home.vn === e.def) return false;
  if (d.guard || d.coach || d.fence || d.road || d.stir || d.rl || !d.sched || /^(yh|jh|rd|rl)_/.test(e.def) || (d.sleep && inHours(hour(), d.sleep)) || festAnchor(d) || stirAnchor(d)) return false;
  return !XU_NOB.some(b => BIDX[b] !== undefined && (BIN[K(...d.pos)] === BIDX[b] || BIN[K(e.x, e.y)] === BIDX[b]));
}
// 請誰出門：成了回傳那個人（測試也叫）
function xuInvite(s) {
  const H = homeS(), L = S.ents.filter(xuOk).sort((a, b) => mdist(a, P) - mdist(b, P)).slice(0, 8).sort((a, b) => wr('xu-' + a.def, day(), 1) - wr('xu-' + b.def, day(), 1));   // 住得近的八個裡挑
  for (const e of L.slice(0, 4)) {
    const v = { d: e.def, s: s.id, t: S.t, c: [], n: 0 }, q = xuSayPick(s, v), at = xuSpot(s, q ? q[2] : -1); if (!at) return null;
    v.x = at[0]; v.y = at[1]; if (q) v.c.push(q[0]); H.v = v;
    const p = findPath(e, e.x, e.y, v.x, v.y, 3000); if (p && p.length <= XU_N.FAR) { v.l = q ? q[1] : '收拾得真乾淨，住著舒服吧。'; e._path = null; log(`${eName(e)}正往你家走來，像是要來坐坐。`); return e; }
    delete H.v;
  }
  return null;
}
function xuEnd(e, bye) {
  const v = xuV(); if (v.u) S.home.vc = v.c; delete S.home.v; if (e) e._path = null;
  if (bye && e) { const t = XU_BYE[Math.floor(wr('xu-bye', S.t, 0) * XU_BYE.length)]; say(e, t); log(`${eName(e)}：「${t}」`, 'npc'); }
}
function xuArrive(e, v) {
  v.u = S.t + XU_N.STAY; S.home.vd = xuWeek().concat(day()); e.aff = Math.min(100, (e.aff || 0) + XU_N.UP); if (P.x !== e.x) e.fx = P.x > e.x ? 1 : -1;
  stopHold(); say(e, v.l); log(`${eName(e)}上門來看你：「${v.l}」`, 'good');
  if (wr('xu-gift', S.t, 0) < XU_N.GIFT) {
    const g = AFF_GIFT[e.def] && wr('xu-gift', S.t, 1) < .5 && ITEMS[AFF_GIFT[e.def][0]].v <= 20 ? AFF_GIFT[e.def][0] : XU_POOL[Math.floor(wr('xu-gift', S.t, 2) * XU_POOL.length)];
    addItem(g, 1); log(`${eName(e)}帶了一樣小禮：${ITEMS[g].n}。`, 'good');
  }
}
// 每一步：你離開家、他睡了、著急別的事，就算了（他自己走回去）
function xuTick() {
  const H = S && S.home; if (!H) return; const v = H.v, s = homeHere();
  if (v) {
    const e = S.ents.find(q => q.def === v.d && !q.dead), d = DEF[v.d];
    if (!e || !s || s.id !== v.s || e.st !== 'n' || e.follow || P.wanted > 0 || (d.sleep && inHours(hour(), d.sleep)) || festAnchor(d) || stirAnchor(d) || (!v.u && S.t - v.t > 240)) { if (!v.u && S.t - v.t > 240) H.vn = v.d; return xuEnd(e); }
    if (v.u) { if (S.t >= v.u) xuEnd(e, !P._away); } else if (e.x === v.x && e.y === v.y) xuArrive(e, v);
    return;
  }
  const b = Math.floor(S.t / 30); if (!s || H.vb === b) return; H.vb = b;
  const h = hour(), lv = homeLevel(s.id); if (P._away || P.wanted > 0 || h < XU_N.H[0] || h >= XU_N.H[1] || lv < XU_N.LV || xuBadWx() || dangerNear()) return;
  const W = xuWeek(); if (W.length >= XU_N.WEEK || W.includes(day())) return;
  if (wr('xu-come', b, 0) < XU_N.P0 + XU_N.P1 * (lv - XU_N.LV)) xuInvite(s);
}
{ const F0 = folkTick; folkTick = function () { F0(); xuTick(); }; }
// 去你家的路上走快些（一回合兩步）
{ const N0 = npcTurn; npcTurn = function (e) { N0(e); const v = xuV(); if (v && !v.u && v.d === e.def && !(e.x === v.x && e.y === v.y)) N0(e); }; }
{ const A0 = anchorOf; anchorOf = function (d, h) { const v = xuV(); return v && v.d === d.id ? [0, v.x, v.y, 0] : A0(d, h); }; }
// 在你家跟他說話：再評兩樣
{ const T0 = talkLine; talkLine = function (e) {
  const r = T0.apply(this, arguments), v = xuV(); if (!v || !v.u || v.d !== e.def || v.n >= 2) return r;
  const q = xuSayPick(HOME_BY[v.s], v); if (!q) return r; v.n++; v.c.push(q[0]); return q[1];
}; }

/* ---------- 賣房 ---------- */
function xuPrice(s) {
  const N = XU_N.SELL, p = XAM_P[s.town] || TW_IDS.includes(s.town) ? xamP(s.town) : N.P, m = clamp(N.BASE + p / N.PER, N.MIN, N.MAX);
  return { p: Math.round(s.price * m), m };
}
// 家具去哪：搬去你另一處家的庫房；沒有別的家：帶得走的（獎盃）放背包，有價的折現，買不到又帶不走的寄放（買下一處時送來）；買宅子附的舊床舊箱留下
function xuFurnPlan(s) {
  const R = homeRec(s.id), n = {}, o = { to: HOME_SITES.find(q => q.id !== s.id && homeMine(q.id)) || null, move: {}, bag: {}, keep: {}, cash: 0, sold: 0 };
  for (const f of R.f) n[f[0]] = (n[f[0]] || 0) + 1; for (const id in R.st) n[id] = (n[id] || 0) + R.st[id];
  const old = homeTier(s).start.map(a => a[0]);
  for (const id in n) { const D = HOME_FURN[id];
    if (!D) { o.keep[id] = n[id]; continue; }
    if (old.includes(id)) continue;
    if (o.to) o.move[id] = n[id]; else if (D.item) o.bag[id] = n[id]; else if (D.price > 0) { o.cash += Math.floor(D.price * XU_N.SELL.FURN) * n[id]; o.sold += n[id]; } else o.keep[id] = n[id]; }
  return o;
}
// 主線、委託綁著的：宅地自己寫了 keep（原因），或手上的委託、心事、要去的地方就在這處宅子裡
function xuBound(s) {
  if (s.keep) return s.keep;
  const go = activeQuests().map(trkQGo).concat(Object.keys(S.heart || {}).map(trkHGo), TRK_LEAD.flatMap(f => f()).map(x => x.go));
  return go.some(g => g && (g.b === s.bid || (g.m === s.map && homeIn(s, g.x, g.y)))) ? '手上有事情要在這裡辦，辦完才能賣' : '';
}
function xuSellWhy(sid) {
  const s = HOME_BY[sid], R = homeRec(sid); if (!s || !R) return '這不是你的宅子'; if (s.map !== mapId()) return '人不在那裡';
  const b = xuBound(s); if (b) return b;
  if (homeHere()) return '先走到門外'; if (S.ents.some(e => !e.dead && !e.follow && homeIn(s, e.x, e.y))) return '屋裡還有人';
  for (const f of R.f) { const D = HOME_FURN[f[0]]; if (!D) continue; const k = homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3]));
    if (D.cont && S.cont[k] && S.cont[k].items.length) return `${D.n}裡還有東西，先清空`;
    const w = homeBusy(s, D, f, k); if (w) return w.replace(/才收得起來$/, ''); }
  if (s.fields.some(([x, y]) => { const p = fmAt(s.map, s.x + x, s.y + y); return p && p.crop && !fmIdle(p); })) return '院子的田裡還種著東西，先收成';
  const pets = pwHomeList().filter(e => e.hm === sid); if (pets.length > (xuFurnPlan(s).to ? 9 : pwCur() ? 0 : 1)) return `${pets[0].n}還住在這裡，先安頓好牠`;
  return '';
}
// 賣掉：成了回傳 ''，不成回傳原因
function xuSell(sid) {
  const why = xuSellWhy(sid); if (why) return why;
  const s = HOME_BY[sid], R = homeRec(sid), F = xuFurnPlan(s), pr = xuPrice(s), H = homeS(), add = (T, L) => { for (const id in L) T[id] = (T[id] || 0) + L[id]; };
  // 一件一件收（田、曬架、箱櫃的紀錄跟著清），中間不必每件都重畫地面
  const sync = homeSync; homeSync = () => {}; try { while (R.f.length) { if (!HOME_FURN[R.f[R.f.length - 1][0]]) { R.f.pop(); continue; } const w = homeTake(sid, R.f.length - 1); if (w) return w; } } finally { homeSync = sync; if (R.f.length) homeSync(); }
  for (const e of pwHomeList().filter(q => q.hm === sid)) { if (F.to) pwSendHome(e, F.to); else { const p = pwNear(P.x, P.y); Object.assign(e, { ps: 'follow', m: mapId(), x: p[0], y: p[1] }); delete e.hm; } }
  if (F.to) add(homeRec(F.to.id).st, F.move); for (const id in F.bag) addItem(HOME_FURN[id].item, F.bag[id]); if (Object.keys(F.keep).length) add(H.kp || (H.kp = {}), F.keep);
  for (const g of S.gitems) if (homeIn(s, g.x, g.y)) { g.x = P.x; g.y = P.y; }
  delete H.s[sid]; delete H.v; P.gold += pr.p + F.cash; homeSync(); for (const e of S.ents) if (!e.dead && e.follow && homeIn(s, e.x, e.y)) placeNear(e, P.x, P.y);
  log(`你賣掉了${s.place}的${homeTier(s).n}，收了 ${pr.p} 兩${F.cash ? `，家具折現 ${F.cash} 兩` : ''}。`, 'good');
  if (F.to) log(`家具都搬去${F.to.place}的家（佈置的「有的」那一頁）。`); if (Object.keys(F.bag).length) log(`${Object.keys(F.bag).map(id => HOME_FURN[id].n).join('、')}你自己揹著。`);
  if (typeof sfx === 'function') sfx('coin'); save(); UI.refresh(); return '';
}
// 買了新宅子：寄放的家具送來
{ const B0 = homeBuy; homeBuy = function (sid) { const r = B0.apply(this, arguments), H = S.home; if (r === '' && H.kp) { const st = homeRec(sid).st; for (const id in H.kp) st[id] = (st[id] || 0) + H.kp[id]; delete H.kp; log('寄放的家具送來了（佈置的「有的」那一頁）。', 'good'); } return r; }; }
// 撞自己家的門牌：看得到賣多少，按了再問一次
function xuSellCard(s, at, sure) {
  const pr = xuPrice(s), F = xuFurnPlan(s), why = xuSellWhy(s.id), has = Object.keys(F.move).length;
  const fur = has ? `家具搬去${F.to.place}的家。` : (F.cash ? `${F.sold} 件家具折現 ${F.cash} 兩。` : '') + (Object.keys(F.bag).length ? '獎盃你帶走。' : '') + (Object.keys(F.keep).length ? '買不到的家具先寄放。' : '');
  if (sure) return headOpen({ kind: 'obj', at, title: `真的要賣掉${s.place}的家？`, text: `房子 ${pr.p} 兩（原價 ${s.price} 兩的 ${Math.round(pr.m * 100)}%）。${fur}牆面、地板跟著房子走。賣了要再花錢才買得回來。`,
    opts: [{ label: '不賣了', fn: () => headClose() }, { label: `確定賣掉・共 ${pr.p + F.cash} 兩`, cls: 'red', dis: !!why, fn: () => { headClose(); const w = xuSell(s.id); if (w) log(w + '。', 'bad'); } }] });
  headOpen({ kind: 'obj', at, title: `${P.name}宅`, text: `這是你的家：${homeTier(s).n}，舒適「${homeLvName(homeLevel(s.id))}」。${why ? `現在不能賣：${why}。` : ''}`,
    opts: [{ label: `賣掉這處宅子・${pr.p} 兩`, dis: !!why, fn: () => xuSellCard(s, at, 1) }, { label: '佈置（P）', fn: () => wjmFurnish(s) }] });
}

/* ---------- 說明頁「自己的家」 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), h = p.find(x => x && x[0] === '自己的家');
  if (h && typeof h[1] === 'string') h[1] += kv([
    ['牆面地板', '佈置的「牆地」那一類：各六款，挑到哪一款屋裡就先換給你看，Enter 才付錢換上。都加舒適；換過之後多一格「原本的」，不收錢'],
    ['舒適的好處', `除了睡得好，舒服以上白天也有用：${XU_N.DAY.map((d, i) => (d ? `${HOME_N.LV[i][0]}——${xuDayText(i)}` : '')).filter(Boolean).join('。')}`],
    ['熟人上門', `家裡到像樣、你白天在家、天氣不壞，同一張圖上交情 ${XU_N.AFF} 以上的大人偶爾會走過來坐坐，一週最多 ${XU_N.WEEK} 次，說說你的擺設，有時帶樣小禮。你一出門他就回去`],
    ['水井', '「擺設」裡的水井（中宅打在屋裡、大宅打在院子）：在家煮食、煉藥、澆田不用出門取水，撞上去喝水、裝滿水囊、澆熄身上的火'],
    ['賣房', '撞自己家的門牌。照那個鎮的市面折價（原價的五成到七成五），再問一次才賣。家具搬去你別處的家；沒有別的家就折半換成銀兩，獎盃帶在身上。箱櫃、架子、田要先清空']
  ]);
  return p;
}; }

// 分頁多了一類（七個）：兩列、一列四個
document.head.insertAdjacentHTML('beforeend', '<style>#hmbar .hm-tabs { grid-template-columns: repeat(4, 25px); } #hmbar .hm-tab { width: 25px; font-size: 11px; }</style>');
