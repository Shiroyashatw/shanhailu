/* 《山海錄》DEV-ART3-f 立體場景的「大地方分區」：一個畫面只擺一個分區，畫面邊緣有出口、角落有城內示意圖（只在 ?art=3；資料在 SHL_STAGE3D_DATA.DISTRICT）。
 * 須在 js/ui_local3d_hit.js 之後載入；接 SHL_LOCAL3D._x 的 onBuild／onLayout。
 * ・出口：擺設表那一張畫一個巷口／門洞（兩根柱、橫楣、匾、燈籠、往外延伸的一段夾牆），DOM 一個點擊框 exit-<目的分區>（寫著通往哪裡），腳下有「可互動」的亮環。
 *   畫不畫、鎖不鎖全照原本那顆按鈕（js/black.js 的 black-alley、black-street）：按鈕不在＝不畫；按鈕 disabled＝鎖著（沒有亮環）、原因抄按鈕的 title。
 *   點了＝點原本那顆按鈕（規則照舊，這裡不判、不算時間）。原本的按鈕留在原處（角落的小鈕），一樣可點。
 * ・換分區的演出：先結算（點按鈕；js/ui.js 的重畫先擋著，hold()）→ 主角在舊畫面走到出口、走出畫面邊緣，畫面淡暗 → 放行重畫 → 新分區從對應的那一邊走進來站定、淡亮。
 *   約 1 秒；?fx=0、選單「趕路演出：不演」直接換（主角一樣站在進來的那一邊）；點一下、空白鍵、Esc 跳過。
 * ・城內示意圖：場景左上角一張小圖（DOM），分區的方塊、相接的線，所在的那一塊標出來；點方塊＝走那個出口（跨兩格以上直接過去，不演）。
 *   出口不在（沒聽說過）的方塊不畫；鎖著的方塊是灰的、寫原因。只有一個分區的地方（灰窯鎮）不顯示。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !SD || !S3 || !SD.DISTRICT) return;
  const G = () => window.SHL, K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, mode = () => (window.SHL_TRIP ? window.SHL_TRIP.mode() : 'full');
  const px = (v) => Math.round(v) + 'px', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const btn = (tid) => document.querySelector('[data-testid="' + tid + '"]');
  const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
  const SX = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] }, ARROW = { e: '→', w: '←', n: '↑', s: '↓' };
  let HOLD = false;
  const h0 = L3.hold; L3.hold = () => HOLD || !!(h0 && h0());   // 換分區時先結算、演完才重畫（跟 js/ui_local3d_hit.js 的演出同一個關卡）

  // 這個地點屬於哪一個分區表（不是分區的地點＝null）
  const distOf = (loc) => { const ST = SITES(), d = ST && SD.DISTRICT[ST.areaOf(loc)]; return d && d.parts[loc] ? d : null; };
  // 出口的狀態：照原本那顆按鈕（不在＝null）
  const stateOf = (e) => { const b = btn(e.act); return b ? { b, lock: !!b.disabled || b.classList.contains('dis'), why: b.getAttribute('title') || '' } : null; };
  // 從 a 到 b 要走哪幾個出口（廣度優先；出口照資料，不看按鈕）
  function route(d, a, b) {
    const seen = { [a]: [] }, Q = [a];
    while (Q.length) { const p = Q.shift(); if (p === b) return seen[p]; d.exits.filter((e) => e.from === p && !seen[e.to]).forEach((e) => { seen[e.to] = seen[p].concat([e]); Q.push(e.to); }); }
    return null;
  }
  const backOf = (d, e) => d.exits.find((x) => x.from === e.to && x.to === e.from);
  // 進到新分區站哪：回程出口往裡兩步（from＝出口外一步，走進來的起點）
  function entryOf(d, e, L) {
    const b = backOf(d, e); if (!b) return null;
    const [sx, sz] = b.out || SX[b.side];
    return { loc: e.to, p: [b.at[0] - sx * 2.4, b.at[1] - sz * 2.4], from: [b.at[0] + sx * 1.6, b.at[1] + sz * 1.6], L };
  }

  // ================== 出口的樣子：巷口／門洞 ==================
  // 在自己的座標裡蓋（+x＝往外、巷子往那邊延伸），再轉到 e.out（沒寫＝出口那一邊）：門口朝鏡頭的（out 朝北）看得進門洞
  function gateway(W, e) {
    const T = X.T(), Gp = new T.Group(), pal = W.pal, a = e.at, out = e.out || SX[e.side], th = Math.atan2(-out[1], out[0]), c = Math.cos(th);
    const near = Math.abs(c) < 0.3 ? 0 : c > 0 ? 1 : -1;   // 本地 z 的哪一邊離鏡頭近（那一邊的夾牆矮，看得進巷子）
    const brick = X.matC(W, 'lanewall', () => X.phong({ map: X.rep('brick', pal) })), cap = X.matC(W, 'wallcap', () => X.phong({ map: X.rep('stone', pal) }));
    const wood = X.matC(W, 'wood', () => X.phong({ map: X.rep('timber', pal) })), tile = X.matC(W, 'extile', () => X.phong({ color: 0x1e242c }));
    const add = (geo, m, x, y, z) => { const o = X.mesh(geo, m); o.position.set(x, y, z); Gp.add(o); return o; };
    // 往外延伸的一段夾牆、地上一片暗
    [-1, 1].forEach((k) => { const h = near && k === near ? 1.1 : 2.6; add(X.boxU(4.6, h, 0.4), brick, 2.3, h / 2, k * 1.3); add(X.boxU(4.7, 0.12, 0.56), cap, 2.3, h + 0.06, k * 1.3); });
    add(X.boxU(0.4, 2.6, 3.0), brick, 4.6, 1.3, 0);   // 巷子盡頭一堵（往裡看是暗的、不是空地）
    const dk = new T.Mesh(new T.PlaneGeometry(4.6, 2.2), new T.MeshBasicMaterial({ color: 0x06070a, transparent: true, opacity: e.look === 'lane' ? 0.62 : 0.4, depthWrite: false }));
    dk.rotation.x = -Math.PI / 2; dk.position.set(2.4, 0.02, 0); dk.renderOrder = 1; Gp.add(dk);
    // 兩根柱、橫楣、一道小簷、匾（朝裡）
    [-1, 1].forEach((k) => { add(X.boxU(0.42, 2.9, 0.42), e.look === 'lane' ? brick : wood, 0, 1.45, k * 1.15); add(X.boxU(0.58, 0.2, 0.58), cap, 0, 0.1, k * 1.15); });
    add(new T.BoxGeometry(0.3, 0.28, 2.9), wood, 0, 2.78, 0);
    const rf = add(new T.BoxGeometry(0.95, 0.12, 3.3), tile, 0, 3.0, 0); rf.rotation.z = 0.22;
    add(new T.BoxGeometry(0.18, 0.16, 3.4), cap, 0, 3.1, 0);
    const pc = SD.art.cnv(36, 12), g = pc.getContext('2d'); g.fillStyle = '#1a120c'; g.fillRect(0, 0, 36, 12); g.fillStyle = '#c9a24a'; g.fillRect(1, 1, 34, 10); g.fillStyle = e.look === 'lane' ? '#3a1a16' : '#24364e'; g.fillRect(2, 2, 32, 8);
    g.fillStyle = '#ecd684'; [8, 18, 28].forEach((x) => { g.fillRect(x - 2, 4, 5, 1); g.fillRect(x, 3, 1, 6); });
    const pm = X.matC(W, 'explaque:' + e.look, () => X.phong({ map: X.tx(pc) }));
    add(new T.BoxGeometry(0.06, 0.42, 1.3), [pm, pm, wood, wood, wood, wood], -0.18, 2.4, 0);
    // 燈籠：門洞裡側一盞（夜裡亮；跟場景裡別的燈籠一樣晃）
    Gp.add(X.prop(W, ['hang', -0.4, 2.55, 0.95], 77));
    Gp.position.set(a[0], 0, a[1]); Gp.rotation.y = th; W.scene.add(Gp); Gp.updateMatrixWorld(true);
    const w = (x, z) => { const v = new T.Vector3(x, 0, z).applyMatrix4(Gp.matrixWorld); return [v.x, v.z]; }, cs = [w(-0.6, -1.5), w(-0.6, 1.5), w(1.0, -1.5), w(1.0, 1.5)], rc = w(-0.9, 0);
    const box = [Math.min(...cs.map((q) => q[0])), 0, Math.min(...cs.map((q) => q[1])), Math.max(...cs.map((q) => q[0])), 3.2, Math.max(...cs.map((q) => q[1]))];
    const o = { key: 'exit:' + e.to, g: Gp, box, stand: null, meshes: [], ring: { visible: false, rx: 1.25, rz: 1.1, cx: rc[0] - a[0], cz: rc[1] - a[1] }, ex: e };
    Gp.traverse((m) => { if (m.isMesh && m !== dk) o.meshes.push(m); });
    W.hit.objs[o.key] = o;
    return o;
  }
  X.onBuild.push((W) => {
    W.exits = [];
    if (!W.hit) return;
    Object.keys(SD.DISTRICT).forEach((c) => { const d = SD.DISTRICT[c]; d.exits.forEach((e) => { if (d.parts[e.from].area === W.a) W.exits.push(gateway(W, e)); }); });
  });

  // ================== 每次排版：出口的點擊框、示意圖 ==================
  function onLayout(C) {
    const W = C.W, S = C.S, el = C.el, H = W.hit; if (!H || X.walking()) return;   // 走動時點擊框都藏著（.lc-walk）：不重排
    H.extra = [];
    const d = distOf(S.loc), shown = {};
    (W.exits || []).forEach((o) => {
      const e = o.ex, here = !!d && e.from === S.loc, st = here ? stateOf(e) : null;
      if (here || !d) { if (here || o.vis === undefined) o.vis = !!st; }   // 不在分區上（鎮外的小地點）時照上一次看到的（巷口不會一下有一下沒有）
      o.g.visible = !!o.vis; o.ring.visible = !!st && !st.lock;
      let h = el.querySelector('[data-testid="exit-' + e.to + '"]');
      if (!st) { if (h) h.remove(); return; }
      shown[e.to] = st;
      if (!h) { h = document.createElement('div'); h.setAttribute('data-testid', 'exit-' + e.to); el.appendChild(h); }
      h.className = 'o3hit lc3ex' + (st.lock ? ' lock' : '');
      h.setAttribute('data-o3', o.key); h.setAttribute('data-o3k', 'exit'); h.setAttribute('data-o3for', 'exit-' + e.to); h.setAttribute('data-exit', e.to); h.setAttribute('data-side', e.side);
      h.setAttribute('tabindex', '0'); h.setAttribute('role', 'button');
      const note = st.lock ? '' : st.why;
      h.setAttribute('aria-label', '往' + e.label + (st.lock ? '（' + st.why + '）' : ''));
      if (st.lock) h.setAttribute('aria-disabled', 'true'); else h.removeAttribute('aria-disabled');
      h.innerHTML = '<span class="lc3exl">' + (e.side === 'w' ? ARROW.w + ' ' : '') + '<b>' + esc(e.label) + '</b>' + (e.side !== 'w' ? ' ' + ARROW[e.side] : '') + (st.lock ? '<em>鎖</em>' : '') + '</span>' +
        '<span>' + (note ? '<span>' + esc(note) + '</span>' : '') + '<span>點＝走過去</span>' + (st.lock ? '<span><i class="red">' + esc(st.why) + '</i></span>' : '') + '</span>';
      const r = X.rectOf(W, o.box), w = Math.max(r.w, 56), hh = Math.max(r.h, 56);
      h.style.left = px(r.x + r.w / 2 - w / 2); h.style.top = px(r.y + r.h / 2 - hh / 2); h.style.width = px(w); h.style.height = px(hh);
      const lb = h.firstChild, lw = lb.offsetWidth, hx = r.x + r.w / 2 - w / 2; lb.style.left = px(clamp(w / 2, lw / 2 + 4 - hx, X.VW - 4 - lw / 2 - hx));   // 名牌不出畫面
      if (!st.lock) H.extra.push(o);
    });
    map(C, d, shown);
  }
  function map(C, d, shown) {
    const el = C.el, S = C.S;
    let m = el.querySelector('[data-testid=dmap]');
    if (!d || Object.keys(d.parts).length < 2) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('div'); m.className = 'lc3map'; m.setAttribute('data-testid', 'dmap'); el.appendChild(m); }
    const CW = 74, CH = 30, GX = 22, ids = Object.keys(d.parts), here = S.loc;
    const xs = ids.map((p) => d.parts[p].at[0]), ys = ids.map((p) => d.parts[p].at[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const pos = (p) => [(d.parts[p].at[0] - x0) * (CW + GX), (d.parts[p].at[1] - y0) * (CH + GX)];
    let h = '<b class="lc3mt">' + esc(d.name) + '</b><div class="lc3mg" style="width:' + px((Math.max(...xs) - x0 + 1) * (CW + GX) - GX) + ';height:' + px((Math.max(...ys) - y0 + 1) * (CH + GX) - GX) + '">';
    const drawn = {};
    d.exits.forEach((e) => {   // 相接的線（一對只畫一條）
      const k = [e.from, e.to].sort().join('|'); if (drawn[k]) return; drawn[k] = 1;
      const a = pos(e.from), b = pos(e.to), x = Math.min(a[0], b[0]) + CW / 2, y = Math.min(a[1], b[1]) + CH / 2;
      h += '<i style="left:' + px(x) + ';top:' + px(y) + ';width:' + px(Math.abs(b[0] - a[0]) || 2) + ';height:' + px(Math.abs(b[1] - a[1]) || 2) + '"></i>';
    });
    ids.forEach((p) => {
      const [x, y] = pos(p), on = p === here, path = on ? [] : route(d, here, p), first = path && path[0] && shown[path[0].to] && path[0].from === here ? shown[path[0].to] : null;
      if (!on && (!path || !first)) return;   // 出口不在（沒聽說過）：不畫這一塊
      const lock = !on && first.lock, why = lock ? first.why : '';
      h += '<button class="lc3mb' + (on ? ' on' : '') + (lock ? ' dis' : '') + '" data-testid="dmap-' + p + '"' + (on ? ' aria-current="true"' : ' data-exit="' + p + '"') + (lock ? ' disabled' : '') +
        ' title="' + esc(on ? '你在這裡' : lock ? why : '點＝走過去') + '" style="left:' + px(x) + ';top:' + px(y) + ';width:' + px(CW) + ';height:' + px(CH) + '">' + esc(d.parts[p].name) + (lock ? '<small>' + esc(why) + '</small>' : '') + '</button>';
    });
    m.innerHTML = h + '</div>';
  }

  // ================== 換分區 ==================
  function press(tid) { const b = btn(tid); if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); }
  function fade(el, to, dur, delay, done) {
    let f = document.querySelector('.lc3fade');
    if (!f) { f = document.createElement('div'); f.className = 'lc3fade'; f.setAttribute('data-testid', 'exit-fade'); document.body.appendChild(f); }
    if (el) { const r = el.getBoundingClientRect(); Object.assign(f.style, { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }); }
    const from = getComputedStyle(f).opacity;
    const an = f.animate([{ opacity: from }, { opacity: to }], { duration: dur * 1000, delay: (delay || 0) * 1000, fill: 'forwards' });
    if (done) an.onfinish = () => f.remove();
  }
  function go(to) {
    const C = X.cur(), g = G(), S = g && g.state; if (!C || !S || HOLD || X.walking() || (L3.hold && L3.hold())) return false;
    const d = distOf(S.loc); if (!d || to === S.loc || !d.parts[to]) return false;
    const path = route(d, S.loc, to), st = path && path.length && stateOf(path[0]); if (!st || st.lock) return false;
    const k = (mode() === 'fast' ? 0.5 : 1) * (L3._exit.slow || 1), anim = S3.fx && mode() !== 'off' && path.length === 1;
    if (!anim) {   // 不演、跨兩格以上：直接過去（一格一格點原本的按鈕；哪一格不成就停）
      for (const e of path) { if (g.state.loc !== e.from) break; const b = stateOf(e); if (!b || b.lock) break; X.entry = entryOf(d, e, 0); if (X.entry) X.entry.from = null; press(e.act); }
      return true;
    }
    const e = path[0], W = C.W, pre = Object.assign({}, S);
    HOLD = true;
    try { press(e.act); } catch (er) { HOLD = false; throw er; }
    if (g.state.loc !== e.to) { HOLD = false; X.entry = null; const k0 = K(); if (k0) k0.emit(); return false; }   // 不成（規則擋下）：照原本按鈕的結果
    C.S = pre;   // 舊畫面演完之前照舊排（js/ui_local3d.js layout 讀 CUR.S）
    const [sx, sz] = e.out || SX[e.side], p0 = [W.pc.position.x, W.pc.position.z], out = [e.at[0] + sx * 3.4, e.at[1] + sz * 3.4], len = Math.hypot(e.at[0] - p0[0], e.at[1] - p0[1]) + 3.4, L = clamp(len * 0.045, 0.45, 0.7) * k;
    fade(C.el, 1, L * 0.4, L * 0.6);
    X.walkPts([p0, e.at, out], L, () => {
      X.entry = entryOf(d, e, 0.45 * k);
      HOLD = false; const k0 = K(); if (k0) k0.emit();
      fade(null, 0, 0.3 * k, 0.05 * k, true);
    });
    return true;
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target && ev.target.closest && ev.target.closest('.lc3 [data-exit]'); if (!t || !X.cur()) return;
    ev.preventDefault(); ev.stopPropagation();
    if (t.getAttribute('aria-disabled') === 'true' || t.disabled) return;
    go(t.getAttribute('data-exit'));
  });

  X.onLayout.unshift(onLayout);   // 排在互動層前面：出口的亮環跟其他物件同一批（W.hit.extra）
  L3._exit = {
    go, slow: 1,   // slow：測試截連拍用（演出放慢幾倍）
    // 測試用：這裡是哪個分區、出口（看得見嗎、鎖著嗎、原因、畫面上的框、亮環）、示意圖的方塊
    state() {
      const C = X.cur(); if (!C) return null;
      const W = C.W, d = distOf(C.S.loc), r = (q) => q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h) };
      return { district: d ? d.name : null, here: C.S.loc, area: W.a, hold: HOLD,
        exits: (W.exits || []).map((o) => ({ to: o.ex.to, side: o.ex.side, shown: o.g.visible, ring: o.ring.visible, rect: r(X.rectOf(W, o.box)), dom: !!C.el.querySelector('[data-testid="exit-' + o.ex.to + '"]') })),
        map: Array.from(C.el.querySelectorAll('[data-testid^="dmap-"]')).map((b) => ({ id: b.getAttribute('data-testid').slice(5), on: b.classList.contains('on'), dis: !!b.disabled, why: b.title })),
        pc: [Math.round(W.pc.position.x * 100) / 100, Math.round(W.pc.position.z * 100) / 100] };
    },
  };
})();
