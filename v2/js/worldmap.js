/* 天下圖（V2 世界拓展）：地圖面板的第二頁。各張戶外圖是一塊牌子，去過的亮著、只聽過（跟去過的相鄰）的暗著、其餘不畫；
   線是圖邊的出口（MAPS.x.exits），線上寫路程；水路、車路等不是出口的另外登記在 WM.LINKS（[甲, 乙, 字]，畫成虛線）。
   位置是手擺的格子（欄, 列）；沒擺的圖不畫。牌子的框色是大區（farprice.js 的 regionOf）。 */
const WM = {
  POS: { danhu: [2, 0], zhenbei: [3.2, 0], kunlun: [1, 1], xibei: [2, 1], front: [1, 2.3], zhenxi: [2, 2], guandao: [3, 2], wild: [4, 2], miaoqun: [5.1, 2], fusang: [6.2, 2],
    zhangze: [1.5, 3], nanhuang: [3.4, 3], fuzhao: [4.6, 3], heishui: [1, 4], qingqiu: [2.9, 4], ganyuan: [3.9, 4], qigong: [0.6, 5], yanzhou: [2.9, 5], xikou: [5.3, 0.9], xishan: [5.3, 0.1],
    sanwei: [1, 0], hanyuan: [4.3, 0], zhendong: [6.2, 3], zhennan: [2, 5], sanshen: [0.6, 5.9], zhaoyao: [1.5, 5.9] },
  COL: { xishan: '#c9a45a', beishan: '#9fc4dc', nanshan: '#e07a52', dongshan: '#8fb48a', kunlun: '#c2506a', haine: '#56a3a8', haiwai: '#b08ad0' },
  LINKS: [],
  MARKS: [],   // 牌子右上角的小記號：push((圖代號) => [{ c 顏色, t 一個字, n 圖底下那行說明 }])；各地的節在下面登記，各大區的事在 revt.js
};
const wmMarks = (id) => WM.MARKS.flatMap(f => f(id));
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
function wmGraph() {
  const ids = Object.keys(WM.POS).filter(id => MAPS[id] && MAPS[id].out), raw = [];
  for (const a of ids) for (const e of MAPS[a].exits || []) if (WM.POS[e.to] && !raw.some(l => l[0] === e.to && l[1] === a)) raw.push([a, e.to, `${e.hours} 小時`, 0]);
  const water = WM.LINKS.slice();   // 渡船的航線（ferry.js）：兩頭的渡口都通了才畫
  if (typeof FERRY_LEGS !== 'undefined') for (const k in FERRY_LEGS) { const [x, y] = k.split('-').map(s => FERRY_STOPS[s]); if (x && y && !x.shut && !y.shut && x.map !== y.map) water.push([x.map, y.map, `水路 ${FERRY_LEGS[k][1]} 小時`]); }
  for (const [a, b, t] of water) if (WM.POS[a] && WM.POS[b]) raw.push([a, b, t, 1]);
  const links = raw.filter(l => wmBeen(l[0]) || wmBeen(l[1])), show = new Set(ids.filter(wmBeen)); for (const l of links) { show.add(l[0]); show.add(l[1]); }
  // 打聽來的遠方（S.heard，teach.js tcFar）：也畫成暗的，接得上已經畫出來的就連線
  for (const l of raw) if (!links.includes(l) && (wmHeard(l[0]) || wmHeard(l[1])) && (show.has(l[0]) || wmHeard(l[0])) && (show.has(l[1]) || wmHeard(l[1]))) { links.push(l); show.add(l[0]); show.add(l[1]); }
  return { nodes: [...show].map(id => ({ id, x: (WM.POS[id][0] - .6) * 104 + 48, y: WM.POS[id][1] * 66 + 40, been: wmBeen(id) })), links };
}
function worldMapURL() {
  const [c, g] = mkc(700, 480), { nodes, links } = wmGraph(), at = (id) => nodes.find(n => n.id === id);
  g.fillStyle = '#121a21'; g.fillRect(0, 0, 700, 480);
  const txt = (t, x, y, size, col, bold) => { g.font = `${bold ? 700 : 500} ${size}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#121a21'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  for (const [a, b, t, dash] of links) {
    const A = at(a), B = at(b); g.strokeStyle = dash ? '#56a3a8' : '#6b5d43'; g.lineWidth = 2; g.setLineDash(dash ? [5, 4] : []);
    g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); g.setLineDash([]);
    txt(t, (A.x + B.x) / 2, (A.y + B.y) / 2 - (Math.abs(A.y - B.y) < 20 ? 21 : 0), 11, dash ? '#8fd0d4' : '#b9a57c');   // 橫的線牌子之間太窄，字寫在上面
  }
  for (const n of nodes) {
    const col = WM.COL[regionOf(n.id)] || WM.COL.xishan, here = n.id === mapId(), w = 84, h = 26, x = Math.round(n.x - w / 2), y = Math.round(n.y - h / 2);
    g.fillStyle = n.been ? '#222e38' : '#171f26'; g.fillRect(x, y, w, h);
    g.globalAlpha = n.been ? 1 : .45; g.fillStyle = col; g.fillRect(x, y, 4, h); g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1); g.globalAlpha = 1;
    if (here) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 2, y - 2, w + 4, h + 4); txt('你', n.x, y - 10, 12, '#fff', 1); }
    const nm = MAPS[n.id].name; txt(nm.length > 6 ? nm.slice(0, 6) : nm, n.x + 2, n.y, 12, n.been ? '#efe6cf' : '#77828c', n.been);
    wmMarks(n.id).forEach((k, i) => { const cx = x + w - 7 - i * 15, cy = y - 1; g.fillStyle = '#121a21'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillStyle = k.c; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill();
      g.font = '700 9px "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#121a21'; g.fillText(k.t, cx, cy + .5); });
  }
  // 圖例：畫得到的大區
  const regs = [...new Set(nodes.map(n => regionOf(n.id)))]; let lx = 12;
  for (const r of regs) { g.fillStyle = WM.COL[r] || WM.COL.xishan; g.fillRect(lx, 462, 10, 10); g.font = '500 12px "Noto Sans TC", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#b8c0c8'; const t = FAR.NAME[r] || r; g.fillText(t, lx + 14, 468); lx += 24 + g.measureText(t).width; }
  return c.toDataURL();
}
// 地圖面板加一頁（原本的在 render.js）：Tab／左右鍵或點頁籤換頁
const _wmMap = mapPanel;
mapPanel = function (pg) {
  _wmMap(); if (!PANEL) return;   // 先照原本的開（教學等掛在上面的照跑），再換成有兩頁的
  openPanel({ pg: pg ? 1 : 0,
    render() {
      const w = this.pg;
      return { title: w ? '天下圖' : outdoors() ? '地圖' : '地圖 <small>只畫走過的地方</small>', cls: 'wide map',
        body: tabsHTML([[0, '這一帶'], [1, '天下']], w) + `<img class="bigmap" src="${w ? worldMapURL() : bigMapURL()}" alt="地圖"><p class="note">${w ? '去過的亮著，聽過的暗著；線上是路程。' + wmGraph().nodes.flatMap(n => wmMarks(n.id)).map(k => `<br>${esc(k.t)}　${esc(k.n)}`).join('') + '<br>' : ''}Tab 換頁，M 或 Esc 關閉。</p>` };
    },
    on: { pg(a) { this.pg = +a; } },
    key(c) { if (c === 'KeyM') { closePanel(); return true; } if (c === 'Tab' || c === 'ArrowLeft' || c === 'ArrowRight') { this.pg ^= 1; renderPanel(); return true; } return false; } });
};
