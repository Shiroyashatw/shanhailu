'use strict';
/* 下方技能欄、瞄準、技能說明浮層、窯神廟請符。規則在 combat.js，這裡只畫和接輸入。 */
let SK_NEW = null;   // 剛學會招式的那一格亮幾秒（techLearned）
let AIM = null;   // 瞄準中：{ i: 技能欄第幾格, cands: 可選的敵人 }
const ICOURL = new Map();
function icoURL(ic) {   // 舊版 SHL_ICONS 的圖（招式、防禦、待機）
  if (!ICOURL.has(ic) && !SHL_ICONS.raw(ic)) return ITEMS[ic] ? itemIconURL(ic) : icoURL('ui_talk');   // 第二版自有物品（肥鯉之類）沒有舊版圖：用物品圖示
  if (!ICOURL.has(ic)) { const raw = SHL_ICONS.raw(ic), [c, g] = mkc(raw.size, raw.size); PX(g, raw.rows, raw.palette, 0, 0); ICOURL.set(ic, c.toDataURL()); }
  return ICOURL.get(ic);
}
const skTip = $('sktip');
for (const im of document.querySelectorAll('#status img[data-ic]')) im.src = icoURL(im.dataset.ic);   // 銀兩、飽食、疲累的小圖示

/* ---------- 每一格 ---------- */
function slotView(s) {
  if (s.k === 'spell' || s.k === 'skill') return magicSlotView(s);   // panel_magic.js
  if (s.k === 'tech') {
    const T = TECH[s.id], ok = profLv(T.prof) >= T.lv, cd = (P.cds || {})[T.id] || 0;
    return { url: icoURL(T.id), name: T.name, lock: ok ? '' : T.lv, cd,
      tip: `<b>${T.name}</b>　<small>${PROF[T.prof].name}${ok ? '' : ` ${T.lv} 才會`}</small>\n${T.desc}\n<small>疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(T.id)}${cd ? `・還要 ${cd} 手` : ''}</small>` };
  }
  const n = countItem(s.id), i = invPick(s.id), it = P.inv[i] || { id: s.id }, I = itemOf(it);   // 按下去用的那一疊（game.js invPick：乾淨的、品級低的先用）
  return { url: itemIconURL(s.id), name: I.n, n, q: qCls(it), tip: `<b>${I.n}</b>　<small>${gradeName(gradeOf(it))}・${TYPE_NAME[I.t] || ''}・身上 ${n}</small>\n${I.desc || itemInfo(I)}\n<small>後搖 ${actW('item')}${I.fu === 'dingpo' ? '・對貼身的敵人' : ''}</small>` };
}
const FIXED = {
  z: () => ({ url: hasShield() ? itemIconURL(P.eq.off) : icoURL('a_defend'), name: '防禦', tip: `<b>防禦</b>\n${hasShield() ? '舉盾：受傷大減' : '架開：受傷減半以上'}（到你下次出手前），不會流血、中毒。\n<small>後搖 ${actW('defend')}</small>` }),
  x: () => ({ url: icoURL('a_wait'), name: '待機', tip: `<b>待機</b>\n調勻呼吸，疲累 −4。\n<small>後搖 ${actW('wait')}</small>` })
};
function cellHTML(v, key, i) {
  if (!v) return `<button class="sk empty" type="button" data-i="${i}" aria-label="空格 ${key}" tabindex="-1"><kbd>${key}</kbd></button>`;
  const cls = (v.q || '') + (v.lock ? ' lock' : '') + (v.n === 0 || v.dim ? ' none' : '') + ((AIM && AIM.i === i) || v.on || (SK_NEW && SK_NEW.i === i && SK_NEW.until > performance.now()) ? ' on' : '');
  return `<button class="sk${cls}" type="button" data-i="${i}" aria-label="${v.name}（${key}）"><img src="${v.url}" alt=""><kbd>${key}</kbd>`
    + (v.em !== undefined ? `<em>${v.em}</em>` : v.n !== undefined ? `<em>${v.n}</em>` : '') + (v.lock ? `<small>需${v.lock}</small>` : v.cd ? `<b class="cd">${v.cd}</b>` : '') + '</button>';
}
function renderSkillBar() {
  if (!S) return;
  const sl = barSlots(); let h = '';
  for (let i = 0; i < BAR_N; i++) h += cellHTML(sl[i] && slotView(sl[i]), i + 1, i);
  h += '<span class="sk-gap"></span>' + cellHTML(FIXED.z(), 'Z', 'z') + cellHTML(FIXED.x(), 'X', 'x');
  htmlIf($('skills'), h);
}
function tipFor(i) { if (i === 'z' || i === 'x') return FIXED[i]().tip; const s = barSlots()[+i]; return s ? slotView(s).tip : ''; }
function showSkTip(b) {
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
function qKey() { if (isBow()) { if (canAct()) { lastAct = performance.now(); shootNearest(); } } else action('stance'); }

const skEl = $('skills'); let lpT = 0, lpDone = false;
skEl.addEventListener('click', (ev) => { const b = ev.target.closest('.sk'); if (!b || b.classList.contains('empty')) return; b.blur(); if (lpDone) { lpDone = false; return; } const i = b.dataset.i; skillPress(i === 'z' || i === 'x' ? i : +i); });
skEl.addEventListener('mouseover', (ev) => { const b = ev.target.closest('.sk'); if (b && !b.classList.contains('empty')) showSkTip(b); });
skEl.addEventListener('mouseleave', hideSkTip);
// 手機：長按出說明，放開後不算點
skEl.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') return; const b = ev.target.closest('.sk'); if (!b || b.classList.contains('empty')) return; lpDone = false; clearTimeout(lpT); lpT = setTimeout(() => { lpDone = true; showSkTip(b); }, 450); });
for (const t of ['pointerup', 'pointercancel']) skEl.addEventListener(t, (ev) => { if (ev.pointerType === 'mouse') return; clearTimeout(lpT); if (lpDone) setTimeout(hideSkTip, 1600); });
skEl.addEventListener('contextmenu', (ev) => ev.preventDefault());

/* ---------- 學會招式（V2-RD）：熟練到了門檻，招式自己上技能列（combat.js barSlots 只列學會的），說在第幾格、按幾 ---------- */
function techLearned(T) {
  const i = barSlots().findIndex(s => s.k === 'tech' && s.id === T.id);
  const t = i >= 0 ? `學會了〈${T.name}〉，在技能列第 ${i + 1} 格，按 ${i + 1} 使用。` : `學會了〈${T.name}〉。拿${PROF[T.prof].name}的兵器時會出現在技能列。`;
  log(t, 'good'); if (typeof facBanner === 'function') facBanner(t); UI.float(P.x, P.y, `〈${T.name}〉`, '#f2b441');
  if (i >= 0) SK_NEW = { i, until: performance.now() + 6000 };
  refreshHUD();
}
{ const g0 = gainProf; gainProf = function (id) {
  const lv0 = profLv(id), r = g0.apply(this, arguments), lv1 = profLv(id);
  if (lv1 > lv0) for (const T of SHL_DATA.TECHS) if (T.prof === id && T.lv > lv0 && T.lv <= lv1) techLearned(T);
  return r;
}; }

/* ---------- 窯神廟請符（舊版 craft_fu.js SHOP） ---------- */
// 跟買賣同一種格子（V2-LE）：價錢在右下角、今天剩幾份在右上角；點一格選、雙擊或 Shift＋點直接請
function fuShopPanel(e) {
  openPanel({ live: 1, e, msg: '', sel: null,
    render() {
      const L = FU_SHOP.map(([id, p]) => ({ id, n: fuLeft(id), p })), it = L.find(x => x.id === this.sel) || null;
      const g = gridHTML(L, { act: 'pick', arg: (x) => x.id, br: (x) => x.p, no: (x) => P.gold < x.p, dim: (x) => x.n <= 0, sel: (x) => x === it, tip: (x) => `今天還有 ${x.n} ${ITEMS[x.id].fu ? '張' : '份'}・身上 ${countItem(x.id)}` });
      const note = `${FU_SHOP.filter(([id]) => ITEMS[id].fu).map(([id]) => ITEMS[id].n + '：' + ITEMS[id].desc).join('\n')}\n黃紙、墨、朱砂是畫符的料；符筆匣帶在身上，野外也能畫。廟裡的香案可以借來畫符。`;
      const btn = (it ? optHTML({ act: 'buy', arg: it.id, label: ITEMS[it.id].fu ? '請一張' : '買一份', extra: `${it.p} 兩`, dis: it.n <= 0 || P.gold < it.p }) : '') + optHTML({ act: 'back', label: '回去' });
      return { title: whoHTML(e), body: `<p class="say">${esc(this.msg || '「符是窯神的意思，心誠才靈。」')}</p><h3 class="sec">香案上的符與料${qHTML(esc(note))}<small style="float:right">銀兩 ${P.gold}</small></h3>${g}${gbarHTML(it, btn, it ? '' : '點一格選取；雙擊或 Shift＋點直接請')}` };
    },
    dbl() { if (this.sel) this.on.buy.call(this, this.sel); },
    key(c) { const n = gridStep(c, FU_SHOP.length, FU_SHOP.findIndex(([id]) => id === this.sel)); if (n === null) return false; this.sel = n < 0 ? null : FU_SHOP[n][0]; renderPanel(); return true; },
    on: { pick(id) { this.sel = id; }, buy(id) { this.msg = buyFu(id) || `你${ITEMS[id].fu ? '請了一張' : '買了一份'}${ITEMS[id].n}。`; }, back() { interactPanel(e); } } });
}
