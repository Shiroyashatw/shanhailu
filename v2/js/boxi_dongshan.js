'use strict';
/* V2-9H 東山與海內海外的玩：投壺、射覆（鎮東城）、齒輪匣、飛車賽（奇肱國）、押魚與骰寶（黑水渡）；三身國不擺賭（客棧掌櫃一句話）。
 * 一律用 9A 的底（boxi.js）登記：同一個面板、同一套收攤上限與記錄。畫在 art_boxi_dongshan.js。
 * 手藝玩法（投壺、射覆）照 boxi_race.js「自己下場」的做法：場子的 own 開局（扣注、走時間、把這一局放進 BXA.live、回 null 讓 boxiPlay 先不記帳），
 *   面板忙著的時候按鍵交給玩法的 key（空白鍵、數字鍵、點畫面），玩完 bdEnd 付錢、寫訊息、叫 boxiRec 記帳。
 *   ACT_FAST（不演動畫）或 window.BOXI_AIM 有給：開局當下照那種按法一口氣算完——投壺 'smart'（按得準）／'mash'（亂按）／[[力道, 準頭]…]；
 *   射覆 'smart'（看一句就猜中）／'mash'（看一句亂猜）／{ hint 看幾句, pick 選第幾個 }。
 * 純運氣的（齒輪匣、飛車賽、押魚、骰寶）結果在按下去那一刻就定了，畫面只是演出來；報酬率寫在各段（測試用固定種子跑一萬局）。
 * 測試塞結果：window.BOXI_FIX = [結果…]，一局拿一個——投壺 { op: [對手五支的分] }、射覆 { q: 題號 }、齒輪匣 ['gear', …四個]、飛車賽 [名次表]、押魚 0–3。
 * 存檔：都在 S.boxi.site 各場子今天的狀態裡（bxSt）：投壺 rwS/rwJ 拿過獎的那天；射覆 okD/ok 今天猜中幾題；齒輪匣 last 上一把、lk 上一把是鎖輪拉的。缺了照沒有算。
 * 物件 7320–7359（在 art_boxi_dongshan.js）。划拳由 9D 做成各地通用，黑水渡客店那一桌等主線合併時接（見回報）。 */

/* ---------- 手藝玩法的共用：開局、收尾、按鍵與點畫面 ---------- */
function bdStart(sid, gid, bet, live) {
  P.gold = bxR2(P.gold - bet); passTime(BX.G[gid].mins, { safe: 1 });
  Object.assign(live, { sid, gid, bet });
  Object.assign(BXA, { res: null, live, t0: performance.now(), done: false });
  const aim = window.BOXI_AIM; if (!casAnimOn() || aim) BX.G[gid].auto(live, aim || 'smart');
  UI.refresh(); return null;   // boxiPlay 拿到 null 就不記帳：等玩完 bdEnd 記
}
function bdEnd(L, ret, txt, out) {
  const g = BX.G[L.gid]; ret = bxR2(ret); P.gold = bxR2(P.gold + ret);
  log(`${g.n}：${txt}${ret > 0 ? `，拿回 ${ret} 兩` : `，輸了 ${L.bet} 兩`}。`, ret > L.bet ? 'good' : ret < L.bet ? 'bad' : '');
  boxiRec(L.sid, L.gid, L.bet, ret);
  Object.assign(BXA, { live: null, res: { ret, txt, out }, done: true });
  save(); UI.refresh(); if (PANEL && PANEL.boxi) renderPanel();
}
{ const O0 = boxiOpen; boxiOpen = function (sid, gid) {
  BXA.live = null; O0.apply(this, arguments); const g = BX.G[gid];
  if (g.key && PANEL) { const k0 = PANEL.key; PANEL.key = function (c) { if (BXA.live && bxBusy()) { g.key(BXA.live, c, performance.now()); return true; } return k0.call(this, c); }; }
}; }
// 點面板上那塊畫：手藝玩法當作按了一下（射覆照點到哪個選項）
document.addEventListener('pointerdown', (ev) => {
  const cv = ev.target; if (!(cv instanceof HTMLCanvasElement) || !cv.classList.contains('casv') || !PANEL || !PANEL.boxi || !BXA.live || !bxBusy()) return;
  const g = BX.G[BXA.live.gid], r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * +cv.dataset.w, y = (ev.clientY - r.top) / r.height * +cv.dataset.h;
  if (g.click) g.click(BXA.live, x, y, performance.now()); else if (g.key) g.key(BXA.live, 'Space', performance.now());
});
const bdPress = (c) => c === 'Space' || c === 'Enter';

/* ================= 投壺（鎮東客店的廳裡） ================= */
// 一支箭：先定力道（力道條來回走），再定準頭（準星左右晃）。力道差太多落在壺前或壺後；力道對了，準頭在正中進壺口兩分、偏到兩邊的耳上掛住一分。
// 對手的五支開局就擲好（文士進壺三成八、掛耳一成四；什長五成二、一成四）；你跟對手輪流投，五支比總分，贏拿回兩倍、平手退回。
// 報酬率（測試一萬局）：按得準（力道差 ±0.07、準頭差 ±0.11 的常態）對文士約 1.66 倍、對什長約 1.38 倍；亂按對文士 7%、對什長 2%。場子一天淨贏 30 兩收攤。
const TH = { pow: 0.72, pw: 0.1, mouth: 0.16, ear: [0.27, 0.39], pp: 1600, ap: 2000, fly: 750 };   // 準頭一趟 1 秒：手慢 50 毫秒差 0.1，還在壺口裡
const TH_TXT = { in: '入壺！兩分', ear: '掛在壺耳・一分', short: '太輕，落在壺前', long: '太重，飛過了壺', off: '偏了' };
const THO = { shi: { n: '文士柳硯秋', m: 0.38, e: 0.14 }, jun: { n: '什長石磐', m: 0.52, e: 0.14 } };
const thBar = (t, per) => { const u = (t / (per / 2)) % 2; return u < 1 ? u : 2 - u; };   // 0→1→0 來回
function thScore(p, a) {
  if (p < TH.pow - TH.pw) return { p, a, sc: 0, why: 'short' };
  if (p > TH.pow + TH.pw) return { p, a, sc: 0, why: 'long' };
  const d = Math.abs(a); return { p, a, sc: d <= TH.mouth ? 2 : d >= TH.ear[0] && d <= TH.ear[1] ? 1 : 0, why: d <= TH.mouth ? 'in' : d >= TH.ear[0] && d <= TH.ear[1] ? 'ear' : 'off' };
}
const thGauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
// 一支箭的兩下：smart 按得準、mash 亂按
const thAim = (mode, r) => mode === 'mash' ? [r(), r() * 2 - 1] : [TH.pow + thGauss(r) * 0.07, thGauss(r) * 0.11];
// 對手的一支：照他的準頭擲；沒中的照樣畫一個落點
function thOpp(o, r, sc) {
  const u = r(); sc = sc !== undefined ? sc : u < o.m ? 2 : u < o.m + o.e ? 1 : 0;
  if (sc === 2) return { p: TH.pow, a: 0, sc, why: 'in' }; if (sc === 1) return { p: TH.pow, a: r() < 0.5 ? -0.3 : 0.3, sc, why: 'ear' };
  const w = ['short', 'long', 'off'][Math.floor(r() * 3)]; return { p: w === 'short' ? 0.5 : w === 'long' ? 0.95 : TH.pow, a: 0.6, sc: 0, why: w };
}
const thSum = (L) => L.reduce((a, s) => a + s.sc, 0);
const thRet = (me, op, bet) => (thSum(me) > thSum(op) ? bet * 2 : thSum(me) === thSum(op) ? bet : 0);
boxiGame('touhu', {
  n: '投壺', luck: 0, mins: 20, bet: [1, 5], ms: 1e9, cv: [880, 300],
  rule: ['五支箭跟對手輪流投：按一下空白鍵定力道（停在綠的那段），再按一下定準頭。', '投進壺口兩分、掛在壺耳一分；五支比總分，贏的拿回兩倍彩頭，輸的罰酒一杯。', '鎮東城講規矩，不叫賭叫「彩頭」：押得小。贏什長有青龍軍聲望、贏文士城裡人緣（一天各一次）。'],
  picks: () => Object.entries(THO).map(([id, o]) => ({ id, n: `跟${o.n}投`, ic: bxdOppURL(id), tip: id === 'jun' ? '青龍營的什長，收操以後（17 點）才來，手很準' : '城裡的文士，天天在客店陪人投壺，手一般' })),
  key(L, c, now) {
    if (!bdPress(c)) return;
    if (L.ph === 'pow') { L.p = thBar(now - L.ts, TH.pp); L.ph = 'aim'; L.ts = now; }
    else if (L.ph === 'aim') { L.me.push(thScore(L.p, thBar(now - L.ts, TH.ap) * 2 - 1)); L.ph = 'fly'; L.fl = now; }
  },
  // 畫面每一格推一下：你的箭飛完換對手，對手的飛完換你；五輪投完結算
  step(L, now) {
    if (L.ph === 'fly' && now - L.fl >= TH.fly + 450) { L.on++; L.ph = 'opp'; L.fl = now; }
    else if (L.ph === 'opp' && now - L.fl >= TH.fly + 450) { if (L.me.length >= 5) thEnd(L); else { L.ph = 'pow'; L.ts = now; } }
  },
  auto(L, aim) { const r = () => rnd(); for (let i = 0; i < 5; i++) { const [p, a] = Array.isArray(aim) ? aim[i] : thAim(aim, r); L.me.push(thScore(p, a)); } L.on = 5; thEnd(L); },
  draw(g, W, H, now, A) { if (A.live && A.live.gid === 'touhu') this.step(A.live, now); bxdDrawTouhu(g, W, H, now, A); }
});
function thEnd(L) {
  const st = bxSt(L.sid), o = THO[L.opp], a = thSum(L.me), b = thSum(L.op), ret = thRet(L.me, L.op, L.bet);
  if (a > b) {
    if (L.opp === 'jun' && st.rwJ !== day()) { st.rwJ = day(); facRep('qinglong', 1, '投壺贏了青龍營的什長'); }
    if (L.opp === 'shi' && st.rwS !== day()) { st.rwS = day(); favorAdd(1, '投壺贏了城裡的文士', 'zhendong'); }
  }
  bdEnd(L, ret, `五支箭你 ${a} 分、${o.n} ${b} 分，${a > b ? '你贏了' : a === b ? '平手' : '你輸了，罰酒一杯'}`, { me: L.me, op: L.op, opp: L.opp });
}
const TH_AT = [38, 48];
boxiSite('zd_touhu', {
  n: '鎮東客店', map: 'zhendong', at: [TH_AT], games: ['touhu'], hours: [10, 22], bet: [1, 5], cap: 30, big: 0,
  put: [[TH_AT[0], TH_AT[1], O.BXD_POT]],
  npc: { id: 'zd_thshi', n: '柳硯秋', role: '鎮東客店・陪人投壺的文士', job: 'scholar', look: { head: 'futou', hair: '#2a2622', skin: 1, body: 'robe', cloth: '#3a5a58', trim: '#c8c0a0' },
    pos: [39, 48], fx: -1, lines: ['「投壺是禮，不是賭。彩頭小，罰酒大。」', '「力道先定，再看準頭。急不得。」', '「掛在壺耳也算一分，別嫌少。」', '「什長收了操才來，他的手穩，你小心。」'] },
  own: { touhu(bet, pick) {
    if (pick === 'jun' && !S.ents.some(e => e.def === 'zd_thjun' && !e.dead)) { log('什長石磐收操以後（17 點）才來。先跟柳先生投。', 'bad'); return null; }
    const r = () => rnd(), f = bxFix(), o = THO[pick]; return bdStart('zd_touhu', 'touhu', bet, { opp: pick, me: [], op: [0, 1, 2, 3, 4].map(i => thOpp(o, r, f && f.op ? f.op[i] : undefined)), on: 0, ph: 'pow', ts: performance.now() }); } }
});
// 什長：收操以後來客店（沒有自己的場子格子，只借這個登記讓人照時辰來去）
boxiSite('zd_touhu_jun', { n: '鎮東客店', map: 'zhendong', at: [], games: ['touhu'], hours: [17, 22],
  npc: { id: 'zd_thjun', n: '石磐', role: '青龍營什長・收操後來投壺', job: 'soldier', look: { head: 'short', hair: '#1a1816', skin: 2, body: 'tunic', cloth: '#2e5a4a', pants: '#2a2622' },
    pos: [40, 48], fx: -1, lines: ['「營裡的規矩：投壺不許押大。」', '「五支裡進四支，才算手穩。」', '「贏了我？那明天營裡要傳開了。」'] } });
Object.assign(ODEF[O.BXD_POT], { use: boxiUse, hint: boxiHint });

/* ================= 射覆（鎮東城經閣外的石桌） ================= */
// 碗底下蓋一樣世界裡真的有的東西（物品表），三句提示：哪裡出的、拿來做什麼、長什麼樣；四選一。押 2 兩，看一句猜中拿回 6、兩句 4、三句 3。
// 一天三題（老學究只出三題），三題全中送一張經文拓本。亂猜（看一句）回收約七成半；知道的人一天最多淨賺 12 兩。
const SF = { pay: [6, 4, 3], gift: 'zd_tuo', per: 3 };
const SF_Q = [
  ['herb_zx', '山路邊、田埂上都長', '搗爛了敷在傷口上止血', '細長的綠葉，揉了有股青草味'],
  ['ore_cu', '礦坑裡挖出來的', '打銅器、鑄錢、做機關的料', '一塊帶紅光的礦石'],
  ['beast_core', '殺了異獸，從牠肚子裡取的', '煉藥、做法器的好料，值錢', '一顆圓珠子，裡頭像有東西在轉'],
  ['salt', '海邊曬的，或是井裡熬的', '醃菜、醃肉，做菜少不了', '一包灰白的粗顆粒'],
  ['tea', '山坡上採的葉子曬的', '熱水一沖，喝了提神', '一包捲曲的乾葉'],
  ['tinder', '雜貨攤都有賣', '一吹就著，野外生火用', '一截竹筒，蓋子一拔就冒煙'],
  ['tarp', '商旅背簍裡常備的', '下雨天在野外撐起來擋雨', '一大塊抹了桐油的布，摸起來滑'],
  ['bedroll', '出遠門的人都帶一捲', '野外睡覺墊在身下', '一捲棉被加一張草蓆，用繩子綁著'],
  ['ginger', '田裡挖的根', '煮湯驅寒、做藥的引子', '一塊黃黃的、長得像手指頭的根'],
  ['mint', '水邊、園子裡長', '泡水喝清涼，也拿來驅蟲', '小小的綠葉，一揉滿手涼味'],
  ['snake_skin', '草叢裡撿的，蛇留下的', '入藥', '一條半透明、帶鱗紋的薄皮'],
  ['wine', '酒坊釀的', '喝了暖身，也拿來泡藥', '一罈封了泥的東西，搖起來有水聲'],
  ['honey', '山裡的蜂巢割下來的', '甜的，配藥、做點心', '一小罐黏稠的金黃色'],
  ['waterskin', '皮匠縫的', '出遠門裝水', '一只鼓鼓的皮袋，口上有塞子'],
  ['jiang', '豆子發的，缸裡曬的', '調味，做菜下一勺就香', '一小罐黑褐色、稠稠的東西'],
  ['sinew', '從獸腿上剝下來的', '做弓弦、縫皮甲', '一條曬乾的、韌韌的白色長條'],
  ['meteor', '天上掉下來的', '打好兵器的稀罕料', '一塊沉得出奇、表面坑坑洞洞的黑鐵'],
  ['pickaxe', '鐵匠打的', '敲石頭、挖礦', '一頭尖、一頭扁的鐵頭，裝在長木柄上'],
  ['trap', '獵戶常備的', '放在獸徑上，夾住野獸', '兩片帶齒的鐵，中間一根彈簧'],
  ['lantern', '雜貨鋪、天星分號都賣', '夜裡走路照亮', '一個有提把的小籠子，裡面有燈芯'],
  ['huangzhi', '紙坊做的，染了色', '畫符用的', '一疊黃澄澄的紙'],
  ['zhusha', '礦裡出的紅石磨的', '畫符、入藥、做紅墨', '一小包鮮紅的細粉'],
  ['ink', '松煙做的', '寫字、畫圖', '一塊黑亮的小方塊，上面壓著字'],
  ['bark', '從樹上剝下來的', '入藥、搓繩子、編東西', '一片乾硬、裂著紋路的褐色片子'],
  ['bow', '弓匠用木頭與筋做的', '射箭打獵', '一根彎彎的木頭，兩頭綁著一條弦'],
  ['buckler', '木匠做、鐵匠包邊', '打架時擋在身前', '一塊圓圓的木板，背面有把手'],
  ['straw', '鄉下人自己編的', '下雨天穿戴著不淋濕', '一件草編的披衣，加一頂尖頂的帽子'],
  ['boots', '鞋匠縫的', '走遠路穿的', '一雙高筒的皮東西，底是厚的'],
  ['jade', '玉匠雕的', '掛在腰上，說是保平安', '一塊溫潤的綠石頭，鑽了一個孔穿繩'],
  ['ring', '銅匠打的', '戴在手指上', '一個小小的銅圈'],
  ['egg', '雞窩裡撿的', '煮的、煎的、蒸的都好吃', '橢圓的、白白的，一敲就破'],
  ['berry', '山裡的矮叢上摘的', '酸酸甜甜，路上解渴', '一把紅紫色的小圓果子'],
  ['wheat', '田裡割的', '磨了粉做餅', '一束金黃色、頭上沉甸甸的稈子'],
  ['relic_mid', '古墓或老宅裡翻出來的', '以前照人用的，現在拿去賣', '一面圓圓的銅，背後有花紋'],
  ['relic_hi', '古墓裡的青銅器', '古時候喝酒用的', '三隻腳、一個長嘴的青綠色銅杯'],
  ['cotton', '裁縫縫的，裡頭塞了東西', '冬天穿了暖', '一件鼓鼓的、厚厚的上衣'],
  ['rod_bamboo', '竹林裡砍的竹子做的', '坐在水邊等魚上鉤', '一根細長的竹竿，掛著一截線和一枚鉤'],
  ['worm', '雨後翻土就挖得到', '釣魚的餌', '一條細細的、會扭的紅褐色小東西'],
  ['fish_carp', '河裡釣的', '燉湯、紅燒都好', '肥肥的、金紅色鱗片的大魚'],
  ['hunt_knife', '鐵匠打的短刀', '剝皮、取肉', '一把短短的刀，刀背厚'],
  ['hoe', '鐵匠打頭、木匠裝柄', '翻土開田', '一塊扁鐵橫裝在長木柄頭上'],
  ['pumpkin', '田裡種的', '煮粥、蒸來吃', '又大又圓、皮上一道一道的橘黃色瓜'],
  ['chili', '田裡種的', '炒菜、熬湯，吃了暖身', '一把細長、紅得發亮的果子'],
  ['dry_fish', '鮮魚剖開曬的', '不用生火就能吃，也是好魚餌', '扁扁的、硬硬的、聞起來很鹹'],
  ['fs_hedeng', '放燈夜前，鎮上人家折的', '點了放進河裡，替死去的人照路', '一朵紙折的蓮花，底下抹了蠟'],
  ['zd_tuan', '鎮東城的人家蒸的', '青龍營的兵出營帶兩個當乾糧', '圓圓的綠色糯米團，裡頭包豆沙'],
  ['qg_gear', '奇肱國的工坊做的', '機關裡的零件', '巴掌大的一片銅，邊上一圈齒'],
  ['qg_spring', '奇肱國的工坊做的', '上了弦，讓機關自己走', '一片捲得緊緊的鋼片'],
  ['hwx_flyfish', '海上，白天成群跳出海面', '烤來吃，奇肱人照牠畫機關翼', '一條胸鰭長得像翅膀的魚'],
  ['hwx_mask', '三身國的面具架上', '同面日戴著，本地人把你當自己人', '一張白色的臉，每一張都一模一樣']
];
const SF_DIG = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
// 今天第 n 題：照日子的種子洗一次題庫，一天三題不重複；三個錯的選項也從題庫抽
function sfQuestion(n, fixQ) {
  const r = rcRng(((S.seed || 1) * 131 + day() * 7919) >>> 0), L = SF_Q.map((_, i) => i);
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  const q = fixQ !== undefined ? fixQ : L[n % L.length], others = L.filter(i => i !== q).slice(SF.per, SF.per + 3).map(i => SF_Q[i][0]), opts = others.concat([SF_Q[q][0]]);
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { q, opts, hint: 1 };
}
boxiGame('shefu', {
  n: '射覆', luck: 0, mins: 10, bet: [2, 2], ms: 1e9, cv: [880, 300],
  rule: ['碗底下蓋著一樣東西，四個裡挑一個：按 1–4（或點選項）。看不出來按空白鍵再看一句提示。', '押 2 兩：看一句就猜中拿回 6 兩、兩句 4 兩、三句 3 兩；猜錯沒了。', '老學究一天只出三題，三題全中送一張經文拓本。'],
  key(L, c) {
    if (bdPress(c) || c === 'KeyH') { if (L.hint < 3) L.hint++; return; }
    if (SF_DIG[c] !== undefined) sfEnd(L, SF_DIG[c]);
  },
  click(L, x, y) { const B = bxdSfBoxes(880), i = B.findIndex(([bx, by, w, h]) => x >= bx && x < bx + w && y >= by && y < by + h); if (i === 4) this.key(L, 'Space'); else if (i >= 0) sfEnd(L, i); },
  auto(L, aim) { const ans = L.opts.indexOf(SF_Q[L.q][0]); if (aim && typeof aim === 'object') { L.hint = aim.hint || 1; sfEnd(L, aim.pick); } else { L.hint = 1; sfEnd(L, aim === 'mash' ? Math.floor(rnd() * 4) : ans); } },
  draw: (g, W, H, now, A) => bxdDrawShefu(g, W, H, now, A)
});
function sfEnd(L, pick) {
  const q = SF_Q[L.q], ok = L.opts[pick] === q[0], st = bxSt(L.sid), ret = ok ? SF.pay[L.hint - 1] : 0;
  if (st.okD !== day()) { st.okD = day(); st.ok = 0; } if (ok) st.ok++;
  bdEnd(L, ret, `碗底下是${ITEMS[q[0]].n}；你看了 ${L.hint} 句，猜${ITEMS[L.opts[pick]].n}${ok ? '，中了' : '，沒中'}`, { q: L.q, opts: L.opts, hint: L.hint, pick, id: q[0] });
  if (ok && st.ok === SF.per) { addItem(SF.gift, 1); log(`老學究點點頭：「三題全中，難得。」送你一張${ITEMS[SF.gift].n}。`, 'good'); }
}
const SF_AT = [40, 26];
boxiSite('zd_shefu', {
  n: '經閣外的石桌', map: 'zhendong', at: [SF_AT], games: ['shefu'], hours: [8, 17], bet: [2, 2], cap: 12, big: 0,
  put: [[SF_AT[0], SF_AT[1], O.BXD_STONE]],
  npc: { id: 'zd_sfold', n: '閔老夫子', role: '經閣外・出射覆的老學究', job: 'scholar', look: { head: 'futou', hair: '#d8d8d0', skin: 1, body: 'robe', cloth: '#5a4a3a', trim: '#c8c0a0' },
    pos: [39, 26], fx: 1, lines: ['「射覆，射的是心思。三句話，你聽幾句？」', '「題目都是世上真有的東西，走得多的人猜得中。」', '「一天三題，多了老夫也想不出來。」', '「孩子在旁邊看就好，這碗不是給你掀的。」'] },
  why: () => (bxSt('zd_shefu').n >= SF.per ? '今天三題猜完了，明天再來。' : ''),
  own: { shefu(bet) { const f = bxFix(); return bdStart('zd_shefu', 'shefu', bet, sfQuestion(bxSt('zd_shefu').n, f ? f.q : undefined)); } }
});
Object.assign(ODEF[O.BXD_STONE], { use: boxiUse, hint: boxiHint });

/* ================= 齒輪匣（奇肱碼頭的三台） ================= */
// 四個輪，每輪 22 格：齒輪 6、發條 5、銅鳥 4、三目 3、飛車 2、空齒 2。四個一樣、三個一樣（不論位置）照賠率；空齒不算。
// 拉完可以鎖住一個輪（同樣的注）再拉一次，只一次：鎖什麼都差不多划算，賭的是運氣。
// 報酬率（逐格列舉）：一般拉 86.2%；鎖住齒輪 93.1%、發條 94.4%、銅鳥 93.1%、三目 90.0%、飛車 90.5%（賠率壓平，不做大獎，免得一萬局上下差太多）。測試另外用固定種子跑一萬局（每拉完都鎖最好的那個）。
const GB = { strip: [], pay3: { gear: 3.2, spring: 4.6, bird: 7, eye: 12, cart: 28 }, pay4: { gear: 13, spring: 20, bird: 32, eye: 55, cart: 110 } };
for (const [k, n] of [['gear', 6], ['spring', 5], ['bird', 4], ['eye', 3], ['cart', 2], ['x', 2]]) for (let i = 0; i < n; i++) GB.strip.push(k);
// 押 1 兩拿回幾兩；name 給人看的
function gbPay(r) {
  const c = {}; for (const k of r) c[k] = (c[k] || 0) + 1;
  for (const k in c) if (k !== 'x' && c[k] >= 3) return { m: c[k] === 4 ? GB.pay4[k] : GB.pay3[k], name: `${c[k] === 4 ? '四' : '三'}個${BXD_SYM[k]}` };
  return { m: 0, name: '' };
}
const gbSpin = () => GB.strip[Math.floor(rnd() * GB.strip.length)];
const gbCanLock = (st) => !!(st.last && !st.lk);
boxiGame('gearslot', {
  n: '齒輪匣', verb: '拉', luck: 1, mins: 5, bet: [1, 3], ms: 2100, cv: [880, 300],
  rule: ['四個輪拉一把：四個一樣、三個一樣（不論位置）照左邊的賠率；空齒不算。', '拉完可以花同樣的注鎖住一個輪，其他三個再拉一次（只一次）。', '純看運氣：玩久了匣子贏一成左右。'],
  picks: ({ s }) => { const st = bxSt(s.id), ok = gbCanLock(st);
    return [{ id: 'spin', n: '拉一把', ic: bxdSymURL('gear'), tip: '四個輪一起轉' }].concat([0, 1, 2, 3].map(i => ({ id: 'k' + i, n: `鎖第 ${i + 1} 輪${ok ? `（${BXD_SYM[st.last[i]]}）` : ''}`, ic: bxdSymURL(ok ? st.last[i] : 'x', true),
      tip: ok ? `鎖住第 ${i + 1} 輪的${BXD_SYM[st.last[i]]}，其他三個再拉一次；注照押` : '剛拉完一把（不是鎖輪拉的）才能鎖', dim: !ok }))); },
  play({ st, pick, bet }) {
    const want = pick && pick[0] === 'k', lk = want && gbCanLock(st) ? +pick[1] : -1, f = bxFix();
    const r = f || [0, 1, 2, 3].map(i => (i === lk ? st.last[i] : gbSpin())), p = gbPay(r), ret = bxR2(p.m * bet);
    st.last = r; st.lk = lk >= 0; if (lk >= 0 || want) BXA.pick = 'spin';
    return { ret, out: { r, lk, name: p.name, canLock: lk < 0 }, txt: `${want && lk < 0 ? '這一把不能鎖，照常拉：' : ''}${r.map(k => BXD_SYM[k]).join('・')}${lk >= 0 ? `（鎖住第 ${lk + 1} 輪）` : ''}，${p.name || '沒成'}` };
  },
  draw: (g, W, H, now, A) => bxdDrawGear(g, W, H, now, A)
});
const GB_AT = [[94, 46], [96, 46], [98, 46]];
boxiSite('qg_gear', {
  n: '奇肱碼頭', map: 'qigong', at: GB_AT, games: ['gearslot'], hours: [8, 22], bet: [1, 3], cap: 0, big: 60,
  put: GB_AT.map(([x, y], i) => [x, y, O.BXD_GEAR, i]),
  npc: { id: 'qg_gbman', n: '肱阿條', role: '奇肱碼頭・替齒輪匣上弦的', job: 'trader', look: { head: 'wild', hair: '#6a4a2a', skin: 2, body: 'tunic', cloth: '#5a4a30', pants: '#3a3028' },
    pos: [100, 46], fx: -1, lines: ['「一天上三回弦，匣子才轉得順。」', '「鎖一個輪再拉？行，注照付。」', '「四個飛車？我上弦二十年，見過兩回。」', '「孩子別碰，手會被齒輪咬。」'],
    warm: ['「你拉的時候別急，等它停穩再看。」', '「告訴你：剛上完弦那一刻鐘，輪子最老實。」'] }
});
Object.assign(ODEF[O.BXD_GEAR], { use: boxiUse, hint: boxiHint });

/* ================= 飛車賽（奇肱國飛車場） ================= */
// 一天兩場（11、15 點），八架飛車輪著出五架。看的是機師（快）、車況（耐）、怕不怕風；大風以上的日子怕風的車可能半途摔出場（算在賠率裡）。
// 一場怎麼飛借賽馬的 rcRun（機師→快、車況→耐、怕風→性子與「泥地」），摔車另外擲；賠率照同一套飛四百回的勝率：派彩＝1＋(1／勝率－1)×0.85。
// 押了就到看台上等到開飛，飛完當下結算。下大雨不飛。報酬率（測試一萬注）約 85–90%。
const FC = { at: [11, 15], cut: 0.85, mc: 400, tick: 120, mins: 20, crash: [0.02, 0.1, 0.25] };
const FC_CARTS = [
  ['青雀', '#2a8a6a', '肱燕', 8, 6, 1], ['鐵鷂', '#4a4a54', '肱老九', 7, 8, 0], ['赤翎', '#c8302a', '阿梭', 9, 4, 2], ['白鷺', '#e8e4d0', '巧姑', 5, 8, 0],
  ['黃蜂', '#e8c040', '肱小滿', 6, 6, 1], ['烏鳶', '#2a2a30', '鐵脖子', 7, 5, 2], ['藍鵲', '#2a5a9a', '肱雙', 6, 7, 1], ['銅鶴', '#b0722e', '老輪頭', 4, 10, 0]
].map(([n, col, pilot, sk, cond, fear], i) => ({ i, n, col, pilot, sk, cond, fear }));
const fcStart = (k) => Math.floor(k / 2) * 1440 + FC.at[k % 2] * 60;
const fcNext = (t) => { const d = Math.floor(t / 1440); for (let i = 0; i < 2; i++) if (d * 1440 + FC.at[i] * 60 > t) return d * 2 + i; return d * 2 + 2; };
function fcField(k) { const r = rcRng(rcSeed(k, 11)), L = FC_CARTS.map(c => c.i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, 5); }
const fcWind = (k) => (k < 0 ? 0 : SHL_TIME.windAt(fcStart(k)).level);
const fcRain = (k) => /downpour|typhoon|storm|blizzard/.test(SHL_TIME.weatherHere(fcStart(k)));
// 一場：rcRun 跑完，再擲誰摔車（摔了停在那一格、算最後）
function fcSim(k, r) {
  const F = fcField(k), wl = fcWind(k), H = F.map(ci => { const c = FC_CARTS[ci]; return { spd: c.sk, sta: c.cond, tmp: 2 + c.fear * 2, mud: -c.fear }; });
  const st = rcRun(H, wl >= 2, r); st.crash = F.map(() => -1);
  F.forEach((ci, i) => { if (wl >= 2 && r() < FC.crash[FC_CARTS[ci].fear] * (wl - 1)) { const t = 5 + Math.floor(r() * (st.tr.length * 0.7)); st.crash[i] = t; st.fin[i] = Infinity; for (let j = t; j < st.tr.length; j++) st.tr[j][i] = st.tr[t][i]; } });
  st.order = F.map((_, i) => i).sort((a, b) => (st.fin[a] === Infinity ? 1e9 + a : st.fin[a]) - (st.fin[b] === Infinity ? 1e9 + b : st.fin[b]));
  return st;
}
const FCO = new Map(), FCR = new Map();
function fcOdds(k) {
  if (FCO.has(k)) return FCO.get(k);
  const r = rcRng(rcSeed(k, 12)), w = [0, 0, 0, 0, 0]; for (let n = 0; n < FC.mc; n++) w[fcSim(k, r).order[0]]++;
  const o = w.map(c => Math.min(60, Math.round((1 + (FC.mc / Math.max(1, c) - 1) * FC.cut) * 10) / 10)); FCO.set(k, o); if (FCO.size > 40) FCO.delete(FCO.keys().next().value); return o;
}
// 真的飛的那一場（同一個種子）；fcResult 另外吃測試塞的名次表
function fcRun(k) { if (!FCR.has(k)) { FCR.set(k, fcSim(k, rcRng(rcSeed(k, 13)))); if (FCR.size > 60) FCR.delete(FCR.keys().next().value); } return FCR.get(k); }
const FCX = new Map();
function fcResult(k) {
  if (FCX.has(k)) return FCX.get(k);
  const s0 = fcRun(k), fix = bxFix(); let st = s0;
  if (fix) { st = { tr: s0.tr.map(row => row.slice()), fin: s0.fin.slice(), crash: s0.crash.slice(), order: fix.slice() };
    fix.forEach((ci, place) => { const from = s0.order[place]; s0.tr.forEach((row, t) => { st.tr[t][ci] = row[from]; }); st.fin[ci] = s0.fin[from]; st.crash[ci] = s0.crash[from]; }); }
  FCX.set(k, st); if (FCX.size > 12) FCX.delete(FCX.keys().next().value); return st;
}
// 近況：這架最近五場的名次（摔車寫「摔」）
function fcForm(ci, k) { const out = []; for (let j = k - 1; j >= Math.max(0, k - 24) && out.length < 5; j--) { const i = fcField(j).indexOf(ci); if (i < 0) continue; const s = fcRun(j); out.unshift(s.crash[i] >= 0 ? '摔' : s.order.indexOf(i) + 1); } return out.join(' ') || '沒飛過'; }
const FC_SK = (n) => (n >= 8 ? '老手，快' : n >= 6 ? '穩當' : '新手，慢'), FC_CD = (n) => (n >= 8 ? '剛修過，耐飛' : n >= 6 ? '還行' : '舊了，後段沒力'), FC_FR = ['不怕風', '有點怕風', '很怕風，大風天容易摔'];
boxiGame('feiche', {
  n: '飛車賽', luck: 1, mins: FC.mins, bet: [1, 30], ms: 9800, cv: [880, 300],
  rule: ['五架飛車繞場一圈，押哪架先到；賠率寫在車的右下角，押 1 兩中了拿回那麼多。', '看機師、車況、怕不怕風：大風天怕風的車可能半途摔出場。一天兩場（11、15 點），押了就到看台上等到開飛。', '純看運氣：贏的部分莊家抽一成五。'],
  picks: () => { const k = bxBusy() && BXA.gid === 'feiche' && BXA.res ? BXA.res.out.k : fcNext(S.t), od = fcOdds(k);   // 飛著的時候格子照正在飛的那一場
    return fcField(k).map((ci, j) => { const c = FC_CARTS[ci]; return { id: 'c' + j, n: `${j + 1} 號・${c.n}`, ic: bxdCartURL(ci, j), odds: od[j],
      tip: `機師${c.pilot}：${FC_SK(c.sk)}\n車況：${FC_CD(c.cond)}\n${FC_FR[c.fear]}\n近五場：${fcForm(ci, k)}` }; }); },
  draw: (g, W, H, now, A) => bxdDrawFly(g, W, H, now, A)
});
function fcWhy() {
  const k = fcNext(S.t);
  if (Math.floor(fcStart(k) / 1440) > Math.floor(S.t / 1440)) return '今天兩場飛完了，明天 11 點再來。';
  if (fcRain(k)) return '雨大，飛車場今天停飛。';
  return '';
}
boxiSite('qg_fly', {
  n: '奇肱飛車場', map: 'qigong', at: [[32, 18]], games: ['feiche'], hours: [9, 16], bet: [1, 30], cap: 200, big: 80,
  put: [[32, 18, O.BXD_FLYB], [33, 18, O.WIDE]],
  npc: { id: 'qg_fcclerk', n: '肱算盤', role: '奇肱飛車場・押注的棚子', job: 'trader', look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'robe', cloth: '#2a4a6a', trim: '#d9b45a', hat: '#2a2622' },
    pos: [32, 19], fx: 0, lines: ['「看風袋。風袋直了，怕風的車就別押。」', '「押了就到看台上等，飛完當場算。」', '「雨大不飛，押的錢也不收。」', '「帳我一筆一筆記，少一文你來找我。」'],
    warm: ['「老主顧了。今天三號車換了新弦，你自己看。」', '「我自己不押。算盤打久了，知道誰賺。」'] },
  why: fcWhy,
  own: { feiche(bet, pick) {
    const k = fcNext(S.t), j = +pick.slice(1), o = fcOdds(k)[j], F = fcField(k);
    const st = fcResult(k);   // 按下去那一刻就定（等開飛的路上別的東西也會拿 BOXI_FIX）
    P.gold = bxR2(P.gold - bet); passTime(fcStart(k) - S.t + FC.mins, { safe: 1 });
    const hit = st.order[0] === j, ret = hit ? bxR2(bet * o) : 0, down = st.crash.filter(c => c >= 0).length; P.gold = bxR2(P.gold + ret);
    const txt = `${FC.at[k % 2]} 點那一場頭名${FC_CARTS[F[st.order[0]]].n}${down ? `（${down} 架摔出場）` : ''}；你押 ${j + 1} 號${FC_CARTS[F[j]].n}${hit ? '，中了' : '，沒中'}`;
    const say = () => log(`飛車賽：${txt}${ret > 0 ? `，拿回 ${ret} 兩` : `，輸了 ${bet} 兩`}。`, ret > bet ? 'good' : 'bad');
    if (casAnimOn()) FCX.say = say; else say();   // 看著飛的：飛完才寫訊息（畫面 bxdDrawFly 叫）
    return { ret, txt, out: { k, j } };
  } }
});
Object.assign(ODEF[O.BXD_FLYB], { use: boxiUse, hint: boxiHint });
MAPS.qigong.marks = MAPS.qigong.marks || []; MAPS.qigong.marks.push(['飛車賽', 32, 18]);
WM.MARKS.push((m) => m === 'qigong' ? [{ c: '#6ab0e0', t: '飛', n: '奇肱國：飛車場的飛車賽，11、15 點開飛；碼頭有齒輪匣' }] : (m === 'zhendong' ? [{ c: '#d8a040', t: '壺', n: '鎮東城：客店的投壺、經閣外的射覆' }] : []));

/* ================= 黑水渡：押魚、客店的骰寶 ================= */
// 押魚：船工收一網，先押這一網起來最多的是什麼。雜魚四成五（押 1 拿回 2）、墨鱗魚三成（3）、黑水蚌一成七（5）、黑珍珠八分（11）；回收 85–90%。
const YF = { ms: 1800, c: [['雜魚', 0.45, 2, '#8a9a8a'], ['墨鱗魚', 0.30, 3, '#2a3a4a'], ['黑水蚌', 0.17, 5, '#4a4a3a'], ['黑珍珠', 0.08, 11, '#1a1420']].map(([n, p, ret, col], i) => ({ id: 'f' + i, n, p, ret, col })) };
function yfCatch() { const f = bxFix(); if (f !== null) return f; let u = rnd(); for (let i = 0; i < YF.c.length; i++) { u -= YF.c[i].p; if (u < 0) return i; } return 0; }
boxiGame('yayu', {
  n: '押魚', luck: 1, mins: 10, bet: [1, 10], ms: YF.ms, cv: [880, 280],
  rule: ['船工收一網，你先押這一網起來最多的是什麼。', '雜魚 1 賠 1、墨鱗魚 1 賠 2、黑水蚌 1 賠 4、黑珍珠 1 賠 10。', '純看運氣：玩久了船工贏一成左右。'],
  picks: () => YF.c.map((c, i) => ({ id: c.id, n: `押${c.n}`, ic: bxdFishURL(i), tip: `押 1 兩中了拿回 ${c.ret} 兩`, odds: c.ret })),
  play({ pick, bet }) { const c = yfCatch(), hit = YF.c[c].id === pick, ret = hit ? bxR2(bet * YF.c[c].ret) : 0; return { ret, out: { c }, txt: `起網，${YF.c[c].n}最多；你押${YF.c.find(x => x.id === pick).n}${hit ? '，中了' : '，沒中'}` }; },
  draw: (g, W, H, now, A) => bxdDrawFish(g, W, H, now, A)
});
const YF_AT = [62, 37];
boxiSite('hs_yayu', {
  n: '黑水渡魚市', map: 'heishui', at: [YF_AT], games: ['yayu'], hours: [6, 18], bet: [1, 10], cap: 80, big: 40,
  put: [[YF_AT[0], YF_AT[1], O.BXD_NET]],
  npc: { id: 'hs_yfman', n: '撒網的老潘', role: '黑水渡魚市・收網的船工', job: 'drifter', look: { head: 'band', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#3a4a4a', pants: '#2a2622' },
    pos: [63, 37], fx: -1, lines: ['「押定了我才收網，網一出水就不改。」', '「黑珍珠？一個月見不到兩回。」', '「黑水的魚認潮，退潮那陣子雜魚多。」'] }
});
Object.assign(ODEF[O.BXD_NET], { use: boxiUse, hint: boxiHint });
// 船屋客棧一張骰寶桌（傍晚到半夜）。划拳由 9D 做成各地通用，合併時在這間客棧登記
boxiSite('hs_inn_sb', {
  n: '黑水渡船屋客棧', map: 'heishui', at: [[44, 30]], games: ['sicbo'], hours: [18, 26], bet: [1, 30], cap: 150, big: 80,
  put: [[44, 30, O.BX_SBT], [45, 30, O.WIDE]],
  npc: { id: 'hs_sbman', n: '搖盅的阿浪', role: '黑水渡船屋客棧・骰寶桌', job: 'trader', look: { head: 'short', hair: '#1a1816', skin: 2, body: 'tunic', cloth: '#2a3a4a', pants: '#1a1a1e' },
    pos: [46, 30], fx: -1, lines: ['「一單一認，錢貨兩清。開！」', '「黑水盟的規矩：桌上不許動刀。」', '「孩子上樓睡覺去，這桌不是你玩的。」'] }
});

// 管場子的兩個人也是奇肱國的住戶：照 hwx_talk.js 的規矩各有幾條情境話
Object.assign(LN_NP, lnBook({
  qg_gbman: { 'revt.hwx_haywire.on': '機關亂了，匣子我先鎖上，免得亂吐錢。', 'fest.hwx_feiche.on': '飛車會這幾天，拉匣子的人排到碼頭外。',
    'wx.rain': '下雨齒輪發澀，我多上一回油。', 'wx.wind': '海風大，銅鏽得快。', dusk: '天黑前再上一回弦，就收了。', 'you.back': '又來了？今天匣子還沒吐過大的。' },
  qg_fcclerk: { 'revt.hwx_haywire.on': '機關一亂，車不敢飛，今天不收注。', 'fest.hwx_feiche.on': '飛車會的注，比平常大三倍。',
    'wx.rain': '雨天不飛。你押的我原樣退。', 'wx.wind': '風這麼大，押輕車的要想清楚。', noon: '中午那一場人最多，要押趁早。', 'you.back': '回來了？上回那輛車今天又排第一道。' }
}));

/* ================= 三身國不擺賭 ================= */
if (DEF.ss3_inn) DEF.ss3_inn.lines = [].concat(DEF.ss3_inn.lines || [], '「三身國的人不賭。贏了誰、輸了誰都是自己。」', '「想賭？坐船去黑水渡。」');

/* ---------- 說明頁「博戲」多幾列 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), pg = p.find(x => x[0] === '博戲'); if (!pg) return p;
  pg[1] += kv([
    ['投壺', '鎮東客店的廳裡，10–22 點。兩下定力道與準頭，五支比總分；押 1–5 兩，贏拿回兩倍。贏什長有青龍軍聲望、贏文士城裡人緣'],
    ['射覆', '鎮東城經閣外的石桌，8–17 點。三句提示猜碗底下的東西，看得越少拿得越多；一天三題，全中送拓本'],
    ['齒輪匣', '奇肱碼頭三台，四個輪；拉完可以鎖一個輪再拉一次'],
    ['飛車賽', '奇肱飛車場，11、15 點各一場。看機師、車況、怕不怕風；大風天會摔車'],
    ['黑水渡', '魚市押魚（白天）、船屋客棧的骰寶（傍晚到半夜）。三身國的人不賭']]);
  return p;
}; }
