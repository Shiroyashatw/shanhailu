// V2-ZC 玩家的樣子（SPEC-V2-LOOK 第 6 節）：舊存檔的樣子＝原本的、換每一類裝備跟著變、脫掉變回來、動武在手收刀在背或腰、
// 開局面板選了存進 P.look 且重載還在、銅鏡不能改男女、連畫兩格不新建物件、白髮騎馬跪拜不丟例外。
// 用法：node v2/tests/plook.js [--shots]（--shots 另出 /tmp/claude-0/s/256272881378/scratchpad/zc/ 的截圖）
const { chromium } = require('playwright');
const path = require('path');
const SHOTS = process.argv.includes('--shots'), OUT = '/tmp/claude-0/s/256272881378/scratchpad/zc';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const ev = (f) => p.evaluate(f);

  // 1. 舊存檔（沒有 P.look）：脫光＝PLOOK；開局的鏽刃收在腰間；存讀檔後照舊
  let r = await ev(() => {
    newGame(); closePanel(); delete P.look;
    const kit = JSON.stringify(plook());
    for (const s of EQ_SLOTS) P.eq[s] = null;
    const bare = JSON.stringify(plook()), same = charSprite(plook()) === charSprite(PLOOK);
    const sv = JSON.parse(serialize()); delete sv.player.look; loadState(JSON.stringify(sv));
    return { kit, bare, base: JSON.stringify(PLOOK), same, after: JSON.stringify(plook()), has: 'look' in P };
  });
  ok(r.bare === r.base && r.after === r.base && r.same && !r.has, '舊存檔、沒裝備：樣子＝原本的紅圍巾藍衣');
  ok(r.kit === JSON.stringify(Object.assign(JSON.parse(r.base), { waist: 'knife' })), '開局的鏽刃收在腰間，其他不變：' + r.kit);

  // 2. 每一類裝備：穿上變、脫掉變回來；動武（Q）兵器在手，收刀在背或腰
  r = await ev(() => {
    newGame(); closePanel(); for (const a in P.attr) P.attr[a] = 20; for (const s of EQ_SLOTS) P.eq[s] = null; P.stance = 0;
    const base = JSON.stringify(plook()), out = [];
    const tries = [['cap', 'head', 'cap'], ['hat', 'head', 'douli'], ['straw', 'body', 'suoyi'], ['helm', 'head', 'helmet'], ['mask', 'mask', 1],
      ['cotton', 'body', 'gown'], ['leather', 'body', 'leather'], ['qiu', 'body', 'furcoat'], ['mail', 'body', 'plate'],
      ['saber', 'back', 'sword'], ['spear', 'back', 'spear'], ['axe2h', 'back', 'pl_axe'], ['hammer', 'back', 'pl_hammer'], ['bow', 'back', 'bow'], ['xk_stick', 'back', 'pl_staff'], ['blade_short', 'waist', 'knife'],
      ['buckler', 'back', 'shield'], ['offblade', 'waist', 'knife']];
    for (const [id, k, v] of tries) {
      addItem(id, 1); equip(id); const L = plook(), got = L[k];
      let armed = null; if (ITEMS[id].slot === 'main') { P.stance = 1; const A = plook(); armed = [A.hand, A.back || '', A.waist || '']; P.stance = 0; }
      unequip(slotFor(id) === 'ring1' ? 'ring1' : EQ_SLOTS.find(s => P.eq[s] === id));
      out.push({ id, ok: got === v, got, armed, back: JSON.stringify(plook()) === base });
    }
    return out;
  });
  for (const x of r) ok(x.ok && x.back, `${x.id}：穿上 ${x.got}，脫掉變回來`);
  for (const x of r.filter(x => x.armed)) ok(x.armed[0] && !x.armed[1] && !x.armed[2], `${x.id}：動武時在手上（${x.armed[0]}），背上腰間空了`);

  // 3. 品級：良品以上的胸甲腰帶是品級色、鐵盔加盔纓
  r = await ev(() => { addItem('leather', 1, 0, 'rare'); equip('leather', 'rare'); addItem('helm', 1, 0, 'legend'); equip('helm', 'legend'); const L = plook(); return { sash: L.sash, plume: L.plume }; });
  ok(r.sash === '#b984ff' && r.plume === 1, '稀有皮甲的腰帶紫、傳奇鐵盔有盔纓 ' + JSON.stringify(r));

  // 4. 同一個物件：輸入沒變回同一個；連畫兩格不重算
  r = await ev(() => { const a = plook(); draw(performance.now()); draw(performance.now() + 16); const b = plook(); P.stance = 1; const c = plook(); P.stance = 0; return { same: a === b, chg: c !== b, spr: charSprite(a) === charSprite(b) }; });
  ok(r.same && r.spr && r.chg, '裝備沒變回同一個物件（連畫兩格），動武才換');

  // 5. 開局面板：玩家開新局（不是測試）才出現；選了存進 P.look；重載後還在
  r = await ev(() => {
    window.ACT_FAST = false; newGame(); delete P.look; closePanel(); helpPanel(true);
    // 先選種族（race.js；人族）
    const race = panelEl.querySelector('h2').textContent; panelEl.querySelector('[data-act="ok"]').click();
    // 男女（pcreate.js）
    const sex = panelEl.querySelector('h2').textContent; panelEl.querySelector('[data-arg="f"]').click(); panelEl.querySelector('[data-act="ok"]').click();
    const t = PANEL && panelEl.querySelector('h2').textContent, locked = !!(PANEL && PANEL.locked), rows = panelEl.querySelectorAll('.lkp-row').length;
    const click = (a) => panelEl.querySelector(`[data-arg="${a}"]`).click();
    click(panelEl.querySelector('[data-arg^="head:"]').dataset.arg); click('hair:#7a4a2a'); click('skin:2'); click('build:thin'); click('cloth:#8a3a34'); panelEl.querySelector('[data-act="turn"]').click();
    // 樣子、名字各確定一次
    panelEl.querySelector('[data-act="ok"]').click(); panelEl.querySelector('[data-act="ok"]').click(); const next = PANEL ? panelEl.querySelector('h2').textContent : '';
    window.ACT_FAST = true; closePanel();
    const look = JSON.stringify(P.look); loadState(serialize()); const L = plook();
    return { race, sex, t, locked, rows, look, again: JSON.stringify(P.look), body: L.body, build: L.build };
  });
  ok(r.race === '你是哪一族' && r.sex === '你是男是女' && r.t === '你的樣子' && r.locked && r.rows >= 5, '開新局問族、男女、樣子（至少 5 排，要按「就這樣」）');
  ok(/"hair":"#7a4a2a","skin":2,"sex":"f","cloth":"#8a3a34","build":"thin"/.test(r.look) && r.again === r.look, '選的存進 P.look，重載還在：' + r.look);
  // 有新衣款（art_pc.js）時身體是 pc_ 開頭的那一款；沒有就是原本的 dress
  ok((r.body === 'dress' || /^pc_/.test(r.body)) && r.build === 'thin', '女身形、瘦 ' + r.body);
  r = await ev(() => { newGame(); closePanel(); return { t: PANEL, look: !!P.look }; });
  ok(!r.t, '測試開局（ACT_FAST）不出面板');

  // 6. 銅鏡：老窯客棧裡，族與男女以外都能改
  r = await ev(() => {
    const [x, y] = PL_MIRROR, o = OB[K(x, y)] === O.MIRROR, inn = BLD[ZN[K(x, y)]].id;
    P.x = x; P.y = y + 1; P.face = [0, -1]; interactKey();
    const q = (a) => panelEl.querySelector(a), t = PANEL && q('h2').textContent, no = !q('[data-act="sex"], [data-arg^="race"], [data-act="back"], #pc-name');
    const L0 = Object.assign({}, P.look), hd = [...panelEl.querySelectorAll('[data-arg^="head:"]')].pop().dataset.arg;
    for (const a of [hd, 'hair:#1e1a1e', 'skin:1', 'cloth:#c8a040']) q(`[data-arg="${a}"]`).click(); q('[data-act="ok"]').click();
    return { o, inn, t, no, hd: hd.slice(5), L0, L: P.look, pan: !!PANEL };
  });
  ok(r.o && r.inn === 'hy_inn', '銅鏡在老窯客棧');
  ok(r.t === '銅鏡' && r.no && !r.pan, 'F 開銅鏡：沒有族、男女、名字');
  ok(r.L.head === r.hd && r.L.hair === '#1e1a1e' && r.L.skin === 1 && r.L.cloth === '#c8a040' && r.L.sex === r.L0.sex && r.L.build === r.L0.build, '銅鏡改了髮、膚、衣，男女沒動');

  // 7. 白髮、騎馬、跪拜、做事動畫、倒影：不丟例外
  r = await ev(() => {
    const e0 = []; const t = (n, f) => { try { f(); } catch (x) { e0.push(n + ': ' + x.message); } };
    P.ageAdd = 30; wuLook(); const white = plook().hair === WU_HAIR;
    addItem('spear', 1); equip('spear'); P.stance = 1;
    t('draw', () => draw(performance.now()));
    t('ride', () => { for (const f of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { P.face = f; drawRider([P.x, P.y, 0], performance.now()); } });
    t('kneel', () => { const a0 = ACT; ACT = { label: CULT_KNEEL[0] }; try { if (!cultKneeling()) throw new Error('沒跪下'); drawEnt(P, [P.x, P.y, 0], performance.now()); } finally { ACT = a0; } });
    t('bust', () => bustURL(plook(), 'calm')); t('desc', () => lookDesc(P)); t('portrait', () => selfPortraitURL());
    P.ageAdd = 0; wuLook(); return { white, back: plook().hair !== WU_HAIR, e0 };
  });
  ok(r.white && r.back, '禁術白髮蓋過選的髮色，解了變回來');
  ok(!r.e0.length, '白髮、騎馬、跪拜、半身像、自畫像不丟例外 ' + r.e0.join(' | '));

  if (SHOTS) await shots(p, ev);
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();

async function shots(p, ev) {
  require('fs').mkdirSync(OUT, { recursive: true });
  const box = async (name, html) => { await ev(`(()=>{const d=document.createElement('div');d.id='t_box';d.style.cssText='position:fixed;left:0;top:0;z-index:99;background:#20303a;padding:16px;font:14px sans-serif;color:#efe6cf';d.innerHTML=${JSON.stringify(html)};document.body.appendChild(d)})()`); const el = await p.$('#t_box'); await el.screenshot({ path: OUT + '/' + name }); await ev(() => document.getElementById('t_box').remove()); };
  // gear.png：同一個人穿各類裝備（4 倍，正背面；收刀與動武）
  const html = await ev(() => {
    closePanel(); for (const a in P.attr) P.attr[a] = 20; P.look = { head: 'topknot', hair: '#3a2a22', skin: 1, sex: 'm', cloth: '#2f4a6a' }; for (const s of EQ_SLOTS) P.eq[s] = null;
    const sets = [['布衣', []], ['布帽', ['cap']], ['斗笠', ['hat']], ['蓑衣斗笠', ['straw']], ['鐵盔', ['helm']], ['棉襖', ['cotton']], ['皮甲・稀有', [['leather', 'rare']]], ['裘衣', ['qiu']], ['鐵甲＋盔', ['mail', 'helm']],
      ['長刀', ['saber']], ['長槍', ['spear']], ['開山斧', ['axe2h']], ['鐵鎚', ['hammer']], ['獵弓', ['bow']], ['短刃', ['blade_short']], ['硬木棍', ['xk_stick']], ['刀＋木盾', ['saber', 'buckler']], ['重甲長槍・傳奇', [['mail', 'legend'], ['helm', 'legend'], 'spear']]];
    let h = '<div style="display:grid;grid-template-columns:repeat(4,auto);gap:10px 22px">';
    for (const [n, ids] of sets) {
      for (const s of EQ_SLOTS) P.eq[s] = null;
      for (const x of ids) { const [id, q] = Array.isArray(x) ? x : [x]; addItem(id, 1, 0, q); equip(id, q); }
      const cell = [];
      for (const st of [0, 1]) { P.stance = st; for (const bk of [0, 1]) cell.push(`<img src="${plSprURL(plook(), bk, 4)}" style="width:64px;height:88px;image-rendering:pixelated">`); }
      h += `<div style="text-align:center;white-space:nowrap">${cell.join('')}<br>${n}<br><small>收刀正・背｜動武正・背</small></div>`;
    }
    P.stance = 0; for (const s of EQ_SLOTS) P.eq[s] = null; return h + '</div>';
  });
  await box('gear.png', html);
  // newgame.png
  await ev(() => { window.ACT_FAST = false; newGame(); delete P.look; closePanel(); helpPanel(true); });
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/newgame.png' });
  await ev(() => { for (let i = 0; i < 4; i++) panelEl.querySelector('[data-act="ok"]').click(); window.ACT_FAST = true; closePanel(); newGame(); closePanel(); UI.refresh(); });   // 選完接教學（溪口村）；截圖回灰窯鎮
  // mirror.png：客棧裡的銅鏡，再開面板
  await ev(() => { const [x, y] = PL_MIRROR; P.x = x; P.y = y + 2; P.fx = 1; zoom = 4; resize(); });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/mirror_room.png' });
  await ev(() => { const [x, y] = PL_MIRROR; P.y = y + 1; P.face = [0, -1]; interactKey(); });
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/mirror.png' });
  await ev(() => closePanel());
  // charpanel.png：背包（自畫像）
  await ev(() => { addItem('saber', 1); equip('saber'); addItem('leather', 1, 0, 'blue'); equip('leather', 'blue'); addItem('hat', 1); equip('hat'); invPanel(); });
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/charpanel.png' });
  // in_game.png：重甲長兵站在鎮上（動武）
  await ev(() => { closePanel(); for (const a in P.attr) P.attr[a] = 20; for (const s of EQ_SLOTS) P.eq[s] = null; for (const id of ['mail', 'helm', 'spear']) { addItem(id, 1); equip(id); } P.stance = 1; P.x = 85; P.y = 40; P.fx = 1; zoom = 5; resize(); });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/in_game.png' });
  // mount.png：騎馬
  await ev(() => { P.stance = 0; S.mount = Object.assign(S.mount || {}, { own: S.mount && S.mount.own || 'horse', ride: 1 }); });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/mount.png' });
  // whitehair.png
  await ev(() => { S.mount.ride = 0; P.ageAdd = 30; wuLook(); for (const s of EQ_SLOTS) P.eq[s] = null; });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/whitehair.png' });
}
