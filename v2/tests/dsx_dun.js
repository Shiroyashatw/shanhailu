// V2-UD 東山的地城：十二神道（入口、三層、供對開門得小像、供錯神像下座打開門、壁畫與碑、殘碑、念名字或打無名神、委託、回地面）、
// 水府（入口、雨天水高／晴天水低、高台、游水慢不能打會冷、避水蓑、水閘、蚌床、大鯢、贓物還天星、委託）；存讀檔；截圖（DSX_SHOT 有設才拍）；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.DSX_SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const fail = [], out = {};
  const shot = async (name, js) => { if (!SHOT) return; try { const v = await p.evaluate(js || (() => 0)); if (v !== undefined) console.log('shot', name, JSON.stringify(v)); } catch (e) { fail.push('截圖 ' + name + ' 擺不好：' + e.message.split('\n')[0]); return; } await p.evaluate(() => { closePanel(); headClose(); dunSee(); UI.refresh(); }); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.getElementById('facban'); if (b) b.innerHTML = ''; }); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const run = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { fail.push('丟錯 ' + e.message.split('\n').slice(0, 4).join(' | ')); return {}; } fail.push(...r.fail); Object.assign(out, r.out || {}); return r; };
  await p.evaluate(() => {
    closePanel();
    window.T = {
      at(hour, d) { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); },
      rest() { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); P.cold = 0; },
      peace() { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; },
      opt(re) { const h = HEAD; if (!h || !h.opts) return false; const o = h.opts.find(x => re.test(x.label)); headClose(); if (!o) return false; o.fn(); return true; },
      kill(e) { fightOpen(e, 1); for (let i = 0; i < 300 && !e.dead && e.hp > 0; i++) { T.rest(); attack(P, e); } try { fightEnd(); } catch (er) {} return !!(e.dead || e.hp <= 0); },
      npc(id) { return S.ents.find(e => e.def === id && !e.dead); },
      talk(id, act, arg) { const e = T.npc(id); interactPanel(e); const H = HEAD && HEAD.on && HEAD.on[act]; if (H) H.call(HEAD, arg); const l = HEAD && HEAD.line; headClose(); return [!!H, l]; }
    };
    T.rest(); T.at(10, 3); P.gold = 500; P.lv = Math.max(P.lv || 1, 20);
  });

  // 1. 十二神道：入口在空桑古廟供桌旁；接社正的委託；下去
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('miaoqun', 38, 28); npcSync();
    ok(OB[K(...DSX_SD.in)] === O.DSX_SDGATE, '空桑古廟沒有往神道的石板');
    ok(findPath(null, 38, 31, 38, 27, 20000), '石板走不到');
    const h = T.npc('ds_head'); ok(h, '社正不在');
    if (h) { P.x = h.x + 1; P.y = h.y; if (!passable(P.x, P.y)) { const q = freeNear(h.x, h.y); P.x = q[0]; P.y = q[1]; }
      const [had, line] = T.talk('ds_head', 'dsx_qtake', 'sd'); ok(had && /神道/.test(line || ''), '社正沒給神道的委託 ' + line);
      ok(dsxQ('sd') && dsxQ('sd').status === 'active', '委託沒接上 ' + JSON.stringify(dsxQ('sd'))); }
    P.x = 38; P.y = 27; return { fail, out };
  });
  await shot('sd_entrance', () => { P.x = 36; P.y = 26; });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.DSX_FORCE = { sdGod: ['yin', 'chen'] };
    P.x = 38; P.y = 26; mapStepped(); ok(T.opt(/下去/), '踩上石板沒問要不要下去');
    ok(mapId() === 'dsxsd1', '沒下到神道 ' + mapId()); T.rest();
    const F = sdLayout(1), U = sdUpAt(1), A = sdGateAt(1);
    ok(OB[K(...U.mural)] === O.DSX_MURAL && OVAR[K(...U.mural)] === DS_BR.indexOf('yin'), '入口房沒有這層神的壁畫');
    ok(OB[K(...A.door)] === O.DSX_SDDOOR && OB[K(...A.god)] === O.DSX_GOD && OB[K(...A.offer)] === O.DSX_OFFER && OB[K(...A.stele)] === O.DSX_SDSTELE, '守門房擺設不齊');
    ok(findPath(null, P.x, P.y, A.offer[0], A.offer[1] + 1, 40000), '入口走不到供台');
    ok(S.cont && Object.values(S.cont).some(c => c.items.some(it => it.id === 'meat')), '這一層找不到神愛的東西（寅神：肉）');
    ok(S.ents.some(e => e.k === 'mon' && ['dsx_ash', 'ds_idol', 'dsx_xiao'].includes(e.mon)), '神道裡沒怪');
    ODEF[O.DSX_SDSTELE].use(...A.stele, K(...A.stele)); ok(new RegExp('愛' + ITEMS.meat.n).test(SAYS.map(s => s.el.textContent).join('')), '碑上沒寫愛什麼');
    // 殘碑
    const fk = sdFragK(1); ok(fk >= 0 && OB[fk] === O.DSX_FRAG, '第一層沒有殘碑');
    interactObj(fk % MW, (fk / MW) | 0); ok(sdSt().frag[1] === 1 && OVAR[fk] === 1, '拿不到殘碑');
    // 供對：門開、得小像
    addItem('meat', 1); P.x = A.offer[0]; P.y = A.offer[1] + 1; ODEF[O.DSX_OFFER].use(...A.offer, K(...A.offer));
    ok(T.opt(new RegExp('供上' + ITEMS.meat.n)), '供台沒列出生肉');
    ok(sdSt().g[1] === 1 && OB[K(...A.door)] === O.DYDN && countItem('dsx_fig_yin') === 1, '供對了門沒開或沒小像');
    T.peace(); return { fail, out };
  });
  await shot('sd_floor1', () => { P.lights = { dsx: { until: S.t + 999, add: 3 } }; const A = sdGateAt(1); P.x = A.offer[0] - 1; P.y = A.offer[1] + 2; });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    // 小像只帶一尊才靈
    const k = DS_GOD.yin[2], v0 = affixSum(k); addItem('dsx_fig_chen', 1); const v1 = affixSum(k); takeItems('dsx_fig_chen', 1);
    out.fig = [v0, v1]; ok(v0 > v1, '一尊小像沒加成，或兩尊還加 ' + out.fig);
    // 下第二層：供錯 → 神像下座、打倒後門開、沒有小像
    const A1 = sdGateAt(1); P.x = A1.door[0]; P.y = A1.door[1]; mapStepped(); ok(T.opt(/下到/), '石門後沒有樓梯');
    ok(mapId() === 'dsxsd2', '沒下到第二層'); T.peace(); T.rest();
    const A = sdGateAt(2); addItem('bread', 1); P.x = A.offer[0]; P.y = A.offer[1] + 1; ODEF[O.DSX_OFFER].use(...A.offer, K(...A.offer)); T.opt(new RegExp('供上' + ITEMS.bread.n));
    const g = S.ents.find(e => e.mon === 'dsx_sdgod' && !e.dead);
    ok(sdSt().g[2] === 'f' && g && OVAR[K(...A.god)] === 12, '供錯了神像沒下座');
    out.godHp = g && g.hp; ok(g && T.kill(g), '下座的神打不死');
    ok(sdSt().g[2] === 2 && OB[K(...A.door)] === O.DYDN && !countItem('dsx_fig_chen'), '打倒守關神門沒開，或給了小像');
    const fk = sdFragK(2); interactObj(fk % MW, (fk / MW) | 0); ok(sdSt().frag[2] === 1, '第二層殘碑拿不到');
    P.x = A.door[0]; P.y = A.door[1]; mapStepped(); T.opt(/下到/); ok(mapId() === 'dsxsd3', '沒下到第三層');
    const B = S.ents.find(e => e.mon === 'dsx_wuming' && !e.dead); ok(B && B.boss && B.clear === 'dsxsd', '第三層沒有無名神');
    T.peace(); if (B) B.dead = 0; return { fail, out };
  });
  await shot('sd_boss', () => { P.lights = { dsx: { until: S.t + 999, add: 3 } }; const B = S.ents.find(e => e.mon === 'dsx_wuming'); for (const e of S.ents) if (e.k === 'mon' && e !== B) e.dead = 1; P.x = B.x - 2; P.y = B.y; if (!passable(P.x, P.y)) { const q = freeNear(B.x, B.y); P.x = q[0]; P.y = q[1]; } return [P.x, P.y, B.x, B.y, B.dead, mapId(), OB[K(P.x, P.y)], GR[K(P.x, P.y)]]; });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.rest();
    // 先試打一場無名神（另開一份，不動這一輪）：打得死、有古供器
    const b2 = spawnFoe('dsx_wuming', P.x, P.y + 1); out.bossHp = b2.hp; const okb = T.kill(b2); ok(okb && sdSt().boss === 1, '無名神打不死或沒記下');
    sdSt().boss = 0; S.gitems = [];
    // 拼殘碑念名字：無名神坐回去、委託達成
    const fk = sdFragK(3); interactObj(fk % MW, (fk / MW) | 0); ok(Object.keys(sdSt().frag).length === 3, '三片殘碑沒齊');
    const U = sdUpAt(3); P.x = U.name[0]; P.y = U.name[1] + 1; const v0 = countItem('dsx_vessel');
    ODEF[O.DSX_SDSTELE].use(...U.name, K(...U.name)); ok(T.opt(/司歲/), '碑座沒有念名字');
    ok(sdSt().named === 1 && !S.ents.some(e => e.mon === 'dsx_wuming' && !e.dead) && countItem('dsx_vessel') === v0 + 1, '念了名字無名神還在，或沒古供器');
    ok(dsxQ('sd').status === 'done', '委託沒達成 ' + dsxQ('sd').status);
    ok(S.codex && S.codex.includes('c_dsx_sui'), '沒記見聞「司歲」');
    // 回地面（上樓兩次 + 第一層出口）
    for (const f of [3, 2]) { const c = cellXY(sdLayout(f).up); P.x = c[0]; P.y = c[1]; mapStepped(); T.opt(/上到/); }
    const c1 = cellXY(sdLayout(1).up); P.x = c1[0]; P.y = c1[1]; mapStepped(); T.opt(/回地面/);
    ok(mapId() === 'miaoqun' && P.x === DSX_SD.out[0] && P.y === DSX_SD.out[1], '回不到空桑古廟 ' + mapId());
    const h = T.npc('ds_head'); if (h) { const rep0 = S.ds.rep, g0 = P.gold; const [had] = T.talk('ds_head', 'dsx_qgive', 'sd'); ok(had && P.gold > g0 && S.ds.rep > rep0 && !S.quests.some(q => q.id === 'dsx_q_sd' && q.status !== 'claimed' && q.status !== 'closed'), '交差不對 ' + JSON.stringify(dsxQ('sd'))); }
    // 下一輪：重新開始（門關上、殘碑歸位）
    S.t += 1440 * 7; P.x = 38; P.y = 26; mapStepped(); T.opt(/下去/);
    ok(mapId() === 'dsxsd1' && sdSt().g[1] === undefined && !sdSt().frag[1] && OB[K(...sdGateAt(1).door)] === O.DSX_SDDOOR, '過了七天神道沒換一輪');
    dunRecall(); ok(mapId() === 'miaoqun', '回城符回不到廢廟群');
    window.DSX_FORCE = null; return { fail, out };
  });

  // 2. 水府
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.at(10); window.ZD_FORCE = { rain: 0 }; gotoMap('zhendong', 18, 48); npcSync(); T.rest();
    ok(OB[K(...DSX_SF.mouth)] === O.DSX_SFMOUTH, '無皋村海邊沒有水府洞口');
    ok(findPath(null, 18, 48, DSX_SF.back[0], DSX_SF.back[1], 90000), '從屯田走不到水府洞口');
    const t = T.npc('zd_tunwei'); if (t) { P.x = t.x + 1; P.y = t.y; if (!passable(P.x, P.y)) { const q = freeNear(t.x, t.y); P.x = q[0]; P.y = q[1]; } }
    const [had, line] = T.talk('zd_tunwei', 'dsx_qtake', 'sf'); ok(had && dsxQ('sf') && dsxQ('sf').status === 'active', '屯田校尉沒給水府的委託 ' + line);
    P.x = DSX_SF.back[0]; P.y = DSX_SF.back[1]; return { fail, out };
  });
  await shot('sf_entrance', () => { P.x = DSX_SF.back[0]; P.y = DSX_SF.back[1]; });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    P.x = DSX_SF.mouth[0]; P.y = DSX_SF.mouth[1]; mapStepped(); ok(T.opt(/下去/), '洞口沒問要不要下去');
    ok(mapId() === 'dsxsf1', '沒下到水府'); for (const e of S.ents) if (e.k === 'mon' && e.mon !== 'dsx_ni') e.dead = 1; T.rest();
    const at = (x, y) => sfAt(x, y), chA = at(20, 11), hiN = at(30, 3);
    // 晴天：水低，高台上不去；蚌摸得到
    ok(!sfHigh(1) && !sfHigh(2), '晴天水位不是低的');
    P.x = at(20, 12)[0]; P.y = at(20, 12)[1];   // 水道南緣，南邊一格就是高台
    let moved = tryMove(0, 1); ok(!moved && P.y === at(20, 12)[1], '晴天攀上了高台');
    const t0 = S.t; P.x = at(16, 11)[0]; P.y = at(16, 11)[1]; tryMove(1, 0); out.dryStep = S.t - t0;
    const cl = at(...SF_THING.clams[0]); P.x = cl[0]; P.y = cl[1] + 1; interactObj(cl[0], cl[1]); ok(countItem('dsx_pearl') === 1, '晴天摸不到蚌');
    // 扳水閘：北邊的水漲起來，蚌摸不到、北高台上得去
    const gt = at(...SF_THING.gate); P.x = gt[0] - 1; P.y = gt[1]; interactObj(...gt); T.opt(/提起來/);
    ok(sfSt().gate === 1 && sfHigh(2) && !sfHigh(1), '水閘沒讓北邊水位反過來');
    const c2 = at(...SF_THING.clams[1]); P.x = c2[0]; P.y = c2[1] + 1; interactObj(c2[0], c2[1]); ok(countItem('dsx_pearl') === 1, '水高了還摸得到蚌');
    // 北高台：從水道（北區）游上去、開箱拿避水蓑
    P.x = at(27, 3)[0]; P.y = at(27, 3)[1]; ok(tryMove(1, 0) && GR[K(P.x, P.y)] === G.DSX_SFH, '水漲了還游不上北高台');
    const hc = at(...SF_THING.hiChest); P.x = hc[0] - 1; P.y = hc[1]; interactObj(...hc);
    ok(PANEL || S.cont[K(...hc)], '高台的箱子打不開'); const c = S.cont[K(...hc)]; ok(c && c.items.some(it => it.id === 'dsx_shuiyi'), '高台箱子裡沒有避水蓑');
    if (c) { c.items = c.items.filter(it => it.id !== 'dsx_shuiyi'); addItem('dsx_shuiyi', 1); } closePanel();
    interactObj(...gt); T.opt(/放下/); ok(sfSt().gate === 0, '水閘放不回去');
    // 下雨：主水道水漲、游得慢、不能打、會冷；避水蓑不冷
    window.ZD_FORCE = { rain: 1 }; sfSync(); ok(sfHigh(1) && GR[K(...chA)] === G.DSX_SFC, '下雨主水道水沒漲');
    P.x = at(16, 11)[0]; P.y = at(16, 11)[1]; const t1 = S.t; tryMove(1, 0); out.wetStep = S.t - t1; ok(out.wetStep >= DSX_SF.swim && out.wetStep > out.dryStep, '游水沒比走泥慢 ' + out.dryStep + '/' + out.wetStep);
    P.eq.head = null; out.coldSwim = coldRate(); ok(out.coldSwim >= DSX_SF.cold, '泡在水裡不冷 ' + out.coldSwim);
    P.eq.head = 'dsx_shuiyi'; out.coldCoat = coldRate(); ok(out.coldCoat < DSX_SF.cold, '穿避水蓑游水還冷 ' + out.coldCoat); P.eq.head = null;
    const lc = S.ents.find(e => e.mon === 'dsx_leech' && !e.dead) || spawnFoe('dsx_leech', P.x + 1, P.y); lc.dead = 0; lc.x = P.x + 1; lc.y = P.y; const hp0 = lc.hp;
    tryMove(1, 0); ok(lc.hp === hp0, '在水裡還打得了');
    // 水高：從水道游上南高台、走近路到大鯢窩
    P.x = at(20, 12)[0]; P.y = at(20, 12)[1]; ok(tryMove(0, 1), '雨天游不上南高台');
    ok(findPath(null, P.x, P.y, ...at(32, 20), 20000), '南高台走不到大鯢窩的近路');
    // 大鯢：打得死、委託達成；寶箱有府珠
    T.rest(); const n = S.ents.find(e => e.mon === 'dsx_ni' && !e.dead); ok(n && n.boss, '沒有大鯢'); if (n) { P.x = n.x - 1; P.y = n.y; ok(T.kill(n), '大鯢打不死'); }
    ok(dsxQ('sf').status === 'done', '水府委託沒達成');
    const bc = S.cont[K(...at(...SF_THING.chestB))], lt = S.cont[K(...at(...SF_THING.loot))];
    ok(bc && bc.items.some(it => it.id === 'dsx_pearl') && lt && lt.items.some(it => it.id === 'dsx_loot'), '寶箱或贓物箱不對');
    addItem('dsx_loot', 1);
    // 出洞
    const up = at(...SF_THING.up); P.x = up[0]; P.y = up[1]; mapStepped(); T.opt(/爬出去/); ok(mapId() === 'zhendong', '爬不出水府');
    window.ZD_FORCE = { rain: 0 }; return { fail, out };
  });
  // 截圖：水低、水高
  await shot('sf_dry', () => { window.ZD_FORCE = null; SHL_TIME._force({ wx: 'clear' }); P.lights = { dsx: { until: S.t + 99999, add: 3 } }; S.t += 1440 * 10; P.x = DSX_SF.mouth[0]; P.y = DSX_SF.mouth[1]; mapStepped(); const h = HEAD; headClose(); h.opts[0].fn(); for (const e of S.ents) if (e.k === 'mon' && e.mon !== 'dsx_snail') e.dead = 1; const c = sfAt(20, 4); P.x = c[0]; P.y = c[1] + 1; });
  await shot('sf_boss_wet', () => { SHL_TIME._force({ wx: 'rain' }); sfSync(); const n = S.ents.find(e => e.mon === 'dsx_ni'); n.dead = 0; n.hp = 50; const q = sfAt(37, 20); P.x = q[0]; P.y = q[1]; for (const e of S.ents) if (e.mon === 'dsx_leech') e.dead = 0; });
  await shot('sf_channel_wet', () => { const c = sfAt(22, 11); P.x = c[0]; P.y = c[1]; });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.ZD_FORCE = { rain: 0 }; dunRecall(); ok(mapId() === 'zhendong', '水府的回城不對');
    const st = T.npc('zd_star'); if (st) { P.x = st.x + 1; P.y = st.y; if (!passable(P.x, P.y)) { const q = freeNear(st.x, st.y); P.x = q[0]; P.y = q[1]; } }
    const g0 = P.gold; const [had] = T.talk('zd_star', 'dsx_loot'); ok(had && P.gold === g0 + 25 && !countItem('dsx_loot'), '贓物還不了天星');
    const g1 = P.gold; T.talk('zd_tunwei', 'dsx_qgive', 'sf'); ok(P.gold > g1, '水府交差沒錢');
    // 說明頁
    const hp = helpPages(); const txt = JSON.stringify(hp); ok(/十二神道/.test(txt) && /水府/.test(txt), '說明頁沒寫地城');
    // 存檔
    sdSt().named = 1; addItem('dsx_fig_yin', 1); P.x = 104; P.y = 41; save(); return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), named: S.dsx && S.dsx.sd.named, fig: countItem('dsx_fig_yin'), mouth: OB[K(...DSX_SF.mouth)] === O.DSX_SFMOUTH }; });
  if (!(r2.okk && r2.map === 'zhendong' && r2.named === 1 && r2.fig >= 1 && r2.mouth)) fail.push('讀檔後不對 ' + JSON.stringify(r2));
  // 敵人與圖示截圖
  await shot('dsx_foes_icons', () => {
    closePanel(); const ids = ['dsx_ash', 'dsx_xiao', 'dsx_sdgod', 'dsx_wuming', 'dsx_leech', 'dsx_snail', 'dsx_ni'];
    const its = Object.keys(ITEMS).filter(k => /^dsx_/.test(k)), cv = document.createElement('canvas'); cv.width = 900; cv.height = 300; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#222'; g.fillRect(0, 0, 900, 300); ids.forEach((id, i) => g.drawImage(charSprite(FOE_SPR[id]), 10 + i * 100, 10, 64, 64));
    its.forEach((id, i) => { const c = itemIcon16(id); if (c) g.drawImage(c, 10 + (i % 14) * 60, 110 + ((i / 14) | 0) * 60, 48, 48); });
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:900px;height:300px;image-rendering:pixelated'; document.body.appendChild(cv);
  });
  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'dsx_dun ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
