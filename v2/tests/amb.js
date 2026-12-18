// V2-1C 天地的動態（amb.js）：各區那一樣特色在對的圖、季節、時辰會畫（數 AM_N：浪、鳥、沙線…）；室內與地城不畫天上的；
// 隔半秒畫面有變；畫面不碰 S（序列化前後一樣）、不叫亂數；風是一陣一陣的；AM_OFF 關得掉；這一層每圈的毫秒（最大的圖）不超過 2。失敗結束碼 1。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof amGround === 'function');
  const fail = [];
  // 程式裡沒有玩法的亂數
  for (const f of ['amb.js', 'art_amb.js']) { const src = fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'); if (/\brnd\(|Math\.random/.test(src)) fail.push(`${f} 叫了亂數`); }
  const r = await p.evaluate(() => {
    closePanel(); const out = { cases: [], fail: [] }, ok = (c, m) => { if (!c) out.fail.push(m); };
    const W0 = SHL_TIME.windAt; let WIND = null; SHL_TIME.windAt = function (t) { return WIND || W0.apply(this, arguments); };
    const go = (id, se, hr, wx) => {
      if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; P.hp = maxHp();
      if (mapId() !== id) gotoMap(id, 5, 5); closePanel(); headClose();
      S.t = (se * 30 + 14) * 1440 + Math.round(hr * 60); SHL_TIME._force(wx ? { wx } : {}); WXT = -1; AM_WT = -1;
    };
    const stand = (pred) => { amScan(); for (let k = 0; k < MW * MH; k++) if (pred(k, k % MW, (k / MW) | 0)) { P.x = k % MW; P.y = (k / MW) | 0; return true; } return false; };
    // 連畫幾圈，記這一樣最多一圈畫了幾個（找到就停）
    const count = (key, from = 0, to = 130000, step = 500, min = 1) => { let m = 0; for (let n = from; n < to && m < min; n += step) { ANIM.clear(); draw(n); m = Math.max(m, AM_N[key] || 0); } return m; };
    const near = (L) => (k, x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && L(K(x + dx, y + dy))) return true; return false; };
    const all = (L) => (k, x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (!inb(x + dx, y + dy) || !L(K(x + dx, y + dy)) || OB[K(x + dx, y + dy)]) return false; return true; };
    const isO = (...names) => (k) => names.some((n) => O[n] !== undefined && OB[k] === O[n]);
    const isG = (...names) => (k) => names.some((n) => G[n] !== undefined && GR[k] === G[n]);
    const seaShore = (k) => AM_SEA[k] && AM_SHORE[k];
    const any = () => true;
    // [圖, 季, 時, 天候, 站哪, 數哪一樣, 至少幾個, 說明]
    const CASES = [
      ['wild', 1, 10, 'clear', near(isG('FIELD')), 'sparrow', 3, '灰窯原：田埂上的麻雀'],
      ['wild', 1, 6, 'clear', any, 'bird', 5, '灰窯原：清晨的鳥群'],
      ['wild', 1, 12, 'clear', any, 'cloud', 1, '晴天白天的雲影'],
      ['wild', 0, 12, 'clear', near(isO('TREE')), 'leaf', 1, '春天樹下的花瓣'],
      ['wild', 2, 12, 'overcast', near(isO('TREE')), 'leaf', 1, '秋天的落葉'],
      ['wild', 1, 12, 'clear', (k) => AM_CAT[k] === 1 && !AM_SHORE[k], 'fish', 1, '水面的魚躍'],
      ['wild', 1, 12, 'rain', (k) => AM_CAT[k] === 1, 'rainring', 1, '雨打水面'],
      ['guandao', 1, 12, 'clear', near(isG('FIELD')), 'gust', 1, '官道：麥浪（要有風）', { level: 2, dir: 'W' }],
      ['guandao', 1, 10, 'clear', all(isG('STEPPE')), 'sand', 3, '官道：風沙'],
      ['zhenxi', 1, 12, 'clear', all(isG('TAMP')), 'sand', 3, '鎮西城：貼地跑的沙線', { level: 2, dir: 'E' }],
      ['xibei', 1, 12, 'clear', isG('STEPPE'), 'tumble', 1, '鎮西北郊：滾草'],
      ['xibei', 1, 12, 'clear', any, 'hawk', 1, '鎮西北郊：盤旋的鷹'],
      ['zhenbei', 3, 12, 'snow', isG('DH_SNOW'), 'snow', 3, '鎮北城：雪塵'],
      ['hanyuan', 3, 12, 'clear', isG('HYN_SNOW'), 'snowfog', 1, '寒淵：橫過去的雪霧'],
      ['danhu', 3, 12, 'clear', near(isG('DH_ICE')), 'glint', 1, '單狐：冰面亮點'],
      ['zhennan', 1, 13, 'clear', any, 'heat', 3, '鎮南城：夏天白天的熱氣'],
      ['yanzhou', 2, 22, 'clear', near(isO('YZU_LAVA')), 'ember', 3, '炎州：熔岩飄上來的火星（夜裡）'],
      ['zhendong', 1, 12, 'clear', near(seaShore), 'wave', 3, '鎮東城：浪線'],
      ['zhendong', 1, 10, 'clear', any, 'gull', 1, '鎮東城：海鷗'],
      ['zhendong', 1, 6, 'clear', (k) => AM_CAT[k] === 1, 'mist', 1, '鎮東城：清晨水面的薄霧'],
      ['heishui', 1, 12, 'clear', seaShore, 'wave', 3, '黑水渡：浪線'],
      ['heishui', 1, 21, 'clear', (k, x, y) => x === 26 && y === 16, 'wisp', 3, '黑水渡鬼市：磷火'],
      ['kunlun', 1, 12, 'clear', any, 'cloudsea', 1, '崑崙丘：雲海'],
      ['sanwei', 1, 12, 'clear', any, 'crow', 4, '三危：烏鴉群'],
      ['fusang', 1, 10, 'clear', near(isO('TREE')), 'gold', 3, '扶桑：樹下的日光碎金'],
      ['qigong', 1, 12, 'clear', any, 'cart', 1, '奇肱：飛車的影子'],
      ['qingqiu', 1, 22, 'clear', near(isO('QK_MAPLE')), 'fox', 1, '青丘：夜裡的狐火'],
      ['xikou', 1, 12, 'clear', near(isO('FLOWER')), 'butterfly', 1, '夏天花邊的蝴蝶'],
      ['zhangze', 1, 12, 'clear', (k) => AM_CAT[k] === 1 && AM_SHORE[k], 'fly', 1, '瘴澤：蜻蜓'],
      ['sanshen', 1, 12, 'clear', near(seaShore), 'wave', 3, '三身國：浪線'],
      ['zhaoyao', 1, 12, 'clear', near(seaShore), 'wave', 3, '招搖鎮：浪線']
    ];
    for (const [id, se, hr, wx, pred, key, min, what, wind] of CASES) {
      go(id, se, hr, wx); WIND = wind || null; AM_WT = -1;
      if (!stand(pred)) { ok(false, `${what}：${id} 找不到站的地方`); continue; }
      const n = count(key, 0, 130000, 500, min); out.cases.push(`${what} ${key}=${n}`); ok(n >= min, `${what}：${key} 只有 ${n}（要 ${min}）`);
      WIND = null; AM_WT = -1;
    }
    // 不對的季節、時辰不畫
    go('zhennan', 3, 13, 'clear'); ok(!count('heat', 0, 20000), '鎮南城冬天也有熱氣');
    go('wild', 1, 23, 'clear'); ok(!count('bird', 0, 60000) && !count('cloud', 0, 20000), '半夜還有鳥或雲影');
    go('wild', 1, 12, 'rain'); ok(!count('cloud', 0, 20000), '雨天還有雲影');
    go('heishui', 1, 12, 'clear'); P.x = 26; P.y = 16; ok(!count('wisp', 0, 20000), '鬼市白天也有磷火');
    // 室內（屋裡）與地城不畫天上的
    const SKY = ['bird', 'gull', 'crow', 'hawk', 'cloud', 'cloudsea', 'cart', 'snowfog'];
    go('wild', 1, 6, 'clear'); stand((k) => BIN[k] >= 0 && !OB[k]);
    for (let n = 0; n < 60000; n += 500) { draw(n); for (const s of SKY) if (AM_N[s]) { ok(false, `屋裡畫了天上的 ${s}`); n = 1e9; break; } }
    go('wild', 1, 12, 'clear'); gotoMap('wild', 84, 30); dunEnter(); closePanel(); if (!countItem('lantern')) addItem('lantern', 1);
    let drip = 0, dust = 0; for (let n = 0; n < 40000; n += 300) { draw(n); drip = Math.max(drip, AM_N.drip || 0); dust = Math.max(dust, AM_N.dust || 0); for (const s of SKY) if (AM_N[s]) ok(false, `地城畫了天上的 ${s}`); }
    out.cases.push(`地城 drip=${drip} dust=${dust}`); ok(drip && dust, '地城沒有滴水或灰塵');
    gotoMap('wild', 84, 30); closePanel();
    // 風：一陣一陣，不是整張圖一起抖；風大時陣與陣比較密
    const frac = (lv) => { WIND = { level: lv, dir: 'E' }; AM_WT = -1; let on = 0, n = 0, full = 0; for (let t = 0; t < 44000; t += 200) { n++; const a = amGust(VW / 2, VH / 2, t), c = amGust(VW / 2 + 120, VH / 2, t); if (a > .12) on++; if (a > .12 && c > .12 && amGust(VW / 2 - 120, VH / 2, t) > .12) full++; } WIND = null; return [on / n, full / n]; };
    const f0 = frac(0), f3 = frac(3); out.cases.push(`風：無風 ${f0[0].toFixed(2)}、大風 ${f3[0].toFixed(2)}`);
    ok(f0[0] > 0 && f0[0] < .25, '無風的天：陣風應該很少 ' + f0[0]); ok(f3[0] > f0[0] * 2, '颳風天：陣風應該比較密'); ok(f3[1] < .2, '風頭不該一下掃滿整張畫面');
    // 草木被風吹會擺：有陣風時樹的位置挪了
    go('wild', 1, 12, 'clear'); stand(near(isO('TREE'))); WIND = { level: 2, dir: 'E' }; AM_WT = -1;
    { let moved = 0; const sw = O.TREE;
      const k = (() => { for (let y = P.y - 3; y <= P.y + 3; y++) for (let x = P.x - 6; x <= P.x + 6; x++) if (inb(x, y) && OB[K(x, y)] === sw && !OB[K(x, y - 1)]) return K(x, y); return -1; })();
      if (k >= 0) { const x = k % MW, y = (k / MW) | 0; for (let t = 0; t < 12000 && !moved; t += 40) { ANIM.clear(); draw(t); if (!Math.round(amGust(x * 16 + 8 - camx, y * 16 + 4 - camy, t) * AM_F.amp)) continue;
        const px = x * 16 - camx, py = y * 16 - camy, a = vg.getImageData(px, py, 16, 16).data; window.AM_OFF = 1; ANIM.clear(); draw(t); const c = vg.getImageData(px, py, 16, 16).data; window.AM_OFF = 0;
        for (let i = 0; i < a.length; i += 4) if (a[i] !== c[i] || a[i + 1] !== c[i + 1]) { moved = 1; break; } } }
      ok(moved, '有風時樹沒有擺'); }
    WIND = null; AM_WT = -1;
    // 隔半秒畫面有變（同一個地表格、不算人的呼吸：把人放到畫面外比）
    go('heishui', 1, 12, 'clear'); stand(seaShore);
    const shot = (t) => { ANIM.clear(); draw(t); return vg.getImageData(0, 0, VW, VH).data; };
    const diff = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 12) n++; return n; };
    window.AM_OFF = 1; const off = diff(shot(20050), shot(20450)); window.AM_OFF = 0; const on = diff(shot(20050), shot(20450));
    out.cases.push(`隔 0.4 秒變了幾個像素：關 ${off}、開 ${on}`); ok(on > off + 30, '隔半秒畫面沒什麼變');
    window.AM_OFF = 1; draw(1000); ok(!Object.keys(AM_N).length, 'AM_OFF 還在畫'); window.AM_OFF = 0;
    // 不碰 S、不叫亂數
    go('wild', 1, 6, 'clear'); stand(near(isG('FIELD')));
    const R0 = Math.random; let rc = 0; Math.random = function () { rc++; return R0(); };
    const calls = (off) => { window.AM_OFF = off; rc = 0; for (let t = 0; t < 30000; t += 300) draw(t); return rc; };
    const cOff = calls(1), s0 = serialize(), cOn = calls(0), s1 = serialize(); Math.random = R0; window.AM_OFF = 0;
    ok(cOn <= cOff, `畫這一層叫了亂數（開 ${cOn}、關 ${cOff}）`); ok(s0 === s1, '畫這一層改了存檔的內容');
    // 效能：最大的圖（每張都 112×80）上水最多、草最多的兩處，平均每圈這一層的毫秒
    const perf = [];
    for (const [id, pred] of [['heishui', seaShore], ['wild', near(isG('FIELD'))], ['zhendong', near(seaShore)], ['guandao', isG('STEPPE')]]) {
      go(id, 1, 6.5, 'clear'); stand(pred); WIND = { level: 3, dir: 'E' }; AM_WT = -1;
      for (let t = 0; t < 20; t++) draw(t * 17);
      AM_MS = 0; for (let t = 0; t < 300; t++) draw(5000 + t * 33); perf.push([id, +(AM_MS / 300).toFixed(3)]);
      WIND = null;
    }
    out.perf = perf; for (const [id, ms] of perf) ok(ms < 2, `${id} 這一層每圈 ${ms} 毫秒，超過 2`);
    SHL_TIME.windAt = W0; SHL_TIME._force({});
    return out;
  });
  for (const c of r.cases) console.log(c);
  console.log('每圈毫秒（這一層）：' + r.perf.map(([a, b]) => `${a} ${b}`).join('、'));
  fail.push(...r.fail);
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  console.log(fail.length || errs.length ? 'FAIL ' + JSON.stringify(fail) : 'OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
