/* UI-D v1.1 獨立審查量測腳本（shanhailu-uid-review；基準 344b2f2167d8e6e9b777e5f2438e91ae7b08b636）。
 * 只量、只截圖，不改遊戲程式。雲端 headless Chromium，1280×720，deviceScaleFactor 1。
 * 用法：node review/uid-v11/measure.js [段落…]   （不給＝全部）
 * 輸出：review/uid-v11/shots/*.png、review/uid-v11/out/<段落>.json；stdout 一行一筆量測。
 * 每張截圖前先移除成就橫幅（[data-testid=feel-banner]，「一生走過的路…」）。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('../../tests/lib-serve');

const HERE = __dirname, SHOTS = path.join(HERE, 'shots'), OUT = path.join(HERE, 'out');
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const WANT = process.argv.slice(2);
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FO = window.SHL_TOWNSFOLK, TK = window.SHL_TALK, BU = window.SHL_BUBS, CR = G.Craft; let S = G.state;'
  + 'const at = (loc, d, h) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.street = null; S.t = (d - 1) * 1440 + h * 60; K.enterNode(loc); K.emit(); };'
  + 'const setH = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; K.emit(); };';
const rec = {};
let page = null, base = '';
const log = (sec, k, v) => { (rec[sec] = rec[sec] || {})[k] = v; console.log('[' + sec + '] ' + k + ' = ' + (typeof v === 'string' ? v : JSON.stringify(v))); };
const ev = (body, p) => (p || page).evaluate('(() => {' + PRE + body + '})()');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function clearBanner(p) { return (p || page).evaluate(() => { const L = document.querySelectorAll('[data-testid=feel-banner]'); L.forEach((e) => e.remove()); return L.length; }); }
async function shot(name, p) { p = p || page; const n = await clearBanner(p); await sleep(60); await clearBanner(p); const f = path.join(SHOTS, name + '.png'); await p.screenshot({ path: f }); console.log('SHOT  review/uid-v11/shots/' + name + '.png' + (n ? '  （清掉橫幅 ' + n + ' 個）' : '')); return 'review/uid-v11/shots/' + name + '.png'; }
// 互動層可見文字：中文字數、最小字級、<16px 清單（含 hover 列與否分開算）
async function audit(sel, p) {
  return (p || page).evaluate((sel) => {
    let han = 0, hanHov = 0, minPx = 99; const small = [], texts = [];
    document.querySelectorAll(sel).forEach((root) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const t = n.textContent.trim(), e = n.parentElement; if (!t || !e || !e.getClientRects().length) continue;
        const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
        let hid = false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') { hid = true; break; } } if (hid) continue;
        const h = (t.match(/[㐀-鿿]/g) || []).length;
        if (e.closest('.rg-hov')) { hanHov += h; continue; }
        han += h; texts.push(t);
        const fs = parseFloat(cs.fontSize); if (fs < minPx) minPx = fs; if (fs < 16) small.push(t.slice(0, 14) + '@' + fs + 'px');
      }
    });
    return { han, hanHov, minPx: minPx === 99 ? null : minPx, small, text: texts.join('｜').slice(0, 400) };
  }, sel);
}
// 可點的東西的尺寸
async function hits(sel, p) {
  return (p || page).evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('data-testid') || '').replace(/\s+/g, ' ').trim().slice(0, 12), tid: e.getAttribute('data-testid'), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, fs: parseFloat(getComputedStyle(e).fontSize) }; }), sel);
}
// 畫面上看得到的字＋所有 hover 屬性：% 成功率／發現率／機率、「背包」、單獨「搶」「劫」
async function scan(p) {
  return (p || page).evaluate(() => {
    const vis = document.body.innerText, attrs = [];
    document.querySelectorAll('[title],[data-hov],[data-tip-text],[data-tip2]').forEach((e) => ['title', 'data-hov', 'data-tip-text', 'data-tip2'].forEach((a) => { const v = e.getAttribute(a); if (v) attrs.push(v); }));
    const all = vis + '\n' + attrs.join('\n');
    const pct = (all.match(/[^\n]{0,16}(\d\s*[%％]|成功率|發現率|機率|成功的機會)[^\n]{0,8}/g) || []);
    const bag = (all.match(/[^\n]{0,10}背包[^\n]{0,10}/g) || []);
    const lone = Array.from(document.querySelectorAll('button, .rgb, .btn, [data-a]')).filter((b) => b.getClientRects().length && /^\s*(搶|劫)\s*$/.test(b.innerText)).map((b) => b.outerHTML.slice(0, 80));
    const tiers = (vis.match(/輕裝|常態重負|重負|超載/g) || []);
    return { pct, bag, lone, tiers };
  });
}
// hover 延遲：滑鼠移進元素（mouseover）到 hover 槽文字改變
async function hoverDelay(target, slotSel, tries, p) {
  p = p || page; const out = [];
  for (let i = 0; i < tries; i++) {
    await p.mouse.move(3, 3); await sleep(120);
    await p.evaluate(([t, s]) => { window.__hv = window.__tv = 0; const h = document.querySelector(s); if (h) h.textContent = ''; const on = (e) => { if (!window.__hv && e.target.closest && e.target.closest(t)) window.__hv = performance.now(); }; document.addEventListener('mouseover', on, true);
      if (h) new MutationObserver((m, o) => { if (window.__hv && !window.__tv && h.textContent) { window.__tv = performance.now(); o.disconnect(); } }).observe(h, { childList: true, characterData: true, subtree: true }); }, [target, slotSel]);
    await p.hover(target); await sleep(250);
    out.push(await p.evaluate(() => (window.__hv && window.__tv ? Math.round((window.__tv - window.__hv) * 10) / 10 : -1)));
  }
  return out;
}
const lv = () => page.evaluate(() => { const r = document.querySelector('[data-testid=ring]'); return r ? r.getAttribute('data-lv') : null; });
const txt = (sel, p) => (p || page).evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const has = (sel, p) => (p || page).evaluate((s) => !!document.querySelector(s), sel);
const rclick = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + 6, b.y + 6, { button: 'right' }); await sleep(80); };

async function fresh(q) { await page.goto(base + (q || '')); await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BUBS); await sleep(200); await clearBanner(); }

const SEC = {};
// ===================== A. 環（掌櫃）：第一層、hover、尺寸、字數 =====================
SEC.ring = async () => {
  const s = 'ring';
  await fresh(); await ev("at('huiyao', 10, 10); G.setTab('hy_smith'); K.emit();"); await sleep(100);
  log(s, '掌櫃進門即環', await has('[data-testid=ring]'));
  log(s, '第一層', await txt('[data-testid=ring-l1]'));
  log(s, '下手最右、雙框', await page.evaluate(() => { const b = document.querySelector('[data-testid=ring-hand]'); const cs = getComputedStyle(b); return { last: b === b.parentElement.lastElementChild, border: cs.borderStyle + ' ' + cs.borderWidth, dvd: !!b.previousElementSibling && b.previousElementSibling.classList.contains('rg-dvd') }; }));
  log(s, '交情塊', await page.evaluate(() => { const f = document.querySelector('[data-testid=ring-fam]'), r = f.getBoundingClientRect(), g = document.querySelector('[data-testid=ring]').getBoundingClientRect(); return { face: !!f.querySelector('.rg-face'), name: f.querySelector('b').textContent, pips: f.querySelectorAll('.rg-pips i').length, x: Math.round(r.left - g.left), y: Math.round(r.top - g.top), tip: f.title.split('\n').length + ' 行（title）' }; }));
  log(s, '第一層鈕尺寸', await hits('[data-testid=ring-l1] .rgb'));
  const hov = []; for (const t of ['ring-talk', 'ring-trade', 'ring-svc', 'ring-look', 'ring-hand']) { await page.hover('[data-testid=' + t + ']'); await sleep(40); hov.push(await page.evaluate(() => { const h = document.querySelector('[data-testid=ring-hover]'); return { t: h.textContent, w: Math.round(h.getBoundingClientRect().width), sw: h.scrollWidth, cw: h.clientWidth }; })); }
  log(s, 'hover 一行（文字／寬／溢出）', hov);
  log(s, 'hover 延遲 ms（交易，5 次）', await hoverDelay('[data-testid=ring-trade]', '[data-testid=ring-hover]', 5));
  log(s, 'hover 延遲 ms（下手，5 次）', await hoverDelay('[data-testid=ring-hand]', '[data-testid=ring-hover]', 5));
  await page.hover('[data-testid=ring-talk]'); await sleep(50);
  log(s, '字數字級（第一層，含 hover 另計）', await audit('.ring'));
  await shot('r01-ring-keeper-hover');
  // 對話第二層
  await page.click('[data-testid=ring-talk]'); await sleep(60);
  log(s, '對話第二層', await txt('[data-testid=ring-l2]'));
  log(s, '對話第二層鈕尺寸', await hits('[data-testid=ring-l2] .rgb'));
  log(s, '字數字級（對話第二層）', await audit('.ring'));
  await page.mouse.move(3, 3); await shot('r02-ring-talk-l2');
  await rclick('[data-testid=ring-fam]'); log(s, '第二層右鍵 → data-lv', await lv());
  await page.click('[data-testid=ring-talk]'); await page.keyboard.press('Escape'); await sleep(60); log(s, '第二層 Esc → data-lv', await lv());
  // 閒聊 ③
  await page.click('[data-testid=ring-talk]'); await page.click('[data-testid=ring-chat]'); await sleep(80);
  log(s, '閒聊 ③ 泡泡行', await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=bubble-npc] span')).map((x) => [x.textContent, [...x.textContent].length, Math.round(x.getBoundingClientRect().width)])));
  log(s, '閒聊 ③ 泡泡寬高', await page.evaluate(() => { const b = document.querySelector('[data-testid=bubble-npc]'), r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), more: !!b.querySelector('.bub-more') }; }));
  log(s, '字數字級（閒聊 ③）', await audit('.ring'));
  await page.mouse.move(3, 3); await shot('r03-ring-chat-bub3');
  await rclick('[data-testid=bubble-npc]'); log(s, '③ 泡泡上右鍵 → 泡泡還在？', await has('[data-testid=bubble-npc]'));
  if (await has('[data-testid=bubble-npc]')) { await page.keyboard.press('Escape'); await sleep(60); }
  log(s, '③ 後 Esc → 泡泡還在？／data-lv', [await has('[data-testid=bubble-npc]'), await lv()]);
  log(s, '掃字', await scan());
  // 打聽：客棧
  await ev("at('huiyao', 10, 19); G.setTab('hy_inn'); S.gold = 200; K.emit();"); await sleep(80);
  await page.click('[data-testid=ring-talk]'); const l0 = await ev('return S.log.length;'); await page.click('[data-testid=ring-ask]'); await sleep(80);
  log(s, '打聽：玩家泡泡／NPC 泡泡／日誌多幾行', [await txt('[data-testid=bubble-me]'), await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=bubble-npc] span')).map((x) => x.textContent + '(' + [...x.textContent].length + ')')), (await ev('return S.log.length;')) - l0]);
  log(s, '字數字級（打聽 ③）', await audit('.ring'));
  await page.mouse.move(3, 3); await shot('r04-ring-ask');
};
// ===================== B. 下手第二層：掌櫃（停用）、街上路人（啟用）、日夜、hover 原因 =====================
SEC.hand = async () => {
  const s = 'hand';
  await fresh(); await ev("at('huiyao', 10, 10); G.setTab('hy_smith'); K.emit();"); await sleep(80);
  await page.click('[data-testid=ring-hand]'); await sleep(60);
  const st = async () => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=ring-l2] .rgb')).map((b) => { const r = b.getBoundingClientRect(), sp = b.querySelector('span'); return { t: b.innerText.trim(), tid: b.dataset.testid, off: b.classList.contains('off'), opacity: getComputedStyle(b).opacity, w: Math.round(r.width), h: Math.round(r.height), spanSW: sp.scrollWidth, spanCW: sp.clientWidth, hov: b.getAttribute('data-hov') }; }));
  log(s, '掌櫃 10:00 第二層', await st());
  await page.hover('[data-testid=ring-atk]'); await sleep(50); log(s, '掌櫃 hover 攻擊（停用原因）', await txt('[data-testid=ring-hover]'));
  await shot('h01-keeper-day-hover-atk');
  await page.hover('[data-testid=ring-steal]'); await sleep(50); log(s, '掌櫃 hover 偷（停用原因）', await txt('[data-testid=ring-hover]'));
  await page.hover('[data-testid=ring-drug]'); await sleep(50); log(s, '掌櫃 hover 藥（停用原因）', await txt('[data-testid=ring-hover]'));
  await page.hover('[data-testid=ring-rob]'); await sleep(50); log(s, '掌櫃 hover 搶劫（停用原因）', await txt('[data-testid=ring-hover]'));
  log(s, '字數字級（掌櫃下手層，hover 另計）', await audit('.ring'));
  // 街上路人（白天 10:00）：有蒙汗藥
  const key = await ev("at('huiyao', 10, 10); K.addItem(window.SHL_BLACK.drug('r_mh', 1)); const L = FO.scene(null, true).walk; const k = L.find((x) => !FO.stealWhy(x) && FO.bag(x).length) || L[0]; FO.open(k); return k && (k.key || k.id || JSON.stringify(Object.keys(k)));");
  log(s, '路人 key、蒙汗藥數', [key, await ev("return window.SHL_BLACK ? window.SHL_BLACK.drugN() : null;")]);
  await sleep(80); await page.click('[data-testid=ring-hand]'); await sleep(60);
  log(s, '路人 10:00 第二層', await st());
  await page.hover('[data-testid=ring-rob]'); await sleep(50); log(s, '路人 hover 搶劫', await txt('[data-testid=ring-hover]'));
  await shot('h02-street-day-enabled-hover-rob');
  await page.hover('[data-testid=ring-atk]'); await sleep(50); log(s, '路人 hover 攻擊', await txt('[data-testid=ring-hover]'));
  await page.hover('[data-testid=ring-drug]'); await sleep(50); log(s, '路人 hover 藥', await txt('[data-testid=ring-hover]'));
  await page.hover('[data-testid=ring-steal]'); await sleep(50); log(s, '路人 hover 偷', await txt('[data-testid=ring-hover]'));
  log(s, '字數字級（路人下手層）', await audit('.ring'));
  log(s, '掃字', await scan());
  // 攻擊 → 確認條
  await page.click('[data-testid=ring-atk]'); await sleep(60);
  log(s, '攻擊 → 確認條', await txt('[data-testid=confirm-bar]'));
  log(s, '確認條鈕尺寸', await hits('[data-testid=confirm-bar] button'));
  log(s, '字數字級（環＋確認條）', await audit('.ring, .rg-conf'));
  log(s, '確認條與環重疊？', await page.evaluate(() => { const a = document.querySelector('.rg-conf').getBoundingClientRect(), b = document.querySelector('.ring').getBoundingClientRect(); return { conf: [Math.round(a.left), Math.round(a.top), Math.round(a.width), Math.round(a.height)], ring: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], overlap: !(a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top) }; }));
  await page.mouse.move(3, 3); await shot('h03-street-day-confirm-atk');
  await rclick('[data-testid=confirm-bar]'); log(s, '確認條上右鍵 → 確認條還在？', await has('[data-testid=confirm-bar]'));
  await page.keyboard.press('Escape'); await sleep(60); log(s, '確認條 Esc → 確認條還在？／環 data-lv', [await has('[data-testid=confirm-bar]'), await lv()]);
  // 搶劫 → 確認條
  await page.click('[data-testid=ring-rob]'); await sleep(60); log(s, '搶劫 → 確認條', await txt('[data-testid=confirm-bar]')); await page.keyboard.press('Escape');
  // 夜裡 21:00（G.isNight 20:00 起）同一路人
  await ev('setH(21);'); await sleep(80);
  if (!(await has('[data-testid=ring-l2]'))) { await ev("const L = FO.scene(null, true).walk; FO.open(L.find((x) => !FO.stealWhy(x) && FO.bag(x).length) || L[0]);"); await sleep(80); await page.click('[data-testid=ring-hand]'); }
  log(s, '路人 21:00 有沒有環', await has('[data-testid=ring]'));
  if (await has('[data-testid=ring-l2]')) { log(s, '路人 21:00 第二層', await st()); log(s, '路人 21:00「夜」標記', await page.evaluate(() => { const e = document.querySelector('[data-testid=ring-night]'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, w: r.width, h: r.height, fs: getComputedStyle(e).fontSize }; })); await page.mouse.move(3, 3); await shot('h04-street-night21-enabled'); }
  log(s, 'G.isNight 19:59／20:00／04:59／05:00', await ev('const d = Math.floor(S.t / 1440) * 1440; return [G.isNight(d + 1199), G.isNight(d + 1200), G.isNight(d + 299), G.isNight(d + 300)];'));
};
// ===================== C. 夜裡上門（npcb2）：20–22 點與 22 點後；確認條；返回 =====================
SEC.night = async () => {
  const s = 'night';
  const st = async () => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=ring-l2] .rgb')).map((b) => ({ t: b.innerText.trim(), off: b.classList.contains('off'), hov: b.getAttribute('data-hov') })));
  for (const [bid, how] of [['hy_board', 'small'], ['hy_apoth', 'keeper']]) {
    for (const h of [21, 23]) {
      await fresh(); await ev("at('huiyao', 10, " + h + "); S.silver = 200; K.addItem(window.SHL_BLACK.drug('r_mh', 1)); G.setTab('" + bid + "'); K.emit();"); await sleep(100);
      const tag = bid + '@' + h + ':00';
      log(s, tag + ' 進門畫面', { ring: await has('[data-testid=ring]'), small: await txt('[data-testid=bp-small]'), head: await txt('.bphead, .bp-head, [data-testid=bp-head]') });
      if (!(await has('[data-testid=ring]')) && (await has('[data-testid=bp-talk]'))) { await page.click('[data-testid=bp-talk]'); await sleep(80); }
      if (!(await has('[data-testid=ring]'))) { log(s, tag + ' 開不了環', await txt('#col-center')); await shot('n-' + bid + '-' + h + '-noring'); continue; }
      log(s, tag + ' 第一層', await txt('[data-testid=ring-l1]'));
      if (!(await has('[data-testid=ring-hand]'))) { log(s, tag + ' 沒有「下手」', true); await shot('n-' + bid + '-' + h + '-nohand'); continue; }
      await page.click('[data-testid=ring-hand]'); await sleep(60);
      log(s, tag + ' 第二層', await st());
      log(s, tag + ' 夜標記', await txt('[data-testid=ring-night]'));
      log(s, tag + ' npcb2 夜裡選項（SHL_PPL.acts ev-b2:night:*）', await ev("return window.SHL_PPL.acts(G.bld().npc, { where: 'bld', bid: S.townTab }).filter((x) => /night/.test(x.tid)).map((x) => x.tid + (x.off ? '(off)' : ''));"));
      await page.mouse.move(3, 3); const f = await shot('n-' + bid + '-' + h + '-hand');
      log(s, tag + ' 截圖', f);
      const on = (await st()).filter((x) => !x.off && x.t !== '返回' && x.t !== '偷');
      for (const b of on) {
        const tid = await page.evaluate((t) => Array.from(document.querySelectorAll('[data-testid=ring-l2] .rgb')).find((x) => x.innerText.trim() === t).dataset.testid, b.t);
        await page.click('[data-testid=' + tid + ']'); await sleep(80);
        const cb = await txt('[data-testid=confirm-bar]');
        log(s, tag + ' 點「' + b.t + '」→ 確認條', cb);
        if (cb) {
          await page.mouse.move(3, 3); await shot('n-' + bid + '-' + h + '-confirm-' + tid.replace('ring-', ''));
          await rclick('[data-testid=confirm-bar]'); const rc = await has('[data-testid=confirm-bar]');
          await page.keyboard.press('Escape'); await sleep(60);
          log(s, tag + ' 「' + b.t + '」確認條：右鍵後還在／Esc 後還在／環層', [rc, await has('[data-testid=confirm-bar]'), await lv()]);
        } else log(s, tag + ' 「' + b.t + '」點了之後', { lv: await lv(), ev: await ev('return S.event && S.event.id;'), log: await ev('return S.log.slice(-2).map((x) => x.t || x.text || x);') });
      }
      if (await has('[data-testid=ring-l2]')) { await rclick('[data-testid=ring-fam]'); log(s, tag + ' 第二層右鍵 → data-lv', await lv()); }
    }
  }
};
// ===================== D. 偷人（方案甲）：先挑一格再確認；Esc／右鍵 =====================
SEC.steal = async () => {
  const s = 'steal';
  await fresh(); await ev("at('huiyao', 10, 18); const L = FO.scene(null, true).walk; FO.open(L.find((x) => !FO.stealWhy(x) && FO.bag(x).length));"); await sleep(80);
  await page.click('[data-testid=ring-hand]'); await page.click('[data-testid=ring-steal]'); await sleep(60);
  log(s, '偷：格子數／格子尺寸', await hits('[data-testid=ring-bag] [data-a=black]'));
  await page.hover('[data-testid=ring-bag] [data-a=black]'); await sleep(120);
  log(s, '格子 hover（#tip／#tipc 文字）', await page.evaluate(() => { const t = ['tipc', 'tip'].map((i) => document.getElementById(i)).find((e) => e && e.style.display !== 'none' && e.innerText.trim()); return t ? t.innerText.replace(/\n/g, ' / ') : null; }));
  log(s, '掃字（hover 中）', await scan());
  await shot('s01-steal-grid-hover');
  await rclick('[data-testid=ring-fam]'); log(s, '格子層右鍵 → data-lv', await lv());
  await page.click('[data-testid=ring-steal]'); await page.click('[data-testid=ring-bag] [data-a=black]'); await sleep(60);
  log(s, '確認條', await txt('[data-testid=confirm-bar]'));
  log(s, '確認條預設焦點', await page.evaluate(() => document.activeElement.getAttribute('data-testid')));
  log(s, '字數字級（環＋確認條）', await audit('.ring, .rg-conf'));
  await page.mouse.move(3, 3); await shot('s02-steal-confirm');
  await rclick('[data-testid=confirm-bar]'); log(s, '確認條右鍵 → 還在？', await has('[data-testid=confirm-bar]'));
  await page.keyboard.press('Escape'); await sleep(60); log(s, '確認條 Esc → 還在？／data-lv', [await has('[data-testid=confirm-bar]'), await lv()]);
  // 右上兩顆、後巷
  await ev("at('huiyao', 10, 10);"); await sleep(60);
  log(s, '右上「扒錢袋」「對路人下手」', await page.evaluate(() => ({ pick: !!document.querySelector('[data-testid=black-pick]'), pass: !!document.querySelector('[data-testid=hand-pass]'), txt: /扒錢袋|對路人下手/.test(document.body.innerText) })));
  await ev("at('duyin', 10, 10);"); await sleep(80);
  log(s, '渡陰關後巷', await page.evaluate(() => { const d = document.querySelector('[data-testid=black-alley]'); if (!d) return null; const r = d.getBoundingClientRect(); return { cls: d.className, txt: d.innerText.trim(), w: r.width, h: r.height, fs: getComputedStyle(d).fontSize }; }));
  await shot('s03-duyin-alley-door');
};
// ===================== E. 貨架（斜視角屋裡）：看／下手；離開切回看；跟掌櫃買 =====================
SEC.shelf = async () => {
  const s = 'shelf';
  await fresh('&iso=1&walk=1'); await ev("at('huiyao', 10, 10);"); await page.waitForSelector('[data-testid=isostage]', { timeout: 20000 });
  await ev("G.setTab('hy_smith'); K.emit();"); await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 20000 }); await sleep(300);
  const pt = async (id) => { const q = await page.evaluate((id) => window.SHL_ISO._t.pt(id), id), b = await page.locator('[data-testid=isostage]').first().boundingBox(), k = b.width / 796; return q && [b.x + q[0] * k, b.y + q[1] * k]; };
  const goShelf = async () => { await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-shelf'); T.place(t.to[0], t.to[1]); }); await sleep(80); const q = await pt('f-shelf'); await page.mouse.click(q[0], q[1]); await sleep(150); };
  await goShelf();
  const menu = () => page.evaluate(() => { const m = document.querySelector('[data-testid=iso-menu]'); if (!m) return null; return { name: (m.querySelector('[data-testid=iso-menu-name]') || {}).textContent, items: Array.from(m.querySelectorAll('button, .isorow')).map((e) => (e.getAttribute('data-testid') || '') + ':' + e.innerText.replace(/\s+/g, ' ').trim()), cellsOff: Array.from(m.querySelectorAll('[data-testid=iso-menu-grid] .icell')).map((c) => c.classList.contains('dis')) }; });
  log(s, '貨架預設', await menu());
  log(s, '「看／下手」切換鈕尺寸', await hits('[data-testid=iso-menu-mode], [data-testid=iso-menu-buy]'));
  log(s, '貨架格尺寸', (await hits('[data-testid=iso-menu-grid] .icell')).slice(0, 3));
  await page.mouse.move(3, 3); await page.hover('[data-testid=iso-menu-c0]'); await sleep(150);
  const tipT = () => page.evaluate(() => { const t = ['tipc', 'tip'].map((i) => document.getElementById(i)).find((e) => e && e.style.display !== 'none' && e.innerText.trim()); return t ? t.innerText.replace(/\n/g, ' / ') : null; });
  log(s, '看：hover c0', await tipT());
  log(s, '字數字級（貨架小窗）', await audit('[data-testid=iso-menu]'));
  await shot('e01-shelf-look-hover');
  await page.click('[data-testid=iso-menu-mode]'); await sleep(100);
  log(s, '切「下手」後', await menu());
  await page.mouse.move(3, 3); await page.hover('[data-testid=iso-menu-c0]'); await sleep(150);
  log(s, '下手：hover c0', await tipT()); log(s, '掃字（下手 hover 中）', await scan());
  await shot('e02-shelf-act-hover');
  const first = await page.evaluate(() => { const c = document.querySelector('[data-testid=iso-menu-grid] .icell:not(.dis)'); return c && c.getAttribute('data-testid'); });
  if (first) { await page.click('[data-testid=' + first + ']'); await sleep(100); log(s, '挑一格 → 確認條', await txt('[data-testid=confirm-bar]')); await page.mouse.move(3, 3); await shot('e03-shelf-confirm'); await page.keyboard.press('Escape'); await sleep(80); log(s, 'Esc 後確認條／小窗', [await has('[data-testid=confirm-bar]'), await menu()]); }
  // 離開貨架：Esc 關小窗、走開再回來
  log(s, '確認條 Esc 後：townTab／iso 在屋裡？', [await ev('return S.townTab;'), await page.evaluate(() => window.SHL_ISO.state() && window.SHL_ISO.state().inside)]);
  await goShelf(); log(s, '再開貨架（剛才有切過下手）：模式', await menu());
  await page.click('[data-testid=iso-menu-mode]'); await sleep(80); log(s, '切下手', (await menu()).items[0]);
  await page.evaluate(() => { const T = window.SHL_ISO._t; const s = window.SHL_ISO.state().at; T.place(s[0], s[1] + 1.5); }); await sleep(150);
  log(s, '走開後小窗還在？', !!(await menu()));
  await goShelf(); log(s, '重開貨架：模式', await menu());
  await page.mouse.move(3, 3); await shot('e04-shelf-reopen');
};
// ===================== F. 沒有掌櫃的建築 =====================
SEC.nokeeper = async () => {
  const s = 'nokeeper';
  for (const bid of ['hy_shrine', 'hy_board']) {
    await fresh(); await ev("at('huiyao', 10, 10); G.setTab('" + bid + "'); K.emit();"); await sleep(100);
    log(s, bid + ' 小面板項目', await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=bp-small] .bpsm')).map((b) => { const r = b.getBoundingClientRect(), g = b.querySelector('.bpg'); return { glyph: g ? g.textContent + '@' + getComputedStyle(g).fontSize + ' ' + getComputedStyle(g).fontFamily.split(',')[0] : null, label: (b.querySelector('b') || {}).textContent, w: r.width, h: r.height, svg: !!b.querySelector('svg, .px'), dis: b.classList.contains('dis'), title: b.title }; })));
    log(s, bid + ' 字數字級', await audit('[data-testid=bp-small]'));
    await page.mouse.move(3, 3); await shot('k-' + bid);
    await page.keyboard.press('Escape'); await sleep(100); log(s, bid + ' Esc 後 townTab', await ev('return S.townTab;'));
  }
};
// ===================== G. 打鐵（三步）＋其他工作台 =====================
SEC.forge = async () => {
  const s = 'forge';
  await fresh(); await ev("at('huiyao', 10, 10); S.ident = Object.assign({ main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} }, S.ident || {}); S.ident.guilds.honglu = { rank: 1, since: G.dayOf(S.t), feats: [] }; S.silver = 500; K.addItem({ k: 'ore_fe', n: 9 }); G.setTab('hy_smith'); G.openCraft('duan'); K.emit();"); await sleep(150);
  const q = () => page.evaluate(() => { const st = document.querySelector('[data-testid=bench-steps]'); return st && { step: st.getAttribute('data-step'), dots: (st.querySelector('.bn-dots') || {}).textContent, q: (st.querySelector('[data-testid=bench-q]') || {}).textContent, hint: (document.querySelector('[data-testid=bench-hint]') || {}).textContent }; });
  const stage = () => page.evaluate(() => { const b = document.querySelector('.bench'), st = document.querySelector('[data-testid=bench-stage]'), cc = document.getElementById('col-center'); const r = st.getBoundingClientRect(), rb = b.getBoundingClientRect(), rc = cc.getBoundingClientRect(); return { stageW: r.width, stageH: r.height, benchW: rb.width, colW: rc.width, pctOfBench: Math.round(r.width / rb.width * 1000) / 10, pctOfCol: Math.round(r.width / rc.width * 1000) / 10 }; });
  log(s, '開打鐵：步驟', await q());
  log(s, '鉆場景寬', await stage());
  // 回到第 1 步
  for (let i = 0; i < 3 && (await q()).step !== '0'; i++) { await page.keyboard.press('Escape'); await sleep(80); }
  for (const i of [0, 1, 2]) {
    const cur = await q(); log(s, '第 ' + (i + 1) + ' 步', cur);
    log(s, '第 ' + (i + 1) + ' 步 整個工作台字數字級', await audit('.bench'));
    log(s, '第 ' + (i + 1) + ' 步 步驟列字數字級', await audit('.bn-steps'));
    log(s, '第 ' + (i + 1) + ' 步 可點元件 <32×28', (await hits('.bench button, .bench [data-a]')).filter((x) => x.w < 32 || x.h < 28));
    if (i === 1) log(s, '淬火／工法小鈕', await hits('.bench [data-testid^=flead-], .bench [data-testid^=fmethod-]'));
    await page.mouse.move(3, 3); await shot('f0' + (i + 1) + '-forge-step' + (i + 1));
    if (i < 2) { await page.click('[data-testid=bench-next]'); await sleep(120); }
  }
  log(s, '連打鈕', await txt('[data-testid=bench-batch]'));
  log(s, '掃字', await scan());
  // 右鍵退一步？
  await rclick('[data-testid=bench-stage]'); log(s, '第 3 步在鉆上右鍵 → 步驟', await q());
  await page.keyboard.press('Escape'); await sleep(80); log(s, '第 3 步 Esc → 步驟', await q());
  // 其他工作台
  const KS = { yao: ["G.setTab('hy_apoth'); G.openFurnace();", 'hy_apoth'], fu: ["G.setTab('hy_shrine'); G.openCraft('fu');", 'hy_shrine'], peng: ["G.setTab('hy_inn'); G.openCraft('peng');", 'hy_inn'], pi: ["G.setTab('hy_leather'); G.openCraft('pi');", 'hy_leather'] };
  for (const sk of Object.keys(KS)) {
    await ev("at('huiyao', 10, 10); S.ident.guilds.pijiang = { rank: 1, since: G.dayOf(S.t), feats: [] }; " + KS[sk][0] + " K.emit();"); await sleep(150);
    const has3 = await has('[data-testid=bench-steps]');
    log(s, sk + ' 工作台：有三步列？／步驟', [has3, await q(), await ev('return S.overlay;')]);
    if (has3) { for (let i = 0; i < 3 && (await q()).step !== '0'; i++) { await page.keyboard.press('Escape'); await sleep(60); } log(s, sk + ' 第 1 步', await q()); log(s, sk + ' 整個工作台字數字級', await audit('.bench')); log(s, sk + ' 鉆／器具場景寬', await stage()); }
    await page.mouse.move(3, 3); await shot('f1-' + sk + '-step1');
  }
};
// 打鐵動畫時長（fx 開；第 1、2、3 次）＋錄影
SEC.forgeanim = async (browser) => {
  const s = 'forgeanim';
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: path.join(OUT, 'video-tmp'), size: { width: 1280, height: 720 } } });
  const p = await ctx.newPage();
  await p.goto(base.replace('&fx=0', '')); await p.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BENCH);
  log(s, 'SHL_BENCH 模式／fx', await p.evaluate(() => [window.SHL_BENCH.mode(), !/fx=0/.test(location.search), matchMedia('(prefers-reduced-motion: reduce)').matches]));
  await ev("at('huiyao', 10, 10); S.ident = Object.assign({ main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} }, S.ident || {}); S.ident.guilds.honglu = { rank: 1, since: G.dayOf(S.t), feats: [] }; S.silver = 900; S.fat = 0; K.addItem({ k: 'ore_fe', n: 20 }); G.setTab('hy_smith'); G.openCraft('duan'); CR.pick('duan', 'p_hammer'); K.emit();", p); await sleep(200);
  for (let n = 1; n <= 3; n++) {
    await ev("S.fat = 0; S.food = 100; if (!document.querySelector('[data-testid=btn-brew]')) { S.overlay = null; G.openCraft('duan'); K.emit(); }", p); await sleep(150);
    for (let i = 0; i < 3; i++) { const stp = await p.evaluate(() => document.querySelector('[data-testid=bench-steps]').getAttribute('data-step')); if (stp === '2') break; if (await has('[data-testid=bench-next]', p)) { await p.click('[data-testid=bench-next]'); await sleep(100); } }
    await clearBanner(p);
    const t = await p.evaluate(() => new Promise((res) => { const t0 = performance.now(); let started = 0, hammer = []; const ev = new KeyboardEvent('keydown', { key: ' ', bubbles: true }); document.body.dispatchEvent(ev);
      const poll = () => { const st = window.SHL_BENCH.state(); if (st.playing) { started = started || performance.now(); hammer.push(st.seg); requestAnimationFrame(poll); } else if (!started && performance.now() - t0 < 2000) requestAnimationFrame(poll); else res({ ms: started ? Math.round(performance.now() - started) : -1, card: !!document.querySelector('[data-testid=bench-result]'), segs: [...new Set(hammer)] }); }; requestAnimationFrame(poll); }));
    log(s, '第 ' + n + ' 次打造演出 ms', t);
    await sleep(300); await clearBanner(p);
    if (n === 1) await shot('g01-forge-result-card', p);
    await p.keyboard.press('Escape'); await sleep(200);
  }
  await p.close(); const vp = await p.video().path(); await ctx.close();
  const dst = path.join(HERE, 'video', 'forge-3x-fxon.webm'); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.renameSync(vp, dst); fs.rmSync(path.join(OUT, 'video-tmp'), { recursive: true, force: true });
  log(s, '影片', 'review/uid-v11/video/forge-3x-fxon.webm');
};
// ===================== H. 城況 =====================
SEC.city = async () => {
  const s = 'city';
  await fresh(); await ev("at('huiyao', 10, 10);"); await sleep(80);
  log(s, '城況圖示', await page.evaluate(() => { const b = document.querySelector('[data-testid=city-toggle]'), r = b.getBoundingClientRect(); return { w: r.width, h: r.height, t: b.textContent, inName: !!b.closest('.pnamew'), bottomBar: !!document.querySelector('.citybox') }; }));
  // 變動：圓點＋▲▼（以 G.cityView 回傳 trend 'up' 模擬；只改畫面讀的值）
  await page.evaluate(() => { const G = window.SHL, f = G.cityView; window.__cv = f; G.cityView = (loc) => { const v = f(loc); if (!v) return v; return Object.assign({}, v, { has: true, brief: Object.assign({}, v.brief, { trend: 'up' }) }); }; G._k.emit(); });
  await sleep(80); log(s, '變動（模擬 trend=up）：圓點／箭頭', await page.evaluate(() => ({ dot: !!document.querySelector('[data-testid=city-dot]'), car: (document.querySelector('[data-testid=city-toggle] .car') || {}).textContent })));
  await shot('c01-city-changed');
  await page.click('[data-testid=city-toggle]'); await sleep(60); await page.click('[data-testid=log]'); await sleep(60);
  log(s, '看過後：圓點還在？', await has('[data-testid=city-dot]'));
  // 告急（模擬 rescueToday）
  await page.evaluate(() => { const G = window.SHL, f = window.__cv; G.cityView = (loc) => { const v = f(loc); if (!v) return v; return Object.assign({}, v, { has: true, oIdx: 0, brief: Object.assign({}, v.brief, { rescueToday: true, trend: 'down' }) }); }; G._k.emit(); });
  await sleep(100);
  log(s, '告急：自動展開／雙框／行', await page.evaluate(() => { const c = document.querySelector('[data-testid=citybar]'), b = document.querySelector('[data-testid=city-toggle]'); return { open: !!document.querySelector('[data-testid=city-detail]'), alarm: c.classList.contains('alarm'), border: getComputedStyle(b).borderStyle + ' ' + getComputedStyle(b).borderWidth, icon: b.textContent, rows: Array.from(document.querySelectorAll('[data-testid=city-detail] .ctile')).map((r) => r.innerText.replace(/\s+/g, ' ') + (getComputedStyle(r.querySelector('.cv')).fontWeight >= 700 ? '[粗]' : '')) }; }));
  log(s, '字數字級（城況展開）', await audit('[data-testid=citybar]'));
  await shot('c02-city-alarm-autoopen');
  await page.click('[data-testid=log]'); await sleep(60); await page.evaluate(() => window.SHL._k.emit()); await sleep(60);
  log(s, '點別處後：收起、仍雙框', await page.evaluate(() => ({ open: !!document.querySelector('[data-testid=city-detail]'), alarm: document.querySelector('[data-testid=citybar]').classList.contains('alarm') })));
  await page.evaluate(() => { window.SHL.cityView = window.__cv; window.SHL._k.emit(); });
};
// ===================== I. 行囊、背囊 hover、超重、腳程、>125% =====================
SEC.pack = async () => {
  const s = 'pack';
  await fresh('&fresh=1'); await ev("at('huiyao', 1, 8);"); await sleep(60);
  log(s, '表頭', await page.evaluate(() => { const a = document.querySelector('[data-testid=pack-head]'), w = document.querySelector('[data-testid=weight]'); return { head: a.textContent, wt: w.textContent, wtFs: getComputedStyle(w).fontSize, headFs: getComputedStyle(a).fontSize, bar: !!w.querySelector('.wtbar'), cells: document.querySelectorAll('[data-testid=pack] .cell').length, locked: document.querySelectorAll('[data-testid=pack] .cell.locked').length }; }));
  const tipTxt = () => page.evaluate(() => { const t = document.getElementById('tip'); return t && getComputedStyle(t).display !== 'none' && t.innerText.trim() ? t.innerText.replace(/\n/g, ' / ') : null; });
  const hov = {};
  for (const b of ['bag_cloth', 'bag_travel', 'bag_trade', 'bag_fine']) { await ev("S.equip.bag = K.newEq('" + b + "').eq; K.emit();"); await page.mouse.move(3, 3); await sleep(60); await page.hover('[data-testid=slot-bag]'); await sleep(150); hov[b] = await tipTxt(); }
  log(s, '四件背囊 hover', hov);
  log(s, 'hover 延遲 ms（背囊格，5 次）', await page.evaluate(() => 0) || await (async () => { const o = []; for (let i = 0; i < 5; i++) { await page.mouse.move(3, 3); await sleep(150); await page.evaluate(() => { window.__hv = window.__tv = 0; document.addEventListener('mouseover', (e) => { if (!window.__hv && e.target.closest && e.target.closest('[data-testid=slot-bag]')) window.__hv = performance.now(); }, true); const t = document.getElementById('tip'); new MutationObserver((m, ob) => { if (window.__hv && !window.__tv && t.innerText && getComputedStyle(t).display !== 'none') { window.__tv = performance.now(); ob.disconnect(); } }).observe(t, { attributes: true, childList: true, subtree: true }); }); await page.hover('[data-testid=slot-bag]'); await sleep(250); o.push(await page.evaluate(() => (window.__hv && window.__tv ? Math.round((window.__tv - window.__hv) * 10) / 10 : -1))); } return o; })());
  log(s, 'hover 框寬', await page.evaluate(() => { const t = document.getElementById('tip'); return Math.round(t.getBoundingClientRect().width); }));
  await shot('p01-pack-hover-bag_fine');
  // 空背囊格 hover（原 uid-pack-overweight 的畫面）
  await ev("S.equip.bag = null; K.emit();"); await page.mouse.move(3, 3); await sleep(60); await page.hover('[data-testid=slot-bag]'); await sleep(150);
  log(s, '空背囊格 hover', await tipTxt());
  // 超重：110%
  const setRatio = (r) => ev("S.equip.bag = null; S.pack = S.pack.map(() => null); const cap = G.carryCap(); let w = G.totalWt(); let i = 0; const per = G.itemWt ? null : null; while (G.totalWt() < cap * " + r + " && i < 25) { S.pack[i] = { k: 'ore_xs', n: 1 }; while (G.totalWt() < cap * " + r + " && S.pack[i].n < (D.ITEMS.ore_xs.stack || 99)) S.pack[i].n++; i++; } K.emit(); return { cap, wt: Math.round(G.totalWt() * 10) / 10, ratio: Math.round(G.totalWt() / cap * 1000) / 10, band: G.loadBand().id + ' ×' + G.loadBand().mult, pace: G.paceMult(), paceName: G.paceName(G.paceMult()) };");
  const o1 = await setRatio(1.1); log(s, '超重 110%', o1);
  await page.mouse.move(3, 3); await sleep(60);
  log(s, '超重表頭', await page.evaluate(() => { const w = document.querySelector('[data-testid=weight]'), i = w.querySelector('.wtbar > i'); return { t: w.textContent, over: w.classList.contains('over'), fw: getComputedStyle(w).fontWeight, color: getComputedStyle(w).color, fs: getComputedStyle(w).fontSize, bar: i.style.width, title: w.title }; }));
  await page.hover('[data-testid=weight]'); await sleep(300);
  log(s, '超重 hover：自訂提示框（#tip）有沒有字', await tipTxt());
  await shot('p02-overweight-110');
  await page.screenshot({ path: path.join(SHOTS, 'p02b-overweight-110-zoom.png'), clip: { x: 0, y: 190, width: 250, height: 40 } }); console.log('SHOT  review/uid-v11/shots/p02b-overweight-110-zoom.png');
  // >125%：能不能走（地圖趕路、斜視角街上走）
  const o2 = await setRatio(1.3); log(s, '超重 130%', o2);
  const tr = await ev("S.scene = 'map'; const from = S.loc; const to = Object.keys(D.NODES).find((id) => id !== from && G.travelPreview && G.travelPreview(id).edges && G.travelPreview(id).edges.length && G.travelPreview(id).hours < 6); const t0 = S.t; G.selectDest(to); G.travel(); return { from, to, now: S.loc, hours: (S.t - t0) / 60, log: S.log.slice(-3).map((x) => x.t || x.text || x) };");
  log(s, '130% 地圖趕路結果', tr);
  log(s, '程式：loadBand 只有 >100% 一檔（×0.4）；搜尋 >125% 擋路', 'js/game.js:301-307 loadBand；js/game.js:1376-1394 travel() 無負重阻擋；全 js/ 無 1.25 負重判斷（見 out/grep-125.txt）');
  await fresh('&iso=1&walk=1'); await ev("at('huiyao', 1, 10);"); await page.waitForSelector('[data-testid=isostage]', { timeout: 20000 }); await sleep(300);
  await setRatio(1.3);
  const w0 = await page.evaluate(() => window.SHL_ISO.state().at); await page.keyboard.down('d'); await sleep(800); await page.keyboard.up('d'); await sleep(100); const w1 = await page.evaluate(() => window.SHL_ISO.state().at);
  await setRatio(0); const w2 = await page.evaluate(() => window.SHL_ISO.state().at); await page.keyboard.down('a'); await sleep(800); await page.keyboard.up('a'); await sleep(100); const w3 = await page.evaluate(() => window.SHL_ISO.state().at);
  log(s, '斜視角街上 130% 按 D 0.8 秒位移 vs 0% 按 A 0.8 秒位移（格）', { over130: Math.round(Math.hypot(w1[0] - w0[0], w1[1] - w0[1]) * 100) / 100, empty: Math.round(Math.hypot(w3[0] - w2[0], w3[1] - w2[1]) * 100) / 100 });
  // 地圖腳程列＋hover 殘留
  await fresh('&fresh=1'); await ev("at('huiyao', 1, 8); S.equip.bag = K.newEq('bag_fine').eq; K.emit();"); await sleep(60);
  await page.hover('[data-testid=slot-bag]'); await sleep(150); log(s, '切畫面前 hover', await tipTxt());
  const leave = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button, .btn')).find((e) => /離開・地圖|離開/.test(e.innerText) && e.getClientRects().length); return b ? b.getAttribute('data-testid') || b.innerText : null; });
  log(s, '離開鈕', leave);
  await page.locator('button:has-text("離開・地圖")').first().click(); await sleep(250);
  log(s, '真的點「離開・地圖」後：場景／#tip 還在？', [await ev('return S.scene;'), await tipTxt()]);
  await shot('p03-map-after-click-leave');
  await page.mouse.move(3, 3); await sleep(150); log(s, '滑鼠移開後 #tip', await tipTxt());
  await ev("S.equip.bag = null; K.emit();"); await sleep(60);
  log(s, '地圖腳程列', await page.evaluate(() => { const e = document.querySelector('[data-testid=speed]'), r = e.getBoundingClientRect(); return { t: e.textContent, x: r.left, y: r.top, w: r.width, h: r.height, fs: getComputedStyle(e).fontSize }; }));
  log(s, '腳程切點 G.paceName', await ev("return [1.2, 1.0, 0.99, 0.67, 0.66, 0.5, 0.49].map((m) => m + '→' + G.paceName(m));"));
  await page.mouse.move(3, 3); await shot('p04-map-pace-clean');
  log(s, '掃字（地圖）', await scan());
};
// ===================== J. 泡泡（bub=1）、③ 開著、一般瀏覽器預設 =====================
SEC.bubble = async (browser) => {
  const s = 'bubble';
  await fresh('&bub=1'); await ev("at('huiyao', 10, 18); BU._t.auto(false); BU._t.clear();"); await sleep(150);
  await ev("const w = document.querySelectorAll('.walker[data-who]'); BU._t.say('idle', w[0], BU.IDLE[4]); BU._t.say('talk', w[1], BU.TALK[2][0]); BU._t.say('talk', w[2], BU.TALK[2][1]);"); await sleep(200);
  log(s, '泡泡（文字／字數／寬高／字級／淡）', await page.evaluate(() => Array.from(document.querySelectorAll('.sbub')).map((e) => ({ k: e.className.replace('sbub ', ''), t: e.textContent, n: [...e.textContent].length, w: e.offsetWidth, h: e.offsetHeight, fs: getComputedStyle(e).fontSize, op: getComputedStyle(e).opacity }))));
  log(s, 'BU.IDLE／TALK 每句字數', await ev('return { idle: BU.IDLE.map((t) => [...t].length), talk: BU.TALK.flat().map((t) => [...t].length) };'));
  await shot('b01-street-bubbles-bub1');
  // 自動冒話 6 秒
  await ev('BU._t.clear(); BU._t.auto(true);'); await sleep(6000);
  log(s, '自動 6 秒後泡泡', await page.evaluate(() => Array.from(document.querySelectorAll('.sbub')).map((e) => e.className.replace('sbub ', '') + ':' + e.textContent)));
  await shot('b02-street-bubbles-auto6s');
  // ③ 開著（街上點人閒聊）：①② 藏起來
  await ev("const L = FO.scene(null, true).walk; FO.open(L[0]);"); await sleep(100);
  if (await has('[data-testid=ring-talk]')) { await page.click('[data-testid=ring-talk]'); await page.click('[data-testid=ring-chat]'); await sleep(150); }
  log(s, '③ 開著：環裡泡泡／①② 層 hidden', [await has('[data-testid=bubble-npc]'), await page.evaluate(() => { const l = document.querySelector('.sbubs'); return l ? l.hidden : null; })]);
  log(s, '③ 開著：字數字級（環）', await audit('.ring'));
  await page.mouse.move(3, 3); await shot('b03-street-bub3-open');
  const c0 = await ev('return BU._t.clock();'); await sleep(700); const c1 = await ev('return BU._t.clock();');
  log(s, '③ 開著時 ①② 計時（700ms 前後）', [c0, c1]);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await ev('BU._t.auto(false); BU._t.clear();');
  // 一般瀏覽器（navigator.webdriver=false，不加 bub=1）
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  const p2 = await ctx.newPage(); await p2.goto(base.replace('&bub=1', '')); await p2.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BUBS);
  await ev("at('huiyao', 10, 18);", p2); await sleep(7000);
  log(s, '一般瀏覽器（webdriver=false、無 bub=1）7 秒後泡泡', await p2.evaluate(() => ({ webdriver: navigator.webdriver, url: location.search, n: document.querySelectorAll('.sbub').length, list: window.SHL_BUBS._t.list() })));
  await shot('b04-nonautomated-default-on', p2);
  await ctx.close();
  // 自動化（webdriver=true、無 bub=1）對照
  await fresh(''); await ev("at('huiyao', 10, 18);"); await sleep(6000);
  log(s, '自動化（webdriver=true、無 bub=1）6 秒後泡泡數', await page.evaluate(() => [navigator.webdriver, document.querySelectorAll('.sbub').length]));
};
// ===================== K. 畫面外指標（斜視角）＋距離 =====================
SEC.ptr = async () => {
  const s = 'ptr';
  await fresh('&bub=1&iso=1&walk=1'); await ev("at('huiyao', 10, 18); BU._t.auto(false); BU._t.clear();"); await page.waitForSelector('[data-testid=isostage]', { timeout: 20000 }); await sleep(300);
  await ev("const q = S.quests.find((x) => x.status === 'hidden'); if (q) { q.__g = q.giver; q.giver = 'np_miner'; } K.emit();"); await sleep(100);
  const off = await page.evaluate(() => { const T = window.SHL_ISO._t, f = document.querySelector('.fig[data-v=np_miner]'), q = f._iso; let best = null; for (let c = 2; c < 70; c += 1) for (let r = 2; r < 70; r += 1) { if (!T.free(T.AREA.huiyao, c, r)) continue; const d = Math.hypot(c - q.c, r - q.r); if (!best || d > best[2]) best = [c, r, d]; } T.place(best[0], best[1]); return Math.round(window.SHL_ISO.dist(f)); });
  await sleep(250);
  log(s, '指標', await page.evaluate(() => Array.from(document.querySelectorAll('.sptr')).map((p) => { const r = p.getBoundingClientRect(); return { tid: p.dataset.testid, w: r.width, h: r.height, mark: p.querySelector('b').textContent, fs: getComputedStyle(p.querySelector('b')).fontSize }; })));
  if (await has('[data-testid=offptr-np_miner]')) { await page.hover('[data-testid=offptr-np_miner]'); await sleep(120); log(s, '指標 hover', [await txt('[data-testid=offptr-np_miner] .sptr-tip'), off]); }
  await shot('k01-offscreen-ptr-hover');
};
// ===================== L. EN 長字放進 2 字鈕（模擬：把鈕上的中文換成 STRINGS EN） =====================
SEC.en = async () => {
  const s = 'en';
  await fresh(); await ev("at('huiyao', 10, 10); const L = FO.scene(null, true).walk; FO.open(L.find((x) => !FO.stealWhy(x) && FO.bag(x).length));"); await sleep(80);
  const EN = { 對話: 'Talk', 交易: 'Trade', 查看: 'Look', 下手: 'Act', 閒聊: 'Chat', 打聽: 'Ask', 打點: 'Tip', 返回: 'Back', 藥: 'Dose', 攻擊: 'Attack', 搶劫: 'Rob', 偷: 'Steal', 下藥: 'Drug', 殺: 'Kill', 服務: 'Service' };
  const meas = async () => page.evaluate((EN) => Array.from(document.querySelectorAll('.rgb span')).map((sp) => { const zh = sp.textContent; if (EN[zh]) sp.textContent = EN[zh]; return { zh, en: sp.textContent, sw: sp.scrollWidth, cw: sp.clientWidth, btnW: sp.parentElement.getBoundingClientRect().width, overflow: sp.scrollWidth > sp.clientWidth }; }), EN);
  log(s, '有沒有語言切換（STR／lang 設定）', await page.evaluate(() => ({ htmlLang: document.documentElement.lang, hasEnToggle: /English|EN\b/.test(document.body.innerText) })));
  log(s, '第一層 EN 模擬', await meas());
  await page.click('[data-testid=ring-hand]'); await sleep(60); log(s, '下手層 EN 模擬', await meas());
  await shot('l01-en-sim-hand');
  await page.keyboard.press('Escape'); await page.click('[data-testid=ring-talk]'); await sleep(60); log(s, '對話層 EN 模擬', await meas());
};

(async () => {
  const srv = await serve(); base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0';
  const browser = await chromium.launch(); const errs = [];
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const list = WANT.length ? WANT : Object.keys(SEC);
  for (const k of list) {
    try { await SEC[k](browser); } catch (e) { log(k, 'ERROR', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
    fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(rec[k] || {}, null, 1));
  }
  log('all', '頁面錯誤', errs.slice(0, 5));
  await browser.close(); srv.close();
})();
