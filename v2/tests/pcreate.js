// V2-P1 捏人：真鍵盤從開新局走到出門（男、女各一次；回上一步、隨機、改名）、存讀檔樣子與名字都在、舊存檔（沒有 P.look）不壞、
// 說明頁「開新局」、銅鏡不能改族與男女、有 PC_ART 的四排與沒有 PC_ART 都走得完。
// 用法：node v2/tests/pcreate.js（設 SHOTS=資料夾 另外出圖）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOTS = process.env.SHOTS, ART = fs.existsSync(path.resolve(__dirname, '../js/art_pc.js'));
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  // art：1 有 PC_ART（art_pc.js 還沒有就用這裡的假表）、0 沒有
  const open = async (art) => {
    const x = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await x.newPage();
    p.on('pageerror', e => errs.push(e.message));
    if (!art) await p.route('**/art_pc.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    else if (!ART) await p.addInitScript(() => { window.PC_ART = { hair: { m: [['short', '短髮'], ['topknot', '髮髻'], ['wild', '亂髮']], f: [['pony', '馬尾'], ['bun', '包子頭'], ['braid', '辮子']], any: [['long', '長髮'], ['band', '束帶']] }, face: [0, 1, 2, 3, 4, 5].map(i => [i, '臉' + i]), acc: [['', '沒有'], ['scarf', '紅圍巾'], ['mole', '痣']], outfit: { m: [['m1', '短打'], ['m2', '長衫']], f: [['f1', '襦裙'], ['f2', '勁裝']] } }; });
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await up(p); return p;
  };
  const up = (p) => p.waitForFunction(() => typeof S !== 'undefined' && S && P && (PANEL || S.turn || P.look), null, { timeout: 180000 });
  const st = (p) => p.evaluate(() => { const q = (s) => panelEl.querySelector(s), r = panelEl.getBoundingClientRect(), bd = q('.body'); return { t: PANEL ? q('h2').textContent : '', race: P.race || 'human', look: P.look, name: P.name, intro: !!document.getElementById('intro'),
    step: PANEL && PANEL.step, sex: PANEL && PANEL.sex, c: PANEL && PANEL.d && Object.assign({}, PANEL.d[PANEL.sex]), nm: PANEL && PANEL.nm && PANEL.nm[PANEL.sex], rows: [...panelEl.querySelectorAll('.lkp-row > span')].map(x => x.firstChild.data), heads: [...panelEl.querySelectorAll('[data-arg^="head:"]')].map(x => x.dataset.arg.slice(5)), fit: !PANEL || (r.bottom <= 800 && bd.scrollHeight <= bd.clientHeight + 1 && bd.scrollWidth <= bd.clientWidth && [...panelEl.querySelectorAll('.lkc img')].every(i => { const a = i.getBoundingClientRect(), q = i.parentNode.getBoundingClientRect(); return a.left >= q.left && a.right <= q.right && a.bottom <= q.bottom; })) }; });
  const key = async (p, ...ks) => { for (const k of ks) await p.keyboard.press(k); return st(p); };
  const shot = async (p, n) => { if (SHOTS) { await p.waitForTimeout(250); await p.screenshot({ path: SHOTS + '/' + n + '.png' }); } };
  // 看完開場、上路、站在西山道
  const leave = async (p, name) => {
    let r = await st(p); ok(r.intro, '取完名字播開場');
    for (let i = 0; i < 40 && (await st(p)).intro; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(250); }
    const txt = await p.evaluate(() => PANEL && panelEl.textContent); ok(txt && txt.includes(`你是${name}`), '西山道的面板叫得出名字：' + String(txt).slice(0, 40)); await shot(p, 'go_' + name);
    await key(p, 'Digit1'); const x0 = await p.evaluate(() => P.x); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
    ok(await p.evaluate((x) => !PANEL && P.x === x + 1, x0), '出門走得動');
  };

  // 1. 男：每一步都能回上一步
  let p = await open(1), r = await st(p); ok(r.t === '你是哪一族', '先選族');
  await key(p, 'ArrowRight'); await shot(p, '1_race'); r = await key(p, 'Enter'); ok(r.t === '你是男是女' && r.race === 'fox' && r.fit, '再選男女 ' + r.t); await shot(p, '2_sex');
  r = await key(p, 'Escape'); ok(r.t === '你是哪一族' && r.race === 'fox', 'Esc 回選族，選過的還在');
  r = await key(p, 'ArrowLeft', 'Enter', 'ArrowRight'); ok(r.sex === 'f' && r.race === 'human' && !r.c.race, '方向鍵選女');
  r = await key(p, 'ArrowLeft', 'Digit1'); const heads = r.heads; ok(r.t === '你的樣子' && r.c.sex === 'm' && r.fit, '按 1 到樣子，1280×800 放得下 ' + r.rows); await shot(p, '3_style_m');
  ok(r.rows.join() === '髮式,髮色,膚色,臉,配飾,衣款,身形,衣色', '有 PC_ART：八排都在 ' + r.rows);
  const h0 = r.c.head; r = await key(p, 'ArrowRight'); ok(r.c.head === heads[1] && r.c.head !== h0, '左右鍵換髮式 ' + r.c.head);
  const c0 = r.c.hair; r = await key(p, 'ArrowDown', 'ArrowRight'); ok(r.c.hair !== c0, '下一排：換髮色 ' + r.c.hair);
  r = await key(p, 'ArrowUp', 'ArrowUp', 'ArrowLeft'); ok(r.c.cloth === '#e8e2d0', '往上繞到最後一排，左鍵繞到最後一色 ' + r.c.cloth);
  const D = []; for (let i = 0; i < 4; i++) { D.push(await p.evaluate(() => PANEL.dir)); await key(p, 'KeyQ'); } ok(D.join() === '0,1,2,3', 'Q 轉四面 ' + D);
  const seen = new Set(); for (let i = 0; i < 6; i++) { r = await key(p, 'Digit3'); seen.add(JSON.stringify(r.c)); ok(r.heads.includes(r.c.head) && r.c.sex === 'm', '隨機的髮式在清單裡 ' + r.c.head); } ok(seen.size > 3, '隨機會變 ' + seen.size);
  const mine = r.c; r = await key(p, 'Backspace', 'ArrowRight', 'Enter'); ok(r.c.sex === 'f' && r.heads.join() !== heads.join(), '退格回男女；女的髮式是另一份 ' + r.heads); await shot(p, '3_style_f');
  r = await key(p, 'Digit2', 'ArrowLeft', 'Enter'); ok(JSON.stringify(r.c) === JSON.stringify(mine), '換回男的，剛才捏的還在');
  r = await key(p, 'Enter'); ok(r.t === '你的名字' && r.fit && /^[\p{L}]{2,6}$/u.test(r.nm), '預設就有名字：' + r.nm); await shot(p, '4_name');
  const n0 = r.nm; await p.click('[data-act="dice"]'); r = await st(p); ok(r.nm !== n0, '骰子換名字 ' + r.nm);
  await p.waitForFunction(() => document.activeElement && document.activeElement.id === 'pc-name');
  await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); r = await key(p, 'Enter'); ok(r.t === '你的名字' && !r.look, '空的名字不給過'); await p.waitForFunction(() => document.activeElement.id === 'pc-name');
  await p.keyboard.type(' 阿<b>, 山3水火土木'); r = await st(p); ok(r.nm === '阿b山3水火', '去掉空白與符號、最多六個字 ' + r.nm);
  r = await key(p, 'Escape'); ok(r.t === '你的樣子', '打字時 Esc 回樣子'); r = await key(p, 'Enter'); ok(r.nm === '阿b山3水火', '回來名字還在');
  await p.waitForFunction(() => document.activeElement.id === 'pc-name'); await p.keyboard.press('Control+A'); await p.keyboard.type('石阿山'); r = await key(p, 'Enter');
  ok(r.name === '石阿山' && r.look.sex === 'm' && ['head', 'hair', 'skin', 'cloth', 'face', 'acc', 'outfit'].every(k => r.look[k] === mine[k]), '存進 P.name 與 P.look ' + JSON.stringify(r.look));
  ok(await p.evaluate(() => { const L = plook(); return ['face', 'acc', 'outfit'].every(k => L[k] === P.look[k]); }), 'plook 帶著臉、配飾、衣款');
  await leave(p, '石阿山');
  await p.reload(); await up(p); let r2 = await st(p); ok(r2.name === '石阿山' && JSON.stringify(r2.look) === JSON.stringify(r.look) && !r2.t, '重新整理：樣子與名字都在、不再問');
  ok(await p.evaluate(() => { window.ACT_FAST = true; newGame(); const r = P.name; closePanel(); window.ACT_FAST = false; return r; }) === '石阿山', '死後重來沿用名字');
  await p.context().close();

  // 2. 女：沒有 PC_ART 也走得完；白民天生白髮
  p = await open(0); r = await key(p, 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter', 'KeyD', 'Enter'); ok(r.race === 'baimin' && r.c.sex === 'f' && r.fit, '白民女：到樣子');
  ok(r.rows.join() === '髮式,髮色,膚色,身形,衣色', '沒有 PC_ART：那三排不顯示 ' + r.rows); await shot(p, '5_noart');
  const hc = r.c.hair; r = await key(p, 'ArrowDown', 'ArrowRight'); ok(r.c.hair === hc, '天生的髮色不能改');
  r = await key(p, 'Digit3', 'Enter', 'Enter'); ok(r.look && r.look.sex === 'f' && r.look.race === 'baimin' && !('face' in r.look) && r.name !== '沈衡', '女：存好 ' + r.name + JSON.stringify(r.look));
  ok((await p.evaluate(() => ['you', 'title', 'young', 'hero'].map(pcCall).join())) === '你,姑娘,姑娘,女俠', 'pcCall 女'); await leave(p, r.name);

  // 3. 銅鏡：族、男女、名字都沒有；Esc 不改
  r = await p.evaluate(() => { window.NO_TUT = 1; plPanel(1); return { no: !panelEl.querySelector('[data-act="sex"], [data-act="back"], #pc-name') }; }); let m = await st(p); ok(r.no && m.t === '銅鏡' && m.rows.includes('衣色'), '銅鏡：沒有族、男女、名字，衣色改得了 ' + m.rows); await shot(p, '6_mirror');
  const L0 = JSON.stringify(m.look); m = await key(p, 'ArrowRight', 'Escape'); ok(!m.t && JSON.stringify(m.look) === L0, '銅鏡 Esc：不改');
  await p.evaluate(() => plPanel(1)); m = await key(p, 'ArrowRight', 'Enter'); ok(!m.t && m.look.head !== JSON.parse(L0).head && m.look.sex === 'f' && m.look.race === 'baimin', '銅鏡 Enter：換了髮式，族與男女沒動');

  // 4. 舊存檔（沒有 P.look）：照舊能玩，說一次怎麼開新局；H →「開新局」要按兩下，然後從選族問起
  await p.evaluate(() => { closePanel(); newGame(); delete P.look; S.turn = 50; S.t = 900; S.flags.tutDone = 1; localStorage.setItem(SAVE_KEY, serialize()); window.save = save = () => {}; });
  await p.reload(); await up(p); m = await st(p); ok(!m.t && !m.look && await p.evaluate(() => plook().scarf === 1 && plook().face === undefined && pcCall('title') === '公子'), '舊存檔照舊是紅圍巾藍衣');
  ok(await p.evaluate(() => S.log.filter(l => /開新局/.test(l.t)).length === 1), '說一次「按 H 開新局」');
  await key(p, 'KeyH'); await shot(p, '7_help'); m = await key(p, 'Digit2'); ok(m.t === '說明' && await p.evaluate(() => S.turn === 50), '第一下只問'); await shot(p, '8_help_sure');
  m = await key(p, 'Digit2'); ok(m.t === '你是哪一族' && !m.look, '第二下從選族問起 ' + m.t);

  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();
