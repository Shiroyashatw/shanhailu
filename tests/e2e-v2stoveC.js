/* 《山海錄》v2 大關② stoveC（PR #58；mumi 2026-12-03 20:43 選 C）驗收：鎮上 gd11 灶台、藥爐「站上站位就能用」。
 * (1) 野外不變：lib-gdtown acts2 的 11 個灶台／藥爐動作 × 種子 1–12，荒野那條在 HEAD 與 f06b75e、1f004d4 的日誌、S.rng 取值序列、整份結束狀態逐字相同；
 *     gdtown 19 個營地動作（荒野、鎮內兩條）也與 f06b75e 相同（本輪不碰）。舊版用 git archive 抽到暫存資料夾，配 HEAD 的 lib-gdtown 跑。
 * (2) 鎮內能用：沒生火、沒帶藥爐、沒帶水囊，經家具入口（atSite 帶 fac）做 11 個動作 × 種子 1–12；行囊的增減＝野外（條件齊全時）同一動作同一種子的增減（食材／藥材照原規則扣），
 *     柴、濕柴、水囊、藥爐不變，S.fire 仍沒生、fireUntil 不變。瀏覽器：真的點框走到 (70,88)／(68,92)，開面板、做出來，各一張截圖（關掉高亮、對話泡、地名牌）。
 * (3) 不帶 3e（&art=3&fx=0）灰窯鎮 5 個時刻對新基準（tests/lib-base.js）0 px；主街站定白天 10:00 draw call ≤ 76（f06b75e 量到 61，不應增加）。
 * 用法：node tests/e2e-v2stoveC.js　（SHL_EVID=1 另寫 docs/evidence/v2-stoveC/：wild_vs_old.txt、town_use.txt、stoveC_out.json、截圖、baseline.txt） */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const { ROOT } = require('./lib-serve');
const { baseTree } = require('./lib-base');
const GT = require('./lib-gdtown');
const EV = path.join(ROOT, 'docs/evidence/v2-stoveC'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [], OUT = {};
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), S12 = Array.from({ length: 12 }, (_, i) => i + 1);
const TAFIX = 'f06b75ec33ca0ecbcf7ef8920bbb9d5016e2041e', GDT2 = '1f004d490b875b0a5c748011b57fb607101cc1c5';
const CALLS_MAX = 76, CALLS_PREV = 61;   // 主街 draw call 上限、f06b75e 量到的值
const NOFREE = ['wood', 'wood_wet', 'waterskin', 'stove', 'pot_walk'];   // 鎮內不該被扣的：柴、水、器具

// 舊版抽到暫存資料夾（只要遊戲邏輯），配 HEAD 的 lib-gdtown
function oldLib(rev) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-stoveC-'));
  execSync('git archive ' + rev + ' js tools/audit_lib.js | tar -x -C ' + d, { cwd: ROOT });
  fs.mkdirSync(path.join(d, 'tests')); fs.copyFileSync(path.join(ROOT, 'tests/lib-gdtown.js'), path.join(d, 'tests/lib-gdtown.js'));
  return require(path.join(d, 'tests/lib-gdtown.js'));
}
// 整份結束狀態；只拿掉 meta.createdAt（開局的牆鐘時間，同一版跑兩次也不同）
const sig = (r) => { const a = JSON.parse(JSON.stringify(r.after)); if (a.meta) delete a.meta.createdAt; return JSON.stringify({ logs: r.logs, rngs: r.rngs, after: a }); };
const packOf = (st) => { const o = {}; st.pack.forEach((it) => { if (it && it.k !== 'eq') { const k = it.k + (it.q && it.q !== 'white' ? '|' + it.q : ''); o[k] = (o[k] || 0) + it.n; } }); return o; };
const pdelta = (a, b) => { const A = packOf(a), B = packOf(b), d = {}; new Set(Object.keys(A).concat(Object.keys(B))).forEach((k) => { const v = (B[k] || 0) - (A[k] || 0); if (v) d[k] = v; }); return d; };

// ===================== (1) 野外不變（Node）=====================
{
  const touched = execSync('git diff --name-only ' + GDT2 + ' ' + TAFIX + ' -- js/craft.js js/craft_cook.js js/craft_data.js js/game.js js/sites.js js/stage3d_e3_camp.js', { cwd: ROOT }).toString().trim();
  check('(1) tafix（1f004d4→f06b75e）沒動烹食／藥爐／入口的檔（craft*.js、game.js、sites.js、stage3d_e3_camp.js）', touched === '', touched);
  const L = ['# 荒野那條：HEAD 對 f06b75e／1f004d4（日誌、S.rng 取值序列、整份結束狀態；lib-gdtown acts2，起始第 1 日 18:00 晴）', '# 欄：動作｜種子｜＝f06b75e｜＝1f004d4｜S.rng 取值次數｜日誌'];
  const OLD = { [TAFIX]: oldLib(TAFIX), [GDT2]: oldLib(GDT2) }, A2 = GT.acts2(), bad = [];
  A2.forEach((a, i) => S12.forEach((sd) => {
    const h = GT.runOne(a, sd, 'wild'), s = sig(h), same = [TAFIX, GDT2].map((rev) => sig(OLD[rev].runOne(OLD[rev].acts2()[i], sd, 'wild')) === s);
    if (!same.every(Boolean)) bad.push([a.id, sd, same]);
    L.push([a.id, sd, same[0] ? 1 : 0, same[1] ? 1 : 0, h.rngs.length, h.logs.join(' / ')].join('|'));
  }));
  check('(1) 灶台／藥爐 ' + A2.length + ' 動作 × 種子 1–12（' + A2.length * 12 + ' 次）荒野：日誌、S.rng 序列、整份結束狀態＝f06b75e＝1f004d4', A2.length === 11 && !bad.length, bad.slice(0, 5));
  check('(1) 11 動作的名字＝gdtown2 的表（沒有少）', eq(A2.map((a) => a.id), OLD[GDT2].acts2().map((a) => a.id)));
  const A1 = GT.acts(), O1 = OLD[TAFIX].acts(), bad1 = [];
  A1.forEach((a, i) => S12.forEach((sd) => ['wild', 'town'].forEach((w) => { if (sig(GT.runOne(a, sd, w)) !== sig(OLD[TAFIX].runOne(O1[i], sd, w))) bad1.push([a.id, sd, w]); })));
  check('(1) gdtown 其他 ' + A1.length + ' 個營地動作 × 12 × 荒野／鎮內＝f06b75e（生火、添柴、露宿、烤肉乾糧、小攤、通鋪、看稅卡…本輪不碰）', A1.length === 19 && !bad1.length, bad1.slice(0, 5));
  if (EVID) fs.writeFileSync(path.join(EV, 'wild_vs_old.txt'), L.join('\n') + '\n\n# 彙整：不同 ' + bad.length + ' 次；gdtown 19 動作（荒野＋鎮內 456 次）不同 ' + bad1.length + ' 次\n');
}

// ===================== (2) 鎮內：沒火、沒藥爐、沒水囊也能用（Node）=====================
{
  const give = (G, k, n) => G._debug.addItem({ k, n }), CR = (G) => G.Craft, close = (G) => { if (G.state.overlay) G.setOverlay(G.state.overlay); };
  let seen = null;   // 面板開著那一刻（atSite 裡）看到的：浮層、場景、器具
  const peek = (G, sk) => { const st = sk === 'yao' ? G.stoveInfo() : CR(G).station(sk); seen = { ov: G.state.overlay, scene: G.state.scene, loc: G.state.loc, st: st.name || st.sname, ok: st.ok }; };
  const wood3 = (ctx) => give(ctx.G, 'wood', 3);   // 身上有柴：證明沒被扣
  // [id、對照的 acts2 索引（野外條件齊全的同一動作；null＝沒有對照）、起始、做、日誌要有]
  const T = [
    ['灶台：沒火，放料＋烤＋做（acts2[0] 同一手）', 1, (c) => give(c.G, 'meat', 2), (G) => { G.openCraft('peng'); peek(G, 'peng'); }, (G) => { CR(G).add('peng', 'meat', 2); CR(G).setLead('peng', 'none'); CR(G).setMethod('peng', 'kao'); CR(G).brew('peng'); close(G); }, /製成烤肉乾糧/],
    ['灶台：沒火，點食單自動填＋做', 2, (c) => give(c.G, 'meat', 1), (G) => { G.openCraft('peng'); peek(G, 'peng'); }, (G) => { CR(G).fill('peng', 'r_ra'); CR(G).brew('peng'); close(G); }, /製成烤肉乾糧/],
    ['灶台：沒火，燻（調味鹽）', 3, (c) => { give(c.G, 'meat', 3); give(c.G, 'salt', 1); }, (G) => { G.openCraft('peng'); peek(G, 'peng'); }, (G) => { CR(G).add('peng', 'meat', 3); CR(G).setLead('peng', 'salt'); CR(G).setMethod('peng', 'xun'); CR(G).brew('peng'); close(G); }, /製成燻肉條/],
    ['灶台：沒火，帶行腳鍋煮', 4, (c) => { give(c.G, 'pot_walk', 1); give(c.G, 'yam', 2); give(c.G, 'meat', 1); }, (G) => { G.openCraft('peng'); peek(G, 'peng'); }, (G) => { CR(G).setMethod('peng', 'zhu'); CR(G).add('peng', 'yam', 2); CR(G).add('peng', 'meat', 1); CR(G).brew('peng'); close(G); }, /製成飽足湯/],
    ['灶台：沒火，拿回、清空、嚐一口', 5, (c) => { give(c.G, 'meat', 3); give(c.G, 'yam', 1); }, (G) => { G.openCraft('peng'); peek(G, 'peng'); }, (G) => { CR(G).add('peng', 'meat', 2); CR(G).take('peng', 0); CR(G).add('peng', 'yam', 1); CR(G).clear('peng'); CR(G).taste('peng', 'yam', 'white'); close(G); }, /嚐了一口山藥/],
    ['藥爐：沒藥爐、沒火，打開', null, () => {}, (G) => { G.openFurnace(); peek(G, 'yao'); }, close, null],
    ['藥爐：沒藥爐、沒火、沒水囊，點圖譜填料（金創藥水）＋煉', 8, (c) => give(c.G, 'herb_zx', 2), (G) => { G.openFurnace(); peek(G, 'yao'); }, (G) => { G.furnaceFill('r_hp'); G.furnaceBrew(); close(G); }, /製成金創藥水/],
    ['藥爐：沒藥爐、沒火，自由配（蜂蜜藥引）＋煉', 9, (c) => { give(c.G, 'leaf_qx', 1); give(c.G, 'blood_moss', 1); give(c.G, 'honey', 1); }, (G) => { G.openFurnace(); peek(G, 'yao'); }, (G) => { G.furnaceAdd('leaf_qx', 1); G.furnaceAdd('blood_moss', 1); G.furnaceLead('honey'); G.furnaceMethod(Object.keys(G.Craft.K('yao').methods)[0]); G.furnaceBrew(); close(G); }, /製成雜丸/],
    ['藥爐：沒藥爐、沒火，拿回、清空、嚐一口', 10, (c) => give(c.G, 'vine_du', 3), (G) => { G.openFurnace(); peek(G, 'yao'); }, (G) => { G.furnaceAdd('vine_du', 2); G.furnaceTake(0); G.furnaceAdd('vine_du', 1); G.furnaceClear(); G.furnaceTaste('vine_du', 'white'); close(G); }, /嚐了一口毒藤/],
    ['藥爐：身上有行腳藥爐、沒火，填料＋煉', 8, (c) => { give(c.G, 'stove', 1); give(c.G, 'herb_zx', 2); }, (G) => { G.openFurnace(); peek(G, 'yao'); }, (G) => { G.furnaceFill('r_hp'); G.furnaceBrew(); close(G); }, /製成金創藥水/],
    ['灶台：沒火，打開（沒放料就關）', null, () => {}, (G) => { G.openCraft('peng'); peek(G, 'peng'); }, close, null],
  ];
  const W2 = GT.acts2(), rows = [], txt = ['# 鎮內（家具入口 atSite 帶 fac）：起始沒生火、身上沒有藥爐、水囊（除非該列另給），另給柴 ×3；起始第 1 日 18:00 晴', '# 欄：動作｜種子｜面板開時（浮層、場景、器具、能用）｜行囊增減（鎮內）｜行囊增減（野外條件齊全的同一動作）｜S.fire 前→後｜日誌'];
  T.forEach(([id, wi, prep, run, after, want]) => {
    const fac = /^灶台/.test(id) ? 'peng' : 'yao', rs = [];
    S12.forEach((sd) => {
      seen = null;
      const act = { id, site: 'gd11', fac, prep: (c) => { wood3(c); prep(c); }, run, after };
      const t = GT.runOne(act, sd, 'town'), dt = pdelta(t.before, t.after), w = wi === null ? null : GT.runOne(W2[wi], sd, 'wild'), dw = w && pdelta(w.before, w.after);
      const r = { sd, ok: t.ok, seen, dt, dw, fire: [t.before.fire, t.after.fire, t.before.fireUntil, t.after.fireUntil], end: [t.after.scene, t.after.loc, t.after.overlay, t.after.siteHome], logs: t.logs, start: NOFREE.concat('meat').map((k) => packOf(t.before)[k] || 0) };
      r.pass = r.ok && seen && seen.ok && seen.ov === (fac === 'peng' ? 'cook' : 'furnace') && seen.scene === 'wild' && seen.loc === 'gd11' && !t.after.fire && !t.before.fire && t.before.fireUntil === t.after.fireUntil
        && NOFREE.every((k) => !dt[k]) && (!dw || eq(dt, dw)) && (!want || t.logs.some((x) => want.test(x))) && eq(r.end, ['town', 'huiyao', null, null]);
      rs.push(r); txt.push([id, sd, JSON.stringify(seen), JSON.stringify(dt), dw ? JSON.stringify(dw) : '—', r.fire.slice(0, 2).join('→'), t.logs.join(' / ')].join('|'));
    });
    rows.push({ id, rs });
    const r0 = rs[0];
    check('(2) ' + id + '：種子 1–12 鎮內能用（面板開、器具' + (r0.seen && r0.seen.st) + '能用）' + (wi !== null ? '，行囊增減＝野外同一動作' : '') + '；柴、水囊、藥爐、行腳鍋不扣、沒生火；關面板回灰窯街上', rs.every((r) => r.pass),
      rs.every((r) => r.pass) ? { seen: r0.seen, pack: r0.dt, log: r0.logs.join(' / ').slice(0, 80) } : rs.filter((r) => !r.pass).slice(0, 2));
  });
  const eat = rows.filter((q) => q.rs.every((r) => Object.values(r.dt).some((v) => v < 0)));
  check('(2) 至少一項扣食材（灶台）、一項扣藥材（藥爐）：' + eat.map((q) => q.id.split('：')[0] + ' ' + JSON.stringify(q.rs[0].dt)).slice(0, 6).join('；'), eat.some((q) => /^灶台/.test(q.id) && q.rs[0].dt.meat < 0) && eat.some((q) => /^藥爐/.test(q.id) && q.rs[0].dt.herb_zx < 0));
  // 野外入口照舊：同樣沒火、沒藥爐，荒野直接叫＝做不了（acts2 的 c: true 項，對照用）
  const w0 = GT.runOne(W2[6], 1, 'wild'), w1 = GT.runOne(W2[0], 1, 'wild');
  check('(2) 對照：荒野同樣沒火／沒藥爐＝照舊做不了（' + w1.logs.concat(w0.logs).join(' / ') + '）', w0.logs.some((x) => /要藥爐/.test(x)) && w1.logs.some((x) => /營火/.test(x)) && !w0.after.overlay);
  OUT.town = rows.map((q) => ({ id: q.id, seed1: q.rs[0] }));
  if (EVID) fs.writeFileSync(path.join(EV, 'town_use.txt'), txt.join('\n') + '\n');
}

(async () => {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
  const serve = (rev) => new Promise((res) => { const cache = {}; const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/old.html'; const rel = p.slice(1);
    try { if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(path.join(ROOT, rel)); } catch (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(cache[rel]); }); s.listen(0, '127.0.0.1', () => res(s)); });
  const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
  const browser = await chromium.launch(), sH = await serve(), errs = [];
  const open = async (srv, q, track) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); if (track) { p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); }
    await p.goto('http://127.0.0.1:' + srv.address().port + '/old.html?seed=7&fresh=1&origin=drifter' + q); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const setT = (p, h, wx) => ev(p, ([h, wx]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: wx || 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [h, wx]);
  const until = async (p, f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(100); } return false; };
  const tp = async (p, c, r) => { await ev(p, ([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, [c, r]); await p.waitForTimeout(400); };
  const CLEAN = '.e3h,.e3h-bubs,.pname2,.bld,.e3m,.e3g,.o3hit,.spotrow,.walkers,.e3-walk,.e3s-flash,.e3s-eye,.e3s-tag{visibility:hidden!important}';

  // ===================== (2) 瀏覽器：真的點框 =====================
  const p = await open(sH, '&art=3e', true); await setT(p, 10); await p.waitForTimeout(800);
  const st0 = await ev(p, () => { const G = window.SHL, S = G.state; G._debug.addItem({ k: 'meat', n: 2 }); G._debug.addItem({ k: 'herb_zx', n: 2 }); G._debug.addItem({ k: 'wood', n: 3 });
    return { fire: !!S.fire, stove: G.countItem('stove'), water: G.countItem('waterskin'), wood: G.countItem('wood'), meat: G.countItem('meat'), herb: G.countItem('herb_zx') }; });
  check('(2) 實機起始（seed 7、drifter、10:00 晴）：沒生火、身上沒藥爐、沒水囊；給肉 2、止血草 2、柴 3', !st0.fire && !st0.stove && !st0.water && st0.wood === 3, st0);
  OUT.browserStart = st0;
  for (const [iid, ap, ov, fill, brew, want, cnt] of [['gd11:cookstove', [70, 88], 'cook', (G) => G.Craft.fill('peng', 'r_ra'), (G) => G.Craft.brew('peng'), /製成烤肉乾糧/, 'meat'], ['gd11:medstove', [68, 92], 'furnace', (G) => G.furnaceFill('r_hp'), (G) => G.furnaceBrew(), /製成金創藥水/, 'herb_zx']]) {
    const n = iid.split(':')[1];
    await tp(p, ap[0] + 3, ap[1]);
    const box = await p.locator('[data-testid="gdt-' + iid + '"]').boundingBox();
    await ev(p, () => { window.SHL_LOCAL3D._camp.last = null; }); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await until(p, () => window.SHL_LOCAL3D._camp.last, 20000); await p.waitForTimeout(800);
    const o = await ev(p, () => { const S = window.SHL.state; return { last: window.SHL_LOCAL3D._camp.last, scene: S.scene, loc: S.loc, ov: S.overlay, bench: !!document.querySelector('.bench'), }; });
    await ev(p, (s) => { (0, eval)('(' + s + ')')(window.SHL); }, fill.toString()); await p.waitForTimeout(600);
    const b0 = await ev(p, (k) => ({ n: window.SHL.countItem(k), wood: window.SHL.countItem('wood'), water: window.SHL.countItem('waterskin'), stove: window.SHL.countItem('stove'), fire: !!window.SHL.state.fire, panel: (document.querySelector('.bench') || {}).innerText || '' }), cnt);
    await p.addStyleTag({ content: CLEAN }); await p.waitForTimeout(300);
    if (EVID) await p.screenshot({ path: path.join(EV, 'town_' + n + '_panel.png') });
    await ev(p, (s) => { (0, eval)('(' + s + ')')(window.SHL); }, brew.toString()); await p.waitForTimeout(1500);
    const b1 = await ev(p, (k) => ({ n: window.SHL.countItem(k), wood: window.SHL.countItem('wood'), water: window.SHL.countItem('waterskin'), stove: window.SHL.countItem('stove'), fire: !!window.SHL.state.fire, log: window.SHL.state.log.slice(-3).map((x) => x.text) }), cnt);
    await ev(p, () => window.SHL.setOverlay(window.SHL.state.overlay)); await p.waitForTimeout(800);
    const c = await ev(p, () => { const S = window.SHL.state; return { scene: S.scene, loc: S.loc, ov: S.overlay, home: S.siteHome || null, cell: window.SHL_LOCAL3D._move.pcCell() }; });
    OUT['browser_' + n] = { o, b0: Object.assign({}, b0, { panel: b0.panel.slice(0, 200) }), b1, c };
    check('(2) 實機 ' + iid + '：點框（3 格外）→ 走到 (' + ap + ') → 沒火沒攜帶也打開面板 → 做出來；' + cnt + ' ' + b0.n + '→' + b1.n + '、柴 ' + b0.wood + '→' + b1.wood + '、水囊 ' + b1.water + '、藥爐 ' + b1.stove + '、沒生火；關面板回灰窯鎮（town、huiyao）',
      o.last.ok && o.scene === 'wild' && o.loc === 'gd11' && o.ov === ov && o.bench && b1.log.some((t) => want.test(t)) && b1.n < b0.n && b1.wood === b0.wood && b1.water === 0 && b1.stove === 0 && !b1.fire
      && c.scene === 'town' && c.loc === 'huiyao' && !c.ov && !c.home, { o, b0: b0.panel.slice(0, 60), b1, c });
    // 主角放回互動格（gdtown2 的 pin）不在這支斷言：這個流程裡 f06b75e 也停在 (72,84)（stoveC 前就這樣，見 README）；e2e-v2gdtown2 (3) 照舊斷言
    console.log('INFO  關面板後主角格 ' + c.cell + '（互動格 ' + ap + '）');
    await p.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (/e3h-bubs/.test(s.textContent)) s.remove(); }));
  }
  await p.context().close();

  // ===================== (3) 主街 draw call（白天 10:00，站定第 3 幀；量法同 tests/evidence-v2tafix-perf.js）=====================
  const pc = await open(sH, '&art=3e&fps=1'); await ev(pc, () => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }); await pc.waitForTimeout(1500);
  const I = await ev(pc, async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, prog: R.info.programs.length }; });
  OUT.mainStreet = I; await pc.context().close();
  check('(3) 主街站定白天 10:00：draw calls ' + I.calls + '（≤' + CALLS_MAX + '；f06b75e ' + CALLS_PREV + '，不增加）、triangles ' + I.tris, I.calls <= CALLS_MAX && I.calls <= CALLS_PREV, I);

  // ===================== (3) 像素基準（不帶 3e）=====================
  const pd = await (await browser.newContext()).newPage();
  const ndiff = (a, b) => pd.evaluate(async ([a, b]) => { const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [x, y] = await Promise.all([ld(a), ld(b)]);
    const g = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d'); k.drawImage(i, 0, 0); return k.getImageData(0, 0, i.width, i.height).data; }; const A = g(x), B = g(y); let n = 0; for (let j = 0; j < A.length; j += 4) if (A[j] !== B[j] || A[j + 1] !== B[j + 1] || A[j + 2] !== B[j + 2] || A[j + 3] !== B[j + 3]) n++; return n; }, [a.toString('base64'), b.toString('base64')]);
  const sB = await serve(baseTree()), [pH, pB] = [await open(sH, '&art=3&fx=0'), await open(sB, '&art=3&fx=0')], base = [];
  let btxt = '(3) 像素基準：不帶 3e（&art=3&fx=0）灰窯鎮整頁 1280×720；基準 tree ' + baseTree() + '（tests/lib-base.js）\n時刻 | HEAD 對基準（差幾 px）\n';
  for (const [h, wx, nm] of [[6, 'clear', 'dawn'], [10, 'clear', 'day'], [18, 'clear', 'dusk'], [22, 'clear', 'night'], [10, 'rain', 'rain']]) {
    const s = []; for (const q of [pH, pB]) { await setT(q, h, wx); await q.waitForTimeout(400); s.push(await q.screenshot()); }
    const d = await ndiff(s[0], s[1]); base.push([nm, d]); btxt += nm + '（' + h + ':00 ' + wx + '）| ' + d + '\n';
  }
  OUT.baseline = base;
  check('(3) 不帶 3e 五個時刻對基準 0 px', base.every((b) => b[1] === 0), base);
  if (EVID) { fs.writeFileSync(path.join(EV, 'baseline.txt'), btxt); fs.writeFileSync(path.join(EV, 'stoveC_out.json'), JSON.stringify(OUT, null, 1)); }

  check('沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); sH.close(); sB.close();
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
