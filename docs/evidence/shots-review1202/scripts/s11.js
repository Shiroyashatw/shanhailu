delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const rectOf = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);
const enter = async (page, bid) => { await H.clickSel(page, '[data-testid=bld-' + bid + ']'); for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (await page.evaluate((b) => SHL.state.townTab === b && !!document.querySelector('[data-testid=bp-body]') && !SHL_LOCAL3D.walking(), bid)) break; } await page.waitForTimeout(500); await page.mouse.move(1270, 715); };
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
    if (O.afterSteal.tab !== 'hy_market') await enter(page, 'hy_market');
    if (!(await page.evaluate(() => !!document.querySelector('[data-testid=black-steal]')))) { if (await page.evaluate(() => !!document.querySelector('[data-testid=bp-card-dark]'))) { await H.clickSel(page, '[data-testid=bp-card-dark]'); await page.waitForTimeout(600); } }
    O.second = { stealButton: await page.evaluate(() => { const b = document.querySelector('[data-testid=black-steal]'); return b ? { text: b.textContent, disabled: b.disabled, title: b.title } : null; }) };
    await H.shot(page, 'S11_dark_subpage_after.png');
    if (O.second.stealButton && !O.second.stealButton.disabled) { await H.clickSel(page, '[data-testid=black-steal]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700); Object.assign(O.second, await measure()); O.second.file = await H.shot(page, 'S11_steal_second.png'); }
    else O.second.note = '偷過之後「偷東西」這顆鈕變成不能按，面板打不開（見 S11_dark_subpage_after.png）。';
  } else O.second = { note: '偷完之後不在鎮上（' + O.afterSteal.scene + '），沒辦法再開。' };
  H.json('S11.json', O); G.S11 = O;
}
// ================= S12 商店 =================
{
  await H.boot(page, G.base, 20261202);
  const O = { item: 'S12', env, note: '灰窯鎮白天 08:00。回春藥鋪（hy_apoth）與天星分號（hy_market，類型 market；貨架 26 樣、每頁 18 格、分 2 頁）的「買賣」頁。角標＝格子上的小字：.pr（右下價錢）、.ar（上方漲跌箭頭／季節字）、.tl（左上數量）。hover＝滑鼠移到貨架格上，右邊那塊說明卡（.trade）。', shops: {} };
  const meas = () => page.evaluate(() => { const body = document.querySelector('[data-testid=bp-body]'), cells = Array.from(body.querySelectorAll('.shelf .cell, [data-testid^=shop-].cell')), q = (sel) => { const e = body.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { fontSize: cs.fontSize, lineHeight: cs.lineHeight, sample: e.textContent.trim(), boxPx: [Math.round(r.width), Math.round(r.height)] }; };
    const c0 = cells[0], r = c0.getBoundingClientRect(), ic = c0.querySelector('i.px'), ir = ic ? ic.getBoundingClientRect() : null, c1 = cells[1] ? cells[1].getBoundingClientRect() : null, pg = body.querySelector('[data-testid=shop-page]');
    return { shelfCellsOnPage: body.querySelectorAll('[data-testid^=shop-].cell').length, buybackCells: body.querySelectorAll('[data-testid^=buyback-]').length, cellPx: [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10], cellPitchPx: c1 ? Math.round(c1.left - r.left) : null, iconPx: ir ? [Math.round(ir.width), Math.round(ir.height)] : null, badges: { 'pr（價錢）': q('.cell .pr'), 'ar（漲跌／季節）': q('.cell .ar'), 'tl（數量）': q('.cell .tl'), 'sz（尺寸）': q('.cell .sz') }, pageButton: pg ? { text: pg.textContent.trim(), fontSize: getComputedStyle(pg).fontSize, px: [Math.round(pg.getBoundingClientRect().width), Math.round(pg.getBoundingClientRect().height)] } : null, sectionTitleFont: (() => { const t = body.querySelector('.ttl'); return t ? getComputedStyle(t).fontSize : null; })() }; });
  const hover = async (tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid=' + tid + ']'), r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, cell: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } }; }, tid); await page.mouse.move(c.x, c.y); await page.waitForTimeout(500);
    const card = await page.evaluate(() => { const body = document.querySelector('[data-testid=bp-body]'), cards = Array.from(body.querySelectorAll('.trade')).filter((e) => e.getBoundingClientRect().width > 0), e = cards.find((x) => x.querySelector('.tnm')) || cards[cards.length - 1], floats = Array.from(document.querySelectorAll('.tip, .tooltip, #tip, .hovercard')).filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.className); if (!e) return { none: true, floats }; const r = e.getBoundingClientRect(), col = e.closest('.col').getBoundingClientRect(); return { rectViewport: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, inCenterColumn: { x: Math.round(r.x - col.x), y: Math.round(r.y - col.y) }, position: getComputedStyle(e).position, followsCursor: false, name: (e.querySelector('.tnm') || {}).textContent, nameFont: e.querySelector('.tnm') ? getComputedStyle(e.querySelector('.tnm')).fontSize : null, descFont: e.querySelector('.tds') ? getComputedStyle(e.querySelector('.tds')).fontSize : null, priceFont: e.querySelector('.tprice') ? getComputedStyle(e.querySelector('.tprice')).fontSize : null, floatingTooltipElements: floats }; });
    return { hoveredCell: tid, cellRect: c.cell, card, distanceCellToCardPx: card.rectViewport ? card.rectViewport.x - (c.cell.x + c.cell.w) : null }; };
  for (const [key, bid, name] of [['apoth', 'hy_apoth', '回春藥鋪'], ['market', 'hy_market', '市集（天星分號）']]) {
    await enter(page, bid); const s = O.shops[key] = { name };
    s.homeCards = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=bp-card-]')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
    await H.clickSel(page, '[data-testid=bp-card-shop]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700);
    s.page1 = await meas(); s.page1.file = await H.shot(page, 'S12_' + key + '.png');
    const ids = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=shop-].cell')).map((e) => e.dataset.testid));
    s.hoverFirst = await hover(ids[0]); s.hoverFirst.file = await H.shot(page, 'S12_' + key + '_hover_first.png');
    s.hoverLast = await hover(ids[ids.length - 1]); s.hoverLast.file = await H.shot(page, 'S12_' + key + '_hover_last.png');
    s.cardMovesWithCell = JSON.stringify(s.hoverFirst.card.rectViewport) !== JSON.stringify(s.hoverLast.card.rectViewport);
    if (s.page1.pageButton) { await H.clickSel(page, '[data-testid=shop-page]'); await page.mouse.move(1270, 715); await page.waitForTimeout(600); s.page2 = await meas(); s.page2.file = await H.shot(page, 'S12_' + key + '_page2.png'); }
    await H.clickSel(page, '[data-testid=btn-street]'); await page.waitForTimeout(1500);
  }
  H.json('S12.json', O); G.S12 = O;
}
// ================= S13 打烊商會 =================
{
  await H.boot(page, G.base, 20261202);
  const O = { item: 'S13', env, note: '灰窯鎮的天星分號（天星商會的分號；營業到 20:00）。捷徑：用 page.evaluate 直接把 S.t 設成當天 21:00（不經時間結算）。先拍街景，再點建築拍面板。' };
  await page.evaluate(() => { const S = SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; SHL_TIME._force({ wx: 'clear' }); SHL._k.emit(); }); await page.waitForTimeout(2500);
  O.street = await page.evaluate(() => { const g = (t) => document.querySelector('[data-testid="' + t + '"]'), rc = (e) => { if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0, text: e.textContent.trim().slice(0, 40), title: e.title || '' }; };
    const st = SHL_LOCAL3D.state(); return { clock: g('clock').textContent.replace(/\s+/g, ' ').trim(), 'bld-hy_market（建築點擊框）': rc(g('bld-hy_market')), 'shut-hy_market（打烊牌）': rc(g('shut-hy_market')), shutSignsOnStreet: Array.from(document.querySelectorAll('[data-testid^=shut-]')).map((e) => e.dataset.testid + ':' + e.textContent.trim()), namedNpcTags: Array.from(document.querySelectorAll('[data-testid^=npc-]')).map((e) => e.dataset.testid + ':' + e.textContent.trim().slice(0, 20)), keeperNpcOnStreet: !!g('npc-np_qian'), labs3d: st && st.labs ? Object.keys(st.labs) : null, npcs3dVisible: st ? st.npcs.length : null, walkers3d: st ? st.walkers : null }; });
  O.street.file = await H.shot(page, 'S13_street_2100.png');
  await enter(page, 'hy_market');
  O.panel = await page.evaluate(() => { const g = (t) => document.querySelector('[data-testid="' + t + '"]'), vis = (e) => !!e && e.getBoundingClientRect().width > 0; const face = g('bp-face');
    return { opened: SHL.state.townTab === 'hy_market', 'bp-face（掌櫃頭像）present': vis(face), faceHtml: face ? face.outerHTML.slice(0, 200) : null, facePx: face ? [Math.round(face.getBoundingClientRect().width), Math.round(face.getBoundingClientRect().height)] : null, who: (g('bld-who') || {}).textContent, hours: (g('bp-hours') || {}).textContent, shutBadge: (g('shop-shut') || {}).textContent || null, say: (g('say') || {}).textContent,
      cards: Array.from(document.querySelectorAll('[data-testid^=bp-card-]')).map((e) => ({ id: e.dataset.testid, text: e.textContent.replace(/\s+/g, ' ').trim(), disabled: !!e.disabled || e.classList.contains('dis'), cls: e.className })), headerButtons: Array.from(document.querySelectorAll('[data-testid=btn-talk], [data-testid=btn-street], [data-testid^=bp-st-], [data-testid=btn-law]')).map((e) => ({ id: e.dataset.testid, text: e.textContent.replace(/\s+/g, ' ').trim(), disabled: !!e.disabled || e.classList.contains('dis') })) }; });
  O.panel.clickableCards = O.panel.cards.filter((c) => !c.disabled).map((c) => c.text); O.panel.disabledCards = O.panel.cards.filter((c) => c.disabled).map((c) => c.text);
  O.panel.file = await H.shot(page, 'S13_panel_2100.png');
  H.json('S13.json', O); G.S13 = O;
}
// ================= S14 勢力詳情 =================
{
  await H.boot(page, G.base, 20261202);
  const O = { item: 'S14', env, note: '剛開局（只認識破曉軍團、天星商會、鴉衛 3 個）。點左欄「勢力 3　點開看全部」打開勢力頁；預設分頁「往來」，另一個分頁「勢力總覽」。' };
  await H.clickSel(page, '[data-testid=reps]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700);
  const tabs = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=ftab-]')).map((e) => e.textContent.trim()));
  O.tabs = await tabs();
  O.defaultTab = await page.evaluate(() => { const ov = document.querySelector('[data-testid=overlay-faction]'); return { tab: SHL_WORLDUI.tab(), factionCardsListed: ov.querySelectorAll('[data-testid^=fcard-]').length, names: Array.from(ov.querySelectorAll('[data-testid^=fcard-]')).map((e) => e.innerText.split('\n')[0]), unknownHintText: (Array.from(ov.querySelectorAll('p, .sub, div')).map((e) => e.textContent.trim()).find((t) => /^還有 \d+ 個勢力你還不知道/.test(t)) || null), uncontactedListedByName: false }; });
  O.defaultTab.file = await H.shot(page, 'S14_factions_default.png');
  await H.clickSel(page, '[data-testid=ftab-all]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700);
  O.allTab = await page.evaluate(() => { const ov = document.querySelector('[data-testid=overlay-faction]'), rows = Array.from(ov.querySelectorAll('[data-testid^=frow-]')); return { rowsListed: rows.length, groups: Array.from(ov.querySelectorAll('h3')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()), rowsWithReputation: rows.filter((r) => r.querySelector('.frep')).length, uncontactedShownWithFullNameAndDesc: rows.filter((r) => !r.querySelector('.frep')).length, first8: rows.slice(0, 8).map((r) => r.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)), rowFont: rows[0] ? getComputedStyle(rows[0]).fontSize : null, descFont: rows[0] && rows[0].querySelector('.fds') ? getComputedStyle(rows[0].querySelector('.fds')).fontSize : null }; });
  O.allTab.file = await H.shot(page, 'S14_factions_all.png');
  const firstUn = await page.evaluate(() => { const r = Array.from(document.querySelectorAll('[data-testid^=frow-]')).find((x) => !x.querySelector('.frep')); return r ? r.dataset.testid : null; });
  if (firstUn) { await H.clickSel(page, '[data-testid=' + firstUn + ']'); await page.mouse.move(1270, 715); await page.waitForTimeout(600); O.detailOfUncontacted = await page.evaluate(() => { const d = document.querySelector('[data-testid^=fdet-]'); return d ? { id: d.dataset.testid, rows: Array.from(d.children).map((c) => c.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)) } : null; }); O.detailOfUncontacted.file = await H.shot(page, 'S14_faction_detail_uncontacted.png'); }
  H.json('S14.json', O); G.S14 = O;
}
return { S11: { first: G.S11.first, outcome: G.S11.stealOutcome, steps: G.S11.eventSteps, after: G.S11.afterSteal, second: G.S11.second }, S12: Object.keys(G.S12.shops).map((k) => { const s = G.S12.shops[k]; return [k, JSON.stringify(s.page1), JSON.stringify(s.hoverFirst), JSON.stringify(s.hoverLast.card.rectViewport), s.cardMovesWithCell, s.page2 && s.page2.shelfCellsOnPage]; }), S13: G.S13, S14: G.S14 };
