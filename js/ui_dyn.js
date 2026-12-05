/* 《山海錄》動態地點與事件的畫面（DEV-DYN；SPEC-DYN 第 6.1、6.3 節的顯示，UI-DYN 未出圖前的灰盒樣式）
 * 須在 js/ui.js 之前載入；ui.js／ui_world.js 只在幾個地方插入這裡產生的 HTML，點擊一律 data-a="dyn"、data-v="指令:參數"。
 *   地圖（灰窯原全圖 HY 與地方頁 Z2-A1–A4）：已標記（known = 2）的點畫在空位上（各類圖示 n_dyn_*、易手／已散改樣式）；
 *     有傳聞或跡象（known = 1）的點不標位置，只在近點旁出一個「？」。點了設為目的地（先走到近點，再「前往」）。
 *   近點：「前往〔點名〕」鈕（荒野、城鎮街上、地城）。動態點現場：S.scene === 'dynsite'。
 *   建築：有動態行動（事件、祭期、問動靜…）時標頭多一顆「動靜」鈕，點開是事件面板。
 */
'use strict';

(function () {
  const DYN = window.SHL_DYN, G = window.SHL, D = window.SHL_DATA, WO = window.SHL_WORLD;
  if (!DYN || !G) return;
  const Y = D.DYN, STR = D.DYN_STR;
  const IC = window.SHL_ICONS || { has: () => false };
  const SC = window.SHL_SCENES || { has: () => false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  function ico(id, glyph, size) {
    if (id && IC.has(id)) return '<i class="px ic-' + id + '"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '></i>';
    return '<span class="gl">' + (glyph || '') + '</span>';
  }
  const GLYPH = { camp: '寨', den: '巢', fair: '市', relic: '遺', ruin: '墟', altar: '壇', patch: '採' };
  const icOf = (s) => 'n_dyn_' + (s.kind === 'den' && s.source ? 'den' : s.kind);
  function riskCls(tier) { return ' rk' + D.TIME.RISK_TIERS.indexOf(tier) + (tier === '高' || tier === '極高' ? ' hot' : ''); }

  // ================= 地圖 =================
  // ctx：{ occ（已佔用矩形，標籤會避開）, nodes（旅行點的框）, place（找不重疊的標籤位置） }
  function mapMarks(S, pid, ctx) {
    if (!WO || !(pid === 'HY' || Y.PAGES.includes(pid))) return '';
    const P = WO.PAGES[pid]; const big = P.lv >= 2, sz = big ? 26 : 20;
    let h = '';
    const goal = DYN.X().goal;
    const mark = (s, L, cls, title) => {
      const v = WO.toView(pid, L.x, L.y); const x = Math.round(v[0] - sz / 2), y = Math.round(v[1] - sz / 2);
      if (x < 0 || y < 34 || x > 796 - sz || y > 560 - sz) return;
      h += '<div class="dynmk' + cls + (s.id === goal ? ' goal' : '') + '" data-a="dyn" data-v="goal:' + s.id + '" data-testid="dynmk-' + s.id + '" title="' + esc(title) + '" style="left:' + x + 'px;top:' + y + 'px;width:' + sz + 'px;height:' + sz + 'px">' + ico(icOf(s), GLYPH[s.kind], sz - 4) + '</div>';
      ctx.occ.push([x - 1, y - 1, sz + 2, sz + 2]);
      if (big && ctx.place) {
        const nm = DYN.kindName(s) + (cls.includes('gone') ? '・' + STR.status.gone : s.state === 'held' ? '・' + (STR.owner[s.owner] || STR.status.held) : '');
        const w = nm.length * 11 + 10, r = ctx.place(w, 15, [[x + sz + 2, y + sz / 2 - 7], [x - w - 2, y + sz / 2 - 7], [x + sz / 2 - w / 2, y + sz + 1], [x + sz / 2 - w / 2, y - 16]]);
        if (r) h += '<div class="dynlbl' + cls + '" style="left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + w + 'px">' + esc(nm) + '</div>';
      }
    };
    // 資料一律來自 DYN.mapPoints()（新地圖的點來源也是它）；這裡只是暫時畫在現有的分頁地圖上
    const pts = DYN.mapPoints();
    pts.filter((p) => p.state !== 'rumor').forEach((p) => {
      const s = DYN.find(p.id) || { id: p.id, kind: p.kind, state: 'gone' };
      mark(s, { x: p.x, y: p.y }, ' k-' + p.kind + (p.state === 'held' ? ' held' : p.state === 'gone' ? ' gone' : ''), p.tip);
    });
    // known = 1：近點旁的「？」
    const q = {};
    pts.filter((p) => p.state === 'rumor').forEach((p) => (q[p.near] = q[p.near] || []).push(p));
    (ctx.nodes || []).forEach((o) => {
      const L = q[o.id]; if (!L) return;
      const tip = L.map((p) => p.tip.replace(/^有傳聞或跡象：/, '')).join('、');
      h += '<div class="dynq" data-testid="dynq-' + o.id + '" title="' + esc('有傳聞或跡象：' + tip) + '" style="left:' + (o.bx + o.box - 8) + 'px;top:' + (o.by - 8) + 'px">' + STR.q + '</div>';
      ctx.occ.push([o.bx + o.box - 9, o.by - 9, 18, 18]);
    });
    return h;
  }
  // 出發條：選的是動態點、人已在近點 → 顯示「前往」；人還不在近點 → 經近點的路線預覽後面加一句
  function departHtml(S) {
    const id = DYN.X().goal, s = id && DYN.find(id); if (!s || S.dest || S.loc !== s.near) return null;
    const gi = DYN.goInfo(id), ok = DYN.canGo(s) || (S.scene === 'map' && S.loc === s.near && s.known >= 2);
    let h = '<div class="dic">' + ico(icOf(s), GLYPH[s.kind], 32) + '</div><div class="dname wide"><b>' + esc(DYN.kindName(s)) + '</b><span class="sub">' + esc(tx(STR.goSub, { h: gi.h })) + '・' + esc(D.NODES[s.near].name) + '出發</span></div>';
    h += '<div class="vpill" data-testid="dyn-go-hours"><span class="vl">時數</span><b>' + gi.h + ' 小時</b></div><div class="vpill' + riskCls(gi.tier) + '" data-testid="dyn-go-risk"><span class="vl">路程險級</span><b>' + gi.tier + '</b></div>';
    h += '<button class="btn dark go" data-a="dyn" data-v="go:' + s.id + '" data-testid="btn-dyn-go"' + (ok ? '' : ' disabled') + '>前往</button>';
    return h;
  }
  function departSub(S) {
    const id = DYN.X().goal, s = id && DYN.find(id); if (!s || S.dest !== s.near) return '';
    return '<em class="dynsub" data-testid="dyn-via" title="' + esc('到了' + D.NODES[s.near].name + '再往' + DYN.kindName(s) + ' ' + DYN.SLOTS[s.slot].h + ' 小時') + '">→' + esc(DYN.kindName(s)) + '</em>';
  }

  // ================= 近點的「前往」鈕 =================
  function nearHtml(S, where) {
    if (window.SHL_ISO && window.SHL_ISO.only()) return '';   // DEV-ART4：動態點的現場還是舊畫面，先不放
    const L = DYN.sites().filter((s) => s.near === S.loc && s.known >= 2 && (DYN.live(s) || s.state === 'cleared'));
    if (!L.length) return '';
    let h = '<div class="dynnear ' + (where || '') + '" data-testid="dyn-near">';
    L.slice(0, 3).forEach((s) => { h += '<button class="btn gold' + (DYN.X().goal === s.id ? ' goal' : '') + '" data-a="dyn" data-v="go:' + s.id + '" data-testid="btn-dyn-go-' + s.id + '" title="' + esc(DYN.siteName(s)) + '">' + ico(icOf(s), GLYPH[s.kind], 16) + esc(tx(STR.goBtn, { name: DYN.kindName(s) })) + '<small>' + DYN.SLOTS[s.slot].h + ' 時</small></button>'; });
    return h + '</div>';
  }
  function bldBtn(S, B) {
    if (!S.townTab) return '';
    const L = DYN.bldList(S.townTab); if (!L.length) return '';
    return '<button class="btn gold dynbtn" data-a="dyn" data-v="bld" data-testid="dyn-bld">動靜 ' + L.filter((a) => !a.off).length + '/' + L.length + '</button>';
  }

  // ================= 動態點現場（S.scene === 'dynsite'） =================
  const DESC = {
    camp: '幾頂破帳子、一圈拒馬，火堆還溫著。', den: '亂石間踩出一片空地，滿地骨頭和毛。', fair: '幾輛騾車圍成一圈，攤子上掛著布招。',
    relic: '地面塌出一個口子，石階往下，看不到底。', ruin: '燒黑的樑柱倒在地上，有東西在翻找。', altar: '路邊用石頭壘起一座野壇，插著新香。',
  };
  function sceneHtml(S, c) {
    const s = DYN.find(DYN.X().at);
    const near = s ? s.near : S.loc, bg = SC.has('wild_' + near) ? ' sc-wild_' + near : SC.has('road') ? ' sc-road' : '';
    let h = '<div class="wildscene dynscene' + bg + '" data-testid="dynsite">';
    h += '<div class="stagehead"><span class="pill">' + esc(s ? DYN.kindName(s) : '動態點') + '</span>' + (s ? '<span class="pill">' + esc(Y.BLOCKS[s.block].name) + '</span>' : '') + '</div>';
    const back = s ? DYN.SLOTS[s.slot].h : 0.5;
    h += '<button class="btn" style="position:absolute;right:6px;top:6px;font-weight:700" data-a="dyn" data-v="leave" data-testid="btn-dyn-leave">' + esc(tx(STR.leave, { near: D.NODES[near].name, h: back })) + '</button>';
    h += '<div class="dynpanel" data-testid="dyn-panel">';
    if (!s) h += '<h2>這裡已經散了</h2><div class="pl">只剩下踩亂的地面。</div>';
    else {
      h += '<div class="dph">' + ico(icOf(s), GLYPH[s.kind], 48) + '<div><h2 data-testid="dyn-name">' + esc(DYN.siteName(s)) + '</h2><div class="sub">' + esc(STR.owner[s.owner] || '') + (s.state === 'held' ? '・' + STR.status.held : '') + '</div></div></div>';
      h += '<div class="pl">' + esc(DESC[s.kind] || '') + '</div>';
      const lines = [];
      if (s.kind === 'camp') { if (s.state === 'active') lines.push(s.scouted ? tx(STR.men, { n: s.men }) + '・' + (s.big ? STR.big : STR.small) : STR.menUnknown); else if (s.state === 'cleared') lines.push('營裡沒人了。'); }
      if (s.state !== 'cleared') lines.push(tx(STR.left, { n: Math.max(1, s.until - G.dayOf(S.t) + 1) }));
      if ((s.kind === 'relic' || s.kind === 'ruin') && D.DYN.KINDS[s.kind].enter !== 'dun') lines.push(STR.noEnter); // DEV-FIX-PLAY：入口已開（SPEC-DUN 8.4）
      if (s.kind === 'fair') lines.push(DYN.fairOpen(S.t) ? '開攤中（07:00–17:00）' : STR.fairShut);
      const raid = S.quests.find((q) => q.kind === 'raid' && q.siteId === s.id);
      if (raid) lines.push('剿匪單：' + (raid.status === 'open' ? '貼在' + D.NODES[raid.town].name + '，還沒接' : raid.status === 'done' ? '已達成，回' + D.NODES[raid.town].name + '交付' : '已接・' + raid.prog + '/' + raid.need));
      h += '<div class="pl dpl" data-testid="dyn-status">' + lines.map(esc).join('<br>') + '</div>';
    }
    h += '</div></div>';
    // 行動列
    h += '<div class="gbtns" data-testid="dyn-acts">';
    if (s) DYN.acts(s).forEach((a) => { h += '<button class="gbtn' + (a.off ? ' off' : '') + '" data-a="dyn" data-v="act:' + a.k + '" data-testid="dyn-act-' + a.k + '"' + (a.off ? ' disabled' : '') + '><span><b>' + esc(a.label) + '</b><span>' + esc(a.note) + '</span></span></button>'; });
    h += '</div>';
    // 遊方市集的攤子
    if (s && s.kind === 'fair' && s.state === 'active') {
      h += '<div class="recipes dynfair" data-testid="dyn-fair"><div class="ttl" style="left:8px;top:4px">攤上的貨（均價 ×0.9）</div>';
      Object.keys(s.stock || {}).forEach((k, i) => {
        const n = s.stock[k], I = D.ITEMS[k];
        h += '<button class="dfg' + (n ? '' : ' off') + '" style="left:' + (8 + (i % 3) * 128) + 'px;top:' + (22 + Math.floor(i / 3) * 46) + 'px" data-a="dyn" data-v="act:trade:buy:' + k + '" data-testid="dyn-buy-' + k + '"' + (n && DYN.fairOpen(S.t) ? '' : ' disabled') + '>' + ico(I.ic || k, I.g, 24) + '<span><b>' + esc(I.name) + '</b>' + DYN.fairBuyPrice(k) + ' 兩・剩 ' + n + '</span></button>';
      });
      h += '<div class="ttl" style="left:404px;top:4px">收購（藥材、獸材、礦；均價 ×1.05）</div>';
      let j = 0;
      S.pack.forEach((it, i) => {
        if (!DYN.fairBuys(it) || j >= 6) return;
        h += '<button class="dfg" style="left:' + (404 + (j % 3) * 126) + 'px;top:' + (22 + Math.floor(j / 3) * 46) + 'px" data-a="dyn" data-v="act:trade:sell:' + i + '" data-testid="dyn-sell-' + it.k + '"' + (DYN.fairOpen(S.t) ? '' : ' disabled') + '>' + ico(D.ITEMS[it.k].ic || it.k, D.ITEMS[it.k].g, 24) + '<span><b>' + esc(D.ITEMS[it.k].name) + ' ×' + it.n + '</b>賣 ' + DYN.fairSellPrice(it.k) + ' 兩</span></button>';
        j++;
      });
      if (!j) h += '<div class="note" style="left:404px;top:24px;width:370px">身上沒有攤子收的東西。</div>';
      h += '</div>';
    }
    h += '<div class="logbox" style="top:592px;height:110px" data-testid="log">' + c.logLines(S, 6) + '</div>';
    return h;
  }

  // ================= 點擊 =================
  function uiAct(v) {
    const i = String(v).indexOf(':'), cmd = i < 0 ? v : v.slice(0, i), rest = i < 0 ? '' : v.slice(i + 1);
    switch (cmd) {
      case 'goal': return DYN.setGoal(rest);
      case 'go': return DYN.go(rest);
      case 'leave': return DYN.leave();
      case 'bld': return DYN.openBld();
      case 'act': { const j = rest.indexOf(':'); return DYN.act(j < 0 ? rest : rest.slice(0, j), j < 0 ? '' : rest.slice(j + 1)); }
      default: return null;
    }
  }

  // 街上的告示：這個鎮進行中的城內、天象、勢力事件（一行；點建築的「動靜」看細節）
  function townNote(S) {
    const L = DYN.townEvents ? DYN.townEvents(S.loc) : []; if (!L.length) return '';
    const t = '告示：' + L.map((e) => e.name + (e.bld ? '（' + e.bld + '）' : '')).join('、');
    return '<div class="dynnote" data-testid="dyn-note" title="' + esc(t) + '">' + esc(t) + '</div>';
  }
  window.SHL_DYNUI = { mapMarks, departHtml, departSub, nearHtml, bldBtn, sceneHtml, uiAct, townNote };
  // 新的連續縮放地圖（另一包重寫中）：存在就把動態地點註冊成一個「地點來源」，舊分頁地圖上的暫時掛點（js/ui_world.js 一行）就不再用
  function registerWmap() {
    const WM2 = window.SHL_WMAP;
    if (!WM2 || typeof WM2.addPointSource !== 'function' || registerWmap.done) return;
    registerWmap.done = true;
    WM2.addPointSource(() => DYN.mapPoints().map((p) => ({ id: p.id, x: p.x, y: p.y, name: p.name, kind: p.kind, icon: p.icon, state: p.state, status: p.status, travel: p.travel, tip: p.tip, area: p.area, near: p.near, slot: p.slot })));   // near、slot：DEV-ART2-f 水墨輿圖把動態點畫在近點旁
  }
  registerWmap();
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', registerWmap);
  window.SHL_DYNUI.registerWmap = registerWmap;
})();
