'use strict';
/* V2-WB 熟練頁（SPEC-V2-SKILL 6.1–6.4）：角色面板熟練分頁的小卡總覽、單項的頁（主動・被動・隱藏三列圖示格、技能列排序）、
 * 熟練到書／師門檻的提醒、「眼下」一條「有本事學得到」、奇遇領悟的橫幅顏色、說明頁「本事」。
 * V2-XC 打磨：單項的頁改成兩欄（左格子、右邊固定的說明欄，不再浮出說明卡）；沒摸到的隱藏也佔一格問號；技能列那一排 Del 拿下。
 *
 * 畫面一律用到時才讀 SKT／skOf（別人的 skx_*.js 比這支晚載入也照樣看得到）。圖示在 art_skill.js。
 * 角色面板（panel_char.js charPanel）的狀態：tab 分頁、wbSel 總覽選中的熟練、sp 打開的熟練頁、wbK 頁上選中的格（'sk:<id>'｜'bar:<i>'，右欄寫它）、wbGrab 技能列拿起來移動中、wbMsg 頁底一句。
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

/* ---------- 總覽：小卡（不出說明卡：等級、經驗條、會了幾門、下一門、金點都寫在卡上） ---------- */
const wbGot = (prof) => skOf(prof).filter(D => hasSk(D.id)).length;
function wbCardHTML(p, sel) {
  const s = P.prof[p.id] || { lv: 0, xp: 0 }, L = skOf(p.id), got = wbGot(p.id);
  const nx = L.find(D => !D.hid && D.lv > s.lv && !hasSk(D.id)), dot = wbProfReady(p.id);
  return `<button class="wbc${sel ? ' sel' : ''}${!s.lv && !s.xp ? ' z' : ''}" type="button" data-act="wbopen" data-arg="${p.id}" data-wbp="${p.id}">`
    + `<img src="${wbProfIco(p.id)}" alt=""><b>${p.name}</b><span class="v">${profRank(s.lv)} ${s.lv}</span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}`
    + `<small>${nx ? `${nx.lv}〈${esc(nx.n)}〉` : '　'}</small><em class="wbn" title="會了幾門／共幾門">${got}／${L.length}</em>${dot ? '<i class="wbdot"></i>' : ''}</button>`;
}
const wbGrpN = (g) => (WB_TABS().find(x => x.id === g) || { name: '' }).name;
function wbOverHTML(pn) {
  const L = wbProfsOf(pn.tab), all = L.flatMap(p => skOf(p.id)), rd = L.filter(p => wbProfReady(p.id)).length;
  const pre = pn.tab === 'shu' ? magicTabHTML() + (knowsAny() || L.some(p => P.prof[p.id] && (P.prof[p.id].lv || P.prof[p.id].xp)) ? '' : '<p class="note">還沒有人教過你。灰窯鎮有人會祝：啞伯、老礦工、白朮大夫。</p>') : '';
  const hd = `<div class="wbgh"><b>${wbGrpN(pn.tab)}</b><span>${L.length} 項・會了 ${all.filter(D => hasSk(D.id)).length}／${all.length} 門本事</span>${rd ? `<span class="rd"><i class="wbdot"></i>${rd} 項有得學</span>` : ''}</div>`;
  return `${pre}${hd}<div class="wbgrid">${L.map(p => wbCardHTML(p, pn.wbSel === p.id)).join('')}</div>`;
}
function wbOverKey(pn, c) {
  const L = wbProfsOf(pn.tab), i = L.findIndex(p => p.id === pn.wbSel);
  if ((c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF' || c === 'Space') && i >= 0) { wbOpen(pn, L[i].id); return true; }
  const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -3, KeyW: -3, ArrowDown: 3, KeyS: 3 }[c];   // 小卡三欄
  if (d === undefined || !L.length) return false;
  pn.wbSel = L[i < 0 ? 0 : clamp(i + d, 0, L.length - 1)].id; renderPanel(); return true;
}
function wbOpen(pn, prof) { pn.sp = prof; pn.wbSel = prof; pn.wbK = null; pn.wbGrab = false; pn.wbMsg = ''; renderPanel(); }

/* ---------- 單項的頁：左邊格子、右邊固定的說明欄 ---------- */
// 右欄：每一格一段說明（WB_INFO[data-wbi]）；滑鼠移上去換成那一格，移開回到選中的那一格（沒選＝這一項的總覽）
let WB_INFO = [];
const wbSt = (D) => { const st = skState(D.id); return D.hid && st !== 'have' ? (st === 'unknown' ? 'unk' : 'hid') : st; };
const WB_STN = { have: '會了', ready: '門檻到了', now: '現在學得到', far: '還差', hid: '聽過傳聞', unk: '還沒摸到' };
// 「境」的本事在哪裡用（不上技能列）：照熟練分，沒列的寫通稱
const WB_CTX = { jian: '東西的說明卡上（店裡、攤上、地上、行囊裡）', yi: '買賣的畫面裡，選一件貨', tan: '跟人閒聊的時候', shuo: '被差役攔下、被人堵在路上的時候' };
function wbActLine(D) {
  if (D.kind !== 'act') return '';
  if (D.use === 'ctx') return WB_CTX[D.prof] || '交易、對話、被人堵住時多一個選項';
  if (D.tech) { const T = TECH[D.tech]; return `疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(T.id)}`; }
  if (D.skill) { const T = SKILL_TECH[D.skill]; return T ? `疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(D.skill)}・對貼身的敵人` : ''; }
  if (D.spell) { const S0 = SP[D.spell]; return `氣 ${spCost(D.spell)}・冷卻 ${S0.cd || 0} 手`; }
  return D.use === 'field' ? '花時間，戰鬥外用' : `疲累 +${D.fat || 0}・冷卻 ${D.cd || 0} 手・後搖 ${D.hv || 100}`;
}
function wbHowLearn(D) {
  const th = `${PROF[D.prof].name} ${D.lv}`;
  if (D.way === 'self') return `自己悟：${th} 就會`;
  if (D.way === 'luck') return `奇遇：碰上了才明白${D.lv ? `（${th}）` : ''}`;
  const sm = (a) => (a.filter(Boolean).length ? `<small>${esc(a.filter(Boolean).join('・'))}</small>` : '');
  const b = wbBooks(D).map(x => `讀《${esc(wbBookN(D, x))}》${ITEMS[x] && countItem(x) > 0 ? '<b class="ok">身上有</b>' : ''}${sm([SK_BOOK_HOOK(x, D)])}`);
  const t = (D.teach || []).map(x => `請教 ${esc(wbWhoN(x))}${sm([SK_TEACH_HOOK(x, D), x.fee ? x.fee + ' 兩' : ''])}`);
  return `門檻 ${th}<br>${b.concat(t).join('<i class="or">或</i>') || '還沒有人教'}`;
}
// 還差：skLack。書、師的去處已經寫在「怎麼學」，這裡只留差幾級
function wbLack(D) {
  if (wbCanNow(D)) return '都夠了，現在就去學';
  const L = skLack(D.id); if (D.way === 'self' || D.way === 'luck') return L || '都夠了';
  return L.split('；').filter(x => /還差 \d+ 級/.test(x)).join('；') || '門檻到了：照上面去讀書或請教';
}
// bar：從技能列那一排選到的（按鈕是 Del 拿下）
function wbInfoSk(D, bar) {
  const w = wbSt(D);
  if (w === 'unk' || w === 'hid') return `<div class="wbih"><span class="wbiq${w === 'unk' ? ' unk' : ''}">？</span><div><b>？？？</b><small>隱藏的本事</small></div><em class="wbst ${w}">${WB_STN[w]}</em></div>`
    + `<p class="wbid">${w === 'unk' ? '這一項還有一門本事，連名字都還沒聽過。' : `「${esc((D.luck && D.luck.hint) || '聽說有這麼一門本事。')}」`}</p>`
    + (w === 'hid' ? `<dl class="wbkv"><dt>還差</dt><dd>${esc(skLack(D.id) || '碰上了才明白')}</dd></dl>` : '');
  const key = skBarKey(D), on = key ? (P.bar || []).indexOf(key) : -1, st = w === 'ready' && wbCanNow(D) ? 'now' : w;
  const kind = (D.kind === 'act' ? '主動' : '被動') + (D.hid ? '・隱藏' : '') + (D.kind === 'act' && D.use !== 'ctx' ? '・' + SK_USE[D.use] : '');
  const kv = [];
  if (D.kind === 'act') kv.push(D.use === 'ctx' ? ['在哪用', esc(wbActLine(D)) + '<small>不上技能列：遇上了才多一個選項</small>'] : ['耗', wbActLine(D)]);
  kv.push(['怎麼學', wbHowLearn(D)]);
  kv.push(w === 'have' ? ['學會', `第 ${P.sk[D.id]} 日`] : ['還差', `<span class="${st === 'now' ? 'ok' : 'bad'}">${esc(wbLack(D))}</span>`]);
  const btn = w !== 'have' || !key ? '' : bar !== undefined ? `<button class="wbtog off" type="button" data-act="wboff" data-arg="${bar}">從技能列拿下<kbd>Del</kbd></button><p class="wbihint">Enter 拿起、←→ 移動、Enter 放下；也可以拖</p>`
    : `<button class="wbtog${on >= 0 ? ' off' : ''}" type="button" data-act="wbtog" data-arg="${D.id}">${on >= 0 ? `從技能列拿下（第 ${on + 1} 格）` : '放上技能列'}<kbd>Enter</kbd></button>`;
  return `<div class="wbih"><img src="${wbSkIco(D)}" alt=""><div><b>${esc(D.n)}</b><small>${kind}</small></div><em class="wbst ${st}">${WB_STN[st]}</em></div>`
    + `<p class="wbid">${esc(D.d || '')}</p><dl class="wbkv">${kv.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${btn}`;
}
function wbInfoBar(i) {
  const k = (P.bar || [])[i];
  if (!k) return `<div class="wbih"><span class="wbiq unk">${i + 1}</span><div><b>技能列第 ${i + 1} 格</b><small>空的</small></div></div><p class="wbid">選一門會了的主動本事按 Enter（或右欄的按鈕），或把它拖到這一格。</p>`;
  const D = Object.values(SKT).find(x => skBarKey(x) === k); if (D) return wbInfoSk(D, i);
  const v = slotView(barSlots()[i]);
  return `<div class="wbih"><img src="${v.url}" alt=""><div><b>${v.name}</b><small>技能列第 ${i + 1} 格</small></div></div><p class="wbid pre">${v.tip.replace(/^[^\n]*\n/, '')}</p>`
    + `<button class="wbtog off" type="button" data-act="wboff" data-arg="${i}">從技能列拿下<kbd>Del</kbd></button>`;
}
function wbInfoOver(pn) {
  const p = PROF[pn.sp], s = P.prof[pn.sp] || { lv: 0, xp: 0 }, L = skOf(pn.sp), rd = L.filter(wbCanNow);
  const nx = L.find(D => !D.hid && D.way === 'self' && !hasSk(D.id)), nb = L.find(D => !D.hid && D.way !== 'self' && D.lv > s.lv && !hasSk(D.id));
  return `<div class="wbih"><img src="${wbProfIco(pn.sp)}" alt=""><div><b>${p.name}</b><small>${wbGrpN(p.grp)}・靠${ATTR[p.attr].name}（${attrVal(p.attr)}）</small></div><em class="wbst lvl">${profRank(s.lv)} ${s.lv}</em></div>`
    + `<dl class="wbkv"><dt>本事</dt><dd>會了 <b>${wbGot(pn.sp)}</b>／共 ${L.length} 門</dd>`
    + `<dt>下一門</dt><dd>${nx ? `到 ${nx.lv} 自己悟出〈${esc(nx.n)}〉` : '自己悟得出的都會了'}${nb ? `<small>${nb.lv} 起還有〈${esc(nb.n)}〉要${WB_WAY[nb.way] === '書' ? '讀書' : '請教'}</small>` : ''}</dd>`
    + (rd.length ? `<dt>學得到</dt><dd class="ok">${rd.map(D => `〈${esc(D.n)}〉`).join('')}</dd>` : '')
    + `<dt>怎麼練</dt><dd>${esc(skHowOf(pn.sp).join('；'))}</dd></dl>`
    + '<p class="wbihint">滑鼠移到格子上、或方向鍵選，這裡寫那一門。</p>';
}
// 同一頁同一張圖出現兩次以上、或沒給圖（用預設圖樣）的：名字第一個字當角標（被動在右上、主動在右下），格子不會全長一樣
let WB_DUP = {};
function wbCellHTML(pn, D) {
  const st = skState(D.id), w = wbSt(D), hid = w === 'unk' || w === 'hid', key = 'sk:' + D.id, bk = st === 'have' && skBarKey(D), on = bk ? (P.bar || []).indexOf(bk) : -1;
  const cls = (hid ? 'wb-hid' + (w === 'unk' ? ' unk' : '') : 'wb-' + st) + (D.kind === 'act' ? '' : ' pas') + (D.hid && !hid ? ' hd' : '') + (pn.wbK === key ? ' sel' : '');
  return `<button class="wbk ${cls}" type="button" data-act="wbk" data-arg="${D.id}" data-wbi="${WB_INFO.push(wbInfoSk(D)) - 1}"${bk ? ` draggable="true" data-wbd="${key}"` : ''} aria-label="${hid ? '？？？' : esc(D.n)}">`
    + (hid ? '<span class="q">？</span>' : `<img src="${wbSkIco(D)}" alt="">`)
    + (!hid && WB_WAY[D.way] ? `<i class="wy">${WB_WAY[D.way]}</i>` : '') + (!hid && D.kind === 'act' ? `<i class="us">${WB_USE[D.use]}</i>` : '')
    + (!hid && (!wbOwnIco(D) || WB_DUP[wbSkIco(D)] > 1) && (D.kind !== 'act' || st !== 'far') ? `<i class="ch${D.kind === 'act' ? ' lo' : ''}">${esc((D.n || '')[0] || '')}</i>` : '')
    + (!hid && st === 'far' ? `<b class="lv">${D.lv}</b>` : '') + (on >= 0 ? `<b class="bn">${on + 1}</b>` : '') + (!hid && wbCanNow(D) ? '<i class="wbdot"></i>' : '') + '</button>';
}
// 頁上的格子分四排：主動、被動、隱藏（沒摸到的也佔一格問號）、技能列；方向鍵在這幾排之間走
const wbLists = (prof) => { const L = skOf(prof); return [L.filter(D => !D.hid && D.kind === 'act'), L.filter(D => !D.hid && D.kind !== 'act'), L.filter(D => D.hid)]; };
const wbRows = (pn) => wbLists(pn.sp).map(r => r.map(D => 'sk:' + D.id)).concat([Array.from({ length: BAR_N }, (_, i) => 'bar:' + i)]);
function wbPageView(pn) {
  WB_INFO = []; WB_DUP = {}; for (const D of skOf(pn.sp)) WB_DUP[wbSkIco(D)] = (WB_DUP[wbSkIco(D)] || 0) + 1;
  const p = PROF[pn.sp], s = P.prof[pn.sp] || { lv: 0, xp: 0 }, sl = barSlots(), [A, B, H] = wbLists(pn.sp);
  const row = (h, list) => `<div class="wbrow"><h4>${h}</h4><div class="wbcells">${list.map(D => wbCellHTML(pn, D)).join('') || '<span class="wbnone">沒有</span>'}</div></div>`;
  const slots = Array.from({ length: BAR_N }, (_, i) => {
    const v = sl[i] && slotView(sl[i]), k = 'bar:' + i;
    return `<button class="wbs${pn.wbK === k ? ' sel' : ''}${pn.wbK === k && pn.wbGrab ? ' grab' : ''}${v ? '' : ' empty'}" type="button" data-act="wbs" data-arg="${i}" data-wbs="${i}" data-wbi="${WB_INFO.push(wbInfoBar(i)) - 1}"${v ? ` draggable="true" data-wbd="${k}"` : ''}>${v ? `<img src="${v.url}" alt="">` : ''}<kbd>${i + 1}</kbd></button>`;
  }).join('');
  const k = pn.wbK, cur = !k ? wbInfoOver(pn) : k.startsWith('bar:') ? wbInfoBar(+k.slice(4)) : SKT[k.slice(3)] ? wbInfoSk(SKT[k.slice(3)]) : wbInfoOver(pn), def = WB_INFO.push(cur) - 1;
  const body = `<div class="wbpg"><div class="wbhd"><button class="wbback" type="button" data-act="wbback" title="回總覽（Esc）">‹ ${wbGrpN(p.grp)}</button>`
    + `<img class="wbpi" src="${wbProfIco(pn.sp)}" alt=""><div class="wbt"><b>${p.name}</b><span>${profRank(s.lv)} <em>${s.lv}</em></span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}<span class="wbn">會了 ${wbGot(pn.sp)}／${skOf(pn.sp).length}</span></div></div>`
    + `<div class="wbmain"><div class="wbl">${row('主動', A)}${row('被動', B)}${row('隱藏', H)}<div class="wbrow wbbar"><h4>技能列</h4><div class="wbcells">${slots}</div></div></div>`
    + `<div class="wbinfo"><div class="in" data-def="${def}" data-cur="${def}">${cur}</div></div></div>`
    + `<p class="note wbmsg">${pn.wbMsg ? esc(pn.wbMsg) : '<span class="lg h">金框</span>會了 <span class="lg r">亮框</span>門檻到了 <i class="wbdot"></i>現在學得到 <span class="lg f">暗</span>還差（右下門檻） <span class="lg q">？</span>隱藏　方格主動・圓角被動　左上 書・師・遇　右上 戰・野・境'}</p></div>`;
  return { title: `本事<small>${wbGrpN(p.grp)}・${p.name}</small>`, cls: 'wide wbw', body };
}
// i：WB_INFO 的第幾段；null＝回到選中的那一格
function wbInfoShow(i) {
  const box = PANEL && PANEL.sp && panelEl.querySelector('.wbinfo .in'); if (!box) return;
  if (i == null) i = box.dataset.def;
  if (box.dataset.cur !== i && WB_INFO[+i]) { box.dataset.cur = i; box.innerHTML = WB_INFO[+i]; }
}
panelEl.addEventListener('mouseover', (ev) => { const c = ev.target.closest('[data-wbi]'); if (c) wbInfoShow(c.dataset.wbi); else if (!ev.target.closest('.wbinfo')) wbInfoShow(null); });
panelEl.addEventListener('mouseleave', () => wbInfoShow(null));
// 放上／拿下技能列；at：放到第幾格（拖過去的；滿了就換掉那一格）
function wbToggle(pn, id, at) {
  const D = SKT[id], key = D && skBarKey(D);
  if (!D || !hasSk(id)) return (pn.wbMsg = D ? `還沒學會〈${D.n}〉。` : '');
  if (!key) return (pn.wbMsg = D.kind === 'act' ? `〈${D.n}〉不上技能列：遇上了才用得到。` : `〈${D.n}〉是被動的，學會就一直有。`);
  const b = P.bar || (P.bar = []), i = b.indexOf(key);
  if (at === undefined) {
    if (i >= 0) { b.splice(i, 1); pn.wbMsg = `從技能列拿下〈${D.n}〉。`; }
    else if (b.length >= BAR_N) pn.wbMsg = `技能列滿了（${BAR_N} 格）：先拿下一格，或把〈${D.n}〉拖到下面那一格換掉。`;
    else { b.push(key); pn.wbMsg = `〈${D.n}〉放上技能列第 ${b.length} 格，按 ${b.length} 使用。`; }
  } else {
    if (i >= 0) b.splice(i, 1);
    at = Math.min(at, b.length);
    if (i < 0 && b.length >= BAR_N) b[at] = key; else b.splice(at, 0, key);
    pn.wbMsg = `〈${D.n}〉放在技能列第 ${b.indexOf(key) + 1} 格。`;
  }
  refreshHUD();
}
function wbBarOff(pn, j) { if (!(P.bar || [])[j]) return; P.bar.splice(j, 1); pn.wbGrab = false; pn.wbMsg = `從技能列拿下第 ${j + 1} 格。`; refreshHUD(); }
function wbMoveBar(pn, from, to) {
  const b = P.bar || []; if (from >= b.length || from === to) return;
  to = clamp(to, 0, b.length - 1); const [k] = b.splice(from, 1); b.splice(to, 0, k); pn.wbK = 'bar:' + to; refreshHUD();
}
function wbPageKey(pn, c) {
  const R = wbRows(pn).filter(r => r.length), cur = pn.wbK;
  let r = R.findIndex(x => x.includes(cur)), i = r >= 0 ? R[r].indexOf(cur) : -1;
  const done = () => { renderPanel(); return true; };
  if (c === 'Escape' || c === 'Backspace') { if (pn.wbGrab) { pn.wbGrab = false; return done(); } pn.sp = null; renderPanel(); return true; }
  if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyF' || c === 'Space') {
    if (!cur) return true;
    if (cur.startsWith('sk:')) wbToggle(pn, cur.slice(3)); else if (pn.wbGrab) pn.wbGrab = false; else if (P.bar[+cur.slice(4)]) { pn.wbGrab = true; pn.wbMsg = '左右鍵移動這一格，Enter 放下。'; }
    return done();
  }
  // Del／X：技能列那一排拿下選中的那一格；本事格上按，在列上的就拿下
  if ((c === 'Delete' || c === 'KeyX') && cur) {
    if (cur.startsWith('bar:')) wbBarOff(pn, +cur.slice(4));
    else { const D = SKT[cur.slice(3)], k = D && skBarKey(D); if (k && P.bar.includes(k)) wbToggle(pn, D.id); }
    return done();
  }
  const dx = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c], dy = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c];
  if (dx === undefined && dy === undefined) return false;
  if (pn.wbGrab && dx !== undefined) { wbMoveBar(pn, i, i + dx); return done(); }
  pn.wbGrab = false;
  if (r < 0) { pn.wbK = R[0][0]; return done(); }
  if (dx !== undefined) i = clamp(i + dx, 0, R[r].length - 1); else { r = clamp(r + dy, 0, R.length - 1); i = Math.min(i, R[r].length - 1); }
  pn.wbK = R[r][i]; pn.wbMsg = ''; return done();
}
// 角色面板的按鈕（panel_char.js 併進 on）：點格子＝選它（右欄寫它）；放上／拿下用右欄的按鈕、Enter 或拖
const WB_ON = {
  wbopen(prof) { wbOpen(this, prof); },
  wbback() { this.sp = null; },
  wbk(id) { this.wbK = 'sk:' + id; this.wbGrab = false; this.wbMsg = ''; },
  wbtog(id) { wbToggle(this, id); },
  wboff(i) { wbBarOff(this, +i); },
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
    ['熟練頁', '按 C，熟練分頁一項一張小卡：等級、會了幾門，金點＝有本事現在就學得到。點小卡（或方向鍵選、Enter）進那一項的頁；滑鼠移上（或方向鍵選到）本事格，右欄寫效果、怎麼學、差什麼'],
    ['格子怎麼看', '金框會了、亮框門檻到了、暗的還差（右下是門檻）、？是隱藏本事（亮的是聽過傳聞）。方格主動、圓角被動。左上：書・師・遇；右上：戰（打鬥中）・野（戰鬥外）・境（交易、對話裡冒出來）'],
    ['技能列', '學會主動本事有空格就自動放上。熟練頁裡選已會的主動本事按 Enter（或右欄的按鈕）＝放上／拿下；下面那排技能列拖曳，或選一格按 Enter 拿起、左右鍵移動、Del 拿下']])]);
  return p;
}; }

/* ---------- 樣式（V2-WB：熟練總覽、熟練頁、奇遇橫幅；集中在這一塊） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="wb-css">
/* V2-WB 熟練頁 */
.panel.wide.wbw { width: min(900px, 100%); }
.wbw .cp { grid-template-columns: 290px minmax(0, 1fr); }
.wbgh { display: flex; align-items: baseline; gap: 10px; margin: 0 0 6px; padding-bottom: 4px; border-bottom: 1px solid var(--line); }
.wbgh b { font: 700 16px var(--f-story); color: var(--accent); letter-spacing: .15em; } .wbgh span { font-size: 12px; color: var(--muted); }
.wbgh .rd { margin-left: auto; color: var(--accent); display: inline-flex; align-items: center; gap: 5px; } .wbgh .rd .wbdot { position: static; }
.wbgrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.wbc { position: relative; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; grid-template-rows: auto 6px auto; gap: 2px 6px; align-items: center; padding: 5px 7px 4px; text-align: left; background: #0f1a20; border: 1px solid #2a3d47; color: var(--paper); font: 13px var(--f-ui); }
.wbc img { grid-row: 1 / 4; width: 34px; height: 34px; image-rendering: pixelated; }
.wbc b { font: 700 14px var(--f-story); white-space: nowrap; } .wbc .v { font-size: 12px; color: var(--accent); font-variant-numeric: tabular-nums; white-space: nowrap; margin-right: 8px; }
.wbc .pb { grid-column: 2 / 4; } .wbc small { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wbc .wbn { font: 11px var(--f-ui); font-style: normal; color: #c8d4d8; font-variant-numeric: tabular-nums; white-space: nowrap; }
.wbc:hover { border-color: var(--accent); background: #16252d; } .wbc.sel { outline: 2px solid var(--accent); background: #1c2c35; }
.wbc.z { opacity: .5; } .wbc.z:hover, .wbc.z.sel { opacity: .85; }
.wbdot { position: absolute; right: 3px; top: 3px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 1px #000, 0 0 6px var(--accent); }
.wbpg { display: grid; gap: 8px; }
.wbhd { display: grid; grid-template-columns: auto 48px 1fr; gap: 12px; align-items: center; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
.wbback { align-self: stretch; padding: 0 12px; background: none; border: 1px solid var(--line); color: var(--muted); font: 700 14px var(--f-ui); }
.wbback:hover { color: var(--accent); border-color: var(--accent); }
.wbpi { width: 48px; height: 48px; image-rendering: pixelated; }
.wbt { display: grid; grid-template-columns: auto auto 1fr auto; gap: 12px; align-items: center; } .wbt b { font: 700 20px var(--f-story); } .wbt > span { color: var(--accent); } .wbt em { font-style: normal; font-weight: 700; }
.wbt .wbn { color: var(--muted); font-size: 12.5px; }
.wbmain { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 14px; align-items: stretch; }
.wbl { display: grid; gap: 6px; align-content: start; }
.wbrow { display: grid; grid-template-columns: 44px 1fr; gap: 8px; align-items: center; min-height: 62px; }
.wbrow h4 { margin: 0; white-space: nowrap; font: 700 13px var(--f-ui); color: var(--accent); letter-spacing: .1em; text-align: right; }
.wbcells { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
.wbk, .wbs { position: relative; width: 58px; height: 58px; padding: 0; display: grid; place-items: center; background: #0f1a20; border: 2px solid #2a3d47; }
.wbk img { width: 48px; height: 48px; image-rendering: pixelated; }
.wbk.pas { border-radius: 14px; }
.wbk.wb-have { border-color: var(--accent); background: #2a2312; box-shadow: inset 0 0 0 1px #6b5220; }
.wbk.wb-ready { border-color: #e8d49a; background: #0f1a20; animation: wbBreath 1.6s ease-in-out infinite; }
@keyframes wbBreath { 0%, 100% { box-shadow: 0 0 0 0 rgba(242, 180, 65, 0); border-color: #8a7440; } 50% { box-shadow: 0 0 8px 1px rgba(242, 180, 65, .7); border-color: var(--accent); } }
.wbk.wb-far img { filter: grayscale(.85) brightness(.62); } .wbk.wb-far { background: #0b1216; border-color: #24333b; }
.wbk.wb-hid { border-style: dashed; border-color: #8a74b8; background: #181430; } .wbk .q { font: 700 30px var(--f-story); color: #c9b4f4; text-shadow: 0 0 6px rgba(185, 164, 232, .5); }
.wbk.wb-hid.unk { border-color: #3a3350; background: #100e1a; } .wbk.unk .q { color: #3e3758; text-shadow: none; }
.wbk.hd::after { content: ''; position: absolute; right: 0; bottom: 0; border: 6px solid transparent; border-right-color: #b9a4e8; border-bottom-color: #b9a4e8; pointer-events: none; }
.wbk:hover, .wbs:hover { background: #16252d; } .wbk.sel, .wbs.sel { outline: 2px solid var(--paper); outline-offset: 1px; z-index: 1; }
.wbk i, .wbk b { position: absolute; font: 700 10px/1.15 var(--f-ui); font-style: normal; text-shadow: 1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000; pointer-events: none; }
.wbk .wy { left: 2px; top: 1px; color: #e8d6a0; } .wbk .us { right: 2px; top: 1px; color: #9fd8f0; } .wbk .lv { right: 3px; bottom: 1px; color: #c8d4d8; font-size: 11px; }
.wbk .ch { right: 3px; top: 2px; font: 700 11px/1 var(--f-story); color: #f0e6c8; } .wbk .ch.lo { top: auto; bottom: 2px; }
.wbk .bn { left: 2px; bottom: 1px; padding: 0 3px; color: var(--ink); background: var(--accent); text-shadow: none; }
.wbk .wbdot { right: auto; left: 50%; top: -5px; transform: translateX(-50%); width: 9px; height: 9px; }
.wbs { width: 46px; height: 46px; border-width: 1px; } .wbs img { width: 32px; height: 32px; image-rendering: pixelated; } .wbs.empty { background: rgba(9, 14, 18, .5); border-color: #1b2830; }
.wbs kbd { position: absolute; left: 2px; top: 0; font: 700 10px/1.2 var(--f-ui); color: var(--muted); text-shadow: 0 1px 0 #000; }
.wbs.grab { transform: translateY(-5px); box-shadow: 0 5px 0 rgba(0, 0, 0, .5), 0 0 0 2px var(--accent); }
.wbbar { padding-top: 6px; border-top: 1px solid var(--line); min-height: 52px; }
.wbnone { font-size: 12.5px; color: #4f6470; }
/* 右欄的高度跟著左邊的格子走（內容放在絕對定位的 .in 裡），滑過不同格子面板不會跳 */
.wbmain { min-height: 318px; }
.wbinfo { position: relative; background: #0b1419; border: 1px solid var(--line); font-size: 13px; color: var(--paper); }
.wbinfo .in { position: absolute; inset: 0; padding: 10px 12px; overflow-y: auto; }
.wbih { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding-bottom: 8px; border-bottom: 1px solid #1f2d35; }
.wbih img, .wbiq { width: 48px; height: 48px; image-rendering: pixelated; }
.wbiq { display: grid; place-items: center; border: 2px dashed #8a74b8; background: #181430; font: 700 28px var(--f-story); color: #c9b4f4; box-sizing: border-box; } .wbiq.unk { border-color: #3a3350; color: #5a5078; background: #100e1a; }
.wbih b { display: block; font: 700 17px/1.3 var(--f-story); } .wbih small { color: var(--muted); font-size: 12px; }
.wbst { font-style: normal; font-size: 12px; padding: 1px 6px; border: 1px solid; white-space: nowrap; align-self: start; }
.wbst.have { color: var(--good); } .wbst.ready, .wbst.lvl { color: #e8d49a; } .wbst.now { color: var(--ink); background: var(--accent); border-color: var(--accent); } .wbst.far { color: #8a9aa0; } .wbst.hid, .wbst.unk { color: #b9a4e8; }
.wbid { margin: 8px 0; line-height: 1.55; } .wbid.pre { white-space: pre-line; font-size: 12.5px; }
.wbkv { display: grid; grid-template-columns: 3.6em minmax(0, 1fr); gap: 5px 8px; margin: 0; font-size: 12.5px; line-height: 1.45; }
.wbkv dt { color: var(--accent); } .wbkv dd { margin: 0; } .wbkv small { display: block; color: var(--muted); font-size: 11.5px; }
.wbkv .ok { color: var(--good); font-weight: 400; margin-left: 4px; } .wbkv .bad { color: #e8a090; } .wbkv .or { display: block; font-style: normal; color: var(--muted); font-size: 11px; }
.wbtog { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; width: 100%; padding: 7px 10px; background: #2a2414; border: 1px solid var(--accent); color: var(--accent); font: 700 14px var(--f-ui); }
.wbtog:hover { background: #3a3018; } .wbtog.off { background: #1c1a1e; border-color: #8a7a6a; color: var(--paper); }
.wbtog kbd { font: 11px var(--f-ui); color: var(--muted); border: 1px solid #3a4a52; padding: 0 4px; }
.wbihint { margin: 8px 0 0; font-size: 11.5px; color: #5f7480; }
.wbmsg { min-height: 1.5em; margin: 0; } .wbmsg .lg { display: inline-block; padding: 0 4px; margin-right: 2px; border: 1px solid; font-size: 11px; }
.wbmsg .lg.h { border-color: var(--accent); color: var(--accent); } .wbmsg .lg.r { border-color: #e8d49a; color: #e8d49a; animation: wbBreath 1.6s infinite; } .wbmsg .lg.f { border-color: #4f6470; color: #8a9aa0; } .wbmsg .lg.q { border: 1px dashed #8a74b8; color: #c9b4f4; }
.wbmsg .wbdot { position: relative; display: inline-block; right: auto; top: auto; margin: 0 2px 0 4px; }
#facban .fb.luck { border-color: #c79bff; color: #f0e2ff; background: linear-gradient(90deg, rgba(36, 18, 60, .95), rgba(64, 30, 96, .95), rgba(36, 18, 60, .95)); box-shadow: 0 0 14px rgba(199, 155, 255, .55); }
@media (prefers-reduced-motion: reduce) { .wbk.wb-ready, .wbmsg .lg.r { animation: none; border-color: var(--accent); } }
@media (max-width: 640px) { .wbw .cp { grid-template-columns: 1fr; } .wbgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wbmain { grid-template-columns: 1fr; } }
</style>`);
