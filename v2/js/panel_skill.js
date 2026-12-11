'use strict';
/* V2-WB 熟練頁（SPEC-V2-SKILL 6.1–6.4）：角色面板熟練分頁的小卡總覽、單項的頁（主動・被動・隱藏三列圖示格、技能列排序）、
 * 熟練到書／師門檻的提醒、「眼下」一條「有本事學得到」、奇遇領悟的橫幅顏色、說明頁「本事」。
 * V2-XC 打磨：單項的頁改成兩欄（左格子、右邊固定的說明欄，不再浮出說明卡）；沒摸到的隱藏也佔一格問號；技能列那一排 Del 拿下。
 * 第 31 批 PD：單項的頁改成「熟練樹」（左欄全部熟練、中間樹、右欄說明），不再分主動・被動・隱藏三列。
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
    + `<em class="wbn">會 ${got}／${L.length}</em><small>${nx ? `${nx.lv} 級學〈${esc(nx.n)}〉` : '　'}</small>${dot ? '<i class="wbdot"></i>' : ''}</button>`;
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
function wbOpen(pn, prof) { pn.sp = prof; pn.wbSel = prof; if (PROF[prof]) pn.tab = PROF[prof].grp; pn.wbK = null; pn.wbGrab = false; pn.wbMsg = ''; renderPanel(); }

/* ---------- 單項的頁：左邊格子、右邊固定的說明欄 ---------- */
// 右欄：每一格一段說明（WB_INFO[data-wbi]）；滑鼠移上去換成那一格，移開回到選中的那一格（沒選＝這一項的總覽）
let WB_INFO = [];
const wbSt = (D) => { const st = skState(D.id); return D.hid && st !== 'have' ? (st === 'unknown' ? 'unk' : 'hid') : st; };
const WB_STN = { have: '會了', ready: '門檻到了', now: '現在學得到', far: '還差', hid: '聽過傳聞', unk: '還沒摸到' };
// 「境」的本事在哪裡用（不上技能列）：照熟練分，沒列的寫通稱
const WB_CTX = { jian: '東西的說明卡上（店裡、攤上、地上、背包裡）', yi: '買賣的畫面裡，選一件貨', tan: '跟人閒聊的時候', shuo: '被差役攔下、被人堵在路上的時候' };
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
  if (w !== 'have' && (D.way === 'book' || D.way === 'teach')) kv.push(['要', [wbBooks(D).length && '要讀到書', (D.teach || []).length && '要有人教'].filter(Boolean).join('，或') || '要有人教']);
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
// 同一頁同一張圖出現兩次以上、或沒給圖（用預設圖樣）的：名字第一個字當角標，節點不會全長一樣
let WB_DUP = {};
/* ---------- 第 31 批 PD：熟練樹 ----------
 * 一門熟練一棵樹：主幹從左（0）到右（100），節點掛在它的門檻上；圓的是招式（主動）、方的是被動；
 * 會了亮、還沒到灰、要讀書／要人教的右下角有書／人的小圖示；隱藏的沒摸到前是「？」（不寫名字）。主幹填到目前等級，游標標著等級。
 * 節點太近就往上下錯開（排 lane：0 上、1 下、2 上上、3 下下…）；高度取全部熟練裡最多的 lane，換熟練時面板不跳。 */
const WB_GAP = 9;   // 同一條 lane 上兩個節點至少差幾級（1024 寬時一級約 5 像素，節點 42）
function wbLanes(prof) {
  const last = [], out = {};
  for (const D of skOf(prof)) { let l = last.findIndex(v => D.lv - v >= WB_GAP); if (l < 0) l = last.length; last[l] = D.lv; out[D.id] = l; }
  return out;
}
const WB_LY = (l, T) => T + (l % 2 ? 1 : -1) * (42 + Math.floor(l / 2) * 50);   // lane 的中心 y
function wbNodeHTML(pn, D, l, T) {
  const st = skState(D.id), w = wbSt(D), hid = w === 'unk' || w === 'hid', key = 'sk:' + D.id, bk = st === 'have' && skBarKey(D), on = bk ? (P.bar || []).indexOf(bk) : -1;
  const cls = (hid ? 'wb-hid' + (w === 'unk' ? ' unk' : '') : 'wb-' + st) + (D.kind === 'act' ? '' : ' pas') + (D.hid && !hid ? ' hd' : '') + (pn.wbK === key ? ' sel' : '');
  const y = WB_LY(l, T), way = hid || st === 'have' ? [] : [wbBooks(D).length && 'book', (D.teach || []).length && 'man'].filter(Boolean);
  return `<i class="wbcn${st === 'have' ? ' on' : ''}" style="left:${D.lv}%;top:${Math.min(y, T)}px;height:${Math.abs(y - T)}px"></i>`
    + `<button class="wbk ${cls}" type="button" style="left:${D.lv}%;top:${y}px" data-act="wbk" data-arg="${D.id}" data-lv="${D.lv}" data-wbi="${WB_INFO.push(wbInfoSk(D)) - 1}"${bk ? ` draggable="true" data-wbd="${key}"` : ''} aria-label="${hid ? '？？？' : esc(D.n)}">`
    + (hid ? '<span class="q">？</span>' : `<img src="${wbSkIco(D)}" alt="">`)
    + (way.length ? `<span class="wyi">${way.map(k => `<img class="w-${k}" src="${statIcon(k)}" alt="${k === 'book' ? '要讀書' : '要人教'}">`).join('')}</span>` : '')
    + (!hid && (!wbOwnIco(D) || WB_DUP[wbSkIco(D)] > 1) && st !== 'far' ? `<i class="ch">${esc((D.n || '')[0] || '')}</i>` : '')
    + (on >= 0 ? `<b class="bn">${on + 1}</b>` : '') + (!hid && wbCanNow(D) ? '<i class="wbdot"></i>' : '') + '</button>';
}
const WB_TICKS = [[0, '生手'], [10, '入門'], [25, '熟手'], [50, '好手'], [75, '行家'], [100, '宗師']];
function wbTreeHTML(pn) {
  const L = skOf(pn.sp), lanes = wbLanes(pn.sp), s = P.prof[pn.sp] || { lv: 0, xp: 0 };
  const nl = Math.max(2, ...SHL_DATA.PROFS.map(p => Math.max(0, ...Object.values(wbLanes(p.id))) + 1));
  const up = Math.ceil(nl / 2), dn = Math.floor(nl / 2), T = 67 + (up - 1) * 50, H = T + 42 + (dn - 1) * 50 + 25;
  const ticks = Array.from({ length: 21 }, (_, i) => `<i class="tk${i % 5 ? '' : ' big'}" style="left:${i * 5}%"></i>`).join('');
  const nodes = L.map(D => wbNodeHTML(pn, D, lanes[D.id], T)).join('');
  const nx = s.lv < 100 ? s.xp / profNeed(s.lv) : 0;
  return `<div class="wbtree" style="height:${H}px" data-lanes="${nl}"><div class="wbtk" style="top:${T - 4}px"><b style="width:${s.lv}%"></b>${ticks}</div>`
    + `<div class="wbcur" style="left:${s.lv}%;top:${T - 12}px" title="${profRank(s.lv)} ${s.lv}"><i style="--x:${nx}"></i><b>${s.lv}</b></div>${nodes}</div>`
    + `<div class="wbaxis">${WB_TICKS.map(([v, n]) => `<span style="left:${v}%"${s.lv >= v ? ' class="on"' : ''}><b>${v}</b>${n}</span>`).join('')}</div>`;
}
// 左欄：全部熟練依大類分組，一項一顆圖示（右下等級、金點＝有本事現在學得到）
function wbSideHTML(pn) {
  return WB_TABS().map(g => `<div class="wbsg"><h5>${g.name}</h5><div class="wbsl">${wbProfsOf(g.id).map(p => { const s = P.prof[p.id] || { lv: 0, xp: 0 };
    return `<button class="wbpf${p.id === pn.sp ? ' on' : ''}${!s.lv && !s.xp ? ' z' : ''}" type="button" data-act="wbopen" data-arg="${p.id}" data-wbp="${p.id}"${chTip(`<b>${p.name}</b>　${profRank(s.lv)} ${s.lv}\n會了 ${wbGot(p.id)}／${skOf(p.id).length} 門`)}><img src="${wbProfIco(p.id)}" alt="${p.name}"><b>${s.lv}</b>${wbProfReady(p.id) ? '<i class="wbdot"></i>' : ''}</button>`; }).join('')}</div></div>`).join('');
}
// 鍵盤：節點一排（照門檻由左到右）、技能列一排
const wbRows = (pn) => [skOf(pn.sp).map(D => 'sk:' + D.id), Array.from({ length: BAR_N }, (_, i) => 'bar:' + i)];
function wbPageView(pn) {
  WB_INFO = []; WB_DUP = {}; for (const D of skOf(pn.sp)) WB_DUP[wbSkIco(D)] = (WB_DUP[wbSkIco(D)] || 0) + 1;
  const p = PROF[pn.sp], s = P.prof[pn.sp] || { lv: 0, xp: 0 }, sl = barSlots();
  const slots = Array.from({ length: BAR_N }, (_, i) => {
    const v = sl[i] && slotView(sl[i]), k = 'bar:' + i;
    return `<button class="wbs${pn.wbK === k ? ' sel' : ''}${pn.wbK === k && pn.wbGrab ? ' grab' : ''}${v ? '' : ' empty'}" type="button" data-act="wbs" data-arg="${i}" data-wbs="${i}" data-wbi="${WB_INFO.push(wbInfoBar(i)) - 1}"${v ? ` draggable="true" data-wbd="${k}"` : ''}>${v ? `<img src="${v.url}" alt="">` : ''}<kbd>${i + 1}</kbd></button>`;
  }).join('');
  const k = pn.wbK, cur = !k ? wbInfoOver(pn) : k.startsWith('bar:') ? wbInfoBar(+k.slice(4)) : SKT[k.slice(3)] ? wbInfoSk(SKT[k.slice(3)]) : wbInfoOver(pn), def = WB_INFO.push(cur) - 1;
  const bk = `<img class="lgi" src="${statIcon('book')}" alt="">`, mn = `<img class="lgi" src="${statIcon('man')}" alt="">`;
  const body = `<div class="wbpg"><div class="wbhd"><button class="wbback" type="button" data-act="wbback" title="回總覽（Esc）">‹ ${wbGrpN(p.grp)}</button>`
    + `<img class="wbpi" src="${wbProfIco(pn.sp)}" alt=""><div class="wbt"><b>${p.name}</b><span>${profRank(s.lv)} <em>${s.lv}</em></span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}<span class="wbn">${s.lv >= 100 ? '練滿了' : `再升一級 ${Math.floor(s.xp)}／${Math.ceil(profNeed(s.lv))}`}・會了 ${wbGot(pn.sp)}／${skOf(pn.sp).length} 門</span></div></div>`
    + `<div class="wbmain"><div class="wbside">${wbSideHTML(pn)}</div><div class="wbl">${wbTreeHTML(pn)}<div class="wbrow wbbar"><h4>技能列</h4><div class="wbcells">${slots}</div></div></div>`
    + `<div class="wbinfo"><div class="in" data-def="${def}" data-cur="${def}">${cur}</div></div></div>`
    + `<p class="note wbmsg">${pn.wbMsg ? esc(pn.wbMsg) : `<span class="lg c"></span>招式 <span class="lg s"></span>被動　<span class="lg h">亮</span>會了 <span class="lg f">灰</span>還沒到 <span class="lg q">？</span>隱藏　${bk}要讀書 ${mn}要人教 <i class="wbdot"></i>現在學得到`}</p></div>`;
  return { title: `本事<small>${wbGrpN(p.grp)}・${p.name}</small>`, cls: 'wide wbw wbtr', body };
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
  if (c === 'Tab') { const A = SHL_DATA.PROFS, i0 = A.findIndex(x => x.id === pn.sp); wbOpen(pn, A[(i0 + 1) % A.length].id); return true; }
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
    ['熟練樹', '按 C，熟練分頁一項一張小卡，點了（或方向鍵選、Enter）進那一項的樹。左欄是全部熟練，點哪一項換哪一棵；Tab 換下一項。滑鼠移上（或方向鍵選到）節點，右欄寫效果、怎麼學、還差幾級'],
    ['樹怎麼看', '主幹從 0 到 100，游標是你現在的等級；節點掛在它的門檻上。圓的是招式、方的是被動；金框會了、亮框門檻到了、灰的還沒到；右下有書＝要讀到書、有人＝要有人教；？是隱藏本事（亮的是聽過傳聞）；金點＝現在就學得到'],
    ['技能列', '學會主動本事有空格就自動放上。熟練樹上選已會的招式按 Enter（或右欄的按鈕）＝放上／拿下；下面那排技能列拖曳，或選一格按 Enter 拿起、左右鍵移動、Del 拿下']])]);
  return p;
}; }

/* ---------- 樣式（V2-WB：熟練總覽、熟練頁、奇遇橫幅；集中在這一塊） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style id="wb-css">
/* V2-WB 熟練頁 */
.panel.wide.wbw { width: min(900px, 100%); }
.wbw .cp { grid-template-columns: 300px minmax(0, 1fr); }
.wbgh { display: flex; align-items: baseline; gap: 10px; margin: 0 0 6px; padding-bottom: 4px; border-bottom: 1px solid var(--line); }
.wbgh b { font: 700 16px var(--f-story); color: var(--accent); letter-spacing: .15em; } .wbgh span { font-size: 12px; color: var(--muted); }
.wbgh .rd { margin-left: auto; color: var(--accent); display: inline-flex; align-items: center; gap: 5px; } .wbgh .rd .wbdot { position: static; }
.wbgrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.wbc { position: relative; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; grid-template-rows: auto auto auto; gap: 2px 6px; align-items: center; padding: 5px 7px 4px; text-align: left; background: #0f1a20; border: 1px solid #2a3d47; color: var(--paper); font: 13px var(--f-ui); }
.wbc img { grid-row: 1 / 4; width: 34px; height: 34px; image-rendering: pixelated; }
.wbc b { font: 700 14px var(--f-story); white-space: nowrap; } .wbc .v { font-size: 12px; color: var(--accent); font-variant-numeric: tabular-nums; white-space: nowrap; margin-right: 8px; }
.wbc .pb { grid-column: 2; } .wbc .wbn { grid-column: 3; } .wbc small { grid-column: 2 / 4; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
/* 第 31 批 PD 熟練樹：左欄熟練清單、中間樹（主幹、節點、游標、刻度）、右欄說明 */
.panel.wide.wbw.wbtr { width: min(1120px, 100%); }
.wbtr .wbmain { grid-template-columns: 156px minmax(0, 1fr) 250px; gap: 12px; min-height: 0; }
.wbside { display: grid; gap: 6px; align-content: start; }
.wbsg h5 { margin: 0 0 3px; font: 700 12px var(--f-ui); color: var(--muted); letter-spacing: .1em; }
.wbsl { display: grid; grid-template-columns: repeat(4, 34px); gap: 4px; }
.wbpf { position: relative; width: 34px; height: 34px; padding: 0; background: none; border: 1px solid transparent; }
.wbpf img { width: 32px; height: 32px; image-rendering: pixelated; display: block; } .wbpf.z img { opacity: .45; }
.wbpf > b { position: absolute; right: 0; bottom: -1px; font: 700 10px/1.1 var(--f-ui); color: #f0e6c8; text-shadow: 1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000; }
.wbpf:hover { border-color: var(--accent); } .wbpf.on { border-color: var(--paper); box-shadow: 0 0 0 1px var(--accent); background: #1c2c35; }
.wbpf .wbdot { right: -2px; top: -2px; width: 7px; height: 7px; }
.wbtree { position: relative; margin: 0 24px; }
.wbtk { position: absolute; left: 0; right: 0; height: 8px; background: #0a1014; box-shadow: inset 0 0 0 1px #2a3d47; }
.wbtk > b { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(90deg, #8a6420, var(--accent)); }
.wbtk .tk { position: absolute; top: 8px; width: 1px; height: 3px; background: #3a4f5a; } .wbtk .tk.big { height: 6px; background: #6b7f8a; }
.wbcur { position: absolute; z-index: 2; transform: translateX(-50%); width: 4px; height: 24px; background: var(--paper); box-shadow: 0 0 6px var(--accent); pointer-events: none; }
.wbcur b { position: absolute; left: 50%; top: 24px; transform: translateX(-50%); padding: 0 3px; font: 700 11px/14px var(--f-ui); color: var(--ink); background: var(--accent); }
.wbcur i { position: absolute; left: 4px; top: 8px; width: calc(var(--x) * 6px); height: 8px; background: rgba(242, 180, 65, .45); }
.wbcn { position: absolute; width: 2px; margin-left: -1px; background: #2a3d47; } .wbcn.on { background: #8a6420; }
.wbtree .wbk { position: absolute; width: 42px; height: 42px; transform: translate(-50%, -50%); border-radius: 50%; z-index: 1; }
.wbtree .wbk.pas { border-radius: 3px; } .wbtree .wbk img { width: 32px; height: 32px; } .wbtree .wbk .q { font-size: 22px; }
.wbtree .wbk.sel { z-index: 3; }
.wbk .wyi { position: absolute; right: -7px; bottom: -6px; display: flex; gap: 1px; pointer-events: none; } .wbk .wyi img { width: 16px; height: 16px; image-rendering: pixelated; }
.wbtree .wbk .bn { left: -4px; bottom: -4px; } .wbtree .wbk .ch { right: -3px; top: -3px; }
.wbaxis { position: relative; height: 26px; margin: 0 24px; border-top: 1px dashed #24333b; }
.wbaxis span { position: absolute; top: 2px; transform: translateX(-50%); font: 11px/1.15 var(--f-ui); color: #5f7480; text-align: center; white-space: nowrap; }
.wbaxis span b { display: block; font-weight: 700; } .wbaxis span.on { color: #c8b070; }
.wbtr .wbinfo { min-height: 330px; } .wbtr .wbl { align-content: space-evenly; }
.wbmsg .lg.c, .wbmsg .lg.s { width: 11px; height: 11px; padding: 0; vertical-align: -1px; border-color: var(--accent); } .wbmsg .lg.c { border-radius: 50%; }
.wbmsg .lgi { width: 16px; height: 16px; image-rendering: pixelated; vertical-align: -3px; }
@media (prefers-reduced-motion: reduce) { .wbk.wb-ready, .wbmsg .lg.r { animation: none; border-color: var(--accent); } }
@media (max-width: 640px) { .wbw .cp { grid-template-columns: 1fr; } .wbgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wbmain { grid-template-columns: 1fr; } }
</style>`);
