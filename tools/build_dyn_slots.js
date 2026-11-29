#!/usr/bin/env node
/* 《山海錄》DEV-DYN：灰窯原 38 格動態空位的衍生欄位（SPEC-DYN 第 3.1 節、附錄 A）
 * 由 js/world_data.js（huiyao 分區圖、slots、z2 頁框）與 js/data.js（NODES 座標）重算，不手抄：
 *   block＝該格 Z0 座標在 huiyao 分區圖上的區塊；near＝最近的可旅行地點（不含隱藏的鴉巢、無名古塚）；
 *   h＝距離 ÷ 7.5（Z0 px／小時），進位到 0.5、至少 0.5；town＝灰窯鎮或渡陰關中較近者。
 * 只收 Z2-A1–A4（題 7 甲）；A6 的兩格不收（第 16 節第 10 條）。
 * 用法：node tools/build_dyn_slots.js          → 寫出 js/dyn_slots.js（產生檔，不要手改）
 *       node tools/build_dyn_slots.js --print  → 只印附錄 A 對照表
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'js/world_data.js'));
const WD = window.SHL_WORLD_DATA;
// data.js 依賴 window 下其他東西很少；直接載入取 NODES
require(path.join(ROOT, 'js/data.js'));
const D = window.SHL_DATA;

const W = 398, H = 280;
function unrle(s) { const out = new Uint8Array(W * H); let i = 0; s.split(',').forEach((run) => { const v = parseInt(run[0], 36), n = parseInt(run.slice(1), 36); out.fill(v, i, i + n); i += n; }); return out; }
const zone = unrle(WD.huiyao);
const BLOCK_OF = { 1: 'gd', 2: 'yj', 3: 'yk', 4: 'fz', 5: 'sj' };
const PAGES = ['Z2-A1', 'Z2-A2', 'Z2-A3', 'Z2-A4'];
const NEAR = Object.keys(D.NODES).filter((id) => !D.NODES[id].hidden);
const SPEED = 7.5; // 灰窯↔驛站 15 px＝2 小時

const out = {};
PAGES.forEach((pid) => {
  const P = WD.z2.find((z) => z.id === pid);
  const x0 = P.c[0] - 199 / P.s, y0 = P.c[1] - 140 / P.s;
  WD.slots[pid].forEach(([sid, sx, sy, types]) => {
    const X = x0 + (sx + 0.5) / P.s, Y = y0 + (sy + 0.5) / P.s;
    const z = zone[Math.floor(Y) * W + Math.floor(X)];
    const block = BLOCK_OF[z];
    if (!block) throw new Error(pid + '-' + sid + ' 不在灰窯原分區內');
    let near = null, nd = Infinity;
    NEAR.forEach((id) => { const n = D.NODES[id], d = Math.hypot(n.x - X, n.y - Y); if (d < nd) { nd = d; near = id; } });
    const h = Math.max(0.5, Math.ceil((nd / SPEED) * 2 - 1e-9) / 2);
    const dh = Math.hypot(D.NODES.huiyao.x - X, D.NODES.huiyao.y - Y), dd = Math.hypot(D.NODES.duyin.x - X, D.NODES.duyin.y - Y);
    out[pid + '-' + sid] = { block, types, near, h, town: dh <= dd ? 'huiyao' : 'duyin', x: Math.round(X * 100) / 100, y: Math.round(Y * 100) / 100, page: pid };
  });
});

const NAME = { gd: '官道帶', yj: '野徑藥林', yk: '窯礦坡', fz: '腐沼塚地', sj: '獸徑裂口' };
if (process.argv.includes('--print')) {
  const cnt = {};
  Object.keys(out).forEach((k) => { const s = out[k]; cnt[s.block] = (cnt[s.block] || 0) + 1; console.log([k, NAME[s.block], s.types.split('').sort((a, b) => 'CDAEG'.indexOf(a) - 'CDAEG'.indexOf(b)).join(''), D.NODES[s.near].name, s.h.toFixed(1), D.NODES[s.town].name].join('\t')); });
  console.log(Object.keys(out).length, JSON.stringify(cnt));
} else {
  const js = '/* 產生檔，不要手改。由 tools/build_dyn_slots.js 從 js/world_data.js（huiyao 分區圖、空位）與 js/data.js（NODES）算出。\n' +
    ' * DEV-DYN（SPEC-DYN 3.1、附錄 A）：灰窯原 Z2-A1–A4 的 38 格；block 區塊、types 可用類型（C 營地 D 地城入口 A 野壇 E 事件 G 採集）、\n' +
    ' * near 最近可旅行地點、h 從近點走過去的小時數、town 所屬鎮、x／y Z0 座標、page 所在地方頁。重跑：node tools/build_dyn_slots.js */\n' +
    'window.SHL_DYN_SLOTS = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'js/dyn_slots.js'), js);
  console.log('寫出 js/dyn_slots.js：' + Object.keys(out).length + ' 格');
}
