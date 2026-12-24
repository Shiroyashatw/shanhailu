// 抽樣（不是測試，不進 run_all）：每座地城、每種變化各進 N 次（每次重開局＝換種子，天數也換），數哪些規矩沒成立。
// 用法：node v2/tests/_dunev_sample.js [次數 200] [地城代號,逗號隔開] [變化,逗號隔開]
//   沒事件：那一層不是剛好一件、或沒擺上地圖；沒陷阱：沒有一個踩得到的陷阱；rich 沒多怪／沒多箱：同一趟「放變化之前／之後」比；沒小房：room 開不出來
//   堵路：8N 的物件（elem2.js）擺上去之後，從你站的地方走得到的格子變少（物件自己佔的不算；看得見的陷阱算擋路）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const N = +process.argv[2] || 200, only = (process.argv[3] || '').split(',').filter(Boolean), vars = (process.argv[4] || '').split(',').filter(Boolean);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => console.log('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  // 每一組換一個新頁：同一頁重開局一千八百多次之後，取人名的那支（people.js 的 nameOf）會把名字用光、停不下來
  const open = async () => { await p.goto(url, { timeout: 120000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof xsCtx === 'function', null, { timeout: 120000 }); return p.evaluate(() => {
    renderGround = () => {}; buildMini = () => {}; UI.refresh = () => {}; save = () => {};
    window.ylEnter = { bsxd: () => bsxdEnter(1), bsxz: bsxzEnter, dsxsd: sdEnter, dsxsf: sfEnter, nsatz: () => nsaTzEnter(1), nsald: nsaLdEnter, nsbwb: () => nsbEnter('wb'), nsbcu: () => nsbEnter('cu'), klxd: klxdEnter, klxnest: klxnEnter, hwxw: hwwEnter,
      guyao: dunEnter, tomb: () => tombEnter(1), jiku: jkEnter, rift: rkEnter };
    const A0 = xsApply; xsApply = function () { const a = [xsFoes().length, Object.keys(S.cont).length]; const r = A0.apply(this, arguments); window.ylDiff = [xsFoes().length - a[0], Object.keys(S.cont).length - a[1]]; return r; };
    return Object.keys(ylEnter);
  }); };
  const ids = await open();
  const sum = {};
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    for (const v of await p.evaluate((id) => (XS_D[id] ? Object.keys(XS_VAR).filter(v => !XS_VAR[v].ok || XS_VAR[v].ok(id, true)) : ['-']), id)) {
      if (vars.length && !vars.includes(v)) continue;
      await open(); const r = await p.evaluate(([id, v, N]) => {
        const c = { 層: 0, 沒事件: 0, 沒陷阱: 0, 疊到: 0, 沒多怪: 0, 沒多箱: 0, 沒小房: 0, 堵路: 0 }, eg = [], hit = (k, s) => { c[k]++; if (eg.filter(q => q[0] === k).length < 3) eg.push([k, s]); };
        const reach = () => { const seen = new Set([K(P.x, P.y)]), q = [...seen]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = (q[i] % MW) + dx, y = ((q[i] / MW) | 0) + dy, k = K(x, y); if (!inb(x, y) || seen.has(k) || !passable(x, y)) continue; seen.add(k); q.push(k); } return seen; };
        const names = (o) => Object.keys(O).find(n => O[n] === o) || o;
        for (let n = 0; n < N; n++) {
          window.XS_FORCE = v === '-' ? '' : v; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = (30 + n % 40) * 1440 + 600; P.hp = maxHp(); bsxS().rift.open = 1; window.ylDiff = null;
          ylEnter[id](); closePanel(); headClose(); const D = TP_DUN[id] || Object.values(TP_DUN).find(d => d.maps.includes(mapId()));
          for (let f = 1; f <= D.maps.length; f++) {
            if (f > 1) { const m = D.maps[f - 1]; if (XS_D[id]) gotoMap(m, ...(XS_D[id].lay ? cellXY(XS_D[id].lay(f).up) : [1, 1])); else { gotoMap(m, 1, 1); const L = []; for (let k = 0; k < MW * MH; k++) if (XN_STAIR.has(OB[k])) L.push(k); const k = L.find(k => /UP|OUT/.test(names(OB[k]))) || L[0]; for (const q of XN_AT.values()) OB[q.k] = 0; delete S.xno; P.x = k % MW; P.y = (k / MW) | 0; xnSync(); } closePanel(); }
            c.層++; const x = XS_D[id] ? xsCtx() : null, at = `${mapId()} ${x ? x.F.key : S.t}`;
            if (x) {
              const E = evRooms(x.F), ek = E.map(roomK), tk = x.F.traps.map(trapK).filter(k => k > 0);
              if (E.length !== 1 || !(ek[0] > 0) || !isEvObj(OB[ek[0]])) hit('沒事件', `${at} 房 ${E.length} 格 ${ek} 上面 ${ek.map(k => names(OB[k]))}`);
              if (!tk.length) hit('沒陷阱', `${at} 陷阱 ${JSON.stringify(x.F.traps)} 路口上 ${x.F.traps.map(t => names(OB[K(...cellXY([t.x, t.y]))]))}`);
              if (tk.some(k => ek.includes(k) || (OB[k] && !ODEF[OB[k]].trap))) hit('疊到', `${at} ${tk.map(k => names(OB[k]))}`);
              if (f === 1 && v === 'rich') { if (!(ylDiff[0] > 0)) hit('沒多怪', `${at} 多 ${ylDiff} 這層 ${JSON.stringify(x.F.mons.map(m => m.foes))}`); if (ylDiff[1] !== 1) hit('沒多箱', `${at} 多 ${ylDiff}`); }
              if (f === 1 && v === 'room' && !x.st.room) hit('沒小房', at);
            }
            const sv = (S.xno || []).filter(q => ODEF[q.o].b), R1 = reach(); for (const q of sv) OB[q.k] = 0; const Rn = reach(); for (const q of sv) OB[q.k] = q.o;
            const lost = [...Rn].filter(k => !R1.has(k) && !sv.some(q => q.k === k));
            if (lost.length) { const by = sv.filter(q => { OB[q.k] = 0; const n = reach().size; OB[q.k] = q.o; return n > R1.size + 1; }).map(q => names(q.o) + '@' + (q.k % MW) + ',' + ((q.k / MW) | 0)); hit('堵路', `${at} ${Rn.size}→${R1.size} 少 ${lost.length} 格；是 ${by}；看得見的陷阱 ${x ? x.F.traps.map(trapK).filter(k => OB[k]).map(k => (k % MW) + ',' + ((k / MW) | 0)) : ''}`); }
          }
        }
        return { c, eg };
      }, [id, v, N]);
      console.log(`${id}	${v}	` + Object.entries(r.c).map(([k, n]) => k + ' ' + n).join('	')); for (const e of r.eg) console.log('    ' + e.join('：'));
      const s = sum[id] = sum[id] || {}; for (const k in r.c) s[k] = (s[k] || 0) + r.c[k];
    }
  }
  console.log('\n合計（進去走的）'); for (const id in sum) console.log(id.padEnd(8), Object.entries(sum[id]).map(([k, n]) => k + ' ' + n).join('  '));

  // 生成時沒有空房可放事件的格局很少（萬分之幾），上面抽不太到：大量只跑格局，抽到了才真的走進去看有沒有補上
  if (!vars.length) for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    await open(); const r = await p.evaluate(([id, M]) => {
      if (!XS_D[id] || !XS_D[id].lay) return null;
      const st = { bsxd: () => bsxS().dun, dsxsd: sdSt, nsatz: nsaTz, nsbwb: () => nsbDS('wb'), nsbcu: () => nsbDS('cu'), klxd: () => klxS().dun, hwxw: hwwSt }[id], out = { 格局: 0, 生成時沒事件: 0, 生成時沒陷阱: 0, 進去沒事件: 0, 進去沒陷阱: 0 }, eg = [];
      window.XS_FORCE = ''; newGame(); ylEnter[id](); closePanel(); headClose(); const T = st();
      for (let f = 1; f <= TP_DUN[id].maps.length; f++) for (let n = 0; n < M; n++) {
        T.s = Math.floor(Math.random() * 1e9); T.c = n % 40; const F = XS_D[id].lay(f), e = !evRooms(F).length, t = !F.traps.length; out.格局++; if (!e && !t) continue;
        out.生成時沒事件 += e; out.生成時沒陷阱 += t; const s = T.s, c = T.c; S.maps = {}; gotoMap('hyn_cave', 30, 22); S.maps = {}; T.s = s; T.c = c; gotoMap(TP_DUN[id].maps[f - 1], ...cellXY(XS_D[id].lay(f).up)); closePanel();
        const x = xsCtx(), k = evRooms(x.F).map(roomK); if (k.length !== 1 || !(k[0] > 0) || !isEvObj(OB[k[0]])) out.進去沒事件++; if (!x.F.traps.some(q => trapK(q) > 0)) out.進去沒陷阱++; if (eg.length < 4) eg.push(x.F.key + ' → ' + k.map(q => (q % MW) + ',' + ((q / MW) | 0)));
      }
      return [out, eg];
    }, [id, N * 50]);
    if (r) console.log(id.padEnd(8), Object.entries(r[0]).map(([k, n]) => k + ' ' + n).join('  '), r[1].join('；'));
  }
  await b.close();
})();
