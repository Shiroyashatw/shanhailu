#!/usr/bin/env node
/* num-shl-steal-decay D 表：消退 k 對其他用到通緝的路徑的副作用（只觀察）
 * 用法：SHL_DECAY=k node sideeff.js [種子=1129] [天數=60]   （SHL_DECAY 不設＝main 公式）
 * 情境（都在第 1 天正午、灰窯城內犯案，之後把人放到某個野外節點「躲著」，每天補滿飽食／生命／寒意，只讓時間過去）：
 *   guards3：殺光一班守衛＝連續 3 次 law.js killed() 的守衛分支（act('kill_innocent', {victim:['guard'], seen, detected})→ 罪名 kill_officer 王法 +40、重罪、擴散軍規 ×0.5）
 *   guards1：只殺 1 名守衛
 *   steal1 ：偷竊被發現後認罪（addW steal +6）
 *   smuggle：走私被查到（addW smuggle，q_excess 0 → +12）
 * 躲的地方：out＝野徑岔口 chakou（jurAt＝none，main 公式算「離開管轄」）；in＝驛站 yizhan（jurAt＝wang，main 公式「留在管轄內」減半）。
 * 記錄：每天 08:00 的王法 W、檔位、felony；軍規 W；第幾天降到 ≤2 檔（店家不再因通緝拒進）、≤1、0、felony 清除。
 */
'use strict';
const L = require('./lib');
const SEED = +(process.argv[2] || 1129), DAYS = +(process.argv[3] || 60);
const KTAG = L.DECAY === null ? 'main' : String(L.DECAY);
const SC = {
  guards3: (LAW) => { for (let i = 0; i < 3; i++) LAW.act('kill_innocent', { victim: ['guard'], seen: true, jur: 'wang', loc: 'huiyao', detected: true }); },
  guards1: (LAW) => LAW.act('kill_innocent', { victim: ['guard'], seen: true, jur: 'wang', loc: 'huiyao', detected: true }),
  steal1: (LAW) => LAW.addW('wang', 'steal', {}),
  smuggle: (LAW) => LAW.addW('wang', 'smuggle', { q_excess: 0 }),
};
const out = [];
Object.keys(SC).forEach((sc) => ['out', 'in'].forEach((where) => {
  const { W, G } = L.fresh(SEED), S = G.state, K = G._k, LAW = W.SHL_LAW;
  G._debug.calmWx(true);
  S.t = Math.floor(S.t / 1440) * 1440 + 720; S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null;
  SC[sc](LAW);
  const node = where === 'out' ? 'chakou' : 'yizhan';
  S.loc = node; S.scene = W.SHL_DATA.NODES[node].kind === 'town' ? 'town' : 'wild'; S.event = null; S.combat = null;
  const r = { decay: KTAG, scenario: sc, where, node, w0: S.wanted.wang ? S.wanted.wang.w : 0, tier0: S.wanted.wang ? S.wanted.wang.tier : 0, maxTier: 0, dayLe2: null, dayLe1: null, day0: null, dayFelonyOff: null, junMax: 0, trace: [] };
  for (let d = 1; d <= DAYS; d++) {
    K.passTime(24, {}); S.event = null; S.combat = null; S.dead = null; S.food = 100; S.fat = 0; S.hp = G.maxHp(); S.cold = 0; S.loc = node; S.scene = W.SHL_DATA.NODES[node].kind === 'town' ? 'town' : 'wild';
    const w = S.wanted.wang || { w: 0, tier: 0, felony: false }, j = S.wanted.jun || { w: 0 };
    r.maxTier = Math.max(r.maxTier, w.tier); r.junMax = Math.max(r.junMax, j.w);
    if (r.dayLe2 === null && w.tier <= 2) r.dayLe2 = d;
    if (r.dayLe1 === null && w.tier <= 1) r.dayLe1 = d;
    if (r.day0 === null && w.tier === 0) r.day0 = d;
    if (r.dayFelonyOff === null && !w.felony) r.dayFelonyOff = d;
    if (d <= 30 || d % 10 === 0) r.trace.push(d + ':' + w.w + '/' + w.tier + (w.felony ? 'F' : '') + '/j' + j.w);
  }
  r.trace = r.trace.join(' ');
  out.push(r);
}));
L.csv('sideeff_k' + KTAG + '.csv', out);
console.log(JSON.stringify(out.map((r) => { const x = Object.assign({}, r); delete x.trace; return x; })));
