delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const rectOf = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);
const enter = async (page, bid) => { const pt = await page.evaluate((bid) => { const e = document.querySelector('[data-testid=bld-' + bid + ']'), r = e.getBoundingClientRect(); for (let j = 1; j < 8; j++) for (let i = 1; i < 8; i++) { const x = r.left + r.width * i / 8, y = r.top + r.height * j / 8, t = document.elementFromPoint(x, y); if (t === e || e.contains(t)) return [x, y]; } return null; }, bid); if (!pt) throw new Error('bld covered ' + bid); await page.mouse.click(pt[0], pt[1]); for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (await page.evaluate((b) => SHL.state.townTab === b && !!document.querySelector('[data-testid=bp-body]') && !SHL_LOCAL3D.walking(), bid)) break; } await page.waitForTimeout(500); await page.mouse.move(1270, 715); };
const env = await H.env(page);
// ================= S11 偷竊 =================
{
  await H.boot(page, G.base, 20261202);
  const O = { item: 'S11', env, note: '灰窯鎮白天 08:00，天星分號（hy_market）。走法：點建築→首頁「暗處」卡→「偷東西」。第二張：真的偷一樣（點清單第一項；成敗由遊戲擲），處理完結果後再照同樣走法打開。' };
  await enter(page, 'hy_market');
  O.homeCards = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=bp-card-]')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  await H.clickSel(page, '[data-testid=bp-card-dark]'); await page.waitForTimeout(600); await H.shot(page, 'S11_dark_subpage.png');
  await H.clickSel(page, '[data-testid=black-steal]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700);
  const measure = () => page.evaluate(() => { const ov = document.querySelector('[data-testid=overlay-black]'), col = ov.closest('.col'), r = ov.getBoundingClientRect(), c = col.getBoundingClientRect(), fs = (e) => e ? getComputedStyle(e).fontSize : null;
    const btns = Array.from(ov.querySelectorAll('[data-testid^=black-steal-]')), dis = btns.filter((b) => b.disabled);
    const reasonTexts = Array.from(ov.querySelectorAll('p, .sub, span')).map((e) => e.textContent.trim()).filter((t) => /已經|今天|不能|偷過|明天|一天一次/.test(t));
    return { panelRectViewport: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, centerColumnRect: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.width), h: Math.round(c.height) }, panelYInCenterColumn: Math.round(r.y - c.y), panelXInCenterColumn: Math.round(r.x - c.x), itemCount: btns.length, itemsDisabled: dis.length, items: btns.map((b) => b.textContent.replace(/\s+/g, ' ').trim() + (b.disabled ? '（不能按）' : '')), disabledItemsHaveOwnReason: dis.length ? dis.some((b) => !!b.title || /已|不能|偷過/.test(b.textContent)) : null, disabledItemTitleAttr: dis.length ? dis[0].title || '' : null, textsThatExplainWhy: reasonTexts,
      font: { title: fs(ov.querySelector('h2')), note: fs(ov.querySelector('p.sub')), itemName: fs(btns[0]), itemPrice: fs(btns[0] && btns[0].querySelector('span')), drugRow: fs(ov.querySelector('.lawacts button')) }, itemButtonPx: btns[0] ? [Math.round(btns[0].getBoundingClientRect().width), Math.round(btns[0].getBoundingClientRect().height)] : null, allText: ov.innerText.split('\n').filter(Boolean).slice(0, 8), shelfGoods: (SHL.state.shops && SHL.state.shops.hy_market ? null : null) }; });
  O.first = await measure(); O.first.file = await H.shot(page, 'S11_steal_first.png');
  O.shelfNote = '貨架有 26 樣（買賣頁分 2 頁），偷竊面板最多列 12 樣（js/black.js rows.slice(0, 12)）。';
  // 真的偷一樣
  await H.clickSel(page, '[data-testid^=black-steal-]'); await page.mouse.move(1270, 715); await page.waitForTimeout(1200);
  O.stealOutcome = await page.evaluate(() => ({ scene: SHL.state.scene, overlay: SHL.state.overlay, event: SHL.state.event && { title: (SHL.state.event.dyn || {}).title || SHL.state.event.title, opts: Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((e) => e.dataset.testid + ':' + e.textContent.replace(/\s+/g, ' ').trim()) }, log: SHL.state.log.slice(-4).map((l) => l.text), pack: SHL.state.pack ? null : null }));
  await H.shot(page, 'S11_steal_result.png');
  for (let k = 0; k < 6; k++) { const d = await page.evaluate(() => ({ scene: SHL.state.scene, overlay: SHL.state.overlay, opts: Array.from(document.querySelectorAll('[data-testid^=ev-], [data-testid=btn-ev-done]')).filter((e) => !e.disabled).map((e) => e.dataset.testid) }));
    if (d.scene === 'event') { const pick = d.opts.includes('btn-ev-done') ? 'btn-ev-done' : (d.opts.find((o) => /c_accept/.test(o)) || d.opts[0]); (O.eventSteps = O.eventSteps || []).push(pick); await H.clickSel(page, '[data-testid="' + pick + '"]'); await page.waitForTimeout(900); continue; }
    if (d.overlay) { await page.evaluate(() => { const b = Array.from(document.querySelectorAll('[data-testid^=overlay-] button')).find((q) => q.textContent.trim() === '關閉'); if (b) b.click(); }); await page.waitForTimeout(500); continue; } break; }
  O.afterSteal = await page.evaluate(() => ({ scene: SHL.state.scene, loc: SHL.state.loc, tab: SHL.state.townTab, lawstrip: document.querySelector('[data-testid=lawstrip]').innerText.replace(/\s+/g, ' '), log: SHL.state.log.slice(-5).map((l) => l.text) }));
  if (O.afterSteal.scene === 'town') {
    await page.waitForTimeout(3000); if (O.afterSteal.tab !== 'hy_market') await enter(page, 'hy_market');
    O.reenterNote = '偷完回到街上時，主角站在天星分號門口，「灰窯鎮」的此地名牌剛好蓋在建築點擊框的正中央，點正中央會點到名牌（＝探查）；這裡改點框內沒被蓋住的位置。'; O.reentered = await page.evaluate(() => ({ scene: SHL.state.scene, tab: SHL.state.townTab, sub: SHL_BP.sub && SHL_BP.sub() }));
    if (!(await page.evaluate(() => !!document.querySelector('[data-testid=black-steal]')))) { if (await page.evaluate(() => !!document.querySelector('[data-testid=bp-card-dark]'))) { await H.clickSel(page, '[data-testid=bp-card-dark]'); await page.waitForTimeout(600); } }
    O.second = { stealButton: await page.evaluate(() => { const b = document.querySelector('[data-testid=black-steal]'); return b ? { text: b.textContent, disabled: b.disabled, title: b.title } : null; }) };
    await H.shot(page, 'S11_dark_subpage_after.png');
    if (O.second.stealButton && !O.second.stealButton.disabled) { await H.clickSel(page, '[data-testid=black-steal]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700); Object.assign(O.second, await measure()); O.second.file = await H.shot(page, 'S11_steal_second.png'); }
    else O.second.note = O.second.stealButton ? '偷過之後「偷東西」這顆鈕變成不能按，面板打不開（見 S11_dark_subpage_after.png）。' : '找不到「偷東西」鈕';
  } else O.second = { note: '偷完之後不在鎮上（' + O.afterSteal.scene + '），沒辦法再開。' };
  H.json('S11.json', O); G.S11 = O;
}

return { outcome: G.S11.stealOutcome, steps: G.S11.eventSteps, after: G.S11.afterSteal, re: G.S11.reentered, second: G.S11.second };
