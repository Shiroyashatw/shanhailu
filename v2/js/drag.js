'use strict';
/* 拖曳（V2-PC）：背包、技能列、交易、箱子共用。用 pointer 事件自己做（不用 HTML5 原生拖曳：測試與像素縮放下不好控制）。
   來源：有 data-drag 的元素（值是代號，如 inv:3、bar:0、buy:2）；目標：有 data-drop 的元素（eq:head、bar:1、mine…）。
   規則 dragRule(src, dst, go, shift)：先問面板（PANEL.drop），面板回 undefined 再問技能列（panel_bar.js barDrop）。
   回 null＝不是目標（回彈）、''＝可以（go 才真的做）、字串＝不行的理由（目標閃紅框、回彈、寫進面板的 msg 或訊息列）。 */
let DRAG = null, dragEat = false;   // 放開拖曳時緊接著的那一下 click（同一個滑鼠事件）不算點
const dragGhost = document.createElement('img'); dragGhost.id = 'dghost'; dragGhost.alt = ''; document.body.appendChild(dragGhost);
function dragRule(src, dst, go, shift) {
  const r = PANEL && PANEL.drop ? PANEL.drop(src, dst, go, shift) : undefined;
  return r !== undefined ? r : barDrop(src, dst, go);
}
const dropAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-drop]'); };
function dragMark(el, c) {
  for (const x of document.querySelectorAll('.dz-ok, .dz-no')) if (x !== el) x.classList.remove('dz-ok', 'dz-no');
  if (el) { el.classList.toggle('dz-ok', c === 'ok'); el.classList.toggle('dz-no', c === 'no'); }
}
// 不能放：目標閃一下紅框（面板重畫過就照代號再找一次）
function dragFlash(key) {
  const el = document.querySelector(`[data-drop="${CSS.escape(key)}"]`); if (!el) return;
  el.classList.add('dz-bad'); setTimeout(() => { const x = document.querySelector(`[data-drop="${CSS.escape(key)}"]`); if (x) x.classList.remove('dz-bad'); }, 450);
}
function dragEnd(ok) {
  const d = DRAG; DRAG = null; document.body.classList.remove('dragging'); dragMark(null);
  if (ok) { dragGhost.style.display = 'none'; return; }
  const s = dragGhost.style; s.transition = 'left .18s ease-out, top .18s ease-out'; s.left = d.from.left + 'px'; s.top = d.from.top + 'px';   // 回彈
  setTimeout(() => { if (!DRAG) { s.display = 'none'; s.transition = ''; } }, 200);
}
document.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0 || DRAG) return; const el = ev.target.closest('[data-drag]'); if (!el) return;
  const img = el.querySelector('img'), r = el.getBoundingClientRect();
  DRAG = { src: el.dataset.drag, x0: ev.clientX, y0: ev.clientY, on: false, url: img ? img.src : '', from: { left: r.left + r.width / 2 - 20, top: r.top + r.height / 2 - 20 } };
});
document.addEventListener('pointermove', (ev) => {
  const d = DRAG; if (!d) return;
  if (!d.on) {
    if (Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 6) return;   // 動一點點還算點
    d.on = true; document.body.classList.add('dragging'); gtipHide(); hideSkTip();
    const s = dragGhost.style; s.transition = ''; dragGhost.src = d.url; s.display = 'block';
  }
  dragGhost.style.left = ev.clientX - 20 + 'px'; dragGhost.style.top = ev.clientY - 20 + 'px';
  const t = dropAt(ev.clientX, ev.clientY), r = t ? dragRule(d.src, t.dataset.drop, false, ev.shiftKey) : null;
  dragMark(t, r === null ? '' : r ? 'no' : 'ok');
});
document.addEventListener('pointerup', (ev) => {
  const d = DRAG; if (!d) return; if (!d.on) { DRAG = null; return; }
  dragEat = true; setTimeout(() => { dragEat = false; }, 0);
  const t = dropAt(ev.clientX, ev.clientY), k = t ? t.dataset.drop : null;
  let r = dragRule(d.src, k, false, ev.shiftKey);
  if (r === '') r = dragRule(d.src, k, true, ev.shiftKey);   // 真的做；做的時候才知道不行（店家銀兩不夠）也回理由
  dragEnd(r === '');
  if (r) { if (PANEL && 'msg' in PANEL) PANEL.msg = r; else log(r, 'bad'); }
  if (PANEL) renderPanel(); refreshHUD();
  if (r && k) dragFlash(k);
});
document.addEventListener('dragstart', (ev) => { if (ev.target.closest && ev.target.closest('[data-drag]')) ev.preventDefault(); });   // 格子裡的 img 預設可以原生拖，會把 pointer 取消掉
document.addEventListener('pointercancel', () => { if (DRAG && DRAG.on) dragEnd(false); else DRAG = null; });
document.addEventListener('click', (ev) => { if (dragEat) { ev.stopPropagation(); ev.preventDefault(); } }, true);
