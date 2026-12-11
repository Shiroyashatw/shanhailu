'use strict';
/* 第 34 批 TG 黑水盟總壇內部（室內圖 hstan）：黑水渡北邊石島上那扇沒招牌的大門，從此打得開。
 * 裡頭：前廳（茶桌、知客）→ 屏門 → 一圈濕木棧道圍著墨綠的內池，池心泊著渡主崔一諾的船屋（跳板有柵欄）；
 * 西邊賬房（一整面算盤牆、賬架）、東邊貨倉（鐵門，一箱箱封箱）、北邊水榭（管鬼市的在這裡）。暗、濕、有條理；金燈只點在要緊處。
 * 門的規矩（看黑水聲望與盟裡的身分，evil_hs.js）：生人只到前廳；熟客（黑水聲望 ≥ 5）過屏門；入了盟的進貨倉；水客以上才上跳板見渡主。
 * 談：總賬（各處鬼市現在收什麼、收多少）、對賬（一天一回）、學黑水暗賬（賣給收贓的多一成）、管鬼市的賣假路引／暗格行囊／黑水茶；
 *     押貨的給「走水」：兩隻封箱，坐渡船送到別的渡口，到岸有水上盤查；渡主給大活：四隻封箱，辦成了給一諾牌（黑水的渡船不收你船資）。
 * 打：這裡不能端。在總壇動手＝黑水除名記仇，而且整個黑水渡都追你：每天在黑水渡、瘴澤渡都會撞上黑水的殺手，鬼市的牙郎不再跟你做買賣。
 * 存檔 S.hst = { tally 哪天對過賬, ledger 學了暗賬, run 手上的走水 {k, to, n, ok, fail}, big 大活辦過, war 在總壇動過手, hunt 哪天派過殺手 }；交情照 S.sfl.hstan。 */
const HST = { reg: 5, rank: 1, tally: [120, 12, 1], teach: 40, ledger: 1.1, insp: 0.35, bag: 0.4, bribe: 15, run: { n: 2, pay: 60, rep: 3 }, big: { n: 4, pay: 200, rep: 6 }, hunt: 2 };
const hstS = () => { const d = { tally: -1, ledger: 0, run: null, big: 0, war: 0, hunt: -1 }; if (!S.hst) S.hst = d; for (const k in d) if (S.hst[k] === undefined) S.hst[k] = d[k]; return S.hst; };
const hstRank = () => (hsIn() ? evS().rank : -1);
const HST_OUT = [88, 20];

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  hst_crate: { n: '封箱', t: 'quest', v: 0, w: 3, ic: 'hst_crate', desc: '黑水的木箱，箱口一道水紋封條。裡頭是茶、鹽、藥材之類的私貨，不拆、不問。過盤查會被扣。' },
  hst_pass: { n: '假路引', t: 'goods', v: 40, w: 0, ic: 'hst_pass', desc: '印是真印，名字是假的。碰上水上盤查，遞上去就放行（用掉）。' },
  hst_bag: { n: '暗格行囊', t: 'goods', v: 70, w: 1, ic: 'hst_bag', desc: '黑布包袱，底下縫了一層夾層。帶在身上，水上盤查翻到封箱的機會少六成。' },
  hst_tea: { n: '黑水茶', t: 'food', v: 6, w: 0, ic: 'hst_tea', sat: 4, fat: -8, desc: '黑得照得見人的茶。苦，喝下去人就醒了。疲累 −8。' },
  hst_token: { n: '一諾牌', t: 'goods', v: 0, w: 0, ic: 'hst_token', desc: '渡主親手給的黑木牌，水紋中間一點白。黑水的渡船見了牌不收船資。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  hst_thug: { name: '黑水打手', g: '打', lv: 30, hp: 70, dmg: [8, 12], heavy: [16, 22], spd: 12, armor: 2, pat: ['atk', 'charge', 'atk', 'guard'], silver: [8, 16] },
  hst_hook: { name: '鉤手', g: '鉤', lv: 34, hp: 64, dmg: [9, 13], spd: 13, armor: 1, pat: ['atk', 'bleed', 'atk', 'atk'], silver: [10, 18] }
});
const HST_BLACK = { hat: '#141418', cloth: '#18181c', pants: '#18181c' };
Object.assign(FOE_SPR, {
  hst_thug: Object.assign({ head: 'kerchief', hair: '#111', skin: 3, body: 'tunic', build: 'stout', hand: 'club' }, HST_BLACK),
  hst_hook: Object.assign({ head: 'douli', hair: '#111', skin: 2, body: 'suoyi', hand: 'rod', build: 'thin' }, HST_BLACK)
});
Object.assign(THREAT, { hst_thug: ['「在總壇動手？你活膩了。」', '「沉江的石頭，給你備好了。」'], hst_hook: ['「鉤住了就別想走。」', '「水底下涼快。」'] });

/* ---------- 人：渡主、大賬房、押貨的、管鬼市的、知客、船工；兩個打手 ---------- */
const HST_LOOK = {
  lord: { head: 'hat', hat: '#18181c', hair: '#2a2a2a', skin: 1, body: 'robe', cloth: '#1e2a24', trim: '#e8c45a', hand: 'fan', build: 'thin', beardStyle: 'short' },
  acct: { head: 'futou', hat: '#141418', hair: '#555', skin: 0, body: 'robe', cloth: '#2a2a30', trim: '#b88a3a', hand: 'abacus', wrinkle: 1 },
  ya: Object.assign({ head: 'band', hair: '#222', skin: 3, body: 'vest', build: 'stout', back: 'pole' }, HST_BLACK),
  gui: { head: 'hood', hat: '#1e2a24', hair: '#111', skin: 0, body: 'gown', cloth: '#1e2a24', trim: '#3a6a5a', hand: 'lantern' },
  host: { head: 'bun', hair: '#111', skin: 1, body: 'dress', cloth: '#24302c', trim: '#b88a3a', hand: 'bowl', hairpin: '#e8c45a' },
  boat: { head: 'douli', hat: '#5a4a36', hair: '#333', skin: 3, body: 'suoyi', cloth: '#4a4030', hand: 'rod', build: 'tall' },
  g1: Object.assign({ head: 'kerchief', hair: '#111', skin: 2, body: 'tunic', build: 'stout', hand: 'club' }, HST_BLACK),
  g2: Object.assign({ head: 'short', hair: '#111', skin: 3, body: 'leather', build: 'tall', hand: 'saber' }, HST_BLACK)
};
LW_REG.hstan = { c: ['#18181c', '#1e2a24', '#2a2a30', '#24302c'], p: ['#18181c', '#2a2622'], y: ['#3a6a5a', '#b88a3a'], h: [], b: [], neat: 1 };
const HST_SAY = {
  lord: ['「黑水的規矩只有一條：說了的，就做到。」', '「一諾，一諾。我這名字是這麼來的。」', '「坐。茶是溫的，話慢慢說。」', '「秦九珠算帳，我算人。差不多。」',
    '「沙三篙吹的牛，三成是真的。夠用了。」', '「我三十年沒上過岸。岸上的人說話不算。」', '「你答應過的事，我都記著。」'],
  acct: ['「一筆一筆，對得上，才睡得著。」', '「鬼市的價，三天一變。賬上記著。」', '「別碰算盤牆。那是三十年的賬。」', '「魚市的甄綺羅，上月差了二兩。」',
    '「沙三篙報的船錢，我打七折入賬。」', '「賭桌上贏的錢不入賬。輸的入。」'],
  ya: ['「箱子不拆、不問、不落地。」', '「水上盤查，看運氣，也看你的嘴。」', '「天星那幫人，盯著我們的船。」', '「我一篙撐過三道關卡，關吏還在打呵欠。」',
    '「柳半燈那套鬼市見不得光。我是走水的。」', '「上回水賊劫我，三個下水，一個沒上來。」'],
  gui: ['「各處鬼市收什麼，我比牙郎先知道。」', '「路引是真印，名字是假的。」', '「燈不點亮，是規矩。」', '「沙三篙嫌我見不得光。他白天也看不清。」',
    '「郎貨通是我帶出來的，手腳乾淨。」', '「暗格行囊的縫線，是我自己挑的。」'],
  host: ['「客人先喝茶。渡主見不見，看緣分。」', '「生人只到前廳。屏門後頭，熟客才進。」', '「黑水的茶，苦，可是醒腦。」', '「茶要第三泡，才喝得出黑水的味。」',
    '「打手們賭輸了，就來我這兒討茶。」', '「渡主愛吃鼓氣魚鍋，廚子不敢做。」'],
  boat: ['「跳板窄，看著腳下。」', '「渡主的船，三十年沒離過這池子。」', '「池子的水，是從黑水底下引上來的。」', '「我撐了三十年，只撐這二十丈。」'],
  g1: ['「看什麼？」', '「這裡不是碼頭。說話小聲點。」', '「昨晚擲骰輸了半個月工錢。別惹我。」'],
  g2: ['「站那兒。手放外面。」', '「我在總壇站了八年，沒讓過一個人。」', '「牛二又輸了，他今天脾氣不好。」']
};
const HST_WARM = {
  lord: ['「你說了的都做到了。在黑水，這就夠了。」', '「坐近點。茶換熱的。」', '「哪天你要一句話，我說給你。」'],
  acct: ['「你那筆，我用紅筆圈了：清。」', '「坐。算盤聲吵，你忍忍。」', '「渡主問起你，我說你的賬乾淨。」'],
  ya: ['「下回走水，你跟我那條，穩。」', '「你的嘴緊。在水上，這比刀快。」', '「真話只說給你：上回那三個，是自己跳的。」'],
  gui: ['「這盞燈，為你多點半寸。」', '「你的名字，我不寫進路引。」', '「下回各處收什麼，我先告訴你。」'],
  host: ['「這杯是第三泡，留給你的。」', '「屏門後頭今天沒事，你自己進去。」', '「你來了，渡主的茶就換新的。」'],
  boat: ['「你上跳板的腳步穩。」', '「池子裡有魚，渡主不讓撈。」']
};
const HST_NPCS = [
  { id: 'hst_lord', n: '渡主・崔一諾', role: '黑水盟渡主', job: 'trader', temper: 'proud', lvl: 10, look: HST_LOOK.lord, pos: [28, 17], sched: [[0, 28, 17, 0]], lines: HST_SAY.lord, warm: HST_WARM.lord, gone: '崔一諾放下茶盞，往後一仰，翻進池裡。水面一圈漣漪，人沒了。' },
  { id: 'hst_acct', n: '大賬房・秦九珠', role: '黑水盟大賬房', job: 'trader', temper: 'stingy', lvl: 6, look: HST_LOOK.acct, pos: [6, 14], sched: [[0, 6, 14, 0]], lines: HST_SAY.acct, warm: HST_WARM.acct, gone: '秦九珠抱起一摞賬本，從賬架後頭的暗門走了。' },
  { id: 'hst_ya', n: '押貨的・沙三篙', role: '黑水盟押貨的', job: 'trader', temper: 'hot', lvl: 8, look: HST_LOOK.ya, pos: [44, 18], sched: [[0, 44, 18, 1]], lines: HST_SAY.ya, warm: HST_WARM.ya, foe: 'hst_hook' },
  { id: 'hst_gui', n: '管鬼市的・柳半燈', role: '黑水盟管鬼市的', job: 'trader', temper: 'quiet', lvl: 6, look: HST_LOOK.gui, pos: [28, 2], shop: 'hst_shop', sched: [[0, 28, 2, 1]], lines: HST_SAY.gui, warm: HST_WARM.gui, gone: '柳半燈吹熄了燈。等你看清楚，水榭裡已經沒有人了。' },
  { id: 'hst_host', n: '知客・阿蘅', role: '總壇的知客', job: 'trader', temper: 'mild', lvl: 4, look: HST_LOOK.host, pos: [26, 35], shop: 'hst_teah', sched: [[0, 26, 35, 1]], lines: HST_SAY.host, warm: HST_WARM.host, gone: '阿蘅一聲不吭地退進屏門後頭。' },
  { id: 'hst_boat', n: '船工・老槳', role: '渡主的船工', job: 'drifter', temper: 'quiet', lvl: 5, look: HST_LOOK.boat, pos: [31, 26], sched: [[0, 31, 26, 0]], lines: HST_SAY.boat, warm: HST_WARM.boat, foe: 'hst_hook' },
  { id: 'hst_g1', n: '打手・牛二', role: '總壇的打手', job: 'drifter', temper: 'hot', lvl: 8, look: HST_LOOK.g1, pos: [31, 34], sched: [[0, 31, 34, 1]], lines: HST_SAY.g1, foe: 'hst_thug', mute: '打手抱著手臂，往旁邊讓了半步，眼睛沒離開你。' },
  { id: 'hst_g2', n: '打手・韓疤', role: '總壇的打手', job: 'soldier', temper: 'alert', lvl: 8, look: HST_LOOK.g2, pos: [40, 26], sched: [[0, 40, 26, 2]], lines: HST_SAY.g2, foe: 'hst_thug', mute: '打手抱著手臂，往旁邊讓了半步，眼睛沒離開你。' }
];
for (const d of HST_NPCS) { DEF[d.id] = Object.assign({ map: 'hstan', sfl: 'hstan', brave: 1, fence: 1, lookAsIs: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.trader; }

/* ---------- 店：管鬼市的（柳半燈）、知客的茶 ---------- */
SHOPS.hst_shop = { n: '水榭暗櫃', buys: [], stock: [['hst_pass', 2, 40], ['hst_bag', 1, 70], ['hst_tea', 6, 6]], sflNeed: { hst_pass: 1, hst_bag: 2 } };
SHOPS.hst_teah = { n: '前廳茶桌', buys: [], stock: [['hst_tea', 8, 6]] };
SHOP_CASH.hst_shop = 150; SHOP_CASH.hst_teah = 30;
SHL_LORE.CODEX.c_sfl_hst = { cat: '地理', title: '黑水盟總壇', text: '黑水渡北邊的石島，一圈高牆，一扇沒招牌的門。裡頭一圈濕木棧道圍著墨綠的內池，池心泊著渡主崔一諾的船屋，三十年沒離過那池水。西邊是賬房，一整面牆釘滿算盤。' };

/* ---------- 門的規矩：看黑水聲望與盟裡的身分 ---------- */
{ const T0 = sflTier; sflTier = function (id) {
  if (id !== 'hstan') return T0(id);
  if (sflSt(id).war || (S.hst && S.hst.war)) return -1; if (hsIn()) return 2; return hsRep() >= HST.reg ? 1 : 0;
}; }
const hstCan = (k) => { const tr = sflTier('hstan'); return k === 'in' ? tr >= 1 : k === 'store' ? tr >= 2 : k === 'boat' ? tr >= 2 && hstRank() >= HST.rank : false; };

/* ---------- 走水：封箱坐渡船送到別的渡口，到岸有水上盤查 ---------- */
const HST_HOME = ['hw', 'he'];
const hstTo = (big) => { const qg = FERRY_STOPS.qg && FERRY_STOPS.he && !FERRY_STOPS.he.shut; return big ? (qg ? 'qg' : 'zz') : qg && rnd() < .5 ? 'qg' : 'zz'; };
function hstRunGive(big) {
  const s = hstS(), C = big ? HST.big : HST.run; if (s.run) return '「你手上還有一趟。」';
  const to = hstTo(big); s.run = { k: big ? 'big' : 'run', to, n: C.n, ok: 0, fail: 0, d: day() }; addItem('hst_crate', C.n); UI.refresh();
  log(`接了走水：${C.n} 隻封箱，送到${FERRY_STOPS[to].n}（坐渡船去，到岸有水上盤查）。`, 'crime');
  return big ? `「這四箱是我自己的貨。送到${FERRY_STOPS[to].n}，碼頭上戴黑斗笠的接。……我信你。」` : `「兩箱，${FERRY_STOPS[to].n}。到了自然有人接。箱子不拆、不問、不落地。」`;
}
function hstRunEnd(big) {
  const s = hstS(), r = s.run, C = big ? HST.big : HST.run; if (!r || (r.k === 'big') !== !!big) return '';
  if (r.fail) { s.run = null; takeItems('hst_crate', countItem('hst_crate')); hsRepAdd(-1, '走水失了貨'); UI.refresh(); return '「貨丟了就是丟了。下回機靈點。」'; }
  if (!r.ok) return `「箱子還在你身上。${FERRY_STOPS[r.to].n}，記著。」`;
  s.run = null; P.gold += C.pay; hsRepAdd(C.rep, big ? '渡主的大活' : '走水'); facRep('star', -1, '黑水搶了天星的水路生意', 1);
  log(`走水交差：${C.pay} 兩。`, 'good'); UI.float(P.x, P.y, '+' + C.pay + ' 兩', '#f2b441');
  if (big) { s.big = 1; addItem('hst_token', 1); log('渡主給了你一塊一諾牌：黑水的渡船見了牌不收你船資。', 'good'); }
  UI.refresh(); return big ? '崔一諾把一塊黑木牌推過來：「說了的，你做到了。這牌你拿著。」' : '沙三篙點了點頭，數錢給你：「乾淨。」';
}
function hstArrive() {
  const s = hstS(), r = s.run, n = countItem('hst_crate'); if (!r || r.ok || r.fail || !n) return;
  const f = window.HST_INSP, p = HST.insp * (countItem('hst_bag') ? HST.bag : 1) * (r.k === 'big' ? 1.3 : 1), hit = typeof f === 'boolean' ? f : rnd() < p;
  if (hit) {
    if (countItem('hst_pass')) { takeItems('hst_pass', 1); log('靠岸時有官船攔下來盤查。你遞上假路引，那人看了一眼印，揮手放行。', 'crime'); }
    else if (P.gold >= HST.bribe * n) { P.gold -= HST.bribe * n; lawDeed('hs_bribe', false); log(`靠岸時有官船攔下來盤查。你塞了 ${HST.bribe * n} 兩，箱子沒被翻。`, 'crime'); }
    else { takeItems('hst_crate', n); r.fail = 1; log('靠岸時有官船攔下來盤查。封箱全被扣走了，你也賠不出打點的錢。回去跟黑水交代吧。', 'bad'); UI.refresh(); return; }
  }
  takeItems('hst_crate', n); r.ok = 1; log(`${FERRY_STOPS[r.to].n}的碼頭上，一個戴黑斗笠的人接過封箱，一句話也沒說。回總壇交差。`, 'good'); UI.refresh();
}
{ const FG0 = ferryGo; ferryGo = function (from, to) {
  const L = ferryLeg(from, to), tok = !!(L && countItem('hst_token') && [from, to].some(x => HST_HOME.includes(x)));
  const g0 = P.gold; if (tok) P.gold += L.fare;
  const ok = FG0(from, to); if (!ok) { if (tok && P.gold === g0 + L.fare) P.gold = g0; return ok; }
  if (tok) log('船工看見一諾牌，把船資推了回來：「渡主的客人。」', 'good');
  const r = S.hst && S.hst.run; if (r && !r.ok && !r.fail && to === r.to) hstArrive();
  return ok;
}; }

/* ---------- 總賬：各處鬼市現在收什麼、收多少（照 trade.js 的賣價算） ---------- */
const HST_BOOK = [['gui_dy', '渡陰關鬼市'], ['hs2_ghost', '黑水渡鬼市'], ['heitan_0', '岔口黑攤'], ['dark_0', '後巷'], ['qq3_fence', '窮奇寨銷贓']];
const HST_ROWS = ['salt', 'pig_iron', 'r_mh', 'r_ruanjin', 'r_dc', 'pot_hp', 'antidote'];
function hstBook() {
  const shops = HST_BOOK.filter(([sh]) => SHOPS[sh]).map(([sh, n]) => ({ sh, n, def: Object.keys(DEF).find(d => DEF[d].shop === sh) })).filter(x => x.def);
  const at = (x, it) => { try { return sellPrice({ k: 'npc', def: x.def }, it); } catch (e) { return 0; } };
  const lines = HST_ROWS.filter(id => ITEMS[id]).map(id => `${ITEMS[id].n}：` + shops.map(x => { const v = at(x, { id, n: 1 }); return `${x.n} ${v ? v + ' 兩' : '不收'}`; }).join('、'));
  const st = shops.map(x => { let m = 0; try { m = buysMult(x.sh, { id: 'pot_hp', st: 1 }); } catch (e) { m = 0; } return `${x.n} ${m ? Math.round(m * 100) + '%' : '不收'}`; }).join('、');
  return `秦九珠翻開一本黑皮賬，手指順著一行行往下走：\n\n${lines.join('\n')}\n贓物（照原價收幾成）：${st}\n\n「價三天一變。私鹽、生鐵要有門路才收。」` + (S.hst && S.hst.ledger ? '\n（你學過暗賬：賣給收贓的多一成。）' : '');
}
SELL_MULTS.push((e, it) => (S && S.hst && S.hst.ledger && SHOPS[shopOf(e)] && SHOPS[shopOf(e)].fence ? HST.ledger : 1));

/* ---------- 在總壇動手：除名記仇，整個黑水渡都追你 ---------- */
function hstWarOn() {
  const s = hstS(); if (s.war) return; s.war = 1;
  hsBreak('在總壇動手'); const E = evS(); E.host.hs = Math.max(E.host.hs || 0, HSC.SEAL_H * 2);
  log('從今天起，黑水渡沒有你的立足之地：碼頭上、渡口邊，黑水的殺手都在等你。鬼市的牙郎也不再跟你做買賣。', 'bad');
}
const HST_GHOST = ['hs2_ghost', 'gs_ya'];
{ const B0 = buy; buy = function (e, i, n) { if (S && S.hst && S.hst.war && e && HST_GHOST.includes(e.def)) return `${DEF[e.def].n}：「總壇的事傳過來了。黑水不跟你做買賣。」`; return B0(e, i, n); }; }
{ const SE0 = sell; sell = function (e, idx, n) { if (S && S.hst && S.hst.war && e && HST_GHOST.includes(e.def)) return `${DEF[e.def].n}：「總壇的事傳過來了。黑水不跟你做買賣。」`; return SE0(e, idx, n); }; }
// 每天第一次在黑水渡、瘴澤渡露臉：黑水的殺手找上門
SFL_TICKS.push(() => {
  const s = S.hst; if (!s || !s.war || P._away || !['heishui', 'zhangze'].includes(mapId()) || s.hunt === day()) return;
  s.hunt = day();
  for (let i = 0; i < HST.hunt; i++) { const m = spawnFoe(i ? 'hs_hunter2' : 'hs_hunter', P.x, P.y); placeNear(m, P.x + (i ? 5 : -5), P.y + 3); m.aw = 1; m.seen = S.t; m.hstHunt = 1; }
  log('人群裡兩個人站了起來，袖口沾著鹽漬。黑水的人來沉江了。', 'bad'); UI.stopAuto();
});

/* ---------- 登記進三巢的框架（這裡不能端：沒有首領可打倒） ---------- */
SFL.hstan = {
  n: '黑水盟總壇', fac: 'hst_none', map: 'hstan', out: ['heishui', HST_OUT[0], HST_OUT[1]], inside: [28, 37], lore: 'c_sfl_hst',
  member: () => hsIn(),
  t: {
    near: '石島上一圈高牆，一扇沒招牌的黑漆大門，銅環擦得發亮。這是黑水盟的總壇。',
    war: '黑漆大門關得死死的。門縫裡有眼睛在看你。', razed: '',
    enter: '門在身後合上。地是濕的，空氣是涼的，有人在遠處撥算盤，噼噼啪啪，一下不亂。', inWar: '燈一盞一盞滅了。黑暗裡有人在拔刀。',
    inRazed: '', leave: '你從總壇出來，碼頭上的風帶著魚腥。', raze: '', noLearn: ''
  },
  rule: {
    text: (tr) => tr >= 2 ? '門房朝你點了點頭：「自己人。」' : tr === 1 ? '門房看了你一眼：「黑水的熟客。進來喝茶，裡頭走動別亂碰。」' :
      `門房伸手一攔：「生人只到前廳。喝杯茶，有事跟知客說。」\n（黑水聲望 ${HST.reg} 以上是熟客，過得了屏門；入了盟進得了貨倉；水客以上才見得到渡主。在總壇動手，黑水渡從此追殺你。）`,
    label: (tr) => tr >= 1 ? '進總壇' : '進前廳',
    pay() { return true; }
  },
  war: [['hst_thug', 28, 35], ['hst_thug', 14, 26], ['hst_hook', 43, 10], ['hst_hook', 14, 10], ['hst_thug', 44, 26]],
  jobs: {},
  acts: ['hst_book', 'hst_tally', 'hst_teach', 'hst_run', 'hst_rune', 'hst_big', 'hst_bige', 'hst_ask'],
  opts(e, s, tr) {
    const o = [], id = e.def, H = hstS();
    if (id === 'hst_acct') {
      o.push({ act: 'hst_book', label: '看總賬', extra: '各處鬼市現在的收價' });
      o.push({ act: 'hst_tally', label: '幫忙對賬', extra: tr < 1 ? '熟客才給' : H.tally === day() ? '今天對過了' : `${HST.tally[0] / 60} 小時・${HST.tally[1]} 兩、黑水聲望 +${HST.tally[2]}`, dis: tr < 1 || H.tally === day() });
      o.push({ act: 'hst_teach', label: '學黑水暗賬', extra: H.ledger ? '學過了' : tr < 2 ? '盟裡的人才教' : `${HST.teach} 兩・賣給收贓的多一成`, dis: !!H.ledger || tr < 2 });
    }
    if (id === 'hst_ya') {
      const r = H.run;
      if (r && r.k === 'run') o.push({ act: 'hst_rune', label: '交差：走水', extra: r.fail ? '貨被扣了' : r.ok ? '送到了' : `送到${FERRY_STOPS[r.to].n}`, cls: 'crime' });
      else o.push({ act: 'hst_run', label: '走水', extra: tr < 1 ? '熟客才給' : r ? '手上還有一趟' : `${HST.run.n} 隻封箱・${HST.run.pay} 兩`, dis: tr < 1 || !!r, cls: 'crime' });
    }
    if (id === 'hst_lord') {
      const r = H.run;
      if (r && r.k === 'big') o.push({ act: 'hst_bige', label: '交差：渡主的貨', extra: r.fail ? '貨被扣了' : r.ok ? '送到了' : `送到${FERRY_STOPS[r.to].n}`, cls: 'crime' });
      else o.push({ act: 'hst_big', label: '渡主的大活', extra: H.big ? '辦過了' : r ? '手上還有一趟' : `${HST.big.n} 隻封箱・${HST.big.pay} 兩、一諾牌`, dis: !!H.big || !!r, cls: 'crime' });
      o.push({ act: 'hst_ask', label: '問', extra: '黑水的事' });
    }
    return o;
  },
  act(e, a, s, tr) {
    const H = hstS();
    if (a === 'hst_book') { UI.info('總賬', hstBook()); return '「看完了放回去。別折角。」'; }
    if (a === 'hst_tally') {
      if (tr < 1 || H.tally === day()) return '「今天的賬對完了。」';
      if (!passTime(HST.tally[0], { safe: 1 })) return '「坐不住就別坐。」';
      H.tally = day(); P.gold += HST.tally[1]; hsRepAdd(HST.tally[2], '對賬'); UI.refresh();
      return '你們對了 2 小時的賬，一文不差。秦九珠推過來一串錢：「手穩。明天再來。」';
    }
    if (a === 'hst_teach') {
      if (H.ledger || tr < 2) return '「這門手藝，只教自己人。」';
      if (P.gold < HST.teach) return `「${HST.teach} 兩。賬房不賒賬。」`;
      P.gold -= HST.teach; H.ledger = 1; UI.refresh(); log('學會了黑水暗賬：賣東西給收贓的（鬼市、黑攤、後巷）多拿一成。', 'good');
      return '「一本明賬給人看，一本暗賬給自己看。兩本對得上，錢就不會少。」';
    }
    if (a === 'hst_run') return tr < 1 ? '「生人不給活。」' : hstRunGive(false);
    if (a === 'hst_rune') return hstRunEnd(false);
    if (a === 'hst_big') return H.big ? '「你辦過了。」' : hstRunGive(true);
    if (a === 'hst_bige') return hstRunEnd(true);
    if (a === 'hst_ask') return pick(['「天星想吃下黑水的水路，吃了十年，還在吃。」', '「官府查得緊的時候，我們就慢一點。官府也要吃飯。」', '「黑水做生意，不拆封、不報官。說了的，就做到。」']);
  },
  onWar() { hstWarOn(); },
  dark: { amb: 82, tint: [4, 12, 10], glow: 'rgba(255,210,120,.22)' },
  fx(now, x0, y0, x1, y1) {   // 內池：墨綠水面一道道晃動的光紋；船屋與水燈的金色倒影在水裡拉長
    for (let y = Math.max(9, y0); y <= Math.min(24, y1); y++) for (let x = Math.max(16, x0); x <= Math.min(41, x1); x++) {
      if (GR[K(x, y)] !== G.HST_WATER || h2(x, y, 3130) > .3) continue;
      const o = Math.sin(now / 700 + x * .9 + y * 1.3) * 3; R(vg, 'rgba(120,180,160,.16)', Math.round(x * 16 - camx + 4 + o), y * 16 - camy + 6 + ((x + y) % 3) * 3, 6, 1);
    }
    for (const [lx, ly] of [[24, 21], [33, 21], [19, 9], [38, 9]]) for (let i = 0; i < 4; i++) {
      const y = ly + i; if (y < y0 || y > y1 || GR[K(lx, y)] !== G.HST_WATER) continue;
      const o = Math.sin(now / 400 + i * 1.7 + lx) * 2; R(vg, `rgba(240,200,100,${(.32 - i * .07).toFixed(2)})`, Math.round(lx * 16 - camx + 6 + o), y * 16 - camy + 2, 4 - (i > 1), 10);
    }
  }
};
// 不能端：KILL_HOOKS 只認 sflBoss，這裡沒有首領；翻臉之後進去，只有打手在等你

/* ---------- 圖 ---------- */
function hstDoors() {
  if (CUR_MAP !== 'hstan') return; const s = S && S.sfl && S.sfl.hstan, war = s && s.war;
  const set = (x, y, o, v, open) => { const k = K(x, y); if (open && OB[k] === o) mapSet(k, 0); else if (!open && !OB[k]) { OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; } };
  set(28, 32, O.HST_DOOR, 0, war || hstCan('in')); set(29, 32, O.HST_DOOR, 1, war || hstCan('in'));
  set(46, 16, O.HST_STOREDOOR, undefined, war || hstCan('store'));
  set(28, 24, O.HST_PLANKG, undefined, war || hstCan('boat')); set(29, 24, O.HST_PLANKG, undefined, war || hstCan('boat'));
}
function buildHstan() {
  const ST = G.HST_STONE, DK = G.HST_DECK;
  sflBlank(O.HST_WALL, ST);
  sflRect(22, 33, 35, 38, ST);   // 前廳
  sflRect(28, 29, 29, 32, DK);   // 屏門後的短廊
  sflRect(12, 5, 45, 28, DK);   // 一圈棧道
  for (let y = 9; y <= 24; y++) for (let x = 16; x <= 41; x++) { GR[K(x, y)] = G.HST_WATER; OB[K(x, y)] = O.HST_POOLB; }   // 內池
  sflRect(23, 13, 34, 20, DK);   // 船屋的甲板
  sflRect(28, 21, 29, 24, G.HST_PLANK);   // 跳板
  sflRect(20, 1, 37, 4, DK);   // 水榭
  sflRect(2, 8, 10, 20, ST); sflRect(11, 13, 11, 15, ST);   // 賬房
  sflRect(47, 5, 56, 28, ST); sflRect(46, 16, 46, 16, ST);   // 貨倉
  sflWide(28, 39, O.HST_EXIT, 2);
  sflPut(28, 32, O.HST_DOOR, 0); sflPut(29, 32, O.HST_DOOR, 1); sflPut(46, 16, O.HST_STOREDOOR); sflPut(28, 24, O.HST_PLANKG); sflPut(29, 24, O.HST_PLANKG);
  // 前廳：茶桌、黑水旗、水燈、牌子
  sflPut(25, 36, O.HST_TEA); sflPut(32, 36, O.HST_TEA); sflPut(22, 33, O.HST_FLAG); sflPut(35, 33, O.HST_FLAG); sflPut(23, 37, O.HST_LAMP); sflPut(34, 37, O.HST_LAMP);
  sflPut(30, 33, O.SIGN); SIGNS[K(30, 33)] = '黑木牌，水紋邊：\n「黑水盟」\n一、不拆封。\n二、不報官。\n三、總壇之內，不許動手。\n生人止步前廳。';
  // 船屋：艙房、船舷、船頭、兩盞金燈、拴船樁
  sflWide(27, 14, O.HST_CABIN, 4); for (let x = 23; x <= 34; x++) { sflPut(x, 13, O.HST_HULL, 0); if (x !== 28 && x !== 29) sflPut(x, 20, O.HST_HULL, 0); }
  sflPut(23, 16, O.HST_HULL, 1); sflPut(34, 16, O.HST_HULL, 1); sflPut(24, 15, O.HST_LAMP); sflPut(33, 15, O.HST_LAMP); sflPut(25, 18, O.HST_TEA);
  // 棧道：四角水燈、拴船樁、旗
  for (const [x, y] of [[13, 6], [44, 6], [13, 27], [44, 27]]) sflPut(x, y, O.HST_LAMP);
  for (const [x, y] of [[20, 8], [37, 8], [20, 25], [37, 25], [15, 16], [42, 13]]) sflPut(x, y, O.HST_POST);
  sflPut(12, 5, O.HST_FLAG); sflPut(45, 5, O.HST_FLAG);
  // 水榭：欄杆、燈
  for (let x = 20; x <= 37; x += 2) if (x < 26 || x > 31) sflPut(x, 1, O.HST_RAIL); sflPut(25, 1, O.HST_LAMP); sflPut(31, 1, O.HST_LAMP); sflPut(30, 2, O.HST_TEA);
  // 賬房：算盤牆、賬架、賬桌、燈
  sflWide(3, 8, O.HST_ABACUS, 2); sflWide(6, 8, O.HST_ABACUS, 2); for (const y of [11, 13, 15, 17, 19]) sflPut(2, y, O.HST_SHELF); sflPut(10, 9, O.HST_SHELF);
  sflWide(5, 12, O.HST_DESK, 2); sflPut(9, 19, O.HST_LAMP);
  // 貨倉：一排排封箱
  for (let y = 7; y <= 26; y += 3) for (let x = 49; x <= 55; x += 2) if (!(y === 16 && x === 49)) sflPut(x, y, O.HST_CRATE, (x + y) % 2);
  sflPut(48, 6, O.HST_LAMP); sflPut(56, 27, O.CHEST); CONT_INIT[K(56, 27)] = { items: [{ id: 'gold', n: 60 }, { id: 'salt', n: 4 }, { id: 'hst_tea', n: 2 }], lock: 3, z: -1 };
  const s = S && S.sfl && S.sfl.hstan, war = s && s.war;
  for (const [x, y, k] of [[28, 32, 'in'], [29, 32, 'in'], [46, 16, 'store'], [28, 24, 'boat'], [29, 24, 'boat']]) if (war || hstCan(k)) OB[K(x, y)] = 0;
  sflLights();
}
MAPS.hstan = { name: '黑水盟總壇', build: buildHstan, key: () => 'hstan', ground: hstGround,
  spec: ['hst_pass', 'hst_bag', 'hst_tea'],
  init() { hstS(); for (const d of HST_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['hst_shop', 'hst_teah']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };
// 交情變了（聲望到了、入了盟、升了水客）：門自己開
SFL_TICKS.push(() => { if (mapId() === 'hstan' && S.t % 10 === 0) hstDoors(); });

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.HST_EXIT], { use() { sflLeave('hstan'); }, hint() { return { how: '走上去', act: '出總壇', t: '回碼頭', st: '', off: false }; } });
const hstDoor = (k, n, why) => ({
  use() { if (hstCan(k)) { hstDoors(); return log(`${n}開了。`, 'sys'); } UI.info(n, why); },
  hint() { return sflHint('推開', hstCan(k) ? '' : { in: '熟客才進', store: '盟裡的人才進', boat: '水客以上才上' }[k], '', !hstCan(k)); }
});
Object.assign(ODEF[O.HST_DOOR], hstDoor('in', '屏門', `黑木屏風門關著。門邊的打手抱著手臂：「屏門後頭，熟客才進。」\n（黑水聲望 ${HST.reg} 以上）`));
Object.assign(ODEF[O.HST_STOREDOOR], hstDoor('store', '貨倉的鐵門', '鐵門上一把大鎖。「貨倉只給盟裡的人進。」\n（入黑水盟）'));
Object.assign(ODEF[O.HST_PLANKG], hstDoor('boat', '跳板的柵欄', '柵欄上掛著水紋牌。船工搖搖頭：「渡主只見水客以上的。」\n（入黑水盟，升到水客）'));
Object.assign(ODEF[O.HST_ABACUS], { use() { UI.info('總賬', hstBook()); }, hint() { return sflHint('看總賬', '各處鬼市的收價'); } });
Object.assign(ODEF[O.HST_CABIN], { use() { const e = S.ents.find(x => x.def === 'hst_lord' && !x.dead); if (e) UI.interact(e); else UI.info('船屋', '艙門的簾子垂著，裡頭的燈還亮著，人不在。'); }, hint() { return sflHint('找渡主'); } });
for (const o of [O.HST_DESK, O.HST_CRATE, O.HST_HULL, O.HST_LAMP, O.HST_RAIL, O.HST_FLAG, O.HST_TEA, O.HST_SHELF, O.HST_POST]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });
// 黑水渡北邊石島上的大門：照總壇的規矩進門
Object.assign(ODEF[O.HS2_GATE], {
  use() { sflDoor('hstan'); },
  hint() { const s = S && S.sfl && S.sfl.hstan, tr = S ? sflTier('hstan') : 0; return sflHint(s && s.war ? '闖進去' : '敲門', s && s.war ? '黑水在追殺你' : ['生人只到前廳', '熟客', '自己人'][Math.max(0, tr)], '黑水盟總壇'); }
});

/* ---------- 說明頁 ---------- */
HELP_GROUP[5].push('黑水盟總壇'); HELP_LEAD['黑水盟總壇'] = '黑水渡北邊石島上那扇沒招牌的門。看總賬、走水、見渡主；在這裡動手，黑水渡從此追殺你。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['黑水盟總壇', kv([
    ['在哪', '黑水渡北邊的石島，高牆圍著，一扇沒招牌的黑漆大門（門房站在門口）'],
    ['門的規矩', `生人只到前廳（知客賣茶）；熟客（黑水聲望 ${HST.reg}）過屏門：賬房、水榭、押貨的；入了盟進貨倉；水客以上上跳板見渡主`],
    ['賬房', `大賬房的總賬（算盤牆也看得到）：各處鬼市現在收什麼、收多少。幫忙對賬（一天一回、${HST.tally[0] / 60} 小時、${HST.tally[1]} 兩、黑水聲望 +${HST.tally[2]}）。盟裡的人學黑水暗賬（${HST.teach} 兩）：賣給收贓的多一成`],
    ['走水', `押貨的給 ${HST.run.n} 隻封箱，坐渡船送到瘴澤渡或奇肱碼頭（${HST.run.pay} 兩、黑水聲望 +${HST.run.rep}）。到岸有水上盤查（約三成五）：有假路引就放行；沒有就塞錢（一箱 ${HST.bribe} 兩）；錢也不夠貨就被扣。暗格行囊讓盤查少六成`],
    ['渡主', `水客以上見得到。大活：${HST.big.n} 隻封箱（${HST.big.pay} 兩、黑水聲望 +${HST.big.rep}），辦成了給一諾牌：黑水的渡船不收你船資`],
    ['水榭暗櫃', '管鬼市的賣假路引（熟客）、暗格行囊（盟裡的人）、黑水茶'],
    ['動手', '總壇不能端：渡主一翻身就進了水。在這裡動手＝黑水除名、記仇，而且每天在黑水渡、瘴澤渡都會撞上黑水的殺手，鬼市的牙郎不再跟你做買賣。這筆仇賠錢也了不掉']])]);
  return p;
}; }
Object.assign(HB, { hst_book: ['hst_crate', '總賬'], hst_tally: ['ui_coin', '對賬'], hst_teach: ['hst_pass', '學暗賬'], hst_run: ['hst_crate', '走水'], hst_rune: ['hst_crate', '交差'], hst_big: ['hst_token', '大活'], hst_bige: ['hst_token', '交差'], hst_ask: ['ui_rumor', '問'] });
