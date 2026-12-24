// V2-9D 逐像素比對：畫出來的圖跟 pixsame_base.json 存的雜湊一樣（改快不改樣子時用；故意改了圖就重存）
// 三組：obj 每種物件每一格（四季）、ground 每張圖的地面兩格（夏、冬全部，春、秋挑幾張）、screen 三張圖正午晴天的整張畫面（不含字；光影、人物改了只重存這一組）
// 用法：node pixsame.js            比對
//       node pixsame.js --save     三組重存；node pixsame.js --save screen 只重存那一組
//       V2=/別的/v2 node pixsame.js  拿別的資料夾來畫
// 基準裡沒有的（新加的物件、地圖）只印出來、不算錯；另外驗：換地板只重畫一塊＝整張重畫，物件一次畫一張小圖（warm）＝讀的時候一次畫完
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'pixsame_base.json'), url = 'file://' + path.resolve(process.env.V2 || path.join(__dirname, '..'), 'index.html');
const SAVE = process.argv.includes('--save'), ONLY = process.argv.filter(a => ['obj', 'ground', 'screen'].includes(a)), want = (g) => !ONLY.length || ONLY.includes(g);
const FEW = ['wild', 'fuzhao', 'guandao', 'xibei', 'miaoqun', 'zhennan'];

(async () => {
  const b = await chromium.launch(), now = {}, errs = [], fails = [];
  const open = async (season) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => {
      window.ACT_FAST = true;
      // 時鐘停住：動畫走到哪不看機器快慢
      window.__t = 1000; performance.now = () => window.__t; Date.now = () => 1.7e12;
      // 字的樣子看機器裝了什麼字型，不比
      CanvasRenderingContext2D.prototype.fillText = CanvasRenderingContext2D.prototype.strokeText = () => {};
      let s = 12345; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      // 畫面迴圈停著，要畫的時候測試自己叫
      const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === 'frame' ? 0 : raf(f));
    });
    await p.goto(`${url}?season=${season}&wx=clear&hour=12`); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
    await p.evaluate(() => {
      window.hash = (c) => { const d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer); let h = 2166136261 ^ c.width; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) ^ (h >>> 15); return (h >>> 0).toString(36); };
      window.mix = (a) => { let h = 5381; for (const ch of a.join()) h = Math.imul(h, 33) ^ ch.charCodeAt(0); return (h >>> 0).toString(36); };
      window.quiet = () => { PANEL = null; closePanel(); headClose(); P.wanted = 0; S.arrest = null; };
      window.at = (id) => { const T = MAPS[id].town, e = (MAPS[id].exits || [])[0], a = T ? [(T.rect[0] + T.rect[2]) >> 1, (T.rect[1] + T.rect[3]) >> 1] : MAPS[id].entry || (e ? [e.x, e.y] : [50, 50]); if (mapId() !== id) gotoMap(id, a[0], a[1]); else { P.x = a[0]; P.y = a[1]; } quiet(); };
      quiet(); NOW = 5000; draw(5000);
    });
    return p;
  };
  for (const se of [0, 1, 2, 3]) {
    const p = await open(se);
    if (want('screen') && se === 1) for (const id of ['wild', 'zhenbei', 'nanhuang']) now['screen ' + id] = await p.evaluate((id) => { at(id); NOW = 9000; draw(9000); NOW = 9500; draw(9500); return hash(view); }, id);
    if (want('obj')) Object.assign(now, await p.evaluate((se) => {
      const o = {}; let i = 0;
      // 一半用「一拍畫一張」的路
      for (const n in O) { const s = OBJSPR[O[n]]; if (!s) continue; if (i++ % 2 && s.warm) while (s.warm()); if (!s.v) continue;
        // 攤子（art_stall2.js）的樣子是用到才畫的表，不是陣列：取前 64 種比
        const vs = Array.isArray(s.v) ? s.v : Array.from({ length: 64 }, (_, j) => s.v[j]).filter(Array.isArray);
        o[`obj ${n} ${se}`] = mix(vs.flatMap(fs => fs.map(hash))); }
      return o;
    }, se));
    if (want('ground')) {
      const maps = (await p.evaluate(() => Object.keys(MAPS).filter(k => MAPS[k].out))).filter(k => se % 2 || FEW.includes(k));
      for (const id of maps) now[`ground ${id} ${se}`] = await p.evaluate((id) => { at(id); return mix(GROUND.map(hash)); }, id);
      if (se === 1) now['ground guyao 1'] = await p.evaluate(() => { gotoMap('wild', GATE_X, TOWN[3] + 1); quiet(); dunEnter(); return mix(GROUND.map(hash)); });
      // 每一處宅子換地板：只重畫一塊，跟清掉快取整張重畫一樣
      if (se === 1) {
        const bad = await p.evaluate(() => {
          const out = [], cmp = [];
          for (const s of HOME_SITES) {
            at(s.map); S.home = S.home || { s: {} }; S.home.s[s.id] = S.home.s[s.id] || { f: [] }; homeSync();
            for (const fl of ['xf_wood', 'xf_mat']) { if (!HOME_FURN[fl]) continue; S.home.s[s.id].fl = fl; homeSync(); const a = GROUND.map(hash).join(); GCACHE.clear(); GROUND = []; renderGround(); if (GROUND.map(hash).join() !== a) out.push(`${s.id} ${fl}`); cmp.push(a); }
          }
          return [out, new Set(cmp).size];
        });
        if (bad[0].length) fails.push('換地板只重畫一塊跟整張重畫不一樣：' + bad[0].join('、')); else console.log(`換地板 ok（${bad[1]} 種地面）`);
      }
    }
    await p.close();
  }
  await b.close();
  const old = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
  if (SAVE) {
    for (const k in old) if (want(k.split(' ')[0])) delete old[k];
    fs.writeFileSync(BASE, JSON.stringify(Object.assign(old, now)).replace(/,/g, ',\n') + '\n'); console.log(`存了 ${Object.keys(now).length} 筆`);
  } else {
    const ks = Object.keys(now), diff = ks.filter(k => k in old && old[k] !== now[k]), fresh = ks.filter(k => !(k in old)), gone = Object.keys(old).filter(k => want(k.split(' ')[0]) && !(k in now));
    for (const g of ['obj', 'ground', 'screen']) { const d = diff.filter(k => k.startsWith(g + ' ')); if (d.length) fails.push(`${g} 有 ${d.length} 筆畫出來不一樣：${d.slice(0, 12).map(k => k.slice(g.length + 1)).join('、')}`); }
    if (fresh.length) console.log(`基準裡沒有的 ${fresh.length} 筆（新加的，重存才會比）：${fresh.slice(0, 8).join('、')}`);
    if (gone.length) fails.push(`基準有、現在沒有的 ${gone.length} 筆：${gone.slice(0, 8).join('、')}`);
    console.log(`比了 ${ks.length - fresh.length} 筆`);
  }
  if (errs.length) fails.push('頁面錯誤：' + errs.slice(0, 3).join('｜'));
  console.log(fails.length ? 'pixsame FAIL ' + fails.join('；') : 'pixsame ok'); process.exit(fails.length ? 1 : 0);
})();
