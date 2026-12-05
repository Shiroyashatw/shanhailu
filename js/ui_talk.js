/* 《山海錄》UI-D（UIU-37，docs/ui-d/SPEC-UI-D.md）點人＝圖示環；取代 DEV-UI2-c 的大對話面板。
 * 第一層：對話｜交易｜（服務）｜查看 ‖ 下手（最右、隔開、雙框）。交情塊在環上方：頭像＋名字＋5 格，細節（交情、人情、仇、地方、上級）在 hover。
 * 對話第二層：閒聊｜打聽｜打點｜返回。打聽＝玩家泡泡「最近可有什麼消息？」＋NPC 泡泡「{place}／{news}」（▼ 翻頁），同時寫一行日誌。
 * 下手第二層（UI-D v1.1 H4，乙）：藥｜攻擊｜搶劫｜偷｜返回。夜裡（G.isNight）同一鈕換字：藥→下藥、攻擊→殺；搶劫、偷不換字；環下加「夜」標記。
 *   機制不變：攻擊／殺＝hand.js 動手（沒有就接夜裡上門的「下手」）、搶劫＝威嚇（沒有就接夜裡上門的「搶櫃」）、藥／下藥＝蒙汗藥開關（夜裡上門有「迷昏帶走」就接它）。
 * 偷（方案甲）：先挑對方身上一格，再出確認條「偷 {item}？／被發現會盤查／偷／算了」，預設停在「算了」；Enter＝偷、Esc＝算了。hover 不寫成功率。
 *   貨架、暗處「偷東西」清單點一格也走同一個確認條（攔 data-a="black" data-v="steal:*|folk:*" 的點擊）。
 * 每一項最後按的就是原本那顆鈕（SHL_PPL.acts 的 a／v／testid，或打點的 run()）；規則一條不改。
 * 建築裡：掌櫃在，首頁就是這個環（服務＝建築的入口，js/ui_bp.js cards）；斜視角屋裡自己走時，點掌櫃才開。
 * 每一層 Esc／右鍵退一層；1–9 選第 n 個。環、確認條是畫面狀態，不存檔。 */
'use strict';
window.SHL_TALK = (function () {
  const D = window.SHL_DATA, G = window.SHL;
  const W = (k) => window[k] || null, P = () => window.SHL_PPL;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  // 字串（docs/ui-d/STRINGS-UI-D.csv：U3、U5、U6、U7、U8、U21c–d、U26a–f）
  const T = {
    talk: '對話', trade: '交易', svc: '服務', look: '查看', hand: '下手',
    chat: '閒聊', ask: '打聽', tip: '打點', back: '返回', more: '下頁',
    drug: '藥', dose: '下藥', atk: '攻擊', kill: '殺', rob: '搶劫', steal: '偷', night: '夜',
    askQ: '最近可有什麼消息？', askNone: '沒聽說什麼', paused: '已暫停',
    confDesc: '被發現會盤查', cancel: '算了', confTitle: '{verb} {item}？',
    noBag: '他身上沒有能偷的', noDrug: '沒有蒙汗藥', drugOn: '下藥：開', drugOff: '下藥：關', noHand: '不能對他下手',
    tipName: { 'gift:small': '小禮', 'gift:big': '大禮', expose: '告發', crow: '買把柄', rec: '推薦', 'exam:me': '自薦', 'exam:join': '推薦', 'exam:speak': '遊說', 'exam:gift': '送禮', 'exam:canvass': '拉票' },
  };
  // 圖示（照 docs/ui-d/figs/d1、d6 草稿的線稿；28px、描邊用目前字色）
  const IC = {
    talk: '<path d="M4 6h24v16H14l-6 6v-6H4z"/>', trade: '<path d="M5 11h21M21 6l5 5-5 5M27 21H6M11 16l-5 5 5 5"/>',
    svc: '<path d="M6 20h20"/><path d="M8 20a8 8 0 0 1 16 0"/><path d="M16 10v2"/>', look: '<path d="M2 16C8 6 24 6 30 16 24 26 8 26 2 16z"/><circle cx="16" cy="16" r="4"/>',
    hand: '<rect x="8" y="14" width="16" height="12" rx="3"/><path d="M10 14V7M15 14V5M20 14V7M25 18V11"/>', chat: '<path d="M5 7h22v14H14l-6 5v-5H5z"/>',
    ask: '<path d="M10 22c0-12 14-14 14-4 0 4-5 4-5 8 0 3-5 3-6 0"/>', tip: '<circle cx="16" cy="16" r="11"/><path d="M16 9v14M12 12h8M12 20h8"/>',
    back: '<path d="M14 8 6 16l8 8"/><path d="M6 16h20"/>', drug: '<rect x="6" y="6" width="20" height="20" rx="3"/><path d="M6 20l7-7 5 5 3-3 5 5"/>',
    atk: '<path d="M5 27 25 7M20 7h5v5M27 27 7 7M7 12V7h5"/>', rob: '<circle cx="22" cy="16" r="6"/><path d="M3 16h12M10 11l5 5-5 5"/>',
    steal: '<path d="M10 13h12l3 14H7z"/><path d="M13 13c0-5 6-5 6 0"/>', dot: '<circle cx="16" cy="16" r="5"/>',
  };
  const svg = (k) => '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.dot) + '</svg>';

  let R = null;   // { who, ctx, lv, pg }：開著的環；lv＝null（第一層）｜talk｜tip｜trade｜svc｜look｜hand｜steal
  let cur = null; // 建築裡：{ bid, day, open }
  let bub = null; // 玩家↔NPC 的泡泡：{ who, q, lines, pg }

  // ---------- 這個人是誰 ----------
  const CH = () => W('SHL_CHILD'), FO = () => W('SHL_TOWNSFOLK'), N = () => W('SHL_NPC');
  const isKid = (who) => !!(CH() && who === CH().NPC);
  function nameRole(who) {
    if (isKid(who)) { const p = CH().curKid(); return { name: p ? CH().nameOf(p) : '孩子', role: '' }; } // 見過面換成稱呼（SPEC-CHILD 3.3）
    const fo = FO() && FO().who(who), NP = D.NPCS[who], L = N() && NP ? N().label(who) : null;
    if (fo && !fo.npc) return { name: FO().nameOf(fo), role: '' };
    return { name: (L && L.full) || (NP ? NP.name : '人'), role: (L && L.role) || (NP && NP.title) || '' };
  }
  function person(who) {
    const fo = FO() && FO().who(who);
    if (isKid(who)) return CH().curKid();
    if (fo && fo.p) return fo.p;
    return N() && N().holderOf ? N().holderOf(who) : null;
  }
  function faceHtml(who, sz) {
    const IC2 = W('SHL_ICONS'), NX = N(), p = person(who), fo = FO() && FO().who(who);
    const f = isKid(who) ? 'fig_child' : fo && !fo.npc && NX && p ? NX.faceId(p) : NX ? NX.faceId(who) : who;
    return IC2 && IC2.has(f) ? '<i class="px ic-' + f + '" style="width:' + sz + 'px;height:' + sz + 'px"></i>' : '<span class="gl nofc">' + esc(nameRole(who).name.slice(0, 1)) + '</span>';
  }
  // 交情 5 格：門檻照 npcb 的 TIERS（點頭 5、熟識 15、老交情 30），第 5 格＝兩倍老交情
  function famCells(p) { const NX = N(); if (!p || !NX || !NX.rel) return 0; const f = NX.rel(p).fam; return [1, 5, 15, 30, 60].filter((t) => f >= t).length; }
  // 交情塊的 hover：交情、人情、仇、欠帳、地方怎麼稱呼你、上級、外貌與性情（現有的數，只顯示）
  function famTip(S, who, p) {
    const NX = N(), FV = W('SHL_FAVOR'), RS = D.REL_STR, St = D.PPL.STR, out = [], fo = FO() && FO().who(who);
    if (p && NX && NX.rel && RS) {
      const r = NX.rel(p); out.push(St.fam + ' ' + RS.tier[r.tier] + ' ' + r.fam, St.qing + ' ' + r.qing, St.chou + ' ' + (r.chouTier ? RS.chou[r.chouTier] + ' ' + r.chou : '—'));
      const cr = NX._rel && NX._rel.X().credit[p.pid]; if (cr) out.push(St.debt + ' ' + tx(RS.debt, cr));
      if (NX.ageOf) out.push(tx(St.age, { n: NX.ageOf(p) }));
    }
    if (FV && D.FAVOR && D.FAVOR.PLACES[S.loc]) out.push(St.place + ' ' + tx(St.you, { call: FV.callOf(S.loc) }));
    const s = p && p.seat && D.SEATS[p.seat], us = s && D.SEATS[s.up]; if (us) out.push(St.up + ' ' + us.title);
    if (fo && FO().temperText) out.push(D.FOLK.STR.look + (fo.traits.join('、') || D.FOLK.STR.none) + '・' + D.FOLK.STR.temper + FO().temperText(fo));
    return out.join('\n');
  }

  // ---------- 這個人能做的事（SHL_PPL.acts）分到環上 ----------
  const night = (x) => /^ev-b2:night:/.test(x.tid);
  function sort(S, who, ctx) {
    const L = P().acts(who, ctx), g = (k) => L.filter((x) => x.grp === k && !night(x));
    const talkL = g('talk'), chat = talkL.find((x) => /^(btn-talk|folk-talk|kid-talk)$/.test(x.tid)) || null;
    return {
      chat, ask: g('ask'),
      tip: talkL.filter((x) => x !== chat).concat(g('favor')),
      trade: g('trade'),
      hand: g('hand').filter((x) => x.tid === 'hand-act')[0] || null,
      night: L.filter(night),
    };
  }
  const BPX = () => W('SHL_BP');
  function svcList(S, ctx) { const BP = BPX(); return ctx.bid && BP ? BP.cards(S, D.BUILDINGS[ctx.bid]).filter((c) => c.k !== 'shop' && !(c.k === 'hear' && D.BUILDINGS[ctx.bid].type !== 'crow')) : []; }
  const shopCard = (S, ctx) => { const BP = BPX(); return ctx.bid && BP ? BP.cards(S, D.BUILDINGS[ctx.bid]).find((c) => c.k === 'shop') || null : null; };
  const hearCard = (S, ctx) => { const BP = BPX(); return ctx.bid && BP && D.BUILDINGS[ctx.bid].type !== 'crow' ? BP.cards(S, D.BUILDINGS[ctx.bid]).find((c) => c.k === 'hear') || null : null; };
  function bagRows(who) { const F = FO(), fo = F && F.who(who); return fo && !fo.kid ? F.bag(fo) : []; }

  // ---------- 畫 ----------
  // 一顆環上的鈕：o＝{ k 圖示, label, a, v, tid, off, why, hov, cls }
  function rb(o, nm) {
    const hov = o.off ? o.label + '：' + (o.why || D.PPL.STR.off) : o.hov || (o.label + ' ' + nm.name + (nm.role ? '（' + nm.role + '）' : ''));
    return '<button class="rgb' + (o.cls ? ' ' + o.cls : '') + (o.off ? ' off' : '') + '" data-a="' + esc(o.a || 'ppl') + '"' + (o.v !== undefined && o.v !== null ? ' data-v="' + esc(o.v) + '"' : '') + ' data-testid="' + esc(o.tid) + '" data-hov="' + esc(hov) + '"' + (o.off ? ' aria-disabled="true"' : '') + '>' + svg(o.k) + '<span>' + esc(o.label) + '</span></button>';
  }
  // 原本那顆鈕 → 環上的一顆（打點、交易、服務的項目）
  const fromAct = (x, k, label) => ({ k, label: label || x.label, a: x.run ? 'ppl' : x.a, v: x.run ? 'run:' + x.k : x.v, tid: x.tid, off: x.off, why: x.why, hov: x.label + (x.note && !x.off ? '：' + x.note : '') });
  const tipLabel = (x) => { const k = String(x.k).replace(/^b2:/, ''), hit = Object.keys(T.tipName).find((p) => k === p || k.indexOf(p + ':') === 0); return hit ? T.tipName[hit] : x.label.length > 4 ? x.label.slice(0, 4) : x.label; };
  function layer(S, who, ctx, lv, A) {
    const back = { k: 'back', label: T.back, v: 'back', tid: 'ring-back' };
    const page = (L, k) => { const per = 5, n = Math.ceil(L.length / per), pg = (R.pg || 0) % Math.max(1, n); const out = L.slice(pg * per, pg * per + per); if (n > 1) out.push({ k: 'dot', label: T.more, v: 'page', tid: 'ring-more' }); return out.concat([back]); };
    if (lv === 'talk') return [
      A.chat ? { k: 'chat', label: T.chat, v: 'chat', tid: 'ring-chat', off: A.chat.off, why: A.chat.why } : { k: 'chat', label: T.chat, off: true, tid: 'ring-chat' },
      { k: 'ask', label: T.ask, v: 'ask', tid: 'ring-ask', off: !askSrc(S, who, ctx, A), why: T.askNone },
      { k: 'tip', label: T.tip, v: 'lv:tip', tid: 'ring-tip', off: !A.tip.length, why: D.PPL.STR.none },
      back];
    if (lv === 'tip') return page(A.tip.map((x) => fromAct(x, 'tip', tipLabel(x))));
    if (lv === 'trade') return page(A.trade.map((x) => fromAct(x, 'trade', x.tid === 'talk-shop' ? T.trade : x.label.slice(0, 4))));
    if (lv === 'svc') return page(svcList(S, ctx).map((c) => ({ k: 'svc', label: c.name, a: c.a, v: c.v, tid: c.tid, off: c.off, why: c.why || c.desc, hov: c.name + '：' + c.desc }))); // 停用時原因寫在 hover（B12b）；卡的說明把原因放最前面
    if (lv === 'hand') return handLayer(S, who, A).concat([back]);
    if (lv === 'steal') return [back];
    return [];
  }
  // 夜裡上門（npcb2）那一筆：同一顆鈕在沒有街上「動手」時接它（不另開入口）
  const nightOf = (A, id) => A.night.find((x) => x.tid === 'ev-b2:night:' + id && !x.off) || null;
  function handLayer(S, who, A) {
    const BK = W('SHL_BLACK'), nt = G.isNight(S.t), knock = nightOf(A, 'drug');
    const drug = knock ? { k: 'drug', v: 'conf:drug', hov: knock.label } : { k: 'drug', v: 'drug', cls: BK && BK.drugOn() ? 'on' : '', off: !BK || !BK.drugN(), why: T.noDrug, hov: BK && BK.drugOn() ? T.drugOn : T.drugOff };
    const atkOff = !A.hand && !nightOf(A, 'kill'), robOff = !A.hand && !nightOf(A, 'till');
    const rows = bagRows(who), why = rows.length && FO() ? FO().stealWhy(FO().who(who)) : T.noBag;
    return [
      Object.assign(drug, { label: nt ? T.dose : T.drug, tid: 'ring-drug' }),
      { k: 'atk', label: nt ? T.kill : T.atk, v: 'conf:atk', tid: 'ring-atk', off: atkOff, why: T.noHand },
      { k: 'rob', label: T.rob, v: 'conf:rob', tid: 'ring-rob', off: robOff, why: T.noHand },
      { k: 'steal', label: T.steal, v: 'lv:steal', tid: 'ring-steal', off: !rows.length || !!why || !BK, why: why || T.noBag },
    ];
  }
  // 偷：對方身上的格子（hover 只寫東西本身；點了出確認條）
  function stealGrid(who) {
    const F = FO(), UI = W('SHL_UI'), fo = F.who(who);
    return '<div class="rg-bag" data-testid="ring-bag">' + bagRows(who).map((r) => {
      const it = r.rk === 'purse' ? null : { k: r.k, n: r.n }; if (it && D.ITEMS[r.k].grade) it.q = D.ITEMS[r.k].grade;
      return UI.iCell(it, r.n, 'data-tip="bag:' + esc(fo.key) + ':' + esc(r.rk) + '" data-testid="bag-' + esc(r.rk) + '" data-a="black" data-v="folk:' + esc(fo.key) + ':' + esc(r.rk) + '"', false);
    }).join('') + '</div>';
  }
  function ringHtml(S, who, ctx) {
    if (!R || R.who !== who) R = { who, ctx, lv: null, pg: 0 };
    R.ctx = ctx;
    const A = sort(S, who, ctx), nm = nameRole(who), p = person(who), kid = isKid(who);
    const trade = !kid && (A.trade.length || shopCard(S, ctx)), svc = svcList(S, ctx).length > 0;
    const handOn = !kid && (A.hand || A.night.length || bagRows(who).length);
    const L1 = [{ k: 'talk', label: T.talk, v: 'lv:talk', tid: 'ring-talk' }];
    if (trade) L1.push({ k: 'trade', label: T.trade, v: 'trade', tid: 'ring-trade' });
    if (svc) L1.push({ k: 'svc', label: T.svc, v: 'lv:svc', tid: 'ring-svc' });
    L1.push({ k: 'look', label: T.look, v: 'lv:look', tid: 'ring-look' });
    let h = '<div class="ring' + (ctx.bid ? ' inbld' : '') + '" data-testid="ring" data-who="' + esc(who) + '" data-lv="' + (R.lv || 'top') + '"' + (kid ? ' data-kid="' + (p ? p.pid : '') + '"' : '') + '>';
    h += '<div class="rg-pause" data-testid="ring-paused">' + T.paused + '</div>';
    h += '<div class="rg-fam" data-testid="ring-fam" title="' + esc(famTip(S, who, p)) + '"><span class="rg-face">' + faceHtml(who, 28) + '</span><b data-testid="ring-name">' + esc(nm.name) + '</b><span class="rg-pips">' + [0, 1, 2, 3, 4].map((i) => '<i' + (i < famCells(p) ? ' class="on"' : '') + '></i>').join('') + '</span></div>';
    const rows = !(bub && bub.who === who); // ③ 泡泡開著：只留交情塊和泡泡（RULES A1：同畫面 ≤ 40 字）；收起泡泡再回到那一層
    const lvOf = (k) => (R.lv === k || (k === 'hand' && R.lv === 'steal') || (k === 'talk' && R.lv === 'tip') ? ' on' : '');
    if (rows) {
      h += '<div class="rg-row" data-testid="ring-l1">' + L1.map((o) => rb(Object.assign({ cls: lvOf(o.k).trim() }, o), nm)).join('');
      if (handOn) h += '<i class="rg-dvd"></i>' + rb({ k: 'hand', label: T.hand, v: 'lv:hand', tid: 'ring-hand', cls: 'dng' + lvOf('hand') }, nm);
      h += '</div>';
    }
    if (rows && R.lv === 'look') h += '<div class="rg-card" data-testid="ring-card">' + esc(famTip(S, who, p) || nm.name).replace(/\n/g, '<br>') + '</div>';
    else if (rows && R.lv) {
      const L2 = layer(S, who, ctx, R.lv, A);
      h += '<div class="rg-row l2' + (R.lv === 'tip' || R.lv === 'trade' || R.lv === 'svc' ? ' wide' : '') + '" data-testid="ring-l2" data-lv="' + R.lv + '">' + L2.map((o) => rb(o, nm)).join('') + '</div>';
      if (R.lv === 'steal') h += stealGrid(who);
      if ((R.lv === 'hand' || R.lv === 'steal') && G.isNight(S.t)) h += '<div class="rg-night" data-testid="ring-night">' + T.night + '</div>'; // U26f：不佔選項格
    }
    h += '<div class="rg-hov" data-testid="ring-hover"></div>';
    return h + bubHtml(who) + '</div>';
  }
  // 玩家↔NPC 的泡泡（RULES D1 ③）：一行 ≤ 14 字、一頁 2 行；超過分頁，右下角 ▼；點一下、空白鍵或 Enter 翻頁
  function bubHtml(who) {
    if (!bub || bub.who !== who) return '';
    const lines = bub.lines.slice(bub.pg * 2, bub.pg * 2 + 2), more = (bub.pg + 1) * 2 < bub.lines.length;
    return (bub.q ? '<div class="bub me" data-testid="bubble-me">' + esc(bub.q) + '</div>' : '')
      + '<div class="bub npc" data-a="ppl" data-v="bubnext" data-testid="bubble-npc"><b>' + esc(nameRole(who).name) + '</b>' + lines.map((l) => '<span>' + esc(l) + '</span>').join('') + (more ? '<i class="bub-more" data-testid="bubble-more">▼</i>' : '') + '</div>';
  }
  // 一句話切成泡泡的行（一行 ≤ 14 字；「／」＝換行）
  const wrap = (t) => String(t).split('／').flatMap((s) => { const o = []; for (let i = 0; i < s.length; i += 14) o.push(s.slice(i, i + 14)); return o.length ? o : ['']; });

  // ---------- 對外：ui.js 呼叫 ----------
  const walkable = (S) => { const I = W('SHL_ISO'); return !!(I && I.walkable && I.walkable(S)); };
  const keeperOk = (S, B) => !!B && !!B.npc && D.NPCS[B.npc] && !(N() && N().vacant && N().vacant(B.npc)) && (!D.BP.NOKEEP || !D.BP.NOKEEP.includes(B.type));
  function bldOpen(S) {
    if (!S || S.scene !== 'town' || !S.townTab || S.overlay) return false;
    const B = D.BUILDINGS[S.townTab], BP = BPX(), day = G.dayOf(S.t);
    if (BP && BP.sub() !== 'home') { if (cur && walkable(S)) cur.open = false; return false; } // 屋裡自己走：從環開了子頁，關掉子頁就回到屋裡（不再蓋環）
    if (!(keeperOk(S, B) || (cur && cur.open && cur.bid === S.townTab))) return false; // 沒掌櫃的（鎮衙里正）：小面板「說話」或斜視角屋裡點了人才出環
    if (cur && (cur.bid !== S.townTab || cur.day !== day)) cur = null;
    if (!cur) cur = { bid: S.townTab, day, open: !walkable(S) }; // 斜視角屋裡自己走：點掌櫃才開
    return cur.open;
  }
  function bldHtml(S) { if (!bldOpen(S)) return ''; return ringHtml(S, G.bld().npc, { where: 'bld', bid: S.townTab }); }
  function streetHtml(S) { return ringHtml(S, S.street, { where: 'street' }); }
  // 街上：環擺在點的那個人旁邊（右邊放不下放左邊）；hover 一行跟著滑鼠指到的鈕
  function after(root) {
    const d = root && root.querySelector('.ring:not(.inbld)'), f = d && root.querySelector('[data-testid="npc-' + d.getAttribute('data-who') + '"], .walker[data-who="' + d.getAttribute('data-who') + '"]'), pl = d && d.offsetParent;
    if (f && pl) {
      const a = d.getBoundingClientRect(), b = f.getBoundingClientRect(), Pr = pl.getBoundingClientRect();
      let x = b.right - Pr.left + 8; if (x + a.width > Pr.width - 4) x = b.left - Pr.left - a.width - 8;
      d.style.left = Math.max(4, Math.min(Pr.width - a.width - 4, x)) + 'px';
      d.style.top = Math.max(44, Math.min(Pr.height - a.height - 4, b.top - Pr.top - 40)) + 'px';
    }
    const rg = root && root.querySelector('.ring'), rows = rg ? rg.querySelectorAll('.rg-row') : [], box = rows.length && rows[rows.length - 1].querySelector('.rgb:not(.off)');
    if (box && !rg.contains(document.activeElement) && !CONF) box.focus({ preventScroll: true }); // 焦點在最下面那一層的第一項；已經在環裡（或確認條開著）就不搶
  }

  // ---------- 動作 ----------
  function askSrc(S, who, ctx, A) {
    const hc = hearCard(S, ctx); if (hc && !hc.off) return { el: { a: 'hearRumor' } }; // 客棧、茶攤：打聽傳聞（原本那格 inn-rumor）
    const a = A.ask.find((x) => !x.off); return a ? { act: a } : null;
  }
  // 打聽：照原本那件事（客棧、茶攤的打聽傳聞；一文錢換一則；鴉巢的買把柄…），回答＝剛記下的傳聞「{地名}／{傳聞}」；沒有新傳聞就用剛說的那句
  function ask(S) {
    const who = R.who, A = sort(S, who, R.ctx), src = askSrc(S, who, R.ctx, A); if (!src) return;
    const n0 = S.rumors.length, say0 = S.say && S.say.text;
    if (src.el) clickAs(src.el.a, src.el.v); else if (src.act.run) src.act.run(); else clickAs(src.act.a, src.act.v);
    const S2 = G.state, r = S2.rumors.length > n0 ? S2.rumors[S2.rumors.length - 1] : null;
    const ans = r ? D.NODES[r.node].name + '／' + r.text : (S2.say && S2.say.text !== say0 && S2.say.text) || T.askNone;
    bub = { who, q: T.askQ, lines: wrap(ans), pg: 0 };
    if (!r) G._k.log(nameRole(who).name + '：' + ans.replace('／', ''));
    G._k.emit();
  }
  // 照原本那顆鈕的 data-a／data-v 按一次（ui.js 的 act 分派）
  function clickAs(a, v) { const b = document.createElement('button'); b.setAttribute('data-a', a); if (v !== null && v !== undefined) b.setAttribute('data-v', v); b.style.display = 'none'; (document.getElementById('col-center') || document.body).appendChild(b); b.click(); b.remove(); }
  function close() {
    const S = G.state; R = null; bub = null;
    if (S && S.townTab) { if (cur) cur.open = false; return walkable(S) || !keeperOk(S, D.BUILDINGS[S.townTab]) ? G._k.emit() : G.setTab(null); } // 沒掌櫃：收起環回到小面板 // 屋裡自己走：回到屋裡；不然環就是首頁，收起＝出門
    return G.streetClose();
  }
  function back() {
    if (bub) { bub = null; return G._k.emit(); }
    if (!R || !R.lv) return close();
    R.lv = R.lv === 'tip' ? 'talk' : R.lv === 'steal' ? 'hand' : null; R.pg = 0; G._k.emit();
  }
  function act(v) {
    const S = G.state; if (!S) return;
    const [a, b] = String(v).split(/:(.*)/);
    if (a === 'close') return close();
    if (a === 'open') return open();
    if (a === 'back') return back();
    if (!R) return;
    if (a === 'lv') { R.lv = R.lv === b ? null : b; R.pg = 0; bub = null; return G._k.emit(); }
    if (a === 'page') { R.pg = (R.pg || 0) + 1; return G._k.emit(); }
    if (a === 'bubnext') { if (bub && (bub.pg + 1) * 2 < bub.lines.length) bub.pg++; else bub = null; return G._k.emit(); }
    if (a === 'trade') {
      const A = sort(S, R.who, R.ctx), sc = shopCard(S, R.ctx);
      if (sc && !A.trade.some((x) => x.tid !== 'talk-shop')) { R = null; return clickAs(sc.a, sc.v); }
      if (!sc && A.trade.length === 1) return clickAs(A.trade[0].a, A.trade[0].v);
      R.lv = 'trade'; R.pg = 0; return G._k.emit();
    }
    if (a === 'chat') { const A = sort(S, R.who, R.ctx); if (!A.chat || A.chat.off) return; clickAs(A.chat.a, A.chat.v); const s2 = G.state; bub = s2.say ? { who: R.who, q: '', lines: wrap(s2.say.text), pg: 0 } : null; return G._k.emit(); }
    if (a === 'ask') return ask(S);
    if (a === 'drug') { const BK = W('SHL_BLACK'); if (BK && BK.drugN()) BK.uiAct('drug'); return; }
    if (a === 'run') { const x = P().acts(R.who, R.ctx).find((o) => o.k === b && o.run); if (!x || x.off) return; const r = x.run(); if (r) bub = { who: R.who, q: '', lines: wrap(r), pg: 0 }; return G._k.commit(); }
    if (a === 'conf') return confHand(S, b);
  }
  // 攻擊／殺、搶劫、（夜裡上門的）下藥：先出確認條；確定才走原本的下手（js/hand.js hit＋choose；沒有街上動手時接 npcb2 夜裡上門）
  function confHand(S, k) {
    const who = R.who, nm = nameRole(who).name, A = sort(S, who, R.ctx), nt = G.isNight(S.t);
    const verb = { atk: nt ? T.kill : T.atk, rob: T.rob, drug: T.dose }[k]; if (!verb) return;
    confirm(verb, nm, () => {
      const HD = W('SHL_HAND');
      if (k !== 'drug' && A.hand && HD) {
        HD.uiAct(A.hand.v); const ev = G.state.event;
        if (ev && ev.id === 'hand') { HD.choose(k === 'atk' ? 'fight' : 'threat', ev); G._k.commit(); }
        return;
      }
      const x = nightOf(A, { atk: 'kill', rob: 'till', drug: 'drug' }[k]); if (x) { R = null; const r = x.run(); if (r) G._k.log(r); G._k.commit(); }
    });
  }
  // ---------- 確認條（RULES C5；STEAL-ENTRY）：預設停在「算了」；Enter＝做、Esc＝算了 ----------
  let CONF = null;
  function confirm(verb, item, run) {
    unconfirm();
    const host = document.getElementById('col-center') || document.body, el = document.createElement('div');
    el.className = 'rg-conf'; el.setAttribute('data-testid', 'confirm-bar'); el.setAttribute('role', 'alertdialog');
    el.innerHTML = '<b data-testid="confirm-title"></b><span>' + T.confDesc + '</span><div><button class="btn dark" data-testid="confirm-ok"></button><button class="btn" data-testid="confirm-cancel">' + T.cancel + '</button></div>';
    el.firstChild.textContent = tx(T.confTitle, { verb, item }); el.querySelector('[data-testid=confirm-ok]').textContent = verb;
    const ok = () => { unconfirm(); run(); }, no = () => unconfirm();
    el.querySelector('[data-testid=confirm-ok]').addEventListener('click', (e) => { e.stopPropagation(); ok(); });
    el.querySelector('[data-testid=confirm-cancel]').addEventListener('click', (e) => { e.stopPropagation(); no(); });
    host.appendChild(el); CONF = { el, ok, no };
    el.querySelector('[data-testid=confirm-cancel]').focus({ preventScroll: true });
  }
  function unconfirm() { if (CONF) { CONF.el.remove(); CONF = null; } }
  // 貨架、暗處清單、人身上的格子：點一格＝先出確認條（原本是點一下就偷）
  const itemOf = (v) => {
    const [k, a, b] = String(v).split(':'), Sx = G.state;
    if (k === 'steal') { const row = G.shopRows()[+a]; return row ? G.itemName(row.it) : ''; }
    const r = FO() && FO().bag(a).find((x) => x.rk === b); return r ? (r.rk === 'purse' ? D.FOLK.STR.purse.replace(/（.*$/, '') : D.ITEMS[r.k].name) : (Sx && '');
  };
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-a="black"][data-v]'); if (!el || el.disabled || el.classList.contains('off')) return;
    const v = el.getAttribute('data-v'); if (!/^(steal|folk):/.test(v)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    confirm(T.steal, itemOf(v), () => { const BK = W('SHL_BLACK'); if (BK) BK.uiAct(v); });
  }, true);
  window.addEventListener('keydown', (ev) => {
    if (!CONF) return;
    if (ev.key === 'Enter') { ev.preventDefault(); ev.stopImmediatePropagation(); CONF.ok(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); CONF.no(); }
  }, true);

  // ---------- 開、鍵盤、滑鼠 ----------
  function open() {
    const S = G.state; if (!S || !S.townTab) return false;
    cur = { bid: S.townTab, day: G.dayOf(S.t), open: true }; R = null; bub = null; G._k.emit();
    return true;
  }
  // 「打點」鈕（npcb2 的 b2:open）：打開環、停在打點那一層
  const N0 = N();
  if (N0 && N0.relAct) { const base = N0.relAct; N0.relAct = (v) => { if (v === 'b2:open' && G.state && G.state.townTab) { open(); R = { who: G.bld().npc, ctx: { where: 'bld', bid: G.state.townTab }, lv: 'tip', pg: 0 }; return G._k.emit(); } return base(v); }; }
  const TMx = W('SHL_TIME'); if (TMx) TMx.on('bld.enter', () => { cur = null; R = null; bub = null; unconfirm(); });
  document.addEventListener('keydown', (ev) => {
    const S = G.state; if (!S || S.scene !== 'town' || S.overlay || S.combat || CONF || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const box = document.querySelector('.ring'); if (!box) return;
    if (ev.target && ev.target.closest && ev.target.closest('input,textarea,select')) return;
    if (bub && (ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); ev.stopImmediatePropagation(); return act('bubnext'); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); return back(); }
    if (/^[1-9]$/.test(ev.key)) { ev.preventDefault(); ev.stopImmediatePropagation(); const rows = box.querySelectorAll('.rg-row'), b = rows.length && rows[rows.length - 1].querySelectorAll('.rgb')[+ev.key - 1]; if (b && !b.classList.contains('off')) b.click(); }
  }, true);
  // 右鍵＝退一層；停用的鈕點了沒反應；hover 一行寫在 B12 槽
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest('.ring')) { ev.preventDefault(); back(); } });
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('.rgb.off'); if (b) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  document.addEventListener('mouseover', (ev) => {
    const b = ev.target.closest && ev.target.closest('.ring [data-hov]'), hv = b && b.closest('.ring').querySelector('.rg-hov'); if (hv) hv.textContent = b.getAttribute('data-hov');
  });

  return { on: () => true, clickAs, bldOpen, bldHtml, streetHtml, after, act, open, confirm, state: () => ({ open: !!R, who: R && R.who, lv: R && R.lv, bub: bub && bub.lines.slice(), conf: !!CONF }) };
})();
