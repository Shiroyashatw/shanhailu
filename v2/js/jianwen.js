'use strict';
/* V2-JD 見聞錄、探查，以及製藥補完在地圖上的部分（醃缸、炸爐）。
 * 見聞錄：條目讀舊版 SHL_LORE.CODEX（js/lore.js 5–31）加鎮西北郊的 c_zz_camp；存在 S.codex（地城刻痕、裂口首領、編號木牌、營碑原本就記在這裡）。
 *   任何地方往 S.codex 加了一條，這裡都會補一張「見聞錄新增」橫幅（jwCodexWatch）；新加的地方請用 loreAdd(id, how)。
 *   閒談講到舊版 NPCS[].codex 對應的第 i 句，記第 i 條（舊版 game.js talk）。勢力面板（J）多一頁「見聞錄」。
 * 探查：舊版 data.js EXPLORE、game.js exploreChance／explore；野外按 E（或動作列「探查」），1 小時（探幽 50 起半小時）、疲累每小時 +3。
 *   舊版的地點對到第二版的「地圖:地點」（JW_SPOTS）；藏物是地上一個可以開的包、新採集點是真的採集點（亮星）、新地點照第二版現有的做法打開。
 * 存檔：S.jw = { found 地點→找到第幾筆, caches 沒開的藏物, pts 探出來的採集點, pk 醃缸裡的東西, broken 炸壞的藥爐 }；P.know（craft.js）、P.restUp（安神）。S.v 不變。
 * 物件 740 藏物、741 醃缸。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.jwcx { display: grid; grid-template-columns: 250px 1fr; gap: 14px; min-height: 380px; }
.jwcx .cl { max-height: 470px; overflow-y: auto; padding-right: 4px; }
.jwcx .cl h4 { margin: 8px 0 3px; font: 700 13px var(--f-ui); color: var(--accent); display: flex; justify-content: space-between; }
.jwcx .cl h4:first-child { margin-top: 0; }
.jwcx .tx h3 { margin: 0 0 6px; font: 700 18px var(--f-story); }
.jwcx .tx p { margin: 0; font: 15px/1.8 var(--f-story); color: var(--paper); }
.jwcx .tx .src { margin-top: 10px; font: 12px var(--f-ui); color: var(--muted); }
.jwhd { display: flex; align-items: baseline; gap: 10px; margin: 2px 0 8px; } .jwhd b { font: 700 16px var(--f-story); } .jwhd span { font: 12px var(--f-ui); color: var(--muted); }
.craft .unk, .craft .unk-ic { color: #e6c84a; font-weight: 700; }
.craft .unk-ic { display: inline-grid; place-items: center; width: 24px; height: 24px; margin-right: 6px; font: 700 18px var(--f-ui); border: 1px dashed #e6c84a; }
.craft .tab.taste img { width: 16px; height: 16px; image-rendering: pixelated; vertical-align: -3px; margin-right: 3px; }
#bar { grid-template-columns: repeat(5, 62px); }
</style>`);

/* ---------- 物件 ---------- */
Object.assign(O, { JW_CACHE: 740, JW_CROCK: 741 });
ODEF[O.JW_CACHE] = { n: '藏著的東西', b: 1, s: 0, l: 0, t: '', mini: '#c8a040' };
ODEF[O.JW_CROCK] = { n: '醃缸', b: 1, s: 0, l: 0, t: '', mini: '#7a4a2a' };
function jwSprites() {
  // 藏物：一個捆死的藍布包袱，壓在油布上
  defObj(O.JW_CACHE, 16, 14, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.3)', 1, 12, 14, 2);
    R(g, OUT, 1, 7, 14, 6); R(g, '#6a5a3a', 2, 8, 12, 4); R(g, '#857248', 2, 8, 12, 1);   // 油布
    R(g, OUT, 3, 2, 10, 10); R(g, '#3a5a8a', 4, 3, 8, 8); R(g, '#5578aa', 4, 3, 3, 3); R(g, '#2a4068', 10, 7, 2, 4);   // 包袱
    R(g, OUT, 6, 0, 4, 3); R(g, '#3a5a8a', 7, 1, 2, 1); R(g, '#c8b080', 4, 6, 8, 1); R(g, '#c8b080', 7, 3, 1, 8);   // 打的結、繩
  });
  // 醃缸：陶缸；v1 蓋著木蓋、壓一塊石頭，缸口露出菜葉（裡面有東西）
  defObj(O.JW_CROCK, 14, 16, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.3)', 1, 14, 12, 2);
    R(g, OUT, 2, 4, 10, 11); R(g, OUT, 1, 6, 12, 7); R(g, '#8a4e2a', 2, 6, 10, 7); R(g, '#a8643a', 3, 5, 8, 9); R(g, '#c07a48', 4, 6, 2, 6); R(g, '#6a3a1e', 9, 7, 2, 7);
    R(g, OUT, 3, 2, 8, 3); R(g, v ? '#8a6a3e' : '#2a1a12', 4, 3, 6, 1);
    if (v) { R(g, '#5a8a3a', 3, 1, 2, 2); R(g, '#78a848', 9, 1, 2, 1); R(g, OUT, 5, 0, 4, 3); R(g, '#8a8a92', 6, 0, 2, 2); }   // 菜葉、壓缸的石頭
  });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); jwSprites(); }; }
// 醃缸擺在客棧灶邊的死角（不擋路）：鎮 → [地圖, x, y]
const JW_CROCK = { hy_inn: ['wild', 94, 15], dy_inn: ['guandao', 26, 20] };

/* ---------- 狀態 ---------- */
function jwS() { const j = S.jw || (S.jw = {}); for (const [k, v] of [['found', {}], ['caches', []], ['pts', []], ['pk', []], ['broken', {}]]) if (!j[k]) j[k] = v; return j; }

/* ---------- 見聞錄 ---------- */
const JW_CATS = SHL_DATA.CODEX_CATS.concat('異獸');   // 天裂、勢力、地理、人物、異象；世界拓展後各區的山海異獸另成一類（舊版的表不動）
const jwCx = () => S.codex || (S.codex = []);
let JW_SEEN = null;   // { s: 哪一局, n: 已經報過幾條 }
// 有人往 S.codex 加了東西：補橫幅（換局、讀檔只記下現況，不報）
function jwCodexWatch() {
  if (!S) return; const cx = jwCx();
  if (!JW_SEEN || JW_SEEN.s !== S) { JW_SEEN = { s: S, n: cx.length }; return; }
  while (JW_SEEN.n < cx.length) { const C = SHL_LORE.CODEX[cx[JW_SEEN.n++]]; if (C && typeof facBanner === 'function') facBanner(`見聞錄新增「${C.title}」`, 'rare'); }
  if (JW_SEEN.n > cx.length) JW_SEEN.n = cx.length;
}
// 記一條見聞（舊版 addCodex）：回 true＝新的
function loreAdd(id, how) {
  if (!id || !SHL_LORE.CODEX[id]) return false; jwCodexWatch(); const cx = jwCx(); if (cx.includes(id)) return false;
  cx.push(id); log(`見聞錄新增「${SHL_LORE.CODEX[id].title}」${how ? '（' + how + '）' : ''}`, 'good'); jwCodexWatch(); return true;
}
{ const RH0 = refreshHUD; refreshHUD = function () { RH0(); jwCodexWatch(); }; }
// 閒談：舊版 NPCS[id].codex[i] ↔ SHL_LORE.NPC[id].chat[i]；第二版鎮民的話是隨機抽一句，講到那一句就記
const jwNp = (s) => s.replace(/\{np:(\w+)\}/g, (_, k) => (SHL_DATA.NPCS[k] || { name: '' }).name);
const JW_TALK = [];
for (const [id, N] of Object.entries(SHL_DATA.NPCS)) { const L = SHL_LORE.NPC[id]; if (N.codex && L && L.chat) N.codex.forEach((c, i) => { if (L.chat[i]) JW_TALK.push([jwNp(L.chat[i]), c, N.name]); }); }
{ const TL0 = talkLine; talkLine = function (e) { const s = TL0(e); if (typeof s === 'string') for (const [line, c, nm] of JW_TALK) if (s.includes(line)) loreAdd(c, nm); return s; }; }

// 勢力面板（J）的「見聞錄」頁：插在「門派」前面（門派那頁要是最後一頁，panel_evil.js）；頁名後面寫 x／總數
{ const i = FAC_TABS.indexOf('門派'); FAC_TABS.splice(i < 0 ? FAC_TABS.length : i, 0, '見聞錄'); }
function jwCodexHTML(sel) {
  const cx = jwCx(), all = Object.keys(SHL_LORE.CODEX), C = SHL_LORE.CODEX[sel], last = cx.slice(-3);
  const list = JW_CATS.map(cat => { const ids = all.filter(id => SHL_LORE.CODEX[id].cat === cat);
    // 一條一格（V2-LE）：記下的亮著、點了右邊看全文，新記的右下角「新」；沒記的是暗的「？」
    return `<h4>${cat}<span>${ids.filter(id => cx.includes(id)).length}/${ids.length}</span></h4>` + cellsHTML(ids.map(id => cx.includes(id)
      ? { ic: icoURL('ui_codex'), n: esc(SHL_LORE.CODEX[id].title), tip: `${cat}・第 ${cx.indexOf(id) + 1} 條記下的`, act: 'cx', arg: id, sel: id === sel, br: last.includes(id) ? '新' : '' }
      : { ic: icoURL('n_unknown'), n: '？？？', tip: '還沒記下', dim: 1 }), 0); }).join('');
  const tx = C && cx.includes(sel) ? `<h3>${esc(C.title)}</h3><p>${esc(C.text)}</p><p class="src">${C.cat}・第 ${cx.indexOf(sel) + 1} 條記下的</p>`
    : '<p class="note">還沒有記下任何見聞。跟鎮上的人閒談、在野外按 E 探查、細看地城壁上的刻痕，都會記到這裡。</p>';
  return `<div class="jwhd"><b>見聞錄 ${cx.filter(id => SHL_LORE.CODEX[id]).length}／${all.length}</b><span>天裂之後，各地聽來、看來的事</span></div><div class="jwcx"><div class="cl">${list}</div><div class="tx">${tx}</div></div>`;
}
{ const T0 = facTabsHTML; facTabsHTML = (pg) => T0(pg).replace('>見聞錄<', `>見聞錄 ${jwCx().filter(id => SHL_LORE.CODEX[id]).length}／${Object.keys(SHL_LORE.CODEX).length}<`); }   // 每一頁的分頁列都帶數字
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'codex' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render;
  if (tab === 'codex') PANEL.pg = FAC_TABS.indexOf('見聞錄');
  PANEL.cxSel = jwCx().slice(-1)[0] || null;
  PANEL.render = function () {
    const me = FAC_TABS.indexOf('見聞錄');
    const r = this.pg !== me ? r0.call(this) : { title: '勢力', cls: 'wide fac', body: facTabsHTML(this.pg) + jwCodexHTML(this.cxSel) };
    return r;
  };
  PANEL.key = function (c) { const k = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0, n = FAC_TABS.length; if (!k) return false; this.pg = (this.pg + k + n) % n; renderPanel(); return true; };
  PANEL.on.cx = function (id) { this.cxSel = id; };
  renderPanel();
}; }

/* ---------- 探查 ---------- */
// 第二版的「地圖:地點」→ 舊版的地點（data.js EXPLORE 的鍵）；「地圖:*」＝那張圖其他地點。沒列的地點探得出落空，探不到東西
const JW_SPOTS = { 'wild:野徑岔口': 'chakou', 'wild:青霧藥林': 'qingwu', 'wild:赤石廢礦': 'chishi', 'wild:枯骨獸徑': 'kugu', 'wild:亂葬古窯': 'guyao',
  'guandao:官道驛站': 'yizhan', 'guandao:關前': 'duyin', 'guandao:破曉營': 'poxiao', 'fuzhao:深沼': 'jiku', 'fuzhao:*': 'fuzhao',
  'nanhuang:撿骨師營地': 'shigu', 'nanhuang:酉神裂口': 'liekou' };
const JW_N = { hours: 1, fast: 0.5, fat: 3, xp: 7, dl: 15, beastP: 0.15 };   // 舊版 explore：1 小時、探幽 50 半小時、疲累每小時 3、熟練 7（減免門檻 找到幾筆×15）、落空 15% 驚動野獸
const jwArea = () => (outdoors() && !inTown(P.x, P.y) ? areaAt(P.x, P.y) : null);
function jwSpot() { const a = jwArea(); if (!a) return null; const m = mapId(); return JW_SPOTS[m + ':' + a[0]] ? m + ':' + a[0] : JW_SPOTS[m + ':*'] ? m + ':*' : m + ':' + a[0]; }
const jwList = (spot) => ((spot && SHL_DATA.EXPLORE[JW_SPOTS[spot]]) || []).filter(e => e.id !== 'e_fz4').slice(0, 3);   // e_fz4 是舊版盜墓補的重複見聞
function jwChance(spot) {
  const n = jwS().found[spot] || 0;
  if (n >= jwList(spot).length) return clamp(0.1 + (attrVal('ling') - 10) * 0.01, 0.05, 0.2);
  return clamp(0.55 + (attrVal('ling') - 10) * 0.04 + profLv('tanyou') * 0.006 - n * 0.08, 0.15, 0.95);
}
const jwHours = () => (perk('tanyou', 50) ? JW_N.fast : JW_N.hours);
function jwWhy() {
  if (!outdoors()) return '這裡沒辦法探查。';
  if (inTown(P.x, P.y)) return '鎮裡沒什麼好探的，出了鎮再說。';
  if (!jwArea()) return '這裡是大路，走到附近的地點再探查。';
  if (dangerNear()) return '附近有敵人，沒辦法專心探查。';
  return '';
}
// 身邊找一格空地（不擋路：四周走得到的格子連成一段）；node：要在同一個地點裡
function jwFree(r0, r1, area) {
  const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], walk = (x, y) => inb(x, y) && passable(x, y) && !OB[K(x, y)];
  const c = [];
  for (let dy = -r1; dy <= r1; dy++) for (let dx = -r1; dx <= r1; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); if (d >= r0) c.push([P.x + dx, P.y + dy, d + h2(P.x + dx, P.y + dy, 741)]); }
  c.sort((a, b) => a[2] - b[2]);
  for (const [x, y] of c) {
    const k = K(x, y); if (!inb(x, y) || x < 2 || y < 2 || x > MW - 3 || y > MH - 3 || !walk(x, y) || entAt(x, y) || ROAD[k] || ZN[k] >= 0 || NODE_AT[k] || inTown(x, y)) continue;
    const g = GR[k]; if (g === G.WATER || g === G.BRIDGE || (typeof wetGround === 'function' && wetGround(g)) || g === G.BOARD) continue;
    if (area && areaAt(x, y) !== area) continue;
    if (S.gitems.some(i => i.x === x && i.y === y) || fires().some(f => f.x === x && f.y === y)) continue;
    const w = RING.map(([u, v]) => walk(x + u, y + v)); let runs = 0; for (let i = 0; i < 8; i++) if (w[i] && !w[(i + 7) % 8]) runs++;
    if (w.some(v => !v) && !(runs === 1 && w.some((v, i) => v && i % 2 === 0))) continue;
    return [x, y];
  }
  return null;
}
const JW_PT_O = { vine_du: 'GN_DU', ore_cu: 'GN_CU', bog_iron: 'GN_BOG' };   // 舊版 point.item → 第二版的採集點物件
let JW_PING = [];   // 新出現的東西：地上一圈金光（畫面用）
function jwExplore(go) {
  if (S.over || S.arrest) return;
  const why = jwWhy(); if (why) { log(why, 'bad'); return; }
  if (!go) return actRing(jwHours() * 60, '探查', () => jwExplore(1));
  const a = jwArea(), spot = jwSpot(), L = jwList(spot), J = jwS(), n = J.found[spot] || 0, p = jwChance(spot);
  if (!passTime(jwHours() * 60, { fat: JW_N.fat })) { if (!S.over && !S.arrest) log('你被打斷了，沒探出什麼。', 'bad'); return; }
  gainProf('tanyou', JW_N.xp, n * JW_N.dl);
  const F = window.JW_FORCE;   // 測試鉤：{ hit: true／false 找到與否, beast: true／false 落空時驚不驚動 }
  if (n >= L.length || !(F && F.hit !== undefined ? F.hit : rnd() < p)) {
    const t = pick(SHL_LORE.MISS); log(`探查${a[0]}：${t}`); say([P.x, P.y], t);
    if (!perk('tanyou', 25) && (F && F.beast !== undefined ? F.beast : rnd() < JW_N.beastP)) {
      const sp = DIRS.map(([dx, dy]) => [P.x + dx * 2, P.y + dy * 2]).find(([x, y]) => passable(x, y) && !entAt(x, y)) || DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y));
      if (sp) { const en = localBeast(), e = spawnFoe(en, sp[0], sp[1]); alertFoe(e, false); log(`動靜太大，驚動了${FOE[en].name}。`, 'bad'); UI.emote(P, '!'); UI.stopAuto(); }
    }
    UI.refresh(); return;
  }
  const e = L[n], T = SHL_LORE.EXPLORE[e.id] || { title: '有所發現', text: '' }; J.found[spot] = n + 1;
  log(`探查${a[0]}：發現「${T.title}」`, 'good');
  let res = '';
  if (e.kind === 'lore') { loreAdd(e.codex, '探查'); res = `記入見聞錄：${SHL_LORE.CODEX[e.codex].title}`; }
  else if (e.kind === 'cache') {
    const at = jwFree(1, 3) || jwFree(1, 6); if (at) { J.caches.push({ m: mapId(), x: at[0], y: at[1], s: spot, i: n }); jwSync(); JW_PING.push({ x: at[0], y: at[1], t0: performance.now() }); res = '東西就在身邊，過去打開。'; }
    else { jwOpen({ s: spot, i: n }); res = '東西收進背包了。'; }
  } else if (e.kind === 'point') {
    const lair = e.point.kind === 'track' && LAIRS.find(l => l.src && l.src[0] === JW_SPOTS[spot] && l.src[1] === e.point.id);
    if (lair) { JW_PING.push({ x: lair.tr[0], y: lair.tr[1], t0: performance.now() }); res = `${e.point.label}就在附近（地圖上那處獸跡）。`; }   // 鹿徑第二版一開始就擺了（beast.js）
    else { const o = O[JW_PT_O[e.point.item]], at = o && (jwFree(2, 6, a) || jwFree(1, 9, a));
      if (at) { J.pts.push({ m: mapId(), x: at[0], y: at[1], o, n: e.point.max, a: a[0], label: e.point.label }); jwSync(); JW_PING.push({ x: at[0], y: at[1], t0: performance.now() }); res = `這裡從此多了一處「${e.point.label}」。`; }
      else { J.found[spot] = n; res = '可惜這一帶沒地方落腳，改天再來看。'; } }
  } else if (e.kind === 'node') {
    if (e.node === 'yachao' && typeof facX === 'function') { facX().nest = 1; res = '順著羽尖的方向，是岔口北邊那座塌了的烽燧——鴉巢。'; }
    else if (e.node === 'guzhong' && typeof ridgeKnow === 'function') { ridgeKnow(); res = '石板道通到東南那座孤墩：退水時有一道泥脊踩得過去。'; }
    else res = '地圖上多了一個地方。';
  } else if (e.kind === 'fight') {
    const sp = DIRS.map(([dx, dy]) => [P.x + dx * 2, P.y + dy * 2]).find(([x, y]) => passable(x, y) && !entAt(x, y));
    if (sp) { const f = spawnFoe(e.enemy[0], sp[0], sp[1]); for (const [k, c] of e.items || []) f.inv.push({ id: k, n: c }); alertFoe(f, false); UI.emote(P, '!'); UI.stopAuto(); }
    res = '';
  }
  if (res) log(res, 'good');
  if (typeof sfx === 'function') sfx('up');
  UI.info('探查・' + T.title, T.text + (res ? '\n\n' + res : ''));
  UI.refresh();
}
// 打開藏物（舊版 cache：items、silver、eq 品級）
function jwOpen(c) {
  const e = jwList(c.s)[c.i]; if (!e) return;
  const names = [];
  for (const [k, n] of e.items || []) { addItem(k, n); names.push(ITEMS[k].n + ' ×' + n); }
  if (e.eq && typeof lootEq === 'function') { const it = lootEq({ [e.eq]: 1 }); addItem(it.id, 1, 0, it.q, 0, ixOf(it)); names.push(itemName(it)); }
  if (e.silver) { P.gold += e.silver; names.unshift('銀兩 +' + e.silver); }
  log('到手：' + names.join('、'), 'good'); if (typeof sfx === 'function') sfx('open');
}
Object.assign(ODEF[O.JW_CACHE], {
  use(x, y) { const J = jwS(), i = J.caches.findIndex(c => c.m === mapId() && c.x === x && c.y === y); if (i < 0) return;
    const c = J.caches.splice(i, 1)[0]; OB[K(x, y)] = 0; JW_PUT.delete(K(x, y)); jwOpen(c); UI.refresh(); },
  hint() { return { how: '撞上去', act: '打開', t: '', st: '探查找到的', off: false }; }
});

/* ---------- 醃缸（craft.js 醃的成品放這裡，隔日起能取） ---------- */
function jwPickle(b, out, n, q) { jwS().pk.push({ b, out, n, q, ready: day() + CK.peng.methods.yan.delay }); jwSync(); }
const jwCrockAt = (x, y) => Object.keys(JW_CROCK).find(b => JW_CROCK[b][0] === mapId() && JW_CROCK[b][1] === x && JW_CROCK[b][2] === y);
Object.assign(ODEF[O.JW_CROCK], {
  use(x, y) {
    const b = jwCrockAt(x, y), J = jwS(), mine = J.pk.filter(p => p.b === b), ready = mine.filter(p => p.ready <= day());
    if (ready.length) { for (const p of ready) { addItem(p.out, p.n, 0, p.q); J.pk.splice(J.pk.indexOf(p), 1); } log(`從醃缸裡取出${ready.map(p => ITEMS[p.out].n + ' ×' + p.n).join('、')}。`, 'good'); if (typeof sfx === 'function') sfx('pick'); jwSync(); UI.refresh(); return; }
    UI.info('醃缸', mine.length ? `缸裡醃著${mine.map(p => ITEMS[p.out].n + ' ×' + p.n).join('、')}，第 ${Math.min(...mine.map(p => p.ready))} 日起才能取。` : '空的醃缸，缸口一股酸味。在灶上選「醃」，醃好的東西會放在這裡，隔日來取。');
  },
  hint(k, x, y) { const b = jwCrockAt(x, y), mine = b ? jwS().pk.filter(p => p.b === b) : [], r = mine.some(p => p.ready <= day());
    return { how: '撞上去', act: r ? '取醃菜' : '看醃缸', t: '', st: mine.length ? (r ? '醃好了' : '還在醃') : '空的', off: false }; }
});

/* ---------- 把探出來的東西、醃缸擺回地圖（換圖、讀檔、換局都對一次；畫面每格也對） ---------- */
const JW_PUT = new Map(); let JW_PUT_MAP = null;
function jwSync() {
  if (!S || !OB) return;
  if (JW_PUT_MAP !== CUR_MAP) { JW_PUT.clear(); JW_PUT_MAP = CUR_MAP; }
  const J = jwS(), m = mapId(), want = new Map();
  if (CUR_MAP === m) {
    for (const c of J.caches) if (c.m === m) want.set(K(c.x, c.y), [O.JW_CACHE]);
    for (const p of J.pts) if (p.m === m) want.set(K(p.x, p.y), [p.o, p]);
    for (const b in JW_CROCK) if (JW_CROCK[b][0] === m) want.set(K(JW_CROCK[b][1], JW_CROCK[b][2]), [O.JW_CROCK, null, b]);
  }
  for (const [k, o] of JW_PUT) if (!want.has(k)) { if (OB[k] === o) OB[k] = 0; if (NODE_AT[k] && NODE_AT[k].jw) delete NODE_AT[k]; JW_PUT.delete(k); }
  for (const [k, [o, p, b]] of want) {
    if (OB[k] && OB[k] !== o) continue;
    OB[k] = o; JW_PUT.set(k, o);
    if (p && !NODE_AT[k]) NODE_AT[k] = { o, i: 0, n: p.n, a: p.a, jw: 1 };
    if (b) OVAR[k] = J.pk.some(x => x.b === b) ? 1 : 0;
  }
}
{ const NG0 = newGame; newGame = function () { NG0(); P.know = {}; jwSync(); }; }
{ const LS0 = loadState; loadState = function (o) { const r = LS0(o); if (r) jwSync(); return r; }; }
{ const GM0 = gotoMap; gotoMap = function (...a) { GM0(...a); jwSync(); }; }
{ const NS0 = npcSync; npcSync = function () { NS0(); jwSync(); }; }

/* ---------- 炸爐的那一下、炸壞的爐（畫面） ---------- */
let JW_BOOM = null;
// 店裡的爐（藥鋪的桌子）在哪一格
function jwStoveAt(place) { const z = BIDX[place]; if (z === undefined) return null; for (let k = 0; k < OB.length; k++) if (OB[k] === O.TABLE && ZN[k] === z) return [k % MW, (k / MW) | 0]; return null; }
function jwBoom(c) {
  const f = c.place === 'fire' && fireNear(P.x, P.y), at = f ? [f.x, f.y] : jwStoveAt(c.place) || [P.x, P.y];
  JW_BOOM = { x: at[0], y: at[1], t0: performance.now() };
  if (f) jwS().stoveAt = { m: mapId(), x: f.x, y: f.y };   // 行腳藥爐炸在營火邊：修好以前、這堆火的灰還在，地上看得到
  if (typeof edgeFlash === 'function') edgeFlash('rgba(255,214,140,.85)');
  FLOATS.push({ x: at[0], y: at[1] - 1, text: '炸爐', color: '#ff9a4a', t0: performance.now(), dur: 1600 });
  if (typeof sfx === 'function') sfx('hurt');
}
// 炸壞的行腳藥爐畫在哪：炸的那堆火（燒著、餘燼、灰都算）還在這張圖上、爐還沒修
function jwStoveShown() { const a = S.jw && S.jw.stoveAt; return a && S.jw.broken && S.jw.broken.stove && a.m === mapId() && (S.fires || []).some((f) => f.x === a.x && f.y === a.y) ? a : null; }
{ const IF0 = itemFx; itemFx = function (it) { const t = IF0(it); return it && it.id === 'stove' && S && S.jw && S.jw.broken && S.jw.broken.stove ? (t ? t + ' · ' : '') + '炸壞了，要到藥鋪修' : t; }; }
function jwFx(now) {
  if (!S) return;
  const at = (x, y) => [x * 16 - camx, y * 16 - camy];
  // 炸壞的店爐：桌上一只裂開燻黑的藥爐，冒著細煙
  const br = (S.jw && S.jw.broken) || {};
  const cracked = (sx, sy) => {
    R(vg, 'rgba(20,16,20,.55)', sx - 1, sy - 2, 18, 6);
    R(vg, OUT, sx + 4, sy - 4, 8, 7); R(vg, '#3a3434', sx + 5, sy - 3, 6, 5); R(vg, '#55504c', sx + 5, sy - 3, 2, 2); R(vg, '#120e0e', sx + 8, sy - 4, 1, 4); R(vg, '#120e0e', sx + 9, sy - 1, 2, 1);   // 爐身與裂縫
    R(vg, '#2a2424', sx + 1, sy + 3, 2, 1); R(vg, '#2a2424', sx + 13, sy + 2, 2, 1);   // 碎片
    for (let i = 0; i < 3; i++) { const u = ((now / 1600 + i / 3) % 1), r = 2 + u * 4; vg.fillStyle = `rgba(60,56,60,${.55 * (1 - u)})`; vg.fillRect(Math.round(sx + 8 + Math.sin(u * 6 + i) * 2 - r / 2), Math.round(sy - 6 - u * 16 - r / 2), Math.round(r), Math.round(r)); }
  };
  for (const pl in br) { if (pl === 'stove' || !br[pl]) continue; const t = jwStoveAt(pl); if (t) cracked(...at(t[0], t[1])); }
  const sa = jwStoveShown(); if (sa) { const [sx, sy] = at(sa.x, sa.y); cracked(sx + 11, sy + 6); }   // 行腳藥爐：倒在營火右下角
  // 炸開那一下：白光一閃、火星、一大團黑煙往上翻
  if (JW_BOOM) { const d = now - JW_BOOM.t0, [sx, sy] = at(JW_BOOM.x, JW_BOOM.y);
    if (d > 3600) JW_BOOM = null;
    else {
      if (d < 260) { const r = 6 + d / 12; vg.fillStyle = `rgba(255,244,200,${.9 - d / 300})`; vg.fillRect(Math.round(sx + 8 - r), Math.round(sy + 4 - r), Math.round(r * 2), Math.round(r * 2)); vg.fillStyle = `rgba(255,150,60,${.7 - d / 380})`; vg.fillRect(Math.round(sx + 8 - r * 1.5), Math.round(sy + 4 - r / 2), Math.round(r * 3), Math.round(r)); }
      if (d < 900) for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.3, v = d / 900, rr = 4 + v * 22; R(vg, i % 2 ? '#ffd27a' : '#ff8a3a', Math.round(sx + 8 + Math.cos(a) * rr), Math.round(sy + 4 + Math.sin(a) * rr * .7 + v * v * 10), 1, 1); }
      for (let i = 0; i < 9; i++) { const u = clamp((d - i * 90) / 3000, 0, 1); if (!u) continue; const r = 4 + u * 14, ox = Math.sin(i * 2.1) * 7 + u * Math.sin(i) * 8;
        vg.fillStyle = `rgba(28,24,28,${.8 * (1 - u)})`; vg.fillRect(Math.round(sx + 8 + ox - r / 2), Math.round(sy - u * 40 - r / 2), Math.round(r), Math.round(r)); }
    } }
  // 新出現的東西：一圈金光
  JW_PING = JW_PING.filter(p => now - p.t0 < 2600);
  for (const p of JW_PING) { const u = (now - p.t0) / 2600, [sx, sy] = at(p.x, p.y), r = 4 + u * 14; vg.strokeStyle = `rgba(255,220,110,${1 - u})`; vg.lineWidth = 1; vg.strokeRect(Math.round(sx + 8 - r) + .5, Math.round(sy + 8 - r) + .5, Math.round(r * 2), Math.round(r * 2)); }
}
{ const DS0 = drawSparks; drawSparks = function (now, dn) { DS0(now, dn); jwFx(now); }; }

/* ---------- 安神：下一次睡覺疲累回復加成（camp.js 的露宿、客棧的床；睡過就用掉） ---------- */
{ const SI0 = sleepInfo; sleepInfo = function () { const r = SI0(); if (P.restUp) r.rec *= 1 + P.restUp / 100; return r; }; }
{ const CS0 = campSleep; campSleep = function () { const t = S.t, u = P.restUp; CS0(); if (u && S.t > t) { P.restUp = 0; log(`睡得很沉（安神：疲累回復 +${u}%）。`, 'good'); } }; }
{ const SU0 = sleepUntilMorning; sleepUntilMorning = function (o) { SU0(o); P.restUp = 0; }; }

/* ---------- 湯三日會壞（舊版 time.newDay 的 rot）：過了 rx 那天的那一疊變藥渣；說明框寫還能放幾天 ---------- */
function soupSpoil() {
  let n = 0;
  for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (it.rx && it.rx < day()) { n += it.n; P.inv.splice(i, 1); addItem('dregs', it.n); } }
  if (!n) return; fixEq(); log(`${n} 份湯放壞了，只剩藥渣。`, 'bad'); if (!P._away) UI.float(P.x, P.y, '湯壞了', '#b0a080'); UI.refresh();
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); if (S && P && P.inv.some((it) => it.rx && it.rx < day())) soupSpoil(); }; }
// 湯放進箱櫃、再拿出來，哪天壞（rx）要跟著：原本一放進去就丟掉，放箱子裡的湯永遠不壞（第 38 批 8E 回報）
let soupRxTake = 0;
{ const P0 = putInto; putInto = function (k, idx) {
  const it = P.inv[idx]; if (!it || !it.rx) return P0(k, idx);
  const c = S.cont[k], f = c.items.find(x => x.id === it.id && x.rx === it.rx && !x.t0 && (x.st || 0) === (it.st || 0) && gradeOf(x) === gradeOf(it));
  if (f) f.n += 1; else c.items.push(Object.assign({ id: it.id, n: 1, rx: it.rx }, it.st && { st: it.st }, it.q && { q: it.q }));
  removeItem(idx, 1); UI.refresh();
}; }
{ const T0 = takeFrom; takeFrom = function (k, i, go) {
  const c = S.cont[k], it = c && c.items[i]; if (!it || !it.rx) return T0(k, i, go);
  soupRxTake = it.rx; try { return T0(k, i, go); } finally { soupRxTake = 0; }
}; }
// 店裡買的、撿的同名湯不併進會壞的那一疊（addItem 沒給 x 時照舊併：先把會壞的疊拿開再放回原位）
{ const AI0 = addItem; addItem = function (id, n, st, q, lk, x) {
  if (!x && soupRxTake) x = { rx: soupRxTake };   // 從箱子拿回來的湯：哪天壞照舊
  if (x || !P || !P.inv || !P.inv.some((it) => it.rx && it.id === id)) return AI0(id, n, st, q, lk, x);
  const keep = []; P.inv.forEach((it, i) => { if (it.rx && it.id === id) keep.push([it, i]); }); P.inv = P.inv.filter((it) => !(it.rx && it.id === id));
  try { return AI0(id, n, st, q, lk, x); } finally { for (const [it, i] of keep) P.inv.splice(i, 0, it); }
}; }
{ const IF0 = itemFx; itemFx = function (it) { const t = IF0(it); if (!it || !it.rx) return t; const d = it.rx - day(); return (t ? t + ' · ' : '') + (d > 0 ? `湯，還能放 ${d} 天` : '湯，今天過了就壞'); }; }

/* ---------- 動作列「探查」與 E 鍵 ---------- */
{ const bar = $('bar'), b = document.createElement('button'); b.type = 'button'; b.dataset.a = 'explore'; b.innerHTML = '探查<small>E</small>'; b.title = '在野外地點花 1 小時四處翻找';
  bar.insertBefore(b, bar.querySelector('[data-a="stance"]')); b.addEventListener('click', () => jwKey()); }   // input.js 的 action() 不認得 explore，照樣不做事
const jwKey = () => { if (S && canAct()) jwExplore(); };
addEventListener('keydown', (ev) => {
  if (ev.code !== 'KeyE' || ev.ctrlKey || ev.metaKey || ev.altKey || !S || PANEL || HEAD || ACT || PICKDIR || (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName))) return;
  ev.preventDefault(); if (!ev.repeat) jwKey();
});

/* ---------- 說明 ---------- */
HELP_CAT['見聞與探查'] = 1;
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), m = p.find(x => x[0] === '製作與術');
  if (m) m[1] = m[1].replace(/<\/div>$/, `<b>藥性</b><span>材料只看得出第一種藥性，其餘寫「？」：煉過、嚐一口（耗一件；毒傷身、迷會睡著、煞加侵蝕）或在藥鋪請教（${CK.yao.N.teachCost} 兩）才認得。熟練 ${CK.yao.N.hintLv[0]} 起，配錯會說差在哪；毒和化毒都多又差不多時會炸爐，爐要修</span><b>醃</b><span>客棧的灶選「醃」：半小時，一次三份，隔天到灶邊的醃缸取</span><b>湯會壞</b><span>用水煎的藥湯、用煮的湯，放三天就壞成藥渣（滑鼠停上去看還能放幾天）；加鹽、做成丸散、照封存的方子（金創藥水之類）不會壞</span></div>`);
  const i = p.findIndex(x => x[0] === '野外') + 1 || p.length;
  p.splice(i, 0, ['見聞與探查', kv([['見聞錄', `按 J 開勢力面板的「見聞錄」頁：天裂、勢力、地理、人物、異象、異獸六類，共 ${Object.keys(SHL_LORE.CODEX).length} 條，沒記下的寫「？？？」`],
    ['怎麼記', '跟鎮民閒談（有些人講到某句就記下）、在野外探查、細看地城壁上的刻痕、看南荒的編號木牌、北郊的營碑'],
    ['E 探查', `在野外的地點按 E（或動作列「探查」）：花 ${JW_N.hours} 小時、疲累 +${JW_N.fat}，頭上一圈填滿才算；中途走開就作罷`],
    ['找得到什麼', '每個地點有一到三樣，照順序一樣一樣找到：見聞、藏著的東西（地上一個包，過去打開）、新的採集點（亮星）、新地方、埋伏的人。找完了大多落空'],
    ['機率', '靈覺越高、探幽越熟越容易；同一個地方找到越多越難。落空時有一成五驚動附近的野獸'],
    ['探幽', '探查會長探幽熟練：25 起落空不會驚動野獸，50 起只花半小時。地城裡察覺、拆陷阱也靠它'],
    ['哪裡有', '灰窯原的岔口、藥林、廢礦、獸徑、古窯口；官道的驛站、關前、破曉營；腐骨沼、沉淵祭窟口；南荒的撿骨師營地、酉神裂口']])]);
  return p;
}; }
