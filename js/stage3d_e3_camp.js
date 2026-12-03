/* 《山海錄》gdtown（製作人 2026-12-03 15:04；只在 ?art=3e、80×96 佈局；&lay=44 不生效）：棚戶 GD-12、稅卡 GD-11 的既有互動搬進灰窯鎮。
 * 位置＝town-v2-80x96.json interactables（gd12:fire／wood／look／track0、hut_gd12_stall:market、hut_gd12:bone、gd11:fire／wood／look／track0、gd11:act_look）。
 * 點了：主角先走到那一格（JSON 的互動格），再借那個地點的野外情境跑原本的動作（SHL_SITES.atSite；規則、數字、亂數都是原本那條，tests/e2e-v2gdtown.js 逐動作對荒野比）。
 * 3D 件（火塘、柴、翻找處、舊獸跡）在 js/ui_local3d_hit.js 畫（同荒野的模型）；這裡只放點擊框與火塘的小選單。小攤、通鋪＝JSON shacks 的棚屋本身。
 * 窯場柴堆 woodpile_1…3 是裝飾、gd12:wood／gd11:wood 也不是採集點（ask-dev-gather.txt；採集在 js/stage3d_e3_outside.js，不動）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay80 || !X.move) return;
  const A = SD.AREA.huiyao, LY = A.lay44, G = () => window.SHL, SX = () => window.SHL_SITES;
  // gdtown2：稅卡灶台（v2.0.6 props.gd11_cookstove.parts；現有幾何：座身、後擋＝爐棚的磚，鍋＝火塘 kettle，火口＝藥爐縫火、不投影、不加光）。面南（火口在 +z）
  const CSTOVE = { body: [0.85, 0.5, 0.7, 0.25], back: [0.85, 0.28, 0.18, 0.64, -0.26], pot: [0.24, 0.18, 0.28, 8, 0.64], mouth: [0.28, 0.16, 0.04, 0.22, 0.36], fire: 0xff6a20 };
  SD.PROPS.cookstove = (c) => {
    const { T, add, mesh, matC, phong, W } = c, br = matC("cook:brick", () => phong({ map: c.rep("brick") })), K = CSTOVE;
    add(mesh(c.boxU(K.body[0], K.body[1], K.body[2]), br), 0, K.body[3], 0); add(mesh(c.boxU(K.back[0], K.back[1], K.back[2]), br), 0, K.back[3], K.back[4]);
    add(mesh(new T.CylinderGeometry(K.pot[0], K.pot[1], K.pot[2], K.pot[3]), matC('cook:kettle', () => phong({ color: 0x2a2c30, specular: 0x444444, shininess: 25 }))), 0, K.pot[4], 0);
    const fm = phong({ color: 0x3a1408, emissive: new T.Color(K.fire), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(K.mouth[0], K.mouth[1], K.mouth[2]), fm, false), 0, K.mouth[3], K.mouth[4]); W.fires.push(fm);
  };
  // 每一件：id（JSON interactables）、site、做什麼（camp 件看 kind；建築看 bld；看稅卡看 act）
  const ITEMS = [];
  ['gd12', 'gd11'].forEach((site) => ['fire', 'wood', 'look', 'track0'].forEach((k) => ITEMS.push({ id: site + ':' + k, site, k })));
  ITEMS.push({ id: 'hut_gd12_stall:market', site: 'gd12', bld: 'gd12_0', box: 0 }, { id: 'hut_gd12:bone', site: 'gd12', bld: 'gd12_1', box: 1 }, { id: 'gd11:act_look', site: 'gd11', act: 'look' });
  // gdtown2：稅卡灶台＝野外營火的烹食面板（openCraft peng）、藥爐＝野外的藥爐面板（openFurnace）。站 JSON 互動格（approach）才做
  // stoveC（mumi 2026-12-03 20:43 選 C）：站上就能用——fac 讓引擎把這兩件當設施（不用先生火、不用帶藥爐與水囊）；材料照扣，柴水不扣
  ITEMS.push({ id: 'gd11:cookstove', site: 'gd11', k: 'cookstove', fac: 'peng' }, { id: 'gd11:medstove', site: 'gd11', k: 'medstove', fac: 'yao' });
  ITEMS.forEach((it) => { const q = LY.interactables.find((x) => x.id === it.id) || {}, P = q.prop && LY.props.find((x) => x.id === q.prop); it.cell = q.cell; it.name = q.name;
    if (P) { const f = P.footprint, x0 = f.c0 - LY.O[0], z0 = f.r0 - LY.O[1]; it.fb = [x0, P.base_y, z0, x0 + f.w, P.base_y + P.height, z0 + f.d]; } });   // 點擊框＝JSON 佔地×高
  // 火塘的小選單（同荒野火塘選單的四件：生火／添柴、烹食、露宿；烹食＝營火的烤肉乾糧，跟荒野行動列下方那張卡同一個 craft）
  const COOK = 'r_ra';
  const lit = (site) => { const S = G().state; return !!S.fire && S.fireAt === site; };
  function fireMenu(site) {
    const R = window.SHL_DATA.RECIPES.find((r) => r.id === COOK);
    return [lit(site) ? { k: 'addWood', label: '添柴', note: '柴 ×' + (G().countItem('wood') + G().countItem('wood_wet')) } : { k: 'lightFire', label: '生火', note: '柴 2・火折子' },
      { k: 'cook', label: R.name, note: lit(site) ? R.eff : '需營火', off: !lit(site) || G().countItem(R.mat) < R.n }, { k: 'campSleep', label: '露宿', note: lit(site) ? '夜警' : '沒有火・回復減半' }];
  }
  const DO = { lightFire: (g) => g.lightFire(), addWood: (g) => g.addWood(1), campSleep: (g) => g.campSleep(), cook: (g) => g.craft(COOK),
    wood: (g) => g.gatherWood(), look: (g) => g.explore(), track0: (g) => g.gather('track'), cookstove: (g) => g.openCraft('peng'), medstove: (g) => g.openFurnace() };

  const C3 = () => { const C = X.cur(); return C && C.W && C.W.a === 'huiyao' && C.W.A.lay80 && C.S.scene === 'town' && C.S.loc === 'huiyao' && !C.S.townTab ? C : null; };
  const out = { items: ITEMS, last: null };
  // 做：借那個地點的野外情境（js/sites.js atSite）
  function act(it, k) {
    const run = it.bld ? (g) => g.setTab(it.bld) : it.act ? () => SX().act(it.act) : DO[k || it.k];
    const pin = X.move.pcCell(), ok = SX().atSite(it.site, run, it.fac);
    if (ok && G().state.siteHome) out.pin = pin;   // gdtown2：面板開著時畫的是那個地點（主角擺到地點站位）；回到鎮上時放回原本站的互動格
    out.last = { id: it.id, k: k || it.k || it.bld || it.act, ok };
    return ok;
  }
  // 走：站到 JSON 的互動格才做（JSON 沒給互動距離，就站上那一格）
  function go(id, k) {
    const C = C3(), it = ITEMS.find((q) => q.id === id); if (!C || !it) return false; closeMenu();
    const c = X.move.pcCell(), a = it.cell;
    if (c[0] === a[0] && c[1] === a[1]) return act(it, k);
    return !!X.move.goTo([a], { dest: a, intent: { text: it.name }, then: () => act(it, k) });
  }

  // 火塘小選單
  let MENU = null;
  function closeMenu() { if (MENU) { MENU.remove(); MENU = null; } }
  function openMenu(C, it, e) {
    closeMenu(); const m = MENU = document.createElement('div'); m.className = 'o3menu'; m.setAttribute('data-testid', 'gdt-menu'); m.setAttribute('role', 'menu');
    fireMenu(it.site).forEach((o) => { const b = document.createElement('button'); b.className = 'btn o3mi two' + (o.off ? ' off' : ''); b.setAttribute('data-testid', 'gdt-m-' + o.k); b.setAttribute('role', 'menuitem');
      b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = o.label; b.lastChild.textContent = o.note;
      b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (!o.off) go(it.id, o.k); }); m.appendChild(b); });
    C.el.appendChild(m);
    const er = C.el.getBoundingClientRect(), r = e.getBoundingClientRect();
    m.style.left = Math.round(Math.min(er.width - m.offsetWidth - 4, r.right - er.left + 8)) + 'px'; m.style.top = Math.round(Math.max(36, Math.min(er.height - m.offsetHeight - 4, r.top - er.top))) + 'px';
  }

  // 點擊框：每一件一個 DOM 框（蓋在物件的螢幕矩形上；跟著鏡頭 --cx／--cy 平移，同採集點）
  function boxOf(W, it) {
    const H = W.hit, J = SD.INTER.huiyao[it.site];
    if (it.fb) return it.fb;
    if (it.k) { const o = H && H.town3 && H.town3[it.site] && H.town3[it.site][it.k]; return o && o.box; }
    return it.bld ? J.blds[it.box] : J.spot;
  }
  X.onLayout.push((C) => {
    if (!C3()) { closeMenu(); return; }
    if (out.pin) { const q = out.pin; out.pin = null; L3._move.teleport(q[0], q[1]); }
    const W = C.W, el = C.el;
    ITEMS.forEach((it) => {
      const b = boxOf(W, it); if (!b) return;
      let e = el.querySelector('[data-testid="gdt-' + it.id + '"]');
      if (!e) { e = document.createElement('div'); e.className = 'e3g'; e.setAttribute('data-testid', 'gdt-' + it.id); e.dataset.v = it.id; e.title = it.name;
        e.addEventListener('pointerdown', (ev) => { if (ev.button !== 0) return; ev.preventDefault(); ev.stopPropagation(); if (it.k === 'fire') openMenu(X.cur(), it, e); else go(it.id); }); el.appendChild(e); }
      const r = X.rectOf(W, b); X.box(e, r.x - 4, r.y - 4, r.w + 8, r.h + 8);
    });
  });
  window.addEventListener('pointerdown', (ev) => { if (MENU && !MENU.contains(ev.target)) closeMenu(); }, true);

  Object.assign(out, { go, act, fireMenu, lit, menu: () => MENU, open: (id) => { const C = C3(), it = ITEMS.find((q) => q.id === id), e = C && C.el.querySelector('[data-testid="gdt-' + id + '"]'); if (e) openMenu(C, it, e); return !!e; } });
  L3._camp = out;
})();
