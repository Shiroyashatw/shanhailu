'use strict';
/* V2-8N 元素加深（docs/specs/batch48/b48_8N.md）。底與反應在 elem.js、來源在 elem_src.js、畫在 art_elem2.js；這裡只加：
 * 一、怪的元素招 XN_FOE：招式表插一手 'xn'。這一手只亮招（標出會打到的格子），下一手才放；人不在標的格子上＝落空。打到失衡照樣打斷。
 *     存在怪身上的：xnW 亮著招、xnC 標了哪幾格（放完就刪）。
 * 二、地城物件（油桶、火藥桶、積水、冰門、火盆）：進到一層、這一層還沒撒過才撒，每層最多 3 個。
 *     存檔 S.xno = [{ o 物件, k 格, v 樣子, f 幾時炸, u 濕到幾時, c 積水的格, by, bp }]，每張圖一份（MAP_KEYS）；地城換輪時跟著那張圖一起丟。
 * 三、衣甲飾品的抗性詞綴（抗火、抗寒、絕緣，各兩級）；人物面板名聲那排看得到合計。
 * 四、天生地形：寒淵岸冰（會滑、站久了寒）、招搖濕地（腳上常濕）、鎮東雨天的落雷（先標格、下一步才落）。
 * 寵物不在 S.ents、坐騎沒有生命：元素傷害本來就碰不到；孩子由 elOn、elDmg 的 childOk 擋。 */
const XN = { CAP: 60, FUSE: 4, FUSE_ME: 6, BOOM_R: 2, BOOM: 14, KEG_WET: 60, BRAZ_N: 3, BRAZ_MIN: 14, MELT: 10, PER: 3, GAP: 3, FAR_IN: 5, FAR_BOSS: 8, ICED_P: .4, LINE: { fire: 3, water: 4 }, SPOT: 5, ZAP: 2,
  SLIP: .3, ICE_BEATS: 8, ICE_COLD: 2, BOG: .5, BOLT_P: .06, BOLT_R: 7, BOLT_POW: 8 };

/* ---------- 種族（8I）：著火、灼燒、冷各乘幾倍。raceMod(誰, 'fire'|'burn'|'cold') 回倍數，0＝不吃。等 8I 併進來就生效 ---------- */
const xnRace = (key) => { const m = typeof raceMod === 'function' ? raceMod(P, key) : 1; return typeof m === 'number' ? m : 1; };

/* ---------- 一、怪的元素招 ---------- */
// 代號: [招名, 元素, 傷害倍率, 亮招時的樣子, 上灼燒而不是著火]
const XN_FOE = {}, XN_FOE_T = {
  yzu_rat: ['甩火尾', 'fire', .5, '尾巴尖上竄起火苗', 1], yzu_bifang: ['吐火', 'fire', .5, '單腳一蹬，嘴裡亮起火光'], nsa_lizard: ['噴火舌', 'fire', .5, '喉嚨一鼓一鼓發紅'],
  nsa_slag: ['潑熔渣', 'fire', .6, '身上的裂縫越來越亮'], nsa_huodou: ['吞炭吐火', 'fire', .7, '低頭吞了一口炭'], yzu_ash: ['揚熱灰', 'fire', .5, '雙手捧起一把還紅著的灰', 1],
  nsa_foxsh: ['狐火', 'fire', .3, '尾巴一搖，飄起一點藍火', 1], zn_snake: ['噴赤沫', 'fire', .5, '脖子一縮，嘴邊冒煙', 1],
  dh_wolf: ['抖霜毛', 'ice', .8, '渾身的毛都豎了起來'], dh_frozen: ['吐寒氣', 'ice', .8, '張開嘴，白氣往外湧'], hyn_yao: ['踏霜', 'ice', .8, '前爪在地上一下一下地刨'], hyn_shuhu: ['扇冰風', 'ice', .8, '翅膀慢慢張開'],
  hyn_lord: ['冰封', 'ice', .8, '四周的冰喀喀作響'], bsx_dongbing: ['碎冰殼', 'ice', .8, '身上的冰殼一片片鼓起來'], hyn_warrior: ['砸冰錘', 'ice', .8, '把冰錘高高舉過頭'], sw3_bao: ['捲雪', 'ice', .8, '尾巴一圈圈掃著雪'],
  hs2_ling: ['吐水箭', 'water', .9, '兩腮鼓得圓圓的'], qq2_ru: ['潑水花', 'water', .9, '尾巴往水裡一沉'], hs2_crab: ['吐泡泡', 'water', .9, '嘴邊咕嚕咕嚕冒泡'], gy2_jiao: ['甩水浪', 'water', .9, '尾巴捲起一道水'],
  qg_yi: ['噴水柱', 'water', .9, '張大了嘴吸水'], nsb_drown: ['吐海水', 'water', .9, '肚子裡咕嚕一響'], dsx_ni: ['吐大浪', 'water', .9, '深深吸了一口氣'],
  zd_ling: ['引雷', 'thunder', .6, '角上噼啪冒著電花'], zd_you: ['踏雷', 'thunder', .6, '四蹄底下閃著光'], qg_birds: ['放電', 'thunder', .6, '翅膀互相磨得發亮'], hwx_bee: ['電針', 'thunder', .6, '尾針上聚起一點藍光'],
  hwx_tpatrol: ['雷珠', 'thunder', .6, '胸口的珠子轉得飛快'], sw3_chi: ['落雷', 'thunder', .6, '三個身子一齊仰頭叫'], dsx_sdgod: ['喚雷', 'thunder', .6, '舉起了手裡的雷槌']
};
const XN_WAY = { fire: '往旁邊站開；身上濕的燒不著', ice: '退開一步，別貼著', water: '往旁邊站開；濕了怕冰怕雷', thunder: '換一格站，離開水裡' };
for (const m in XN_FOE_T) {
  const F = FOE[m], [n, el, mul, tell, sear] = XN_FOE_T[m]; if (!F || F.spell) continue;
  XN_FOE[m] = { n, el, tell, st: sear ? 'burn' : EL_STOF[el] };
  F.spell = { name: n, dmg: F.dmg.map(x => Math.max(1, Math.round(x * mul))) };
  F.pat = F.pat.slice(); F.pat.splice(2, 0, 'xn');
}
INTENT_WORD.xn = '亮元素招（這一手不打人，看清楚地上標的格子）'; MARK.xn = [['..#..', '.###.', '##.##', '.###.', '..#..'], '#ff9a4a'];
// 懸賞的那一隻有自己的絕招（8L），招式表從本尊抄過去的這一手拿掉
{ const R0 = btReg; btReg = function (b) { const r = R0.apply(this, arguments), F = FOE[btFid(b)]; if (F && F.pat) F.pat = F.pat.filter(k => k !== 'xn'); return r; }; }
const xnOn = (e) => !!(e.xnW && e.charged && e.aw && !e.dead);
// 會打到哪幾格：火、水往你那邊一直線；冰是身邊一圈；雷是你站的那一格。搆不著回 null
function xnCells(e, M) {
  const d = mdist(e, P); if (P._away || (d > 1 && !los(e.x, e.y, P.x, P.y))) return null;
  if (M.el === 'thunder') return d <= XN.SPOT ? [K(P.x, P.y)] : null;
  if (M.el === 'ice') { if (d > 1) return null; const C = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if ((x || y) && inb(e.x + x, e.y + y) && !sightBlock(K(e.x + x, e.y + y))) C.push(K(e.x + x, e.y + y)); return C; }
  const n = XN.LINE[M.el], dx = Math.sign(P.x - e.x), dy = Math.sign(P.y - e.y); if ((dx && dy) || d > n) return null;
  const C = []; for (let i = 1; i <= n; i++) { const x = e.x + dx * i, y = e.y + dy * i; if (!inb(x, y) || (!passable(x, y) && !elWater(K(x, y)) && !xnAt(K(x, y)) && !(x === P.x && y === P.y))) break; C.push(K(x, y)); } return C;
}
{ const F0 = foeAct;
  const go = (e, M) => {
    const C = e.xnC || [], E = FOE[e.mon], hit = !P._away && C.includes(K(P.x, P.y)), hp0 = P.hp; delete e.xnW; delete e.xnC;
    const t0 = performance.now(); for (const k of C) { const x = k % MW, y = (k / MW) | 0; if (M.el === 'ice') elFx(x, y, 'frost'); else { if (EX_FX.length > 30) EX_FX.shift(); EX_FX.push({ x0: e.x, y0: e.y, x, y, k: 'fly', c: EX_COL[M.el], t0 }); } }
    if (hit) {   // 閃躲、防禦、護身符、受傷都照原本的施術算
      const n0 = CD_FX.length, sp = E.spell, mul = (M.el === 'thunder' && elHas(P, 'wet') ? EL.WET_ZAP : 1) * (1 - xnRes(M.el)); E.spell = { name: M.n, dmg: sp.dmg.map(x => Math.max(1, Math.round(x * mul))) };
      try { F0(e); } finally { E.spell = sp; }
      CD_FX.splice(n0); if (P.hp < hp0 && !P.defend && !S.over && (EL_FOE[e.mon] || {}).atk !== M.el) elOn(P, M.st, e, { pow: XN.ZAP });   // atk：打中本來就帶這個元素的（elem.js）不重複上
    } else { nextIntent(e); log(`${eName(e)}的〈${M.n}〉落空了。`, 'good'); UI.float(e.x, e.y, '落空', '#cfd8dc'); }
    if (M.st !== 'burn') for (const k of C) { if (S.over) return; elHit(k % MW, (k / MW) | 0, M.el, { by: e, skipP: 1, pow: XN.ZAP }); }   // 地面照樣起反應：點著草、澆熄火、凍住水、雷順著水走
  };
  foeAct = function (e) {
    const M = XN_FOE[e.mon]; if (!M) return F0.apply(this, arguments);
    if (e.xnW) { if (e.charged) { go(e, M); UI.stopAuto(); return true; } delete e.xnW; delete e.xnC; }
    if (foeIntent(e) !== 'xn') return F0.apply(this, arguments);
    const C = xnCells(e, M); if (!C) return false;
    e.guard = 0; nextIntent(e); e.charged = 'spell'; e.xnW = 1; e.xnC = C; e._rt = 0;
    log(`${eName(e)}${M.tell}：下一手是〈${M.n}〉！${XN_WAY[M.el]}。`, 'bad'); UI.float(e.x, e.y, M.n, EX_COL[M.el]); UI.stopAuto(); return true;
  };
}
// 提示列（hint.js）
function xnTell(e) { const M = XN_FOE[e.mon]; return `${eName(e)}下一手：〈${M.n}〉　${XN_WAY[M.el]}・打到失衡可打斷`; }

/* ---------- 二、地城物件 ---------- */
MAP_KEYS.push('xno');
const XN_AT = new Map(), XN_HOT = new Set();   // 格 → 那一件；點著的火藥桶會炸到的格
const XN_IDS = [O.XN_OIL, O.XN_POW, O.XN_PUD, O.XN_ICED, O.XN_BRAZ];
const xnAt = (k) => XN_AT.get(k) || null;
const xnHot = (k) => { const r = XN_AT.get(k); return !!r && ((r.o === O.XN_POW && r.v === 1) || (r.o === O.XN_BRAZ && !r.v)); };   // 水、冰澆得熄的
let XN_DM = null;   // 會撒物件的地城圖。千機試煉塔一間一題，桶子會壞了題目，不撒
const xnDun = () => { if (!XN_DM) { XN_DM = new Set(); for (const id in TP_DUN) for (const m of TP_DUN[id].maps) if (!/^hwx_t/.test(m)) XN_DM.add(m); } return XN_DM.has(mapId()); };
const XN_STAIR = new Set(Object.keys(O).filter(n => /(UP|OUT|EXIT|MOUTH|DN|DOWN)$/.test(n)).map(n => O[n]));
const xnFree = (k, w) => { const x = k % MW, y = (k / MW) | 0; return x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && !OB[k] && !NODE_AT[k] && (w || !elWater(k)) && !EL_AT.has(k) && passable(x, y); };
// 擺上去不會把路堵死：周圍八格裡走得過去的連成一段
function xnOpen(x, y) {
  const R8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([a, b]) => passable(x + a, y + b));
  const o = R8.filter((v, i) => v && !(i & 1)).length; if (o < 2 || o > 3) return false;   // 靠著牆、不塞在死巷口
  let seg = 0; for (let i = 0; i < 8; i++) if (R8[i] && !R8[(i + 7) % 8] && (!(i & 1) || R8[(i + 1) % 8])) seg++;
  return seg === 1;
}
// 冰門：一格寬的窄道，封住之後從一頭還走得到另一頭
function xnDoorOk(x, y) {
  const n = passable(x, y - 1), s = passable(x, y + 1), w = passable(x - 1, y), e = passable(x + 1, y); if (!((n && s && !w && !e) || (w && e && !n && !s))) return false;
  const k0 = K(x, y), a = n ? k0 - MW : k0 - 1, b = n ? k0 + MW : k0 + 1, seen = new Set([k0, a]), q = [a];
  for (let i = 0; i < q.length && i < 2500; i++) for (const [dx, dy] of DIRS) { const nx = (q[i] % MW) + dx, ny = ((q[i] / MW) | 0) + dy, k = K(nx, ny); if (k === b) return true; if (!inb(nx, ny) || seen.has(k) || !passable(nx, ny)) continue; seen.add(k); q.push(k); }
  return false;
}
// 這一層所有陷阱的格（看出來沒有都算）
function ylTrapKs() {
  const m = mapId(); if (XS_MAP[m]) return ylTraps(xsCtx());
  const F = /^guyao/.test(m) ? dunLayout(curF()) : /^tomb/.test(m) ? tombLayout(tombF()) : /^jiku/.test(m) ? jkLayout(jkF()) : /^rift/.test(m) ? rkLayout(rkF()) : null; return F ? F.traps.map(trapK) : [];
}
function xnScatter() {
  const out = [], sd = ((S.t | 0) + [...mapId()].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 100000, bad = [], keep = new Set(), near = (x, y, L, r) => L.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= r);
  bad.push([P.x, P.y]); const lord = [];
  for (const e of S.ents) if (!e.dead) { keep.add(K(e.x, e.y)); if (e.k === 'mon' && (e.boss || FOE[e.mon].boss)) lord.push([e.hx === undefined ? e.x : e.hx, e.hy === undefined ? e.y : e.hy]); for (const [a, b] of Array.isArray(e.route) ? e.route : []) keep.add(K(a, b)); }
  for (const k of ylTrapKs()) keep.add(k);   // 沒察覺的陷阱上面不擺
  if (typeof xsKeep === 'function') for (const k of xsKeep()) keep.add(k);   // 外區地城的陷阱與事件（dun_ev2.js）
  for (const g of S.gitems) keep.add(K(g.x, g.y));
  const busy = [], C = [], D = [];
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (!o) continue; const at = [k % MW, (k / MW) | 0]; if (XN_STAIR.has(o)) bad.push(at); else if (ODEF[o] && (ODEF[o].use || S.cont[k])) busy.push(at); }   // 整張只掃這一次（這一層第一次進來）
  // 陷阱看出來之後擋路：先當成擋著再挑位置，不然冰門封住一頭、陷阱擋住另一頭，中間那段就進不去了
  const tk = ylTrapKs().filter(k => k > 0 && !OB[k]); for (const k of tk) OB[k] = O.XT_ICE;
  for (let k = 0; k < MW * MH; k++) {
    if (!xnFree(k, 1) || keep.has(k)) continue; const x = k % MW, y = (k / MW) | 0;
    if (near(x, y, bad, XN.FAR_IN) || near(x, y, lord, XN.FAR_BOSS) || near(x, y, busy, 1)) continue;
    if (DIRS.some(([dx, dy]) => { const g = GR[K(x + dx, y + dy)]; return g === G.BSX_SLICK || g === G.NSA_LRAIL || g === G.NSA_LLOW; }) || GR[k] === G.NSA_LLOW) continue;   // 滑冰房、礦車軌、岩漿低道自己有題目
    if (xnOpen(x, y)) C.push([k, h2(k, 8511, sd) - (S.ents.some(e => e.k === 'mon' && !e.dead && mdist(e, { x, y }) <= 4) ? .45 : 0)]);   // 怪附近的優先：用得上
    else if (passable(x, y - 1) !== passable(x - 1, y)) D.push([k, h2(k, 8512, sd)]);
  }
  const by1 = (a, b) => a[1] - b[1]; C.sort(by1); D.sort(by1);
  const put = (o, k) => { out.push({ o, k }); OB[k] = o; };
  if (h2(sd, 8513, C.length) < XN.ICED_P) { const d = D.slice(0, 16).find(([k]) => xnDoorOk(k % MW, (k / MW) | 0)); if (d) put(O.XN_ICED, d[0]); }
  const kinds = [O.XN_OIL, O.XN_POW, O.XN_PUD, O.XN_BRAZ].sort((a, b) => h2(a, 8514, sd) - h2(b, 8514, sd));
  for (const [k] of C) {
    if (out.length >= XN.PER) break; const x = k % MW, y = (k / MW) | 0;
    if (near(x, y, out.map(r => [r.k % MW, (r.k / MW) | 0]), XN.GAP) || !xnOpen(x, y)) continue;
    const i = kinds.findIndex(o => !elWater(k) || (o !== O.XN_OIL && o !== O.XN_PUD)); if (i < 0) continue; const o = kinds.splice(i, 1)[0]; put(o, k); if (o === O.XN_PUD) xnPool(out[out.length - 1], 5);
  }
  for (const k of tk) OB[k] = 0;
  return out;
}
// 一灘水：中間那格＋旁邊空著的
function xnPool(r, n) { const x = r.k % MW, y = (r.k / MW) | 0; r.c = [r.k]; for (const [dx, dy] of DIRS) { const k = K(x + dx, y + dy); if (r.c.length < n && xnFree(k)) r.c.push(k); } }
// 照 S.xno 擺回地圖上（地圖每次進來都重蓋）
function xnSync() {
  XN_AT.clear(); XN_HOT.clear(); EL_PUD.clear(); if (!S) return;
  if (!xnDun()) { delete S.xno; return; }
  if (!S.xno) S.xno = xnScatter();
  S.xno = S.xno.filter(r => XN_IDS.includes(r.o) && (!OB[r.k] || OB[r.k] === r.o));
  for (const r of S.xno) { OB[r.k] = r.o; if (r.v) OVAR[r.k] = r.v; XN_AT.set(r.k, r); if (r.c) for (const k of r.c) EL_PUD.add(k); }
  xnHots();
}
function xnBlast(r) { const x0 = r.k % MW, y0 = (r.k / MW) | 0, C = [], R0 = XN.BOOM_R; for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) if (Math.abs(x) + Math.abs(y) <= R0 && inb(x0 + x, y0 + y) && !sightBlock(K(x0 + x, y0 + y)) && los(x0, y0, x0 + x, y0 + y)) C.push(K(x0 + x, y0 + y)); return C; }
function xnHots() { XN_HOT.clear(); for (const r of S.xno || []) if (r.o === O.XN_POW && r.v === 1) for (const k of xnBlast(r)) XN_HOT.add(k); }
function xnDel(r) { const i = S.xno.indexOf(r); if (i >= 0) S.xno.splice(i, 1); XN_AT.delete(r.k); mapSet(r.k, 0); if (r.c) for (const k of r.c) EL_PUD.delete(k); if (r.v === 1) xnHots(); }
function xnVar(r, v) { r.v = v; mapSet(r.k, r.o, v); if (r.o === O.XN_POW) xnHots(); }
const xnXY = (r) => [r.k % MW, (r.k / MW) | 0];
// 油桶破了：流一灘油（你腳下那格不流）；by 是誰弄破的
function xnSpill(r, by) {
  const [x, y] = xnXY(r); xnDel(r); if (elNear(x, y)) UI.float(x, y, '嘩啦', '#d0a850');
  for (const [dx, dy] of [[0, 0]].concat(DIRS)) if (inb(x + dx, y + dy) && !(P.x === x + dx && P.y === y + dy)) elHit(x + dx, y + dy, 'oil', { by, skipP: 1 });
}
function xnLight(r, by) {
  if (r.v === 2 || r.v === 1) return false; const [x, y] = xnXY(r);
  r.f = S.t + (by === P && mdist({ x, y }, P) <= 1 ? XN.FUSE_ME : XN.FUSE); if (by === P) r.bp = 1; else delete r.bp; r.by = elByName(by); xnVar(r, 1);   // 自己伸手點的多留一步：退兩步剛好出得去
  if (elNear(x, y)) { log('火藥桶的引線嘶嘶地燒起來了！離開標出來的格子。', 'bad'); UI.float(x, y, '嘶——', '#ffde5c'); } UI.stopAuto(); return true;
}
function xnBoom(r) {
  const [x, y] = xnXY(r), C = xnBlast(r), by = r.bp ? P : r.by, hit = C.map(k => (P.x === k % MW && P.y === ((k / MW) | 0) ? P : entAt(k % MW, (k / MW) | 0))).filter(e => e && !e.dead && !(e === P && P._away)); xnDel(r);
  EX_FX.push({ x, y, k: 'boom', t0: performance.now() });
  if (elNear(x, y)) { log('火藥桶「轟」地炸開了！', 'bad'); UI.float(x, y, '轟！', '#ffb040'); edgeFlash('rgba(255,170,60,.45)'); }
  for (const k of C) { if (S.over) return; elHit(k % MW, (k / MW) | 0, 'fire', { by }); }
  for (const e of hit) { if (S.over) return; if (e === P && r.bp) elOn(P, 'fire', P); if (!e.dead) elDmg(e, XN.BOOM, 'fire', r.by, r.bp); }
}
function xnPush(r, dx, dy, by) {
  const [x, y] = xnXY(r); if (r.v === 1) { log('火盆早就熄了，推它也沒用。'); return; }
  xnDel(r); UI.float(x, y, '哐啷', '#ffb040'); log('你把火盆往前一推，炭火潑了一地！', 'good');
  for (let i = 0; i <= XN.BRAZ_N; i++) {
    const cx = x + dx * i, cy = y + dy * i, k = K(cx, cy); if (!inb(cx, cy)) break;
    if (xnAt(k) && !passable(cx, cy)) { elHit(cx, cy, 'fire', { by, skipP: 1 }); break; }
    if (!passable(cx, cy) || elWater(k)) break;
    const oil = (EL_AT.get(k) || {}).f === 'oil', c = (EL_AT.get(k) || {}).f === 'fire' ? null : elIgnite(k, elByName(by), by === P, oil); if (c && !oil) c.u = S.t + XN.BRAZ_MIN;
    const e = entAt(cx, cy); if (e) elOn(e, 'fire', by);
  }
  if (EL_DIRTY) elLights(); xnTick();
}
function xnMelt(r) { const [x, y] = xnXY(r); xnDel(r); elFx(x, y, 'steam'); const w = { o: O.XN_PUD, k: r.k, c: [r.k] }; S.xno.push(w); XN_AT.set(w.k, w); EL_PUD.add(w.k); mapSet(w.k, w.o); if (elNear(x, y)) log('冰門化成一灘水，路通了。', 'good'); }
// 一個元素碰到一件東西。回有沒有起反應
function xnTouch(r, kind, by) {
  if (!S.xno.includes(r)) return false; const [x, y] = xnXY(r);
  if (kind === 'fire') {
    if (r.o === O.XN_OIL) { xnSpill(r, by); elHit(x, y, 'fire', { by, skipP: 1 }); for (const [dx, dy] of DIRS) if ((EL_AT.get(K(x + dx, y + dy)) || {}).f === 'oil') elHit(x + dx, y + dy, 'fire', { by, skipP: 1 }); if (elNear(x, y)) log('油桶燒破了，一灘油整片著了起來！', 'bad'); return true; }
    if (r.o === O.XN_POW) return xnLight(r, by);
    if (r.o === O.XN_ICED) { xnMelt(r); return true; }
    if (r.o === O.XN_BRAZ && r.v) { xnVar(r, 0); return true; }
  } else if (kind === 'thunder') return r.o === O.XN_POW && xnLight(r, by);
  else if ((kind === 'water' || kind === 'ice') && (r.o === O.XN_POW || (r.o === O.XN_BRAZ && !r.v))) {
    elFx(x, y, 'steam'); if (r.o === O.XN_BRAZ) xnVar(r, 1); else { if (r.v === 1 && elNear(x, y)) log('引線嗤地一聲滅了。', 'good'); delete r.f; r.u = S.t + XN.KEG_WET; xnVar(r, 2); } return true;
  }
  return false;
}
{ const H0 = elHit; elHit = function (x, y, kind, o) {
  const res = H0.apply(this, arguments); if (!S || S.over || !XN_AT.size) return res; const r = (o && o.r) || 0, k0 = elKind(kind);
  for (const q of S.xno.slice()) { const [a, b] = xnXY(q); if (Math.abs(a - x) + Math.abs(b - y) <= r && xnTouch(q, k0, o && o.by)) { if (k0 === 'fire') res.lit++; else if (k0 !== 'thunder') res.douse++; } }
  return res;
}; }
// 每一步：引線燒到了、濕的乾了；旁邊燒著的地引著它；火盆挨著油就燒過去
function xnTick() {
  if (!S || S.over || !XN_AT.size) return;
  for (const r of S.xno.slice()) {
    if (!S.xno.includes(r) || r.o === O.XN_PUD) continue;
    if (r.v === 1 && r.f && S.t >= r.f) { xnBoom(r); if (S.over) return; continue; }
    if (r.v === 2 && S.t >= r.u) { delete r.u; xnVar(r, 0); }
    const [x, y] = xnXY(r);
    for (const [dx, dy] of DIRS) {
      const c = EL_AT.get(K(x + dx, y + dy)); if (!c) continue;
      if (c.f === 'fire') { if (xnTouch(r, 'fire', c.bp ? P : c.by)) break; } else if (c.f === 'oil' && r.o === O.XN_BRAZ && !r.v) elHit(x + dx, y + dy, 'fire', {});
    }
  }
}
{ const W0 = worldStep; worldStep = function (tk) { W0(tk); if (!S.over) { hookRun(xnTick); hookRun(xnBolt); } }; }
{ const G0 = gotoMap; gotoMap = function () { const from = mapId(), L0 = S.xno; XN_AT.clear(); XN_HOT.clear(); EL_PUD.clear(); XN_ZAP = null; const r = G0.apply(this, arguments); if (mapId() !== from && S.xno === L0) delete S.xno; xnSync(); return r; }; }
{ const ML0 = mapLoad; mapLoad = function () { EL_PUD.clear(); XN_ZAP = null; ML0(); xnSync(); }; }
{ const NG0 = newGame; newGame = function () { NG0.apply(this, arguments); XN_ZAP = null; xnSync(); }; }
// 撞上去
const xnTorch = () => ['torch', 'lantern', 'zhangdeng'].some(k => P.lights && P.lights[k] && P.lights[k].until > S.t);
const xnH = (act, st, t, need) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!need, need: need || '' });
Object.assign(ODEF[O.XN_OIL], { hint: () => xnH('撞翻', '流一灘油，碰火就燒'), use(x, y, k) { const r = xnAt(k); if (!r) return; UI.bump(P, x - P.x, y - P.y); xnSpill(r, P); log('油桶翻了，油流了一地。別讓火靠近。'); passTime(2, { w: actW('item') }); } });
Object.assign(ODEF[O.XN_POW], { hint: (k) => { const v = OVAR[k]; return v === 2 ? xnH('看', '澆濕了，點不著') : v === 1 ? xnH('看', '快炸了，離遠一點') : xnH('點引線', '退開兩格，沒幾步就炸', '', xnTorch() ? '' : '點著的火把或提燈'); },
  use(x, y, k) { const r = xnAt(k); if (!r) return; if (r.v) return log(r.v === 2 ? '火藥澆濕了，點不著。' : '引線已經在燒了，快退開！', 'bad'); if (!xnTorch()) return log('要有點著的火把或提燈才點得著引線。', 'bad'); UI.bump(P, x - P.x, y - P.y); xnLight(r, P); passTime(2, { w: actW('item') }); } });
Object.assign(ODEF[O.XN_ICED], { hint: () => xnH('烤化', '不然就繞路', XN.MELT + ' 分', xnTorch() ? '' : '點著的火把或提燈'),
  use(x, y, k) { const r = xnAt(k); if (!r) return; if (!xnTorch()) return log('冰結得死死的。要有點著的火把或提燈慢慢烤，不然就繞路。', 'bad'); log('你把火湊上去，冰一滴一滴往下化。'); for (let i = 0; i < XN.MELT; i += 2) { passTime(2, {}); if (S.over || S.arrest) return; if (dangerNear()) return log('有東西靠過來了，你先停了手。', 'bad'); } if (S.xno.includes(r)) xnMelt(r); UI.refresh(); } });
Object.assign(ODEF[O.XN_BRAZ], { hint: (k) => (OVAR[k] ? xnH('看', '熄了') : xnH('推倒', '往前燒成一排')), use(x, y, k) { const r = xnAt(k); if (!r) return; UI.bump(P, x - P.x, y - P.y); const lit = !r.v; xnPush(r, Math.sign(x - P.x), Math.sign(y - P.y), P); if (lit) passTime(2, { w: actW('item') }); } });
// 會說話的（人）看得懂：不踩火、不走進快炸的範圍，站在裡面就先走開；其他的照闖
// 獸也避火；屍不避、不怕火的不避（foe_ai.js wdfFire）
const xnSmart = (e) => e.k === 'mon' && (window.WD_OFF ? !!THREAT[e.mon] && !elBeast(e) : wdfFire(e));
{ const P0 = passMon; passMon = function (x, y, e) { const r = P0(x, y, e); if (!r || !e || (!EL_NF && !XN_HOT.size) || !xnSmart(e)) return r; const k = K(x, y); return !((EL_AT.get(k) || {}).f === 'fire' || (XN_HOT.has(k) && !XN_HOT.has(K(e.x, e.y)))); }; }
{ const M0 = monTurn; monTurn = function (e) {
  if (XN_HOT.size && XN_HOT.has(K(e.x, e.y)) && xnSmart(e) && !(e.trapW > 0) && !(e.el && (e.el.frz || e.el.shock))) {
    const r = S.xno.find(q => q.v === 1 && q.o === O.XN_POW), [a, b] = xnXY(r), far = (x, y) => Math.abs(x - a) + Math.abs(y - b);
    const s = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).filter(([x, y]) => passMon(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y) && far(x, y) > far(e.x, e.y))[0];
    if (s) { moveEnt(e, s[0], s[1]); e._path = null; return; }
  }
  return M0.apply(this, arguments);
}; }

/* ---------- 三、抗性：詞綴、種族 ---------- */
// ok：只出在衣甲與飾品；二級要稀有以上。cl：同一類一件只出一條（affix.js afRoll）
const XN_RES = { fire: ['f', '抗火', 'fire'], ice: ['c', '抗寒', 'chill'], thunder: ['z', '絕緣', 'shock'] };
for (const el in XN_RES) { const [c, n] = XN_RES[el]; [[10, 18], [20, 30]].forEach((r, i) => { AFX['xn_' + c + (i + 1)] = { t: n + ' +{v}%', r, cl: 'xn' + c, ok: (I, q) => !['main', 'off', 'bag', 'cart'].includes(I.slot) && (!i || q === 'rare' || q === 'legend') }; }); }
const xnResPct = (el) => { const R0 = XN_RES[el]; return R0 ? Math.min(XN.CAP, affixSum('xn_' + R0[0] + 1) + affixSum('xn_' + R0[0] + 2)) : 0; };
function xnRes(el) { return xnResPct(el) / 100; }
{ const O0 = elOn; elOn = function (e, st, by, o) {
  if (e !== P || !P) return O0.apply(this, arguments);
  const el = { fire: 'fire', burn: 'fire', ice: 'ice', chill: 'ice', frz: 'ice', shock: 'thunder' }[st], q = o && o.quiet;
  if ((st === 'fire' || st === 'burn') && xnRace(st) <= 0) return '';
  const v = el ? xnRes(el) : 0;
  if (v > 0 && rnd() < v) { if (!q) elFloat(P, XN_RES[el][1], EL_COL[XN_RES[el][2]]); if (st === 'shock') elDmg(P, Math.round(((o && o.pow) || EL.ZAP) * (elHas(P, 'wet') ? EL.WET_ZAP : 1)), 'thunder', elByName(by), by === P); return ''; }   // 絕緣：不麻，還是會痛
  const r = O0.apply(this, arguments);
  if (r === 'wet' && o && o.rain && elRainy() && !P._away) { const f = S.flags || (S.flags = {}), s = f.elSaid || (f.elSaid = {}); if (!s.rain) { s.rain = 1; log('雨淋濕了衣裳：這時挨雷多痛五成。烤火就乾。', 'sys'); } }
  return r;
}; }
{ const D0 = elDmg; elDmg = function (e, d, kind, byN, bp) { if (e === P && P && (kind === 'fire' || kind === 'thunder') && d > 0) { const m = 1 - xnRes(kind); if (m <= 0) return; d = Math.max(1, Math.round(d * m)); } return D0(e, d, kind, byN, bp); }; }
{ const C0 = coldRate; coldRate = function () { const r = C0(); return r > 0 && P ? r * (1 - xnRes('ice')) : r; }; }
// 人物面板：有才列
{ const R0 = chRepHTML; chRepHTML = function () {
  return R0() + Object.keys(XN_RES).map(el => { const v = xnResPct(el), [, n, ic] = XN_RES[el]; if (!v) return ''; const what = { fire: `火的傷害少 ${v}%，也有 ${v}% 機會不著火`, ice: `寒意長得慢 ${v}%，也有 ${v}% 機會不發冷`, thunder: `雷的傷害少 ${v}%，也有 ${v}% 機會不發麻` }[el];
    return `<span class="rchip" data-xn="${el}"${chTip(`<b>${n} ${v}%</b>\n${what}。衣甲、飾品上的合計，最多 ${XN.CAP}%。`)}><img src="${elIcoURL(ic)}" alt=""><span>${n}</span><b style="color:${EL_COL[ic]}">${v}%</b></span>`; }).join('');
}; }

/* ---------- 四、天生地形 ---------- */
// 寒淵：岸邊的冰；招搖：近水的草地沙灘（鎮裡、路上不算）
{ const reg = (m, f, ok) => { const B0 = MAPS[m].build; MAPS[m].build = function () { B0.apply(this, arguments); if (EL_TERR[m]) return; const L = []; for (let k = 0; k < MW * MH; k++) if (!OB[k] && !ROAD[k] && BIN[k] < 0 && !NODE_AT[k] && ok(k, k % MW, (k / MW) | 0)) L.push([k % MW, (k / MW) | 0]); elTerrainAdd(m, L, f); }; };
  reg('hanyuan', '冰', (k) => GR[k] === G.HYN_RIM);
  reg('zhaoyao', '濕', (k, x, y) => { if ((GR[k] !== G.ZY_GRASS && GR[k] !== G.ZY_SAND) || h2(x, y, 8520) > XN.BOG) return false; const T = TP_TOWN.zhaoyao; if (T && T.r.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3])) return false;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (inb(x + a, y + b) && elWater(K(x + a, y + b))) return true; return false; });
}
const xnNat = (m, f) => mapId() === m && (EL_NAT.get(K(P.x, P.y)) || {}).f === f;
const xnRnd = (p, w) => rnd() < (window.ACT_FAST ? window[w] || 0 : p);   // 測試裡照 window.XN_SLIP、XN_BOLT（跟 MT_FALL 一樣）
const xnOnce = (k, t, c) => { const f = S.flags || (S.flags = {}), s = f.elSaid || (f.elSaid = {}); if (s[k]) return; s[k] = 1; log(t, c || 'sys'); };
let XN_SLID = 0, XN_ICE = 0;
{ const T0 = tryMove; tryMove = function (dx, dy, atk) {
  const x0 = P.x, y0 = P.y, r = T0.apply(this, arguments); if (!S || S.over || XN_SLID || !r || (P.x === x0 && P.y === y0)) return r;
  if (xnNat('zhaoyao', 'wet')) { elOn(P, 'wet', null, { quiet: 1, rain: 1 }); xnOnce('bog', '腳下是濕地：鞋襪都濕了，點不著火，但怕冰怕雷。'); }
  else if (xnNat('hanyuan', 'ice') && !mountRiding()) {   // 騎著的滑另外算（beast_fix.js）
    xnOnce('rim', '岸邊是冰：走著會滑，站久了凍腳。');
    const nx = P.x + dx, ny = P.y + dy; if (xnRnd(XN.SLIP, 'XN_SLIP') && inb(nx, ny) && passable(nx, ny) && !entAt(nx, ny) && !OB[K(nx, ny)]) { UI.float(P.x, P.y, '滑', '#bfe6f4'); XN_SLID = 1; try { T0.call(this, dx, dy); } finally { XN_SLID = 0; } }
  }
  return r;
}; }
{ const C0 = combatBeat; combatBeat = function () {
  C0(); if (!S || S.over || P._away || !xnNat('hanyuan', 'ice') || elFireNear(P.x, P.y, 2)) { XN_ICE = 0; return; }
  if (++XN_ICE >= XN.ICE_BEATS) { XN_ICE = 0; elOn(P, 'chill', null); P.cold = clamp((P.cold || 0) + XN.ICE_COLD * (1 - xnRes('ice')) * xnRace('cold'), 0, 100); log('冰上站久了，寒氣順著腳底往上鑽。', 'bad'); }
}; }
// 鎮東：下雨時雷會落在城外的樹上、水邊。先標格，下一步才落；附近有鄉民就不落
let XN_ZAP = null;   // { k, c }，不存檔
function xnBolt() {
  if (mapId() !== 'zhendong' || P._away) { XN_ZAP = null; return; }
  if (XN_ZAP) { const z = XN_ZAP, x = z.k % MW, y = (z.k / MW) | 0; XN_ZAP = null; EX_FX.push({ x, y, k: 'fly', c: EX_COL.thunder, t0: performance.now() }); elHit(x, y, 'thunder', { by: '天上', r: 1, pow: XN.BOLT_POW }); return; }
  if (!elRainy() || exposure() !== 'outdoor' || !xnRnd(XN.BOLT_P, 'XN_BOLT')) return;
  const L = [], R0 = XN.BOLT_R; for (let y = P.y - R0; y <= P.y + R0; y++) for (let x = P.x - R0; x <= P.x + R0; x++) {
    if (!inb(x, y) || elTown(x, y)) continue; const k = K(x, y), o = OB[k];
    if ([O.TREE, O.PINE, O.DEADTREE, O.ZD_WILLOW].includes(o) || (!o && !elWater(k) && passable(x, y) && DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && elWater(K(x + dx, y + dy))))) L.push(k);
  }
  const k = L.length && pick(L), x = k % MW, y = (k / MW) | 0; if (!k || S.ents.some(e => !e.dead && e.k !== 'mon' && mdist(e, { x, y }) <= EL.ZAP_R + 1)) return;
  XN_ZAP = { k, c: [[0, 0]].concat(DIRS).map(([a, b]) => K(x + a, y + b)) };
  xnOnce('bolt', '頭頂悶雷滾過來：下雨時雷愛落在樹上和水邊，離標出來的格子遠一點。', 'bad'); UI.float(x, y, '噼啪', '#ffe23a');
  if (XN_ZAP.c.includes(K(P.x, P.y))) { log('你頭皮一麻——雷要落在這裡，快走開！', 'bad'); UI.stopAuto(); }
}

/* ---------- 畫 ---------- */
{ const A0 = amGround; amGround = function (now) {
  if (S && (EL_PUD.size || mapId() === 'zhaoyao')) {   // 積水、濕地在火、冰、油的下面
    const [x0, y0, x1, y1] = elView(), dn = !outdoors(), see = (k) => { const x = k % MW, y = (k / MW) | 0; return x >= x0 && x <= x1 && y >= y0 && y <= y1 && (!dn || VIS[k]); };
    for (const k of EL_PUD) if (see(k) && (EL_AT.get(k) || {}).f !== 'ice') xnDrawPud(vg, (k % MW) * 16 - camx, ((k / MW) | 0) * 16 - camy, k, now);
    if (mapId() === 'zhaoyao') for (const c of EL_NAT.values()) if (c.f === 'wet' && see(c.k)) xnDrawBog(vg, (c.k % MW) * 16 - camx, ((c.k / MW) | 0) * 16 - camy, c.k, now);
  }
  A0.apply(this, arguments); if (!S) return;
  const mark = (k, el) => { if ((!outdoors() && !VIS[k]) || sightBlock(k)) return; xnTile(vg, (k % MW) * 16 - camx, ((k / MW) | 0) * 16 - camy, now, el); };
  for (const e of S.ents) if (e.xnW && e.xnC && xnOn(e)) for (const k of e.xnC) mark(k, XN_FOE[e.mon].el);
  for (const k of XN_HOT) mark(k, 'fire');
  if (XN_ZAP) for (const k of XN_ZAP.c) mark(k, 'thunder');
}; }
// 說明頁：「元素」那頁已經滿八列，地城物件自己一頁
HELP_GROUP[3].splice(2, 0, '地城物件'); HELP_LEAD['地城物件'] = '油桶、火藥桶、積水、冰門、火盆：撞上去就動；怪也會被燒、被炸、被電。';
{ const H0 = helpPages; helpPages = function () {
  const u = (o) => OBJSPR[o].v[0][0].toDataURL(), p = syHpIco('plus');
  const L = [[[u(O.XN_OIL), p, elIcoURL('fire')], '地城的油桶：撞翻流一灘油，碰火整片燒。'], [[u(O.XN_POW), p, elIcoURL('fire')], '火藥桶：點了引線就跑開，旁邊兩格都會炸。'], [[u(O.XN_BRAZ)], '火盆：往前推倒，燒成一排。'], [[u(O.XN_ICED), p, elIcoURL('fire')], '冰門：火烤得化，不然繞路。'], [[syHpIco('water'), p, elIcoURL('shock')], '積水：踩了會濕，站在裡面挨雷更痛。'], [[elIcoURL('burn')], '灼燒：碰水、淋雨、打滾就滅。']];
  const r = H0.apply(this, arguments); r.push(['地城物件', `<div class="syhp">${L.map(([a, t]) => syRow(a, t)).join('')}</div>`]); return r;
}; }
