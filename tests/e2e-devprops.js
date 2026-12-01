/* 立體場景的擺件表 SD.PROPS 是全場景共用的一張表：同一個名字被兩個檔登記，後載入的會蓋掉先載入的（畫面悄悄畫錯、其他測試抓不到）。
 * 合併 DEV-ART3-n 時發生過兩次（mulecart、crows）。這一套只掃檔，不開瀏覽器。  用法：node tests/e2e-devprops.js */
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../js'), names = {};
fs.readdirSync(dir).filter((f) => /^stage3d_.*\.js$/.test(f)).forEach((f) => {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  for (const m of s.matchAll(/\b(?:P|PR|PROPS|SD\.PROPS)\.([a-z][A-Za-z0-9_]*)\s*=\s*\(/g)) (names[m[1]] = names[m[1]] || new Set()).add(f);
});
const dup = Object.entries(names).filter(([, v]) => v.size > 1).map(([k, v]) => k + '（' + [...v].join('、') + '）');
const n = Object.keys(names).length, ok = dup.length === 0 && n > 30;
console.log((ok ? 'PASS' : 'FAIL') + '  擺件名沒有被兩個檔重複登記（共 ' + n + ' 個名字）' + (dup.length ? '  — ' + dup.join('；') : ''));
console.log('結果：' + (ok ? 1 : 0) + '/1 PASS' + (ok ? '' : '，1 FAIL'));
process.exit(ok ? 0 : 1);
