/* 《山海錄》DEV-ART3-k（C 包）：立體場景——營地類：破曉營（含關外難民營 gd49）、撿骨師營地、鴉巢（Node + Playwright，headless Chromium；全部帶 ?art=3，除了對照組）。
 * 用法：node tests/e2e-devart3k.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3k-1201/
 * 涵蓋：預設不帶 art=3 照舊；三處都畫得出來（城鎮畫面）、gd49 是野外畫面；分鏡第 12 欄的驗收（破曉營：沒有磚瓦房、≥10 人且兩組在對練或換藥、大旗最高；
 *   撿骨師營地：骨列排好、紅霧在左三分之一、只有一個有名字的人；鴉巢：樹上小屋看得到、≥20 隻烏鴉、沒有磚瓦房）；
 *   建築、小地點、營地、採集點、出口的 testid 都在、點擊框蓋在投影出來的物件上、點了的結算跟不帶 art=3 時相同；FOLK：街上有誰照 sceneStreet；
 *   帳篷三種與動物四種（從場景資料數）；烏鴉、禿鷲、會走的人在 fx 開著時會動；日夜；出事時（點兵／獸潮、時疫、紅霧潮、鴉衛聲望）；
 *   撿骨師是有名字的人、清單裡沒有下手類的動作（SHL_PPL.acts）；鴉巢不在別處洩漏；效能（tests/lib-frames.js）；灰窯鎮、赤石廢礦、渡陰關的畫面不變（有沒有這個檔，像素一樣）；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3k-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D ? window.SHL_STAGE3D.status() : 'none'); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url, first) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, first || 'poxiao', 10, 'clear', 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const center = (page, tid) => page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const streetFigs = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).map((e) => e.dataset.v).sort().join(','));
// 建築的點擊框：蓋在投影出來的外框上，建築那一點（牆面中段）點得到這個框
const bldCheck = (page, ids) => page.evaluate((ids) => {
  const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [];
  ids.forEach((id) => {
    const e = el.querySelector('[data-testid="bld-' + id + '"]'), b = W.boxes[id];
    if (!e || !b) { out.push({ id, ok: false, why: !e ? 'noDom' : 'noBox' }); return; }
    const r = e.getBoundingClientRect(), p = X.rectOf(W, [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]);
    const fit = Math.abs(r.left - er.left - p.x) <= 2 && Math.abs(r.top - er.top - p.y) <= 2 && Math.abs(r.width - p.w) <= 2;
    const c = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]), hit = document.elementsFromPoint(er.left + c[0], er.top + c[1]).includes(e);
    out.push({ id, ok: fit && hit, fit, hit });
  });
  return out;
}, ids);
const projPt = (page, id) => page.evaluate((id) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, b = W.boxes[id], er = X.cur().el.getBoundingClientRect(), p = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]); return [er.left + p[0], er.top + p[1]]; }, id);
const sig = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify([S.loc, S.scene, S.townTab, S.t, S.pack, S.overlay || null]); });
// 畫一幀到小的離屏畫布，回傳像素（hash：像素總和；thirds：左、中、右三等分的「紅」＝r −(g+b)/2 的平均）
const pix = (page) => page.evaluate(() => {
  const X = window.SHL_LOCAL3D._x, W = X.cur().W, R = window.SHL_STAGE3D.renderer(), T = X.T(), w = 398, h = Math.round(X.cur().C.h / 2), rt = new T.WebGLRenderTarget(w, h);
  window.SHL_LOCAL3D._t.draw(); R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); R.setRenderTarget(null); rt.dispose(); window.SHL_LOCAL3D._t.draw();
  let hash = 0; const s = [0, 0, 0], n = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, t = Math.min(2, Math.floor(x * 3 / w)); s[t] += b[i] - (b[i + 1] + b[i + 2]) / 2; n[t]++; hash = (hash * 31 + b[i] + b[i + 1] * 3 + b[i + 2] * 7) % 1000000007; }
  return { hash, thirds: s.map((v, i) => Math.round(v / n[i])) };
});
const decorOf = (page) => page.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return W.decor.map((m) => { const o = m.userData.c || {}; return { vis: m.visible, npc: o.npc || null, pose: o.pose || null, when: o.when || '', v: m.userData.v || o.v, x: Math.round(m.position.x * 10) / 10, z: Math.round(m.position.z * 10) / 10, y: Math.round(m.position.y * 10) / 10 }; }); });

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const PLACES = ['poxiao', 'shigu', 'yachao'], HOURS = [[1, 10], [1, 22], [2, 7]];

  // ===== 1. 對照組（不帶 art=3） =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&fx=0&walk=0'); await p0.waitForSelector('[data-testid=town]');
  const base = {}, baseIds = {};
  for (const id of PLACES) { base[id] = []; for (const [d, h] of HOURS) { await at(p0, id, h, undefined, d); base[id].push(await streetFigs(p0)); } baseIds[id] = await p0.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] [data-testid]')).map((e) => e.getAttribute('data-testid')).filter((t) => /^(bld|spot)-/.test(t)).sort()); }
  check('預設不帶 art=3：沒有立體場景（三處、gd49 都照像素畫面）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('.lc3')));
  // 點了的結算（不帶 art=3）：每一棟、出口、小地點
  const ref = {};
  for (const id of PLACES) for (const b of baseIds[id]) { await at(p0, id, 10, 'clear', 1); await p0.click('[data-testid="' + b + '"]'); await p0.waitForTimeout(40); ref[id + ':' + b] = await sig(p0); }
  await p0.close();

  // ===== 2. 三處（art=3、fx=0） =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0&walk=0');
  for (const id of PLACES) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(80);
    const st = await pg.evaluate(() => window.SHL_LOCAL3D.state());
    const B = await pg.evaluate((id) => window.SHL_DATA.PLACES[id].buildings.slice(), id);
    check(id + '：立體場景（城鎮畫面、擺設表 ' + id + '）', st && st.area === id && st.view === 'town' && st.stage, st && [st.area, st.view]);
    const bc = await bldCheck(pg, B.concat(['gate']));
    check(id + '：' + B.length + ' 棟＋出口（bld-gate）都有點擊框、蓋在投影出來的物件上、那一點點得到它', bc.every((q) => q.ok), bc);
    const ids = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] [data-testid]')).map((e) => e.getAttribute('data-testid')).filter((t) => /^(bld|spot)-/.test(t)).sort());
    const dup = await dupIds(pg);
    check(id + '：建築、小地點、出口的 testid 跟不帶 art=3 時一樣（' + ids.join('、') + '）、每個唯一', JSON.stringify(ids) === JSON.stringify(baseIds[id]) && dup.length === 0, { ids, base: baseIds[id], dup });
    // 點畫面上的那一塊＝不帶 art=3 時點那顆鈕（結算相同）
    const cmp = [];
    for (const b of baseIds[id]) {
      await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40);
      const bid = b.slice(4), viaScene = b.startsWith('bld-') ? await projPt(pg, bid) : await center(pg, 'o3-' + b) || await center(pg, b);
      await pg.mouse.click(viaScene[0], viaScene[1]); await pg.waitForTimeout(60);
      cmp.push([b, (await sig(pg)) === ref[id + ':' + b]]);
    }
    check(id + '：點畫面上的建築／出口／小地點，結算跟不帶 art=3 時點那顆鈕完全相同', cmp.every((q) => q[1]), cmp);
    // FOLK：街上有誰照 sceneStreet
    const same = [];
    for (let i = 0; i < HOURS.length; i++) { const [d, h] = HOURS[i]; await at(pg, id, h, undefined, d); await pg.waitForTimeout(40); same.push([d + '日' + h + '時', base[id][i], await streetFigs(pg)]); }
    const vis = await pg.evaluate(() => window.SHL_LOCAL3D._t.W().npcs.filter((m) => m.visible).length);
    check(id + '：街上有名字的人＝不帶 art=3 時 sceneStreet 列的（' + same.map((q) => q[0] + '：' + (q[2] || '無')).join('；') + '），都畫出來', same.every((q) => q[1] === q[2]) && vis === same[same.length - 1][2].split(',').filter(Boolean).length, same);
  }
  // 畫了、對得到既有功能的東西
  const inter = [['poxiao', 'o3-boardrack', 'bld-px_board', 'px_board'], ['poxiao', 'o3-tagpole', 'bld-px_quarter', 'px_quarter'], ['poxiao', 'o3-medstove', 'bld-px_medic', 'px_medic'], ['shigu', 'o3-weapons', 'bld-sg_tent', 'sg_tent'], ['shigu', 'o3-gearcloth', 'bld-sg_tent', 'sg_tent']];
  const io = [];
  for (const [id, t, to, tab] of inter) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40);
    const f = await pg.evaluate((t) => { const e = document.querySelector('[data-testid=' + t + ']'); return e && e.getAttribute('data-o3for'); }, t);
    const c = await center(pg, t); if (c) { await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(60); }
    io.push([t, f === to, await pg.evaluate(() => window.SHL.state.townTab) === tab]);
  }
  check('畫了的東西可點：軍令牌的木牌架→軍令牌、軍牌串→軍需帳、藥爐→傷兵帳（工作台照舊在裡面）、兵器堆與布上的裝備→撿骨師的棚子', io.every((q) => q[1] && q[2]), io);
  await at(pg, 'poxiao', 10, 'clear', 1); await pg.waitForTimeout(40);
  check('裝飾不像能點的：營火、大旗、訓練樁、骨列、圖騰柱沒有點擊框', await pg.evaluate(() => !document.querySelector('[data-testid=o3-campfire],[data-testid=o3-dawnflag],[data-testid=o3-dummy],[data-testid=o3-bonerow],[data-testid=o3-totem]')));

  // ===== 3. 分鏡第 12 欄的驗收 =====
  // 破曉營
  await at(pg, 'poxiao', 10, 'clear', 1); await pg.waitForTimeout(60);
  const px = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.poxiao, W = window.SHL_LOCAL3D._x.cur().W, T = window.SHL_LOCAL3D._x.T();
    const tops = []; W.scene.children.forEach((o) => { if (!o.isGroup || !o.visible) return; const b = new T.Box3().setFromObject(o); if (isFinite(b.max.y)) tops.push([Math.round(b.max.y * 100) / 100, o.position.x, o.position.z, W.flags.some((f) => f.parent === o)]); });
    tops.sort((a, b) => b[0] - a[0]);
    return { houses: Object.keys(A.blds).length, tops: tops.slice(0, 3), people: W.decor.filter((m) => m.visible).length + W.npcs.filter((m) => m.visible).length };
  });
  const pxd = await decorOf(pg);
  const drill = pxd.filter((d) => d.vis && (d.pose === 'swing' || d.pose === 'strike')).length, dress = pxd.filter((d) => d.vis && d.v === 'hurt').length + pxd.filter((d) => d.vis && d.pose === 'squat').length;
  check('破曉營①：看不到任何一棟磚瓦房（擺設表沒有房子；建築全是帳篷、木柵）', px.houses === 0);
  check('破曉營②：數得到 ' + px.people + ' 人（≥10），對練 ' + drill + ' 人、換藥（傷兵＋蹲著換藥的）' + dress + ' 人', px.people >= 10 && drill >= 2 && dress >= 2, { px: px.people, drill, dress });
  check('破曉營③：大旗是畫面最高的東西（' + px.tops.map((q) => q[0]).join(' > ') + '）', px.tops[0][3] && px.tops[0][0] > px.tops[1][0] + 1, px.tops);
  // 撿骨師營地
  await at(pg, 'shigu', 10, 'clear', 1); await pg.waitForTimeout(60);
  const sg = await pg.evaluate(() => {
    const A = window.SHL_STAGE3D_DATA.AREA.shigu, rows = A.props.filter((p) => p[0] === 'bonerow'), X = window.SHL_LOCAL3D._x, W = X.cur().W;
    const onScr = rows.map((r) => { const q = X.scr(W, r[1], 0.1, r[2]); return q[0] > 0 && q[0] < 796 && q[1] > 0 && q[1] < W.h; });
    return { rows: rows.map((r) => [r[3], r[4], r[5], r[1], r[2]]), onScr, named: W.decor.filter((m) => m.visible && m.userData.c && m.userData.c.npc).map((m) => m.userData.c.npc) };
  });
  const sgPix = await pix(pg);
  check('撿骨師營地①：骨列排好的（長骨、肋骨、頭骨各一排；同一個起點、同樣長、等間距、由大到小），三排都在畫面裡', sg.rows.length === 3 && sg.rows.map((r) => r[0]).join() === 'femur,rib,skull' && new Set(sg.rows.map((r) => r[2] + ':' + r[3])).size === 1 && sg.onScr.every(Boolean), sg);
  check('撿骨師營地②：紅霧在畫面左三分之一（左、中、右的紅：' + sgPix.thirds.join('、') + '）', sgPix.thirds[0] > sgPix.thirds[2] + 12 && sgPix.thirds[0] > sgPix.thirds[1], sgPix.thirds);
  const sgSt = await streetFigs(pg);
  check('撿骨師營地③：只有一個有名字的人（撿骨師；街上沒有別人）', sg.named.join() === 'np_bone' && sgSt === '', { named: sg.named, street: sgSt });
  // 撿骨師：有名字的人、清單裡沒有不該有的動作
  await pg.evaluate(() => { window.SHL.state.townTab = 'sg_tent'; window.SHL._k.emit(); });
  const bone = await pg.evaluate(() => ({ name: window.SHL_DATA.NPCS.np_bone.name, acts: window.SHL_PPL.acts('np_bone', { where: 'bld', bid: 'sg_tent' }).map((a) => [a.grp, a.act, a.label]) }));
  const BAD = ['kidnap', 'traffic', 'sacrifice', 'reshape', 'press_gang', 'wager_person', 'hit_order', 'extort', 'rob', 'assault', 'kill', 'knockout'];
  check('撿骨師是有名字的人（' + bone.name + '），SHL_PPL.acts 沒有下手、販人、殺手單類的動作（' + bone.acts.map((a) => a[2]).join('、') + '）', !!bone.name && bone.acts.length > 0 && bone.acts.every((a) => a[0] !== 'hand' && !BAD.includes(a[1])), bone.acts);
  // 鴉巢
  await at(pg, 'yachao', 10, 'clear', 1); await pg.waitForTimeout(60);
  const yc = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.yachao, X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), l = W.camp.lamps[0], v = new T.Vector3(); l.getWorldPosition(v);
    const q = X.scr(W, v.x, v.y - 0.6, v.z), b = SD.CAMP.birds(W);
    return { houses: Object.keys(A.blds).length, house: [Math.round(q[0]), Math.round(q[1])], h: W.h, perch: b.reduce((s, x) => s + x.perch, 0), fly: b.reduce((s, x) => s + x.fly, 0) };
  });
  check('鴉巢①：樹上小屋一眼看得到（投影在畫面裡、上半：' + yc.house.join(',') + '）', yc.house[0] > 100 && yc.house[0] < 696 && yc.house[1] > 20 && yc.house[1] < yc.h * 0.6, yc);
  check('鴉巢②：烏鴉 ' + (yc.perch + yc.fly) + ' 隻（停著 ' + yc.perch + '、盤旋 ' + yc.fly + '；≥20）', yc.perch + yc.fly >= 20 && yc.perch >= 20, yc);
  check('鴉巢③：沒有任何磚瓦房', yc.houses === 0);

  // ===== 4. 帳篷、動物、gd49（野外畫面） =====
  const kinds = await pg.evaluate(() => { const SD = window.SHL_STAGE3D_DATA, o = {}; ['poxiao', 'shigu', 'yachao'].forEach((a) => SD.AREA[a].props.forEach((p) => { const k = p[0] === 'tent' || p[0] === 'animal' ? p[0] + ':' + p[3] : p[0]; o[k] = (o[k] || 0) + 1; })); return o; });
  check('N5 帳篷三種都在（軍帳 ' + kinds['tent:army'] + '、破帳 ' + kinds['tent:torn'] + '、帆布棚 ' + kinds['tent:canvas'] + '）', kinds['tent:army'] >= 5 && kinds['tent:torn'] >= 2 && kinds['tent:canvas'] >= 3, kinds);
  check('N10 動物都在（馬 ' + kinds['animal:horse'] + '、騾 ' + kinds['animal:mule'] + '、禿鷲 ' + ((kinds['animal:vulture'] || 0) + (kinds.vultures || 0)) + '、烏鴉群 ' + kinds.crows + '）', kinds['animal:horse'] >= 2 && kinds['animal:mule'] >= 2 && kinds['animal:vulture'] >= 1 && kinds.vultures >= 1 && kinds.crows >= 3, kinds);
  check('外掛擺件登記在 SD.PROPS（tent、animal、crows、vultures、stockade、bonerow、bigtree、dawnflag）', await pg.evaluate(() => ['tent', 'animal', 'crows', 'vultures', 'stockade', 'bonerow', 'bigtree', 'dawnflag'].every((k) => typeof window.SHL_STAGE3D_DATA.PROPS[k] === 'function')));
  await at(pg, 'gd49', 10, 'clear', 1); await pg.waitForTimeout(80);
  const g49 = await pg.evaluate(() => ({ st: window.SHL_LOCAL3D.state(), o3: ['o3-fire', 'o3-wood', 'o3-look', 'o3-spot-poxiao'].map((t) => { const e = document.querySelector('[data-testid=' + t + ']'); return [t, !!e, e && e.getAttribute('data-o3for')]; }), bld: Array.from(document.querySelectorAll('.wildscene .bld')).map((e) => e.getAttribute('data-testid')) }));
  check('關外難民營 gd49：野外畫面（擺設表 poxiao）、營地（o3-fire）、柴、翻找處、回破曉營的路都是場景裡可點的物件，施粥棚有點擊框（' + g49.bld.join('、') + '）', g49.st.area === 'poxiao' && g49.st.view === 'wild' && g49.o3.every((q) => q[1]) && g49.bld.length >= 1, g49);

  // ===== 5. 日夜、出事時 =====
  await at(pg, 'poxiao', 22, 'clear', 1); await pg.waitForTimeout(60);
  const pxN = await decorOf(pg);
  const nOn = (L, w) => L.filter((d) => d.vis && d.when === w).length;
  check('破曉營夜裡：營火邊有人圍著（' + nOn(pxN, 'night') + '）、哨兵沿柵走、白天的對練與傳令都收了（白天 ' + nOn(pxd, '!night,!muster') + ' → 夜裡 ' + nOn(pxN, '!night,!muster') + '）', nOn(pxN, 'night') >= 5 && nOn(pxN, '!night,!muster') === 0 && nOn(pxd, '!night,!muster') >= 8 && nOn(pxd, 'night') === 0, { day: pxd.filter((d) => d.vis).length, night: pxN.filter((d) => d.vis).length });
  check('破曉營夜裡：校場關了，霍青不在校場邊（照 G.isOpen）', !pxN.find((d) => d.npc === 'np_huo').vis && pxd.find((d) => d.npc === 'np_huo').vis);
  // 點兵、獸潮：全披甲排隊、營門拉上、拒馬
  await pg.evaluate(() => { const S = window.SHL.state, d = Math.floor(S.t / 1440) + 1; S.world._tide0 = S.world.tide; S.world.tide = { start: d - 1, end: d + 2, town: 'duyin' }; });
  await at(pg, 'poxiao', 10, 'clear', 1); await pg.waitForTimeout(60);
  const mu = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return { f: window.SHL_STAGE3D_DATA.CAMP.flags(W), cond: W.camp.cond.map((q) => [q.when, q.G.visible]) }; });
  const muD = await decorOf(pg);
  await pg.evaluate(() => { const W = window.SHL.state.world; W.tide = W._tide0; delete W._tide0; });
  check('獸潮（或從軍的人收到守線召集）時：校場上全披甲排隊（' + nOn(muD, 'muster') + ' 人）、營門拉上、拒馬拉出來；對練收了', mu.f.muster && nOn(muD, 'muster') >= 12 && nOn(muD, '!night,!muster') === 0 && mu.cond.find((q) => q[0] === 'muster')[1], mu);
  // 時疫：傷兵帳外多一排擔架、難民營掛白布（只讀 SHL_PLAGUE.zone）
  await pg.evaluate(() => { const P = window.SHL_PLAGUE; P._z0 = P.zone; P.zone = (t) => t === 'poxiao' || P._z0(t); });
  await at(pg, 'poxiao', 10, 'clear', 1); await pg.waitForTimeout(60);
  const pl = await pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.camp.cond.map((q) => [q.when, q.G.visible]));
  await pg.evaluate(() => { const P = window.SHL_PLAGUE; P.zone = P._z0; delete P._z0; });
  check('時疫在這一帶：傷兵帳外多一排擔架、難民營掛白布', pl.find((q) => q[0] === 'plague')[1] && !pl.find((q) => q[0] === 'muster')[1], pl);
  // 紅霧潮：撿骨師把骨列蓋上布、霧漫進來；鴉巢的烏鴉全飛走
  const red = async (id) => { await at(pg, id, 10, 'clear', 1); await pg.evaluate(() => { window.SHL._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }); window.SHL._k.emit(); }); await pg.waitForTimeout(60); };
  await red('shigu');
  const sgR = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return { f: window.SHL_STAGE3D_DATA.CAMP.flags(W).redmist, cond: W.camp.cond.map((q) => q.G.visible), mx: W.camp.mist[0].m[0].position.x - W.camp.mist[0].m[0].userData.x0 }; });
  const sgRPix = await pix(pg);
  check('紅霧潮（撿骨師營地）：骨列蓋上布、霧往營地邊緣漫進來（左三分之一的紅 ' + sgPix.thirds[0] + ' → ' + sgRPix.thirds[0] + '、中間 ' + sgPix.thirds[1] + ' → ' + sgRPix.thirds[1] + '）', sgR.f && sgR.cond.every(Boolean) && sgR.mx > 1 && sgRPix.thirds[1] > sgPix.thirds[1], { sgR, a: sgPix.thirds, b: sgRPix.thirds });
  await red('yachao');
  const ycR = await pg.evaluate(() => window.SHL_STAGE3D_DATA.CAMP.birds(window.SHL_LOCAL3D._x.cur().W).map((b) => b.vis));
  await at(pg, 'yachao', 10, 'clear', 1); await pg.waitForTimeout(40);
  const ycN = await pg.evaluate(() => window.SHL_STAGE3D_DATA.CAMP.birds(window.SHL_LOCAL3D._x.cur().W).map((b) => b.vis));
  check('紅霧潮（鴉巢）：烏鴉全飛走、樹上空了；平常停滿', ycR.every((v) => !v) && ycN.every(Boolean), { ycR, ycN });
  const lamp = async (rep) => { await pg.evaluate((r) => { window.SHL.state.rep.crow = r; }, rep); await at(pg, 'yachao', 22, 'clear', 1); await pg.waitForTimeout(40); return pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.camp.lamps.map((l) => l.visible)); };
  const l0 = await lamp(0), l1 = await lamp(10); await pg.evaluate(() => { window.SHL.state.rep.crow = 0; });
  check('鴉衛聲望高（≥6）：樹上小屋的燈亮著（有人在）；聲望低時不亮', l1.every(Boolean) && l0.every((v) => !v), { l0, l1 });
  // 鴉巢不洩漏：沒聽說過鴉巢時，野徑岔口的畫面上沒有鴉巢（跟不帶 art=3 時一樣）
  await at(pg, 'chakou', 10, 'clear', 1); await pg.waitForTimeout(60);
  const leak = await pg.evaluate(() => ({ known: window.SHL._k.known('yachao'), txt: /鴉巢/.test((document.querySelector('.wildscene') || document.querySelector('[data-testid=town]') || document.body).textContent) }));
  check('鴉巢是隱藏地點：沒聽說過時，野徑岔口的畫面上沒有鴉巢', !leak.known && !leak.txt, leak);
  await pg.close();

  // ===== 6. 會動的、效能、別處不變 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3', 'yachao');
  await at(pa, 'yachao', 10, 'clear', 1); await pa.waitForTimeout(500);
  const b0 = await pa.evaluate(() => window.SHL_STAGE3D_DATA.CAMP.birds(window.SHL_LOCAL3D._x.cur().W)[0].pos);
  await pa.waitForTimeout(700);
  const b1 = await pa.evaluate(() => window.SHL_STAGE3D_DATA.CAMP.birds(window.SHL_LOCAL3D._x.cur().W)[0].pos);
  check('fx 開著：烏鴉在動（盤旋的一群換了位置、停著的會點頭或換枝）', b0.slice(6).join() !== b1.slice(6).join(), { b0, b1 });
  const mv = async (id, h) => { await at(pa, id, h, 'clear', 1); await pa.waitForTimeout(300); const get = () => pa.evaluate(() => window.SHL_LOCAL3D._x.cur().W.camp.movers.map((q) => [q.m.visible, q.m.position.x, q.m.position.y, q.m.position.z].join())); const a = await get(), moved = a.map(() => false); for (let k = 0; k < 7; k++) { await pa.waitForTimeout(500); (await get()).forEach((q, i) => { if (q !== a[i] && q.startsWith('true')) moved[i] = true; }); } return moved.filter(Boolean).length; };   // 順繩那一個滑完會停一下：看 3.5 秒裡有沒有動過
  const mvY = await mv('yachao', 10), mvP = await mv('poxiao', 10), mvN = await mv('poxiao', 22);
  check('fx 開著：會走的背景人在走（鴉巢順繩滑下來 ' + mvY + '、破曉營白天巡營與小滿 ' + mvP + '、夜裡哨兵 ' + mvN + '）', mvY >= 1 && mvP >= 3 && mvN >= 2, { mvY, mvP, mvN });
  const pf = {};
  for (const [id, h] of [['huiyao', 10], ['poxiao', 10], ['shigu', 10], ['yachao', 10], ['poxiao', 22]]) {
    await at(pa, id, h, 'clear', 3); await pa.waitForTimeout(700);
    let fr = await frames(pa, 1500); if (!frameOk(fr).ok) { await pa.waitForTimeout(1500); fr = await frames(pa, 1500); }
    pf[id + h] = frameOk(fr);
  }
  check('效能：破曉營（' + frameTxt(pf.poxiao10) + '）、夜裡（' + frameTxt(pf.poxiao22) + '）、撿骨師營地（' + frameTxt(pf.shigu10) + '）、鴉巢（' + frameTxt(pf.yachao10) + '）都過', pf.poxiao10.ok && pf.poxiao22.ok && pf.shigu10.ok && pf.yachao10.ok, pf);
  check('不比灰窯鎮慢（灰窯鎮中位數 ' + pf.huiyao10.med + 'ms；三處 ≤ 灰窯鎮 ×1.2 或 ≤34ms）', ['poxiao10', 'shigu10', 'yachao10', 'poxiao22'].every((k) => pf[k].med <= Math.max(34, pf.huiyao10.med * 1.2)), pf);
  await pa.close();
  // 灰窯鎮、赤石廢礦、渡陰關：有沒有這個檔，畫面一樣（fx=0、同一時刻，離屏畫一幀比像素）
  const same = {};
  for (const block of [true, false]) {
    const p = await ctx.newPage(); watch(p);
    if (block) await p.route('**/js/stage3d_camp.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await open(p, root + '&art=3&fx=0&walk=0', 'huiyao');
    for (const id of ['huiyao', 'chishi', 'duyin']) { await at(p, id, 10, 'clear', 1); await p.waitForTimeout(150); await p.evaluate(() => { window.SHL_STAGE3D._t.setLevel(0); const Ws = window.SHL_LOCAL3D._x.worlds(); Object.keys(Ws).forEach((k) => { Ws[k].sun.castShadow = true; }); });   // 自動降級看機器忙不忙：比之前先拉回同一級
      (same[id] = same[id] || []).push((await pix(p)).hash); }
    await p.close();
  }
  check('灰窯鎮、赤石廢礦、渡陰關的畫面不變（拿掉這個檔與裝上，同一時刻的像素一樣）', Object.keys(same).every((k) => same[k][0] === same[k][1]), same);

  // ===== 7. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3&fx=0&walk=0');
    const stageBox = () => p.evaluate(() => { const r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; });
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.waitForTimeout(150); return save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    const grab = async () => { await p.mouse.move(1270, 715); await p.waitForTimeout(100); return (await p.screenshot({ type: 'jpeg', quality: 90, clip: await stageBox() })).toString('base64'); };
    const compose = async (f, cells, labels) => {
      const cmp = await sc.newPage();
      await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
      await cmp.evaluate(async ([cs, labs]) => {
        const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
        const g = document.getElementById('c').getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
        const n = cs.length, cols = n > 3 ? 2 : n, rws = Math.ceil(n / cols), cw = Math.floor((1280 - 6 * (cols + 1)) / cols), ch = Math.floor((720 - 6 * (rws + 1)) / rws);
        for (let i = 0; i < n; i++) {
          const im = await load(cs[i]), k = Math.min(cw / im.width, ch / im.height), w = Math.round(im.width * k), h = Math.round(im.height * k), x = 6 + (i % cols) * (cw + 6) + Math.round((cw - w) / 2), y = 6 + Math.floor(i / cols) * (ch + 6) + Math.round((ch - h) / 2);
          g.drawImage(im, x, y, w, h); g.font = '20px sans-serif'; const tw = g.measureText(labs[i]).width; g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 6, y + h - 40, tw + 24, 32); g.fillStyle = '#e8dcbc'; g.fillText(labs[i], x + 18, y + h - 17);
        }
      }, [cells, labels]);
      save(f, await cmp.screenshot({ type: 'jpeg', quality: 82 })); await cmp.close();
    };
    // 近看：鏡頭拉近到 (x, z)、主角與名牌先藏起來；只拍畫布
    const close = async (id, h, x, z, width, prep) => {
      await at(p, id, h, 'clear', 1); await p.waitForTimeout(150);
      if (prep) await p.evaluate(prep);
      await p.evaluate(([x, z, w]) => { const L = window.SHL_LOCAL3D, W = L._x.cur().W, c = W.A.cam; W._cam0 = Object.assign({}, c); c.width = w; c.follow = 1; L._t.place(x, z); W.pc.visible = false; W.ghost.visible = false; Array.from(L._x.cur().el.children).forEach((e) => { if (!e.matches('[data-testid=stage3d]')) { e._v0 = e.style.visibility; e.style.visibility = 'hidden'; } }); L._t.draw(); W.ghost.visible = false; }, [x, z, width]);
      await p.waitForTimeout(80);
      const img = (await p.screenshot({ type: 'jpeg', quality: 90, clip: await stageBox() })).toString('base64');
      await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._x.cur().W; Object.assign(W.A.cam, W._cam0); Array.from(L._x.cur().el.children).forEach((e) => { if (e._v0 !== undefined) { e.style.visibility = e._v0; delete e._v0; } }); window.SHL_STAGE3D_DATA.CAMP && 0; window.SHL._k.emit(); });
      return img;
    };
    const one = async (f, img, label) => compose(f, [img], [label]);
    // 破曉營
    await at(p, 'poxiao', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-01-poxiao-day.jpg'); const pxDay = await grab();
    await at(p, 'poxiao', 22, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-02-poxiao-night.jpg');
    await one('devart3k-03-poxiao-drill.jpg', await close('poxiao', 10, -0.6, 1.4, 9), '① 新兵兩人一組對練、一個被打倒坐在地上');
    await one('devart3k-04-poxiao-medic.jpg', await close('poxiao', 10, -7.6, 1.2, 9), '② 傷兵坐在帳外讓人換藥、晾著還發紅的布');
    await one('devart3k-05-poxiao-courier-refugees.jpg', await close('poxiao', 10, 4.6, 6.0, 13), '③ 傳令兵把木牌交給要出營的小隊・④ 營外難民排隊領粥');
    await at(p, 'poxiao', 10, 'clear', 1); await p.waitForTimeout(200);
    const hb = await center(p, 'o3-boardrack'); await p.mouse.move(hb[0], hb[1]); await p.waitForTimeout(200);
    save('devart3k-06-poxiao-clickable.jpg', await p.screenshot({ type: 'jpeg', quality: 80 }));
    await at(p, 'duyin', 10, 'clear', 1); await p.waitForTimeout(300); const dyDay = await grab();
    await compose('devart3k-07-poxiao-vs-duyin.jpg', [pxDay, dyDay], ['破曉營（帳篷、木柵、黃土）', '渡陰關主街（青磚、黛瓦、城牆）']);
    await p.evaluate(() => { const S = window.SHL.state, d = Math.floor(S.t / 1440) + 1; S.world._tide0 = S.world.tide; S.world.tide = { start: d - 1, end: d + 2, town: 'duyin' }; });
    await at(p, 'poxiao', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-08-poxiao-muster.jpg');
    await p.evaluate(() => { const W = window.SHL.state.world; W.tide = W._tide0; delete W._tide0; });
    await at(p, 'gd49', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-09-gd49-refugees.jpg');
    // 撿骨師營地
    await at(p, 'shigu', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-10-shigu-day.jpg'); const sgDay = await grab();
    await at(p, 'shigu', 22, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-11-shigu-night.jpg');
    await one('devart3k-12-shigu-bones.jpg', await close('shigu', 10, 2.4, 0.4, 8), '骨頭照大小排得整整齊齊・撿骨師坐在棚下擦頭盔');
    await one('devart3k-13-shigu-remains.jpg', await close('shigu', 10, 7.6, 1.2, 8), '① 兩個破曉兵抬遺骸進來・② 收牌的在營地邊等・③ 烏鴉停在骨列上');
    await at(p, 'shigu', 10, 'clear', 1); await p.waitForTimeout(200);
    const hw = await center(p, 'o3-weapons'); await p.mouse.move(hw[0], hw[1]); await p.waitForTimeout(200);
    save('devart3k-14-shigu-clickable.jpg', await p.screenshot({ type: 'jpeg', quality: 80 }));
    await compose('devart3k-15-shigu-vs-poxiao.jpg', [sgDay, pxDay], ['撿骨師營地（一個人、骨頭排好、紅霧）', '破曉營（人多、有號令）']);
    await at(p, 'shigu', 10, 'clear', 1); await p.evaluate(() => { window.SHL._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }); window.SHL._k.emit(); }); await p.waitForTimeout(300); await shot('devart3k-16-shigu-redmist.jpg');
    // 鴉巢
    await at(p, 'yachao', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-17-yachao-day.jpg'); const ycDay = await grab();
    await p.evaluate(() => { window.SHL.state.rep.crow = 10; });
    await at(p, 'yachao', 22, 'clear', 1); await p.waitForTimeout(300); await shot('devart3k-18-yachao-night.jpg');
    await p.evaluate(() => { window.SHL.state.rep.crow = 0; });
    await one('devart3k-19-yachao-tree.jpg', await close('yachao', 10, 0.8, -2.6, 8), '樹上小屋、滿樹烏鴉、鴉衛順繩滑下來');
    await one('devart3k-20-yachao-chiya.jpg', await close('yachao', 10, -0.2, -0.6, 7), '① 赤鴉坐在披棚下擦弓、肩上一隻烏鴉・③ 樹下一人蹲著在地圖皮上畫記號');
    await at(p, 'yachao', 10, 'clear', 1); await p.waitForTimeout(200);
    const hn = await projPt(p, 'yc_nest'); await p.mouse.move(hn[0], hn[1]); await p.waitForTimeout(200);
    save('devart3k-21-yachao-clickable.jpg', await p.screenshot({ type: 'jpeg', quality: 80 }));
    await compose('devart3k-22-yachao-vs-shigu.jpg', [ycDay, sgDay], ['鴉巢（近、陰、樹把天遮住）', '撿骨師營地（空、亮、遠處紅霧）']);
    // 帳篷三種、動物立牌
    await compose('devart3k-23-tents.jpg', [await close('poxiao', 10, -1.2, -4.6, 5), await close('poxiao', 10, 8.8, -4.8, 4.6), await close('poxiao', 10, 10.6, 8.6, 5)], ['軍帳（軍需帳）', '破帳', '帆布棚（施粥棚）']);
    await compose('devart3k-24-animals.jpg', [await close('poxiao', 10, -5.4, 3.6, 4), await close('poxiao', 10, 9.0, -2.2, 4.4), await close('shigu', 10, -7.8, -5.0, 7), await close('yachao', 10, 0.6, -8.0, 10)], ['馬（拴馬樁）', '騾（補給車）', '禿鷲（停在西邊的枯樹旁）', '烏鴉群']);
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
