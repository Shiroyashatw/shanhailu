'use strict';
/* 第 33 批 SF 蠱巢（蠱母堂總壇）：瘴澤毒沼巨蟾骨架底下的洞，洞口一圈掛滿陶罐的枯樹。
 * 裡頭像腸子一樣彎：洞口室、中間的黏液室、西邊繭室（收蟲婆）、東邊罐室（賣蠱婆）、北邊養蟲室、毒案室，最裡頭隔著一層肉膜是母池，蠱母在池邊的簾子後頭。
 * 全是女人，說話輕聲細氣。牆是活的（sflDark 前畫一層兩格的蠕動）。
 * 談：收蟾酥、毒藤；賣蠱毒油、引蟲香、解瘴丹、解瘴方（解瘴方帶去懸壺社，兩邊討好）；學煉蠱毒油；種蠱（生命上限 +25，三天餵一次，不餵就反噬）；兩件活。
 * 打：蟲群（弱而多、帶毒）、蠱婆（遠處下蠱）；首領是母池裡的東西。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  gc_oil: { n: '蠱毒油', t: 'tool', v: 26, w: 1, ic: 'gc_oil', verb: '塗刃', desc: '蠱婆熬的黑油，抹在主手兵刃上：接下來 6 次命中都讓敵人中毒（5 息）。' },
  gc_xiang: { n: '引蟲香', t: 'tool', v: 24, w: 0, ic: 'gc_xiang', verb: '點香', desc: '紫黑的粗香，點上之後身上一股蟲腥味。4 小時內野獸聞了也不理你（已經撲過來的不算）。' },
  gc_dan: { n: '解瘴丹', t: 'potion', v: 20, w: 0, ic: 'gc_dan', verb: '服下', desc: '墨綠的丹丸裹著黃蠟。服下 12 小時內瘴氣不累積，已經累積的也化掉。' },
  gc_fang: { n: '解瘴方', t: 'goods', v: 60, w: 0, ic: 'gc_fang', desc: '一張摺起來的黃紙，蓋著蠱母堂的紫印，寫著解瘴丹的方子。懸壺社的人一直想要。' },
  gc_jar: { n: '封口的蠱罐', t: 'quest', v: 0, w: 1, ic: 'gc_jar', desc: '巴掌大的陶罐，油紙封口。罐子裡沙沙地響。煉藥婆要你埋到瘴口村口的骷髏木牌底下。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  gc_swarm: { name: '蠱蟲群', g: '蟲', lv: 25, hp: 20, dmg: [3, 6], spd: 14, armor: 0, beast: true, pat: ['poison', 'atk', 'poison'], skin: [0, 0], meat: [0, 0] },
  gc_crone: { name: '蠱婆', g: '婆', lv: 35, hp: 44, dmg: [5, 8], spd: 9, armor: 1, pat: ['chant', 'poison', 'atk', 'guard'], spell: { name: '下蠱', dmg: [12, 16] }, silver: [6, 12] },
  gc_thing: { name: '母池之物', g: '母', lv: 50, hp: 170, dmg: [10, 14], heavy: [24, 30], spd: 7, armor: 4, beast: true, boss: true, pat: ['poison', 'charge', 'atk', 'bleed'], skin: [0, 0], meat: [0, 0] }
});
Object.assign(FOE_SPR, { gc_swarm: { zz: 'gc_swarm' }, gc_thing: { zz: 'gc_thing' }, gc_crone: { head: 'bun', hair: '#2a1a2a', skin: 1, body: 'dress', cloth: '#5a2e5e', trim: '#d8c050' } });
Object.assign(THREAT, { gc_crone: ['「好孩子，別亂動。」', '「蟲兒們餓了。」', '「蠱母說，留下來。」'] });
// 封口的蠱罐：小陶罐，油紙封口，紫繩
ICON_FIX.gc_jar = ['................', '................', '.....vvvvvv.....', '....vqWWWWqv....', '.....qqqqqq.....', '.....nbbbbn.....', '....nbBBBBbn....', '...nbBBBBBBbn...', '...nbBBBBBBbn...', '...nbBpvvpBbn...', '...nbBBBBBBbn...', '....nbBBBBbn....', '.....nnnnnn.....', '................', '................', '................'];

/* ---------- 人：蠱母（簾後只有影子與一隻手）、門口的蠱婆、收蟲婆、賣蠱婆、小蠱女、煉藥婆 ---------- */
const GC_SAY = {
  mother: ['孩子，靠近一點。我看不清你。', '蟲不害人。人才害人。', '我的孩子們，都在池子裡。', '先喝口茶。不喝也行，孩子。',
    '三月養蟲，九月封罈。錯一個月，蟲就不認人。', '懸壺社的藥救人，我的蟲也救人。收的不一樣罷了。', '你身上的味道，我記住了。'],
  door: ['伸手。一滴就好，怕什麼？', '生人進洞，先讓引路蠱認認你。', '你走路這麼重，是怕池裡的聽不見嗎？', '茶是給你的，喝不喝隨你。我可沒下東西。',
    '桑嬤又跟你哭窮了？她那罈子裡全是銀子。', '生人進洞像蟑螂，到處亂摸。', '蟬兒，蟲罐子蓋好。跟你說幾遍了？'],
  buyer: ['唉喲，蟾酥十二兩，我這老骨頭只出得起這個。', '毒藤七兩一份。再多，蠱母要罵我。', '瘴口村的人不賣給我們。你賣，你心好。', '唉，腿又疼了。毒沼的濕氣鑽到骨頭裡。',
    '好東西要趁新鮮。放三天，蟲都不吃。', '阿蘿那張嘴，早晚毒死她自己。', '唉喲，解毒散八兩，賣你我還虧呢。'],
  seller: ['慢慢挑，不急。三月的油最毒，九月的香最濃。', '引蟲香點一炷，野獸當你是自己人。', '解瘴丹二十兩。懸壺社的人做不出來呢。', '蠱毒油三十兩，抹一回咬六口。',
    '苗婆的酒，我替她賣。錢嘛，三七分。', '喝口茶再走？今天的是蜜漬的。', '這罈別碰，是正月封的，還沒醒呢。', '苗婆的百蟲釀十八兩，解毒，就是喝了發冷。'],
  girl: ['我的蟲吃蟾酥。你帶來，我給你錢。', '別踩到牠們。地上那條是我的。', '蠱母說我養得好。阿蘿姊說還不行。', '這罐是綠的，那罐是黑的。綠的比較乖。', '（她把蟲罐抱在懷裡，往後縮了一步。）'],
  brew: ['毒藤兩份、蟾酥一份，熬到起泡……嗝。', '妹子，這罈別聞。聞了要睡三天。', '懸壺社？呵。他們連瘴艾都認不全。', '百蟲釀要埋足一年。急什麼。',
    '青姑拿我的酒去賣，三七分，她七。', '我跟蠱母是同一年進洞的。那年……我說到哪了？', '喝一口？解毒的。冷是冷了點。']
};
// 熟了以後：蠱母說眼睛、阿蘿的毒舌變成提點、桑嬤少壓價、青姑說真話、苗婆漏底
const GC_WARM = {
  mother: ['我的眼睛，一年比一年不中用了。別跟阿蘿說。', '你常來。池裡的孩子們都認得你的腳步了。', '我走了以後，這池子給誰呢？'],
  door: ['熟客不用伸手了。你身上的味兒，蟲認得。', '聽好，青姑賣的九月罈，別買。蟲還沒熟。', '蠱母眼睛不好了，你看出來了吧？別說出去。'],
  buyer: ['你常來，蟾酥我多給你一兩。別讓阿蘿知道。', '瘴口村掛艾的那個老婆子，是我親姊姊。', '唉，三十年了。她還在村口掛艾嗎？'],
  seller: ['跟你說實話，這罐解瘴丹是上月的。等新的。', '我想過，哪天到外頭開個藥鋪，正正經經的。', '阿蘿說我笑得假。你說呢？'],
  girl: ['你要看我的蟲嗎？牠叫小青，會繞手指。', '阿蘿姊兇，可是她半夜會來看我的罐子。'],
  brew: ['妹子我跟你說，蠱母看不見了。真的。我醉了。', '阿蘿想要那個位子。就蠱母裝不知道。', '我年輕時也想過出去。後來就醉了，醉到現在。']
};
const GC_LOOK = {
  mother: { zz: 'gc_shadow' },
  door: { head: 'bun', hair: '#8a8a8a', skin: 1, body: 'dress', cloth: '#5a2e5e', trim: '#d8c050', hand: 'lantern' },
  buyer: { head: 'braid', hair: '#2a1a2a', skin: 2, body: 'dress', cloth: '#4a2a3e', trim: '#8a8a3a', hand: 'basket' },
  seller: { head: 'long', hair: '#1a1018', skin: 1, body: 'robe', cloth: '#6a3a6a', trim: '#d8c050' },
  girl: { head: 'twin', hair: '#2a1a2a', skin: 1, body: 'dress', cloth: '#8a5a8e', trim: '#9ad070' },
  brew: { head: 'kerchief', hair: '#6a6a6a', skin: 2, body: 'apron', cloth: '#3e2a3a', pants: '#2a1a2a', hand: 'ladle' }
};
LW_REG.guchao = { c: ['#5a2e5e', '#4a2a3e', '#6a3a6a', '#3e2a3a', '#8a5a8e'], p: ['#2a1a2a', '#3a2a34'], y: ['#d8c050', '#5a2e5e'], h: [], b: [] };
const GC_NPCS = [
  { id: 'gc_mother', n: '蠱母・藍鳳', role: '蠱母堂堂主', job: 'priest', temper: 'proud', lvl: 9, look: GC_LOOK.mother, pos: [21, 3], sched: [[0, 21, 3, 0]], lines: GC_SAY.mother, warm: GC_WARM.mother, gone: '簾子後頭的影子一晃，不見了。母池的水翻了起來。', lookAsIs: 1 },
  { id: 'gc_door', n: '蠱婆・阿蘿', role: '守洞口的蠱婆', job: 'herb', temper: 'alert', lvl: 5, look: GC_LOOK.door, pos: [30, 34], sched: [[0, 30, 34, 1]], lines: GC_SAY.door, warm: GC_WARM.door, foe: 'gc_crone' },
  { id: 'gc_buyer', n: '蠱婆・桑嬤', role: '收蟲的蠱婆', job: 'herb', temper: 'stingy', lvl: 5, look: GC_LOOK.buyer, pos: [11, 27], shop: 'gc_buy', sched: [[0, 11, 27, 1], [17, 29, 33, 0], [19, 11, 27, 1]], lines: GC_SAY.buyer, warm: GC_WARM.buyer, foe: 'gc_crone' },
  { id: 'gc_seller', n: '蠱婆・青姑', role: '賣蠱的蠱婆', job: 'trader', temper: 'frank', lvl: 5, look: GC_LOOK.seller, pos: [45, 27], shop: 'gc_sell', sched: [[0, 45, 27, 1], [17, 31, 33, 0], [19, 45, 27, 1]], lines: GC_SAY.seller, warm: GC_WARM.seller, foe: 'gc_crone' },
  { id: 'gc_girl', n: '小蠱女・蟬兒', role: '養蟲的蠱女', job: 'herb', temper: 'timid', lvl: 3, look: GC_LOOK.girl, pos: [11, 12], jobs: ['toad'], sched: [[0, 11, 12, 2], [20, 28, 23, 3], [23, 11, 12, 2]], lines: GC_SAY.girl, warm: GC_WARM.girl, foe: 'gc_crone' },
  { id: 'gc_brew', n: '蠱婆・苗婆', role: '煉藥的蠱婆', job: 'herb', temper: 'alert', lvl: 6, look: GC_LOOK.brew, pos: [45, 12], jobs: ['plant'], sched: [[0, 45, 12, 1], [12, 44, 26, 0], [14, 45, 12, 1]], lines: GC_SAY.brew, warm: GC_WARM.brew, foe: 'gc_crone' }
];
for (const d of GC_NPCS) { DEF[d.id] = Object.assign({ map: 'guchao', sfl: 'guchao', brave: 1, fence: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.herb; }
const GCC2 = { plant: 50, out: 80, days: 3, hp: 25, bite: 6, teach: 25, ward: 12 * 60, xiang: 240, oilHits: 6, oilBeats: 5, fangRep: 3, fangPay: 40, feed: ['chan_su', 'vine_du'] };

/* ---------- 店：收蟲婆、賣蠱婆 ---------- */
SHOPS.gc_buy = { n: '收蟲的蠱婆', buys: [], only: ['chan_su', 'vine_du', 'leech_gland', 'zhang_ai'], prices: { chan_su: 12, vine_du: 7, leech_gland: 8, zhang_ai: 5 }, stock: [['antidote', 3, 8]] };
SHOPS.gc_sell = { n: '賣蠱的蠱婆', buys: [], stock: [['gc_oil', 3, 30], ['gc_xiang', 3, 26], ['gc_dan', 4, 20], ['gc_fang', 1, 120]], sflNeed: { gc_xiang: 1, gc_fang: 1 } };
SHOP_CASH.gc_buy = 140; SHOP_CASH.gc_sell = 60;
ZZ_LOCAL_SHOPS.push('gc_buy');   // 蟾酥、瘴艾只有瘴澤一帶收（map_zhangze.js 留的口子）

/* ---------- 勢力卡與見聞 ---------- */
facOpen('gumu', { col: '#b48ab8', emblem: SFL_EMB.gumu,
  perks: [[SFLC.regular, 'ui_coin', '熟客', '進洞不用吸引路蠱；肉膜讓你過、見得到蠱母；賣蠱婆肯賣引蟲香、解瘴方；煉藥婆教你煉蠱毒油。']],
  how: [['ui_coin', '在蠱巢買賣'], ['ui_quest', '辦活 +2']] });
SHL_LORE.CODEX.c_sfl_gc = { cat: '地理', title: '蠱巢', text: '瘴澤毒沼巨蟾骨架底下的洞，洞口一圈掛滿陶罐的枯樹。蠱母堂的總壇：裡頭全是女人，養蠱、賣毒，也替人種蠱。洞壁是活的，最裡頭有一池墨綠的水，蠱母坐在池邊的簾子後頭，沒有人見過她的臉。' };

/* ---------- 種蠱 ---------- */
const gcGu = () => !!(S && S.sfl && S.sfl.guchao && S.sfl.guchao.gu);
const gcGuLate = () => gcGu() && S.t - S.sfl.guchao.gu.fed > GCC2.days * 1440;
{ const AS0 = affixSum; affixSum = function (k) { const v = AS0(k); return k === 'hp' && gcGu() ? v + GCC2.hp : v; }; }
SFL_TICKS.push(() => {   // 反噬：過了三天沒餵，每小時咬一口（不會咬死）
  if (!gcGuLate() || S.t % 60) return;
  const n = Math.min(GCC2.bite, P.hp - 1); if (n <= 0) return;
  P.hp -= n; UI.float(P.x, P.y, '-' + n, '#c79bff'); log('身體裡的蠱翻了個身——牠餓了。回蠱巢找蠱母餵牠。', 'bad');
});
{ const CT0 = campTags; campTags = function () {
  let t = CT0(); if (!S) return t;
  if (gcGu()) { const left = Math.ceil((S.sfl.guchao.gu.fed + GCC2.days * 1440 - S.t) / 1440); t += `<span class="tag" style="color:${left > 0 ? '#c79bff' : '#ff6a6a'}"${tipAt('sflgu')}>${left > 0 ? '蠱・' + left + '天' : '蠱反噬'}</span>`; }
  if (P.sflXiang > S.t) t += `<span class="tag" style="color:#b48ab8"${tipAt('sflxiang')}>引蟲香</span>`;
  return t;
}; }
TIPS.sflgu = () => ({ t: '身上的蠱', what: `蠱母堂種的蠱：生命上限 +${GCC2.hp}。`, now: gcGuLate() ? '餓了，每小時咬你一口。' : `還有 ${tDur(S.sfl.guchao.gu.fed + GCC2.days * 1440 - S.t)} 要餵。`, fix: `回蠱巢找蠱母餵（蟾酥或毒藤 1）；取出來 ${GCC2.out} 兩。` });
TIPS.sflxiang = () => ({ t: '引蟲香', what: '身上一股蟲腥味：野獸聞了不理你（已經撲過來的不算）。', now: `還有 ${tDur(P.sflXiang - S.t)}。`, fix: '' });

/* ---------- 三樣東西的用法：蠱毒油、引蟲香、解瘴丹 ---------- */
{ const TU0 = toolUse; toolUse = function (idx) {
  const it = P.inv[idx], id = it && it.id;
  if (id === 'gc_oil') {
    if (!P.eq.main) { log('手上沒有兵器，毒油沒地方抹。'); return true; }
    P.oil = { w: P.eq.main, n: GCC2.oilHits, gc: 1 }; removeItem(idx, 1); log(`你把蠱毒油抹上${ITEMS[P.eq.main].n}，接下來 ${GCC2.oilHits} 次命中都帶蠱毒。`, 'good'); UI.float(P.x, P.y, '淬蠱', '#c79bff');
    passTime(2, { w: actW('item') }); return true;
  }
  if (id === 'gc_xiang') { P.sflXiang = S.t + GCC2.xiang; removeItem(idx, 1); log('你點上引蟲香，一股蟲腥味沾滿全身。4 小時內野獸不理你。', 'good'); passTime(2, { w: actW('item') }); return true; }
  if (id === 'gc_dan') { const z = mzSt(); z.ward = S.t + GCC2.ward; z.p = 0; removeItem(idx, 1); log('解瘴丹化開，苦裡帶甜。12 小時內瘴氣不累積。', 'good'); passTime(2, { w: actW('item') }); return true; }
  return TU0(idx);
}; }
{ const OH0 = oilHit; oilHit = function (e) {
  if (!(P.oil && P.oil.gc) || !oilOn() || e.dead || e.hp <= 0) return OH0(e);
  e.poison = Math.max(e.poison || 0, GCC2.oilBeats); log(`${eName(e)}中了蠱毒。`, 'good'); UI.float(e.x, e.y, '蠱毒', '#c79bff');
  if (--P.oil.n <= 0) { P.oil = null; log('刃上的蠱毒油用完了。'); }
}; }
{ const N0 = notices; notices = function (e) { return P.sflXiang > S.t && e.k === 'mon' && FOE[e.mon] && FOE[e.mon].beast && !e.sflOf ? false : N0(e); }; }
// 解瘴方：懸壺社的人（白朮、各地藥鋪）想要
const gcFangTo = (e) => e && e.k === 'npc' && !sflOf(e) && DEF[e.def] && (e.def === GUILD.xuanhu.who || ['hy_apoth', 'dy_apoth'].includes(DEF[e.def].shop) || /懸壺|藥鋪/.test(DEF[e.def].role || ''));
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || !countItem('gc_fang') || !gcFangTo(e)) return o;
  o.splice(Math.max(0, o.length - 1), 0, { act: 'gc_fang', label: '拿出解瘴方', extra: `懸壺社聲望 +${GCC2.fangRep}・${GCC2.fangPay} 兩` }); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !gcFangTo(e)) return;
  HEAD.on.gc_fang = function () {
    if (!countItem('gc_fang')) return; takeItems('gc_fang', 1); const g = gd('xuanhu'); g.rep = r2(g.rep + GCC2.fangRep); P.gold += GCC2.fangPay;
    log(`解瘴方交給了懸壺社：社裡的聲望 +${GCC2.fangRep}、${GCC2.fangPay} 兩。`, 'good'); UI.refresh();
    this.line = '「蠱母堂的方子？」他翻來覆去看了三遍：「瘴口村的人有救了。」';
  };
}; }

/* ---------- 登記進三巢的框架 ---------- */
const GC_OUT = [15, 65];   // 洞口前一格（瘴澤）
SFL.guchao = {
  n: '蠱巢', fac: 'gumu', map: 'guchao', out: ['zhangze', GC_OUT[0], GC_OUT[1]], inside: [27, 37], lore: 'c_sfl_gc',
  t: {
    near: '巨蟾骨架底下有一個洞，四周的枯樹綁滿了陶罐，沙沙地響。這是蠱母堂的地盤。',
    war: '洞裡的沙沙聲停了。整個洞都在等你。', razed: '洞口的陶罐全碎了，洞裡不再沙沙響。',
    enter: '洞壁是軟的，一呼一吸。一股甜腥味。', inWar: '四面八方響起沙沙聲。', inRazed: '蠱巢死了。洞壁不再動。', leave: '你鑽出洞口，毒沼的瘴氣反倒像是新鮮的。',
    raze: '母池裡的東西沉了下去，再也沒有浮起來。蠱巢端掉了。', noLearn: '案上擺著陶缽與藥杵。你不會煉，先找煉藥婆學。'
  },
  rule: {
    text: (tr) => tr >= 1 ? '守洞口的蠱婆朝你點點頭，讓開了路。' : '洞口坐著一個蠱婆：「生人進洞，先讓引路蠱認認你。」\n（手腕點一滴引路蠱：中毒 3 息。熟客免。）',
    shut: (tr) => tr === 0 && P.hp <= 12 ? '你太虛了，一滴引路蠱就能要你的命。' : '',
    label: (tr) => tr >= 1 ? '進洞' : '伸出手腕',
    pay(tr) { if (tr === 0) { P.poison = Math.max(P.poison || 0, 3); P.poisonBy = '引路蠱'; log('手腕上一涼，一條細蟲鑽了進去。你中毒了（3 息）。', 'bad'); } return true; }
  },
  war: [['gc_swarm', 28, 23], ['gc_swarm', 25, 22], ['gc_swarm', 11, 25], ['gc_swarm', 45, 25], ['gc_swarm', 11, 10], ['gc_swarm', 13, 12], ['gc_thing', 30, 12, 1]],
  jobs: {
    toad: { n: '刮蟾酥', kind: 'bring', need: ['chan_su', 3], pay: 24, rep: 2, how: '去瘴澤刮三份蟾酥', tier: 0,
      give: '「瘴蟾背上那層白漿，刮三份來。」', wait: '「三份。我的蟲等著吃。」', paid: '「謝謝你。」她把蟾酥一點一點餵進罐子裡。' },
    plant: { n: '埋蠱罐', kind: 'plant', item: 'gc_jar', at: ['zhangze', 54, 18], pay: 45, rep: 3, deed: 'sfl_dirty', how: '埋到瘴口村口的骷髏木牌下', tier: 0,
      give: '「這罐子，埋在瘴口村口那塊骷髏木牌底下。別打開。」', wait: '「罐子還在你身上。」', paid: '「好孩子。」她笑了，眼睛彎彎的。',
      done: '你在骷髏木牌底下挖了個坑，把蠱罐埋了進去。罐子裡的沙沙聲停了。',
      after() { const g = gd('xuanhu'); g.rep = r2(Math.max(0, g.rep - 1)); log('瘴口村這幾天有人病倒了。懸壺社那邊記了一筆（聲望 −1）。', 'bad'); } }
  },
  acts: ['gc_plant', 'gc_feed', 'gc_out', 'gc_teach', 'gc_ask'],
  opts(e, s, tr) {
    const o = [], id = e.def;
    if (id === 'gc_mother') {
      o.push({ act: 'gc_ask', label: '問蠱', extra: '蠱母的話' });
      if (!s.gu) o.push({ act: 'gc_plant', label: '種蠱', extra: tr < 1 ? '熟客才種' : `${GCC2.plant} 兩・生命上限 +${GCC2.hp}・${GCC2.days} 天餵一次`, dis: tr < 1, cls: 'crime' });
      else { o.push({ act: 'gc_feed', label: '餵蠱', extra: countItem('chan_su') || countItem('vine_du') ? '蟾酥或毒藤 1' : '要蟾酥或毒藤', dis: !(countItem('chan_su') || countItem('vine_du')) }); o.push({ act: 'gc_out', label: '把蠱取出來', extra: `${GCC2.out} 兩・不再是自己人` }); }
    }
    if (id === 'gc_brew') o.push({ act: 'gc_teach', label: '學煉蠱毒油', extra: s.learn ? '學過了' : tr < 1 ? '熟客才教' : `${GCC2.teach} 兩`, dis: !!s.learn || tr < 1 });
    return o;
  },
  act(e, a, s) {
    if (a === 'gc_ask') return pick(['「蟲在你身上，就跟你一條命。你好，牠就好。」', '「別讓牠餓著。餓了的蟲，會自己找東西吃。」', '「懸壺社說我們害人。他們的藥，救過幾個瘴口村的人？」']);
    if (a === 'gc_plant') {
      if (s.gu) return '「你身上已經有一隻了。」';
      if (P.gold < GCC2.plant) return `「${GCC2.plant} 兩。蟲不白給。」`;
      P.gold -= GCC2.plant; s.gu = { fed: S.t, d: day() }; s.join = 1; facRep('gumu', 3, '種蠱'); UI.refresh();
      log(`蠱母替你種了一隻蠱：生命上限 +${GCC2.hp}。${GCC2.days} 天內要回來餵一次（蟾酥或毒藤），不然牠會咬你。`, 'crime');
      return '簾子後頭伸出一隻蒼白的手，按在你的手背上。有東西順著血管爬了進去。「好了，孩子。」';
    }
    if (a === 'gc_feed') {
      const f = GCC2.feed.find(i => countItem(i)); if (!f) return '「拿蟾酥或毒藤來。」';
      takeItems(f, 1); s.gu.fed = S.t; UI.refresh(); log(`餵了蠱（${ITEMS[f].n} 1）：${GCC2.days} 天內不會咬你。`, 'good');
      return '你把手伸進簾子裡。手背上一陣溫熱，牠吃飽了。';
    }
    if (a === 'gc_out') {
      if (P.gold < GCC2.out) return `「取出來要 ${GCC2.out} 兩。」`;
      P.gold -= GCC2.out; s.gu = null; s.join = 0; UI.refresh(); log(`蠱取出來了：生命上限 −${GCC2.hp}。你不再是蠱巢的自己人。`, 'sys');
      return '「捨不得啊。」一條細蟲從你手背上爬出來，鑽回簾子後頭。';
    }
    if (a === 'gc_teach') {
      if (s.learn) return '「學過了。」';
      if (P.gold < GCC2.teach) return `「${GCC2.teach} 兩。」`;
      P.gold -= GCC2.teach; s.learn = 1; UI.refresh(); log('學會了煉蠱毒油：在毒案上做（毒藤 2、蟾酥 1）。', 'good');
      return '「毒藤兩份、蟾酥一份，熬到起泡，再晾一夜。」';
    }
  },
  member: () => gcGu(),
  open: () => gcOpen(),
  raze(e) {
    const g = gd('xuanhu'); g.rep = r2(g.rep + 2); log('懸壺社聽說蠱巢被端了（聲望 +2）。', 'good'); facRep('dawn', 2, '端了蠱巢');
    const s = sflSt('guchao'); if (s.gu) { s.gu = null; s.join = 0; log('你身上的蠱一陣抽搐，死了。', 'bad'); }
    if (e) { e.inv.push({ id: 'gc_fang', n: 1 }, { id: 'gc_dan', n: 2 }); e.gold += 40; }
  },
  dark: { amb: 70, tint: [10, 4, 12], glow: 'rgba(170,230,140,.15)' },
  fx(now, x0, y0, x1, y1) {   // 牆是活的：南面一棱一棱的肉兩格起伏
    const f = ((now / 420) | 0) % 2;
    for (let y = Math.max(y0, 0); y <= Math.min(y1, 45); y++) for (let x = Math.max(x0, 0); x <= Math.min(x1, 59); x++) {
      const k = K(x, y); if (OB[k] !== O.GC_WALL || !SEEN[k] || y >= MH - 1 || OB[k + MW] === O.GC_WALL) continue;
      const sx = x * 16 - camx, sy = y * 16 - camy, o = (h2(x, y, 2290) * 4) | 0;
      R(vg, f ? 'rgba(160,90,140,.22)' : 'rgba(30,10,30,.22)', sx, sy + 3 + o, 16, 3); R(vg, f ? 'rgba(30,10,30,.2)' : 'rgba(160,90,140,.2)', sx, sy + 9 + o, 16, 2);
    }
  }
};
SFL_RX.gc_oil = { lair: 'guchao', n: '煉蠱毒油', need: [['vine_du', 2], ['chan_su', 1]], out: ['gc_oil', 1], mins: 90, note: '毒藤兩份、蟾酥一份，熬到起泡。' };
// 埋蠱罐：走到骷髏木牌旁就埋
SFL_TICKS.push(() => {
  const s = S.sfl && S.sfl.guchao, j = s && s.job; if (!j || j.k !== 'plant' || j.ok || P._away) return;
  const J = SFL.guchao.jobs.plant; if (mapId() !== J.at[0] || mdist(P, { x: J.at[1], y: J.at[2] }) > 1 || !countItem(J.item)) return;
  takeItems(J.item, 1); j.ok = 1; log(J.done, 'crime'); UI.refresh();
});

/* ---------- 圖 ---------- */
function gcOpen() { if (CUR_MAP !== 'guchao') return; for (const x of [27, 28]) if (OB[K(x, 16)] === O.GC_INNER) mapSet(K(x, 16), 0); }
function buildGuchao() {
  const FL = G.GC_FLESH, SM = G.GC_SLIME;
  sflBlank(O.GC_WALL, FL);
  sflBlob(28, 34, 5, 3.5, FL, 2401); sflRect(26, 36, 29, 37, FL);   // 洞口室
  sflDig([[28, 31], [26, 28], [27, 25]], FL, 2);
  sflBlob(28, 23, 6.5, 3.5, FL, 2402);   // 中間的黏液室
  sflDig([[23, 23], [19, 25], [15, 26]], FL, 2); sflBlob(11, 26, 6, 4.5, FL, 2403);   // 繭室
  sflDig([[33, 23], [37, 25], [41, 26]], FL, 2); sflBlob(45, 26, 6, 4.5, FL, 2404);   // 罐室
  sflDig([[11, 21], [8, 17], [11, 15]], FL, 2); sflBlob(11, 11, 6, 4.5, SM, 2405);   // 養蟲室
  sflDig([[45, 21], [48, 17], [45, 15]], FL, 2); sflBlob(45, 11, 6, 4.5, FL, 2406);   // 毒案室
  sflDig([[27, 20], [27, 13]], FL, 2); sflBlob(28, 8, 8.5, 5, FL, 2407); sflRect(19, 5, 24, 6, FL); sflRect(21, 2, 22, 3, FL);   // 母池、簾後
  for (let y = 18; y <= 27; y++) for (let x = 20; x <= 36; x++) if (!OB[K(x, y)] && vnoise(x / 3, y / 3, 2408) > .55) GR[K(x, y)] = SM;   // 黏液
  for (let y = 5; y <= 12; y++) for (let x = 25; x <= 35; x++) { const d = ((x - 30.5) / 4.2) ** 2 + ((y - 8) / 2.6) ** 2; if (d <= 1 && !OB[K(x, y)]) { GR[K(x, y)] = G.GC_POOL; OB[K(x, y)] = O.GC_POOLB; } }
  // 洞口、肉膜、簾子
  sflWide(27, 38, O.GC_EXIT, 2); sflPut(27, 16, O.GC_INNER); sflPut(28, 16, O.GC_INNER); sflWide(21, 4, O.GC_CURTAIN, 2);
  sflPut(25, 35, O.GC_BANNER); sflPut(31, 32, O.GC_LAMP); sflPut(24, 31, O.GC_LAMP);
  sflPut(22, 21, O.GC_LAMP); sflPut(34, 25, O.GC_LAMP);
  for (const [x, y, v] of [[6, 24, 0], [7, 29, 1], [15, 23, 1], [5, 27, 0], [16, 29, 0]]) if (!OB[K(x, y)]) sflPut(x, y, O.GC_COCOON, v); sflPut(9, 23, O.GC_LAMP);
  for (const [x, y, v] of [[41, 23, 0], [42, 23, 1], [49, 24, 0], [50, 27, 1], [48, 29, 0], [44, 30, 1]]) if (!OB[K(x, y)]) sflPut(x, y, O.GC_JAR, v); sflPut(46, 23, O.GC_LAMP);
  for (const [x, y, v] of [[7, 9, 0], [14, 8, 1], [16, 12, 0], [6, 14, 1]]) if (!OB[K(x, y)]) sflPut(x, y, O.GC_COCOON, v); sflPut(10, 8, O.GC_LAMP);
  sflWide(44, 9, O.GC_BENCH, 2); sflPut(41, 10, O.GC_JAR, 0); sflPut(49, 10, O.GC_JAR, 1); sflPut(48, 13, O.GC_LAMP);
  sflPut(24, 7, O.GC_LAMP); sflPut(35, 11, O.GC_LAMP); sflPut(19, 9, O.GC_BANNER);
  sflPut(36, 7, O.CHEST); CONT_INIT[K(36, 7)] = { items: [{ id: 'gc_dan', n: 2 }, { id: 'vine_du', n: 3 }, { id: 'gold', n: 25 }], lock: 2, z: -1 };
  if (S && S.sfl && S.sfl.guchao && (S.sfl.guchao.war || sflTier('guchao') >= 1)) for (const x of [27, 28]) OB[K(x, 16)] = 0;
  sflLights();
}
MAPS.guchao = { name: '蠱巢', build: buildGuchao, key: () => 'guchao', ground: gcGround,
  spec: ['gc_oil', 'gc_xiang', 'gc_dan', 'gc_fang'],
  init() { for (const d of GC_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['gc_buy', 'gc_sell']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.GC_EXIT], { use() { sflLeave('guchao'); }, hint() { return { how: '走上去', act: '出洞', t: '回毒沼', st: '', off: false }; } });
Object.assign(ODEF[O.GC_INNER], {
  use() { if (sflSt('guchao').war || sflTier('guchao') >= 1) { gcOpen(); return log('肉膜慢慢張開一道口子，讓你過去。', 'sys'); } UI.info('肉膜', '一層溫熱的肉膜堵住了通道，你一碰，它就縮緊。\n（熟客才讓過：在這裡買賣、辦活。）'); },
  hint() { const ok = S && S.sfl && S.sfl.guchao && (S.sfl.guchao.war || sflTier('guchao') >= 1); return sflHint('穿過肉膜', ok ? '' : '熟客才讓過', '往母池', !ok); }
});
Object.assign(ODEF[O.GC_CURTAIN], {
  use() { const e = S.ents.find(x => x.def === 'gc_mother' && !x.dead); if (e) UI.interact(e); else UI.info('簾子', '簾子後頭空了。'); },
  hint() { return sflHint(S.ents.some(x => x.def === 'gc_mother' && !x.dead) ? '跟蠱母說話' : '看', '', '簾後'); }
});
Object.assign(ODEF[O.GC_BENCH], { use() { sflBench('guchao', '毒案'); }, hint() { return sflHint('煉毒', S.sfl && S.sfl.guchao && S.sfl.guchao.learn ? '' : '還沒學'); } });
Object.assign(ODEF[O.GC_HOLE], {
  use() { sflDoor('guchao'); },
  hint() { const s = S && S.sfl && S.sfl.guchao; return sflHint(s && s.razed ? '進去看看' : s && s.war ? '闖進去' : '進洞', s && s.razed ? '端掉了' : s && s.war ? '翻臉了' : '蠱母堂的洞・生人要吸引路蠱', '蠱巢'); }
});
for (const o of [O.GC_JARTREE, O.GC_COCOON, O.GC_JAR, O.GC_LAMP, O.GC_BANNER]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });
// 母池是一大片景（沒有自己的圖）：不給撞，跟牆一樣
Object.assign(HB, { gc_plant: ['gc_dan', '種蠱'], gc_feed: ['chan_su', '餵蠱'], gc_out: ['a_retreat', '取蠱'], gc_teach: ['gc_oil', '學手藝'], gc_ask: ['ui_rumor', '問蠱'], gc_fang: ['gc_fang', '解瘴方'], sflj_toad: ['chan_su', '刮蟾酥'], sflj_plant: ['gc_jar', '埋蠱罐'] });

/* ---------- 外面：毒沼巨蟾骨架底下的洞口、一圈掛罐的枯樹（map_yangzhai.js 包的瘴澤 build 叫這裡） ---------- */
function sflZhangzeGc() {
  const [x, y] = GC_OUT; OB[K(x - 1, y - 1)] = O.GC_HOLE; OB[K(x, y - 1)] = O.WIDE;
  for (const [dx, dy, v] of [[-4, -2, 0], [3, -2, 1], [-3, 0, 1], [-2, -3, 0], [2, -3, 1], [4, -1, 0]]) { const k = K(x + dx, y + dy); if (!OB[k] && passable(x + dx, y + dy)) { OB[k] = O.GC_JARTREE; OVAR[k] = v; } }
  const k = K(x + 2, y); if (!OB[k]) { OB[k] = O.SIGN; SIGNS[k] = '一根枯枝上釘著一塊陶片，刻著一隻陶罐、罐口爬出一條蜈蚣。\n「蠱母堂。生人進洞，先吸引路蠱。」'; }
}
MAPS.zhangze.marks.push(['蠱巢', GC_OUT[0], GC_OUT[1] + 1]);
