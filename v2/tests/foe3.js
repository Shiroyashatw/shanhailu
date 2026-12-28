// 怪的圖第三輪（第 50 批 B5）：王放大一格半、八隻王 24×24、精英七種、成群九種、太像的拆開；VE_OFF 畫回原樣，規則資料不變。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const KING = ['klx_luwu', 'klx_kaiming', 'klx_chiwang', 'dsx_wuming', 'hyn_lord', 'rooster', 'shaman', 'nsa_huodou'];
const ELITE = ['wolf_e', 'bug_e', 'corpse_e', 'serpent_e', 'leech_e', 'bogcorpse_e', 'wraith_e'];
const SWARM = ['zz_gu', 'gc_swarm', 'bsx_rats', 'dsx_leech', 'bsx_shi', 'hs2_crab', 'qg_birds', 'zy_bees', 'ss3_gull'];
const BLOB = ['wraith', 'wg3_ghost', 'klx_shade', 'hyn_yuan', 'hyn_frozen', 'hyn_lord', 'zb_shadow', 'dsx_wuming', 'yzu_ash', 'bsx_mangyou', 'klx_marten', 'fsg_qiuyu', 'nsb_dog', 'hwx_bits', 'hwx_hand', 'hwx_crawl', 'ss3_arms', 'ss3_limp', 'ds_idol', 'leech', 'dsx_ni'];
// 每組裡面兩兩輪廓都要不同
const PAIR = [['wolf', 'dh_wolf'], ['zn_snake', 'nsb_snake'], ['leech', 'hs2_leech'], ['kl_qinyuan', 'hwx_bee'], ['bsx_mangyou', 'klx_marten'], ['qq3_bh', 'bsx_dongbing'], ['ds_thief', 'pit_s2', 'qq3_head'], ['fest_s2', 'gk_hunter'], ['yug_b1', 'yug_d1', 'yug_n1', 'yug_h1', 'yug_b2', 'yug_d2', 'yug_n2', 'yug_h2']];
const BEFORE = 17;   // 改前（a85aa3ad）逐像素同圖的怪有幾組：之後不能比它多
(async () => {
  const b = await chromium.launch(), fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const load = async (off) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('console', m => { if (m.type() === 'error') fail.push(m.text()); }); p.on('pageerror', e => fail.push('PAGEERR ' + e.message));
    await p.addInitScript((o) => { window.ACT_FAST = true; if (o) window.VE_OFF = true; }, off);
    await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); return p;
  };
  const scan = (p) => p.evaluate(([KING, BLOB]) => {
    const px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data, U = (c) => c.width + ':' + px(c).join(), sil = (c) => { const d = px(c); let s = ''; for (let i = 3; i < d.length; i += 4) s += d[i] > 127 ? 1 : 0; return s; };
    const out = { px: {}, sil: {}, tall: {}, bad: [], king: {}, data: JSON.stringify([FOE, FOE_SPR]) };
    const F = Object.keys(FOE), pic = (m) => { const l = foeLook(m); return cbOf(l) ? cbImg(l, 's0') : null; };
    const whole = (m) => { const c = pic(m); if (c) return c; const l = foeLook(m), [o, g] = mkc(24, 28), t = charTop(l, 2); g.drawImage(charSprite(l, 2), 4, 12); if (t) g.drawImage(t, 4, 12 - t.h); return o; };
    for (const m of F) {
      const c = whole(m); out.px[m] = U(c); out.sil[m] = sil(c); if (!out.sil[m].includes('1')) out.bad.push(m + ' 全透明'); if (c.width === 24 && pic(m)) out.king[m] = 1;
      if (charSprite(foeLook(m)).width !== 16) out.bad.push(m + ' charSprite 不是 16 格'); if (foeLook(m) !== foeLook(m)) out.bad.push(m + ' 樣子每次新建');
    }
    // 每個姿勢都要有圖、沒有查不到的顏色（洋紅）
    for (const m of F) { const l = foeLook(m); if (!pic(m)) continue; for (const q of ['s0', 's1', 'w0', 'w1', 'w2', 'w3', 'r0', 'r1', 'a0', 'z0']) { const d = px(cbImg(l, q)); let n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3]) n++; if (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 255 && d[i + 3]) { out.bad.push(`${m} ${q} 有查不到的顏色`); break; } } if (n < 20) out.bad.push(`${m} ${q} 幾乎沒畫`); } }
    // 真的叫 drawEnt 畫在透明底上，量從腳底往上有多高；影子與敵意圈是半透明或在腳下，只數不透明的
    const vg0 = vg, sr = seeRing, fm = foeMarks; camx = camy = 0; seeRing = () => {}; let mk = null; const H = (m, o) => {
      const [c, g] = mkc(96, 96); vg = g; foeMarks = (e, sx, dy) => { mk = dy; }; const e = Object.assign(mkMon(m, 2, 3, 9900), { st: 'i', aw: 0, fx: 1, _seed: 0 }, o); try { drawEnt(e, [2, 3, 0], 0); } finally { vg = vg0; foeMarks = fm; }
      const d = px(c); let t = 96, bt = 0; for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (d[(y * 96 + x) * 4 + 3] > 200) { t = Math.min(t, y); bt = Math.max(bt, y + 1); } return [bt - t, bt];
    };
    window.WKL_STILL = 1; for (const m of F.concat()) if (FOE[m].boss || m === 'wolf' || m === 'golem') out.tall[m] = H(m);
    out.da = [H('tomblord'), H('tomblord', { yp: ['da'] }), H('tomblord', { yp: ['da'], wjBig: 1 }), H('wolf', { wjBig: 1 })];
    // 記號：王的比平常高 8 格上下，畫的時候沒有跟著放大
    seeRing = sr; const rec = []; { const R0 = R; R = (g, c, x, y, w, h) => { if (g === vg0 || g === vg) { const t = vg.getTransform(); rec.push([t.a, t.f + y * t.d]); } return R0(g, c, x, y, w, h); }; const at = (m) => { rec.length = 0; const [c, g] = mkc(96, 96); vg = g; const e = Object.assign(mkMon(m, 2, 3, 9901), { st: 'i', aw: 0, fx: 1, _seed: 0 }); e.hp = e.mhp - 1; try { drawEnt(e, [2, 3, 0], 0); } finally { vg = vg0; } return [Math.min(...rec.map(r => r[1])), rec.filter(r => r[1] === Math.min(...rec.map(q => q[1])))[0][0]]; }; out.mark = [at('golem'), at('tomblord')]; R = R0; }
    out.boss = F.filter(m => FOE[m].boss);
    // 頭像
    out.face = KING.map(m => bustURL(foeLook(m)).length); return out;
  }, [KING, BLOB]);
  const pn = await load(false), now = await scan(pn), po = await load(true), old = await scan(po);
  fail.push(...now.bad.map(x => '新：' + x), ...old.bad.map(x => '舊：' + x));
  ok(now.data === old.data, '開關前後 FOE／FOE_SPR 不一樣');
  for (const m of now.boss) { const a = old.tall[m], c = now.tall[m]; ok(now.king[m] ? c[0] >= 20 && c[0] <= 24 : Math.abs(c[0] / a[0] - 1.5) < .12 || BLOB.includes(m) || /^yug_/.test(m), `${m} 高度 ${a[0]} → ${c[0]}`); ok(c[0] > a[0], `${m} 沒有變高`); ok(Math.abs(c[1] - a[1]) <= 1, `${m} 腳底動了 ${a[1]} → ${c[1]}`); }
  ok(now.boss.length >= 28, '有 boss 的怪變少了：' + now.boss.length); ok(Object.keys(now.king).filter(m => KING.includes(m)).length === 8, '24×24 的不是那八隻'); ok(now.tall.wolf[0] === old.tall.wolf[0], '普通的狼也變大了');
  ok(now.da[1][0] / old.da[0][0] <= 2.01 && now.da[2][0] / old.da[0][0] <= 2.1, '王疊上「大」超過兩倍 ' + JSON.stringify([old.da, now.da]));
  ok(now.mark[1][0] <= now.mark[0][0] - 6 && Math.abs(now.mark[1][1] - 1) < .01, '王頭上的記號沒有往上讓或被放大 ' + JSON.stringify(now.mark));
  for (const m of [...KING, ...ELITE, ...SWARM, ...BLOB]) ok(now.px[m] !== old.px[m], m + ' 還是舊圖');
  for (const m of ELITE) ok(now.px[m] !== now.px[m.slice(0, -2)], m + ' 跟普通的一樣');
  for (const g of PAIR) for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) ok(now.sil[g[i]] !== now.sil[g[j]], `${g[j]}／${g[i]} 輪廓還是一樣`);
  const dup = (r) => { const m = {}; for (const k in r.px) (m[r.px[k]] = m[r.px[k]] || []).push(k); return Object.values(m).filter(x => x.length > 1); };
  const d1 = dup(old).length, d2 = dup(now).length; console.log('同圖組數 改前', d1, '改後', d2, '王的高度', JSON.stringify(Object.fromEntries(now.boss.map(m => [m, old.tall[m][0] + '→' + now.tall[m][0]])))); ok(d2 <= BEFORE, `同圖的怪有 ${d2} 組，比改前多：` + dup(now).map(x => x.join('=')).join('／'));
  // 懸賞的、霧裡的跟著本尊；「大的」多一圈鬃毛（see51.js）
  ok(await pn.evaluate(() => { FOE.ve_t = Object.assign({}, FOE.klx_luwu, { base: 'klx_luwu' }); FOE_SPR.ve_t = FOE_SPR.klx_luwu; const r = cbKey(foeLook('ve_t')) === cbKey(foeLook('klx_luwu')) && cbKey(foeLook('wjbig_wolf_e')) === 'wa_big_wolf_e'; delete FOE.ve_t; delete FOE_SPR.ve_t; return r; }), '照 base 複製的沒跟著');
  console.log(fail.length ? 'FAIL ' + JSON.stringify([...new Set(fail)].slice(0, 40), null, 1) : 'foe3 ok');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
