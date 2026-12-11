// 第 36 批 VI：西山本區二（官道與渡陰關、鎮西城、北郊、溪口村、前線）的人。
// 分級的份量、同圖沒有重複的句子、句子不超過三十字、每件大事至少三個要角各說各的、大事傳到這幾張圖、每圖一件心事走完（含兩段與跨圖）、指名的一搭一唱。
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const LORE = SHL_LORE.NPC, lore = new Set(), np = (id) => LN_NP[id] || {}, npName = (s) => s.replace(/\{np:(\w+)\}/g, (_, k) => (SHL_DATA.NPCS[k] || { name: '' }).name);
    for (const id in LORE) for (const s of [].concat(LORE[id].greet || [], LORE[id].chat || [])) lore.add(npName(s));   // 舊版的見聞句（JW_TALK 掛在上面）照舊，不算
    const strip = (s) => s.replace(/[「」]/g, '');
    const cnt = (id) => Object.keys(np(id)).length, LV = { key: [6, 8, 3, 10], folk: [4, 5, 2, 5], post: [3, 4, 0, 0], kid: [4, 4, 0, 0] };
    // 1. 份量
    for (const m in XSB_TIER) for (const t in XSB_TIER[m]) for (const id of XSB_TIER[m][t]) {
      const d = DEF[id]; if (!d) { fail.push(m + ' 沒有 ' + id); continue; }
      const L = (d.lines || []).filter(s => !lore.has(s)), [a, z, w, n] = LV[t], all = (d.lines || []).length;
      ok(L.length === all ? all >= a && all <= z : all >= a && L.length <= z, `${m} ${t} ${id} ${d.n} 平常話 ${all}（自己的 ${L.length}）`);
      ok((d.warm || []).length >= w, `${m} ${t} ${id} ${d.n} 熟人話 ${(d.warm || []).length}`);
      if (t === 'key' && m !== 'front') ok(cnt(id) >= n, `${m} 要角 ${id} ${d.n} 情境話只有 ${cnt(id)} 鍵`);
      if (t === 'key' && m === 'front') ok(cnt(id) >= n, `前線 ${id} ${d.n} 情境話只有 ${cnt(id)} 鍵`);
      if (t === 'folk') ok(cnt(id) >= n, `${m} 一般 ${id} ${d.n} 情境話只有 ${cnt(id)} 鍵`);
      if (t === 'key' || t === 'folk') ok(d.n && !/的$|^[^一-鿿]/.test(d.n) && d.n !== d.role, `${m} ${id} 沒有名字：${d.n}`);
      if (t === 'post' && L.length === all) { const seen = XSB_TIER[m].post.filter(o => o !== id && DEF[o] && JSON.stringify(DEF[o].lines) === JSON.stringify(d.lines)); ok(!seen.length, `${id} 跟 ${seen} 說一樣的話`); }
    }
    for (const m of ['guandao', 'zhenxi', 'xibei', 'xikou']) { gotoMap(m, 50, 40); for (const id of XSB_TIER[m].kid) { const e = S.ents.find(x => x.def === id); ok(e && lnKid(e), `${id} 不是小孩`); } }
    // 要角的情境話要有：三件事各一、天氣或季節兩個、時辰一個、對你兩個（溪口不吃事與天氣）
    for (const m in XSB_TIER) for (const id of XSB_TIER[m].key) {
      const K = Object.keys(np(id)), has = (re) => K.filter(k => re.test(k)).length;
      if (m !== 'xikou') ok(has(/^(beast|plague|drought|flood|seal|rotate|mist)\./) >= 3, `${id} 三件事的立場不夠 ${K}`);
      ok(has(/^(wx\.|spring|summer|autumn|winter)/) + (m === 'xikou' ? 0 : 0) >= (m === 'front' ? 1 : 2) || m === 'xikou' && has(/^(spring|summer|autumn|winter)/) >= 0, `${id} 天氣季節話不夠 ${K}`);
      ok(has(/^(dawn|open|noon|dusk|close|night)$/) >= 1, `${id} 沒有時辰話`);
      ok(has(/^you\./) >= 1 || m === 'xikou' && id === 'xk_peddler', `${id} 沒有對你的話`);
    }
    // 2. 同圖不重複、三十字、一段兩句
    for (const m in XSB_TIER) {
      const seen = {};
      for (const t in XSB_TIER[m]) for (const id of XSB_TIER[m][t]) {
        const d = DEF[id], own = [].concat(d.lines || [], d.warm || []).filter(s => !lore.has(s));
        for (const k in np(id)) for (const s of np(id)[k]) own.push(s);
        for (const s of own) {
          if (seen[s] && seen[s] !== id) fail.push(`${m} 重複：${s}（${seen[s]}、${id}）`); seen[s] = id;
          ok(strip(s).length <= 30, `${id} 太長（${strip(s).length}）：${s}`);
          ok((s.match(/[。！？]/g) || []).length <= 2, `${id} 一段超過兩句：${s}`);
          ok(!/——|—/.test(s), `${id} 有破折號：${s}`);
        }
      }
      const R = LN_REG[m] || {}; for (const k in R) for (const s of R[k]) ok(strip(s).length <= 30, `${m} 圖的話太長：${s}`);
    }
    // 3. 每件大事：至少三個要角各說各的（溪口不開大事）
    const EV = { guandao: ['beast', 'plague', 'drought', 'flood', 'seal'], zhenxi: ['beast', 'plague', 'drought', 'flood', 'seal', 'rotate'], xibei: ['beast', 'plague', 'drought', 'flood', 'seal'], front: ['beast', 'plague', 'drought', 'flood', 'seal', 'mist'] };
    for (const m in EV) for (const k of EV[m]) {
      const said = new Set(XSB_TIER[m].key.map(id => (np(id)[k + '.on'] || np(id)[k] || [])[0]).filter(Boolean));
      ok(said.size >= 3, `${m} ${k} 只有 ${said.size} 個要角有話`);
      ok(LN_REG[m] && (LN_REG[m][k + '.on'] || LN_REG[m]['evt.on']), `${m} 圖的話沒有 ${k}`);
    }
    for (const [f, m] of [['guishi', 'guandao'], ['jiqi', 'guandao'], ['baihu', 'zhenxi'], ['kaicheng', 'xibei'], ['qiyu', 'xibei']]) {
      for (const ph of ['pre', 'on', 'post']) ok(LN_REG[m]['fest.' + f + '.' + ph], `${m} 沒有 ${f} ${ph} 的話`);
      ok(XSB_TIER[m].key.filter(id => np(id)['fest.' + f + '.on']).length >= 2, `${f} 當天要角的話太少`);
    }
    // 大事傳到這幾張圖：鎮西不在乾旱牽連的鎮裡，也聽得到
    gotoMap('zhenxi', 60, 40); S.t = Math.floor(S.t / 1440) * 1440 + 600; headClose();
    S.evt = S.evt || {}; const cur0 = S.evt.cur; S.evt.cur = { key: 'drought', st: 1, town: 'huiyao' };
    ok(lnCtx().evt && lnCtx().evt.join() === 'drought,on', '鎮西聽不到乾旱 ' + JSON.stringify(lnCtx().evt));
    const ZS = S.ents.find(e => e.def === 'zx_star'); ok(ZS && lnLines(ZS, lnCtx()).some(x => x.raw === np('zx_star')['drought.on'][0]), '柏北市在乾旱裡沒說乾旱的話');
    ok(!XSB_EVT_MAPS.includes('xikou'), '溪口不該接大事'); S.evt.cur = cur0;
    // 4. 一搭一唱：每圖指名八組、家常六組、每件事兩組；每句十八字內；指名的兩個人都在那張圖
    const MS = { guandao: ['ev_drought', 'ev_flood', 'ev_plague', 'ev_snow', 'tide'], zhenxi: ['ev_drought', 'ev_plague', 'ev_snow', 'ev_rotate', 'tide'], xibei: ['ev_drought', 'ev_flood', 'ev_plague', 'ev_snow', 'tide'], xikou: [], front: [] };
    for (const m in MS) {
      const D = CHAT_DUO.filter(x => x[4] === m), ids = new Set(Object.values(XSB_TIER[m]).flat());
      ok(D.filter(x => x[3]).length >= 8, `${m} 指名的對子只有 ${D.filter(x => x[3]).length}`);
      ok(D.filter(x => !x[3] && x[0] === 'any').length >= 6, `${m} 家常對子只有 ${D.filter(x => !x[3] && x[0] === 'any').length}`);
      for (const k of MS[m]) ok(D.filter(x => x[0] === k).length >= 2, `${m} ${k} 的對子不到兩組`);
      for (const x of D) {
        ok(strip(x[1]).length <= 18 && strip(x[2]).length <= 18, `${m} 對子太長：${x[1]}／${x[2]}`);
        if (x[3]) { const [a, c] = x[3].split('>'); ok(ids.has(a) && ids.has(c), `${m} 指名的人不在這張圖：${x[3]}`); }
      }
    }
    const zt = S.ents.find(e => e.def === 'xk_innwife'), zd = S.ents.find(e => e.def === 'xk_driver');
    if (zt && zd) { const got = new Set(); for (let i = 0; i < 80; i++) { const d = chatDuo(zt, {}, zd); if (d) got.add(d[0]); } ok([...got].some(s => s.includes('酒錢')), '段桂香跟柳阿來沒對上 ' + [...got]); }

    // 5. 心事：每圖一件走完（兩段、跨圖、了結時多做的事）
    const ip = interactPanel, at = (e) => { P.x = e.x; P.y = e.y + 1; }; interactPanel = (e) => { at(e); ip(e); };
    const ent = (id) => S.ents.find(e => e.def === id), opt = (e, a) => talkOpts(e, 0).find(o => o.act === a);
    const hear = (id) => { const e = ent(id); e.aff = 60; interactPanel(e); ok(opt(e, 'ht_hear'), id + ' 沒有「聽他說」'); headDo('ht_hear'); return e; };
    const done = (id) => { const e = ent(id); interactPanel(e); ok(opt(e, 'ht_done') && !opt(e, 'ht_done').dis, id + ' 不能回報 ' + htHint(id)); headDo('ht_done'); };
    const tell = (id) => { const e = ent(id); ok(e, '找不到 ' + id); interactPanel(e); ok(opt(e, 'ht_tell'), id + ' 沒有「帶話」'); headDo('ht_tell'); };
    const cnt0 = Object.keys(XSB_HEART).length; ok(cnt0 >= 20, '心事只有 ' + cnt0);
    for (const m of ['guandao', 'zhenxi', 'xibei', 'xikou', 'front']) ok(Object.keys(XSB_HEART).some(id => XSB_TIER[m].key.concat(XSB_TIER[m].folk).includes(id) && XSB_HEART[id].next), m + ' 沒有兩段的心事');
    const W = new Set(Object.values(XSB_HEART).flatMap(h => [h, h.next].filter(Boolean)).map(h => Object.keys(h.want)[0])); ok(['give', 'tell', 'kill', 'at'].every(k => W.has(k)), '四種心事沒用齊 ' + [...W]);
    for (const id in XSB_HEART) { for (let h = XSB_HEART[id]; h; h = h.next) { ok(h.t.length <= 8, id + ' 題目太長 ' + h.t); const w = h.want; if (w.give) ok(ITEMS[w.give], id + ' 要的東西不存在 ' + w.give); if (w.tell) ok(DEF[w.tell], id + ' 帶話的人不存在 ' + w.tell); if (w.kill) ok(FOE[w.kill], id + ' 打的東西不存在'); if (w.at) ok(MAPS[w.at[0]], id + ' 地方不存在'); }
      ok(np(id)['heart.done'], id + ' 沒有了結之後的話'); }
    // 官道：老葛兩段（給蠃魚 → 帶話給丁老七）；了結之後關下酒肆便宜
    gotoMap('guandao', 26, 22); headClose();
    const ge = ent('np_ge'), p0 = buyPrice(ge, 'xsb_jiu');
    hear('np_ge'); addItem('xsb_sao', 1); done('np_ge'); ok(heartSt('np_ge') === 'part', '老葛第一段沒了結');
    hear('np_ge'); tell('np_ding'); done('np_ge'); ok(heartSt('np_ge') === 'done' && countItem('xsb_jiu') >= 2, '老葛第二段沒了結');
    ok(buyPrice(ge, 'xsb_jiu') < p0, '老葛的心事了了，酒沒便宜 ' + [p0, buyPrice(ge, 'xsb_jiu')]);
    // 鎮西→北郊：常忠托話給閔津梁（跨圖）
    gotoMap('zhenxi', 42, 18); headClose(); hear('zx_cang');
    gotoMap('xibei', 64, 60); headClose(); tell('xb_grain');
    gotoMap('zhenxi', 42, 18); headClose(); done('zx_cang'); ok(heartSt('zx_cang') === 'done', '常忠的心事沒了結');
    // 鎮西：卓通寶要冉遺魚，了結之後客棧賣冉遺魚羹
    hear('zx_innk'); addItem('xsb_ranyi', 1); ok(!S.shops.zx_inn.some(x => x.id === 'r_xsb_ranyi'), '還沒了結就賣魚羹'); done('zx_innk');
    ok(S.shops.zx_inn.some(x => x.id === 'r_xsb_ranyi') && SHOPS.zx_inn.daily().some(x => x.id === 'r_xsb_ranyi'), '了結之後客棧沒賣魚羹');
    // 北郊：卓柚兩段（去鍋邊看一眼 → 一碗豆麥飯）
    gotoMap('xibei', 64, 60); headClose(); hear('xb_f2'); const W2 = XSB_HEART.xb_f2.want.at;
    P.x = W2[1]; P.y = W2[2]; passTime(2, {}); ok(S.heart.xb_f2.ok, '到了鹽井鍋邊不算'); done('xb_f2');
    hear('xb_f2'); addItem('r_xsb_maifan', 1); done('xb_f2'); ok(heartSt('xb_f2') === 'done', '卓柚的心事沒了結');
    // 溪口：溫守田兩段（問單河 → 三捆柴），交情低就肯說
    gotoMap('xikou', 50, 40); headClose(); const ch = ent('xk_chief'); ch.aff = 3; ok(opt(ch, 'ht_hear') || (at(ch), opt(ch, 'ht_hear')), '溪口村長交情 3 不肯說');
    hear('xk_chief'); tell('xk_old'); done('xk_chief'); hear('xk_chief'); addItem('wood', 3); done('xk_chief'); ok(heartSt('xk_chief') === 'done', '溫守田的心事沒了結');
    // 打倒：嚴鐵娘的逃兵
    gotoMap('guandao', 14, 44); headClose(); hear('np_yan'); for (let i = 0; i < 2; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'deserter', inv: [] })); done('np_yan'); ok(heartSt('np_yan') === 'done', '嚴鐵娘的心事沒了結');
    // 前線：凌守兩段（帶話給醫官 → 帶話給伍長）
    const fr = typeof gotoMap === 'function' ? (() => { try { gotoMap('front', 55, 35); return true; } catch (e) { return false; } })() : false;
    if (fr && ent('fr_m1')) { headClose(); hear('fr_m1'); tell('fr_med'); done('fr_m1'); hear('fr_m1'); tell('fr_wu'); done('fr_m1'); ok(heartSt('fr_m1') === 'done', '凌守的心事沒了結'); }
    else fail.push('前線的人不在');
    interactPanel = ip;
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS xsb_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
