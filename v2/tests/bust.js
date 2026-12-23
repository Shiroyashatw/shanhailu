// V2-ZD 半身像與一句話：每種頭、身體、附加、神情畫得出來（不丟例外、不是空圖）；換神情像素有差；
// 不是人的 look 回退成小人放大；lookDesc 對幾個典型 look 合理且 ≤14 字；moodOf 讀得到的幾種；Alt 名牌、對話環、名冊接上了。失敗結束碼 1。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const filled = (c) => { const d = px(c); let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
    const diff = (a, b) => { const x = px(a), y = px(b); let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2] || x[i + 3] !== y[i + 3]) n++; return n; };
    const base = { head: 'short', hair: '#3a2a22', skin: 1, body: 'tunic', cloth: '#2f4a6a', pants: '#2a2733' };
    const draw = (lk, m, tag) => { try { const c = bustCanvas(lk, m); ok(c.width === 32 && c.height === 32, tag + ' 不是 32×32'); ok(filled(c) > 250, tag + ' 幾乎是空圖：' + filled(c)); return c; } catch (e) { fail.push(tag + ' 丟例外：' + e.message); return null; } };
    // 1. 每種頭、身體
    const HEADS = ['short', 'long', 'bald', 'beard', 'hood', 'helmet', 'hat', 'bun', 'topknot', 'pony', 'braid', 'twin', 'kerchief', 'douli', 'cap', 'futou', 'crown', 'furcap', 'turban', 'veil', 'nuo', 'band', 'tonsure', 'wild'];
    const BODIES = ['tunic', 'dress', 'apron', 'robe', 'armor', 'kid', 'short', 'gown', 'vest', 'furcoat', 'leather', 'plate', 'kasaya', 'rag', 'silk', 'bare', 'skirt', 'cloak', 'suoyi'];
    const hc = HEADS.map(h => draw(Object.assign({}, base, { head: h, hat: '#8a5a3a' }), 'calm', '頭 ' + h));
    const bc = BODIES.map(bd => draw(Object.assign({}, base, { body: bd, kid: bd === 'kid' ? 1 : 0, trim: '#d9b45a' }), 'calm', '身 ' + bd));
    ok(new Set(hc.filter(Boolean).map(c => c.toDataURL())).size === HEADS.length, '有兩種頭畫得一模一樣');
    ok(new Set(bc.filter(Boolean).map(c => c.toDataURL())).size === BODIES.length, '有兩種身體畫得一模一樣');
    // 2. 附加、身形、手上背上、狀態層：每一樣都畫得出來、而且跟沒加的不一樣
    const plain = bustCanvas(base, 'calm');
    const EXTRA = { beardStyle: ['stubble', 'mustache', 'goatee', 'full', 'long'], brow: ['thick', 'thin'], eye: ['narrow', 'wide', 'closed'], scar: [1], mole: [1], blush: [1], wrinkle: [1], paint: ['#c8402a'], earring: [1], hairpin: ['#e3b84a'], flower: ['#e87aa0'],
      build: ['thin', 'stout', 'tall', 'stoop'], back: ['basket', 'pack', 'pole', 'bow', 'sword', 'spear', 'shield', 'box', 'bundle', 'qin'], hand: ['staff', 'spear', 'flag', 'rod', 'pipe'],
      plume: [1], mask: [1], scarf: [1], patch: [1], yimask: [1], wet: [1], snowy: [1], dirty: [1], blood: [1], pale: [1] };
    for (const [k, vs] of Object.entries(EXTRA)) for (const v of vs) {
      const lk = Object.assign({}, base, { [k]: v }, k === 'plume' ? { head: 'helmet' } : {}), c = draw(lk, 'calm', `${k}=${v}`);
      if (c) ok(diff(c, k === 'plume' ? bustCanvas(Object.assign({}, base, { head: 'helmet' }), 'calm') : plain) > 0, `${k}=${v} 畫了跟沒畫一樣`);
    }
    // 3. 神情：八種彼此都不一樣（三個人）
    for (const lk of [base, Object.assign({}, base, { head: 'douli', beardStyle: 'full' }), Object.assign({}, base, { head: 'bun', body: 'dress', kid: 0 })]) {
      const ms = BST_MOODS.map(m => draw(lk, m, '神情 ' + m)); if (ms.some(c => !c)) continue;
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) ok(diff(ms[i], ms[j]) >= 3, `${lk.head} 的 ${BST_MOODS[i]} 跟 ${BST_MOODS[j]} 分不出來`);
    }
    ok(diff(bustCanvas(base, 'calm'), bustCanvas(base, 'calm~')) > 0, '閉眼那張跟睜眼一樣');
    { const kd = Object.assign({}, base, { body: 'kid', kid: 1 }), set = new Set(BST_MOODS.map(m => bustCanvas(kd, m).toDataURL())); ok(set.size === 4 && bustCanvas(kd, 'angry').toDataURL() === bustCanvas(kd, 'sad').toDataURL(), '孩子的臉不是平常、笑、驚訝、難過四種：' + set.size); }
    ok(bustCanvas(base, 'nonsense') === bustCanvas(base, 'calm'), '不認得的神情沒當平常');
    // 4. 不是人的：回退成小人放大，不壞
    for (const lk of [{ spr: 'wolf' }, { spr: 'hen' }, { mist: 'wraith' }, FOE_SPR.soldier_dead, { zz: 'toad' }, DEF.eb_pw ? DEF.eb_pw.look : base]) {
      const c = draw(lk, 'angry', '非人 ' + JSON.stringify(lk).slice(0, 40));
      if (c && (lk.spr || lk.mist)) { const [c2, g2] = mkc(32, 32); g2.imageSmoothingEnabled = false; g2.drawImage(charSprite(lk), 0, 0, 32, 32); ok(diff(c, c2) === 0, '非人沒回退成小人 ' + JSON.stringify(lk)); }
    }
    ok(/^data:image\/png/.test(bustURL(base, 'smile')) && /^data:image\/png/.test(faceURL(PLOOK)), 'bustURL／faceURL 不是圖');
    // 5. lookDesc
    const D = (lk, role, extra) => { DEF.__bt = Object.assign({ id: '__bt', n: role, role, look: lk, lookAsIs: 1 }, extra || {}); return lookDesc({ k: 'npc', def: '__bt' }); };   // lookAsIs：照給的樣子，不推（look_who.js）
    out.desc = [
      D({ head: 'douli', hair: '#d8d2c8', skin: 1, body: 'short', cloth: '#7a8a5a', back: 'basket', wrinkle: 1 }, '路人'),
      D({ head: 'band', hair: '#2a2018', skin: 2, body: 'leather', cloth: '#6a4a32', scar: 1 }, '鏢師'),
      D({ head: 'kerchief', hair: '#2a2622', skin: 2, body: 'bare', cloth: '#5a5048', dirty: 1 }, '窯工'),
      D(base, '天星分號掌櫃'), D({ head: 'bun', hair: '#3a2a22', skin: 0, body: 'dress', cloth: '#8a3a34' }, '路人'),
      D({ head: 'twin', hair: '#2a2018', skin: 0, body: 'kid', cloth: '#d8433b', kid: 1 }, '小孩', { job: 'kid' }),
      lookDesc(P)
    ];
    delete DEF.__bt;
    ok(out.desc[0] === '戴斗笠、背著竹簍的老人', '斗笠竹簍老人：' + out.desc[0]);
    ok(out.desc[1] === '臉上一道疤、穿皮甲的鏢師' || /^臉上一道疤.*鏢師$/.test(out.desc[1]), '有疤的鏢師：' + out.desc[1]);
    ok(/滿臉煤灰/.test(out.desc[2]) && /窯工$/.test(out.desc[2]), '滿臉煤灰的窯工：' + out.desc[2]);
    ok(/掌櫃$/.test(out.desc[3]) && /藍/.test(out.desc[3]), '舊欄位的掌櫃要講衣色：' + out.desc[3]);
    ok(/婦人$/.test(out.desc[4]), '路人女子叫婦人：' + out.desc[4]);
    ok(/(孩子|小姑娘)$/.test(out.desc[5]), '小孩：' + out.desc[5]);
    ok(out.desc.every(s => s && s.length <= 14 && s.includes('的')), '有一句超過 14 字或不成句：' + out.desc);
    const npcs = S.ents.filter(e => e.k === 'npc'); out.npcDesc = npcs.slice(0, 6).map(lookDesc);
    ok(npcs.every(e => { const s = lookDesc(e); return s && s.length <= 14; }), '這張圖上有人的一句話超過 14 字或是空的');
    // 6. moodOf：讀得到的幾種
    const e = S.ents.find(x => x.def === 'np_qian'), e0 = { aff: e.aff, st: e.st, x: e.x, y: e.y };
    e.aff = 0; ok(moodOf(e) === 'calm', '平常不是 calm：' + moodOf(e));
    e.aff = 60; ok(moodOf(e) === 'smile', '好感高不是 smile');
    e.aff = -40; ok(moodOf(e) === 'angry', '反感不是 angry');
    e.aff = 0; e.st = 'h'; ok(moodOf(e) === 'angry', '動手的不是 angry'); e.st = 'n';
    P.x = e.x + 1; P.y = e.y; P.stance = 1; ok(moodOf(e) === 'fear', '握著兵器站在旁邊，平民不怕'); P.stance = 0;
    { const w0 = P.wanted; P.wanted = 3; ok(moodOf(e) === 'surprise', '平民見了重犯不驚訝'); P.wanted = w0; }
    e.hurt = day() + 2; ok(moodOf(e) === 'sad', '在家養傷不是 sad'); delete e.hurt;
    ok(moodOf({ k: 'npc', def: 'yu_f3', aff: 0, x: 0, y: 0, st: 'n' }) === 'drunk', '帶酒來的閒漢不是 drunk');
    Object.assign(e, e0);
    // 7. 接上了：對話環上方的人頭、名冊、Alt 名牌
    P.x = e.x; P.y = e.y + 1; e.st = 'n'; interactPanel(e);
    ok(!!document.querySelector('.rgs img.rgp'), '對話環上方沒有半身像'); ok(document.querySelector('.rgs img.rgp.deb') && getComputedStyle(document.querySelector('.rgp.deb')).width === '64px', '對話框的頭像不會眨眼或大小變了'); headClose(); closePanel();
    charPanel(); PANEL.tab = 'chron'; renderPanel(); out.roster = document.querySelectorAll('.npc-seats img.npc-pt').length; ok(out.roster >= 6, '名冊沒有人頭：' + out.roster); closePanel();
    const pj = S.ents.find(x => x.def === 'np_pijiang'), pn = DEF.np_pijiang.n; DEF.np_pijiang.n = DEF.np_pijiang.role;   // 皮匠第 36 批取了名（龐六），借他裝回沒名字的
    SEE_ALL = true; out.alt = tagText(pj); SEE_ALL = false;
    ok(out.alt[0] === '皮匠' && out.alt[1] && out.alt[1] === lookDesc(pj), 'Alt 時沒名字的第二行不是樣子：' + out.alt);
    ok(!tagText(pj)[1], '沒按 Alt 也寫了樣子'); DEF.np_pijiang.n = pn;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'bust ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
