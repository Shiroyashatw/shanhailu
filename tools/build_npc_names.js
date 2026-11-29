#!/usr/bin/env node
/* 《山海錄》DEV-NPC：名庫產生檔（SPEC-NPC 第 4 節；LOC-NPC v0.2 的 6 個 CSV）
 * 從 docs/loc/loc-npc-naming-v0.2-*.csv 與 names-final-v0.1.csv 轉出 js/npc_names.js（產生檔，不要手改）：
 *   SUR 姓庫 188、GIVEN[氣味][m|f|n] 名庫 727、NICK[特徵] 綽號詞 85（28 個標籤）、
 *   BAN_FULL 禁組合與避免組合（不雅諧音、現實人物同名與近音、藍圖設計代號、names-final 人物新名）、
 *   BAN_EQ 名或全名不得等於的稱謂詞、BAN_IN 名不得含的遊戲名詞。
 * 用法：node tools/build_npc_names.js
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), LOC = path.join(ROOT, 'docs/loc');
// CSV：UTF-8 with BOM；欄內有引號才含逗號（只有備註欄會），簡單切即可
function csv(name) {
  const txt = fs.readFileSync(path.join(LOC, name), 'utf8').replace(/^﻿/, '');
  return txt.split(/\r?\n/).filter((l) => l.trim()).slice(1).map((l) => {
    const out = []; let cur = '', q = false;
    for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur); return out;
  });
}
const SMELL = { 獵戶: 'hunter', 藥童: 'herb', 礦工: 'miner', 逃兵: 'soldier', 行商: 'trader', 流民: 'drifter' };
const PRES = { 男向: 'm', 女向: 'f', 中性: 'n' };

const SUR = csv('loc-npc-naming-v0.2-surnames.csv').map((r) => r[1]);
const GIVEN = {};
Object.values(SMELL).forEach((s) => (GIVEN[s] = { m: [], f: [], n: [] }));
csv('loc-npc-naming-v0.2-given-names.csv').forEach((r) => GIVEN[SMELL[r[3]]][PRES[r[4]]].push(r[1]));
const NICK = {};
csv('loc-npc-naming-v0.2-titles.csv').filter((r) => r[0] === '綽號詞').forEach((r) => (NICK[r[1]] = NICK[r[1]] || []).push(r[2]));

const ban = csv('loc-npc-naming-v0.2-banned.csv');
const BAN_FULL = new Set(ban.filter((r) => /禁組合|避免組合/.test(r[3])).map((r) => r[2]));
// 藍圖設計代號（職位表第 2 欄，括號開頭的是說明不是人名）與 names-final 的人物新名：生成的全名不得撞上
csv('loc-npc-naming-v0.2-job-titles.csv').forEach((r) => { if (r[1] && !/^[（(]/.test(r[1])) BAN_FULL.add(r[1]); });
csv('names-final-v0.1.csv').filter((r) => r[0] === '人物名').forEach((r) => { BAN_FULL.add(r[1]); BAN_FULL.add(r[2]); });
const BAN_EQ = ban.filter((r) => r[0] === '稱謂詞').map((r) => r[2]);
const BAN_IN = ban.filter((r) => /^遊戲名詞/.test(r[0])).map((r) => r[2]);

const nG = Object.values(GIVEN).reduce((a, g) => a + g.m.length + g.f.length + g.n.length, 0);
const nN = Object.values(NICK).reduce((a, w) => a + w.length, 0);
console.assert(SUR.length === 188 && nG === 727 && Object.keys(NICK).length === 28 && nN === 85, '名庫數量與 LOC v0.2 不符', SUR.length, nG, nN);

const body = { SUR, GIVEN, NICK, BAN_FULL: [...BAN_FULL].sort(), BAN_EQ, BAN_IN };
const out = '/* 產生檔，不要手改。由 tools/build_npc_names.js 從 docs/loc/loc-npc-naming-v0.2-*.csv、names-final-v0.1.csv 轉出。\n'
  + ' * DEV-NPC（SPEC-NPC 第 4 節）：姓 ' + SUR.length + '、名 ' + nG + '、綽號詞 ' + nN + '（' + Object.keys(NICK).length + ' 個特徵）、禁全名 ' + BAN_FULL.size + '。 */\n'
  + "'use strict';\nwindow.SHL_NPC_NAMES = " + JSON.stringify(body) + ';\n';
fs.writeFileSync(path.join(ROOT, 'js/npc_names.js'), out);
console.log('js/npc_names.js：姓 ' + SUR.length + '、名 ' + nG + '、綽號詞 ' + nN + '、禁全名 ' + BAN_FULL.size + '、稱謂詞 ' + BAN_EQ.length + '、遊戲名詞 ' + BAN_IN.length);
