/* 各大區的事（V2 第 35 批）：一個大區同時一件的多日事件。跟西山那套「全世界一件」的大事（evt.js）分開，互不擋。
   排程只看世界種子與日期：人不在那一區、沒讀過那張圖，事件也照排，所以排程不存檔；玩家做了什麼由各事件記在自己的 S.<代號>（用 ev.start 當鑰匙分辨是哪一次）。
   登記：REVT.<id> = { n 名字, region 大區, maps: [看得到這件事的圖…], len 幾天（1–8）, season: [0–3 哪幾季才會有]（可省）,
                       tag(ev) 狀態牌上的字（可省，預設用名字）, what 在當地打聽到的一句, rumor 別的大區聽到的說法（可省，預設用 what） }
   用法：revtOn('id') → 正在進行就回 { id, start, end, day 第幾天（1 起）, left 還剩幾天 }，否則 null；revtAt(大區, 第幾天) 查任何一天。
   規則各事件寫在自己的檔（包自己那張圖的 tick／dawn，先看 revtOn）。告知這裡統一做：狀態牌、打聽「最近有什麼事」、天下圖上的記號。
   測試：window.REVT_FORCE = { id, day } 讓那件事現在是第 day 天。 */
const REVT = {}, REVT_CFG = { slot: 12, p: .75, first: 4 };   // 每個大區每 12 天一個空檔，七成半會有事；開局頭三天不排
const _rvC = new Map();
const revtOff = (region) => Math.floor(wr('revt:' + region, 0, 9) * REVT_CFG.slot);   // 各區的空檔錯開，不會同一天一起開始
// 那一區第 k 個空檔排了什麼：{ id, start, end（不含） } 或 null
function revtSlot(region, k) {
  const key = wseed() + ':' + region + ':' + k; if (_rvC.has(key)) return _rvC.get(key);
  let r = null; const ids = Object.keys(REVT).filter(id => REVT[id].region === region);
  if (k >= 0 && ids.length && (wr('revt:' + region, k, 0) < REVT_CFG.p || (k > 0 && !revtSlot(region, k - 1)))) {   // 第 37 批 7M：不連著兩個空檔都沒事（原本最長四五十天一件都沒有）
    const base = k * REVT_CFG.slot + revtOff(region) + 1, prev = k > 0 ? revtSlot(region, k - 1) : null;
    let ok = ids.filter(id => !REVT[id].season || REVT[id].season.includes(SHL_TIME.seasonOf((base - 1) * 1440)));
    if (ok.length > 1 && prev) ok = ok.filter(id => id !== prev.id);   // 不連著來同一件
    if (ok.length) {
      const id = ok[Math.floor(wr('revt:' + region, k, 1) * ok.length)], len = clamp(REVT[id].len || 3, 1, REVT_CFG.slot - 4);
      let start = base + Math.floor(wr('revt:' + region, k, 2) * (REVT_CFG.slot - len - 2));   // 留在空檔裡，跟下一件至少隔兩天
      if (REVT[id].season && !REVT[id].season.includes(SHL_TIME.seasonOf((start - 1) * 1440))) start = base;   // 空檔跨季：挑季節的事退回空檔頭一天（那天一定在季裡）
      if (start >= REVT_CFG.first) r = { id, start, end: start + len };
    }
  }
  _rvC.set(key, r); return r;
}
function revtAt(region, d) {
  const F = window.REVT_FORCE; if (F && REVT[F.id] && REVT[F.id].region === region) { const len = REVT[F.id].len || 3, n = F.day || 1; return { id: F.id, start: d - n + 1, end: d - n + 1 + len, day: n, left: len - n + 1 }; }
  const s = revtSlot(region, Math.floor((d - 1 - revtOff(region)) / REVT_CFG.slot));
  return s && d >= s.start && d < s.end ? { id: s.id, start: s.start, end: s.end, day: d - s.start + 1, left: s.end - d } : null;
}
const revtOn = (id) => { const E = REVT[id]; if (!E) return null; const e = revtAt(E.region, day()); return e && e.id === id ? e : null; };
const revtOfMap = (m) => { const e = MAPS[m] && MAPS[m].region ? revtAt(MAPS[m].region, day()) : null; return e && REVT[e.id].maps.includes(m) ? e : null; };   // 這張圖上現在看得到的事
const revtRegions = () => [...new Set(Object.values(REVT).map(E => E.region))];
const revtTag = (e) => { const E = REVT[e.id]; return E.tag ? E.tag(e) : E.n; };

/* ---------- 告知 ---------- */
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(), e = revtOfMap(mapId()); if (!e) return r;
  return r + `<span class="stirl" style="color:#e8c080" data-tip="${esc(REVT[e.id].what || '')}">這一帶：${esc(revtTag(e))}，${e.left > 1 ? `還有 ${e.left} 天` : '今天過去'}</span>`;
}; }
// 打聽「最近有什麼事」：這一區的排最前面，別區的最多兩件（聽說……）
{ const N0 = tcNews; tcNews = function (e) {
  const here = regionOf(mapId()), mine = [];
  for (const R of revtRegions()) { const ev = revtAt(R, day()); if (!ev) continue; const E = REVT[ev.id];
    if (R === here) mine.unshift({ t: `「${E.what || E.n}」` }); else if (mine.filter(x => x.far).length < 2) mine.push({ far: 1, t: `「聽說${FAR.NAME[R] || R}那邊${E.rumor || E.what || E.n}」` }); }
  return mine.length ? mine.concat(N0(e).filter(x => !/太平得很/.test(x.t))).slice(0, 4) : N0(e);
}; }
// 天下圖：有事的圖右上角一個「事」
WM.MARKS.push((m) => { const e = revtOfMap(m); return e ? [{ c: '#e8a070', t: '事', n: `${MAPS[m].name}：${revtTag(e)}（${e.left > 1 ? `還有 ${e.left} 天` : '今天過去'}）` }] : []; });
