// V2-LD 畫面巡檢（不是測試，只出圖）：每張戶外圖挑幾個位置 × 四季 × 白天／黃昏／夜晚／起霧／下雨，每種室內一張白天一張夜裡；
// 每個位置排一張 4×5 的對照表，另存每一幀 1280×800。用法：node tests/lookshots.js [輸出資料夾，預設 /tmp/v2ld/look] [只跑哪幾張圖，逗號分隔]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = process.argv[2] || '/tmp/v2ld/look', ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const SPOTS = [
  ['wild', '鎮內', 84, 20], ['wild', '鎮南棚戶', 90, 38], ['wild', '青霧藥林', 19, 53], ['wild', '古窯口', 41, 22], ['wild', '藥農棚', 23, 49],
  ['fuzhao', '水寨', 56, 44], ['fuzhao', '骨丘', 89, 40], ['fuzhao', '深沼', 40, 66],
  ['guandao', '渡陰關', 22, 36], ['guandao', '驛站', 73, 40], ['guandao', '破曉營', 74, 16],
  ['nanhuang', '撿骨師營地', 77, 35], ['nanhuang', '酉神裂口', 27, 60], ['nanhuang', '紅霧牆', 10, 40],
  ['zhenxi', '城中', 52, 30], ['zhenxi', '東郊', 102, 31],
  ['zhangze', '瘴口村', 56, 11], ['zhangze', '毒沼', 20, 64], ['zhangze', '亂葬崗', 95, 41],
  ['xibei', '鹽井村', 32, 41], ['xibei', '劫道口', 56, 19], ['xibei', '枯柳村', 76, 64],
  ['front', '營', 58, 32], ['front', '紅霧牆', 55, 10],
  // 第 37 批 7I：溪口、西山道、北山、崑崙
  ['xikou', '村裡', 53, 40], ['xikou', '北林', 53, 24], ['xishan', '西山道', 50, 40],
  ['danhu', '單狐', 31, 59], ['danhu', '邊春村', 94, 66], ['danhu', '冰湖漁場', 58, 34], ['danhu', '冰牆下', 56, 12],
  ['zhenbei', '城中', 56, 35], ['zhenbei', '鼓樓', 56, 30], ['zhenbei', '義莊', 91, 45], ['zhenbei', '牆根雪原', 40, 68],
  ['hanyuan', '寒淵祭壇', 54, 24], ['hanyuan', '蔓聯村', 34, 56], ['hanyuan', '冰部營帳', 78, 54], ['hanyuan', '冰窟口', 101, 48],
  ['kunlun', '破曉最前線', 78, 30], ['kunlun', '崑崙丘口', 36, 21], ['kunlun', '崑崙遺址', 40, 68], ['kunlun', '亡卒霧原', 48, 44],
  ['sanwei', '鴉衛祖地', 15, 18], ['sanwei', '石屋坪', 39, 53], ['sanwei', '三青鳥巢', 60, 24], ['sanwei', '望霧崖', 96, 62]
];
if (process.env.LOOK_SPOTS) SPOTS.splice(0, SPOTS.length, ...require(path.resolve(process.env.LOOK_SPOTS)));   // 別的清單（例如 lookspots_7j.json）
const CONDS = [['白天', 12, 'clear'], ['黃昏', 18.6, 'clear'], ['夜晚', 23, 'clear'], ['起霧', 7, 'fog'], ['下雨', 13, 'rain'], ['下雪', 13, 'snow']];
// 特別要看的：瘴澤冬天的雪、整日大霧
const EXTRA = [['wild', '鎮內', 84, 20], ['fuzhao', '水寨', 56, 44], ['zhangze', '毒沼', 20, 64], ['zhangze', '瘴口村', 56, 11], ['zhangze', '亂葬崗', 95, 41]], EXCONDS = [['冬雪', 3, 12, 'snow'], ['冬大雪', 3, 12, 'blizzard'], ['冬大霧正午', 3, 12, 'heavyfog'], ['冬大霧夜', 3, 23, 'heavyfog'], ['夏大霧正午', 1, 12, 'heavyfog']];
const INSIDE = [['wild', '店', 67, 12], ['wild', '客棧', 99, 14], ['wild', '牢', 79, 10], ['guandao', '骰坊', 13, 65], ['guandao', '鬥坑', 25, 68], ['guandao', '營帳', 76, 15], ['front', '傷兵帳', 67, 30],
  ['sfl:yangzhai', '殃宅'], ['sfl:guchao', '蠱巢'], ['sfl:qiongqi', '窮奇洞'], ['sfl:baishou', '百獸窟'], ['sfl:wugong', '霧宮'], ['sfl:hyn_cave', '冰窟'],
  ['guyao', '亂葬古窯'], ['jiku', '沉淵祭窟'], ['tomb', '無名古塚'], ['rift', '酉神裂口'], ['dynd', '遺跡地底']];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => {
    closePanel(); S.t = 14 * 1440 + 720;
    window.__L = {
      calm() { if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; if (PANEL) PANEL = null; headClose(); P.hp = maxHp(); if (!countItem('lantern')) addItem('lantern', 1); },
      go(id, x, y) {
        __L.calm(); S.t = 14 * 1440 + 720; SHL_TIME._force({});
        if (id === 'guyao') { if (mapId() !== 'wild') gotoMap('wild', 84, 30); dunEnter(); }
        else if (id === 'jiku') { gotoMap('fuzhao', JK_OUTAT[0], JK_OUTAT[1]); jkEnter(); }
        else if (id === 'tomb') { gotoMap('fuzhao', 56, 1); tombEnter(1); }
        else if (id === 'rift') { gotoMap('nanhuang', 40, 1); rkEnter(); }
        else if (id.startsWith('sfl:')) { const k = id.slice(4), f = Object.keys(SFL).find(n => SFL[n].map === k); const o = SFL[f].out; gotoMap(o[0], o[1], o[2]); sflEnter(f); }
        else if (id === 'dynd') { gotoMap('wild', 84, 30); const s = dynSpawn('relic', {}); if (s) dyEnter(s); }
        else { if (mapId() !== id) gotoMap(id, x, y); P.x = x; P.y = y; P._path = null; }
        __L.calm(); hover = null;
      },
      // 一幀：半解析度（每個遊戲像素 3×3）
      frame(season, hour, wx) {
        S.t = (season * 30 + 14) * 1440 + Math.round(hour * 60); SHL_TIME._force(wx ? { wx } : {}); WXT = -1; ANIM.clear();
        draw(performance.now());
        const [c, g] = mkc(cv.width / 2, cv.height / 2); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, c.width, c.height);
        return c;
      },
      sheet(cells, cols, label) {   // cells：[[canvas, 字]]
        const w = 640, h = 400, rows = Math.ceil(cells.length / cols), [c, g] = mkc(w * cols, h * rows + 28);
        g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '700 20px sans-serif'; g.fillStyle = '#fff'; g.fillText(label, 8, 21);
        cells.forEach(([f, t], i) => { const x = (i % cols) * w, y = 28 + ((i / cols) | 0) * h; g.imageSmoothingEnabled = true; g.drawImage(f, x, y, w - 4, h - 4); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x, y, 150, 26); g.fillStyle = '#ffd84a'; g.fillText(t, x + 6, y + 20); });
        return c.toDataURL();
      }
    };
  });
  const save = (f, d) => fs.writeFileSync(path.join(OUT, f), Buffer.from(d.split(',')[1], 'base64'));
  const sheets = [];
  for (const [m, n, x, y] of SPOTS) {
    if (ONLY && !ONLY.includes(m)) continue;
    const r = await p.evaluate(([m, x, y, n, CONDS]) => {
      __L.go(m, x, y); const cells = [], frames = [];
      for (let s = 0; s < 4; s++) for (const [cn, h, wx] of CONDS) { const f = __L.frame(s, h, wx); const t = '春夏秋冬'[s] + cn; cells.push([f, t]); frames.push([t, f.toDataURL()]); }
      return { sheet: __L.sheet(cells, CONDS.length, `${MAPS[m].name}・${n}（${x},${y}）`), frames };
    }, [m, x, y, n, CONDS]);
    const base = `${m}_${n}`; save(`sheet_${base}.png`, r.sheet); sheets.push(`sheet_${base}.png`);
    for (const [t, d] of r.frames) save(`f_${base}_${t}.png`, d);
    console.log('ok', base);
  }
  if (!ONLY || ONLY.includes('extra')) {
    const r = await p.evaluate(([EXTRA, EXCONDS]) => { const cells = [], frames = [];
      for (const [m, n, x, y] of EXTRA) { __L.go(m, x, y); for (const [cn, s, h, wx] of EXCONDS) { const f = __L.frame(s, h, wx); cells.push([f, n + cn]); frames.push([n + cn, f.toDataURL()]); } }
      return { sheet: __L.sheet(cells, 5, '瘴澤：冬天的雪、整日大霧'), frames }; }, [EXTRA, EXCONDS]);
    save('sheet_extra_瘴澤冬霧.png', r.sheet); sheets.push('sheet_extra_瘴澤冬霧.png'); for (const [t, d] of r.frames) save(`f_extra_${t}.png`, d);
  }
  if (!ONLY || ONLY.includes('inside')) {
    await p.evaluate(() => { __L.cells = []; });
    for (const [m, n, x, y] of INSIDE) {
      const r = await p.evaluate(([m, x, y, n]) => { __L.go(m, x, y); const a = __L.frame(1, 12, 'clear'), b = __L.frame(1, 23, 'clear'); __L.cells.push([a, n + '白天'], [b, n + '夜晚']); return [a.toDataURL(), b.toDataURL()]; }, [m, x, y, n]);
      save(`f_inside_${n}_白天.png`, r[0]); save(`f_inside_${n}_夜晚.png`, r[1]);
      console.log('ok inside', n);
    }
    save('sheet_inside.png', await p.evaluate(() => __L.sheet(__L.cells, 4, '室內（夏，白天／夜晚）'))); sheets.push('sheet_inside.png');
  }
  fs.writeFileSync(path.join(OUT, 'errors.txt'), errs.join('\n'));
  console.log('sheets', sheets.length, 'errs', errs.length, errs.slice(0, 5));
  await b.close();
})();
