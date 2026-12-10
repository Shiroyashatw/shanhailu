// V2-QD 生活玩法收尾：8 道菜（照料做得出、悟得出或客棧教）、番薯丟進營火烤、雞蛋與新食材的味性、蚯蚓接 fishWormChance、
// 農田夾住的山豬與血腥味引來的野獸死後能剝皮、剝下的生肉（含良品）切成餌、異獸肉不切。用法：node v2/tests/cook.js [--shots]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    DYN_ON = false; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear' });
    S.tide = { next: 1e9, start: 0, end: 0 }; S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500;
    const keep = () => { P.sat = 50; P.fat = 0; P.hp = maxHp(); };
    // 1. 味性：25 種料都在表裡
    const mats = ['meat', 'beast_meat', 'river_fish', 'yam', 'bread', 'mush_stone', 'red_zhi', 'ginger', 'mint', 'ye_cai', 'sweet_potato', 'corn', 'millet', 'soybean', 'pumpkin', 'radish', 'cabbage', 'scallion', 'chili', 'fish_small', 'fish_carp', 'fish_eel', 'fish_silver', 'fish_red', 'egg'];
    ok(mats.every(id => CK.peng.mats[id] && ITEMS[id]), '缺味性：' + mats.filter(id => !CK.peng.mats[id] || !ITEMS[id]));
    ok(JSON.stringify(CK.peng.mats.egg) === '[["bao",1],["bu",1]]', '雞蛋味性不對');
    // 2. 營火邊做：先自己試出來（悟出），再照方子做
    const fireAt = () => { S.fires = [{ x: P.x + 1, y: P.y, until: S.t + 600 }]; fireSync(); };
    const cook = (place, input, lead, method) => { const c = craftNew('peng', place); c.input = input; if (lead) c.lead = lead; if (method) c.method = method; const pl = craftPlan(c); return { pl, c }; };
    // 找一塊野外空地
    let sx = 40, sy = 40; while (!(passable(sx, sy) && passable(sx + 1, sy) && !inTown(sx, sy) && !campBan(sx, sy))) { sx++; if (sx > MW - 5) { sx = 5; sy++; } }
    P.x = sx; P.y = sy; fireAt();
    addItem('sweet_potato', 3); addItem('corn', 2); addItem('millet', 4); addItem('pumpkin', 1); addItem('meat', 3); addItem('chili', 1);
    addItem('pot_walk', 1); addItem('fish_small', 1); addItem('scallion', 1); addItem('radish', 1);
    let x = cook('fire', { sweet_potato: 1 }, 'none', 'kao');
    ok(x.pl.out === 'r_ck_sp' && x.pl.learn && x.pl.learn.id === 'r_ck_sp', '番薯烤：沒悟出烤番薯，是 ' + x.pl.out);
    keep(); craftMake(x.c); ok(countItem('r_ck_sp') === 1 && learned().includes('r_ck_sp'), '烤番薯沒做出來');
    x = cook('fire', { meat: 1 }, 'none', 'kao'); ok(x.pl.out === 'ration', '生肉烤還是烤肉乾糧：' + x.pl.out);
    x = cook('fire', { corn: 2 }, 'none', 'kao'); ok(x.pl.out === 'r_ck_corn' && x.pl.n === 2, '玉米餅：' + x.pl.out + ' ×' + x.pl.n); keep(); craftMake(x.c); ok(countItem('r_ck_corn') === 2, '玉米餅沒有兩塊');
    x = cook('fire', { millet: 2 }, 'none', 'kao'); ok(x.pl.out === 'bread' && x.pl.n === 2, '粟餅不是乾餅 ×2：' + x.pl.out); const b0 = countItem('bread'); keep(); craftMake(x.c); ok(countItem('bread') === b0 + 2, '粟餅沒做出乾餅');
    x = cook('fire', { pumpkin: 1, millet: 1 }, 'none', 'zhu'); ok(x.pl.out === 'r_ck_nangua' && !x.pl.why.length, '南瓜粥：' + x.pl.out + ' ' + x.pl.why);
    // 客棧教的三道：沒學過做不出名字
    x = cook('fire', { meat: 1, chili: 1 }, 'none', 'kao'); ok(x.pl.out === 'cf_food', '辣子肉沒學就做出來了：' + x.pl.out);
    x = cook('fire', { fish_small: 1, scallion: 1 }, 'none', 'zhu'); ok(x.pl.out === 'cf_food', '魚湯沒學就做出來了：' + x.pl.out);
    // 3. 客棧的灶：教三道、醃白菜一次四份
    const FUR = (() => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.FURNACE && ZN[k] === BIDX.hy_inn) return [k % MW, (k / MW) | 0]; })();
    P.x = FUR[0]; P.y = FUR[1] + 1; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 600; keep();
    const inn = craftNew('peng', 'hy_inn'), teach = craftTeachable(inn).map(R => R.id);
    ok(['r_ck_fish', 'r_ck_luobo', 'r_ck_lazi', 'r_ck_stew', 'r_ck_ginger'].every(id => teach.includes(id)), '客棧教的不對：' + teach);
    for (const id of ['r_ck_fish', 'r_ck_luobo', 'r_ck_lazi']) craftLearn(inn, id);
    ok(['r_ck_fish', 'r_ck_luobo', 'r_ck_lazi'].every(id => learned().includes(id)), '學不會');
    x = cook('hy_inn', { meat: 1, chili: 1 }, 'none', 'kao'); ok(x.pl.out === 'r_ck_lazi', '辣子肉（烤）：' + x.pl.out);
    x = cook('hy_inn', { meat: 1, radish: 1 }, 'none', 'zhu'); ok(x.pl.out === 'r_ck_luobo', '蘿蔔燉肉：' + x.pl.out);
    x = cook('hy_inn', { fish_small: 1, scallion: 1 }, 'none', 'zhu'); ok(x.pl.out === 'r_ck_fish', '魚湯：' + x.pl.out); keep(); craftMake(x.c); ok(countItem('r_ck_fish') === 1, '魚湯沒做出來');
    addItem('fish_carp', 1); addItem('ginger', 1); const fc = craftNew('peng', 'hy_inn'); craftFill(fc, 'r_ck_fish'); ok(fc.input.fish_carp === 1 && fc.input.ginger === 1, '魚湯照方子填料（挑身上有的魚與薑）：' + JSON.stringify(fc.input));
    addItem('cabbage', 1); addItem('salt', 1);
    x = cook('hy_inn', { cabbage: 1 }, 'salt', 'yan'); ok(x.pl.out === 'r_ck_yanbai' && x.pl.n === 3, '醃白菜：' + x.pl.out + ' ×' + x.pl.n);
    keep(); craftMake(x.c); const pk = S.jw && S.jw.pk && S.jw.pk[S.jw.pk.length - 1];
    ok(pk && pk.out === 'r_ck_yanbai' && pk.n === 4, '醃白菜一次不是四份：' + JSON.stringify(pk));
    ok(S.log.filter(l => /多出一份/.test(l.t)).length === 1, '白菜多一份加了不只一次');
    // 4. 番薯丟進營火：背包有「丟進營火烤」、營火選單有一項
    P.x = sx; P.y = sy; fireAt(); const sp0 = countItem('sweet_potato'), it = P.inv.find(i => i.id === 'sweet_potato');
    ok(itemActs(it).some(a => a[0] === 'ck_roast'), '背包沒有「丟進營火烤」');
    keep(); ckRoast(); ok(countItem('sweet_potato') === sp0 - 1 && countItem('r_ck_sp') === 2, '營火烤番薯沒成');
    S.fires = []; fireSync(); ok(!itemActs(it).some(a => a[0] === 'ck_roast'), '沒火也能烤');
    const sat0 = P.sat; useItem(P.inv.findIndex(i => i.id === 'r_ck_sp')); ok(P.sat > sat0, '烤番薯吃了不飽');
    // 5. 蚯蚓：翻土照 fishWormChance
    const W0 = fishWormChance; fishWormChance = () => 1; const w0 = countItem('worm');
    addItem('hoe', 1); const pl = { m: mapId(), x: sx + 1, y: sy, own: 'wild', till: 0, crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0 };
    keep(); fmTill(pl, true); ok(countItem('worm') === w0 + 1, '翻土沒照 fishWormChance 給蚯蚓'); fishWormChance = () => 0; const pl2 = Object.assign({}, pl, { x: sx, y: sy + 1 }); keep(); fmTill(pl2, true); ok(countItem('worm') === w0 + 1, 'fishWormChance=0 還挖到'); fishWormChance = W0;
    // 6. 農田夾住的山豬、血腥味引來的狼：打死留屍體能剝
    S.traps = S.traps || []; const tr = { m: mapId(), x: sx + 2, y: sy }; S.traps.push(tr); fmBoarTrap(pl, tr);
    const boar = S.ents.find(e => e.mon === 'boar' && e.trapW); ok(!!boar, '野豬沒夾住');
    if (boar) { killEnt(boar, P); ok(isCorpse(boar), '夾住的山豬死了沒屍體'); P.x = boar.x - 1; P.y = boar.y; addItem('hunt_knife', 1); const m0 = countItem('meat'); keep(); skinAt(boar); ok(countItem('meat') > m0, '夾住的山豬剝不出肉'); }
    const L = LAIRS.find(l => FOE[l.m] && FOE[l.m].beast);
    if (L) { const c = { x: L.x, y: L.y }; const n0 = S.ents.length; for (let i = 0; i < 300 && S.ents.length === n0; i++) bloodScent(c); const e = S.ents.slice(n0).find(e => e.smell); ok(!!e, '血腥味沒引來野獸');
      if (e) { killEnt(e, P); ok(isCorpse(e) || !peltOf(FOE[e.mon]), '血腥味引來的死了沒屍體'); } }
    // 7. 生肉切成餌（良品也行）、異獸肉不切
    takeItems('meat', countItem('meat')); addItem('meat', 1, 0, 'blue'); const mi = P.inv.find(i => i.id === 'meat');
    ok(itemActs(mi).some(a => a[0] === 'fish_bait'), '良品生肉沒有「切成餌」'); const b1 = countItem('bait_meat'); fishCutBait(); ok(countItem('bait_meat') === b1 + 4 && !countItem('meat'), '良品生肉切不了');
    addItem('beast_meat', 1); ok(!itemActs(P.inv.find(i => i.id === 'beast_meat')).some(a => a[0] === 'fish_bait'), '異獸肉也能切');
    // 8. 圖示都有自己的
    ok(['r_ck_sp', 'r_ck_corn', 'r_ck_fish', 'r_ck_luobo', 'r_ck_lazi', 'r_ck_nangua', 'r_ck_yanbai'].every(id => ICONS[ITEMS[id].ic] && ICONS[ITEMS[id].ic][0].every(r => r.length === 8) && ICONS[ITEMS[id].ic][0].length === 8), '圖示缺或不是 8×8');
    return fail;
  });
  if (process.argv.includes('--shots')) {
    const dir = path.resolve(__dirname, '../../shots'); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(() => { closePanel(); const ids = ['r_ck_sp', 'r_ck_corn', 'bread', 'r_ck_fish', 'r_ck_luobo', 'r_ck_lazi', 'r_ck_nangua', 'r_ck_yanbai'];
      document.body.insertAdjacentHTML('beforeend', `<div id="ckshow" style="position:fixed;left:0;top:0;z-index:999;background:#1a1612;padding:16px;display:flex;gap:18px;font:16px sans-serif;color:#eee">${ids.map(id => `<div style="text-align:center"><img src="${itemIconURL(id)}" style="width:96px;height:96px;image-rendering:pixelated"><br>${ITEMS[id].n}</div>`).join('')}</div>`); });
    await p.screenshot({ path: dir + '/qd_icons.png', clip: { x: 0, y: 0, width: 1000, height: 150 } });
    await p.evaluate(() => { document.getElementById('ckshow').remove(); const FUR = (() => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.FURNACE && ZN[k] === BIDX.hy_inn) return [k % MW, (k / MW) | 0]; })();
      P.x = FUR[0]; P.y = FUR[1] + 1; addItem('fish_carp', 1); addItem('ginger', 1); craftPanel('peng', 'hy_inn'); PANEL.c.input = { fish_carp: 1, ginger: 1 }; PANEL.c.method = 'zhu'; renderPanel(); });
    await p.screenshot({ path: dir + '/qd_craft.png' });
  }
  console.log(r.length ? 'FAIL\n' + r.join('\n') : 'cook: all ok');
  console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'no console errors');
  await b.close(); process.exit(r.length || errs.length ? 1 : 0);
})();
