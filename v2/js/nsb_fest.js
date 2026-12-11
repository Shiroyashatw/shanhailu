'use strict';
/* V2-UC 南山南半的兩個節與一個活動（接 fest_local.js 的 FLX：擺設、節裡才來的人、聚人、節攤、日期卡、說明頁）：
 *   朱雀燈會（鎮南城，春 15 日起連三夜 18:00–04:00）：夜市街掛滿燈。
 *     猜燈謎：四盞燈謎燈，每盞每夜一題三選一（題庫 18 題），答對得一盞花燈；花燈拿去燈會主事換桂花糖、赤銅鏡、走馬燈。
 *     放天燈：天燈案 5 兩，一年一盞，許一個願（財：賣價 +3%；省：買價 −3%；武：命中 +3%），管到明年燈會。
 *     火龍：20:00–21:40 一條火龍從夜市街西頭跑到東頭；跟在龍頭三格內跑完八成，到了有賞（龍鱗片、10 兩）；龍頭三格內的攤子當下七折。
 *   開洋祭（招搖鎮，春 3 日 05:00–20:00）：碼頭搭祭海台、大鼓、開洋旗、三條龍舟。
 *     搶頭香：05:00–07:00 找祭海台的老舵公開跑，從祭海台跑到望海石下的香爐；三個漁家小夥子也在跑（最快的照路程的八成五算）。
 *       山腳有一道繩梯（近路），攀上去省一大段；走大路贏不了。頭香一年一次：香包＋阿漲的魚獲。
 *     龍舟：撞龍舟，跟著鼓點划（節奏小遊戲）；贏了今年從招搖上下的渡船退兩成船資。
 *     送船出海：10:00 起停在港裡的四條大船一條接一條離開棧橋（畫面上看得到船往東駛出去）。這天牌樓收價好一成。
 *   海市拍賣（招搖鎮天星貨棧前，每旬第 5 天 16:00–18:00）：拍賣台上 3–5 件舶來品，四個買家：
 *     抬價的周大官人（什麼都抬，抬到底價一倍半）、鐵算盤錢掌櫃（過了行情一成就收手）、北山皮帽客（只要皮毛、獸材）、奇肱客商（只要礦、機關）。
 *     出價面板以圖示為主；也可以把自己身上的一件東西交上去拍（天星抽一成）。
 * 存檔 S.nsb.fl = { rd { 日:燈: 1 }, wish { k, y }, drag { d, n, all }, race { y, t0, done, win }, boat 贏龍舟的年 }；S.nsb.au = { [旬]: { sold [], mine } }。
 * 測試鉤：window.NSB_FORCE = { au: true（今天就是拍賣日）, row: '好'|'普'|'差'（龍舟不玩直接給結果） }。 */

/* ---------- 東西 ---------- */
Object.assign(NSB_ITEMS, {
  nsb_huadeng: { n: '花燈', t: 'goods', v: 2, w: 0, desc: '燈會猜中燈謎給的紙花燈，紅紙、竹骨。拿去燈會主事那裡換獎。' },
  nsb_qlamp: { n: '走馬燈', t: 'valuable', v: 40, w: 1, gift: 12, desc: '燈會主事親手糊的走馬燈，點上蠟燭，紙上的朱雀一圈圈地飛。' },
  nsb_dscale: { n: '龍鱗片', t: 'valuable', v: 15, w: 0, gift: 6, desc: '火龍身上掉下來的一片紅綢鱗，跟著火龍跑完全程的人才拿得到。說是保一年不生病。' },
  nsb_xiang: { n: '頭香香包', t: 'valuable', v: 20, w: 0, gift: 8, desc: '開洋祭搶到頭香的人才有的紅香包，裡頭裝著那一爐的香灰。船家見了都讓三分。' }
});
for (const id of ['nsb_huadeng', 'nsb_qlamp', 'nsb_dscale', 'nsb_xiang']) { const I = NSB_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I); SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t, desc: I.desc }; }
ITEMS.nsb_yuanxiao = { n: '湯圓', t: 'food', v: 2, w: 0, ic: 'nsb_yuanxiao', sat: 15, desc: '燈會的湯圓，芝麻餡，燙口。' };
ITEMS.nsb_xiabing = { n: '蝦餅', t: 'food', v: 2, w: 0, ic: 'nsb_xiabing', sat: 18, desc: '開洋祭碼頭邊炸的蝦餅，又脆又鹹。' };
for (const id of ['nsb_yuanxiao', 'nsb_xiabing']) { SHL_DATA.ITEMS[id] = { name: ITEMS[id].n, g: ITEMS[id].n[0], wt: 0, type: 'food', desc: ITEMS[id].desc }; }
const nsbFS = () => { const s = nsbS(); for (const [k, v] of [['rd', {}], ['drag', {}], ['race', {}]]) if (!s.fl[k]) s.fl[k] = v; return s.fl; };
const nsbYear = () => flYear(S.t);

/* ---------- 兩個節 ---------- */
const NSB_RIDDLE_AT = [[38, 45], [48, 45], [64, 45], [74, 45]];
FLX.nsb_dengh = { n: '朱雀燈會', where: '鎮南城・夜市街', map: 'zhennan', at: [0, 15], days: 3, night: 1, hours: [1080, 240], crowd: [56, 47, 4, 1080, 1440],
  who: (d) => !d.camp && !d.guard && !/^zn_v_/.test(d.id),
  deco: NSB_RIDDLE_AT.map(([x, y]) => [x, y, O.NSB_RIDDLE, 0]).concat([[51, 44, O.NSB_SKYT], [60, 45, O.FL_STALL, 20], [33, 46, O.FL_FLAG, 1], [80, 46, O.FL_FLAG, 1]]) };
FLX.nsb_kaiy = { n: '開洋祭', where: '招搖鎮・招搖港', map: 'zhaoyao', at: [0, 3], days: 1, hours: [300, 1200], crowd: [84, 46, 3, 480, 1140],
  who: (d) => !d.shop || d.id === 'zy_fisher',
  deco: [[84, 44, O.NSB_ALTAR], [87, 45, O.NSB_DRUM], [83, 42, O.NSB_FLAGS], [89, 41, O.NSB_FLAGS], [100, 50, O.NSB_DBOAT, 0], [100, 53, O.NSB_DBOAT, 1], [101, 56, O.NSB_DBOAT, 2],
    [44, 9, O.NSB_INCENSE, 0], [51, 30, O.NSB_ROPE], [79, 42, O.FL_STALL, 21], [81, 40, O.FL_STALL, 22]] };
for (const id of ['nsb_dengh', 'nsb_kaiy']) { FL_IDS.push(id); flExtra(id); }
FL_LIT.set(O.NSB_RIDDLE, 2.4); FL_LIT.set(O.NSB_SKYT, 2.4); FL_LIT.set(O.NSB_ALTAR, 2);
Object.assign(UD_AT, { nsb_dengh: '鎮南城夜市', nsb_kaiy: '招搖港' });
Object.assign(UD_DO, { nsb_dengh: '猜燈謎換花燈、花燈換獎；放天燈許願（一年）；20 點火龍跑夜市街，跟完有賞、龍頭經過的攤七折。',
  nsb_kaiy: '清早搶頭香（有近路）；龍舟划贏了今年渡船退兩成；10 點起大船一條條出海；牌樓收價好一成。' });
FL_GOODS[20] = [['nsb_yuanxiao', 12, 2], ['zn_candy', 8, 2]]; FL_GOODS[22] = [['nsb_xiabing', 12, 2]];
FL_GOODS[21] = [['zn_candy', 6, 2], ['nsb_xiabing', 6, 2]];
FL_STALL_FOR[20] = 'nsb_dengh'; FL_STALL_FOR[21] = 'nsb_kaiy'; FL_STALL_FOR[22] = 'nsb_kaiy';
FL_STALL_N[20] = '湯圓攤'; FL_STALL_N[21] = '香燭攤'; FL_STALL_N[22] = '蝦餅攤';
FL_STALL_T[20] = '燈會的湯圓，一碗六顆，芝麻餡。'; FL_STALL_T[21] = '香燭攤順便賣些糖果給孩子。'; FL_STALL_T[22] = '碼頭邊一口油鍋，蝦餅炸得滋滋響。';
Object.assign(FL_STR.today, { nsb_dengh: '朱雀燈會開始了：夜市街掛滿了燈，連三夜。燈謎燈下有人在猜，八點火龍跑街。', nsb_kaiy: '今天招搖開洋祭：碼頭搭了祭海台。清早搶頭香，上午龍舟，十點起大船一條條出海。' });
Object.assign(FL_STR.eve, { nsb_dengh: '明晚起朱雀燈會，夜市街在掛燈。', nsb_kaiy: '明天開洋祭，碼頭在搭台，龍舟上了新漆。' });
Object.assign(FL_STR.talk, { nsb_dengh: ['燈謎猜中了有花燈。', '八點火龍來，跟著跑有賞！'], nsb_kaiy: ['頭香誰搶到，今年的船就順。', '龍舟划贏了，船行少收船錢。'] });
const nsbFlook = (o) => flL(o);
Object.assign(FL_NPC, {
  nsb_dgzs: ['nsb_dengh', '燈會主事', '朱雀燈會', 'trader', 'mild', [54, 45], nsbFlook({ head: 'futou', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#c8402e', trim: '#f2d040' }), ['「猜中一題，一盞花燈。」', '「花燈攢多了來換好東西。」']],
  nsb_kyold: ['nsb_kaiy', '老舵公', '開洋祭主祭', 'drifter', 'frank', [85, 46], nsbFlook({ head: 'beard', hair: '#d8d4cc', skin: 3, body: 'robe', cloth: '#f2eee2', trim: '#c8402e' }), ['「祭海嘍——！」', '「頭香在望海石下，先到先燒。」']],
  nsb_kyrow: ['nsb_kaiy', '龍舟的鼓手', '開洋祭', 'drifter', 'hot', [98, 51], nsbFlook({ head: 'band', hat: '#c8402e', skin: 3, body: 'bare', cloth: '#c8402e' }), ['「上船！跟著鼓點划！」']]
});
for (const id of ['nsb_dgzs', 'nsb_kyold', 'nsb_kyrow']) flDefNpc(id);
// 說明：「各地的節」那一頁已經滿到要捲（hint 測試），兩個節寫在鎮南城、招搖鎮兩頁（nsb_evt.js 的 helpPages）

/* ---------- 燈謎 ---------- */
const NSB_RIDDLES = [
  ['綠衣裳，紅肚腸，肚裡一群小黑郎。（猜一水果）', ['石榴', '西瓜', '荔枝'], 1],
  ['一物生得巧，地位比人高，夜裡亮晶晶，白天不見了。（猜一物）', ['燈籠', '星星', '月亮'], 1],
  ['有面沒有口，有腳沒有手，聽人講道理，自己不開口。（猜一物）', ['桌子', '鼓', '凳子'], 0],
  ['小時穿黑衣，大時穿綠袍，水裡過日子，岸上來睡覺。（猜一動物）', ['青蛙', '鴨子', '烏龜'], 0],
  ['千條線，萬條線，落到水裡看不見。（猜一自然）', ['霧', '雨', '風'], 1],
  ['一個老頭，不跑不走，請他睡覺，他就搖頭。（猜一物）', ['不倒翁', '扇子', '燈'], 0],
  ['紅公雞，綠尾巴，身子鑽到地底下。（猜一菜）', ['蘿蔔', '茄子', '辣椒'], 0],
  ['身上長滿鱗，水裡最出名，不用腳走路，游得比船輕。（猜一動物）', ['蛇', '魚', '蝦'], 1],
  ['上不怕水，下不怕火，家家廚房都有我。（猜一物）', ['鍋', '碗', '筷子'], 0],
  ['頭戴紅帽子，身穿白袍子，走路像公子，說話伸脖子。（猜一動物）', ['鵝', '雞', '鶴'], 0],
  ['有時圓，有時彎，有時像小船。（猜一自然）', ['太陽', '月亮', '雲'], 1],
  ['兄弟七八個，圍著柱子坐，只要一分開，衣服就扯破。（猜一菜）', ['大蒜', '蔥', '白菜'], 0],
  ['無腳走千里，無嘴說千言。（猜一物）', ['信', '船', '風'], 0],
  ['一顆紅心，兩頭尖尖，又辣又香，人人愛它。（猜一菜）', ['辣椒', '番薯', '紅棗'], 0],
  ['大哥說話先閃光，二哥說話悶聲響。（猜兩樣自然）', ['雷和電', '電和雷', '風和雨'], 1],
  ['兩面都是皮，挨了打不哭，反而叫得更響。（猜一物，擂台邊就有）', ['銅鑼', '大鼓', '皮鞭'], 1],
  ['船行海上不迷路，全靠一根小針指。（猜一物）', ['羅盤', '船槳', '舵'], 0],
  ['一身紅，一身火，飛到天上不回頭。（猜一物，今晚就有）', ['天燈', '火龍', '爆竹'], 0]
];
const nsbRiddleOf = (i) => NSB_RIDDLES[Math.floor(h2(day(), i, 6260) * NSB_RIDDLES.length)];
Object.assign(ODEF[O.NSB_RIDDLE], {
  use(x, y, k) {
    const i = NSB_RIDDLE_AT.findIndex(([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 1); if (i < 0 || !flOn('nsb_dengh')) return UI.info('燈謎燈', '燈還沒點。');
    const F = nsbFS(), key = day() + ':' + i; if (F.rd[key]) return UI.info('燈謎燈', '這盞的謎今晚猜過了。換一盞，或明晚再來。');
    const [q, opts, ans] = nsbRiddleOf(i);
    UI.choice('燈謎', `燈下吊著一張紅紙條：\n「${q}」\n只能猜一次。`, opts.map((o, j) => [o, () => {
      F.rd[key] = j === ans ? 1 : 2; OVAR[k] = 1;
      if (j === ans) { addItem('nsb_huadeng', 1); log(`猜中了！「${o}」。主事的夥計遞給你一盞花燈。`, 'good'); } else log(`「${o}」？不對。夥計笑著搖頭，把紙條撕了下來。`, 'bad');
      UI.refresh();
    }]).concat([['再想想']]));
  },
  hint() { return { how: '撞上去', act: '猜燈謎', t: '', st: '一盞一夜一題', off: false }; }
});
WK_SYNC.push(() => { if (mapId() !== 'zhennan' || !flIs('nsb_dengh')) return; const F = nsbFS();
  NSB_RIDDLE_AT.forEach(([x, y], i) => { for (const [a, b] of [[x, y], [x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]) { const k = K(a, b); if (OB[k] === O.NSB_RIDDLE) OVAR[k] = F.rd[day() + ':' + i] ? 1 : 0; } }); });
// 換獎
const NSB_PRIZE = [['zn_candy', 1, '桂花糖'], ['zn_mirror', 4, '赤銅鏡'], ['nsb_qlamp', 6, '走馬燈']];
Object.assign(HB, { nsb_prize: ['nsb_huadeng', '花燈換獎'], nsb_race: ['nsb_xiang', '搶頭香'], nsb_boat: ['ui_quest', '划龍舟'] });
WK_TALK.push((e) => {
  const d = e.def;
  if (d === 'nsb_dgzs') return [{ act: 'nsb_prize', label: '花燈換獎', extra: `身上 ${countItem('nsb_huadeng')} 盞・1 盞桂花糖、4 盞赤銅鏡、6 盞走馬燈`, dis: !countItem('nsb_huadeng') }];
  if (d === 'nsb_kyold') { const F = nsbFS(), y = nsbYear(), m = SHL_TIME.minOfDay(S.t);
    return [{ act: 'nsb_race', label: '搶頭香', extra: F.race.y === y ? (F.race.done ? (F.race.win ? '今年的頭香是你的' : '今年跑過了') : '跑！香爐在望海石下') : m < 300 || m >= 420 ? '05:00–07:00 開跑' : '跑到望海石下的香爐', dis: F.race.y === y || m < 300 || m >= 420 }]; }
  if (d === 'nsb_kyrow') { const F = nsbFS(); return [{ act: 'nsb_boat', label: '上龍舟', extra: F.boat === nsbYear() ? '今年贏過了・渡船退兩成' : '跟鼓點划・贏了渡船退兩成', dis: F.boat === nsbYear() }]; }
  return [];
});
Object.assign(WK_ON, {
  nsb_prize() { const n = countItem('nsb_huadeng');
    UI.choice('花燈換獎', `你有 ${n} 盞花燈。`, NSB_PRIZE.map(([id, c, nm]) => [`${nm}（${c} 盞）`, () => { if (countItem('nsb_huadeng') < c) return log('花燈不夠。', 'bad'); takeItems('nsb_huadeng', c); addItem(id, 1); log(`你用 ${c} 盞花燈換了${nm}。`, 'good'); UI.refresh(); }]).concat([['再攢攢']])); this.line = '「看看想要什麼。」'; },
  nsb_race() { nsbRaceStart(); this.line = '「香爐在望海石下！跑——」老舵公一敲鑼，漲水生、何小舵、阿貝已經衝出去了。'; },
  nsb_boat() { closePanel(); headClose(); nsbRow(); }
});

/* ---------- 天燈 ---------- */
const NSB_WISH = { cai: ['財', '賣東西多賺一點（賣價 +3%）'], sheng: ['省', '買東西少花一點（買價 −3%）'], wu: ['武', '出手準一點（命中 +3%）'] };
const nsbWish = (k) => { const w = S && S.nsb && S.nsb.fl && S.nsb.fl.wish; if (!w || w.k !== k) return false; const y = nsbYear(), [s, d] = FLX.nsb_dengh.at; return w.y === y || (w.y === y - 1 && flDoy(S.t) < s * SHL_DATA.TIME.SEASON_DAYS + d - 1); };
SELL_MULTS.push(() => (nsbWish('cai') ? 1.03 : 1)); PRICE_MULTS.push(() => (nsbWish('sheng') ? 0.97 : 1));
{ const HC0 = hitChance; hitChance = function () { return Math.min(0.98, HC0() + (nsbWish('wu') ? 0.03 : 0)); }; }
Object.assign(ODEF[O.NSB_SKYT], {
  use() {
    if (!flOn('nsb_dengh')) return UI.info('天燈案', '燈會的晚上才有人糊天燈。');
    const F = nsbFS(); if (F.wish && F.wish.y === nsbYear()) return UI.info('天燈案', `你今年放過了，許的是「${NSB_WISH[F.wish.k][0]}」。明年燈會再來。`);
    UI.choice('放天燈', '案上一排糊好的天燈。五兩一盞，在燈上寫一個字，點火放上天。\n一年一盞，願管到明年燈會。', Object.keys(NSB_WISH).map(k => [`寫「${NSB_WISH[k][0]}」：${NSB_WISH[k][1]}`, () => {
      if (P.gold < 5) return log('不夠五兩。', 'bad'); P.gold -= 5; F.wish = { k, y: nsbYear() }; passTime(10, { safe: 1 }); edgeFlash('rgba(255,200,100,.35)');
      log(`你在燈上寫了一個「${NSB_WISH[k][0]}」，點了火。天燈晃了晃，慢慢升上去，混進滿天的燈裡。`, 'good'); UI.refresh(); }]).concat([['不放了']]));
  },
  hint() { return { how: '撞上去', act: '放天燈', t: '5 兩', st: '一年一盞', off: false }; }
});

/* ---------- 火龍 ---------- */
const NSB_DRAG = { t0: 1200, t1: 1300, x0: 33, x1: 80, y: 47 };   // 20:00 從街西頭出發，21:40 到東頭：比走路稍慢一點，跟得上
function nsbDragX(t) { const m = SHL_TIME.minOfDay(t === undefined ? S.t : t); if (!flOn('nsb_dengh') || m < NSB_DRAG.t0 || m >= NSB_DRAG.t1) return null; return NSB_DRAG.x0 + (NSB_DRAG.x1 - NSB_DRAG.x0) * (m - NSB_DRAG.t0) / (NSB_DRAG.t1 - NSB_DRAG.t0); }
const nsbDragDir = () => 1;
PRICE_MULTS.push((e) => { const x = S && mapId() === 'zhennan' && e && nsbDragX(); return x !== null && x !== undefined && x !== false && Math.abs(e.x - x) <= 3 && Math.abs(e.y - NSB_DRAG.y) <= 2 ? 0.7 : 1; });
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); if (!S || S.over || mapId() !== 'zhennan' || !flIs('nsb_dengh')) return;
  const F = nsbFS(), d = day() - (SHL_TIME.minOfDay(S.t) < 240 ? 1 : 0), x = nsbDragX();
  if (F.drag.d !== d) F.drag = { d, n: 0, all: 0, done: 0 };
  if (x !== null) { F.drag.all++; if (Math.abs(P.x - x) <= 3 && Math.abs(P.y - NSB_DRAG.y) <= 2) F.drag.n++; if (F.drag.all === 1) log('鑼聲響起：「火龍來嘍——！」一條十幾個人舉著的火龍從街頭衝了過來。跟緊龍頭！', 'good'); }
  else if (F.drag.all && !F.drag.done && SHL_TIME.minOfDay(S.t) >= NSB_DRAG.t1) {
    F.drag.done = 1;
    if (F.drag.n >= F.drag.all * 0.8) { addItem('nsb_dscale', 1); P.gold += 10; log('火龍收在街東頭，舉龍頭的漢子把一片紅綢鱗塞給你：「跟了全程的，一年不生病！」又給了 10 兩彩頭。', 'good'); }
    else if (F.drag.n) log('火龍收在街尾了。你沒跟緊，舞龍的人沒把你算進去。', 'sys');
  }
}; }
// 火龍：前面一顆龍珠，龍頭（角、眼、鬚、張開的嘴），十節身子一節一節起伏、每節一根竿子，尾巴一節比一節細，最後一撮火尾
const NSB_DRAG_N = 12;
WK_FX.push((now, x0, y0, x1, y1) => {
  if (mapId() !== 'zhennan') return; const x = nsbDragX(); if (x === null) return;
  const dir = nsbDragDir(), base = NSB_DRAG.y * 16 - camy + 4;
  const at = (i) => [(x - dir * i * 0.75) * 16 - camx + 8, base + Math.sin(now / 170 - i * .7) * 5];
  // 龍珠（舉珠的人跑在最前頭，珠子一跳一跳）
  { const [px] = at(-1.6), py = base - 6 + Math.abs(Math.sin(now / 120)) * -5;
    R(vg, 'rgba(255,200,80,.3)', px - 7, py - 7, 14, 14); R(vg, OUT, px - 4, py - 4, 8, 8); R(vg, '#ffd040', px - 3, py - 3, 6, 6); R(vg, '#fff4c0', px - 2, py - 2, 2, 2); R(vg, '#5a3a24', px - 1, py + 4, 2, 10); }
  for (let i = NSB_DRAG_N; i >= 0; i--) {
    const [sx, sy] = at(i), tail = Math.max(0, i - 8), h = i ? 10 - tail * 2 : 12, w = i ? 12 - tail * 2 : 14;
    R(vg, 'rgba(255,140,40,.22)', sx - w / 2 - 3, sy - h / 2 - 3, w + 6, h + 6);
    R(vg, '#5a3a24', sx - 1, sy + h / 2, 2, 12 - (sy - base));   // 舉龍的竿子，竿腳落在街上
    if (i === NSB_DRAG_N) {   // 火尾：三撮往後飄的火苗
      for (let j = 0; j < 3; j++) R(vg, j ? '#f6a030' : '#ffe080', sx - dir * (3 + j * 3) - 1, sy - 3 + j * 2 + Math.round(Math.sin(now / 90 + j) * 1), 3, 2);
      R(vg, OUT, sx - 3, sy - 3, 6, 6); R(vg, '#e8402a', sx - 2, sy - 2, 4, 4); continue;
    }
    if (i) {   // 身子：外框、紅金相間的鱗、背上一排鰭、肚子一條淡金
      R(vg, OUT, sx - w / 2, sy - h / 2, w, h); R(vg, i % 2 ? '#d8382a' : '#e8582a', sx - w / 2 + 1, sy - h / 2 + 1, w - 2, h - 2);
      for (let j = 0; j < w - 4; j += 3) R(vg, '#f6d04a', sx - w / 2 + 2 + j, sy - h / 2 + 2 + (j % 2), 2, 1);
      R(vg, '#ffe8a0', sx - w / 2 + 1, sy + h / 2 - 3, w - 2, 1);
      R(vg, '#2a8a5a', sx - 1, sy - h / 2 - 3, 3, 3); R(vg, OUT, sx - 1, sy - h / 2 - 3, 3, 1);
      continue;
    }
    // 龍頭
    const hx = sx + dir * 2, hy = sy - 2;
    R(vg, OUT, hx - 7, hy - 6, 15, 13); R(vg, '#e8402a', hx - 6, hy - 5, 13, 11);
    R(vg, '#f6d04a', hx - 6, hy - 5, 13, 2);   // 額頭金邊
    R(vg, OUT, hx - dir * 3 - 1, hy - 11, 2, 6); R(vg, OUT, hx - dir * 6 - 1, hy - 10, 2, 5);   // 兩支角
    R(vg, '#fff1b0', hx - dir * 3 - 1, hy - 11, 1, 1); R(vg, '#fff1b0', hx - dir * 6 - 1, hy - 10, 1, 1);
    R(vg, '#fff1b0', hx + dir * 2 - 1, hy - 3, 3, 3); R(vg, OUT, hx + dir * 3 - (dir > 0 ? 0 : 1), hy - 2, 1, 1);   // 眼
    const jaw = Math.round(1 + Math.abs(Math.sin(now / 200)) * 2);   // 嘴一開一合
    R(vg, OUT, hx + dir * 5 - (dir > 0 ? 0 : 5), hy + 2, 6, 2 + jaw); R(vg, '#f6d04a', hx + dir * 5 - (dir > 0 ? 0 : 4), hy + 2, 4, 1);
    R(vg, '#a82020', hx + dir * 5 - (dir > 0 ? -1 : 3), hy + 3, 3, jaw);
    for (let j = 0; j < 2; j++) R(vg, '#ffd070', hx + dir * (8 + j * 2 + ((now / 80 + j) % 2)), hy + 1 + j * 3, 2, 1);   // 鬚
    R(vg, '#5a3a24', sx - 1, sy + 6, 2, 12 - (sy - base));
  }
});

/* ---------- 開洋祭：搶頭香 ---------- */
const NSB_RACE = { from: [84, 46], to: [44, 9], rope: [51, 30], top: [45, 12], runners: [['漲水生', 0.85, '阿漲的大兒子'], ['何小舵', 0.95, '船行的小夥計'], ['阿貝', 1.05, '海婆的孫子']] };   // 三個人真的在路上跑（nsb_evt.js nsbRunSync）
function nsbRaceLen() { const p = findPath(null, NSB_RACE.from[0], NSB_RACE.from[1], NSB_RACE.to[0], NSB_RACE.to[1], 40000); return p ? p.length : 90; }
function nsbRaceStart() {
  const F = nsbFS(), L = nsbRaceLen(); F.race = { y: nsbYear(), t0: S.t, L, done: 0, win: 0, told: 0 };
  log(`搶頭香開跑！從祭海台到望海石下的香爐。大路約 ${L} 步——跑得最快的那個小夥子，大概 ${Math.round(L * 2 * 0.85)} 分就到。山腳有道繩梯。`, 'sys');
}
const nsbRaceT = (i) => { const F = nsbFS(); return F.race.t0 + Math.round(F.race.L * 2 * NSB_RACE.runners[i][1]); };
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); const F = S && S.nsb && S.nsb.fl; if (!F || !F.race || F.race.y !== nsbYear() || F.race.done) return;
  for (let i = F.race.told || 0; i < 3 && S.t >= nsbRaceT(i); i++) { F.race.told = i + 1; if (mapId() === 'zhaoyao') log(`遠遠聽見鑼響：${NSB_RACE.runners[i][2]}${NSB_RACE.runners[i][0]}到香爐了。`, i ? 'sys' : 'bad'); }
  if (F.race.told >= 3) { F.race.done = 1; log('三個人都到了。今年的頭香不是你的。', 'bad'); }
}; }
Object.assign(ODEF[O.NSB_INCENSE], {
  use(x, y, k) {
    const F = nsbFS(); if (!flIs('nsb_kaiy') || F.race.y !== nsbYear() || F.race.done) return UI.info('香爐', '石下一座銅香爐，爐灰是今年開洋祭的。');
    F.race.done = 1; OVAR[k] = 1;
    if (!F.race.told) { F.race.win = 1; addItem('nsb_xiang', 1); addItem('zy_scallop', 2); P.gold += 15; facRep('star', 1, '搶到開洋頭香'); log('你第一個把香插進爐裡！鑼聲從山下傳上來：「頭香——招搖的！」老舵公後來送上來一個紅香包、兩包乾貝和 15 兩。', 'good'); }
    else log(`你把香插進爐裡，已經是第 ${F.race.told + 1} 個了。`, 'sys');
    UI.refresh();
  },
  hint() { return { how: '撞上去', act: '上香', t: '', st: '開洋祭頭香', off: false }; }
});
Object.assign(ODEF[O.NSB_ROPE], {
  use() {
    UI.choice('繩梯', '山腳的石壁上垂著一道漁家掛的繩梯，攀上去就是望海石下。比走大路近得多，就是陡。', [['攀上去（6 分）', () => { if (!passTime(6, {})) return; P.x = NSB_RACE.top[0]; P.y = NSB_RACE.top[1]; P._path = null; const q = freeNear(P.x, P.y); if (q && !passable(P.x, P.y)) { P.x = q[0]; P.y = q[1]; } log('你手腳並用攀上石壁，翻過最後一階，望海石就在眼前。'); UI.refresh(); }], ['算了']]);
  },
  hint() { return { how: '撞上去', act: '攀繩梯', t: '', st: '近路', off: false }; }
});

/* ---------- 開洋祭：龍舟（節奏小遊戲） ---------- */
MGAME_KIND.nsb_row = 'nsb_row'; MGAME_TITLE.nsb_row = '划龍舟'; MGAME_HINT.nsb_row = '鼓點落到白線上時按空白鍵（六下）';
MGK.nsb_row = {
  init(g) { g.beats = [0.7, 1.3, 1.9, 2.5, 3.1, 3.7].map((b, i) => b + (i % 2 ? 0.05 : 0)); g.hit = []; g.i = 0; },
  pos(b, t) { return 20 + (b - t) * 60; },
  tick(g, t) { while (g.i < g.beats.length && t > g.beats[g.i] + 0.18) { g.hit.push(0); g.i++; } if (g.i >= g.beats.length) this.end(g); },
  end(g) { const n = g.hit.filter(Boolean).length; g.n = n; g.res = n >= 5 ? '好' : n >= 3 ? '普' : '差'; },
  key(g, code, t) { if (code !== 'Space' && code !== 'Enter') return; if (g.i >= g.beats.length) return; const d = Math.abs(t - g.beats[g.i]); if (d <= 0.18) { g.hit.push(1); g.i++; g.fl = t; } else if (d < 0.4) { g.hit.push(0); g.i++; } if (g.i >= g.beats.length) this.end(g); },
  draw(x, g, t) {
    x.fillStyle = '#2a5a7a'; x.fillRect(0, 0, MGW, MGH); x.fillStyle = '#4a8ab0'; for (let i = 0; i < 8; i++) x.fillRect(((i * 17 - t * 40) % 130 + 130) % 130 - 10, 30 + (i % 3) * 3, 6, 1);
    x.fillStyle = '#c8402e'; x.fillRect(4, 22, 60, 6); x.fillStyle = '#f2d040'; x.fillRect(4, 22, 60, 1);   // 船
    for (let i = 0; i < 5; i++) { x.fillStyle = '#d8b898'; x.fillRect(10 + i * 10, 18, 3, 4); x.fillStyle = '#8a6a44'; const up = g.fl && t - g.fl < 0.2; x.fillRect(11 + i * 10 + (up ? 2 : 0), 24, 1, up ? 4 : 8); }
    x.fillStyle = '#f4f0e4'; x.fillRect(20, 2, 1, 14);   // 白線
    if (g.idle) return;
    for (let i = g.i; i < g.beats.length; i++) { const px = Math.round(this.pos(g.beats[i], t)); if (px > MGW) continue; x.fillStyle = OUT; x.fillRect(px - 3, 5, 7, 7); x.fillStyle = '#a8302a'; x.fillRect(px - 2, 6, 5, 5); x.fillStyle = '#f2d040'; x.fillRect(px - 1, 7, 3, 1); }
    g.hit.forEach((h, i) => { x.fillStyle = h ? '#7ad06a' : '#d84a3a'; x.fillRect(70 + i * 7, 18, 5, 3); });
  }
};
function nsbRow() {
  const F = nsbFS(); let msg = '';
  const fin = (res) => { if (res === '好') { F.boat = nsbYear(); msg = '你們的船頭第一個撞過了終點的紅繩！鼓手抱住你大喊。船行說了：今年你搭渡船，退兩成船資。'; log('龍舟划贏了！今年從招搖上下的渡船退兩成船資。', 'good'); } else msg = res === '普' ? '節奏還行，可惜慢了半個船身。' : '槳跟鼓點對不上，船在原地打轉。'; renderPanel(); UI.refresh(); };
  openPanel({ render() {
    const g = MGAME && MGAME.panel === this ? MGAME : null;
    requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'nsb_row', idle: 1 }, 0); });
    return { title: '划龍舟<small>開洋祭・跟著鼓點</small>', cls: 'wide',
      body: `<p class="note">紅鼓點落到白線上時按空白鍵。六下中五下就贏。</p><div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${g && !g.res ? MGAME_HINT.nsb_row : ''}</p>${g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">${g.n}／6</b>` : ''}</div>`
        + (msg ? `<p class="say me">${esc(msg)}</p>` : '') + `<div class="acts">${F.boat === nsbYear() ? '' : `<button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>開划（空白鍵）</button>`}<button class="btn ghost" type="button" data-act="close">上岸</button></div>` };
  },
  key(code) { if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); } if ((code === 'Space' || code === 'Enter') && F.boat !== nsbYear()) { this.on.go.call(this); renderPanel(); return true; } return false; },
  on: { go() { if (MGAME || F.boat === nsbYear()) return; msg = ''; const f = nsbF('row') || window.MG_TEST; if (f) return fin(f); mgameStart('nsb_row', 0, (res) => { if (PANEL === this) fin(res); }); } } });
}
{ const FG0 = ferryGo; ferryGo = function (from, to) {
  const zy = [from, to].some(s => FERRY_STOPS[s] && FERRY_STOPS[s].map === 'zhaoyao'), F = S.nsb && S.nsb.fl, cut = zy && F && F.boat === nsbYear(), fare = cut ? ferryLeg(from, to).fare : 0;
  const r = FG0(from, to); if (r !== false && cut) { const b = Math.round(fare * 0.2); P.gold += b; log(`船老大認得你是龍舟上的人，退了你 ${b} 兩。`, 'good'); }
  return r;
}; }
// 牌樓收價好一成
SELL_MULTS.push((e) => (e && e.def === 'zy_crier' && S && flIs('nsb_kaiy') ? 1.1 : 1));

/* ---------- 開洋祭：送船出海 ---------- */
const NSB_SHIPS = [[94, 40, 0], [97, 48, 1], [92, 54, 0], [98, 33, 1]], NSB_SAIL = 600, NSB_GAP = 40;
let NSB_SHIP_OFF = [];
function nsbShipSync() {
  const on = mapId() === 'zhaoyao' && flIs('nsb_kaiy'), m = SHL_TIME.minOfDay(S.t);
  NSB_SHIPS.forEach(([x, y, v], i) => {
    const gone = on && m >= NSB_SAIL + i * NSB_GAP, k = K(x, y), off = NSB_SHIP_OFF.includes(i);
    if (mapId() !== 'zhaoyao') return;
    if (gone && !off && OB[k] === O.ZY_SHIP) { for (let j = 0; j < 4; j++) OB[k + j] = 0; NSB_SHIP_OFF.push(i); }
    else if (!gone && off) { OB[k] = O.ZY_SHIP; OVAR[k] = v; for (let j = 1; j < 4; j++) if (!OB[k + j]) OB[k + j] = O.WIDE; NSB_SHIP_OFF = NSB_SHIP_OFF.filter(q => q !== i); }
  });
}
{ const B0 = MAPS.zhaoyao.build; MAPS.zhaoyao.build = function () { NSB_SHIP_OFF = []; B0(); }; }
WK_SYNC.push(() => { if (mapId() === 'zhaoyao') nsbShipSync(); });
WK_FX.push((now) => {
  if (mapId() !== 'zhaoyao' || !flIs('nsb_kaiy') || !OBJSPR[O.ZY_SHIP]) return; const m = SHL_TIME.minOfDay(S.t) + (now % 2000) / 2000 * 0;
  NSB_SHIPS.forEach(([x, y, v], i) => {
    const dt = m - (NSB_SAIL + i * NSB_GAP); if (dt < 0 || dt > 60) return;
    const s = OBJSPR[O.ZY_SHIP], im = s.v[v % s.v.length][0], sx = (x + dt * 0.3) * 16 - camx + s.ox, sy = y * 16 - camy + s.oy + Math.sin(now / 400 + i) * 1.5;
    vg.globalAlpha = Math.max(0, 1 - dt / 60); vg.drawImage(im, sx, sy); vg.globalAlpha = 1;
  });
});
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (!S || mapId() !== 'zhaoyao' || !flIs('nsb_kaiy') || P._away) return; const m = SHL_TIME.minOfDay(S.t); NSB_SHIPS.forEach((s, i) => { if (m === NSB_SAIL + i * NSB_GAP || m === NSB_SAIL + i * NSB_GAP + 1) log(['頭一條大船起錨了，碼頭上鞭炮響成一片。', '第二條船解了纜，船工在甲板上朝岸上揮手。', '第三條船升起帆，慢慢駛出港口。', '最後一條船也走了，棧橋一下子空了。'][i], 'sys'); }); }; }

/* ---------- 海市拍賣 ---------- */
const NSB_AU = { at: [64, 42], who: [66, 42], from: 960, to: 1080, cut: 0.1,
  buyers: [
    { id: 'zhou', s: '周大官人', n: '抬價的周大官人', face: { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#c8a040', trim: '#c8402e' }, cap: 1.5, want: () => true, say: '「我出！」' },
    { id: 'qian', s: '錢掌櫃', n: '鐵算盤錢掌櫃', face: { head: 'cap', hat: '#3a3a44', hair: '#888', skin: 1, body: 'robe', cloth: '#4a4a5a', hand: 'abacus' }, cap: 1.1, want: () => true, say: '「再加一點，不能更多了。」' },
    { id: 'north', s: '皮帽客', n: '北山皮帽客', face: { head: 'furcap', hat: '#6e4a2e', hair: '#5a4a3a', skin: 0, body: 'furcoat', cloth: '#8a7a66' }, cap: 1.45, want: (id) => /pelt|skin|hide|fur|bone|horn|beast|皮|毛|角|骨/.test(id + (ITEMS[id] || {}).n) || specHome(id) === 'beishan', say: '「這皮，北山用得上。」' },
    { id: 'qgx', s: '奇肱客', n: '奇肱客商', face: { head: 'topknot', hair: '#3a3028', skin: 1, body: 'apron', cloth: '#6a4a32' }, cap: 1.45, want: (id) => /ore|ingot|gear|copper|iron|jade|礦|銅|鐵|玉|機/.test(id + (ITEMS[id] || {}).n) || ITEMS[id] && ITEMS[id].t === 'material', say: '「這東西，奇肱的匠人會喜歡。」' }
  ] };
const nsbXun = () => Math.floor((day() - 1) / 10);
const nsbAuDay = () => nsbF('au') || (day() - 1) % 10 === 4;
const nsbAuOn = () => nsbAuDay() && (nsbF('au') || (SHL_TIME.minOfDay(S.t) >= NSB_AU.from && SHL_TIME.minOfDay(S.t) < NSB_AU.to));
function nsbAuLots() {
  const x = nsbXun(), imp0 = nsbImports(x * 7 + 3).filter(id => ITEMS[id]), imp = imp0.filter(id => ITEMS[id].v >= 12 && ITEMS[id].t !== 'food').length >= 3 ? imp0.filter(id => ITEMS[id].v >= 12 && ITEMS[id].t !== 'food') : imp0, pool = imp.concat(['hs2_pearl', 'nsb_compass', 'zy_sachet'].filter(id => ITEMS[id]));
  const n = 3 + Math.floor(h2(x, 1, 6270) * 3), out = [];
  for (let i = 0; out.length < n && i < 40; i++) { const id = pool[Math.floor(h2(x, i + 2, 6271) * pool.length)]; if (!out.includes(id)) out.push(id); }
  return out;
}
const nsbAuS = () => { const s = nsbS().au, x = nsbXun(); if (!s[x]) s[x] = { sold: [], mine: 0 }; for (const k in s) if (+k < x - 1) delete s[k]; return s[x]; };
const nsbVal = (id) => Math.max(4, (ITEMS[id] && ITEMS[id].v) || 4);
// 這件東西每個買家最多出到多少（每旬每件固定）
function nsbCaps(id, salt) { return NSB_AU.buyers.map((b, i) => (b.want(id) ? Math.round(nsbVal(id) * b.cap * (0.85 + h2(nsbXun(), i * 31 + salt, 6272) * 0.3)) : 0)); }
// 你不出了：最高的買家用「第二高＋一口」買走
function nsbAuSettle(caps, cur) { const order = caps.map((c, i) => [c, i]).filter(([c]) => c >= cur).sort((a, b) => b[0] - a[0]); if (!order.length) return null; return { i: order[0][1], p: Math.max(cur, Math.min(order[0][0], order[1] ? order[1][0] + nsbStep(cur) : cur)) }; }
const nsbStep = (p) => Math.max(1, Math.round(p * 0.1));
Object.assign(ODEF[O.NSB_AUCT], {
  use() { if (!nsbAuOn()) return UI.info('拍賣台', `天星貨棧的海市拍賣：每旬第 5 天 16:00–18:00。${nsbAuDay() ? '今天就有，時辰還沒到或已經散了。' : `下一場在第 ${day() + ((14 - (day() - 1) % 10) % 10)} 天。`}`); nsbAuOpen(); },
  hint() { return { how: '撞上去', act: '看拍賣', t: '', st: nsbAuOn() ? '正在拍' : '每旬第 5 天傍晚', off: !nsbAuOn() }; }
});
function nsbAuOpen() {
  const A = nsbAuS(), lots = nsbAuLots(); let cur = null, msg = '', pick = 0;
  const face = (b) => `<img class="nsb-face" src="${faceURL(b.face)}" alt="" width="32" height="32">`;
  const start = (i) => { const id = lots[i]; cur = { i, id, p: Math.round(nsbVal(id) * 0.6), lead: -1, caps: nsbCaps(id, i), mine: 0 }; msg = `拍賣人一敲木槌：「${ITEMS[id].n}，底價 ${cur.p} 兩！」`; };
  // 你出了價：還出得起的買家裡挑一個跟
  const answer = () => { const nx = cur.p + nsbStep(cur.p), cand = cur.caps.map((c, i) => [c, i]).filter(([c, i]) => c >= nx && i !== cur.lead); if (!cand.length) return false;
    const [, i] = cand.sort((a, b) => b[0] - a[0])[Math.floor(rnd() * Math.min(2, cand.length))]; cur.p = nx; cur.lead = i; msg = `${NSB_AU.buyers[i].n}舉牌：${NSB_AU.buyers[i].say}（${nx} 兩）`; return true; };
  const sell = (who, p) => { A.sold.push(cur.i); if (who < 0) { P.gold -= p; addItem(cur.id, 1); msg = `木槌落下：「${ITEMS[cur.id].n}，${p} 兩，歸這位客官！」`; log(`你在海市拍賣標下了${ITEMS[cur.id].n}（${p} 兩）。`, 'good'); } else msg = `木槌落下：${ITEMS[cur.id].n}讓${NSB_AU.buyers[who].n}以 ${p} 兩標走了。`; cur = null; nextLot(); UI.refresh(); };
  const nextLot = () => { for (let k = 1; k <= lots.length; k++) { const j = (pick + k) % lots.length; if (!A.sold.includes(j)) { pick = j; return; } } };   // 落槌之後游標跳到下一件沒拍的（鍵盤連著拍）
  openPanel({ render() {
    const left = lots.map((id, i) => ({ ic: itemIconURL(id), n: ITEMS[id].n, br: A.sold.includes(i) ? '已拍' : '約' + nsbVal(id), act: 'lot', arg: i, sel: cur ? cur.i === i : pick === i, dim: A.sold.includes(i), tip: ITEMS[id].desc }));
    const buyers = NSB_AU.buyers.map((b, i) => `<span class="nsb-buyer${cur && cur.lead === i ? ' lead' : ''}${cur && !cur.caps[i] ? ' dim' : ''}" title="${b.n}">${face(b)}<small>${b.s}</small></span>`).join('');
    let mid = '';
    if (cur) mid = `<div class="nsb-bid"><img src="${itemIconURL(cur.id)}" width="48" height="48" alt=""><b>${ITEMS[cur.id].n}</b><span class="big">${cur.p} 兩</span><span>${cur.lead < 0 ? (cur.mine ? '你領先' : '還沒人出') : NSB_AU.buyers[cur.lead].n + '領先'}</span></div>`
      + `<div class="acts"><button class="btn" type="button" data-act="bid"${P.gold < cur.p + nsbStep(cur.p) || cur.mine ? ' disabled' : ''}>⬆ 出 ${cur.p + nsbStep(cur.p)} 兩（空白鍵）</button><button class="btn ghost" type="button" data-act="pass">${cur.mine ? '✔ 等落槌' : '✋ 不跟了'}（X）</button></div>`;
    else mid = `<div class="acts"><button class="btn" type="button" data-act="open"${A.sold.includes(pick) || A.sold.length >= lots.length ? ' disabled' : ''}>🔨 開拍：${ITEMS[lots[pick]].n}（空白鍵・←→ 換一件）</button><button class="btn ghost" type="button" data-act="consign"${A.mine ? ' disabled' : ''}>📦 交一件上拍${A.mine ? '（這場交過了）' : '（抽一成・C）'}</button></div>`;
    return { title: '海市拍賣<small>天星貨棧前・每旬一場</small>', cls: 'wide nsb-au', body: `<div class="nsb-buyers">${buyers}</div>${cellsHTML(left, 1)}${mid}${msg ? `<p class="say">${esc(msg)}</p>` : ''}<p class="note">你身上 ${P.gold} 兩。</p>` };
  },
  // 鍵盤：←→ 挑貨、空白／Enter 開拍或出價、X 不跟了（領先時＝等落槌）、C 交一件上拍
  key(code) {
    const go = (a, arg) => { const b = panelEl.querySelector(`[data-act="${a}"]`); if (b && b.disabled) return true; this.on[a].call(this, arg); renderPanel(); return true; };
    if ((code === 'ArrowLeft' || code === 'ArrowRight') && !cur) { pick = (pick + (code === 'ArrowLeft' ? lots.length - 1 : 1)) % lots.length; renderPanel(); return true; }
    if (code === 'Space' || code === 'Enter') return go(cur ? 'bid' : 'open');
    if (code === 'KeyX' && cur) return go('pass');
    if (code === 'KeyC' && !cur) return go('consign');
    return false;
  },
  on: {
    lot(i) { if (!cur) pick = +i; },
    open() { if (cur || A.sold.includes(pick)) return; start(pick); },
    bid() { if (!cur || cur.mine) return; const p = cur.p + nsbStep(cur.p); if (P.gold < p) return; cur.p = p; cur.lead = -1; cur.mine = 1; msg = `你舉牌：${p} 兩。`;
      if (answer()) { cur.mine = 0; return; } sell(-1, cur.p); },
    pass() { if (!cur) return; if (cur.mine) { sell(-1, cur.p); return; } const r = nsbAuSettle(cur.caps.map((c, i) => (i === cur.lead ? Math.max(c, cur.p) : c)), cur.p); if (r) sell(r.i, r.p); else { A.sold.push(cur.i); msg = `沒人要，${ITEMS[cur.id].n}流拍了。`; cur = null; nextLot(); } },
    consign() { if (A.mine) return; const inv = P.inv.map((it, i) => [it, i]).filter(([it]) => ITEMS[it.id] && it.id !== 'gold' && ['valuable', 'goods', 'material'].includes(ITEMS[it.id].t) && !it.eq);
      if (!inv.length) { msg = '身上沒有能拍的東西（寶物、貨物、材料）。'; renderPanel(); return; }
      UI.choice('交一件上拍', '天星抽一成。買家看貨出價，沒人要就退給你。', inv.slice(0, 8).map(([it]) => [`${ITEMS[it.id].n}（行情約 ${nsbVal(it.id)} 兩）`, () => nsbConsign(it.id)]).concat([['算了']])); }
  } });
}
function nsbConsign(id) {
  const A = nsbAuS(); if (!countItem(id)) return; A.mine = 1;
  const caps = nsbCaps(id, 99), r = nsbAuSettle(caps, Math.round(nsbVal(id) * 0.6));
  if (!r) { log(`${ITEMS[id].n}沒人出價，退回給你。`, 'sys'); UI.refresh(); return; }
  takeItems(id, 1); const get = Math.round(r.p * (1 - NSB_AU.cut)); P.gold += get;
  log(`${NSB_AU.buyers[r.i].n}以 ${r.p} 兩標下你的${ITEMS[id].n}，扣掉天星的一成，你拿到 ${get} 兩。`, 'good'); UI.refresh();
}
// 拍賣台與拍賣人：拍賣日才擺
DEF.nsb_auct = { id: 'nsb_auct', n: '天星的拍賣人', role: '海市拍賣', job: 'trader', temper: 'frank', lvl: 3, per: 4, pos: NSB_AU.who, sched: [[0, NSB_AU.who[0], NSB_AU.who[1], 0]],
  look: flL({ head: 'futou', hair: '#222', skin: 1, body: 'robe', cloth: '#2f4a7a', trim: '#f2d040', hand: 'book' }), lines: ['「海市拍賣，價高者得！」', '「好貨不等人。」'] };
AFF_GIFT.nsb_auct = GIFT_JOB.trader;
WK_SYNC.push(() => {
  if (mapId() !== 'zhaoyao') return; const k = K(...NSB_AU.at), on = nsbAuOn();
  if (on && OB[k] === 0) { OB[k] = O.NSB_AUCT; OB[k + 1] = O.WIDE; } else if (!on && OB[k] === O.NSB_AUCT) { OB[k] = 0; if (OB[k + 1] === O.WIDE) OB[k + 1] = 0; }
  const e = S.ents.find(x => x.def === 'nsb_auct');
  if (on && !e) { const m = mkNpc(DEF.nsb_auct); placeNear(m, ...NSB_AU.who); S.ents.push(m); } else if (!on && e && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
});
Object.assign(HB, { nsb_au: ['ui_coin', '看拍賣'] });
WK_TALK.push((e) => (e.def === 'nsb_auct' ? [{ act: 'nsb_au', label: '看拍賣', extra: '3–5 件舶來品', dis: !nsbAuOn() }] : []));
WK_ON.nsb_au = function () { closePanel(); headClose(); nsbAuOpen(); };
document.head.insertAdjacentHTML('beforeend', '<style>.nsb-buyers{display:flex;gap:8px;margin:4px 0 8px}.nsb-buyer{display:flex;flex-direction:column;align-items:center;padding:2px 4px;border:1px solid #3a3a44;border-radius:4px}.nsb-buyer.lead{border-color:#f2d040;background:rgba(242,208,64,.12)}.nsb-buyer.dim{opacity:.35}.nsb-buyer img{image-rendering:pixelated}.nsb-bid{display:flex;align-items:center;gap:10px;margin:8px 0}.nsb-bid img{image-rendering:pixelated}.nsb-bid .big{font-size:1.4em;color:#f2d040}</style>');
