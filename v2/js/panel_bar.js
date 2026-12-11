'use strict';
/* 下方技能欄、瞄準、技能說明浮層、窯神廟請符。規則在 combat.js，這裡只畫和接輸入。 */
let SK_NEW = null;   // 剛學會招式的那一格亮幾秒（skill.js learnSk）
let AIM = null;   // 瞄準中：{ i: 技能欄第幾格, cands: 可選的敵人 }
const ICOURL = new Map();
function icoURL(ic) {   // 舊版 SHL_ICONS 的圖（招式、防禦、待機）；sk_ 開頭的是本事圖樣（art_skill.js）
  if (/^sk_/.test(ic) && wbIcoURL(ic)) return wbIcoURL(ic);
  if (!ICOURL.has(ic) && !SHL_ICONS.raw(ic)) return ITEMS[ic] ? itemIconURL(ic) : icoURL('ui_talk');   // 第二版自有物品（肥鯉之類）沒有舊版圖：用物品圖示
  if (!ICOURL.has(ic)) { const raw = SHL_ICONS.raw(ic), [c, g] = mkc(raw.size, raw.size); PX(g, raw.rows, raw.palette, 0, 0); ICOURL.set(ic, c.toDataURL()); }
  return ICOURL.get(ic);
}
const skTip = $('sktip');
for (const im of document.querySelectorAll('#status img[data-ic]')) im.src = icoURL(im.dataset.ic);   // 銀兩、飽食、疲累的小圖示

/* ---------- 下方中間那一組的位置（V2-UG）：量 #status 與 #bar 的實際大小來排，不靠寫死的數字 ----------
 * 並排：訊息欄（至少 SH_LOG 寬）｜狀態組（畫面正中，擠就往左貼著動作鈕；縮放不小於 SH_MIN）｜動作鈕。
 * 並排放不下就疊：狀態組照原大小放在訊息欄的位置，訊息欄移到它上面；連這樣也放不下（很窄的視窗）就整組放到動作鈕上面。
 * 手機寬（≤640）照 CSS 的排法。refreshHUD（renderSkillBar）每次都排，牌子多了往上長、技能格或動作鈕變寬都跟著。 */
const SH_LOG = 290, SH_MIN = 0.9, SH_GAP = 10, SH_HINT = 26;   // SH_HINT：浮在整組上面的提示列高度
function shPlace() {
  const st = $('status'), bar = $('bar'), ss = st.style, ls = logEl.style;
  if (innerWidth <= 640) { ss.left = ss.bottom = ss.transform = ls.width = ls.bottom = ''; return; }
  const W = app.clientWidth, w = st.offsetWidth, h = st.offsetHeight, room = bar.offsetLeft - SH_GAP - 12;
  let s = Math.min(1, (room - SH_LOG - SH_GAP) / w), mode = s >= SH_MIN ? 'side' : room >= w * SH_MIN ? 'stack' : 'up';
  if (mode === 'stack') s = Math.min(1, room / w); else if (mode === 'up') s = Math.min(1, (W - 24) / w);
  const lo = mode === 'side' ? 12 + SH_LOG + SH_GAP : 12, hi = mode === 'up' ? W - 12 : 12 + room;
  const x = clamp(W / 2 - w * s / 2, lo, hi - w * s), y = mode === 'up' ? bar.offsetHeight + 12 + SH_HINT : 12;
  ss.left = x + 'px'; ss.bottom = y + 'px'; ss.transform = s < 1 ? `scale(${s})` : '';
  ls.width = Math.min(470, mode === 'side' ? x - SH_GAP - 12 : mode === 'stack' ? room : W - 24) + 'px';
  ls.bottom = mode === 'side' ? '' : (y + (h + SH_HINT) * s + 4) + 'px'; ls.maxHeight = '';
  if (logEl.classList.contains('open')) {   // 按 L 展開的紀錄（7D）：寬約 560、往上長；整個擺在狀態條・技能列的上緣之上，不蓋它們，也不蓋右下的動作鈕
    const a = app.getBoundingClientRect(), top = Math.min(st.getBoundingClientRect().top, ...[...document.querySelectorAll('#hintbar:not([hidden])')].map(e => e.getBoundingClientRect().top)) - a.top;
    ls.width = Math.min(560, bar.offsetLeft - 24) + 'px'; ls.bottom = (app.clientHeight - top + 6) + 'px'; ls.maxHeight = Math.max(160, Math.min(520, top - 64)) + 'px';
  }
}
addEventListener('resize', () => { if (S) shPlace(); });

/* ---------- 每一格 ---------- */
function slotView(s) {
  if (s.k === 'spell' || s.k === 'skill') return magicSlotView(s);   // panel_magic.js
  if (s.k === 'tech') {   // 手上兵器用不了的不消失：變暗，說明寫要拿什麼
    const T = TECH[s.id], ok = hasSk(T.id), arm = techArmWhy(T), cd = (P.cds || {})[T.id] || 0;
    return { url: icoURL(T.id), name: T.name, lock: ok ? '' : T.lv, cd, dim: !!arm,
      tip: `<b>${T.name}</b>　<small>${PROF[T.prof].name}${ok ? '' : ` ${T.lv} 才會`}</small>\n${T.desc}\n<small>疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(T.id)}${cd ? `・還要 ${cd} 手` : ''}</small>${arm ? `\n<small style="color:var(--danger)">${arm}</small>` : ''}` };
  }
  if (s.k === 'ben') {   // 登記表自帶 run 的主動本事（skill.js）
    const D = SKT[s.id], why = skWhy(s.id), cd = (P.cds || {})[s.id] || 0;
    return { url: wbSkIco(D), name: D.n, cd, dim: !!why && !cd,
      tip: `<b>${D.n}</b>　<small>${PROF[D.prof].name}・${SK_USE[D.use]}</small>\n${D.d || ''}${D.use === 'field' ? '' : `\n<small>疲累 +${D.fat || 0}・冷卻 ${D.cd || 0} 手・後搖 ${D.hv || 100}</small>`}${why && !cd ? `\n<small style="color:var(--danger)">${why}</small>` : ''}` };
  }
  const n = countItem(s.id), i = invPick(s.id), it = P.inv[i] || { id: s.id }, I = itemOf(it);   // 按下去用的那一疊（game.js invPick：乾淨的、品級低的先用）
  return { url: itemIconURL(s.id), name: I.n, n, q: qCls(it), tip: `<b>${I.n}</b>　<small>${gradeName(gradeOf(it))}・${TYPE_NAME[I.t] || ''}・身上 ${n}</small>\n${I.desc || itemInfo(I)}\n<small>後搖 ${actW('item')}${I.fu === 'dingpo' ? '・對貼身的敵人' : ''}</small>${n ? '' : '\n<small style="color:var(--danger)">身上沒有了：補到貨才能用（拖出技能列就拿掉）</small>'}` };
}
const FIXED = {
  z: () => ({ url: hasShield() ? itemIconURL(P.eq.off) : icoURL('a_defend'), name: '防禦', tip: `<b>防禦</b>\n${hasShield() ? '舉盾：受傷大減' : '架開：受傷減半以上'}（到你下次出手前），不會流血、中毒。\n<small>後搖 ${actW('defend')}</small>` }),
  x: () => ({ url: icoURL('a_wait'), name: '待機', tip: `<b>待機</b>\n調勻呼吸，疲累 −4。\n<small>後搖 ${actW('wait')}</small>` })
};
function cellHTML(v, key, i) {
  const dz = typeof i === 'number' ? ` data-drop="bar:${i}"` : '';   // 八格都能放東西、有東西的能拖（drag.js barDrop）
  if (!v) return `<button class="sk empty" type="button" data-i="${i}"${dz} aria-label="空格 ${key}" tabindex="-1"><kbd>${key}</kbd></button>`;
  const cls = (v.q || '') + (v.lock ? ' lock' : '') + (v.n === 0 || v.dim ? ' none' : '') + ((AIM && AIM.i === i) || v.on || (SK_NEW && SK_NEW.i === i && SK_NEW.until > performance.now()) ? ' on' : '');
  return `<button class="sk${cls}" type="button" data-i="${i}"${dz}${dz && ` data-drag="bar:${i}"`} aria-label="${v.name}（${key}）"><img src="${v.url}" alt=""><kbd>${key}</kbd>`
    + (v.em !== undefined ? `<em>${v.em}</em>` : v.n !== undefined ? `<em>${v.n}</em>` : '') + (v.lock ? `<small>需${v.lock}</small>` : v.cd ? `<b class="cd">${v.cd}</b>` : '') + '</button>';
}
function renderSkillBar() {
  if (!S) return;
  const sl = barSlots(); let h = '';
  for (let i = 0; i < BAR_N; i++) h += cellHTML(sl[i] && slotView(sl[i]), i + 1, i);
  if (!sl.some(Boolean)) h += '<span class="sk-hint">把背包裡的藥、吃的拖上來，按 1–8 就能用</span>';   // 全空：一行淡字說能放什麼（7D）
  h += '<span class="sk-gap"></span>' + cellHTML(FIXED.z(), 'Z', 'z') + cellHTML(FIXED.x(), 'X', 'x');
  htmlIf($('skills'), h); shPlace();
}
// 拖曳（drag.js）：格子之間拖＝交換；拖到技能列以外＝拿掉。物品放上來由面板判斷能不能放，放的時候用 barPut
function barDrop(src, dst, go) {
  const m = /^bar:(\d+)$/.exec(src); if (!m) return null; const b = P.bar || (P.bar = []), i = +m[1], n = /^bar:(\d+)$/.exec(dst || '');
  if (i >= b.length) return null;
  if (go) { if (!n) b.splice(i, 1); else { const j = Math.min(+n[1], b.length - 1); [b[i], b[j]] = [b[j], b[i]]; } }
  return '';
}
// 物品放到第 j 格：已經在列上就跟那一格交換；那一格有東西就換掉；空格接在最後（P.bar 中間沒有洞）
function barPut(id, j) {
  const b = P.bar || (P.bar = []), i = b.indexOf(id);
  if (i >= 0) { j = Math.min(j, b.length - 1); [b[i], b[j]] = [b[j], b[i]]; } else if (j < b.length) b[j] = id; else b.push(id);
}
function tipFor(i) { if (i === 'z' || i === 'x') return FIXED[i]().tip; const s = barSlots()[+i]; return s ? slotView(s).tip : `<b>空格 ${+i + 1}</b>\n打開背包（I），把藥、吃的、符拖到這一格；學會的招式也會自己放上來。`; }
function showSkTip(b) {
  if (DRAG && DRAG.on) return;
  const t = tipFor(b.dataset.i); if (!t) return hideSkTip();
  skTip.innerHTML = t; skTip.style.display = 'block';
  const r = app.getBoundingClientRect(), br = b.getBoundingClientRect();
  const x = clamp(br.left + br.width / 2 - r.left - skTip.offsetWidth / 2, 8, r.width - skTip.offsetWidth - 8);
  skTip.style.left = x + 'px'; skTip.style.top = (br.top - r.top - skTip.offsetHeight - 8) + 'px';
}
function hideSkTip() { skTip.style.display = 'none'; }

/* ---------- 按下 ---------- */
function skillPress(i) {
  if (!canAct()) return; lastAct = performance.now(); auto = null; hideSkTip();
  if (AIM) { const same = AIM.i === i; AIM = null; if (same) { refreshHUD(); return; } }
  if (i === 'z') return defendTurn();
  if (i === 'x') return idleTurn();
  if (useSlot(i) === 'aim') { AIM = { i, cands: slotFoes(barSlots()[i]) }; log('選一個目標：按方向鍵或點敵人，Esc 取消。'); refreshHUD(); }
}
function aimPick(e) { const i = AIM.i; AIM = null; useSlot(i, e); refreshHUD(); }
// 方向鍵：挑那個方向上最近的
function aimDir(d) {
  let best = null, bs = 1e9;
  for (const e of AIM.cands) { const dx = e.x - P.x, dy = e.y - P.y, pr = dx * d[0] + dy * d[1], s = Math.abs(dx * d[1] - dy * d[0]) - pr; if (pr > 0 && s < bs) { bs = s; best = e; } }
  if (best) aimPick(best);
}
function aimCancel() { AIM = null; log('收手。'); refreshHUD(); }
// 按 Q：拿弓弩射最近的敵人，否則切換動武（F 是互動，act.js）
function qKey() { if (isBow()) { if (canAct()) { lastAct = performance.now(); shootNearest(); } } else { const w = bowWhy(); if (w) log(w, 'bad'); action('stance'); } }

const skEl = $('skills'); let lpT = 0, lpDone = false;
skEl.addEventListener('click', (ev) => { const b = ev.target.closest('.sk'); if (!b || b.classList.contains('empty')) return; b.blur(); if (lpDone) { lpDone = false; return; } const i = b.dataset.i; skillPress(i === 'z' || i === 'x' ? i : +i); });
skEl.addEventListener('mouseover', (ev) => { const b = ev.target.closest('.sk'); if (b) showSkTip(b); });
skEl.addEventListener('mouseleave', hideSkTip);
// 手機：長按出說明，放開後不算點
skEl.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') return; const b = ev.target.closest('.sk'); if (!b || b.classList.contains('empty')) return; lpDone = false; clearTimeout(lpT); lpT = setTimeout(() => { lpDone = true; showSkTip(b); }, 450); });
for (const t of ['pointerup', 'pointercancel']) skEl.addEventListener(t, (ev) => { if (ev.pointerType === 'mouse') return; clearTimeout(lpT); if (lpDone) setTimeout(hideSkTip, 1600); });
skEl.addEventListener('contextmenu', (ev) => ev.preventDefault());

/* 學會招式時上技能列、日誌與橫幅（原本這裡的 techLearned 與 gainProf 包裝）併進 skill.js learnSk；SK_NEW 由它設 */

/* ---------- 窯神廟請符（舊版 craft_fu.js SHOP） ---------- */
// 跟買賣同一種格子（V2-LE）：價錢在右下角、今天剩幾份在右上角；點一格選、雙擊或 Shift＋點直接請
function fuShopPanel(e) {
  openPanel({ live: 1, e, msg: '', sel: null,
    render() {
      const L = FU_SHOP.map(([id, p]) => ({ id, n: fuLeft(id), p })), it = L.find(x => x.id === this.sel) || null;
      const g = gridHTML(L, { act: 'pick', arg: (x) => x.id, br: (x) => x.p, no: (x) => P.gold < x.p, dim: (x) => x.n <= 0, sel: (x) => x === it, tip: (x) => `今天還有 ${x.n} ${ITEMS[x.id].fu ? '張' : '份'}・身上 ${countItem(x.id)}` });
      const note = `${FU_SHOP.filter(([id]) => ITEMS[id].fu).map(([id]) => ITEMS[id].n + '：' + ITEMS[id].desc).join('\n')}\n黃紙、墨、朱砂是畫符的料；符筆匣帶在身上，野外也能畫。廟裡的香案可以借來畫符。`;
      const btn = (it ? optHTML({ act: 'buy', arg: it.id, label: ITEMS[it.id].fu ? '請一張' : '買一份', extra: `${it.p} 兩`, dis: it.n <= 0 || P.gold < it.p }) : '') + optHTML({ act: 'back', label: '回去' });
      return { title: whoHTML(e), body: `<p class="say">${hl(this.msg || '「符是窯神的意思，心誠才靈。」')}</p><h3 class="sec">香案上的符與料${qHTML(esc(note))}<small style="float:right">銀兩 ${P.gold}</small></h3>${g}${gbarHTML(it, btn, it ? '' : '點一格選取；雙擊或 Shift＋點直接請')}` };
    },
    dbl() { if (this.sel) this.on.buy.call(this, this.sel); },
    key(c) { const n = gridStep(c, FU_SHOP.length, FU_SHOP.findIndex(([id]) => id === this.sel)); if (n === null) return false; this.sel = n < 0 ? null : FU_SHOP[n][0]; renderPanel(); return true; },
    on: { pick(id) { this.sel = id; }, buy(id) { this.msg = buyFu(id) || `你${ITEMS[id].fu ? '請了一張' : '買了一份'}${ITEMS[id].n}。`; }, back() { interactPanel(e); } } });
}
