// V2-LE 面板巡檢：把每一個面板、每一頁打開截圖再關掉；檢查 Esc 關得掉、字沒超出框、沒有捲不到的內容、開著面板時公告不壓標題；
// HUD 上每一種狀態標籤強制出來，檢查都有滑過去的說明。縮圖排成對照表（sheet-*.png）。
// 用法：node v2/tests/panels.js [截圖資料夾]（給了資料夾才截圖）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], fails = [], shots = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });

  await p.evaluate(() => {
    closePanel();
    window.at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    // 找這張圖上的人；沒有就照定義做一個放在玩家旁邊（面板只要畫得出來）
    window.who = (id) => { let e = S.ents.find(x => x.def === id && !x.dead); if (!e) { e = mkNpc(DEF[id]); e.x = P.x + 1; e.y = P.y; } return e; };
    window.whoShop = (sh) => who(Object.keys(DEF).find(d => DEF[d].shop === sh));
    window.fresh = () => { closePanel(); headClose(); if (mapId() !== 'wild') gotoMap('wild', START_POS[0], START_POS[1]); else { P.x = START_POS[0]; P.y = START_POS[1]; } at(10, 3); P.law = null; lawSt(); P.wanted = 0; P.hp = maxHp(); P.sat = 80; P.fat = 10; P.gold = 300; S.arrest = null; };
    window.give = () => { for (const id of ['bread', 'pot_hp', 'saber', 'herb_zx', 'hide', 'ore_cu', 'pick']) if (ITEMS[id]) addItem(id, 2); };
    // 這一頁有沒有：字超出框、捲不到的內容、超出畫面
    window.panelCheck = () => {
      const bad = [], pr = panelEl.getBoundingClientRect(), name = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + `「${(el.textContent || '').trim().slice(0, 14)}」`;
      if (pr.left < 0 || pr.top < 0 || pr.right > innerWidth + 1 || pr.bottom > innerHeight + 1) bad.push('面板超出畫面');
      const scrollUp = (el, ax) => { for (let a = el.parentElement; a && a !== panelEl; a = a.parentElement) { const o = getComputedStyle(a)[ax]; if (o === 'auto' || o === 'scroll') return a; } return null; };
      for (const el of panelEl.querySelectorAll('*')) {
        if (el.closest('[hidden]') || el.tagName === 'CANVAS') continue;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.position === 'absolute' && el.closest('.tick')) continue;
        if ((r.right > pr.right + 1 || r.left < pr.left - 1) && !scrollUp(el, 'overflowX')) bad.push('超出右邊框 ' + name(el));
        if (r.top > pr.bottom + 1 && !scrollUp(el, 'overflowY')) bad.push('捲不到 ' + name(el));
        const clip = cs.overflowX === 'hidden' || cs.overflowY === 'hidden' || cs.overflowX === 'clip';
        if (clip && cs.textOverflow !== 'ellipsis' && el !== panelEl && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) && !/^(IMG|svg)$/.test(el.tagName)) bad.push('被裁掉 ' + name(el));
        // 一行的字比它的框寬（沒換行、沒省略號）
        if (!clip && cs.whiteSpace === 'nowrap' && cs.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 3 && el.clientWidth > 0 && el.children.length === 0) bad.push('字擠出框 ' + name(el));
      }
      return [...new Set(bad)].slice(0, 6);
    };
    // 公告壓不壓標題
    window.banCheck = () => {
      const h = panelEl.querySelector('header'); if (!h) return '';
      const r = h.getBoundingClientRect(), hit = Array.from(document.querySelectorAll('#facban .fb')).some(b => { const q = b.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
      return hit ? '公告壓在標題上' : '';
    };
    // 鬼市開著的夜裡到官道的鬥坑（照 tests/pit.js）
    window.toPit = () => { fresh(); P.gold = 500; exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(21, 3); outBack(S.t); blk().intro = 2;
      for (let sd = 1; [2, 3, 4].some(n => raidAt(n) !== null); sd++) S.seed = sd; dyTick(); dyMapSync(); P.x = 20; P.y = 64; MAPS.guandao.tick({}); };
    window.banClear = () => { const b = $('facban'); if (b) b.innerHTML = ''; };
    // 這個面板的每一頁：分頁鈕（勢力、角色、行囊、說明…）
    window.pageBtns = () => Array.from(panelEl.querySelectorAll('.tabs [data-act="pg"], .tabs [data-act="tab"], .tabs [data-act="ctab"]')).map(b => [b.dataset.act, b.dataset.arg, b.textContent.trim()]);
  });

  // 每一項：[名字, 開面板的函式]。回傳 'head' 表示是頭上按鈕／物件旁小選單（不是面板）
  const E = [
    ['行囊', () => { fresh(); give(); invPanel(); }],
    ['角色', () => { fresh(); charPanel(); }],
    ['說明', () => { fresh(); helpPanel(); }],
    ['勢力', () => { fresh(); facPanel(); }],
    ['大地圖', () => { fresh(); mapPanel(); }],
    ['醒來', () => { fresh(); wakePanel(); }],
    ['交易', () => { fresh(); give(); tradePanel(whoShop('hy_market')); }],
    ['交易-鐵鋪', () => { fresh(); give(); tradePanel(whoShop('hy_smith')); }],
    ['送禮', () => { fresh(); give(); giftPanel(whoShop('hy_market')); }],
    ['扒竊', () => { fresh(); const e = whoShop('hy_market'); e.inv = [{ id: 'bread', n: 2 }]; e.gold = 20; stealPanel(e); }],
    ['搜身', () => { fresh(); const e = whoShop('hy_market'); e.inv = [{ id: 'bread', n: 2 }]; e.gold = 20; searchPanel(e); }],
    ['打倒之後', () => { fresh(); const e = whoShop('hy_market'); e.down = { how: 'fight' }; P.x = e.x; P.y = e.y + 1; downPanel(e); return 'head'; }],
    ['箱子', () => { fresh(); give(); containerPanel(+Object.keys(S.cont).find(k => S.cont[k].free) || +Object.keys(S.cont)[0]); }],
    ['委託榜', () => { fresh(); boardPanel(); }],
    ['製作-打造', () => { fresh(); give(); craftPanel('duan', 'hy_smith'); }],
    ['製作-煉藥', () => { fresh(); give(); craftPanel('yao', 'hy_apoth'); }],
    ['製作-烹食', () => { fresh(); give(); craftPanel('peng', 'hy_inn'); }],
    ['製作-皮件', () => { fresh(); give(); craftPanel('pi', 'hy_leather'); }],
    ['製作-畫符', () => { fresh(); give(); craftPanel('fu', 'hy_shrine'); }],
    ['露宿', () => { fresh(); gotoMap('wild', 50, 40); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; campMenu(); }],
    ['鎮衙', () => { fresh(); lawPanel(who('hy_clerk')); }],
    ['盤查', () => { fresh(); const g = S.ents.find(x => x.def && DEF[x.def].guard); P.x = g.x; P.y = g.y + 1; addItem('bread', 1, 1); lawSt().w = 6; P.wanted = 1; S.arrest = g.id; lawSt().mode = 'check'; UI.arrest(g); }],
    ['牢門', () => { fresh(); const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({}); jailDoorMenu(); return 'head'; }],   // V2-BA 牢房不開面板：撞牢門的小選單
    ['前線', () => { fresh(); const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({}); for (let n = 0; n < 20 && mapId() !== 'front'; n++) jailWait(true); closePanel(); frontPanel(); }],
    ['倒下', () => { fresh(); S.over = { day: day(), cause: '野狼' }; UI.death(); }],
    ['行會', () => { fresh(); guildPanel(who(GUILD[Object.keys(GUILD)[0]].who)); }],
    ['行會-暗路', () => { fresh(); const k = Object.keys(GKL)[0]; gkPanel(who(GKL[k].who), k); }],
    ['看診', () => { fresh(); rumorPanel(who(NPCS.find(d => d.inn).id)); }],
    ['符攤', () => { fresh(); fuShopPanel(S.ents.find(e => e.k === 'npc' && DEF[e.def].priest)); }],
    ['學術', () => { fresh(); const d = Object.keys(ZHU_TEACH)[0]; wcAskPanel(who(d)); }],
    ['鑑定', () => { fresh(); identPanel(whoShop('hy_market')); }],
    ['洗貨', () => { fresh(); gotoMap('wild', 50, 40); washPanel(who('stall_heitan')); }],
    ['鴉衛線人', () => { fresh(); facS().crow = 8; const e = mkNpc(DEF.yc_crow); e.x = P.x + 1; e.y = P.y; S.ents.push(e); ycPanel(e); return 'head'; }],
    ['山會對戰表', () => { fresh(); tnPanel(); }],
    ['人位子', () => { fresh(); window.TIE_FORCE = { u: 0 }; Object.assign(spS(), { seat: 'yb_head', sup: 55, since: day(), visit: day(), here: day(), next: day() + 10, task: { k: 'tax', due: day() + 5 }, pols: {} }); spPanel(); }],
    ['從軍', () => { fresh(); gotoMap('guandao', 60, 40); milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); milPanel(who('px_bai')); }],
    ['從軍-對帳', () => { fresh(); gotoMap('guandao', 60, 40); milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); S.mil.aud = { d: day(), f: 'dawn', rows: [{ d: day(), t: '領餉 3 兩', k: '' }, { d: day(), t: '剿匪報功', k: 'lie' }], hit: { lie: 1 }, seen: 0 }; milAuditPanel(); }],
    ['白虎軍', () => { fresh(); gotoMap('zhenxi', 30, 30); bhPanel(who(Object.keys(DEF).find(d => /bh_/.test(d) && DEF[d].n) || 'bh_wu')); }],
    ['通敵事發', () => { fresh(); kaTreasonCaught(); }],
    ['軍令牌', () => { fresh(); gotoMap('guandao', 76, 24); milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); interactObj(76, 25); }],
    ['骰坊-廿一', () => { fresh(); casPanelBJ(); }],
    ['骰坊-搖錢匣', () => { fresh(); casPanelSlot(0); }],
    ['鬥坑-名冊', () => { toPit(); pitPanelRoster(); }],
    ['鬥坑-押注', () => { toPit(); pitPanelBet(); }],
    ['鬥坑-生死狀', () => { toPit(); pitPanelBoss(); }],
    ['風物委託', () => { fresh(); wjBoardPanel('liepeng_0'); }],
    ['勢力-風物', () => { fresh(); facPanel('wild'); }],
    ['勢力-見聞錄', () => { fresh(); facPanel('codex'); }],
    ['勢力-門派', () => { fresh(); facPanel('evil'); }],
    ['勢力-大事', () => { fresh(); facPanel('evt'); }],
    ['勢力-城況告示', () => { fresh(); facPanel('town', 'huiyao'); }],
    ['禁術殘頁', () => { fresh(); const id = Object.keys(SP).find(i => SP[i].req && SP[i].req.corruptMin !== undefined); P.corrupt = 30; addItem(Object.keys(ITEMS).find(k => ITEMS[k].teach === id || ITEMS[k].page === id) || 'bread', 1); wuRead(P.inv.length - 1, id); }],
    ['小地點的店', () => { fresh(); gotoMap('wild', 22, 50); give(); tradePanel(whoShop('yj15_0')); }],
    ['小地點的店-獵棚', () => { fresh(); gotoMap('wild', 22, 68); give(); tradePanel(whoShop('liepeng_0')); }],
    ['對話（頭上按鈕）', () => { fresh(); const e = whoShop('hy_market'); P.x = e.x; P.y = e.y + 1; UI.interact(e); return 'head'; }],
  ];

  const sheet = [], seen = new Set();
  for (const [nm, fn] of E) {
    let r;
    try { r = await p.evaluate(fn); } catch (e) { fails.push(`${nm}：開不起來 ${e.message.split('\n')[0]}`); continue; }
    if (r === 'head') {
      const ok = await p.evaluate(() => !!HEAD); if (!ok) { fails.push(`${nm}：頭上按鈕沒出來`); continue; }
      if (SHOT) { await p.waitForTimeout(150); const f = `${SHOT}/p-${nm}.png`; await p.screenshot({ path: f }); sheet.push([nm, f]); }
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
      if (await p.evaluate(() => !!HEAD)) fails.push(`${nm}：Esc 收不起來`);
      continue;
    }
    if (!(await p.evaluate(() => !!PANEL && !modal.hidden))) { fails.push(`${nm}：面板沒打開`); continue; }
    const pages = await p.evaluate(() => pageBtns());
    const todo = pages.length ? pages : [null];
    for (const pg of todo) {
      const label = pg ? `${nm}・${pg[2]}` : nm;
      if (pg && seen.has(pg[0] + pg[2].replace(/\s.*/, '') + '|' + (await p.evaluate(() => panelEl.querySelector('h2').firstChild.textContent)))) continue;   // 勢力面板從哪一頁打開都一樣，同一頁只看一次
      if (pg) seen.add(pg[0] + pg[2].replace(/\s.*/, '') + '|' + (await p.evaluate(() => panelEl.querySelector('h2').firstChild.textContent)));
      const c = await p.evaluate((pg) => {
        if (pg) { const b = panelEl.querySelector(`.tabs [data-act="${pg[0]}"][data-arg="${pg[1]}"]`); if (b) { b.click(); } }
        if (!PANEL) return { gone: 1 };
        banClear(); facBanner('〔公告〕測試用的一行公告文字', 'mile');
        return { bad: panelCheck(), ban: banCheck() };
      }, pg);
      if (c.gone) { fails.push(`${label}：點分頁面板就關了`); break; }
      for (const x of c.bad) fails.push(`${label}：${x}`);
      if (c.ban) fails.push(`${label}：${c.ban}`);
      if (SHOT) {
        await p.waitForTimeout(120);
        const f = `${SHOT}/p-${label.replace(/[\/\s]/g, '_')}.png`;
        const box = await p.evaluate(() => { const r = panelEl.getBoundingClientRect(); return { x: Math.max(0, r.left - 4), y: Math.max(0, r.top - 40), width: Math.min(1280, r.width + 8), height: Math.min(800 - Math.max(0, r.top - 40), r.height + 44) }; });
        await p.screenshot({ path: f, clip: box }); sheet.push([label, f]);
      }
    }
    await p.evaluate(() => banClear());
    const locked = await p.evaluate(() => !!(PANEL && PANEL.locked));
    await p.keyboard.press('Escape');
    if (!locked && await p.evaluate(() => !!PANEL)) fails.push(`${nm}：Esc 關不掉`);
    await p.evaluate(() => { if (PANEL) { PANEL.locked = 0; closePanel(); } S.over = null; headClose(); });
  }

  // HUD 狀態標籤：每一種強制出來，都要有說明
  const tags = await p.evaluate(() => {
    fresh(); const out = [], miss = [];
    const look = (why) => {
      refreshHUD();
      for (const el of document.querySelectorAll('#tags > *, #clock [data-tip], #status [data-tip]')) {
        const k = el.dataset.tip, txt = el.textContent.trim();
        if (!k) { miss.push(`${why}：「${txt}」沒有說明`); continue; }
        if (!statTip(k)) miss.push(`${why}：「${txt}」（${k}）說明是空的`); else out.push(k);
      }
    };
    const T = [
      ['通緝', () => { lawSt().w = 12; P.wanted = 2; }], ['動武', () => { P.stance = 1; }], ['影行', () => { P.shadow = 20; }],
      ['餓、累、冷', () => { P.sat = 8; P.fat = 92; P.cold = 70; }], ['負重', () => { addItem('ore_cu', 200); }],
      ['侵蝕', () => { P.corrupt = 6; }], ['流血中毒護身淬毒防禦', () => { P.bleed = 3; P.poison = 3; P.shield = { v: 5, beats: 3 }; P.defend = 1; }],
      ['生病', () => { sickGive(Object.keys(SKL)[0]); }],
      ['營火', () => { gotoMap('wild', 50, 40); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; S.fires.push({ x: P.x + 1, y: P.y, until: S.t + 180 }); fireSync(); }],
      ['瘴氣', () => { gotoMap('zhangze', 40, 40); }],
      ['軍籍', () => { gotoMap('guandao', 60, 40); milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); }],
      ['在逃', () => { const s = lawSt(); s.w = 55; s.fugitive = true; s.felony = true; P.wanted = 4; }],
      ['禁術', () => { wuF().uses.duanwu = 2; P.ageAdd = 4; }],
      ['天候事件', () => { window.WX_FORCE = { wind: 3, event: 'typhoon', phase: 'strike' }; }],
      ['獸潮', () => { S.tide = { start: day(), end: day() + 2 }; }],
      ['大事・時疫', () => { window.WX_FORCE = null; try { evtStart('plague', 'huiyao'); } catch (e) { } pgX().title = { n: '疫中郎中', until: day() + 3 }; }],
      ['同伴', () => { const e = who('np_liu'); if (!S.ents.includes(e)) S.ents.push(e); e.follow = 1; }],
    ];
    for (const [why, f] of T) { try { f(); look(why); } catch (e) { miss.push(`${why}：強制不出來 ${e.message}`); } }
    return { keys: [...new Set(out)], miss: [...new Set(miss)] };
  });
  fails.push(...tags.miss);
  // 程式裡每一個畫狀態牌的地方都要掛說明（強制不出來的也算）
  for (const f of fs.readdirSync(path.resolve(__dirname, '../js'))) fs.readFileSync(path.resolve(__dirname, '../js', f), 'utf8').split('\n').forEach((l, i) => {
    for (const m of l.matchAll(/<span class="(tag|stirl)/g)) { const seg = l.slice(m.index, l.indexOf('</span>', m.index)); if (!/tipAt\(|data-tip/.test(seg)) fails.push(`${f}:${i + 1} 狀態牌沒有說明：${seg.slice(0, 60)}`); }
  });
  console.log('標籤說明：', tags.keys.join(' '));

  // 對照表：每張四欄
  if (SHOT && sheet.length) {
    const per = 12;
    for (let i = 0; i < sheet.length; i += per) {
      const part = sheet.slice(i, i + per);
      const html = `<html><body style="margin:0;background:#222;color:#eee;font:14px sans-serif;display:grid;grid-template-columns:repeat(3,620px);gap:8px;padding:8px">${part.map(([n, f]) => `<figure style="margin:0"><figcaption>${n}</figcaption><img src="${path.basename(f)}" style="width:620px;max-height:560px;object-fit:contain;object-position:top left;background:#000"></figure>`).join('')}</body></html>`;
      const hf = `${SHOT}/sheet.html`; fs.writeFileSync(hf, html); const q = await b.newPage({ viewport: { width: 1900, height: 800 } }); await q.goto('file://' + hf); await q.waitForTimeout(300);
      await q.screenshot({ path: `${SHOT}/sheet-${String(i / per + 1).padStart(2, '0')}.png`, fullPage: true }); await q.close();
    }
  }
  console.log(`面板 ${E.length} 個、截圖 ${sheet.length} 張`);
  console.log(fails.length ? '失敗：\n' + fails.join('\n') : '全部通過');
  console.log('ERRS', JSON.stringify(errs.slice(0, 8), null, 1));
  process.exitCode = fails.length || errs.length ? 1 : 0;
  await b.close();
})();
