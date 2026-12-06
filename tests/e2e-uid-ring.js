/* UI-D 驗收（docs/ui-d/SPEC-UI-D.md、REVIEW-CHECKLIST-UI-D.md）：點人＝圖示環、對話第二層、下手與偷（方案甲確認條）、右上兩顆拿掉、
 * 打鐵三步、城況圖示、頭頂記號、畫面上沒有「背包」與 %。
 * 用法：node tests/e2e-uid-ring.js [--shots]（截圖 1280×720 存 docs/evidence/ui-d/）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/ui-d');
const WANT = process.argv.includes('--shots');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FO = window.SHL_TOWNSFOLK, TK = window.SHL_TALK; let S = G.state;'
  + 'const at = (loc, d, h) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.street = null; S.t = d * 1440 + h * 60; K.enterNode(loc); K.emit(); };';
let page = null;
const ev = (body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0';
  const browser = await chromium.launch(), errs = [];
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const shot = async (name) => { if (!WANT) return; fs.mkdirSync(SHOTS, { recursive: true }); const f = path.join(SHOTS, name + '.png'); await page.screenshot({ path: f }); console.log('SHOT  ' + path.relative(ROOT, f)); };
  const txt = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
  const has = (tid) => page.evaluate((t) => !!document.querySelector('[data-testid="' + t + '"]'), tid);
  const noBag = () => page.evaluate(() => !document.body.innerText.includes('背包') && !/\d\s*%/.test((document.getElementById('col-center') || document.body).innerText));
  await page.goto(base); await page.waitForFunction(() => window.SHL && window.SHL.state);
  // 2026-12-06 鎮上只有斜視角：屋裡要走到掌櫃旁邊按 E 才開圖示環
  const toKeeper = async (bid) => { for (let n = 0; ; n++) { await page.waitForFunction((b) => { const st = window.SHL_ISO.state() || {}; if (st.inside !== b || st.walk) return false; const T = window.SHL_ISO._t, k = T.near(true).find((x) => x.id === 'keeper'); if (!k) return false; T.place(k.to[0], k.to[1]); return (T.near()[0] || {}).id === 'keeper'; }, bid); await page.keyboard.press('e'); if (n >= 3 || (await page.waitForSelector('[data-testid=ring-l1]', { timeout: 2000 }).catch(() => null))) return; } };   // 找到掌櫃就在同一步站過去（分兩步時掌櫃可能剛好走開）；E 找最近的人，要等掌櫃是最近的（客棧有客人）；進門走路動畫中按鍵會被吃掉：沒開成就重站一次再按

  // 1. 街上：右上兩顆不見；後巷是場景裡的門（渡陰關）；城況是地名旁的圖示；頭頂記號
  await ev("at('huiyao', 9, 10);");
  check('右上「扒錢袋」「對路人下手」不見', !(await has('black-pick')) && !(await has('hand-pass')) && !(await page.evaluate(() => /扒錢袋|對路人下手/.test(document.body.innerText))));
  check('城況：底部城況列拿掉，地名旁一個 44×40 圖示', await page.evaluate(() => { const b = document.querySelector('.pnamew [data-testid=city-toggle]'); if (!b) return false; const r = b.getBoundingClientRect(); return Math.round(r.width) === 44 && Math.round(r.height) === 40 && !document.querySelector('.citybox'); }));
  await page.click('[data-testid=city-toggle]');
  check('城況點開：3 行＋探查', await page.evaluate(() => document.querySelectorAll('[data-testid=city-detail] .ctile').length === 3 && !!document.querySelector('[data-testid=city-detail] .cexp')));
  await shot('uid-city-open');
  await page.click('[data-testid=log]'); // 點別處就收起
  check('城況：點別處就收起', !(await has('city-detail')));
  check('頭頂記號只有 ！？… 三種、同一人一種、最多 6 個', await page.evaluate(() => { const m = Array.from(document.querySelectorAll('.bmark.hm')); return m.length <= 6 && m.every((e) => ['！', '？', '…'].includes(e.textContent)); }));
  await ev("at('duyin', 9, 10);");
  check('後巷改成場景裡的門', await page.evaluate(() => { const d = document.querySelector('[data-testid=black-alley]'); return !!d && d.classList.contains('door'); }));

  // 2. 掌櫃：進門就是圖示環（不再先跳小窗、沒有整頁面板）；交情塊；hover 格式
  await ev("at('huiyao', 9, 10); G.setTab('hy_smith'); K.emit();");
  // 2026-12-06 鎮上只有斜視角：進門是斜視角的屋裡，走到掌櫃旁邊按 E 才開圖示環（不再先跳小窗、沒有整頁面板）
  await toKeeper('hy_smith');
  check('有掌櫃的建築：走到掌櫃旁按 E 就是圖示環', await has('ring') && !(await has('bp-stat')) && !(await page.evaluate(() => !!document.querySelector('.bpcard'))));
  check('第一層：對話｜交易｜服務｜查看 ‖ 下手（下手最右、雙框）', (await txt('[data-testid=ring-l1]')) === '對話 交易 服務 查看 下手' && await page.evaluate(() => { const b = document.querySelector('[data-testid=ring-hand]'); return b.classList.contains('dng') && b === b.parentElement.lastElementChild; }));
  check('交情塊：頭像＋名字＋5 格，細節在 hover', await page.evaluate(() => { const f = document.querySelector('[data-testid=ring-fam]'); return !!f.querySelector('.rg-face') && !!f.querySelector('[data-testid=ring-name]').textContent && f.querySelectorAll('.rg-pips i').length === 5 && !!f.title; }));
  await page.hover('[data-testid=ring-talk]');
  check('hover 在 B12 槽（280px）、格式「{verb} {name}（{role}）」', await page.evaluate(() => { const h = document.querySelector('[data-testid=ring-hover]'); return Math.round(h.getBoundingClientRect().width) === 280 && /^對話 \S+（.+）$/.test(h.textContent); }), await txt('[data-testid=ring-hover]'));
  check('所有環上的鈕 ≥ 60px、字 ≥ 16px', await page.evaluate(() => Array.from(document.querySelectorAll('.rgb')).every((b) => b.getBoundingClientRect().width >= 60 && parseFloat(getComputedStyle(b).fontSize) >= 16)));
  await shot('uid-ring-keeper');
  await page.click('[data-testid=ring-talk]');
  check('對話第二層：閒聊｜打聽｜打點｜返回', (await txt('[data-testid=ring-l2]')) === '閒聊 打聽 打點 返回');
  await page.click('[data-testid=ring-chat]');
  check('閒聊：NPC 泡泡（一行 ≤ 14 字、一頁 ≤ 2 行）', await page.evaluate(() => { const b = document.querySelector('[data-testid=bubble-npc]'); if (!b) return false; const L = Array.from(b.querySelectorAll('span')).map((s) => s.textContent); return L.length >= 1 && L.length <= 2 && L.every((l) => [...l].length <= 14); }));
  await shot('uid-ring-chat');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  check('Esc 退一層（泡泡→第二層→第一層）', (await page.evaluate(() => document.querySelector('[data-testid=ring]').getAttribute('data-lv'))) === 'top');
  await page.click('[data-testid=ring-talk]');
  await page.click('[data-testid=ring-tip]');
  check('打點：每項 ≤ 2–4 字、≤ 6 項', await page.evaluate(() => { const b = Array.from(document.querySelectorAll('[data-testid=ring-l2] .rgb')); return b.length <= 6 && b.every((x) => [...x.textContent].length <= 4); }), await txt('[data-testid=ring-l2]'));
  await page.click('[data-testid=ring]', { button: 'right', position: { x: 10, y: 10 } });
  check('右鍵退一層', (await page.evaluate(() => document.querySelector('[data-testid=ring]').getAttribute('data-lv'))) === 'talk');
  await page.keyboard.press('Escape');
  await page.click('[data-testid=ring-hand]');
  check('下手第二層（白天，v1.1 H4）：藥｜攻擊｜搶劫｜偷｜返回（5 項，含返回）', (await txt('[data-testid=ring-l2]')) === '藥 攻擊 搶劫 偷 返回' && (await page.evaluate(() => document.querySelectorAll('[data-testid=ring-l2] .rgb').length)) === 5, await txt('[data-testid=ring-l2]'));
  check('白天：環下沒有「夜」標記', !(await has('ring-night')));
  check('「搶劫」鈕 ≥ 60×56、字不溢出', await page.evaluate(() => { const b = document.querySelector('[data-testid=ring-rob]'), r = b.getBoundingClientRect(), sp = b.querySelector('span'); return r.width >= 60 && r.height >= 56 && sp.scrollWidth <= sp.clientWidth; }));
  await shot('uid-ring-hand');
  // 夜裡（G.isNight：20:00–04:59）同一五格：藥→下藥、攻擊→殺；搶劫、偷不換字；環下「夜」標記（不佔選項格）
  await ev("S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; K.emit();");
  check('夜裡同一五格：下藥｜殺｜搶劫｜偷｜返回', (await txt('[data-testid=ring-l2]')) === '下藥 殺 搶劫 偷 返回' && (await page.evaluate(() => document.querySelectorAll('[data-testid=ring-l2] .rgb').length)) === 5, await txt('[data-testid=ring-l2]'));
  check('夜裡：環下有「夜」標記，不在選項列裡', (await txt('[data-testid=ring-night]')) === '夜' && await page.evaluate(() => !document.querySelector('[data-testid=ring-l2] [data-testid=ring-night]')));
  check('日夜「搶劫」同字同鈕（ring-rob）', (await txt('[data-testid=ring-rob]')) === '搶劫');
  check('畫面上沒有單獨的「搶」「劫」鈕字', await page.evaluate(() => !Array.from(document.querySelectorAll('button, .rgb, .btn')).some((b) => /^\s*(搶|劫)\s*$/.test(b.innerText))));
  await shot('uid-ring-hand-night');
  await ev("S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; K.emit();");

  // 3. 打聽：客棧（有傳聞可打聽）：玩家泡泡＋NPC 泡泡「{place}／{news}」＋一行日誌
  await ev("at('huiyao', 9, 19); G.setTab('hy_inn'); S.gold = 200; K.emit();");
  await toKeeper('hy_inn');
  await page.click('[data-testid=ring-talk]');
  const log0 = await page.evaluate(() => window.SHL.state.log.length);
  await page.click('[data-testid=ring-ask]');
  check('打聽：玩家泡泡「最近可有什麼消息？」', (await txt('[data-testid=bubble-me]')) === '最近可有什麼消息？');
  check('打聽：NPC 泡泡有回答，日誌多一行', !!(await txt('[data-testid=bubble-npc]')) && (await page.evaluate(() => window.SHL.state.log.length)) > log0, await txt('[data-testid=bubble-npc]'));
  await shot('uid-ring-ask');

  // 4. 偷人（方案甲）：先挑一格，再出確認條；預設停在「算了」；Esc＝算了、Enter＝偷；hover 沒有成功率
  const key = await ev("at('huiyao', 9, 18); const k = FO.scene(null, true).walk.find((x) => !FO.stealWhy(x) && FO.bag(x).length); FO.open(k); return k;");
  check('點路人＝圖示環（不再開大對話面板）', await has('ring') && !(await has('street-dialog')), key);
  await page.click('[data-testid=ring-hand]'); await page.click('[data-testid=ring-steal]');
  check('偷：先列對方身上的格子', (await page.evaluate(() => document.querySelectorAll('[data-testid=ring-bag] [data-a=black]').length)) > 0);
  const st0 = await page.evaluate(() => JSON.stringify([window.SHL.state.silver, window.SHL.state.pack]));
  await page.click('[data-testid=ring-bag] [data-a=black]');
  check('挑一格後出確認條「偷 {item}？／被發現會盤查／偷／算了」', /^偷 .+？ 被發現會盤查 偷 算了$/.test(await txt('[data-testid=confirm-bar]')), await txt('[data-testid=confirm-bar]'));
  check('確認條預設停在「算了」', (await page.evaluate(() => document.activeElement.getAttribute('data-testid'))) === 'confirm-cancel');
  await shot('uid-steal-confirm');
  await page.keyboard.press('Escape');
  check('Esc＝算了：確認條收起、什麼都沒動', !(await has('confirm-bar')) && (await page.evaluate(() => JSON.stringify([window.SHL.state.silver, window.SHL.state.pack]))) === st0);
  await page.click('[data-testid=ring-bag] [data-a=black]');
  await page.evaluate(() => { window.__r0 = window.SHL._k.rnd; window.SHL._k.rnd = () => 0.01; });
  await page.keyboard.press('Enter');
  await page.evaluate(() => { window.SHL._k.rnd = window.__r0; });
  check('Enter＝偷：確認條收起、東西到手', !(await has('confirm-bar')) && (await page.evaluate(() => JSON.stringify([window.SHL.state.silver, window.SHL.state.pack]))) !== st0);
  check('畫面上沒有「背包」、沒有 %', await noBag());

  // 5. 貨架（斜視角鎮區）預設「看」，切「下手」才能挑；「跟掌櫃買」還在
  // （舊像素畫面沒有貨架家具；貨架小窗的規則在 tests/e2e-uid-pack.js 之外由 ui_localiso.js shelfList 提供，這裡只驗攔截：點貨架格子先出確認條）
  await ev("at('huiyao', 9, 10); G.setTab('hy_smith'); K.emit();");
  await page.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-a', 'black'); b.setAttribute('data-v', 'steal:0'); b.id = 'x-shelf'; document.getElementById('col-center').appendChild(b); b.click(); b.remove(); });
  check('貨架格子（data-v=steal:i）：點了先出確認條，不直接偷', await has('confirm-bar') && /^偷 /.test(await txt('[data-testid=confirm-title]')));
  await page.keyboard.press('Escape');

  // 6. 沒有掌櫃的建築：小面板（圖示＋≤ 2 字，≤ 6 項）
  await ev("at('huiyao', 9, 10); G.setTab('hy_shrine'); K.emit();");
  check('沒有掌櫃的建築：小面板，≤ 6 項、每項 ≤ 2 字', await page.evaluate(() => { const b = Array.from(document.querySelectorAll('[data-testid=bp-small] .bpsm')); return b.length >= 1 && b.length <= 6 && b.every((x) => [...x.querySelector('b').textContent].length <= 2); }), await txt('[data-testid=bp-small]'));
  await shot('uid-nokeeper');

  // 7. 打鐵三步（方案乙）
  await ev("at('huiyao', 9, 10); S.gold = 500; G.setTab('hy_smith'); G.openCraft('duan'); K.emit();");
  const q = async () => page.evaluate(() => { const s = document.querySelector('[data-testid=bench-steps]'); return s.getAttribute('data-step') + ':' + s.querySelector('.bn-dots').textContent + ':' + s.querySelector('[data-testid=bench-q]').textContent; });
  check('打鐵第 1 步：●○○ 打什麼？', (await q()) === '0:●○○:打什麼？', await q());
  await page.click('[data-testid=bench-next]');
  check('打鐵第 2 步：●●○ 放哪塊料？淬火 4、工法 3 小鈕', (await q()) === '1:●●○:放哪塊料？' && await page.evaluate(() => document.querySelectorAll('.bench [data-testid^=flead-]').length === 4 && document.querySelectorAll('.bench [data-testid^=fmethod-]').length === 3));
  await shot('uid-forge-step2');
  await page.click('[data-testid=bench-next]');
  check('打鐵第 3 步：●●● 就這樣打？（敲・空白）', (await q()) === '2:●●●:就這樣打？' && /敲・空白|用不了/.test(await txt('[data-testid=bench-hint]')));
  await page.keyboard.press('Escape');
  check('打鐵：Esc 退一步', (await q()) === '1:●●○:放哪塊料？');

  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
