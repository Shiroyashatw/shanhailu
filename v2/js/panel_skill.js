'use strict';
/* V2-WB 熟練頁（SPEC-V2-SKILL 6.1–6.4）：角色面板熟練分頁的小卡總覽、單項的頁（主動・被動・隱藏三列圖示格、技能列排序）、
 * 說明卡、熟練到書／師門檻的提醒、「眼下」一條「有本事學得到」、奇遇領悟的橫幅顏色、說明頁「本事」。
 *
 * 畫面一律用到時才讀 SKT／skOf（別人的 skx_*.js 比這支晚載入也照樣看得到）。圖示在 art_skill.js。
 * 角色面板（panel_char.js charPanel）的狀態：tab 分頁、wbSel 總覽選中的熟練、sp 打開的熟練頁、wbK 頁上選中的格（'sk:<id>'｜'bar:<i>'）、wbGrab 技能列拿起來移動中、wbMsg 頁底一句。
 */
const WB_TABS = () => SHL_DATA.PROF_GROUPS.concat(MG.GROUP);   // 術一開始就在（MG.GROUP = { id:'shu', name:'術' }）
const wbIsTab = (t) => WB_TABS().some(g => g.id === t);
const wbProfsOf = (grp) => SHL_DATA.PROFS.filter(p => p.grp === grp);
const WB_USE = { fight: '戰', field: '野', both: '戰野', ctx: '境' };
const WB_WAY = { book: '書', teach: '師', luck: '遇' };
const wbBooks = (D) => [].concat(D.book || []).concat(D.bk ? ['bk_' + D.id] : []);
const wbBookN = (D, b) => (D.bk && b === 'bk_' + D.id ? D.bk.n : skBookName(b));
const wbWhoN = (t) => (/^role:/.test(t.who) ? t.whoN || '還沒找到的人' : skWho(t.who));
// 現在就學得到：門檻到了（ready）而且差的東西手邊有（書在身上、師父的條件與學費都夠）
function wbCanNow(D) {
  if (skState(D.id) !== 'ready' || D.way === 'luck' || D.way === 'self') return false;
  if (wbBooks(D).some(b => ITEMS[b] && countItem(b) > 0)) return true;
  return (D.teach || []).some(t => { if (/^role:/.test(t.who) || P.gold < (t.fee || 0)) return false; try { return !(t.why && t.why()); } catch (e) { return false; } });
}
const wbProfReady = (prof) => skOf(prof).some(wbCanNow);
// 去處（不含條件）：「得讀《刀譜殘本》，或得找人請教：破曉營教頭」
function wbWhere(D) {
  const b = wbBooks(D).map(x => `《${wbBookN(D, x)}》`), t = (D.teach || []).map(wbWhoN);
  return [b.length ? '得讀' + b.join('或') : '', t.length ? '得找人請教：' + t.join('、') : ''].filter(Boolean).join('，或') || '還沒有人教';
}

/* ---------- 總覽：小卡 ---------- */
function wbCardHTML(p, sel) {
  const s = P.prof[p.id] || { lv: 0, xp: 0 }, L = skOf(p.id).filter(D => !D.hid), got = skOf(p.id).filter(D => hasSk(D.id)).length;
  const nx = L.find(D => D.lv > s.lv && !hasSk(D.id)), dot = wbProfReady(p.id);
  const tip = `<b>${p.name}</b>　<small>${wbGrpN(p.grp)}・靠${ATTR[p.attr].name}</small>\n<small>怎麼練：${esc(skHowOf(p.id).join('；'))}</small>\n會 ${got} 門本事${nx ? `・下一門：${nx.lv}〈${esc(nx.n)}〉` : ''}${dot ? '\n<span style="color:var(--accent)">● 有本事現在就學得到</span>' : ''}\n<small>點一下（或 Enter）看這一項的本事</small>`;
  const g = GTIP.push([null, tip]) - 1;
  return `<button class="wbc${sel ? ' sel' : ''}${!s.lv && !s.xp ? ' z' : ''}" type="button" data-act="wbopen" data-arg="${p.id}" data-g="${g}" data-wbp="${p.id}">`
    + `<img src="${wbProfIco(p.id)}" alt=""><b>${p.name}</b><span class="v">${profRank(s.lv)} ${s.lv}</span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}`
    + `<small>${nx ? `${nx.lv}・${nx.tech ? '招式' : ''}〈${esc(nx.n)}〉` : got ? `會 ${got} 門` : '　'}</small>${dot ? '<i class="wbdot"></i>' : ''}</button>`;
}
const wbGrpN = (g) => (WB_TABS().find(x => x.id === g) || { name: '' }).name;
function wbOverHTML(pn) {
  const L = wbProfsOf(pn.tab);
  const pre = pn.tab === 'shu' ? magicTabHTML() + (knowsAny() || L.some(p => P.prof[p.id] && (P.prof[p.id].lv || P.prof[p.id].xp)) ? '' : '<p class="note">還沒有人教過你。灰窯鎮有人會祝：啞伯、老礦工、白朮大夫。</p>') : '';
  return `${pre}<div class="wbgrid">${L.map(p => wbCardHTML(p, pn.wbSel === p.id)).join('')}</div>`;
}
function wbOverKey(pn, c) {
  const L = wbProfsOf(pn.tab), i = L.findIndex(p => p.id === pn.wbSel);
  if ((c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF' || c === 'Space') && i >= 0) { wbOpen(pn, L[i].id); return true; }
  const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -3, KeyW: -3, ArrowDown: 3, KeyS: 3 }[c];   // 小卡三欄
  if (d === undefined || !L.length) return false;
  pn.wbSel = L[i < 0 ? 0 : clamp(i + d, 0, L.length - 1)].id; renderPanel(); wbTipSel(); return true;
}
function wbOpen(pn, prof) { pn.sp = prof; pn.wbSel = prof; pn.wbK = null; pn.wbGrab = false; pn.wbMsg = ''; renderPanel(); }
// 鍵盤選到的那一格：說明卡照樣出（滑鼠移上去的那一張）
function wbTipSel() { const el = panelEl.querySelector('.wbc.sel, .wbk.sel, .wbs.sel'); if (el) gtipShow(el); }

/* ---------- 單項的頁 ---------- */
function wbActLine(D) {
  if (D.kind !== 'act') return '';
  if (D.use === 'ctx') return '不上技能列：交易、對話、被人堵住時多一個選項';
  if (D.tech) { const T = TECH[D.tech]; return `疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(T.id)}・用在打鬥中`; }
  if (D.skill) { const T = SKILL_TECH[D.skill]; return T ? `疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(D.skill)}・對貼身的敵人` : ''; }
  if (D.spell) { const S0 = SP[D.spell]; return `氣 ${spCost(D.spell)}・冷卻 ${S0.cd || 0} 手`; }
  return `${D.use === 'field' ? '' : `疲累 +${D.fat || 0}・冷卻 ${D.cd || 0} 手・後搖 ${D.hv || 100}・`}用在${SK_USE[D.use]}`;
}
function wbTip(D) {
  if (D.hid && !hasSk(D.id)) return `<b>？？？</b>　<small>隱藏的本事</small>\n${esc((D.luck && D.luck.hint) || '聽說有這麼一門本事。')}`;
  const have = hasSk(D.id), lv = profLv(D.prof), key = skBarKey(D), lack = skLack(D.id), act = wbActLine(D);
  const src = D.way === 'self' ? '熟練到了自己會' : D.way === 'luck' ? '碰上了才明白' : wbWhere(D).replace(/^得/, '');
  let t = `<b>${esc(D.n)}</b>　<small>${D.kind === 'act' ? '主動' : '被動'}${D.hid ? '・隱藏' : ''}${D.kind === 'act' && D.use !== 'ctx' ? '・' + SK_USE[D.use] : ''}</small>\n${esc(D.d || '')}`;
  t += `\n<small>門檻：${PROF[D.prof].name} ${D.lv}（你 ${lv}）・學法：${SK_WAY[D.way]}・${esc(src)}</small>`;
  if (act) t += `\n<small>${act}</small>`;
  t += have ? `\n<span style="color:var(--good)">已會（第 ${P.sk[D.id]} 日）</span>` : `\n<span class="bad">差什麼：${esc(lack || '條件都夠了，去學吧')}</span>`;
  if (have && key) { const i = (P.bar || []).indexOf(key); t += `\n<small>${i >= 0 ? `在技能列第 ${i + 1} 格・點一下拿下` : '點一下放上技能列'}</small>`; }
  return t;
}
function wbCellHTML(pn, D) {
  const st = skState(D.id), hid = D.hid && st !== 'have', key = 'sk:' + D.id, on = st === 'have' && skBarKey(D) ? (P.bar || []).indexOf(skBarKey(D)) : -1;
  const cls = hid ? 'wb-hid' : 'wb-' + st, g = GTIP.push([null, wbTip(D)]) - 1, drag = st === 'have' && skBarKey(D);
  return `<button class="wbk ${cls}${pn.wbK === key ? ' sel' : ''}" type="button" data-act="wbk" data-arg="${D.id}" data-g="${g}"${drag ? ` draggable="true" data-wbd="${key}"` : ''} aria-label="${hid ? '？？？' : esc(D.n)}">`
    + (hid ? '<span class="q">？</span>' : `<img src="${wbSkIco(D)}" alt="">`)
    + (!hid && WB_WAY[D.way] ? `<i class="wy">${WB_WAY[D.way]}</i>` : '') + (!hid && D.kind === 'act' ? `<i class="us">${WB_USE[D.use]}</i>` : '')
    + (!hid && st === 'far' ? `<b class="lv">${D.lv}</b>` : '') + (on >= 0 ? `<b class="bn">${on + 1}</b>` : '') + (!hid && wbCanNow(D) ? '<i class="wbdot"></i>' : '') + '</button>';
}
// 頁上的格子分四排：主動、被動、隱藏（看得到的）、技能列；方向鍵在這幾排之間走
function wbRows(pn) {
  const L = skOf(pn.sp), vis = (D) => !D.hid || skState(D.id) !== 'unknown';
  return [L.filter(D => !D.hid && D.kind === 'act'), L.filter(D => !D.hid && D.kind !== 'act'), L.filter(D => D.hid && vis(D))].map(r => r.map(D => 'sk:' + D.id))
    .concat([Array.from({ length: BAR_N }, (_, i) => 'bar:' + i)]);
}
function wbPageView(pn) {
  const p = PROF[pn.sp], s = P.prof[pn.sp] || { lv: 0, xp: 0 }, L = skOf(pn.sp), sl = barSlots();
  const row = (h, list, extra) => `<div class="wbrow"><h4>${h}</h4><div class="wbcells">${list.map(D => wbCellHTML(pn, D)).join('') || (extra ? '' : '<span class="wbnone">沒有</span>')}${extra || ''}</div></div>`;
  const hid = L.filter(D => D.hid), unk = hid.filter(D => skState(D.id) === 'unknown').length;
  const slots = Array.from({ length: BAR_N }, (_, i) => {
    const v = sl[i] && slotView(sl[i]), k = 'bar:' + i, g = v ? GTIP.push([null, v.tip + '\n<small>Enter 拿起、左右鍵移動、Del 拿下；也可以拖</small>']) - 1 : -1;
    return `<button class="wbs${pn.wbK === k ? ' sel' : ''}${pn.wbK === k && pn.wbGrab ? ' grab' : ''}${v ? '' : ' empty'}" type="button" data-act="wbs" data-arg="${i}" data-wbs="${i}"${v ? ` data-g="${g}" draggable="true" data-wbd="${k}"` : ''}>${v ? `<img src="${v.url}" alt="">` : ''}<kbd>${i + 1}</kbd></button>`;
  }).join('');
  const how = `靠<b>${ATTR[p.attr].name}</b>（${attrVal(p.attr)}）・怎麼練：${esc(skHowOf(pn.sp).join('；'))}`;
  const body = `<div class="wbpg"><div class="wbhd"><button class="wbback" type="button" data-act="wbback" title="回總覽（Esc）">‹ ${wbGrpN(p.grp)}</button>`
    + `<img class="wbpi" src="${wbProfIco(pn.sp)}" alt=""><div class="wbt"><b>${p.name}</b><span>${profRank(s.lv)} <em>${s.lv}</em></span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}</div>`
    + `<p class="wbhow">${how}</p></div>`
    + row('主動', L.filter(D => !D.hid && D.kind === 'act')) + row('被動', L.filter(D => !D.hid && D.kind !== 'act'))
    + row('隱藏', hid.filter(D => skState(D.id) !== 'unknown'), unk ? `<span class="wbunk">還有 ${unk} 門沒摸到的本事</span>` : hid.length ? '' : '<span class="wbnone">沒有</span>')
    + `<div class="wbrow wbbar"><h4>技能列</h4><div class="wbcells">${slots}</div></div>`
    + `<p class="note wbmsg">${pn.wbMsg ? esc(pn.wbMsg) : '<span class="lg h">金框</span>已會　<span class="lg r">閃框</span>學得到　<span class="lg f">灰</span>門檻沒到（右下是門檻）　左上：書・師・遇　右上：戰・野・境　點已會的主動＝放上／拿下技能列'}</p></div>`;
  return { title: `本事<small>${wbGrpN(p.grp)}・${p.name}</small>`, cls: 'wide wbw', body };
}
// 放上／拿下技能列；at：放到第幾格（拖過去的；滿了就換掉那一格）
function wbToggle(pn, id, at) {
  const D = SKT[id], key = D && skBarKey(D);
  if (!D || !hasSk(id)) return (pn.wbMsg = D ? `還沒學會〈${D.n}〉。` : '');
  if (!key) return (pn.wbMsg = D.kind === 'act' ? `〈${D.n}〉不上技能列：遇上了才用得到。` : `〈${D.n}〉是被動的，學會就一直有。`);
  const b = P.bar || (P.bar = []), i = b.indexOf(key);
  if (at === undefined) {
    if (i >= 0) { b.splice(i, 1); pn.wbMsg = `從技能列拿下〈${D.n}〉。`; }
    else if (b.length >= BAR_N) pn.wbMsg = `技能列滿了（${BAR_N} 格）：先點一門列上的拿下，或把〈${D.n}〉拖到下面那一格換掉。`;
    else { b.push(key); pn.wbMsg = `〈${D.n}〉放上技能列第 ${b.length} 格，按 ${b.length} 使用。`; }
  } else {
    if (i >= 0) b.splice(i, 1);
    at = Math.min(at, b.length);
    if (i < 0 && b.length >= BAR_N) b[at] = key; else b.splice(at, 0, key);
    pn.wbMsg = `〈${D.n}〉放在技能列第 ${b.indexOf(key) + 1} 格。`;
  }
  refreshHUD();
}
function wbMoveBar(pn, from, to) {
  const b = P.bar || []; if (from >= b.length || from === to) return;
  to = clamp(to, 0, b.length - 1); const [k] = b.splice(from, 1); b.splice(to, 0, k); pn.wbK = 'bar:' + to; refreshHUD();
}
function wbPageKey(pn, c) {
  const R = wbRows(pn).filter(r => r.length), cur = pn.wbK;
  let r = R.findIndex(x => x.includes(cur)), i = r >= 0 ? R[r].indexOf(cur) : -1;
  const done = () => { renderPanel(); wbTipSel(); return true; };
  if (c === 'Escape' || c === 'Backspace') { if (pn.wbGrab) { pn.wbGrab = false; return done(); } pn.sp = null; renderPanel(); return true; }
  if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF' || c === 'Space') {
    if (!cur) return true;
    if (cur.startsWith('sk:')) wbToggle(pn, cur.slice(3)); else if (pn.wbGrab) pn.wbGrab = false; else if (P.bar[+cur.slice(4)]) { pn.wbGrab = true; pn.wbMsg = '左右鍵移動這一格，Enter 放下。'; }
    return done();
  }
  if ((c === 'Delete' || c === 'KeyX') && cur && cur.startsWith('bar:')) { const j = +cur.slice(4); if (P.bar[j]) { P.bar.splice(j, 1); pn.wbGrab = false; pn.wbMsg = `從技能列拿下第 ${j + 1} 格。`; refreshHUD(); } return done(); }
  const dx = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c], dy = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c];
  if (dx === undefined && dy === undefined) return false;
  if (pn.wbGrab && dx !== undefined) { wbMoveBar(pn, i, i + dx); return done(); }
  pn.wbGrab = false;
  if (r < 0) { pn.wbK = R[0][0]; return done(); }
  if (dx !== undefined) i = clamp(i + dx, 0, R[r].length - 1); else { r = clamp(r + dy, 0, R.length - 1); i = Math.min(i, R[r].length - 1); }
  pn.wbK = R[r][i]; pn.wbMsg = ''; return done();
}
// 角色面板的按鈕（panel_char.js 併進 on）
const WB_ON = {
  wbopen(prof) { wbOpen(this, prof); },
  wbback() { this.sp = null; },
  wbk(id) { this.wbK = 'sk:' + id; this.wbGrab = false; this.wbMsg = ''; if (hasSk(id)) wbToggle(this, id); },
  wbs(i) { const k = 'bar:' + i; if (this.wbK === k && P.bar[+i]) { this.wbGrab = !this.wbGrab; this.wbMsg = this.wbGrab ? '左右鍵移動這一格，Enter 或再點一下放下。' : ''; } else { this.wbK = k; this.wbGrab = false; } }
};
// 拖曳：本事格拖到技能列某一格（放上或換掉），技能列格之間拖（調順序）
let WB_DRAG = null;
panelEl.addEventListener('dragstart', (ev) => { const b = ev.target.closest('[data-wbd]'); if (!b || !PANEL || !PANEL.sp) return; WB_DRAG = b.dataset.wbd; ev.dataTransfer.setData('text/plain', WB_DRAG); ev.dataTransfer.effectAllowed = 'move'; gtipHide(); });
panelEl.addEventListener('dragover', (ev) => { if (WB_DRAG && ev.target.closest('[data-wbs]')) ev.preventDefault(); });
panelEl.addEventListener('drop', (ev) => {
  const t = ev.target.closest('[data-wbs]'); if (!t || !WB_DRAG || !PANEL || !PANEL.sp) return; ev.preventDefault();
  const to = +t.dataset.wbs, d = WB_DRAG; WB_DRAG = null;
  if (d.startsWith('bar:')) wbMoveBar(PANEL, +d.slice(4), to); else wbToggle(PANEL, d.slice(3), to);
  renderPanel();
});
panelEl.addEventListener('dragend', () => { WB_DRAG = null; });

/* ---------- 提醒（6.4）：熟練到了書／師本事的門檻，日誌一句（包 skLvUp：先存舊的再呼叫，別人的包裝不會被蓋掉） ---------- */
{ const lu0 = skLvUp; skLvUp = function (prof, lv) {
  const n = lu0(prof, lv);
  for (const D of skOf(prof)) if (D.lv === lv && !D.hid && (D.way === 'book' || D.way === 'teach') && !hasSk(D.id)) log(`${PROF[prof].name}到了 ${lv}——〈${D.n}〉${wbWhere(D)}。`, 'sys');
  return n;
}; }
// 「眼下」沒別的事時帶一條；點了打開那一項的熟練頁
{ const gn0 = gdNow; gdNow = function () {
  const r = gn0(); if (r.length || !gdNowOn() || (typeof tutCur === 'function' && tutCur())) return r;
  const D = Object.values(SKT).find(wbCanNow); if (!D) return r;
  return [{ text: `有本事學得到：〈${D.n}〉`, tip: `${PROF[D.prof].name} ${profLv(D.prof)}，${wbWhere(D)}。角色面板（C）的熟練頁看得到。`, go: null, ic: /^sk_/.test(D.ic || '') && wbIcoURL(D.ic) ? D.ic : 'scroll', wbSk: D.prof }];
}; }
gnowEl.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-gn]'); if (!b || !S || b.dataset.gn === 'fold') return;
  const x = gdNow()[+b.dataset.gn]; if (!x || !x.wbSk) return;
  ev.stopImmediatePropagation(); if (!canAct()) return;
  charPanel(); PANEL.tab = PROF[x.wbSk].grp; wbOpen(PANEL, x.wbSk);
}, true);

/* ---------- 說明頁「本事」（開始類） ---------- */
HELP_GROUP[0].push('本事'); HELP_LEAD['本事'] = '熟練練起來，本事跟著來；角色面板（C）的熟練分頁，每一項有自己的一頁。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['本事', kv([
    ['熟練', '做什麼長什麼：拿刀砍人長刀劍、採藥長採藥。0–100，生手、入門（10）、熟手（25）、好手（50）、行家（75）、宗師（100）'],
    ['本事', '掛在熟練底下。主動的要按（招式、術、喝止）；被動的學會就一直有；隱藏的沒摸到以前連名字都看不到'],
    ['四種學法', '悟：到了門檻自己會。書：到了門檻還要讀對的書。師：到了門檻找對的人請教（好感、聲望、學費）。奇遇：做某件事做多了、找到某個地方、在大事裡做了某件事，忽然明白'],
    ['熟練頁', '按 C，熟練分頁一項一張小卡，右上角金點＝有本事現在就學得到。點小卡（或方向鍵選、Enter）進那一項的頁；滑鼠移上本事格看效果、門檻、差什麼'],
    ['格子怎麼看', '金框已會、框在閃學得到、灰的門檻沒到（右下是門檻）、？是聽說過的隱藏本事。左上：書・師・遇；右上：戰（打鬥中）・野（戰鬥外）・境（交易、對話裡冒出來）'],
    ['技能列', '學會主動本事有空格就自動放上。熟練頁裡點已會的主動本事＝放上／拿下；下面那排技能列拖曳，或選一格按 Enter 拿起、左右鍵移動、Del 拿下']])]);
  return p;
}; }

/* ---------- 樣式（V2-WB：熟練總覽、熟練頁、奇遇橫幅；集中在這一塊） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="wb-css">
/* V2-WB 熟練頁 */
.panel.wide.wbw { width: min(900px, 100%); }
.wbw .cp { grid-template-columns: 290px minmax(0, 1fr); }
.wbgrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.wbc { position: relative; display: grid; grid-template-columns: 34px 1fr auto; grid-template-rows: auto 6px auto; gap: 2px 6px; align-items: center; padding: 5px 7px 4px; text-align: left; background: #0f1a20; border: 1px solid #2a3d47; color: var(--paper); font: 13px var(--f-ui); }
.wbc img { grid-row: 1 / 4; width: 34px; height: 34px; image-rendering: pixelated; }
.wbc b { font: 700 14px var(--f-story); } .wbc .v { font-size: 12px; color: var(--accent); font-variant-numeric: tabular-nums; }
.wbc .pb { grid-column: 2 / 4; } .wbc small { grid-column: 2 / 4; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wbc:hover { border-color: var(--accent); background: #16252d; } .wbc.sel { outline: 2px solid var(--accent); background: #1c2c35; }
.wbc.z { opacity: .5; } .wbc.z:hover, .wbc.z.sel { opacity: .85; }
.wbdot { position: absolute; right: 3px; top: 3px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 1px #000, 0 0 6px var(--accent); }
.wbpg { display: grid; gap: 8px; }
.wbhd { display: grid; grid-template-columns: auto 48px 1fr; grid-template-rows: auto auto; gap: 4px 12px; align-items: center; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
.wbback { grid-row: 1 / 3; align-self: stretch; padding: 0 12px; background: none; border: 1px solid var(--line); color: var(--muted); font: 700 14px var(--f-ui); }
.wbback:hover { color: var(--accent); border-color: var(--accent); }
.wbpi { grid-row: 1 / 3; width: 48px; height: 48px; image-rendering: pixelated; }
.wbt { display: grid; grid-template-columns: auto auto 1fr; gap: 12px; align-items: center; } .wbt b { font: 700 20px var(--f-story); } .wbt span { color: var(--accent); } .wbt em { font-style: normal; font-weight: 700; }
.wbhow { margin: 0; font-size: 12.5px; color: var(--muted); } .wbhow b { color: var(--paper); font-weight: 500; }
.wbrow { display: grid; grid-template-columns: 52px 1fr; gap: 10px; align-items: center; min-height: 60px; }
.wbrow h4 { margin: 0; font: 700 13px var(--f-ui); color: var(--accent); letter-spacing: .1em; writing-mode: horizontal-tb; text-align: right; }
.wbcells { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.wbk, .wbs { position: relative; width: 56px; height: 56px; padding: 0; display: grid; place-items: center; background: #0f1a20; border: 2px solid #2a3d47; }
.wbk img, .wbs img { width: 40px; height: 40px; image-rendering: pixelated; }
.wbk.wb-have { border-color: var(--accent); background: #1d2a22; box-shadow: inset 0 0 0 1px #6b5220; }
.wbk.wb-ready { border-color: #e8d49a; animation: wbBreath 1.6s ease-in-out infinite; }
@keyframes wbBreath { 0%, 100% { box-shadow: 0 0 0 0 rgba(242, 180, 65, 0); border-color: #6b5a30; } 50% { box-shadow: 0 0 8px 1px rgba(242, 180, 65, .7); border-color: var(--accent); } }
.wbk.wb-far img { filter: grayscale(1) brightness(.55); } .wbk.wb-far { background: #0b1216; }
.wbk.wb-hid { border-style: dashed; border-color: #6a5a8a; background: #151226; } .wbk .q { font: 700 26px var(--f-story); color: #b9a4e8; }
.wbk:hover, .wbs:hover { background: #16252d; } .wbk.sel, .wbs.sel { outline: 2px solid var(--paper); outline-offset: 1px; z-index: 1; }
.wbk i, .wbk b { position: absolute; font: 700 10px/1.15 var(--f-ui); font-style: normal; text-shadow: 1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000; pointer-events: none; }
.wbk .wy { left: 2px; top: 1px; color: #e8d6a0; } .wbk .us { right: 2px; top: 1px; color: #9fd8f0; } .wbk .lv { right: 2px; bottom: 0; color: var(--muted); font-size: 11px; }
.wbk .bn { left: 2px; bottom: 1px; padding: 0 3px; color: var(--ink); background: var(--accent); text-shadow: none; }
.wbk .wbdot { right: auto; left: 50%; top: -4px; transform: translateX(-50%); }
.wbs { width: 48px; height: 48px; border-width: 1px; } .wbs img { width: 34px; height: 34px; } .wbs.empty { background: rgba(9, 14, 18, .5); border-color: #1b2830; }
.wbs kbd { position: absolute; left: 2px; top: 0; font: 700 10px/1.2 var(--f-ui); color: var(--muted); text-shadow: 0 1px 0 #000; }
.wbs.grab { transform: translateY(-5px); box-shadow: 0 5px 0 rgba(0, 0, 0, .5), 0 0 0 2px var(--accent); }
.wbbar { padding-top: 8px; border-top: 1px solid var(--line); }
.wbunk { font-size: 12.5px; color: #b9a4e8; margin-left: 4px; } .wbnone { font-size: 12.5px; color: #4f6470; }
.wbmsg { min-height: 1.5em; } .wbmsg .lg { display: inline-block; padding: 0 4px; margin-right: 2px; border: 1px solid; font-size: 11px; }
.wbmsg .lg.h { border-color: var(--accent); color: var(--accent); } .wbmsg .lg.r { border-color: #e8d49a; color: #e8d49a; animation: wbBreath 1.6s infinite; } .wbmsg .lg.f { border-color: #4f6470; color: #8a9aa0; }
#facban .fb.luck { border-color: #c79bff; color: #f0e2ff; background: linear-gradient(90deg, rgba(36, 18, 60, .95), rgba(64, 30, 96, .95), rgba(36, 18, 60, .95)); box-shadow: 0 0 14px rgba(199, 155, 255, .55); }
@media (prefers-reduced-motion: reduce) { .wbk.wb-ready, .wbmsg .lg.r { animation: none; border-color: var(--accent); } }
@media (max-width: 640px) { .wbw .cp { grid-template-columns: 1fr; } .wbgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>`);
