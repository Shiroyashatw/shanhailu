/* 《山海錄》DEV-UI2-c 對人能做的事：一份清單（SPEC-UI2 7.1、7.2）
 * SHL_PPL.acts(who, ctx)：who＝'np_*'（街上或建築裡的人）｜'np_kid'（孩子）｜'p<pid>'（街上的居民，DEV-FOLK）｜'walker'（抽象的路人，舊的）；ctx＝{ where: 'bld'|'street'|'scene', bid }
 *   → [{ k, tid, grp, act, label, note, off, why, a, v, dact, run? }]，照組（說話、打聽、交易、人情、下手）排。
 * 第一版是「收集器」：叫各系統現有的出鈕函式（ui.js streetDialog 原本叫的那些、npcb2.acts、guide.bldBtn…），把鈕拆成項目，
 *   照 D.PPL.MAP 分組、補動作類別。各系統的檔不改；點一項＝按原本那顆鈕（同一個 data-a／data-v／data-testid），
 *   打點的項目（npcb2.acts）沒有鈕，就呼叫同一個 run()。規則一條不改。
 * 過濾（7.2）：每一項先過 SHL_NPC.canTarget(類別, 這個人)；不 ok 的整項拿掉（不反灰）。其他條件不夠的照各系統的反灰與原因（off、why）。
 *   各系統自己的過濾照舊留著（雙重保險）。
 * 新系統要加對人的動作：SHL_PPL.reg((who, ctx) => [{ k, tid, grp, act, label, note, off, why, run }])，類別在 D.NPC.ACT 登記。
 */
'use strict';
window.SHL_PPL = (function () {
  const D = window.SHL_DATA, G = window.SHL;
  const W = (k) => window[k] || null;
  const T = () => D.PPL;
  const regs = [];
  const tpl = document.createElement('template');
  const btns = (html) => { tpl.innerHTML = html || ''; return Array.from(tpl.content.querySelectorAll('button[data-testid]')); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function rule(tid) {
    for (const r of T().MAP) if (r[0].endsWith('*') ? tid.indexOf(r[0].slice(0, -1)) === 0 : tid === r[0]) return r;
    return null;
  }
  const whyOf = (note) => { const m = /（([^（）]+)）$/.exec(note || ''); return m ? m[1] : note || T().STR.off; };
  // 一顆既有的鈕 → 一個項目
  function fromEl(el) {
    const tid = el.getAttribute('data-testid'), r = rule(tid), sm = el.querySelector('small');
    const note = (el.getAttribute('title') || (sm ? sm.textContent : '') || T().NOTE[tid] || '').trim();
    if (sm) sm.remove();
    const off = !!el.disabled || el.classList.contains('dis') || el.classList.contains('off');
    const dact = el.getAttribute('data-act');
    return { k: tid, tid, grp: r ? r[1] : T().OTHER, act: dact || (r && r[2]) || 'normal', label: (T().LABEL && T().LABEL[tid]) || el.textContent.trim(), note, off, why: off ? whyOf(note) : '',
      a: el.getAttribute('data-a'), v: el.getAttribute('data-v'), dact, gold: el.classList.contains('gold') };
  }
  // 打點（npcb2.acts）的一項：沒有鈕，testid 沿用事件畫面的 ev-<k>
  function fromRun(o) {
    const tid = 'ev-' + o.k, r = rule(tid);
    return { k: o.k, tid, grp: r ? r[1] : T().OTHER, act: (r && r[2]) || 'normal', label: o.label, note: o.note || '', off: !!o.off, why: o.off ? o.note || T().STR.off : '', run: o.run };
  }

  // ---------- 各處的來源（照 ui.js streetDialog、sceneBuilding 原本叫的順序） ----------
  const talkBtn = (npc) => '<button class="btn" data-a="talk" data-v="' + npc + '" data-testid="btn-talk">閒談</button>';
  function street(S, npc) {
    const NP = D.NPCS[npc]; if (!NP) return [];
    const RT = W('SHL_ROUTE'), MG = W('SHL_MAGIC'), NX = W('SHL_NPC'), SF = W('SHL_SEASON_FEST'), HD = W('SHL_HAND');
    let h = talkBtn(npc);
    if (NP.act === 'rumor') h += '<button class="btn gold" data-a="cheapRumor" data-testid="btn-cheap-rumor">給一文錢</button>';
    if (RT) h += RT.npcBtns(npc);
    if (MG) h += MG.teachBtns(npc);
    if (NX && NX.relBtn) h += NX.relBtn(S, null, npc);
    if (SF) h += SF.streetBtns(npc);
    if (HD) h += HD.streetBtn(S, npc);
    const q = S.quests.find((x) => x.giver === npc);
    if (q && q.status === 'hidden') h += '<button class="btn gold" data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '">接下：' + esc(q.title) + '</button>';
    else if (q && q.status !== 'claimed') h += '<button class="btn ' + (G.questReady(q) ? 'dark' : 'dis') + '" ' + (G.questReady(q) ? '' : 'disabled') + ' data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '" title="' + (G.questReady(q) ? '' : '（還沒辦完）') + '">交付：' + esc(q.title) + '（' + G.questReward(q) + ' 兩）</button>';
    return btns(h).map(fromEl);
  }
  function kid(S) {
    const CH = W('SHL_CHILD'), RT = W('SHL_ROUTE'), NX = W('SHL_NPC'); if (!CH) return [];
    const plug = (RT ? RT.npcBtns(CH.NPC) : '') + (NX && NX.relBtn ? NX.relBtn(S, null, CH.NPC) : '');
    return btns(CH.dialogHtml(S, plug)).filter((el) => el.getAttribute('data-a') !== 'streetClose').map(fromEl);
  }
  function bld(S, bid) {
    const B = D.BUILDINGS[bid]; if (!B || S.townTab !== bid) return [];
    const GD = W('SHL_GUIDE'), NX = W('SHL_NPC'), B2 = W('SHL_NPCB2'), BP = W('SHL_BP');
    const L = btns((GD ? GD.bldBtn(S, B) : '') + talkBtn(B.npc) + (NX && NX.relBtn ? NX.relBtn(S, B) : '')).map(fromEl); // 門路上門的回話排最前面（他在等你回）
    if (B2) B2.acts(bid).forEach((o) => L.push(fromRun(o)));
    // 交易：建築面板有「買賣」入口時，從對話切過去（就是首頁那張卡，不是新功能）
    if (BP && BP.on(B) && BP.entries(S, B).includes('shop')) {
      const shut = !G.isOpen(bid, S.t), St = T().STR;
      L.push(fromEl(btns('<button class="btn' + (shut ? ' dis" disabled' : '"') + ' data-a="bp" data-v="go:shop" data-testid="talk-shop" title="' + esc(shut ? '（' + G.closedTag(bid) + '）' : St.shopNote) + '">' + St.shop + '</button>')[0]));
    }
    return L;
  }
  function walker(S) {
    const BK = W('SHL_BLACK'), HD = W('SHL_HAND');
    return btns((BK ? BK.townHtml(S) : '') + (HD ? HD.townHtml(S) : '')).filter((el) => rule(el.getAttribute('data-testid'))).map(fromEl);
  }

  // DEV-FOLK：街上的居民（路人、巡邏兵、早市的客人；'p<pid>'）：搭話（js/folk.js，不花時間）＋對他下手（js/hand.js 同一顆）。偷他身上的東西在面板的背包那一段
  function folk(S, who) {
    const FO = W('SHL_TOWNSFOLK'), HD = W('SHL_HAND'), o = FO && FO.who(who); if (!o) return [];
    const St = D.FOLK.STR;
    return btns('<button class="btn" data-a="folk" data-v="talk:' + who + '" data-testid="folk-talk" title="' + esc(St.talkNote) + '">' + St.talk + '</button>' + (HD ? HD.streetBtn(S, o.p) : '')).map(fromEl);
  }
  const isFolk = (who) => /^p\d+$/.test(String(who));
  // canTarget 的對象：路人＝抽象的成年人（null）；孩子＝那個孩子的記錄；有名字的人＝'np_*'（canTarget 自己查現任）；居民＝他的記錄
  function target(who) { const CH = W('SHL_CHILD'), FO = W('SHL_TOWNSFOLK'); if (who === 'walker') return null; if (CH && who === CH.NPC) return CH.curKid(); if (isFolk(who)) { const o = FO && FO.who(who); return o ? o.p : null; } return who; }
  function acts(who, ctx) {
    const S = G.state, N = W('SHL_NPC'), CH = W('SHL_CHILD'); ctx = ctx || {}; if (!S || !who) return [];
    let L = who === 'walker' ? walker(S) : CH && who === CH.NPC ? kid(S) : isFolk(who) ? folk(S, who) : ctx.bid ? bld(S, ctx.bid) : street(S, who);
    regs.forEach((fn) => { L = L.concat(fn(who, ctx) || []); });
    const tg = target(who), seen = {}, G0 = T().GRP;
    L = L.filter((x) => { if (seen[x.k]) return false; seen[x.k] = 1; return !N || !N.canTarget || N.canTarget(x.act, tg).ok; });
    return G0.flatMap((g) => L.filter((x) => x.grp === g)).concat(L.filter((x) => !G0.includes(x.grp)));
  }
  function reg(fn) { regs.push(fn); }
  return { acts, reg, rule, _t: { fromEl, fromRun, btns } };
})();
