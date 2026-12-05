/* 《山海錄》DEV-UI2-c 對話面板（SPEC-UI2 7.3、7.4）
 * 跟一個人說話時看到的面板：左上立繪、名字與身分、他說的話；右上你們的關係（交情、人情、仇、欠帳、地方怎麼稱呼你、他的上級；
 * 都是現有的數，只顯示）；下面是「你能做的事」照五組排開（SHL_PPL.acts，一份清單），不能做的反灰寫原因。
 * 建築裡：點立繪、「說話」、T 打開，蓋在建築主體上（建築面板新舊版都一樣）；門路上門時自己打開（gd-yes／gd-no 在「說話」組第一列）。
 *   「打點」（b2-open）不再切到事件畫面，打開這個面板（Q6 甲）；打點的項目點了呼叫同一個 run()，回的話寫在清單上方。
 * 街上：點有名字的人＝這個面板（取代 ui.js streetDialog，testid 照舊 street-dialog、btn-street-close）；孩子也走這個面板（清單只剩照顧類）。
 * UI2-f：舊對話框（?bp=0）與攤開模式（?bp=flat）拿掉了。面板開著是畫面狀態，不存檔。
 * 鍵盤：1–9 選第 n 項、Tab 移動、Esc 離開。
 * DEV-FOLK：畫面上每個人（街上的居民 'p<pid>'、早市的攤販也算）點了都開這一個面板（斜視角的點人小窗也改開它）；多一行外貌與性情、一段背包。
 * DEV-ART4-in2：背包改成圖示格（一列一格；錢袋用錢的圖示）：滑鼠移上去出物品說明與偷的提示，點一下＝偷那一列；不能偷的格子變暗、點了沒反應。
 */
'use strict';
window.SHL_TALK = (function () {
  const D = window.SHL_DATA, G = window.SHL, TM = window.SHL_TIME;
  const ON = true; // UI2-f：只剩這一個對話面板（on() 留著給立體場景的點人選單讀）
  const W = (k) => window[k] || null;
  const P = () => window.SHL_PPL, STR = () => D.PPL.STR;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  let cur = null; // 建築裡：{ bid, day, open }
  let msg = null; // 打點回的那句話：{ bid, text }

  const isBp = (S) => { const BP = W('SHL_BP'); return !!(BP && BP.on(D.BUILDINGS[S.townTab])); };
  function bldOpen(S) {
    if (!ON || !S || S.scene !== 'town' || !S.townTab || S.overlay) return false;
    const day = G.dayOf(S.t);
    if (cur && (cur.bid !== S.townTab || cur.day !== day)) { cur = null; msg = null; }
    const pv = S.guide && S.guide.pv; // 門路上門：新面板的標頭不再放 gd-yes／gd-no，面板自己打開
    if (!cur && pv && pv.bid === S.townTab && isBp(S)) cur = { bid: S.townTab, day, open: true };
    return !!(cur && cur.open);
  }
  if (TM) TM.on('bld.enter', () => { cur = null; msg = null; });

  // ---------- 畫 ----------
  function face(npc, size) {
    const IC = W('SHL_ICONS'), NX = W('SHL_NPC'), f = NX ? NX.faceId(npc) : npc, NP = D.NPCS[npc];
    return IC && IC.has(f) ? '<i class="px ic-' + f + '" style="width:' + size + 'px;height:' + size + 'px"></i>' : '<span class="gl nofc">' + esc(NP ? NP.name.slice(0, 1) : '人') + '</span>';
  }
  // 關係欄：只顯示現有的數，沒有的不顯示
  function side(S, who, p) {
    const N = W('SHL_NPC'), FV = W('SHL_FAVOR'), RS = D.REL_STR, St = STR(), rows = [];
    const row = (k, v, cls, tid) => rows.push('<div class="tkrel" data-testid="talk-rel-' + tid + '"><span>' + k + '</span><b class="' + (cls || '') + '">' + esc(v) + '</b></div>');
    if (p && N && N.rel && RS) {
      const r = N.rel(p), lv = ['none', 'nod', 'known', 'old'].indexOf(r.tier);
      row(St.fam, RS.tier[r.tier] + ' ' + r.fam + '　' + '▮'.repeat(lv + 1) + '▯'.repeat(3 - lv), 'jade', 'fam');
      row(St.qing, String(r.qing), r.qing < 0 ? 'red' : r.qing > 0 ? 'gold' : '', 'qing');
      row(St.chou, r.chouTier ? RS.chou[r.chouTier] + ' ' + r.chou : '—', r.chouTier ? 'red' : '', 'chou');
      const cr = N._rel && N._rel.X().credit[p.pid]; if (cr) row(St.debt, tx(RS.debt, cr), 'red', 'debt');
    }
    if (FV && D.FAVOR && D.FAVOR.PLACES[S.loc]) row(St.place, tx(St.you, { call: FV.callOf(S.loc) }), '', 'place');
    const s = p && p.seat && D.SEATS[p.seat], us = s && D.SEATS[s.up];
    if (us && N) { const L = N.label(s.up); row(St.up, us.title + (L && L.full ? '　' + L.full : ''), '', 'up'); }
    return rows.join('');
  }
  function itemHtml(x, i) {
    const cls = 'btn tki' + (x.gold ? ' gold' : '') + (x.off ? ' dis' : '');
    const at = x.run ? ' data-a="ppl" data-v="run:' + esc(x.k) + '"' : ' data-a="' + esc(x.a) + '"' + (x.v !== null && x.v !== undefined ? ' data-v="' + esc(x.v) + '"' : '') + (x.dact ? ' data-act="' + esc(x.dact) + '"' : '');
    const sub = x.off ? x.why : x.note;
    return '<button class="' + cls + '"' + (x.off ? ' disabled' : '') + at + ' data-testid="' + esc(x.tid) + '" data-grp="' + x.grp + '"' + (i < 9 ? ' data-n="' + (i + 1) + '"' : '') + (x.note ? ' title="' + esc(x.note) + '"' : '') + '>'
      + '<b>' + esc(x.label) + '</b>' + (sub ? '<small' + (x.off ? ' class="red"' : '') + '>' + esc(sub) + '</small>' : '') + '</button>';
  }
  // DEV-FOLK：背包一列一樣；DEV-ART4-in2：一列一格圖示（跟行囊同一種格子），滑鼠移上去出物品說明（js/ui.js 的說明框，kind bag），點一下＝偷那一列
  // （規則在 js/black.js steal，原因在 js/folk.js stealWhy）。說明框最下面寫成功率：搭過話（看得出性情）才乘性情，不然只寫基本的，不從數字洩漏性情。孩子的背包只看
  function folkHtml(S, fo) {
    const FO = W('SHL_TOWNSFOLK'), BK = W('SHL_BLACK'), UI = W('SHL_UI'), FS = D.FOLK.STR, rows = FO.bag(fo), why = fo.kid || !BK ? '' : FO.stealWhy(fo);
    const p = BK && !fo.kid ? Math.min(D.FOLK.P_CAP, BK.stealP(BK.drugOn() && BK.drugN() > 0) * (FO.known(fo) ? FO.pMul(fo) : 1)) : 0, say = fo.kid || !BK ? '' : UI.stealSay(p, why);
    let h = '<div class="tkrow" data-testid="talk-grp-bag"><span class="tkg">' + FS.bag + '</span><div class="tkits">' + lookHtml(fo);
    if (!rows.length) h += '<span class="tkbnone" data-testid="bag-none">' + FS.bagNone + '</span>';
    rows.forEach((r) => {
      const it = r.rk === 'purse' ? null : { k: r.k, n: r.n }; if (it && D.ITEMS[r.k].grade) it.q = D.ITEMS[r.k].grade;
      const can = !fo.kid && !why && !!BK;
      h += UI.iCell(it, r.n, 'data-tip="bag:' + esc(fo.key) + ':' + esc(r.rk) + '"' + (say ? ' data-tip2="' + esc(say) + '"' : '') + ' data-testid="bag-' + esc(r.rk) + '"' + (can ? ' data-a="black" data-v="folk:' + esc(fo.key) + ':' + esc(r.rk) + '"' : ''), !fo.kid && !can);
    });
    if (!fo.kid && !why && rows.length && BK && BK.drugN()) h += '<button class="btn tkst' + (BK.drugOn() ? ' gold' : '') + '" data-a="black" data-v="drug" data-testid="bag-drug">' + tx(BK.drugOn() ? FS.drugOn : FS.drugOff, { n: BK.drugN() }) + '</button>';
    if (why && rows.length) h += '<small class="tkbwhy red" data-testid="bag-why">' + esc(why) + '</small>';
    return h + '</div></div>';
  }
  // 外貌、性情（搭過話才寫）：背包那一欄的第一行
  function lookHtml(fo) { const FO = W('SHL_TOWNSFOLK'), FS = D.FOLK.STR; return '<span class="tkfolk" data-testid="folk-look"><span>' + FS.look + '</span>' + esc(fo.traits.join('、') || FS.none) + '<span>' + FS.temper + '</span><b data-testid="folk-temper">' + esc(FO.temperText(fo)) + '</b></span>'; }
  function panel(S, who, ctx, tid) {
    const CH = W('SHL_CHILD'), N = W('SHL_NPC'), FO = W('SHL_TOWNSFOLK'), isKid = !!(CH && who === CH.NPC), St = STR(), GN = D.PPL.GNAME;
    const fo = FO ? FO.who(who) : null; if (!isKid && !D.NPCS[who] && !fo) return '';
    const L = P().acts(who, ctx);
    const p = isKid ? CH.curKid() : fo && fo.p ? fo.p : N && N.holderOf ? N.holderOf(who) : null;
    let name = '', sub = '', foot = '';
    if (fo && !fo.npc && !fo.kid) name = '<b data-testid="folk-name">' + esc(FO.nameOf(fo)) + '</b>';   // 街上的居民：姓名與身分一行（js/folk.js nameOf）
    else if (isKid) { // 孩子的名牌、底下那行字照 child.js 的
      const t = document.createElement('template'); t.innerHTML = CH.dialogHtml(S, '');
      const nm = t.content.querySelector('[data-testid=kid-name]'), ft = t.content.querySelector('[data-testid=kid-foot]'), sb = t.content.querySelector('.sname .sub');
      name = '<b data-testid="kid-name">' + esc(nm ? nm.textContent : St.kid) + '</b>'; sub = sb ? esc(sb.textContent) : ''; foot = ft ? '<span class="tkkeys" data-testid="kid-foot">' + esc(ft.textContent) + '</span>' : '';
    } else {
      const NL = N && N.label(who), NP = D.NPCS[who];
      name = '<b>' + esc(NL ? NL.role : NP.name) + '</b>';
      sub = esc(NL ? NL.full || NP.title || '' : NP.title || '');
      if (ctx.bid && D.BUILDINGS[ctx.bid]) sub = esc(D.BUILDINGS[ctx.bid].name) + '・' + sub;
      if (p && N.ageOf) sub += '</span><span class="tkage">' + tx(St.age, { n: N.ageOf(p) }); // 年紀另一格（.sub 照舊只有全名或稱號）
    }
    const sayT = ctx.bid ? S.say && S.say.text : S.say && S.say.npc === who && S.say.text;
    const fid = fo && !fo.npc && !fo.kid && N ? N.faceId(fo.p) : null, IC = W('SHL_ICONS');   // 居民：照他的記錄挑既有的人像（js/npc.js faceId）
    const ico = isKid ? (IC && IC.has('fig_child') ? '<i class="px ic-fig_child" style="width:112px;height:112px"></i>' : '<span class="gl nofc">孩</span>') : fid ? (IC && IC.has(fid) ? '<i class="px ic-' + fid + '" style="width:112px;height:112px"></i>' : '<span class="gl nofc">' + esc(fo.p.sur.slice(0, 1)) + '</span>') : face(who, 112);
    let h = '<div class="sdlg tkp' + (ctx.bid ? ' inbld' : '') + '" data-testid="' + tid + '" data-who="' + esc(who) + '"' + (isKid ? ' data-kid="' + (p ? p.pid : '') + '"' : '') + '>';
    h += '<div class="tkhead"><div class="sface tkface">' + ico + '</div><div class="sname tkname">' + name + '<span class="sub">' + sub + '</span></div>';
    h += '<div class="stext tksay" data-testid="say">' + esc(sayT || '……') + '</div>';
    h += '<div class="tkside" data-testid="talk-side">' + side(S, who, p) + '</div></div>';
    h += '<div class="tkbody' + (fo ? ' hasbag' : '') + '">';
    const m = msg && ctx.bid && msg.bid === ctx.bid ? msg.text : '';
    if (m) h += '<p class="tkmsg" data-testid="talk-msg">' + esc(m) + '</p>';
    if (fo) h += folkHtml(S, fo);   // 街上：背包在右邊一欄（面板不加高）；建築裡：在最上面一列
    h += '<div class="tkmain">';
    let i = 0;
    D.PPL.GRP.concat(L.some((x) => !D.PPL.GRP.includes(x.grp)) ? ['_'] : []).forEach((g) => {
      const its = L.filter((x) => (g === '_' ? !D.PPL.GRP.includes(x.grp) : x.grp === g)); if (!its.length) return;
      h += '<div class="tkrow" data-testid="talk-grp-' + g + '"><span class="tkg">' + esc(GN[g] || GN[D.PPL.OTHER]) + '</span><div class="tkits">' + its.map((x) => itemHtml(x, i++)).join('') + '</div></div>';
    });
    if (!L.length) h += '<p class="bpnone">' + St.none + '</p>';
    h += '</div></div>';
    h += '<div class="tkfoot2">' + (foot || '<span class="tkkeys">' + St.keys + '</span>') + (ctx.bid ? '<button class="btn" data-a="ppl" data-v="close" data-testid="talk-close">' : '<button class="btn" data-a="streetClose" data-testid="btn-street-close">') + St.leave + '<small>' + St.leaveKey + '</small></button></div>';
    return h + '</div>';
  }
  function bldHtml(S) { if (!bldOpen(S)) return ''; return panel(S, G.bld().npc, { where: 'bld', bid: S.townTab }, 'talk-panel'); }
  function streetHtml(S) { return panel(S, S.street, { where: 'street' }, 'street-dialog'); }
  // UI2-f：街上的面板蓋住點的那個人（他站在下半條街）時，整塊挪到他頭頂上方（排版後量，平面圖與地方場景的站位都算得到）；上面放不下（會蓋到右上角那兩排鈕）就留在原處
  function after(root) {
    const d = root && root.querySelector('.sdlg.tkp:not(.inbld)'), f = d && root.querySelector('[data-testid="npc-' + d.getAttribute('data-who') + '"], .walker[data-who="' + d.getAttribute('data-who') + '"]'), pl = d && d.offsetParent;
    if (!f || !pl) return;
    const a = d.getBoundingClientRect(), b = f.getBoundingClientRect(), P = pl.getBoundingClientRect(), top = Math.floor(b.top - P.top - 6 - a.height);
    if (a.top >= b.bottom || a.bottom <= b.top || top < 64) return;
    d.classList.add('up'); d.style.top = top + 'px';
  }

  // ---------- 動作 ----------
  function focus(sel) { const f = () => { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }; f(); setTimeout(f, 0); } // 重畫是同步的；按鍵觸發時那一下的預設動作之後再補一次
  function open(first) {
    const S = G.state; if (!ON || !S || !S.townTab) return false;
    cur = { bid: S.townTab, day: G.dayOf(S.t), open: true }; G._k.emit();
    focus('.tkp ' + (first || '.tki') + ':not([disabled])');
    return true;
  }
  function act(v) {
    const S = G.state; if (!S) return;
    const [a, b] = String(v).split(/:(.*)/);
    if (a === 'close') { if (cur) cur.open = false; msg = null; return G._k.emit(); }
    if (a === 'open') return open();
    if (a === 'run' && S.townTab) {
      const B = G.bld(), x = P().acts(B.npc, { where: 'bld', bid: S.townTab }).find((o) => o.k === b && o.run);
      if (!x || x.off) return;
      const bid = S.townTab, r = x.run(); msg = { bid, text: r || '好。' }; G._k.commit();
    }
  }
  // 「說話」「立繪」（data-a=talk）先把面板打開，再照舊閒談；面板裡切到買賣子頁時先收起面板
  document.addEventListener('click', (ev) => {
    const S = G.state; if (!ON || !S || S.scene !== 'town' || !S.townTab || !ev.target.closest) return;
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    const a = el.getAttribute('data-a');
    if (a === 'talk') { if (!cur || !cur.open || cur.bid !== S.townTab) msg = null; cur = { bid: S.townTab, day: G.dayOf(S.t), open: true }; }
    else if (a === 'bp' && el.closest('.tkp') && cur) cur.open = false;
  }, true);
  // 「打點」：打開這個面板、焦點停在打點的第一項
  const N0 = W('SHL_NPC');
  if (N0 && N0.relAct) { const base = N0.relAct; N0.relAct = (v) => (v === 'b2:open' && G.state && G.state.townTab ? open('[data-testid^="ev-b2:"]') : base(v)); }
  document.addEventListener('keydown', (ev) => {
    const S = G.state; if (!ON || !S || S.scene !== 'town' || S.overlay || S.combat || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const box = document.querySelector('.tkp'); if (!box) return;
    if (ev.target && ev.target.closest && ev.target.closest('input,textarea,select')) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); if (S.townTab) act('close'); else G.streetClose(); return; }
    if (/^[1-9]$/.test(ev.key)) { ev.preventDefault(); ev.stopImmediatePropagation(); const b = box.querySelectorAll('.tki')[+ev.key - 1]; if (b && !b.disabled) b.click(); }
  }, true);

  return { on: () => ON, bldOpen, bldHtml, streetHtml, after, act, open, state: () => ({ open: !!(G.state && bldOpen(G.state)), msg: msg && msg.text }) };
})();
