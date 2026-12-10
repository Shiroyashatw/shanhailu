'use strict';
/* 格子元件（V2-UB）：背包、買賣、箱子、扒竊、搜身、送禮共用。樣式在 index.html 的「格子」段。
   gridHTML(list, o) 回傳一塊 8 欄的格子；滑鼠移上去的說明卡共用一張 #gtip。 */
const GRID_COLS = 8;
let GTIP = [];   // 這次畫面上每一格的 [物品, 多一行]（說明卡用）；renderPanel 開頭清掉
app.insertAdjacentHTML('beforeend', '<div id="gtip" role="tooltip"></div>');
const gtipEl = $('gtip');

// list：物品實例陣列 {id, n, st, q}。o 的欄位都可省略，函式收 (it, k)，k 是在 list 裡的位置：
//   act、arg(it, k)：點下去呼叫面板的 on[act](arg)；沒有 act 就只能看
//   br(it, k)：右下角的字（價錢、成功率）；沒給就是數量，給了數量移到右上角
//   no(it, k)：右下角紅字（買不起）；dim(it, k)：整格變暗（不收、不能送）
//   mark(it, k)：左上角記號（'E' 已裝備、技能欄的數字）；有記號的（贓物紅點、天星貨橙點，black.js）自己會有點
//   sel(it, k)：選中；cls(it, k)：多掛的 class；tip(it, k)：說明卡多一行
//   rows：至少畫幾列（空格補滿，看得出格子數）
//   drag(it, k)：拖曳的來源代號（drag.js）；zone：整塊格子當拖曳的目標代號
function gridHTML(list, o) {
  o = o || {}; const f = (k, it, i, d) => (o[k] ? o[k](it, i) : d);
  const cells = list.map((it, i) => {
    const br = f('br', it, i, null), mk = f('mark', it, i, ''), n = it.n > 1 && !it.purse ? it.n : '';
    const cls = qCls(it) + afCls(it) + (f('sel', it, i) ? ' sel' : '') + (f('dim', it, i) ? ' dim' : '') + (f('cls', it, i, '') || '');
    const g = GTIP.push([it, f('tip', it, i, '')]) - 1, act = (o.act ? ` data-act="${o.act}" data-arg="${f('arg', it, i, i)}"` : '') + (o.drag ? ` data-drag="${o.drag(it, i)}"` : '');
    return `<button class="gc${cls}" type="button"${act} data-g="${g}" aria-label="${esc(itemName(it))}"><img src="${itemIconURL(it.id)}" alt="">`
      + (mk || it.st ? `<i class="mk">${mk}${it.st ? `<s data-m="${it.st}"></s>` : ''}</i>` : '') + (it.lk > 0 ? '<i class="wks"></i>' : it.lk === -2 ? '<i class="gk-drop"></i>' : '') + afMark(it)
      + (br === null ? (n ? `<b class="br">${n}</b>` : '') : `<b class="br v${f('no', it, i) ? ' no' : ''}">${br}</b>${n ? `<b class="tr">${n}</b>` : ''}`) + '</button>';
  });
  const min = Math.max((o.rows || 4) * GRID_COLS, Math.ceil(cells.length / GRID_COLS) * GRID_COLS);
  return `<div class="grid"${o.zone ? ` data-drop="${o.zone}"` : ''}>${cells.join('')}${'<span class="gc none"></span>'.repeat(min - cells.length)}</div>`;
}

/* ---------- 說明卡與選中那一條 ---------- */
// 記號的名字；身上的還寫幾天後淡掉（black.js：sd 是記上的日子）
const markTxt = (it) => (it.st ? `<span class="stw">${markName(it)}${it.sd != null ? `・${Math.max(1, MARK_FADE - (day() - it.sd))} 天後淡掉` : ''}</span>` : '');
function itemCat(I) {
  const D = SHL_DATA;
  return (I.wtype ? D.WTYPE_NAMES[I.wtype] : D.SLOT_NAMES[I.slot] || TYPE_NAME[I.t]) + (I.ac ? '・' + PROF[I.ac === 'light' ? 'qing' : 'zhong'].name : '') + (I.two ? '・雙手' : '');
}
// 一行效果：數值（價值另寫）、素質門檻；沒有數值的用舊版的描述
function itemFx(it) {
  const I = itemOf(it), src = SHL_DATA.ITEMS[it.id] || SHL_DATA.BASES[it.id] || I;
  const fx = itemInfo(I).split(' · ').filter(x => x && !x.startsWith('價值')).concat(I.req ? Object.keys(I.req).map(a => `需要${ATTR[a].name} ${I.req[a]}`) : []).join(' · ');
  return fx || I.desc || src.desc || '';
}
function itemTipHTML(it, extra) {
  const I = itemOf(it);
  if (it.id === 'gold') return `<b>銀兩</b>${it.purse ? '' : `　<small>${it.n} 兩</small>`}${extra ? '\n' + extra : ''}`;
  return `<b class="${qCls(it)}">${I.n}</b>　<small>${gradeName(gradeOf(it))}・${itemCat(I)}${it.st ? '・' + markTxt(it) : ''}${it.lk ? (it.lk > 0 ? '・<span class="wksw">洪爐會匠印</span>' : it.lk === -2 ? '・<span class="gk-dw">摻水</span>' : '・不落款') : ''}</small>`
    + (itemFx(it) ? '\n' + esc(itemFx(it)) : '') + afTip(it) + `\n<small>${I.w || 0} 斤・價值 ${itemValue(it)} 兩${it.n > 1 ? `・共 ${it.n}` : ''}</small>` + (extra ? '\n' + extra : '');
}
// 選中那一條：圖示、名稱、品級與類別、一行效果；右邊是按鈕（optHTML，數字鍵按得到）
// brief（背包）：只有名稱與一行重點（重量、記號、效果）；整段說明在圖示的說明卡
function gbarHTML(it, btns, note, brief) {
  if (!it) return `<div class="gbar"><div class="gb-i"></div><div class="gb-t">${note || ''}</div><div class="acts">${btns || ''}</div></div>`;
  const I = itemOf(it), sub = it.id === 'gold' ? (it.purse ? '' : it.n + ' 兩') : `${gradeName(gradeOf(it))}・${itemCat(I)}・${I.w || 0} 斤${it.st ? '・' + markTxt(it) : ''}`;
  const line = note || (brief ? `${I.w || 0} 斤${it.st ? '・' + markTxt(it) : ''}・` : '') + hl(itemFx(it) + afBrief(it));
  return `<div class="gbar"><div class="gb-i${qCls(it)}"${brief ? ` data-g="${GTIP.push([it, '']) - 1}"` : ''}><img src="${itemIconURL(it.id)}" alt=""></div><div class="gb-t"><b class="${qCls(it)}">${I.n}${it.n > 1 && !it.purse ? ` <small>×${it.n}</small>` : ''}</b>${brief ? '' : `<small>${sub}</small>`}`
    + `<span>${line}</span></div><div class="acts">${btns || ''}</div></div>`;
}
// 兩格並排：左右各一個 [標題, 右邊小字, 格子]
// 「你的背包」（舊字「你的背包」）一律排在左邊、對方（店、箱子、別人身上）在右邊：只換畫面上的位置（.mine 的 order），DOM 順序不動
const g2HTML = (L, R) => `<div class="g2">${[L, R].filter(Boolean).map(([h, s, g]) => `<section${/^你的(背包|背包)$/.test(h) ? ' class="mine"' : ''}><h3>${h}${s ? `<small>${s}</small>` : ''}</h3>${g}</section>`).join('')}</div>`;

/* ---------- 鍵盤：方向鍵在 8 欄裡移動。回傳新的位置；不是方向鍵回 null ---------- */
function gridStep(c, n, at) {
  const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -GRID_COLS, KeyW: -GRID_COLS, ArrowDown: GRID_COLS, KeyS: GRID_COLS }[c];
  if (d === undefined) return null; if (!n) return -1;
  return at < 0 ? 0 : clamp(at + d, 0, n - 1);
}
const gridScroll = () => { const s = panelEl.querySelector('.gc.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); };

/* ---------- 說明卡：滑過格子出現，不佔版面 ---------- */
function gtipShow(b) {
  if (DRAG && DRAG.on) return gtipHide();
  const g = GTIP[+b.dataset.g]; if (!g) return gtipHide();
  gtipEl.innerHTML = g[0] ? itemTipHTML(g[0], g[1]) : g[1]; gtipEl.style.display = 'block';   // g[0] 是 null：已經寫好的說明（panels.js cellsHTML、qHTML）
  const r = app.getBoundingClientRect(), br = b.getBoundingClientRect(), w = gtipEl.offsetWidth, h = gtipEl.offsetHeight;
  let x = br.right - r.left + 6; if (x + w > r.width - 8) x = br.left - r.left - w - 6;
  gtipEl.style.left = Math.max(8, x) + 'px'; gtipEl.style.top = clamp(br.top - r.top, 8, r.height - h - 8) + 'px';
}
function gtipHide() { gtipEl.style.display = 'none'; }
panelEl.addEventListener('mouseover', (ev) => { const b = ev.target.closest('[data-g]'); if (b) gtipShow(b); else gtipHide(); });
panelEl.addEventListener('mouseleave', gtipHide);
