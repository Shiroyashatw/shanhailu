// 缺件與撞圖（第 49 批 A6）：市集八樣小吃有自己的 16×16 圖示；以前畫成狼的敵人各有樣子；不同的東西不同圖；ZE_OFF 畫回原樣、規則資料不變。
// 用法：node tests/fill49.js [盤點表要寫到哪個 .md]——給了路徑就把改前改後的撞圖清單寫出去。
const { chromium } = require('playwright');
const fs = require('fs'), url = 'file://' + require('path').resolve(__dirname, '../index.html');
const XAM = ['xam_bing', 'xam_mian', 'xam_hulu', 'xam_chuan', 'xam_guofu', 'xam_fengche', 'xam_bolang', 'xam_hebao'];
const NOSPR = ['patrol', 'hunter', 'hunter_elite', 'assassin', 'assassin_elite', 'hwx_lock'].concat([1, 2, 3, 4, 5, 6, 7, 8].map(i => 'pit_s' + i), Array.from({ length: 12 }, (_, i) => 'fest_s' + (i + 1)));
// 改前的組數（7ffa99e）：當上限用，之後加東西也不能比改前多
const BEFORE = { shape: 78, objs: 3, foes: 2 };
(async () => {
  const b = await chromium.launch(), fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const load = async (off) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('console', m => { if (m.type() === 'error') fail.push(m.text()); }); p.on('pageerror', e => fail.push('PAGEERR ' + e.message));
    await p.addInitScript((o) => { window.ACT_FAST = true; if (o) window.ZE_OFF = true; }, off);
    await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); return p;
  };
  // 每一樣畫出來算像素；同圖的歸一組。同名不同代號（同一種東西的分身、加大、精英）本來就該一樣，不算撞
  const scan = (p) => p.evaluate(([XAM, NOSPR]) => {
    performance.now = () => 1000;
    const px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data, U = (c) => c.width + 'x' + c.height + ':' + px(c).join(), on = (c) => px(c).some((v, i) => i % 4 === 3 && v);
    const sil = (c) => { const d = px(c); let s = c.width + ':'; for (let i = 3; i < d.length; i += 4) s += d[i] > 127 ? 1 : 0; return s; };
    const groups = (L) => { const m = new Map(); for (const [id, n, k] of L) (m.get(k) || m.set(k, []).get(k)).push([id, n]); return [...m.values()].filter(g => g.length > 1 && new Set(g.map(x => x[1].replace(/^大?(精・)?/, '').replace(/（潮）$/, ''))).size > 1).map(g => g.map(x => x.join(' '))); };
    const ids = Object.keys(ITEMS), I = ids.map(i => itemIcon16(i)), nm = {}; for (const k in O) nm[O[k]] = nm[O[k]] || k;
    const V = Object.keys(OBJSPR).filter(i => ODEF[i] && typeof ODEF[i].n === 'string' && OBJSPR[i].v[0] && OBJSPR[i].v[0][0] && on(OBJSPR[i].v[0][0]));
    const F = [...new Set(Object.keys(FOE).concat(Object.keys(FOE_SPR)))].filter(m => FOE[m]), draw = (m) => { const l = foeLook(m), t = !l.spr && !l.mist && (l.head || l.body) ? charTop(l, 0) : null; return U(charSprite(l, 0)) + (t ? U(t) : ''); };
    const wolf = draw('wolf'), parcel = U(itemIcon16('parcel'));
    return {
      n: [ids.length, V.length, F.length], same: groups(ids.map((i, j) => [i, ITEMS[i].n, U(I[j])])), shape: groups(ids.map((i, j) => [i, ITEMS[i].n, sil(I[j])])),
      objs: groups(V.map(i => [nm[i], ODEF[i].n, U(OBJSPR[i].v[0][0])])), foes: groups(F.map(m => [m, FOE[m].name, draw(m)])), wolf: NOSPR.filter(m => draw(m) === wolf),
      xam: XAM.filter(i => itemIcon16(i).width !== 16 || U(itemIcon16(i)) === parcel || ![...px(itemIcon16(i))].some(v => v)),
      icon: Object.fromEntries(ids.map((i, j) => [i, U(I[j])])), size: Object.fromEntries(V.map(i => [nm[i], [OBJSPR[i].ox, OBJSPR[i].oy, OBJSPR[i].v.length, OBJSPR[i].v[0].length, OBJSPR[i].v[0][0].width, OBJSPR[i].v[0][0].height, OBJSPR[i].ms].join()])),
      data: JSON.stringify([ITEMS, FOE, FOE_SPR, ODEF.map(o => o && [o.n, o.b, o.s, o.l])]), ze: Object.keys(ZE_ICON).filter(i => !ITEMS[i]), sack: itemIcon16('sack').width
    };
  }, [XAM, NOSPR]);
  const pn = await load(false), now = await scan(pn), po = await load(true), old = await scan(po);
  const cnt = (r) => ({ shape: r.shape.length, objs: r.objs.length, foes: r.foes.length, wolf: r.wolf.length });
  console.log('改前', JSON.stringify(cnt(old)), '改後', JSON.stringify(cnt(now)), '總數', JSON.stringify(now.n));
  ok(!now.xam.length, '市集小吃沒有自己的圖：' + now.xam); ok(!now.wolf.length, '還畫成狼：' + now.wolf); ok(old.wolf.length === NOSPR.length, 'ZE_OFF 沒有畫回原樣');
  ok(!now.same.length, '道具撞圖：' + now.same.join('／')); ok(!now.ze.length, '圖示的代號不存在：' + now.ze); ok(now.sack === 8, 'sack 的圖被動到');
  ok(now.shape.length <= BEFORE.shape - 40, `道具輪廓一樣的還有 ${now.shape.length} 組`); ok(now.objs.length < BEFORE.objs, '物件撞圖沒變少：' + now.objs.join('／')); ok(now.foes.length < BEFORE.foes, '怪撞圖沒變少：' + now.foes.join('／'));
  ok(now.data === old.data, '開關前後規則資料不一樣'); for (const k in old.size) ok(old.size[k] === now.size[k], `${k} 的大小、錨點或格數變了：${old.size[k]} → ${now.size[k]}`);
  // 換季重建後新畫法還在；放大的、懸賞照 base 複製的也有樣子
  const w = await pn.evaluate(() => {
    const f = [], q = (n) => OBJSPR[O[n]].v[0][0].toDataURL(), u = q('ZY_LAMP'); setSeason(3); buildObjSprites(); if (Object.values(ZE_OBJ).some(z => Object.values(z[0]).indexOf(z[1]) < 0) || !OBJSPR[O.ZY_LAMP].v.length) f.push('換季後畫法表不對');
    if (q('ZY_LAMP').length < 100 || !u) f.push('換季後燈籠桿沒圖'); setSeason(0); buildObjSprites(); if (q('ZY_LAMP') !== u) f.push('換季回來燈籠桿不一樣');
    FOE.ze_t = Object.assign({}, FOE.hunter, { base: 'hunter' }); if (foeLook('ze_t') !== foeLook('hunter')) f.push('照 base 複製的沒跟著'); delete FOE.ze_t; return f;
  }); fail.push(...w);
  if (process.argv[2]) {
    const L = (g) => g.map(x => '- ' + x.join('｜')).join('\n') || '- （沒有）', gone = old.shape.filter(g => !now.shape.some(h => h.filter(x => g.includes(x)).length > 1));
    fs.writeFileSync(process.argv[2], `# V2-A6 撞圖盤點\n\n由 \`node tests/fill49.js 這個檔\` 產生。掃了道具 ${now.n[0]} 樣、物件 ${now.n[1]} 種（第一個樣子；全透明與名字隨狀態變的不算）、怪 ${now.n[2]} 種。\n同名不同代號、加大、精英、漲潮的分身本來就該一樣，不列。\n\n| | 改前 | 改後 |\n|---|---|---|\n| 道具：像素完全一樣 | ${old.same.length} | ${now.same.length} |\n| 道具：輪廓一樣、只差顏色或中間的花樣 | ${old.shape.length} | ${now.shape.length} |\n| 物件：像素完全一樣 | ${old.objs.length} | ${now.objs.length} |\n| 怪：像素完全一樣 | ${old.foes.length} | ${now.foes.length} |\n| 沒登記圖、畫成狼的怪 | ${old.wolf.length} | ${now.wolf.length} |\n\n## 道具：改前輪廓一樣、已經拆掉的（${gone.length} 組）\n${L(gone)}\n\n## 道具：改後還一樣輪廓的（${now.shape.length} 組）\n${L(now.shape)}\n\n留著的理由：書、殘頁、種子、符、腰牌、神像、獸籠、劍是同一類東西共用一個底，中間的圖案各不相同；神骨、軍糧跟同組的本來就是同一種東西。\n\n## 物件：改前完全一樣的\n${L(old.objs)}\n\n## 物件：改後完全一樣的\n${L(now.objs)}\n\n「箱子」是狐塚裡一碰就竄狐火的假寶箱，要跟真的一模一樣，不拆。\n\n## 怪：改前完全一樣的\n${L(old.foes)}\n\n## 怪：改後完全一樣的\n${L(now.foes)}\n\n## 名字是空的物件\n- WIDE、HM_PART：有人用。寬物件、寬家具佔的其餘格，互動與名字由 wideRoot 轉到本體，不用畫。\n- XU_W0–W5、XU_F0–F5、XU_W、XU_F（沒有 ODEF）：有人用。home3.js 的 xuSkinDef 拿它當牆面、地板家具的預覽圖，不會放到地圖上，所以沒有 ODEF。\n- NONE：空格。\n`);
  }
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'fill49 ok');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
