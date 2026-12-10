// V2-ZF 文字上色（hl.js）：node v2/tests/hl.js
// 跳脫（玩家名字帶 <b> 不會變成標籤）、長詞優先、一個字不認、排除表、五類各認得出真名字、物照品級、人名換了詞表跟著換、
// 帶 HTML 的句子只對文字上色、textContent 跟原字串一樣（日誌、泡泡）、S.log 存原字串、同一句第二次走快取、明確標記與 hlStrip、泡泡上色後量位置照樣對
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); save = () => {}; newGame(); const out = {}, fail = [];
    const ok = (c, m) => { if (!c) fail.push(m); };
    const spans = (h) => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('span')].map(s => [s.className, s.textContent]); };
    const cat = (t) => spans(hl(t)).map(([c, w]) => c.split(' ')[0].slice(3) + ':' + w);
    // 跳脫
    P.name = '<b>阿柏</b>&<i>'; const t0 = `${P.name}在灰窯鎮買了止血草。`; log(t0);
    const last = logEl.lastElementChild;
    ok(last.textContent === t0, '日誌的字跟原字串不一樣：' + last.textContent);
    ok(![...last.querySelectorAll('b, i')].some(x => !x.classList.contains('hl-n')), '玩家名字的標籤被當成 HTML：' + last.innerHTML);
    ok(S.log[S.log.length - 1].t === t0, 'S.log 存的不是原字串');
    ok(cat(t0).includes('p:' + P.name), '玩家名字沒認成人 ' + JSON.stringify(cat(t0)));
    // 長詞優先
    ok(JSON.stringify(cat('灰窯鎮水井廣場的人')) === '["d:灰窯鎮水井廣場"]', '長詞沒優先 ' + JSON.stringify(cat('灰窯鎮水井廣場的人')));
    ok(JSON.stringify(cat('破曉營校場')) === '["d:破曉營校場"]', '破曉營校場被拆開 ' + JSON.stringify(cat('破曉營校場')));
    // 一個字不認、排除表
    ok(cat('帶兩根柴、一壺酒、一包丸、墨。').length === 0, '一個字的名字被上色 ' + JSON.stringify(cat('帶兩根柴、一壺酒、一包丸、墨。')));
    ok(cat('身上的銀兩不多，村裡也沒人。').length === 0, '排除表的詞被上色 ' + JSON.stringify(cat('身上的銀兩不多，村裡也沒人。')));
    ok(cat('路人、病人、難民都在看。').length === 0, '路人稱呼被當成人名');
    ok(cat('守關兵和天星管事吵起來。').every(x => !x.startsWith('p:')), '職業被當成人名 ' + JSON.stringify(cat('守關兵和天星管事吵起來。')));
    // 五類
    const five = { p: ['周秤頭', '白朮', '柳三娘', '錢四海'], d: ['灰窯鎮', '渡陰關', '青霧藥林', '天星分號'], i: ['止血草', '生肉', '獵刀', '金創藥水'],
      f: ['破曉軍團', '懸壺社', '魚會', '拜裂教', '夏第 25 日'], x: ['灰髯狼', '時疫', '獸潮', '風寒', '偷竊'] };
    // 只有人、地、物包 span；勢力與日子、危險認得但不上色（製作人說五顏六色看得吃力）
    for (const k in five) for (const w of five[k]) { const c = cat('那邊是' + w + '。'); ok(JSON.stringify(c) === JSON.stringify('pdi'.includes(k) ? [k + ':' + w] : []), `${w}（${k}）上色不對：${JSON.stringify(c)}`); }
    // 物照品級：句子裡寫明的品級、材料本身的品級
    ok(hl('你拿到長刀（稀有）。').includes('hl-i q-rare'), '寫明稀有的沒照品級 ' + hl('你拿到長刀（稀有）。'));
    { const id = Object.keys(ITEMS).find(k => ITEMS[k].n === '鬼面蕈'); ok(baseGrade(id) === 'blue' && /hl-i q-blue/.test(hl('採到鬼面蕈。')), '材料本身是良品（鬼面蕈）的沒上良品色 ' + hl('採到鬼面蕈。')); }
    // 本事、數量
    ok(hl('你學會了〈奪命〉，花了 30 兩。') === '你學會了〈奪命〉，花了 30 兩。', '〈本事〉、銀兩不該上色 ' + hl('你學會了〈奪命〉，花了 30 兩。'));
    ok(cat('學會了〈灰窯鎮〉。').length === 0, '〈…〉裡的字被拿去認');
    // 同一句裡重複的詞只上第一次
    ok(cat('肥鯉、肥鯉、肥鯉').length === 1, '重複的詞每次都上色');
    // 整行已經有顏色的不疊名詞色；鎮民說的話照上
    for (const c of ['good', 'bad', 'crime', 'sys', 'mile']) ok(hl('周秤頭在灰窯鎮買了止血草。', c) === '周秤頭在灰窯鎮買了止血草。', c + ' 行還在疊名詞色');
    ok(spans(hl('周秤頭在灰窯鎮買了止血草。', 'npc')).length === 3, '鎮民說的話沒上色');
    // 人名換了詞表跟著換
    P.name = '聞人雪舟'; ok(cat('聞人雪舟到了。').includes('p:聞人雪舟'), '玩家改名後沒認得新名字');
    const sd = SEAT_DEFS.find(d => d.n.length >= 2), old = sd.n;
    seatLeave(sd.id, 'migrate'); seatFill(sd.id); seatApply(); const nw = DEF[sd.id].n;
    ok(nw !== old && cat(`${nw}接了位子。`).includes('p:' + nw), `接班的新人沒進詞表：${old} → ${nw} ${JSON.stringify(cat(nw + '接了位子。'))}`);
    ok(cat(`${old}走了。`).includes('p:' + old), '上一任的名字不認了');
    // 帶 HTML 的句子
    const h0 = '<b>灰窯鎮</b>的<span class="z" title="止血草">止血草</span> &amp; 30 兩', h1 = hlHTML(h0);
    const d1 = document.createElement('div'), d0 = document.createElement('div'); d1.innerHTML = h1; d0.innerHTML = h0;
    ok(d1.textContent === d0.textContent && d1.querySelector('b > .hl-d') && d1.querySelector('span.z > .hl-i') && d1.querySelector('span.z').title === '止血草', 'hlHTML 弄壞了既有標籤：' + h1);
    // 明確標記
    ok(JSON.stringify(cat('{地:槐樹蔭}下有人')) === '["d:槐樹蔭"]', '明確標記沒認 ' + JSON.stringify(cat('{地:槐樹蔭}下有人')));
    ok(cat('{=:灰窯鎮}的人').length === 0, '{=:…} 還是上了色');
    ok(hlStrip('到{地:槐樹蔭}找{人:老周}，{x}不動') === '到槐樹蔭找老周，{x}不動', 'hlStrip 不對');
    // 快取
    let n = 0; const run0 = hlRun; hlRun = function () { n++; return run0.apply(this, arguments); };
    const s = '周秤頭在小溪東岸等你，帶上竹釣竿。' + Math.random(); const a1 = hl(s), n1 = n, a2 = hl(s);
    hlRun = run0; ok(n1 === 1 && n === 1 && a1 === a2, `同一句第二次沒走快取（算了 ${n} 次）`);
    // 大量真句子：textContent 不變
    let bad = 0; for (const m of S.log) { const dd = document.createElement('div'); dd.innerHTML = hl(m.t, m.c); if (dd.textContent !== hlStrip(m.t)) bad++; }
    for (const id in ITEMS) { const t = `你撿到了${ITEMS[id].n} ×2，值 ${ITEMS[id].v} 兩。`, dd = document.createElement('div'); dd.innerHTML = hl(t); if (dd.textContent !== t) bad++; }
    for (const d of Object.values(DEF)) for (const l of [].concat(d.lines || [])) if (typeof l === 'string') { const dd = document.createElement('div'); dd.innerHTML = hl(l, 'npc'); if (dd.textContent !== hlStrip(l)) bad++; }
    ok(!bad, `${bad} 句上色後 textContent 變了`);
    // 日誌重畫不卡：90 行重畫 50 次
    for (let i = 0; i < 90; i++) log(`第 ${i} 句：周秤頭在灰窯鎮水井廣場賣止血草，獸潮要來了。`, ['', 'good', 'bad', 'npc', 'sys'][i % 5]);
    logEl.classList.add('open'); const t1 = performance.now(); for (let i = 0; i < 50; i++) UI.log(); out.redraw = Math.round((performance.now() - t1) / 50 * 100) / 100; logEl.classList.remove('open'); UI.log();
    out.fail = fail; return out;
  });
  console.log('日誌 90 行重畫一次平均', r.redraw, 'ms');
  assert.deepStrictEqual(r.fail, [], r.fail.join('\n'));
  // 泡泡：上色後字不變、量寬高與避開介面照樣對、畫面外縮成一條
  const q = await p.evaluate(() => {
    const ts = 16 * zoom / dpr, put = (e, fx, fy) => { e.x = Math.floor(fx * app.clientWidth / ts + camx / 16); e.y = Math.floor(fy * app.clientHeight / ts + camy / 16); ANIM.clear(); };
    const es = S.ents.filter(e => e.k === 'npc' && !e.dead), t = '「去青霧藥林採六株止血草，交給回春藥鋪的白朮。路上小心灰髯狼。」';
    for (const s of SAYS.slice()) sayDrop(s); closePanel(); headClose();
    put(es[0], .93, .9); say(es[0], t, { ms: 60000 }); put(es[1], 1.2, .5); say(es[1], t, { ms: 60000 });
    return new Promise(res => setTimeout(() => {
      const a = app.getBoundingClientRect(), R = (el) => { const r = el.getBoundingClientRect(); return [r.left - a.left, r.top - a.top, r.width, r.height]; };
      const hit = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
      const bubs = [...onmap.querySelectorAll('.bub')], ui = uiRects();
      res({ n: bubs.length, colored: bubs.map(el => el.querySelectorAll('[class*="hl-"]').length), text: bubs.map(el => el.textContent), edge: bubs.map(el => el.classList.contains('edge')),
        clip: bubs.map(el => el.scrollWidth > el.clientWidth), overlap: bubs.some(el => ui.some(u => hit(R(el), u))), name: eName(es[1]), t });
    }, 250));
  });
  assert.strictEqual(q.n, 2, '泡泡數不對 ' + JSON.stringify(q));
  assert.ok(q.colored.every(n => n >= 3), '泡泡沒上色 ' + JSON.stringify(q.colored));
  assert.strictEqual(q.text[0], q.t, '泡泡的字變了');
  assert.deepStrictEqual(q.edge, [false, true], '畫面外的人沒縮成一條');
  assert.strictEqual(q.text[1], q.name + '：' + q.t, '貼邊那條的字不對');
  assert.ok(q.clip[1], '貼邊那條沒截字（…）');
  assert.ok(!q.overlap, '泡泡壓到介面');
  assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join(' | '));
  await b.close();
  console.log('hl ok');
})().catch(e => { console.error(e); process.exit(1); });
