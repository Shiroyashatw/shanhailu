/* 《山海錄》新制地城的畫面（SPEC-DUN 第 10 節；DEV-DUN-a 灰盒）
 * 須在 js/ui.js 之前載入；ui.js 的 sceneDungeon 遇到新制地城就交給 sceneHtml，點擊一律 data-a="dun"、data-v="指令:參數"。
 * 中欄 796 寬：抬頭 0–30、網格 36–324（左 528×288，小的置中）＋右側欄、目前格 330–470、提示列 476–536、日誌 542–702。
 * 迷霧：沒見過的格不畫（全黑）；見過、不在視野的調暗、不畫怪；在視野裡的全亮、畫怪與牠的狀態角標（! 盯上你、… 回家）。
 * DEV-DUN-b：抬頭的照明與視野、側耳細聽聽到的位置（？，沒見過的格也標）、你放的肉與夾子、右側欄的怪群狀態、目前格的等／燈／肉／夾／聽。
 */
'use strict';
(function () {
  const DUN = window.SHL_DUN, G = window.SHL, D = window.SHL_DATA;
  if (!DUN || !G) return;
  const STR = D.DUN_STR, STP = D.DUN_STEP, CELL = 48, GW = 528, GH = 288;
  const IC = window.SHL_ICONS || { has: () => false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  function ico(id, glyph, size) {
    if (id && IC.has(id)) return '<i class="px ic-' + id + '"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '></i>';
    return '<span class="gl">' + (glyph || '') + '</span>';
  }
  const enIco = (e, size) => ico(D.ENEMIES[e].ic || e, D.ENEMIES[e].g, size);
  const riskCls = (tier) => ' rk' + D.TIME.RISK_TIERS.indexOf(tier) + (tier === '高' || tier === '極高' ? ' hot' : '');
  const btn = (v, label, tid, dis, cls, title) => '<button class="btn' + (dis ? ' dis' : ' ' + (cls || 'dark')) + '"' + (dis ? ' disabled' : '') + ' data-a="dun" data-v="' + v + '" data-testid="' + tid + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + label + '</button>';

  // h：ui.js 給的小工具與門口的既有按鈕（{ logLines, scn, extra, explore }；extra＝傳聞、動態點、墳場，各自絕對定位）
  function sceneHtml(S, h) {
    const id = S.loc, r = DUN.rec(id);
    let o = '<div class="dun' + h.scn('dg_' + id) + '" data-testid="dungeon"><div class="dunshade"></div>';
    o += r.at ? inside(S, r, id) : door(S, r, id, h);
    o += '</div><div class="logbox" style="top:542px;height:160px" data-testid="log">' + h.logLines(S, 9) + '</div>';
    return o;
  }
  function headHtml(S, id, r) {
    const g = D.DUNGEONS[id], n = DUN.total(id);
    let o = '<div class="stagehead dunhead"><span class="pill">' + D.NODES[id].name + '</span>';
    if (r.at) o += '<span class="pill" data-testid="dun-floor">' + tx(STR.head.floor, { size: STR.size[g.size], f: r.at.f + 1, n }) + '</span>';
    o += '<span class="pill' + riskCls(g.risk) + '" data-testid="head-risk">' + tx(STR.head.risk, { r: g.risk }) + '</span>';
    if (r.at) o += '<span class="pill" data-testid="dun-light">' + tx(STR.head.view, { l: DUN.lightOf(r), v: DUN.view() }) + '</span>';
    return o + '<span class="pill" data-testid="dun-left">' + tx(STR.head.left, { d: DUN.daysLeft(id) }) + '</span></div>';
  }

  // ---------- 門口：只給名稱、規模、層數、風險、這一輪還有幾日、掉落方向（AC-DUN-1：不列敵人、不列每層內容） ----------
  function door(S, r, id, h) {
    const g = D.DUNGEONS[id], n = DUN.total(id), Dd = STR.door;
    let o = headHtml(S, id, r);
    o += '<div class="duncard" data-testid="dun-door"><b>' + D.NODES[id].name + '</b><span class="sub">' + STR.size[g.size] + '・' + esc(g.scene) + '</span>';
    o += '<div>' + tx(r.deepest ? Dd.floors : Dd.floors0, { n, d: r.deepest }) + '</div>';
    o += '<div>' + tx(Dd.drops, { d: esc(g.drops || '') }) + '</div><div class="sub">' + Dd.note + '</div>';
    o += '</div>' + h.extra + '<div class="dunact">' + btn('start', Dd.enter, 'dun-enter');
    if (r.deepest >= 2) o += btn('shortcut', tx(Dd.shortcut, { f: r.deepest, m: Math.round(STP.shortcut * (r.deepest - 1) * 60) }), 'dun-shortcut', false, 'gold');
    return o + h.explore + '<button class="btn" data-a="toMap" data-testid="btn-leave">' + Dd.leave + '</button></div>';
  }

  // ---------- 裡面 ----------
  function inside(S, r, id) {
    const F = r.floors[r.at.f], here = DUN.idx(F, r.at.x, r.at.y), see = DUN.sight(F, r.at);
    const walk = window.SHL_DUNGEN.bfs(F, here, (j) => F.seen[j] === '1' && !DUN.monAt(F, j));
    const ox = Math.floor((GW - F.w * CELL) / 2), oy = Math.floor((GH - F.h * CELL) / 2);
    let o = headHtml(S, id, r);
    o += '<div class="dungrid" data-testid="dun-grid" style="left:' + (6 + ox) + 'px;top:' + (36 + oy) + 'px;width:' + F.w * CELL + 'px;height:' + F.h * CELL + 'px">';
    const isAt = (p, k) => p && DUN.idx(F, p[0], p[1]) === k;
    for (let k = 0; k < F.w * F.h; k++) {
      if (F.seen[k] !== '1') continue;
      const x = k % F.w, y = (k / F.w) | 0, lit = see[k] >= 0;
      if (x < F.w - 1 && F.link[k] & 1 && F.seen[k + 1] === '1') o += '<i class="dunlk h" style="left:' + (x * CELL + 24) + 'px;top:' + (y * CELL + 19) + 'px"></i>';
      if (y < F.h - 1 && F.link[k] & 2 && F.seen[k + F.w] === '1') o += '<i class="dunlk v" style="left:' + (x * CELL + 19) + 'px;top:' + (y * CELL + 24) + 'px"></i>';
      const m = lit && DUN.monAt(F, k);
      let inner = '';
      if (k === here) inner = ico('pl_' + S.origin, '你', 32);
      else if (m) inner = enIco(m.foes[0], 32) + (m.foes.length > 1 ? '<em>×' + m.foes.length + '</em>' : '') + (STR.badge[m.st] ? '<u class="st-' + m.st + '" data-testid="dun-badge">' + STR.badge[m.st] + '</u>' : '');
      else if (F.marks.some((q) => q.x === x && q.y === y)) inner = '<span class="gl">' + D.ITEMS[F.marks.find((q) => q.x === x && q.y === y).k].g + '</span>';
      else if (isAt(F.up, k)) inner = '<span class="gl">▲</span>';
      else if (isAt(F.down, k)) inner = '<span class="gl">▼</span>';
      else if (isAt(F.boss, k)) inner = '<span class="gl">王</span>';
      let hint = k === here ? STR.hint.here : walk[k] > 0 ? tx(STR.hint.far, { n: walk[k], m: walk[k] * STP.min, f: Math.round(walk[k] * STP.fat * 100) / 100 }) : STR.hint.no;
      if (m) hint += STR.hint.mon;
      o += '<div class="dunc ' + (F.cell[k] === '2' ? 'room' : 'road') + (lit ? ' lit' : ' dim') + (k === here ? ' me' : '') + (m ? ' mon' + (m.boss ? ' boss' : '') : '') + '" style="left:' + x * CELL + 'px;top:' + y * CELL + 'px" data-a="dun" data-v="go:' + x + ',' + y + '" data-testid="dc-' + x + '-' + y + '" data-dh="' + esc(hint) + '"><b>' + inner + '</b></div>';
    }
    // 側耳細聽聽到的（牆擋不住聲音：沒見過的格也標）；視野裡看得到的就不另標
    if (F.heard) F.heard.list.forEach((q) => { if (see[DUN.idx(F, q.x, q.y)] < 0) o += '<i class="dunheard" data-testid="dun-heard" style="left:' + (q.x * CELL + 33) + 'px;top:' + (q.y * CELL + 1) + 'px">？</i>'; });
    o += '</div>' + side(S, r, F) + curPanel(S, r, F, id);
    o += '<div class="dunhint" id="dunhint" data-testid="dun-hint">' + STR.hint.def + '</div>';
    return o;
  }
  function side(S, r, F) {
    const vs = DUN.visibleMons(F, r.at), d = DUN.sight(F, r.at);
    let o = '<div class="dunside" data-testid="dun-side"><b>' + STR.side.see + '</b>';
    if (!vs.length) o += '<div class="sub">' + STR.side.none + '</div>';
    vs.slice(0, 5).forEach((m) => { o += '<div class="dunmon' + (m.st === 'chase' ? ' hot' : '') + '" data-testid="dun-mon">' + enIco(m.foes[0], 20) + '<span>' + esc(DUN.monName(m)) + '</span><small>' + tx(STR.side.away, { n: d[DUN.idx(F, m.x, m.y)] }) + '・' + (m.boss ? STR.side.boss : STR.st[m.st] || STR.st.home) + '</small></div>'; });
    if (F.heard) o += '<b style="margin-top:6px">' + STR.side.heard + '</b><div class="sub" data-testid="dun-heardline">' + tx(F.heard.list.length ? STR.side.heardLine : STR.side.heardNone, { n: F.heard.list.length, t: (F.t || 0) - F.heard.t }) + '</div>';
    const run = r.run || { silver: 0, eq: 0, kills: 0 };
    return o + '<b style="margin-top:8px">' + STR.side.run + '</b><div class="sub" data-testid="dun-run">' + tx(STR.side.runLine, { s: run.silver, e: run.eq, k: run.kills }) + '</div></div>';
  }
  function curPanel(S, r, F, id) {
    const at = DUN.atStair(r), k = at.includes('down') ? (r.at.f + 1 < DUN.total(id) ? 'down' : 'downEnd') : at.includes('up') ? (r.at.f > 0 ? 'upDeep' : 'up') : null;
    const c = DUN.idx(F, r.at.x, r.at.y), kind = k ? (k.startsWith('down') ? 'down' : 'up') : F.cell[c] === '2' ? 'room' : 'road';
    let o = '<div class="duncur" data-testid="dun-cur"><div class="dunbig">' + ico('pl_' + S.origin, '你', 64) + '</div>';
    o += '<div class="duntext"><b>' + STR.kind[kind] + '</b><span>' + STR.desc[k || kind] + '</span></div><div class="dunacts">';
    if (DUN.canDown(r, id)) o += btn('down', STR.btn.down, 'dun-down');
    if (DUN.canUp(r)) o += btn('up', STR.btn.up, 'dun-up');
    o += at.length ? btn('out', tx(STR.btn.out, { m: Math.round(STP.outH * (r.at.f + 1) * 60) }), 'dun-out', false, 'gold') : btn('out', STR.btn.outNo, 'dun-out', true);
    // 你能做的事（4.6）與照明（5.2）；沒東西可用的不出鈕
    const B = STR.btn, T = STR.tip, L = r.light;
    o += btn('wait', B.wait, 'dun-wait', false, '', T.wait);
    o += btn('listen', B.listen, 'dun-listen', false, '', tx(T.listen, { n: DUN.hearOf() }));
    if (DUN.lightOf(r)) o += btn('dark', B.dark, 'dun-dark', false, '', T.dark);
    else if (DUN.canLight(r)) o += btn('light', B.light, 'dun-light-on', false, '', tx(T.light, { l: L.lantern, t: L.torch }));
    if (!L.torch && DUN.torchOk()) o += btn('torch', B.torch, 'dun-torch', false, '', T.torch);
    if (G._k.countItem('meat')) o += btn('meat', B.meat, 'dun-meat', false, '', T.meat);
    if (G._k.countItem('trap')) o += btn('trap', B.trap, 'dun-trap', false, '', T.trap);
    return o + '</div></div>';
  }

  function uiAct(v) {
    const [a, b] = String(v).split(':');
    switch (a) {
      case 'start': return DUN.start();
      case 'shortcut': return DUN.shortcut();
      case 'go': { const p = b.split(','); return DUN.go(+p[0], +p[1]); }
      case 'down': return DUN.down();
      case 'up': return DUN.up();
      case 'out': return DUN.out();
      case 'wait': return DUN.wait();
      case 'listen': return DUN.listen();
      case 'dark': return DUN.dark();
      case 'light': return DUN.light();
      case 'torch': return DUN.torch();
      case 'meat': return DUN.drop('meat');
      case 'trap': return DUN.drop('trap');
    }
    return false;
  }
  // 滑過格子：提示列顯示步數、時間、疲累
  document.addEventListener('mouseover', (ev) => {
    const box = document.getElementById('dunhint'); if (!box) return;
    const el = ev.target.closest && ev.target.closest('[data-dh]');
    box.textContent = el ? el.getAttribute('data-dh') : STR.hint.def;
  });

  window.SHL_DUNUI = { sceneHtml, uiAct, on: DUN.on };
})();
