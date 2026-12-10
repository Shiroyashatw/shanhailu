// 物品圖示總表（不是測試，只出圖）：每一樣 ITEMS 用背包格子的實際大小（32px）與放大一倍（64px）各畫一格，底下寫名稱、id，依類別排。
// 用法：node tests/iconsheet.js [輸出資料夾，預設 /tmp/v2icons] [old：先拿掉 icons_fix.js 的新圖，出舊圖]
// 另出 fix_*.png：icons_fix.js 重畫的每一樣，舊圖／新圖並排（各 32px 與 64px）
// 格子右上角的記號：「替」＝用了通用包裹替代圖；「同N」＝跟另外 N-1 樣長得一模一樣
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/tmp/v2icons', OLD = process.argv[3] === 'old';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const sheets = await p.evaluate((OLD) => {
    if (OLD && typeof ICON_FIX !== 'undefined') for (const id in ICON_FIX) delete ICON_FIX[id];
    const CL = SHL_DATA.ITEM_CLASS || {};
    // 類別：先看 t，素材再照 ITEM_CLASS 與名字細分
    const cat = (id) => {
      const I = ITEMS[id], n = I.n, c = CL[id];
      if (I.t === 'weapon') return '兵器'; if (I.t === 'armor' || I.t === 'gear') return '甲・裝備'; if (I.t === 'valuable') return '飾品';
      if (/^fish_|魚|鱔|鯉|梭|鱗/.test(id + n) && I.t !== 'tool') return '魚・魚貨';
      if (I.t === 'food') return '吃食'; if (I.t === 'potion' || I.t === 'drug') return '藥';
      if (I.t === 'book' || I.t === 'scroll') return '書・殘卷'; if (I.t === 'fu') return '符'; if (I.t === 'quest') return '任務物'; if (I.t === 'tool') return '工具';
      if (c === 'herb' || c === 'crop' || /草|花|葉|根|苓|菇|蕈|藤|苔|芝|參|蓮|蒿|薑|菜|茸|子$/.test(n)) return '藥草・作物';
      if (c === 'ore' || /礦|鐵|銅|錫|銀|金|石|炭|砂|鹽|晶/.test(n)) return '礦石・材料';
      if (c === 'beast' || /皮|毛|肉|骨|牙|角|爪|筋|膽|腦|血|鱗|羽/.test(n)) return '皮毛・獸材';
      if (I.t === 'goods') return '貨物'; return '雜物';
    };
    const ORDERC = ['兵器', '甲・裝備', '飾品', '吃食', '藥草・作物', '藥', '礦石・材料', '皮毛・獸材', '魚・魚貨', '書・殘卷', '符', '工具', '貨物', '雜物', '任務物'];
    const ids = Object.keys(ITEMS).filter(id => id !== 'gold' || true);
    ITEMS.__fb = { n: '', ic: '__none' }; const fbu = itemIcon16('__fb').toDataURL(); delete ITEMS.__fb; ICON16.delete('__fb');
    const parcel = itemIcon16('parcel').toDataURL(), isFb = (u) => u === parcel || u === fbu, url = {}, same = {};
    for (const id of ids) { url[id] = itemIcon16(id).toDataURL(); (same[url[id]] = same[url[id]] || []).push(id); }
    const groups = {}; for (const id of ids) (groups[cat(id)] = groups[cat(id)] || []).push(id);
    const W = 156, H = 118, COLS = 8, out = [], dups = [], fb = [];
    for (const u in same) if (same[u].length > 1) dups.push(same[u].map(i => i + ' ' + ITEMS[i].n));
    for (const id of ids) if (isFb(url[id]) && id !== 'parcel') fb.push(id + ' ' + ITEMS[id].n);
    for (const k of ORDERC) {
      const L = groups[k]; if (!L) continue;
      for (let s = 0; s < L.length; s += 48) {   // 一張最多 6 列
        const part = L.slice(s, s + 48), rows = Math.ceil(part.length / COLS), [c, g] = mkc(W * COLS, H * rows + 30);
        g.fillStyle = '#16131c'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
        g.font = '700 18px sans-serif'; g.fillStyle = '#ffd84a'; g.fillText(`${k}（${L.length}）${L.length > 48 ? ' ' + (s / 48 + 1) : ''}${OLD ? '　舊圖' : ''}`, 8, 21);
        part.forEach((id, i) => {
          const x = (i % COLS) * W, y = 30 + ((i / COLS) | 0) * H, ic = itemIcon16(id);
          g.fillStyle = '#0f1a20'; g.fillRect(x + 6, y + 4, 44, 44); g.strokeStyle = '#2c4450'; g.strokeRect(x + 6.5, y + 4.5, 43, 43);
          g.drawImage(ic, x + 12, y + 10, 32, 32);
          g.fillStyle = '#0f1a20'; g.fillRect(x + 60, y + 4, 72, 72); g.drawImage(ic, x + 64, y + 8, 64, 64);
          g.font = '700 14px sans-serif'; g.fillStyle = '#fff'; g.fillText(ITEMS[id].n, x + 6, y + 94, W - 10);
          g.font = '11px monospace'; g.fillStyle = '#9ab'; g.fillText(id + (ITEMS[id].ic !== id ? ' ←' + ITEMS[id].ic : ''), x + 6, y + 110, W - 10);
          const tag = isFb(url[id]) && id !== 'parcel' ? '替' : same[url[id]].length > 1 ? '同' + same[url[id]].length : '';
          if (tag) { g.font = '700 13px sans-serif'; g.fillStyle = '#ff6a5a'; g.fillText(tag, x + 8, y + 64); }
        });
        out.push([`${String(ORDERC.indexOf(k)).padStart(2, '0')}_${k.replace(/・/g, '')}${s ? '_' + (s / 48 + 1) : ''}.png`, c.toDataURL()]);
      }
    }
    // 舊／新對照：先拿新圖，再拿掉 ICON_FIX 拿舊圖
    if (!OLD && typeof ICON_FIX !== 'undefined') {
      const fx = Object.keys(ICON_FIX).filter(id => ITEMS[id]), nw = fx.map(id => itemIcon16(id));
      for (const id of fx) delete ICON_FIX[id];
      const od = fx.map(id => itemIcon16(id)), PW = 300, PH = 96, PC = 4;
      for (let s = 0; s < fx.length; s += 32) {
        const part = fx.slice(s, s + 32), [c, g] = mkc(PW * PC, PH * Math.ceil(part.length / PC) + 30);
        g.fillStyle = '#16131c'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
        g.font = '700 18px sans-serif'; g.fillStyle = '#ffd84a'; g.fillText(`重畫的物品圖示（${fx.length}）：左舊、右新`, 8, 21);
        part.forEach((id, i) => {
          const k = s + i, x = (i % PC) * PW, y = 30 + ((i / PC) | 0) * PH;
          [[od[k], 4], [nw[k], 150]].forEach(([ic, dx]) => { g.fillStyle = '#0f1a20'; g.fillRect(x + dx, y + 2, 44, 44); g.drawImage(ic, x + dx + 6, y + 8, 32, 32); g.fillRect(x + dx + 48, y + 2, 72, 72); g.drawImage(ic, x + dx + 52, y + 6, 64, 64); });
          g.font = '700 13px sans-serif'; g.fillStyle = '#fff'; g.fillText(ITEMS[id].n + '  ' + id, x + 4, y + 90, PW - 8);
          g.fillStyle = '#ffd84a'; g.fillText('→', x + 130, y + 30);
        });
        out.push([`fix_${s / 32 + 1}.png`, c.toDataURL()]);
      }
    }
    return { out, dups, fb, n: ids.length };
  }, OLD);
  for (const [f, d] of sheets.out) fs.writeFileSync(path.join(OUT, f), Buffer.from(d.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ n: sheets.n, fallback: sheets.fb, same: sheets.dups }, null, 1));
  console.log(`${sheets.n} 樣，${sheets.out.length} 張 → ${OUT}；替代圖 ${sheets.fb.length}，同圖 ${sheets.dups.length} 組`);
  await b.close();
})();
