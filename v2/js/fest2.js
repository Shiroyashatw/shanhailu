'use strict';
/* V2-SC 全大陸的節（SPEC-V2-CAL 3.1、3.2 共通規則、7.5、7.7）。日期、分鎮的日子、休市、擺設與供桌在 fest.js（FEST_NEW、FEST_IN、FEST_DECO）；這裡是：
 *   十二神祭擴到渡陰關（關市廣場）、鎮西城（鐘鼓樓前，白虎營派衛兵上香）、村子（枯柳村、鹽井村、瘴口村的小供桌）；歲除三鎮都過（流水席、施捨、擲骰）。
 *   新正（春 1–3 日）：拜年（熟人好感 +1，每人一年一次；長輩回一個紅封）、給孩子壓歲錢（紅封）、鎮衙門口的賑米桶（一年一次；冒領是暗路）。
 *   神墜日（夏 28 日）：白天休市、不奏樂（sound.js）、在鎮上動手罪加一等（包 law.js addW）；入夜家家門口一盞白紙燈（門燈：點素燭默哀）；
 *     拜裂教最活躍（擾祭機率加大：stir2.js 的 rite、evil_cult.js 的砸壇；燈下有傳教的人）；三句閒話記進見聞錄（jianwen.js JW_TALK）。
 *   放燈夜（秋 15 日 19 時起）：河邊的放燈處買河燈、替死去的熟人放一盞（好感記在接他位子的同姓親屬身上；包 npcs.js graveAdd 記下死時的熟識）、
 *     撈河燈裡的銅錢是暗路；水面上一片漂著的燈（包 render.js lighting，畫在光影之後）。
 *   日曆提示（右上日期卡「再 3 天是…」）、勢力面板「歲時」頁（今年剩下的節、哪一天、在哪裡過；連 FEST_EXTRA 別的檔登記的一起列，畫的當下才讀）。
 *   （第 25 批：村子的神墜日、鎮西城放燈移到南門外的小河、地區的節前提示在 fest3.js）
 * 物件 1200 賑米桶、1201 門燈、1202 放燈處；物品 fs_cake 祭糕、fs_niangao 年糕、fs_hongbao 紅封、fs_candle 素燭、fs_hedeng 河燈。
 * 存檔：S.fest 加 ny { y 哪一年, bai {人: 1} 拜過年, ya {人: 1} 給過壓歲錢, zhen 領過賑米, mao 冒領過 }、fd { y, done {墳: 1}, n 放了幾盞, fish 撈過的日子 }、
 *   preach 聽過傳教的年；墳（S.npc.graves[]）多記 sid 職位、aff 死時的熟識。缺了自動補，舊存檔照讀。 */

/* ---------- 物品（節令貨，只有那天買得到） ---------- */
Object.assign(ITEMS, {
  fs_cake: { n: '祭糕', t: 'food', v: 3, w: 1, ic: 'fs_cake', sat: 25, desc: '十二神祭的供糕，米漿蒸的，上面點一個紅點。只有祭日的祭攤有。' },
  fs_niangao: { n: '年糕', t: 'food', v: 4, w: 1, ic: 'fs_niangao', sat: 35, desc: '糯米和紅糖蒸的年糕，切一塊烙熱了最好吃。只有歲除、新正買得到。' },
  fs_hongbao: { n: '紅封', t: 'goods', v: 3, w: 0, ic: 'fs_hongbao', desc: '紅紙封著兩枚銅錢。新正時給鎮上的孩子當壓歲錢。' },
  fs_candle: { n: '素燭', t: 'goods', v: 2, w: 0, ic: 'fs_candle', desc: '白蠟燭，不染色。神墜日入夜，在門燈下點一支默哀。' },
  fs_hedeng: { n: '河燈', t: 'goods', v: 2, w: 0, ic: 'fs_hedeng', desc: '紙折的蓮花燈，底下抹了蠟。放燈夜在河邊點了放下水，替死去的人照路。' }
});
Object.assign(ICONS, {
  fs_cake: [['........', '...rr...', '.owwwwo.', 'owwWWwwo', 'owWWWWwo', 'oyyyyyyo', '.oooooo.', '........'], { w: '#efe8dc', W: '#fff8ee', r: '#d8433b', y: '#c9a45a' }],
  fs_niangao: [['........', '.oooooo.', 'obbbbbbo', 'obBBbbbo', 'obbbbBbo', 'obbbbbbo', '.oooooo.', '........'], { b: '#a8542a', B: '#d98a4a' }],
  fs_hongbao: [['........', '.oooooo.', 'orrrrrro', 'oryyyyro', 'orryyrro', 'orrrrrro', 'orrrrrro', '.oooooo.'], { r: '#c8382e', y: '#f6dc6a' }],
  fs_candle: [['...y....', '..yfy...', '...o....', '..owo...', '..owo...', '..owo...', '.owwwo..', '.ooooo..'], { w: '#efe8dc', y: '#f6dc6a', f: '#f08a2e' }],
  fs_hedeng: [['...y....', '..yfy...', '...o....', '.p.p.p..', 'opPpPpo.', 'oPPPPPo.', '.ssssss.', '..ssss..'], { p: '#e9a0b8', P: '#f6d0dc', y: '#f6dc6a', f: '#f08a2e', s: '#5a8ab8' }]
});

/* ---------- 物件（1200–1219） ---------- */
Object.assign(O, { FZHEN: 1200, FDOORLAMP: 1201, FBANK: 1202 });
const fjCandleAt = () => (festTown() === 'cun' ? '村口的供桌上有，一人一支' : '神墜日入夜廣場的燈攤有賣');
const fjH = (act, t, st, off, need) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off, need: need || '' });
ODEF[O.FZHEN] = { n: '賑米桶', b: true, s: false, l: 0, t: '', mini: '#c9a45a',
  hint: () => { const n = fjNy(); return fjH('領賑米', '', n.zhen ? '今年領過了' : '', !!n.zhen && !!n.mao); }, use: () => fjZhen() };
ODEF[O.FDOORLAMP] = { n: '門燈', b: true, s: false, l: 0, t: '', mini: '#efe8dc',
  hint: () => fjH('點素燭默哀', '半個時辰', didToday('sz_mourn') ? '今晚默哀過了' : '', didToday('sz_mourn'), countItem('fs_candle') ? '' : needItem('fs_candle', fjCandleAt())), use: () => fjMourn() };
ODEF[O.FBANK] = { n: '放燈處', b: true, s: false, l: 0, t: '', mini: '#e9a0b8',
  hint: () => { const f = fjFd(); return fjH('放河燈', '一刻', f && S.t < f.s ? '入夜才放燈（19:00 起）' : '', false, f && S.t >= f.s && !countItem('fs_hedeng') ? '缺河燈・這裡就有賣' : ''); }, use: () => fjBank() };
function fjSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  // 賑米桶：大木桶裝滿米，插一支木勺，桶邊一疊麻袋
  defObj(O.FZHEN, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16);
    R(g, OUT, 2, 4, 11, 12); R(g, '#7d5231', 3, 5, 9, 10); R(g, '#a36f44', 3, 5, 3, 10); R(g, '#5a3a20', 10, 5, 2, 10);
    R(g, '#3a3a48', 2, 7, 11, 1); R(g, '#3a3a48', 2, 12, 11, 1);   // 鐵箍
    R(g, '#efe8dc', 3, 4, 9, 2); R(g, '#fff8ee', 4, 4, 4, 1);   // 米
    R(g, '#6b4424', 9, 0, 1, 5); R(g, '#a87446', 8, 0, 1, 1);   // 木勺
    R(g, OUT, 12, 10, 4, 6); R(g, '#b89a5c', 13, 11, 3, 4); R(g, '#d9c08a', 13, 11, 3, 1);   // 麻袋
  });
  // 門燈：門邊地上一盞白紙燈（神墜日只用白），竹座
  defObj(O.FDOORLAMP, 16, 16, 1, 2, (g, v, f) => {
    sh(g, 4, 14, 8); R(g, '#6b4424', 5, 13, 6, 2); R(g, '#a87446', 5, 13, 6, 1);
    R(g, OUT, 4, 4, 8, 10); R(g, '#d9d2c8', 5, 5, 6, 8); R(g, '#efe8dc', 5, 5, 2, 8); R(g, '#b9b2a8', 10, 5, 1, 8);
    R(g, f ? '#ffe08a' : '#f6c24a', 7, 8, 2, 3); R(g, '#3a3a48', 6, 3, 4, 1); R(g, '#3a3a48', 7, 2, 2, 1);
  });
  // 放燈處：岸邊一小塊木板踏台，竹籃裡疊著折好的蓮花燈
  defObj(O.FBANK, 16, 16, 1, 1, (g) => {
    sh(g, 0, 13, 16); R(g, OUT, 0, 9, 16, 5); R(g, '#7d5231', 1, 10, 14, 3); R(g, '#a36f44', 1, 10, 14, 1); for (const x of [4, 8, 12]) R(g, '#5a3a20', x, 10, 1, 3);
    R(g, OUT, 3, 4, 9, 6); R(g, '#b89a5c', 4, 5, 7, 4); R(g, '#d9c08a', 4, 5, 7, 1);   // 竹籃
    for (const x of [4, 7]) { R(g, '#e9a0b8', x, 2, 3, 3); R(g, '#f6d0dc', x + 1, 2, 1, 2); }
  });
  if (SEASON === 3) for (const id of [O.FZHEN, O.FDOORLAMP, O.FBANK]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const b0 = buildFestSprites; buildFestSprites = function () { b0(); fjSprites(); }; }   // art_town.js 換季時重畫
if (typeof GSEASON !== 'undefined' && OBJSPR[O.FTABLE]) fjSprites();
Object.assign(FEST_LIGHT, { [O.FDOORLAMP]: 2.3 });

/* ---------- 各地的擺設（fest.js FEST_DECO） ---------- */
const FJ_FD = { wild: { bank: [30, 44], box: [18, 28, 42, 60], n: 34 }, guandao: { bank: [51, 33], box: [48, 18, 62, 58], n: 70 }, zhenxi: { bank: [54, 75], box: [22, 76, 82, 78], n: 30, h: 1 } };   // 放燈處、漂燈的範圍、幾盞（渡陰關最盛）；h 橫著流的水（鎮西城南門外的小河，fest3.js）
// 神墜日入夜：這張圖鎮裡每棟房子對外的門邊一盞門燈
function fjDoorLamps() {
  const out = [];
  for (const b of BLD) {
    if ((b.map || 'wild') !== CUR_MAP) continue;
    for (const [x, y, o] of b.doors) {
      if (o && o.inner || !inTown(x, y)) continue;
      const [dx, dy] = y === b.y ? [0, -1] : y === b.y + b.h - 1 ? [0, 1] : x === b.x ? [-1, 0] : [1, 0];
      for (const s of [1, -1]) { const lx = x + dx + dy * s, ly = y + dy + dx * s; if (!OB[K(lx, ly)] && passable(lx, ly)) { out.push([lx, ly, O.FDOORLAMP]); break; } }
    }
  }
  return out;
}
const fjNight = (L) => (n) => (n ? fjDoorLamps().concat(L) : []);
const fjBankDeco = () => [[...FJ_FD[CUR_MAP].bank, O.FBANK]];
const FJ_LANT_DY = [[29, 33], [33, 33], [31, 31], [26, 35], [35, 35]].map(([x, y]) => [x, y, O.FLANTERN]);
const FJ_LANT_ZX = [[50, 33], [57, 33], [50, 37], [57, 38]].map(([x, y]) => [x, y, O.FLANTERN]);
Object.assign(FEST_DECO.huiyao, { xz: LANT.concat([[86, 20, O.FZHEN], [86, 27, O.FSTALL]]), sz: fjNight([[86, 27, O.FSTALL]]), fd: fjBankDeco });
Object.assign(FEST_DECO.duyin, { plaza: DECO.gq, ny: [[31, 33, O.FTABLE, 1], [27, 35, O.FSTALL]].concat(FJ_LANT_DY), xz: FJ_LANT_DY.concat([[13, 38, O.FZHEN], [27, 35, O.FSTALL]]),
  sz: fjNight([[27, 35, O.FSTALL]]), fd: fjBankDeco });
FEST_DECO.zhenxi = { plaza: [[54, 36, O.FTABLE, 0], [51, 35, O.FSTALL]].concat(FJ_LANT_ZX), ny: [[54, 36, O.FTABLE, 1], [51, 35, O.FSTALL]].concat(FJ_LANT_ZX),
  xz: FJ_LANT_ZX.concat([[33, 20, O.FZHEN], [51, 35, O.FSTALL]]), sz: fjNight([[51, 35, O.FSTALL]]), fd: fjBankDeco };
FEST_DECO.xibei = { plaza: [[75, 59, O.FTABLE, 2], [30, 38, O.FTABLE, 2]] };   // 枯柳村曬穀場邊、鹽井村井邊
FEST_DECO.zhangze = { plaza: [[59, 10, O.FTABLE, 2]] };   // 瘴口村井邊
// 村子的神墜日（門燈、供桌、歇市）在 fest3.js；村子沒有賑米與放燈

/* ---------- 休市：神墜日白天（06:00–18:00）不開市；新正照歲除休到春 1 日 24:00（春 2 日開市） ---------- */
FEST_CLOSED.push({ fest: 'fest_shenzhui', types: ['market', 'apoth', 'smith', 'leather', 'tea', 'board'], from: 360, to: 1080 });

/* ---------- 這天的節 ---------- */
const fjOn = (id, t) => { t = t === undefined ? S.t : t; return festsOf(t).find(f => f.F.id === id && t >= f.s && t < f.e) || null; };
const fjSzNight = () => !!fjOn('fest_shenzhui') && SHL_TIME.minOfDay(S.t) >= 1080;
const fjFd = () => festsOf(S.t).find(f => f.F.id === 'fest_fangdeng') || null;
const fjYear = () => SHL_TIME.yearOf(S.t);
function fjNy() { const st = festSt(); if (!st.ny || st.ny.y !== fjYear()) st.ny = { y: fjYear(), bai: {}, ya: {}, zhen: 0, mao: 0 }; return st.ny; }
function fjFdSt() { const st = festSt(); if (!st.fd || st.fd.y !== fjYear()) st.fd = { y: fjYear(), done: {}, n: 0, fish: -1 }; return st.fd; }

/* ---------- 新正：拜年、壓歲錢（輪盤）、賑米 ---------- */
const fjElder = (e) => { const st = S.npc && S.npc.seats[e.def], p = st && st.p; return !!(p && p.born !== undefined && ageOf(p) >= 50); };
WK_TALK.push((e) => {
  if (!fjOn('fest_xinzheng') || isHostile(e)) return [];
  const n = fjNy();
  if (isKid(e) && typeof childCare === 'function') childCare('fj_ya');   // 孩子頭上只出照顧類（child.js 在本檔之後才載入，用到時才登記）
  if (isKid(e)) return [{ act: 'fj_ya', label: '給壓歲錢', extra: n.ya[e.def] ? '今年給過了' : countItem('fs_hongbao') ? '紅封 ×1・好感 +2' : needItem('fs_hongbao', '新正的祭攤有賣'), dis: !!n.ya[e.def] || !countItem('fs_hongbao') }];
  if (!tyAdult(e)) return [];
  const known = (e.aff || 0) >= TY_REL.TIERS.known;
  return [{ act: 'fj_bai', label: '拜年', extra: n.bai[e.def] ? '今年拜過了' : known ? '好感 +1' + (fjElder(e) ? '・長輩會回紅封' : '') : `還不算熟人・好感 ${TY_REL.TIERS.known} 起`, dis: !!n.bai[e.def] || !known }];
});
Object.assign(HB, { fj_bai: ['n_dyn_fair', '拜年'], fj_ya: ['fs_hongbao', '壓歲'], fj_preach: ['n_rift', '聽講'] });
WK_ON.fj_bai = function (e) {
  const n = fjNy(); if (n.bai[e.def]) { this.line = '「年拜過啦，見外了。」'; return; }
  n.bai[e.def] = 1; e.aff = (e.aff || 0) + 1; let t = '「新年好！今年順順當當的。」';
  if (fjElder(e)) { const g = ri(3, 6); P.gold += g; t = `「好孩子，拿著。」他塞給你一個紅封（${g} 兩）。`; }
  this.line = t; log(`你給${eName(e)}拜了年。好感 +1。`, 'good'); UI.refresh();
};
WK_ON.fj_ya = function (e) {
  const n = fjNy(); if (n.ya[e.def] || !countItem('fs_hongbao')) { this.line = '……'; return; }
  takeItems('fs_hongbao', 1); n.ya[e.def] = 1; e.aff = (e.aff || 0) + 2; lightGood();
  this.line = '「謝謝！」孩子把紅封捏得緊緊的，一溜煙跑去給爹娘看。'; log(`你給了${eName(e)}一個紅封。`, 'good'); UI.refresh();
};
// 賑米：鎮衙門口的米桶，一年一次（粟 2、乾餅 2）；再排一次是冒領（看見的人照偷竊算）
function fjZhen() {
  const n = fjNy(), o = [];
  o.push([n.zhen ? '領賑米（今年領過了）' : '領賑米・粟 ×2、乾餅 ×2', () => { if (n.zhen) return log('今年的賑米領過了。'); n.zhen = 1; fjGive(); log('差役舀了一升米倒進你的布袋：「新正，鎮衙的心意。」', 'good'); UI.refresh(); }]);
  if (n.zhen) o.push([n.mao ? '再排一次（今年冒領過了）' : '換頂帽子再排一次（暗・冒領）', () => {
    if (n.mao) return log('差役已經認得你了。'); n.mao = 1; fjGive(); crime('steal', { value: 4 }); log('你壓低帽簷又排了一次。', 'crime'); UI.refresh(); }]);
  UI.choice(ODEF[O.FZHEN].n, '鎮衙在門口擺了一桶米，差役拿著名冊一個一個舀。新正三天，一人一份。', o.concat([['離開']]));
}
const fjGive = () => { addItem(ITEMS.millet ? 'millet' : 'bread', 2); addItem('bread', 2); };

/* ---------- 神墜日：門燈默哀、傳教的人、罪加一等、擾祭、見聞 ---------- */
function fjMourn() {
  if (!fjSzNight()) return log('門燈還沒點，入夜才點。');
  if (didToday('sz_mourn')) return log('今晚已經默哀過了。');
  if (!countItem('fs_candle')) return log(needLine('門燈', needItem('fs_candle', fjCandleAt())), 'bad');
  actRing(30, '默哀', () => {
    takeItems('fs_candle', 1); passTime(30, { safe: 1 }); if (S.over) return; markDid('sz_mourn'); lightGood();
    log('你在門燈下點了一支素燭，站了半個時辰。燈下的老人跟你說起神墜那天的事。', 'good'); loreAdd('c_sz_lamp', '神墜日的門燈下'); UI.refresh();
  });
}
// 傳教的人：神墜日入夜站在廣場的燈下（每個鎮一個，fsTemp：過了就收）
const FJ_PREACH = { wild: [80, 26], guandao: [29, 36], zhenxi: [52, 44] };
for (const m in FJ_PREACH) DEF['fj_preach_' + m] = { id: 'fj_preach_' + m, n: '披紅布條的人', role: '拜裂教', job: 'drifter', temper: 'quiet', lvl: 4, per: 3, map: m === 'wild' ? undefined : m,
  look: { head: 'hood', hair: '#333', skin: 2, body: 'robe', cloth: '#5a1c1c', trim: '#b8392f' }, pos: FJ_PREACH[m], sched: [[0, ...FJ_PREACH[m], 0]],
  lines: ['「神沒有死，祂們掉下去了。掉到淵底下。」', '「今晚家家點燈，是怕。點給誰看？」', '「淵下的門開著。」'] };
function fjPreachSync() {
  const id = 'fj_preach_' + CUR_MAP, want = !!DEF[id] && mapId() === CUR_MAP && fjSzNight();
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.fjTemp && (!want || e.def !== id)) S.ents.splice(i, 1); }
  if (want && !S.ents.some(e => e.def === id)) { const m = mkNpc(DEF[id]); m.fjTemp = 1; placeNear(m, ...DEF[id].pos); S.ents.push(m); }
}
{ const FS0 = festSync; festSync = function () { FS0(); if (S && P) fjPreachSync(); }; }
WK_TALK.push((e) => (/^fj_preach_/.test(e.def) ? [{ act: 'fj_preach', label: '聽他講', extra: festSt().preach === fjYear() ? '今年聽過了' : '半個時辰・拜裂教的門路（暗）', dis: festSt().preach === fjYear() }] : []));
WK_ON.fj_preach = function () {
  if (festSt().preach === fjYear()) { this.line = '「你聽過了。去黑崖，巫祝會等你。」'; return; }
  passTime(30, { safe: 1 }); festSt().preach = fjYear();
  const c = cS(); if (c.inc < CULT.INC) c.inc++;
  if (c.inc >= CULT.INC) evS().known.cult = 1;
  this.line = '「腐骨沼最南的黑崖底下，有人添炭。去上三炷香，淵下的那位就記得你。」';
  log('你在燈影裡聽那人講了半個時辰。他說的「淵下的門」在腐骨沼最南的黑崖（算你在祭窟上過一炷香）。', 'crime'); UI.refresh();
};
// 在鎮上動刀兵：罪加一等（通緝值加倍）
const FJ_VIOLENT = ['assault', 'hurt_officer', 'kill_innocent', 'kill_officer', 'rob'];
{ const A0 = addW; addW = function (cid, victim, dw) {
  if (S && fjOn('fest_shenzhui') && FJ_VIOLENT.includes(cid) && townHere()) { dw = (dw === undefined ? chargeDW(cid, victim) : dw) * 2; log('神墜日在鎮上動刀兵，罪加一等。', 'crime'); }
  return A0(cid, victim, dw);
}; }
// 拜裂教這天最活躍：灰窯窯神廟外的擾祭（stir2.js）、祭窟的砸壇（evil_cult.js）機率加大
const fjSzDay = () => !!S && festsOf(S.t).some(f => f.F.id === 'fest_shenzhui');   // 清晨擲骰時看的是當天
{ const p0 = STIR.rite.p; STIR.rite.p = function () { return fjSzDay() && jeAuto() ? 0.6 : p0.call(this); }; }
{ const p0 = CULT.RAID.p; Object.defineProperty(CULT.RAID, 'p', { get: () => (fjSzDay() ? 0.6 : p0) }); }
// 見聞錄：神墜日才聽得到的三條（鎮民的閒話兩條、門燈下一條）
Object.assign(SHL_LORE.CODEX, {
  c_sz_crack: { cat: '天裂', title: '神墜那一天', text: '老人說，天裂那天先是一道紅口子從東邊撕到西邊，十二神就從口子裡掉下來。神墜的時候沒有聲音，是後來才轟的一下，像整座山翻了個身。所以每年這天不奏樂、不動刀兵：怕吵著還沒落地的。' },
  c_sz_rain: { cat: '異象', title: '七天血雨', text: '神墜之後，河水紅了七天，接著下了七天的血雨，雨停了就入秋。那一年的莊稼全爛在地裡，活下來的人靠挖草根過冬。放燈夜放的燈，起頭是給那一年餓死的人放的。' },
  c_sz_lamp: { cat: '人物', title: '門燈', text: '神墜日入夜家家門口點一盞白紙燈，不點紅的。燈下的老人說，那天晚上天是黑的，什麼都看不見，有人點了一盞燈放在門口，走散的家人才找得回來。後來就成了規矩：一家一盞，點到天亮。' }
});
JW_TALK.push(['十二神是這一天掉下來的', 'c_sz_crack', '神墜日的閒話'], ['老人說神墜的時候沒有聲音', 'c_sz_crack', '神墜日的閒話'], ['天裂那一年，河水紅了七天', 'c_sz_rain', '神墜日的閒話']);

/* ---------- 放燈夜：放燈處（買河燈、替熟人放燈、撈銅錢）、漂著的燈 ---------- */
// 墳多記死時的熟識與職位：放燈時找得到熟人，好感記在接他位子的同姓親屬身上
{ const G0 = graveAdd; graveAdd = function (id, p, cause) { const g = G0(id, p, cause), e = seatEnt(id); g.sid = id; g.aff = Math.round((e && e.aff) || 0); return g; }; }
const fjKin = (g) => (g.sid && tyHeld(g.sid) && DEF[g.sid].n !== g.n && surOf(DEF[g.sid].n) === surOf(g.n) ? g.sid : null);
const fjDead = () => ((S.npc && S.npc.graves) || []).filter(g => (g.aff || 0) >= TY_REL.TIERS.known);
function fjBank() {
  const f = fjFd(); if (!f) return log('平常日子，河邊沒人放燈。');
  if (S.t < f.s) return log('放燈要等入夜（19:00 起）。籃子裡的燈還沒點。');
  const st = fjFdSt(), dy = CUR_MAP === 'guandao', price = dy ? 2 : 3, o = [];
  o.push([`買河燈・${price} 兩${dy ? '（寄魂鋪的老婦擺的攤）' : ''}`, () => { if (P.gold < price) return log('銀兩不足。', 'bad'); P.gold -= price; addItem('fs_hedeng', 1); log('你買了一盞河燈。'); UI.refresh(); }]);
  const lamp = countItem('fs_hedeng') ? '' : '（缺河燈）';
  for (const g of fjDead()) {
    if (st.done[g.id]) { o.push([`替${g.n}放燈（今年放過了）`, () => log('今年已經替他放過了。')]); continue; }
    const kin = fjKin(g);
    o.push([`替${g.n}放一盞${lamp}${kin ? `・他的親屬${DEF[kin].n}好感 +1` : '・鎮上沒有他的親屬'}`, () => {
      if (!countItem('fs_hedeng')) return log(needLine('放燈', '缺河燈・這裡就有賣'), 'bad');
      takeItems('fs_hedeng', 1); passTime(15, { safe: 1 }); st.done[g.id] = 1; st.n++; lightGood();
      if (kin) tyAddFam(kin, 1);
      log(`你點了河燈，替${g.n}放下水。燈打了個轉，往下游漂去。` + (kin ? `${DEF[kin].n}遠遠看見了，朝你點了點頭。` : ''), 'good'); UI.refresh();
    }]);
  }
  o.push([`放一盞給無名的亡人${lamp}`, () => {
    if (!countItem('fs_hedeng')) return log(needLine('放燈', '缺河燈・這裡就有賣'), 'bad');
    takeItems('fs_hedeng', 1); passTime(15, { safe: 1 }); st.n++; lightGood(); log('你把河燈放下水。不知道給誰，就給沒人放燈的那些。', 'good'); UI.refresh();
  }]);
  o.push([st.fish === day() ? '撈燈裡的銅錢（今晚撈過了）' : '撈燈裡壓著的銅錢（暗）', () => {
    if (st.fish === day()) return log('再撈就要被人看見了。');
    st.fish = day(); const g = ri(3, 8); P.gold += g; crime('holy', { value: g }); log(`你蹲在下游的蘆葦邊，把卡住的河燈撈起來，摸出 ${g} 兩銅錢。`, 'crime'); UI.refresh();
  }]);
  UI.choice(ODEF[O.FBANK].n, dy ? '渡陰關的人放燈放得最盛：關外沒回來的太多了。寄魂鋪的老婦在岸邊擺了一攤河燈。' : '岸邊擠滿了放燈的人，水面上一片燈火往下游漂。', o.concat([['離開']]));
}
// 漂著的燈：放燈夜 19 時起，畫在光影之後（夜裡也亮）；每盞沿水往下游慢慢漂，漂出水面就不畫
let FJ_WATER = null;
function fjFloat(now) {
  const C = FJ_FD[CUR_MAP], f = C && mapId() === CUR_MAP && fjFd(); if (!f || S.t < f.s || S.t >= f.e) return;
  if (!FJ_WATER || FJ_WATER.m !== CUR_MAP) { const L = []; for (let y = C.box[1]; y <= C.box[3]; y++) for (let x = C.box[0]; x <= C.box[2]; x++) if (GR[K(x, y)] === G.WATER) L.push([x, y]); FJ_WATER = { m: CUR_MAP, L }; }
  const W = FJ_WATER.L; if (!W.length) return;
  const n = C.n + Math.min(30, ((S.fest && S.fest.fd && S.fest.fd.n) || 0) * 3);
  vg.globalCompositeOperation = 'lighter';
  const pts = [];
  for (let i = 0; i < n; i++) {
    const [bx, by] = W[(i * 7919) % W.length], sp = 5000 + (i % 7) * 900, ph = ((now / sp + i * .37) % 1);
    const sw = Math.sin(now / 2600 + i), wx = bx * 16 + 8 + (C.h ? (ph - .5) * 44 : sw * 3), wy = by * 16 + 8 + (C.h ? sw * 2 : (ph - .5) * 28);
    if (GR[K(Math.floor(wx / 16), Math.floor(wy / 16))] !== G.WATER) continue;
    const sx = Math.round(wx - camx), sy = Math.round(wy - camy); if (sx < -12 || sy < -12 || sx > VW + 12 || sy > VH + 12) continue;
    const al = Math.min(1, Math.min(ph, 1 - ph) * 6) * (.8 + Math.sin(now / 300 + i * 2) * .2);
    const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 11); gr.addColorStop(0, `rgba(255,180,80,${.35 * al})`); gr.addColorStop(1, 'rgba(255,180,80,0)'); vg.fillStyle = gr; vg.fillRect(sx - 11, sy - 11, 22, 22);
    pts.push([sx, sy, al, i]);
  }
  vg.globalCompositeOperation = 'source-over';
  for (const [sx, sy, al, i] of pts) {
    vg.globalAlpha = al;
    R(vg, '#5a3a48', sx - 3, sy + 1, 7, 1); R(vg, '#e9a0b8', sx - 3, sy - 1, 7, 2); R(vg, '#f6d0dc', sx - 2, sy - 2, 2, 1); R(vg, '#f6d0dc', sx + 1, sy - 2, 2, 1);   // 蓮花瓣
    R(vg, '#ffe08a', sx, sy - 4, 1, 3); R(vg, 'rgba(255,224,138,.35)', sx - 1, sy + 3, 3, 1); R(vg, 'rgba(255,224,138,.2)', sx, sy + 5, 1, 2 + ((now / 400 + i) & 1));   // 燭火、水裡的倒影
  }
  vg.globalAlpha = 1;
}
{ const L0 = lighting; lighting = function (now, pp) { L0(now, pp); if (S) fjFloat(now); }; }

/* ---------- 日曆：今年的節（三鎮與各地的、FEST_EXTRA 登記的）、節前三天的提示、「歲時」頁 ---------- */
const FJ_WHERE = { fest_12: '三鎮的廣場、村口的小供桌', rit_kiln: '灰窯鎮', rit_shanshen: '野徑岔口', rit_guanqian: '渡陰關',
  fest_newyear: '三鎮', fest_xinzheng: '三鎮（賑米在鎮衙門口）', fest_shenzhui: '全大陸', fest_fangdeng: '三鎮的河邊（渡陰關最盛）' };
// 一年的節：[{ id, n, where, at: [季, 日], days, night }]；同名的十二神祭四場分開列
function fjCal() {
  const T = SHL_DATA.TIME, seen = new Set(), out = [];
  for (const F of Object.values(FEST_IN).flat()) {
    if (seen.has(F.id)) continue; seen.add(F.id);
    out.push({ id: F.id, n: festName(F), where: FJ_WHERE[F.id.startsWith('fest_12_') ? 'fest_12' : F.id] || '', at: [F.season, F.dayOfSeason], days: Math.max(1, Math.ceil((F.startMin + F.durationH * 60) / 1440)), night: F.startMin >= 1020 });
  }
  for (const E of FEST_EXTRA) if (!seen.has(E.id)) { seen.add(E.id); out.push(E); }
  return out.sort((a, b) => a.at[0] * T.SEASON_DAYS + a.at[1] - b.at[0] * T.SEASON_DAYS - b.at[1]);
}
const fjDoy = (E) => E.at[0] * SHL_DATA.TIME.SEASON_DAYS + E.at[1];   // 一年的第幾日（1 起）
const fjToday = () => SHL_TIME.seasonOf(S.t) * SHL_DATA.TIME.SEASON_DAYS + SHL_TIME.dayOfSeason(S.t);
// 再過 1–3 天開始的節（最近的那一個）
function fjSoon() {
  const d = fjToday(), Y = SHL_DATA.TIME.YEAR_DAYS;
  let best = null;
  for (const E of fjCal()) { if (E.local) continue; let k = fjDoy(E) - d; if (k <= 0) k += Y; if (k >= 1 && k <= 3 && (!best || k < best.k)) best = { E, k }; }
  return best;
}
{ const FL0 = festLabel; festLabel = function () { const s = fjSoon(); return FL0() + (s ? `<b class="fest soon"${tipAt('fest')}>・${s.k === 1 ? '明天' : `再 ${s.k} 天`}是${esc(s.E.n)}</b>` : ''); }; }
// 勢力面板（J）「歲時」頁：插在「門派」前面
{ const i = FAC_TABS.indexOf('門派'); FAC_TABS.splice(i < 0 ? FAC_TABS.length : i, 0, '歲時'); }
function fjPageHTML() {
  const d = fjToday(), S0 = SHL_DATA.SEASONS, rows = fjCal();
  const tr = rows.map(E => { const k = fjDoy(E) - d, on = k <= 0 && k + (E.days || 1) > 0, ny0 = E.id === 'fest_xinzheng' && !fjYear();   // 元年不過新正
    const tag = ny0 ? '元年不過' : on ? '正在過' : k > 0 ? `還有 ${k} 天` : '今年已過';
    return `<tr class="${on && !ny0 ? 'on' : k > 0 && !ny0 ? '' : 'past'}"><td>${S0[E.at[0]]}・第 ${E.at[1]} 日${(E.days || 1) > 1 ? `起 ${E.days} 天` : ''}${E.night ? '・入夜' : ''}</td><td><b>${esc(E.n)}</b></td><td>${esc(E.where || '')}</td><td>${tag}</td></tr>`; }).join('');
  return `<p class="note">一年的節（第 ${fjYear() + 1} 年）。節前三天右上的日期旁會提醒（各地的節要人在那一帶才聽得到）；節慶當天去場子上看供桌、祭攤，各地的店照節早收或休市。說明（H）「歲時」頁有每個節能做的事。</p>`
    + `<table class="fjcal"><tr><th>日子</th><th>節</th><th>在哪裡過</th><th></th></tr>${tr}</table>`;
}
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .fjcal { width: 100%; border-collapse: collapse; font: 14px var(--f-ui); } .fac .fjcal th { text-align: left; color: var(--muted); font-weight: 400; padding: 4px 8px; border-bottom: 1px solid var(--line); }
.fac .fjcal td { padding: 5px 8px; border-bottom: 1px solid var(--line); } .fac .fjcal td:not(:nth-child(3)) { white-space: nowrap; } .fac .fjcal tr.on td { color: var(--accent); } .fac .fjcal tr.past td { color: var(--muted); } .fac .fjcal td b { font: 700 15px var(--f-story); }
#c-date .fest.soon { color: #e6c84a; }
</style>`);
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'cal' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, me = FAC_TABS.indexOf('歲時');
  if (tab === 'cal') PANEL.pg = me;
  PANEL.render = function () { return this.pg !== me ? r0.call(this) : { title: '勢力', cls: 'wide fac', body: facTabsHTML(this.pg) + fjPageHTML() }; };
  renderPanel();
}; }

/* ---------- 右邊「眼下」的節慶說明（stip.js） ---------- */
const FJ_WHAT = { fest_xinzheng: '新正。跟熟人拜年（好感 +1）、給孩子壓歲錢（紅封）；鎮衙門口領一次賑米。', fest_shenzhui: '神墜日。白天休市、不奏樂；在鎮上動手罪加一等。入夜門燈下點素燭默哀；拜裂教的人在燈下傳教。',
  fest_fangdeng: '放燈夜。入夜到河邊的放燈處買河燈、替死去的熟人放一盞。', fest_newyear: '歲除。入夜廣場擺流水席：年夜飯、守歲、施捨，守歲的人擲骰。', rit_shanshen: '山神祭。野徑岔口擺了供桌，可以上供、報山。',
  rit_guanqian: '關前祭。關市廣場的供桌收軍牌，夜裡可以守夜。' };
const festWhat = (f) => FJ_WHAT[f.F.id] || `節慶。${STR.where[festTown()] || '廣場'}擺了供桌，可以上供${festTown() === 'cun' ? '' : '、幫忙；有祭攤'}。`;

/* ---------- 說明（H）「歲時」頁 ---------- */
HELP_GROUP[1].splice(HELP_GROUP[1].indexOf('行會與節慶') + 1, 0, '歲時');
HELP_LEAD['歲時'] = '一年的節：哪天、在哪裡過、能做什麼；按 J 的「歲時」頁看今年還剩哪些。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['歲時', kv([['日曆', '節前三天右上日期旁會寫「再 3 天是…」（各地的節要人在那一帶）。按 J 打開勢力面板的「歲時」頁，列出今年剩下的節、哪一天、在哪裡過'],
    ['十二神祭', '每季第 15 日。灰窯在水井廣場、渡陰關在關市廣場、鎮西城在鐘鼓樓前（白虎營派衛兵上香），村子（枯柳村、鹽井村、瘴口村）只有一張小供桌。上供要線香；鎮上可以協助祭禮；祭攤賣祭糕。人都擠著看熱鬧，供品也有人順手摸走'],
    ['窯神祭、山神祭、關前祭', '灰窯冬 5 日、野徑岔口秋 8 日、渡陰關秋 22 日傍晚'],
    ['歲除', '冬第 30 日傍晚起，三鎮都過。廣場的流水席：年夜飯（暖身）、守歲、施捨，守歲的人擲骰小賭。店從傍晚休市到春 1 日'],
    ['新正', '春第 1–3 日（元年不過）。店休到春 1 日，春 2 日開市。跟熟人（好感 15 起）拜年好感 +1，每人一年一次，長輩會回紅封；祭攤賣紅封，給孩子當壓歲錢；鎮衙門口的賑米桶一年領一次'],
    ['神墜日', '夏第 28 日，十二神墜落的那一天，全大陸靜默。白天店都不開（村裡的攤子也歇）、不奏樂；在鎮上動手罪加一等（通緝加倍）。入夜家家門口點白紙燈（村子也點），在門燈下點素燭默哀（鎮上廣場的燈攤入夜才擺；村子在村口供桌拿）。拜裂教這天最活躍：擾祭多、燈下有人傳教。這天的閒話能記進見聞錄'],
    ['放燈夜', '秋第 15 日 19 時起（十二神祭・秋的晚上）。到河邊的放燈處買河燈：灰窯在鎮西的河邊、渡陰關在關外石橋北的河岸（寄魂鋪擺攤，最便宜）、鎮西城在南門外的小河邊。替死去的熟人放一盞，好感記在接他位子的同姓親屬身上'],
    ['溪口村', '新手村不過節']])]);
  return p;
}; }
