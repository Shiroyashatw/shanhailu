/* 天下圖（V2 世界拓展）：地圖面板的第二頁。各張戶外圖是一塊牌子，去過的亮著、只聽過（跟去過的相鄰）的暗著、其餘不畫；
   線是圖邊的出口（MAPS.x.exits），線上寫路程；水路、車路等不是出口的另外登記在 WM.LINKS（[甲, 乙, 字]，畫成虛線）。
   位置是手擺的格子（欄, 列）；沒擺的圖不畫。牌子的框色是大區（farprice.js 的 regionOf）。 */
const WM = {
  POS: { danhu: [2, 0], zhenbei: [3.2, 0], kunlun: [1, 1], xibei: [2, 1], front: [1, 2.3], zhenxi: [2, 2], guandao: [3, 2], wild: [4, 2], miaoqun: [5.1, 2], fusang: [6.2, 2],
    zhangze: [1.5, 3], nanhuang: [3.4, 3], fuzhao: [4.6, 3], heishui: [1, 4], qingqiu: [2.9, 4], ganyuan: [3.9, 4], qigong: [0.6, 5], yanzhou: [2.9, 5], xikou: [5.3, 0.9], xishan: [5.3, 0.1],
    sanwei: [1, 0], hanyuan: [4.3, 0], zhendong: [6.2, 3], zhennan: [2, 5], sanshen: [0.6, 5.9], zhaoyao: [1.5, 5.9] },
  COL: { xishan: '#c9a45a', beishan: '#9fc4dc', nanshan: '#e07a52', dongshan: '#8fb48a', kunlun: '#c2506a', haine: '#56a3a8', haiwai: '#b08ad0' },
  LINKS: [],
  BEND: { 'heishui-sanshen': [102, 384, 116, 400] },   // 直線會被別的牌子蓋住的那幾條：從這一點拐過去；後兩個數是字的位置（那一帶擠，寫短一點，虛線就是水路）
  MARKS: [],   // 牌子右上角的小記號：push((圖代號) => [{ c 顏色, t 一個字, n 圖底下那行說明 }])；各地的節在下面登記，各大區的事在 revt.js
};
const wmMarks = (id) => WM.MARKS.flatMap(f => f(id));
// 第 37 批 7M：騎著馬走路口，跨圖路程打七折（四捨五入、至少 1 小時）；渡船、乘黃車不是出口，不算。
// 出口的 hours 換成照「現在騎不騎」算的值，出口選單、提示列、天下圖、路程說明、真的走（maps.js exitGo）都讀同一個數
const WM_RIDE = 0.7, wmRideH = (h) => (typeof mountRiding === 'function' && mountRiding() ? Math.max(1, Math.round(h * (mtStat('wm') || WM_RIDE))) : h);
function wmRideExits() {
  for (const id in MAPS) for (const e of MAPS[id].exits || []) if (!(Object.getOwnPropertyDescriptor(e, 'hours') || { get: 1 }).get) {
    let h = e.hours; Object.defineProperty(e, 'hours', { get: () => wmRideH(h), set: (v) => { h = v; }, enumerable: true, configurable: true });
  }
}
addEventListener('DOMContentLoaded', wmRideExits);   // 各張圖的出口在後面的檔才登記
// 各地的節（fest_local.js 的 FLX）：今天在節期裡的圖標一個「節」
WM.MARKS.push((m) => typeof FL_IDS === 'undefined' ? [] : FL_IDS.filter(id => FLX[id].map === m && flDayOf(FLX[id], S.t) >= 0).map(id => ({ c: '#e6c15a', t: '節', n: `${MAPS[m].name}：${FLX[id].n}` })));
const wmBeen = (id) => id === mapId() || !!(S.maps && S.maps[id]);
// 畫得出來的牌子：{ id, x, y, been }；links：[甲, 乙, 字, 虛線]（兩頭都有牌子、至少一頭去過）
const wmHeard = (id) => !!(S.heard && S.heard[id]);
// 從這張圖往外數：隔一張圖以外、最多隔 max 張的地方（陸路照出口、水路照通了的航線），附總路程與第一步往哪走
function wmFar(max) {
  const adj = {}, add = (a, b, h, w) => (adj[a] = adj[a] || []).push([b, h, w]);
  for (const id in MAPS) for (const e of MAPS[id].exits || []) if (MAPS[e.to] && MAPS[e.to].out) add(id, e.to, e.hours, 0);
  if (typeof FERRY_LEGS !== 'undefined') for (const k in FERRY_LEGS) { const [x, y] = k.split('-').map(q => FERRY_STOPS[q]); if (x && y && !x.shut && !y.shut && x.map !== y.map) { add(x.map, y.map, FERRY_LEGS[k][1], 1); add(y.map, x.map, FERRY_LEGS[k][1], 1); } }
  const seen = new Set([mapId()]), out = []; let cur = [[mapId(), 0, null, 0]];
  for (let d = 1; d <= max; d++) { const nx = []; for (const [id, h, via, w] of cur) for (const [to, hh, ww] of adj[id] || []) if (!seen.has(to)) { seen.add(to); const o = [to, h + hh, via || to, w || ww]; nx.push(o); if (d >= 2) out.push({ id: to, hours: o[1], via: o[2], water: o[3] }); } cur = nx; }
  return out;
}
// 第 37 批 7F：兩張圖之間怎麼走（出口＋通了的水路，挑最省時的）。回 { hours, fare, steps: [{ from, to, h, fare, e 出口 | f 渡口代號 }] } 或 null
// 過關錢（出口另外收的）：照現在身上的腰牌、聲望算
const WM_TOLL = { 'xibei>danhu': () => DH.toll, 'wild>miaoqun': () => DSC.toll, 'miaoqun>wild': () => DSC.toll,
  'yanzhou>zhennan': () => (znPass() ? 0 : ZNC.toll), 'zhenbei>hanyuan': () => (hynBarOk() ? 0 : HYN.toll) };
const wmToll = (a, b) => { const f = WM_TOLL[a + '>' + b]; try { return f ? f() || 0 : 0; } catch (err) { return 0; } };
function wmRoute(from, to) {
  if (!MAPS[from] || !MAPS[to] || from === to) return null;
  const adj = {}, add = (a, s) => (adj[a] = adj[a] || []).push(s);
  for (const id in MAPS) if (MAPS[id].out) for (const e of MAPS[id].exits || []) if (MAPS[e.to] && MAPS[e.to].out) add(id, { from: id, to: e.to, h: e.hours, fare: wmToll(id, e.to), e });
  if (typeof FERRY_LEGS !== 'undefined') for (const k in FERRY_LEGS) { const [a, b] = k.split('-'), x = FERRY_STOPS[a], y = FERRY_STOPS[b];
    if (x && y && !x.shut && !y.shut && MAPS[x.map] && MAPS[y.map] && x.map !== y.map) { add(x.map, { from: x.map, to: y.map, h: FERRY_LEGS[k][1], fare: FERRY_LEGS[k][0], f: a, t: b }); add(y.map, { from: y.map, to: x.map, h: FERRY_LEGS[k][1], fare: FERRY_LEGS[k][0], f: b, t: a }); } }
  const best = { [from]: 0 }, prev = {}, todo = new Set([from]);   // shortcut: 只有戶外圖進得來（現在 26 張；室內、地城不算），線性挑最小就夠；戶外圖上百張再換堆積
  while (todo.size) { let c = null; for (const id of todo) if (c === null || best[id] < best[c]) c = id; todo.delete(c); if (c === to) break;
    for (const s of adj[c] || []) { const h = best[c] + s.h; if (best[s.to] === undefined || h < best[s.to]) { best[s.to] = h; prev[s.to] = s; todo.add(s.to); } } }
  if (best[to] === undefined) return null;
  const steps = []; for (let c = to; c !== from; c = prev[c].from) steps.unshift(prev[c]);
  return { hours: best[to], fare: steps.reduce((a, s) => a + s.fare, 0), steps };
}
// 這一步在這張圖上從哪裡走：[x, y, 說法]
const wmStepAt = (s) => (s.e ? [s.e.x, s.e.y, '往' + MAPS[s.to].name] : [FERRY_STOPS[s.f].boat[0], FERRY_STOPS[s.f].boat[1], `${FERRY_STOPS[s.f].n}搭船往${FERRY_STOPS[s.t].n}`]);
// 去 to 那張圖，這張圖上先往哪裡走（guide.js gdMapAt、wayfind.js 的箭頭）
const wmOuter = (id) => { if (typeof SFL !== 'undefined') for (const k in SFL) if (SFL[k].map === id) return SFL[k].out[0]; return id; };   // 據點裡的人：先到據點門口那張圖
const wmFirst = (to) => { const r = outdoors() && wmRoute(mapId(), wmOuter(to)); return r ? wmStepAt(r.steps[0]) : null; };
// 一條路的白話：先往哪、經過哪些地方、多久、要多少錢
function wmRouteText(r) {
  const via = r.steps.map(s => (s.f ? '〔船〕' : '') + MAPS[s.to].name).join(' → ');
  return `先${wmStepAt(r.steps[0])[2]}；${via}。全程約 ${r.hours} 小時${r.fare ? `，路上要 ${r.fare} 兩（${r.steps.filter(s => s.fare).map(s => s.f ? '船資' : '過關錢').filter((t, i, a) => a.indexOf(t) === i).join('、')}）` : '，不用錢'}。`;
}
// 最近的鎮（有 town 的圖）：{ id, r }；這張圖就有鎮回 null
function wmNearTown() {
  if (!outdoors() || townHere()) return null; let b = null;
  for (const id in MAPS) if (MAPS[id].out && MAPS[id].town) { const r = wmRoute(mapId(), id); if (r && (!b || r.hours < b.r.hours)) b = { id, r }; }
  return b;
}
const wmXY = (id) => [(WM.POS[id][0] - .6) * 104 + 48, WM.POS[id][1] * 66 + 40];
function wmGraph() {
  const ids = Object.keys(WM.POS).filter(id => MAPS[id] && MAPS[id].out), raw = [];
  for (const a of ids) for (const e of MAPS[a].exits || []) if (WM.POS[e.to] && !raw.some(l => l[0] === e.to && l[1] === a)) raw.push([a, e.to, `${e.hours} 小時`, 0]);
  const water = WM.LINKS.slice();   // 渡船的航線（ferry.js）：兩頭的渡口都通了才畫
  if (typeof FERRY_LEGS !== 'undefined') for (const k in FERRY_LEGS) { const [x, y] = k.split('-').map(s => FERRY_STOPS[s]); if (x && y && !x.shut && !y.shut && x.map !== y.map) water.push([x.map, y.map, `水路 ${FERRY_LEGS[k][1]} 小時`]); }
  for (const [a, b, t] of water) if (WM.POS[a] && WM.POS[b]) raw.push([a, b, t, 1]);
  const links = raw.filter(l => wmBeen(l[0]) || wmBeen(l[1])), show = new Set(ids.filter(wmBeen)); for (const l of links) { show.add(l[0]); show.add(l[1]); }
  // 打聽來的遠方（S.heard，teach.js tcFar）：也畫成暗的，接得上已經畫出來的就連線
  for (const l of raw) if (!links.includes(l) && (wmHeard(l[0]) || wmHeard(l[1])) && (show.has(l[0]) || wmHeard(l[0])) && (show.has(l[1]) || wmHeard(l[1]))) { links.push(l); show.add(l[0]); show.add(l[1]); }
  return { nodes: [...show].map(id => ({ id, x: wmXY(id)[0], y: wmXY(id)[1], been: wmBeen(id) })), links };
}
// 顏色：紙色底圖（art_map2.js vcWorld）的一套、原本黑底的一套（window.VC_OFF）
const WM_INK = { bg: '#f6ead0', txt: '#4a3526', road: '#8a6440', sea: '#2f7f96', seaT: '#1f6478', way: '#f0a030', been: '#fffaec', heard: '#ddd0b0', beenT: '#3a281c', heardT: '#6a5a44', here: '#c8322a' },
  WM_DARK = { bg: '#121a21', txt: '#b9a57c', road: '#6b5d43', sea: '#56a3a8', seaT: '#8fd0d4', way: '#ffd84a', been: '#222e38', heard: '#171f26', beenT: '#efe6cf', heardT: '#77828c', here: '#fff' };
const wmBend = (a, b) => WM.BEND[a + '-' + b] || WM.BEND[b + '-' + a];
function wmLine(g, A, B) { const M = wmBend(A.id, B.id); g.moveTo(A.x, A.y); if (M) g.lineTo(M[0], M[1]); g.lineTo(B.x, B.y); }
function worldMapURL(sel) {
  const off = window.VC_OFF, C = off ? WM_DARK : WM_INK;
  const [c, g] = mkc(700, 480), { nodes, links } = wmGraph(), at = (id) => nodes.find(n => n.id === id), r = sel && wmRoute(mapId(), sel);
  if (off) { g.fillStyle = C.bg; g.fillRect(0, 0, 700, 480); } else vcWorld(g, { nodes, links });
  const txt = (t, x, y, size, col, bold) => { g.font = `${bold ? 700 : 500} ${size}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = C.bg; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  if (r) for (const st of r.steps) { const A = at(st.from), B = at(st.to); if (!A || !B) continue; g.strokeStyle = C.way; g.lineWidth = 7; g.beginPath(); wmLine(g, A, B); g.stroke(); }   // 選的那條路：墊在線底下，路程的字照樣看得到
  // 第 37 批 7I：路程字從線段中點往兩頭找，避開牌子（含上面「你」的字與記號）與已經寫上去的字；線上放不下再試線的兩旁
  const boxes = nodes.map(n => [n.x - (off ? 44 : 53), n.y - (n.id === mapId() || wmMarks(n.id).length ? 24 : 15), n.x + 44, n.y + 15]), hit = (r) => r[0] < 2 || r[2] > 698 || boxes.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  for (const [a, b, , dash] of links) {
    const A = at(a), B = at(b); g.strokeStyle = dash ? C.sea : C.road; g.lineWidth = 2; g.setLineDash(dash ? [5, 4] : []);
    g.beginPath(); wmLine(g, A, B); g.stroke(); g.setLineDash([]);
  }
  const len = (l) => wmBend(l[0], l[1]) ? 0 : Math.hypot(at(l[0]).x - at(l[1]).x, at(l[0]).y - at(l[1]).y);
  for (const [a, b, t, dash] of links.slice().sort((p, q) => len(p) - len(q))) {   // 短的線可以放字的地方少，先放；拐彎的位置定好，最先
    const M = wmBend(a, b); if (M) { const s = t.replace('水路 ', ''); boxes.push([M[2] - 24, M[3] - 8, M[2] + 24, M[3] + 8]); txt(s, M[2], M[3], 11, C.seaT); continue; }
    const A = at(a), B = at(b), L = Math.hypot(B.x - A.x, B.y - A.y) || 1, nx = (A.y - B.y) / L, ny = (B.x - A.x) / L, up = ny > 0 ? -1 : 1;   // 往線的上方（或右方）讓
    g.font = '500 11px "Noto Sans TC", sans-serif'; const hw = g.measureText(t).width / 2 + 3;
    let best = null;
    seek: for (const o of [0, 23 * up, -23 * up, 40 * up, -40 * up]) for (const f of [.5, .4, .6, .3, .7, .2, .8, .15, .85]) { const x = A.x + (B.x - A.x) * f + nx * o, y = A.y + (B.y - A.y) * f + ny * o, r = [x - hw, y - 8, x + hw, y + 8]; if (!hit(r)) { best = [x, y, r]; break seek; } }
    const [x, y, r] = best || [(A.x + B.x) / 2, (A.y + B.y) / 2, null]; if (r) boxes.push(r);
    txt(t, x, y, 11, dash ? C.seaT : C.txt);
  }
  for (const n of nodes) {
    const col = WM.COL[regionOf(n.id)] || WM.COL.xishan, here = n.id === mapId(), w = 84, h = 26, x = Math.round(n.x - w / 2), y = Math.round(n.y - h / 2);
    g.fillStyle = n.been ? C.been : C.heard; g.fillRect(x, y, w, h);
    g.globalAlpha = n.been ? 1 : .45; g.fillStyle = col; g.fillRect(x, y, 4, h); g.strokeStyle = off ? col : C.txt; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1); g.globalAlpha = 1;
    if (n.id === sel) { g.strokeStyle = C.way; g.lineWidth = 2; g.strokeRect(x - 2, y - 2, w + 4, h + 4); }
    if (here) { g.strokeStyle = C.here; g.lineWidth = 2; g.strokeRect(x - 2, y - 2, w + 4, h + 4); txt('你', n.x, y - 10, 12, C.here, 1); }
    if (!off) { g.globalAlpha = n.been ? 1 : .55; vcPlace(g, n.id, Math.max(1, x - 9), y + 5); g.globalAlpha = 1; }
    const nm = MAPS[n.id].name; txt(nm.length > 6 ? nm.slice(0, 6) : nm, n.x + (off ? 2 : 5), n.y, 12, n.been ? C.beenT : C.heardT, n.been);
    wmMarks(n.id).forEach((k, i) => { const cx = x + w - 7 - i * 15, cy = y - 1; g.fillStyle = '#121a21'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillStyle = k.c; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill();
      g.font = '700 9px "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#121a21'; g.fillText(k.t, cx, cy + .5); });
  }
  // 圖例：畫得到的大區
  if (!off) { g.fillStyle = 'rgba(246,234,208,.85)'; g.fillRect(0, 456, 700, 24); }
  const regs = [...new Set(nodes.map(n => regionOf(n.id)))]; let lx = 12;
  for (const r of regs) { g.fillStyle = WM.COL[r] || WM.COL.xishan; g.fillRect(lx, 462, 10, 10); g.font = '500 12px "Noto Sans TC", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = off ? '#b8c0c8' : C.txt; const t = FAR.NAME[r] || r; g.fillText(t, lx + 14, 468); lx += 24 + g.measureText(t).width; }
  return c.toDataURL();
}
// 提示列（hint.js hintText）：離路口八步以內先講這條路通哪
{ const ht0 = hintText; hintText = function () {
  const t = ht0(); if (!S || !P || !outdoors() || t.includes('路口')) return t;
  const e = (MAPS[mapId()].exits || []).find(q => { const d = mdist(P, q); return d > 1 && d <= 8; });
  return e ? (t ? t + '　｜　' : '') + `${exitArrow(e)} 前面路口：往${MAPS[e.to].name}・約 ${e.hours} 小時` : t;
}; }
// 地圖面板加一頁（原本的在 render.js）：Tab／左右鍵或點頁籤換頁；天下那頁點地名看怎麼走
const _wmMap = mapPanel;
function wmPick(sel) {   // 天下圖底下那一段：選的地方怎麼走
  if (!sel) return '點圖上的地名，看從這裡怎麼走' + (window.VC_OFF ? '。' : '、有什麼事。');
  const nm = MAPS[sel].name; if (sel === mapId()) return `你在${esc(nm)}。`;
  if (!outdoors()) return `先回到外頭，再看往${esc(nm)}怎麼走。`;
  const r = wmRoute(mapId(), sel); return r ? `<b>往${esc(nm)}</b>：${esc(wmRouteText(r))}` : `往${esc(nm)}：還不知道怎麼走。`;
}
function wmHere() {   // 這一帶那頁底下：出口通哪、最近的鎮
  if (!outdoors()) return '';
  const ex = (MAPS[mapId()].exits || []).map(e => `往${MAPS[e.to].name}（${exitSide(e)}邊，約 ${e.hours} 小時）`), t = wmNearTown();
  // 沒有路口的：有渡口的坐船，溪口村與西山道坐乘黃車（map_xikou.js、map_xishan.js），前線是押去的（law.js）
  const m = mapId(), by = window.VC_OFF || Object.values(FERRY_STOPS).some(f => f.map === m) ? '，靠渡船進出' : /^(xikou|xishan)$/.test(m) ? '，坐乘黃車進出' : '';
  return (ex.length ? '出口：' + ex.join('、') + '。' : `這張圖沒有路口${by}。`) + (t ? `最近的鎮：${MAPS[t.id].town.name}，${wmRouteText(t.r)}` : '') + '<br>';
}
mapPanel = function (pg) {
  _wmMap(); if (!PANEL) return;   // 先照原本的開（教學等掛在上面的照跑），再換成有兩頁的
  openPanel({ pg: pg ? 1 : 0, sel: null,
    render() {
      const w = this.pg, G = w && wmGraph();
      const spots = w ? G.nodes.map(n => `<button class="wm-at" type="button" data-act="sel" data-arg="${n.id}" style="left:${n.x - 44}px;top:${n.y - 15}px" aria-label="${esc(MAPS[n.id].name)}"></button>`).join('') : '';
      const mk = !w ? [] : window.VC_OFF ? G.nodes.flatMap(n => wmMarks(n.id)) : this.sel ? wmMarks(this.sel) : [];   // 有什麼事：點到那個地方才寫，擠一行（不用捲）
      const marks = window.VC_OFF ? mk.map(k => `<br>${esc(k.t)}　${esc(k.n)}`).join('') + '<br>' : '<br>' + mk.map(k => `<b>${esc(k.t)}</b> ${esc(k.n)}　`).join('');
      return { title: w ? '天下圖' : outdoors() ? '地圖' : '地圖 <small>只畫走過的地方</small>', cls: 'wide map',
        body: tabsHTML([[0, '這一帶'], [1, '天下']], w) + (w ? `<div class="wm-box"><img class="bigmap" width="700" height="480" src="${worldMapURL(this.sel)}" alt="天下圖">${spots}</div>` : `<img class="bigmap" src="${bigMapURL()}" alt="地圖">`)
          + `<p class="note">${w ? (this.sel && !window.VC_OFF ? '' : '去過的亮著，聽過的暗著；線上是路程。<br>') + wmPick(this.sel) + marks : wmHere()}Tab 換頁，M 或 Esc 關閉。</p>` };
    },
    on: { pg(a) { this.pg = +a; }, sel(a) { this.sel = this.sel === a ? null : a; } },
    key(c) { if (c === 'KeyM') { closePanel(); return true; } if (c === 'Tab' || c === 'ArrowLeft' || c === 'ArrowRight') { this.pg ^= 1; renderPanel(); return true; } return false; } });
};
document.head.insertAdjacentHTML('beforeend', `<style>
.wm-box { position: relative; width: 700px; margin: 0 auto; }
.wm-at { position: absolute; width: 88px; height: 30px; padding: 0; background: none; border: 0; cursor: pointer; }
.wm-at:hover, .wm-at:focus-visible { outline: 1px dashed #ffd84a; }
</style>`);
