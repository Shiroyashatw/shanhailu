'use strict';
/* 第 48 批 8L 懸賞加深（說明 docs/specs/batch48/b48_8L.md）。底在 bounty.js（擲單、生怪、信物、領賞），這裡加：
 * 一、42 個目標各一招 XL[池子的鍵]：先亮招（這一手不打人，打到失衡就斷），下一手才放。骨架 XL_K 共用，名字、數字、台詞各自的。
 * 二、人剩兩成五的命會跑（跑兩步喘一步，追得上）；跑掉了隔 2–4 天在同區或鄰區再出現，第二次不跑。
 * 三、打聽：有追蹤的懸賞時，跟那一區與鄰區的人說話多一顆「懸賞」；一人一條、最多三條，小地圖的圈一次比一次小；第二條說牠的招怎麼破。
 * 四、領賞次數四階 XL_TIER：硬單、稱號、連環單（兩三個目標、跨區）。
 * 五、懸賞錄（J 面板一頁）、傳聞、勢力聲望。
 * 存檔：懸賞上的 st 4／back／from／fled／hard／big／clue／ask／loot；S.btx 的 n、rec（bounty.js）、big、nb、bi、last、cd。P.xlD＝挨了招的狀態（到幾時）。 */

/* ---------- 一、招式 ---------- */
// 骨架：r 幾格內會亮招與打得到（沒寫＝貼身）、sp 隔空、self 不打人、w 怎麼破（亮招時說、打聽時也說）
const XL_K = {
  dash: { r: 4, w: '往旁邊讓一步，牠會撲空失衡' }, mi: { r: 3, sp: 1, w: '防禦就迷不了眼' }, man: { w: '防禦就絆不倒' }, push: { w: '背後別貼著牆和樹' }, pull: { r: 4, sp: 1, w: '躲到樹後面就勾不到' },
  steal: { w: '防禦就摸不走錢' }, call: { r: 6, self: 1, w: '打到失衡就叫不成' }, heal: { r: 6, self: 1, w: '打到失衡就吃不成' }, brk: { w: '防禦就撬不開護甲' }, blink: { r: 5, w: '躲不掉，先架好防禦' },
  fire: { r: 4, sp: 1, w: '著了火就打滾或下水' }, ice: { r: 3, sp: 1, w: '身上濕的別挨這一下' }, poison: { w: '防禦就不會中毒' }, bleed: { w: '防禦就不會流血' }, multi: { w: '每一下都輕，防禦最划算' },
  quake: { r: 2, sp: 1, w: '退到三格外就沒事' }, howl: { r: 6, self: 1, w: '先收拾跟班' }, ctr: { w: '這一手別打牠，會吃反擊' }, drain: { w: '防禦就吸得少' }, corrupt: { r: 4, sp: 1, w: '防禦能擋掉一半侵蝕' }, fat: { r: 5, sp: 1, w: '躲到牠看不見的地方' }
};
// [招名, 骨架, 傷害倍率（乘平常一手）, 數字, 亮招, 出手, 開打一句, 倒下一句, 另外的（蓋掉骨架的）]
const XL = {
  xs_kou: ['撒鹽把', 'mi', .7, 12, '從袋裡抓了一大把粗鹽', '一把鹽撒在你臉上', '這條道上的鹽，都得過我的手！', '鹽……都埋在驛棚後頭了……'],
  xs_bing: ['撬甲槍', 'brk', 1.4, 14, '把槍尖壓低，盯著你的護甲', '槍尖一挑，撬開了你的護甲', '營裡的飯我吃夠了，換你的！', '別、別送我回營……'],
  xs_lu: ['絆馬索', 'man', 1.2, 10, '腳尖勾起了草裡一條繩', '猛一拽繩，把你絆了一跤', '荒路上沒有差役，只有我。', '這條路……還你就是……'],
  xs_lang: ['伏草撲', 'dash', 1.9, 0, '伏低身子，後腿繃緊了', '從草裡直撲過來', '（牠從草裡抬起頭，一聲不吭地盯著你。）', '（牠晃了兩步，伏在草裡不動了。）'],
  xs_zhu: ['拱山撞', 'push', 1.8, 3, '刨了兩下土，把頭壓低', '一頭把你拱了出去', '（牠哼了一聲，獠牙上還掛著麥稈。）', '（牠轟的一聲側倒，揚起一片土。）'],
  xs_chan: ['瘴囊噴', 'poison', 1.1, 5, '兩腮鼓得像水囊', '噴了你一身瘴水', '（牠咕嚕一聲，背上的疙瘩冒著白煙。）', '（牠癟了下去，瘴氣慢慢散了。）', { r: 3, sp: 1, w: '拉開四格，或架著防禦' }],
  bs_bing: ['連珠弩', 'multi', .75, 3, '端起弩，扣上三支箭', '一支弩箭射中你', '烽燧上的風，你替我去吹！', '弩……還城上……'],
  bs_ma: ['口哨喚人', 'call', 0, 2, '把兩根手指塞進嘴裡', '', '雪橇留下，人滾！', '橇……你拿去……'],
  bs_lu: ['潑冰碴', 'ice', 1.1, 0, '舀起一瓢帶冰的水', '兜頭潑了你一瓢冰碴', '冰牆底下，沒有回頭路。', '冷……這牆底下真冷……'],
  bs_lang: ['雪夜嚎', 'howl', 0, 100, '仰起脖子，深吸一口氣', '', '（牠先叫了一聲，遠處有別的聲音應牠。）', '（牠把鼻子埋進雪裡，不叫了。）'],
  bs_hui: ['抱石砸', 'quake', 1.5, 0, '抱起一塊比頭還大的石頭', '把大石砸在你腳邊', '（牠衝著你笑，手裡掂著一塊石頭。）', '（石頭滾落，牠仰面躺在雪地上。）'],
  bs_yao: ['冰面滑撲', 'dash', 1.7, 0, '四爪貼地，尾巴一甩一甩', '貼著冰面滑過來一撞', '（牠拖著半張破網，朝你齜牙。）', '（牠鬆開嘴裡的網，趴下了。）'],
  ds_fei: ['鉤索拉', 'pull', 1.2, 0, '掄起一條帶鉤的纜繩', '一鉤把你拖到跟前', '上了我的船，就別想下去！', '水……退潮了啊……'],
  ds_dao: ['香灰迷', 'mi', .6, 9, '從懷裡捏出一撮香灰', '一口香灰吹進你眼裡', '神都不管我，你管？', '供器……在第三座墳裡……'],
  ds_kou: ['順手牽', 'steal', 1, 15, '眼睛直往你的腰間瞟', '撞了你一下，手也沒閒著', '香客的錢是神給我的！', '盤纏……替我還了吧……'],
  ds_cong: ['六足蹬', 'multi', .65, 4, '六條腿一齊往後蹬土', '又蹬了你一腳', '（牠六條腿踩著碎步，繞著你打轉。）', '（牠六條腿一條條軟下去，不動了。）'],
  ds_ru: ['喪氣叫', 'fat', .5, 12, '張大了嘴，喉嚨裡嗡嗡地響', '那一聲叫得你手腳發軟', '（牠叫了一聲自己的名字，聽得人發毛。）', '（牠小小地叫了半聲，沒叫完。）'],
  ds_ling: ['低頭頂', 'push', 1.7, 2, '低下頭，兩隻角對準了你', '兩隻角把你頂開', '（牠身上的虎紋抖了抖，蹄子踩進泥裡。）', '（牠跪下前腿，慢慢臥倒在田埂上。）'],
  ns_si: ['銅錠砸', 'brk', 1.6, 10, '從背後抽出一塊銅錠', '一錠子砸凹了你的護甲', '官家的銅？寫名字了嗎？', '稅……我補還不行嗎……'],
  ns_shan: ['推落石', 'quake', 1.7, 0, '肩膀頂住了崖邊一塊石頭', '一塊落石砸在你身邊', '崖道這麼窄，總得有人下去。', '這崖……真高啊……'],
  ns_hai: ['火油瓶', 'fire', .8, 0, '點著了瓶口的布條', '一瓶火油砸在你身上', '蜜和魚，一樣都別想留！', '船……別燒我的船……'],
  ns_hu: ['九影繞', 'blink', 1.5, 0, '尾巴一散，影子多了好幾個', '從你背後撲上來', '（牠歪著頭，學你的腳步聲。）', '（影子一個個淡掉，只剩小小的一隻。）'],
  ns_she: ['盤身絞', 'man', 1.3, 14, '一圈一圈地盤起身子', '纏住了你的腿', '（牠從水邊抬起半個身子，信子一吐一吐。）', '（牠鬆開了，像一條紅繩攤在地上。）'],
  ns_qu: ['三足俯衝', 'dash', 1.8, 0, '拍著翅膀拔高了一截', '三隻腳一齊抓下來', '（牠叫著自己的名字，在頭頂兜了一圈。）', '（牠收起翅膀，落在崖邊，不飛了。）'],
  kl_pil: ['裂語唸', 'corrupt', .6, 6, '閉上眼，嘴裡唸個不停', '那句話鑽進了你耳朵裡', '你也聽聽……裂縫裡在說什麼。', '聲音……停了……'],
  kl_kou: ['吞傷藥', 'heal', 0, 20, '摸出一包營裡的傷藥', '', '軍需的藥，我先替你們嚐了！', '藥……也不靈了……'],
  kl_bing: ['回馬刀', 'ctr', 1.6, 6, '側過身，把刀藏在背後', '回身就是一刀', '破曉營教我的，還你！', '天……快亮了吧……'],
  kl_qin: ['毒尾釘', 'poison', 1.3, 4, '尾巴一翹，尖端發亮', '尾針釘了你一下', '（牠嗡嗡地懸在半空，尾針對著你。）', '（牠轉了兩圈，落進草裡。）'],
  kl_chi: ['三身齊下', 'multi', .85, 3, '三個身子一齊張開翅膀', '又一個身子撲了下來', '（一個頭看著你，三個身子同時落地。）', '（三對翅膀先後垂了下去。）'],
  kl_lou: ['四角掀', 'push', 1.9, 4, '四隻角一起放低', '四隻角把你掀了出去', '（牠把柵欄當草嚼，抬眼瞧見了你。）', '（牠四隻角杵進土裡，不動了。）'],
  hn_zei: ['拋漁網', 'man', .9, 12, '把漁網在手上繞了兩圈', '一張網罩在你身上', '渡船錢，雙份！', '網……收得太早了……', { r: 3, sp: 1, w: '拉開四格，或架著防禦' }],
  hn_kou: ['黑吃黑', 'steal', 1.1, 22, '兩隻手都伸進了袖子裡', '跟你擦身，錢袋就輕了', '魚市的錢箱我都搬了，還差你？', '錢箱……沉在渡口底下……'],
  hn_bing: ['裝腿軟', 'ctr', 1.7, 8, '腿一軟，半跪在地上', '翻身跳起來就砍', '我就躲在水邊，礙著誰了？', '這回……不是裝的……'],
  hn_ling: ['翻浪拍', 'quake', 1.4, 0, '尾巴高高揚起，帶起一片水', '一道浪拍在你身上', '（牠有人的臉，魚的尾，朝你潑了一捧水。）', '（牠滑回淺水裡，浪平了。）', { wet: 1 }],
  hn_zhi: ['吸盤貼', 'drain', 1.3, 0, '身子縮成一團，吸盤張開', '貼上來吸了一大口', '（牠慢吞吞地拱起身子，朝你探過來。）', '（牠縮成一顆小球，滾到一邊。）'],
  hn_xie: ['大螯鉗', 'bleed', 1.5, 5, '舉起最大的那隻螯', '一螯鉗住了你', '（滿地的蟹讓開一條路，最大的那隻出來了。）', '（大螯啪地落下，小蟹四散。）'],
  hw_hai: ['敲鐘喚人', 'call', 0, 1, '摸出一口小銅鐘', '', '外國的船，更值錢！', '鐘……別敲了……'],
  hw_zei: ['魚叉拽', 'pull', 1.3, 0, '把繫著繩的魚叉舉過肩', '一叉勾住你往回拽', '三個身子的船我都偷了！', '船……在灘那頭……'],
  hw_kou: ['機關煙', 'blink', 1.4, 0, '捏碎了一顆小木球，煙冒出來', '從煙裡鑽到你身後', '城裡的玩意兒，真好使！', '機關……拆不開了……'],
  hw_yi: ['噴水柱', 'push', 1.2, 2, '吸飽了一肚子水', '一道水柱把你沖開', '（牠頂著個狗頭，汪地噴了一口水。）', '（牠吐出最後一口水，翻了肚皮。）', { r: 3, sp: 1, w: '拉開四格就噴不到', wet: 1 }],
  hw_bing: ['兩頭衝', 'dash', 2, 0, '前後兩個頭一起刨地', '兩個頭一起撞過來', '（前頭看著你，後頭也看著你。）', '（兩個頭都閉上了眼。）'],
  hw_ou: ['遮天翅', 'mi', .7, 14, '呼啦啦全飛了起來', '翅膀撲得你睜不開眼', '（一群海鳥落在四周，全都歪頭看你。）', '（鳥群散了，灘上只剩幾根羽毛。）']
};
for (const k in XL) { const a = XL[k]; XL[k] = Object.assign({ n: a[0], k: a[1], m: a[2], v: a[3], tell: a[4], hit: a[5], open: a[6], end: a[7] }, XL_K[a[1]], a[8]); }
Object.assign(XL.bs_bing, { r: 5, sp: 1 });
for (const p of Object.values(BT_POOL).flat()) if (p[2] === 'h') XL[p[0]].w = XL[p[0]].w.replace(/牠/g, '他');
const XL_N = { flee: .25, away: 9, runMax: 8, back: [2, 4], left: 5, mi: .2, man: .65, brk: 1.25, wall: 5, clue: [14, 10, 7, 5], scale: [1, .6, .35, .15],
  hardP: .35, hardHp: 1.35, hardDm: 1.2, hardPay: 1.6, bigDue: 14, bigGap: [6, 10], bigPay: .8, chat: .25 };
INTENT_WORD.xl = '亮絕招（這一手不打人）'; MARK.xl = [['#.#.#', '.###.', '#####', '.###.', '#.#.#'], '#ffb02e'];
const xlBt = (e) => (e && e.bt && !e.btf ? btGet(e.bt) : null);
const xlOn = (e) => !!(e.xlW && e.charged);   // 亮了招、還沒放
const xlBoss = (b) => S.ents.find(e => e.bt === b.id && !e.btf && !e.dead);

// 登記怪的時候把招接上去：原本的蓄力、唸咒換成這一招；沒有的插在第三手
{ const R0 = btReg; btReg = function (b) {
  R0(b); const M = XL[b.base], F = FOE[btFid(b)]; if (!M) return;
  const D = F.dmg.map(x => Math.max(1, Math.round(x * (M.m || 1)))), pat = F.pat.map(k => (k === 'charge' || k === 'chant' ? 'xl' : k)).filter(k => k !== 'heavy' && k !== 'spell');
  if (!pat.includes('xl')) { pat.splice(2, 0, 'xl'); F.xlAdd = F.dmg; }   // xlAdd：多出來的招要兩手才放一次，估險度時算半手（trip.js tpFoeHit）
  F.pat = pat; F.heavy = D; F.spell = { name: M.n, dmg: D }; F.verbs = Object.assign({}, F.verbs, { heavy: M.hit, spell: M.hit }); delete F.verbs.chant;
  THREAT[btFid(b)] = [M.open];
}; }
{ const U0 = btUnreg; btUnreg = function (b) { U0(b); delete THREAT[btFid(b)]; }; }
// 獸的開打一句（人的走 THREAT）
{ const A0 = alertFoe; alertFoe = function (e) { const r = A0.apply(this, arguments), b = xlBt(e); if (b && b.k === 'b' && XL[b.base] && !b.met) { b.met = 1; log(XL[b.base].open.replace('（牠', `（${b.name}`), 'npc'); } return r; }; }
// 倒下一句（在取信物那句之前）
{ const D0 = btDown; btDown = function (b) {
  const M = XL[b.base], e = S.ents.find(x => x.bt === b.id && !x.btf); if (M) log(b.k === 'h' ? `${b.name}：「${M.end}」` : M.end.replace('（牠', `（${b.name}`), 'npc');
  if (M && e && b.k === 'h') say([e.x, e.y], M.end);
  if (b.loot) { P.gold += b.loot; log(`被摸走的 ${b.loot} 兩也拿回來了。`, 'good'); b.loot = 0; }
  if (P.xlD) P.xlD = null;
  D0(b);
}; }

// 挨了招的狀態：迷眼（命中降）、絆腳（變慢）、破甲（多挨）；到 S.t 為止
const XL_D = { mi: ['迷眼', '#e6e0d0', '出手命中下降。'], man: ['絆腳', '#d8b070', '走路、出手都變慢。'], brk: ['破甲', '#f2b441', '挨打多受兩成五傷害。'] };
const xlHas = (k) => !!(P.xlD && P.xlD[k] > S.t);
function xlPut(k, min) { (P.xlD || (P.xlD = {}))[k] = S.t + min; UI.float(P.x, P.y, XL_D[k][0], XL_D[k][1]); }
{ const H0 = hitChance; hitChance = function () { return H0() - (xlHas('mi') ? XL_N.mi : 0); }; }
{ const V0 = playerSpeed; playerSpeed = function () { const v = V0(); return xlHas('man') ? Math.round(v * XL_N.man * 10) / 10 : v; }; }
{ const M0 = hurtMult; hurtMult = function () { return M0.apply(this, arguments) * (xlHas('brk') ? XL_N.brk : 1); }; }
{ const T0 = combatTags; combatTags = function () { return T0() + Object.keys(XL_D).filter(xlHas).map(k => `<span class="tag" style="color:${XL_D[k][1]}"${tipAt('xl_' + k)}>${XL_D[k][0]}</span>`).join(''); }; }
for (const k in XL_D) TIPS['xl_' + k] = () => ({ t: XL_D[k][0], what: '挨了懸賞對象的絕招。', now: XL_D[k][2], left: `還有 ${tDur(P.xlD[k] - S.t)}。` });

// 命中之後的效果（擋下、防禦、護身符吃掉的都不算）
function xlHurt(d, by) { P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); if (P.hp <= 0) playerDie(by); }
function xlEffect(e, b, M, dmg) {
  const n = b.name, k = M.k;
  if (k === 'mi') { xlPut('mi', M.v); log('你眼前一片花，看不清了（命中下降一陣）。', 'bad'); }
  else if (k === 'man') { xlPut('man', M.v); log('你的腿被纏住，動作慢了下來。', 'bad'); }
  else if (k === 'brk') { xlPut('brk', M.v); log('護甲鬆開了一道縫（這一陣挨打更痛）。', 'bad'); }
  else if (k === 'steal') { const t = Math.min(P.gold, M.v); if (t) { P.gold -= t; b.loot = (b.loot || 0) + t; log(`${n}摸走了你 ${t} 兩，打倒${b.k === 'h' ? '他' : '牠'}才拿得回來。`, 'bad'); } }
  else if (k === 'poison') { P.poison = Math.max(P.poison || 0, M.v); P.poisonBy = n; log(`你中毒了（${M.v} 息）。`, 'bad'); }
  else if (k === 'bleed') { P.bleed = Math.max(P.bleed || 0, M.v); P.bleedBy = n; log(`你開始流血（${M.v} 息）。`, 'bad'); }
  else if (k === 'ice') elOn(P, 'ice', e);
  else if (k === 'fire') elOn(P, 'fire', e);
  else if (k === 'fat') { P.fat = clamp(P.fat + M.v, 0, 100); log(`你手腳發軟（疲累 +${M.v}）。`, 'bad'); }
  else if (k === 'drain') { const h = Math.min(e.mhp - e.hp, dmg); if (h > 0) { e.hp += h; UI.float(e.x, e.y, '+' + h, '#8fd07f'); log(`${n}吸飽了，回復 ${h}。`, 'bad'); } }
  else if (k === 'push') xlPush(e, b, M);
  else if (k === 'pull') xlPull(e);
  if (M.wet && !S.over) elOn(P, 'wet', e);
}
const xlFree = (x, y) => inb(x, y) && passable(x, y) && !entAt(x, y) && !(P.x === x && P.y === y);
function xlPush(e, b, M) {
  const dx = Math.abs(P.x - e.x) >= Math.abs(P.y - e.y) ? Math.sign(P.x - e.x) : 0, dy = dx ? 0 : Math.sign(P.y - e.y);
  for (let i = 0; i < M.v; i++) {
    if (!xlFree(P.x + dx, P.y + dy)) { log('你背後撞上了東西，又疼了一下。', 'bad'); return xlHurt(XL_N.wall, b.name + '的〈' + M.n + '〉'); }
    moveEnt(P, P.x + dx, P.y + dy);
  }
}
function xlPull(e) {
  const c = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).filter(([x, y]) => xlFree(x, y)).sort((p, q) => mdist({ x: p[0], y: p[1] }, P) - mdist({ x: q[0], y: q[1] }, P))[0];
  if (c && mdist(e, P) > 1) moveEnt(P, c[0], c[1]);
}

{ const F0 = foeAct;
  // 放招那一下交給原本的重擊／施術去算（閃躲、防禦、護身符、受傷都照舊），只把「重擊」兩個字換成招名
  const base = (e, M, as) => { const L0 = log; e.charged = as; log = function (t, c) { return L0(String(t).replace(/的重擊/g, `的〈${M.n}〉`), c); }; try { return F0(e); } finally { log = L0; } };
  const miss = (e, b, M, t) => { e.charged = 0; log(`${b.name}的〈${M.n}〉${t}`, 'good'); UI.float(e.x, e.y, '落空', '#cfd8dc'); return true; };
  // 一手：打到了就上效果
  const blow = (e, b, M, as) => {
    const hp0 = P.hp, n0 = CD_FX.length, at = { x: P.x, y: P.y }; base(e, M, as);
    if (as === 'spell') CD_FX.splice(n0);   // 不是咒：不飛紫光，畫自己的
    btFx(M.k, e, at); if (P.hp < hp0 && !S.over && !P.defend) xlEffect(e, b, M, hp0 - P.hp);
  };
  const go = (e, b, M) => {
    const d = mdist(e, P), see = !P._away && d <= (M.r || 1) && (d <= 1 || los(e.x, e.y, P.x, P.y)), as = M.sp ? 'spell' : 1, nm = b.name;
    if (M.k === 'call') {
      e.charged = 0; b.called = b.called || 0; btFx('call', e, e);
      if (b.called >= M.v) { log(`${nm}叫了半天，沒有人來。`, 'good'); return true; }
      const m = spawnFoe(b.foe, e.x, e.y + 1); m.id = 'bt' + b.id + '_c' + b.called + '_' + S.t; m.bt = b.id; m.btf = 1; placeNear(m, m.x, m.y); m.hx = e.hx; m.hy = e.hy; m.aw = 1; m.seen = S.t; b.called++;
      log(`${nm}叫來了一個幫手！`, 'bad'); UI.emote(m, '!'); return true;
    }
    if (M.k === 'heal') { e.charged = 0; const h = Math.min(e.mhp - e.hp, Math.round(e.mhp * M.v / 100)); e.hp += h; btFx('heal', e, e); UI.float(e.x, e.y, '+' + h, '#8fd07f'); log(`${nm}吞下藥，回復 ${h}。`, 'bad'); return true; }
    if (M.k === 'howl') { e.charged = 0; btFx('call', e, e); const L = S.ents.filter(o => o !== e && o.bt === b.id && !o.dead); for (const o of L) { o.aw = 1; o.seen = S.t; o.bar = (o.bar || 0) + M.v; UI.emote(o, '!'); }
      if (!L.length) e.bar += M.v * .6; log(L.length ? `${nm}一聲長嚎，跟班全撲了上來！` : `${nm}一聲長嚎，動作更快了！`, 'bad'); return true; }
    if (M.k === 'dash') {
      const [dx, dy] = d > 0 && (e.x === P.x || e.y === P.y) ? [Math.sign(P.x - e.x), Math.sign(P.y - e.y)] : e.xlD || [1, 0], a = { x: e.x, y: e.y };
      let x = e.x, y = e.y, got = 0;
      for (let i = 0; i < M.r; i++) { if (!P._away && x + dx === P.x && y + dy === P.y) { got = 1; break; } if (!xlFree(x + dx, y + dy)) break; x += dx; y += dy; }
      if (x !== e.x || y !== e.y) moveEnt(e, x, y);
      btFx('dash', a, e);
      if (got) { blow(e, b, M, 1); return true; }
      miss(e, b, M, '撲了個空，收不住腳！'); stagger(e); return true;
    }
    if (!see) return miss(e, b, M, '落了空。');
    if (M.k === 'blink') {
      const bx = Math.sign(P.x - e.x), by = Math.sign(P.y - e.y), c = [[P.x + bx, P.y + by]].concat(DIRS.map(([u, v]) => [P.x + u, P.y + v])).find(([x, y]) => mdist({ x, y }, P) === 1 && xlFree(x, y));
      if (c) { btFx('blink', e, e); moveEnt(e, c[0], c[1]); } else if (d > 1) return miss(e, b, M, '落了空。');
    }
    if (M.k === 'multi') { for (let i = 0; i < M.v && !S.over && !P.dead; i++) blow(e, b, M, as); return true; }
    blow(e, b, M, as); return true;
  };
  foeAct = function (e) {
    const b = xlBt(e), M = b && e.mon === btFid(b) && XL[b.base]; if (!M) return F0.apply(this, arguments);
    if (e.xlW) { const on = e.charged; e.xlW = 0; if (on) { const r = go(e, b, M); UI.stopAuto(); return r; } }
    if (foeIntent(e) !== 'xl') return F0.apply(this, arguments);
    const d = mdist(e, P); if (P._away || d > (M.r || 1) || (d > 1 && !los(e.x, e.y, P.x, P.y))) return false;
    e.guard = 0; nextIntent(e); e.charged = M.sp ? 'spell' : 1; e.xlW = 1; e._rt = 0;
    e.xlD = Math.abs(P.x - e.x) >= Math.abs(P.y - e.y) ? [Math.sign(P.x - e.x), 0] : [0, Math.sign(P.y - e.y)];
    log(`${b.name}${M.tell}：下一手是〈${M.n}〉！${M.w}。`, 'bad'); UI.float(e.x, e.y, M.n, '#ffb02e'); UI.stopAuto(); return true;
  };
}
// 藏刀、裝腿軟：亮招的時候貼身打牠，會吃反擊
{ const S0 = strike; strike = function (e) {
  const d = S0.apply(this, arguments), b = d > 0 && !e.dead && e.k === 'mon' && xlOn(e) && xlBt(e), M = b && XL[b.base];
  if (M && M.k === 'ctr' && mdist(e, P) === 1) { log(`${b.name}就等你出手，反手給了你一下！`, 'bad'); xlHurt(M.v, b.name + '的反擊'); }
  return d;
}; }
{ const H0 = fightHint; fightHint = function () {
  const t = H0(); if (!t) return t;
  const e = S.ents.filter(o => !o.dead && o.k === 'mon' && o.aw && mdist(o, P) <= BOW_RANGE).sort((a, b) => mdist(a, P) - mdist(b, P))[0], b = xlBt(e), M = b && XL[b.base];
  return !M || e.sb ? t : e.xlRun ? `${b.name}想跑：跑兩步喘一步，追上去` : t;
}; }
// 亮了招：提示列說招名與破法（hint.js）
function xlTell(e) { const b = xlBt(e), M = XL[b.base]; return `${b.name}下一手：〈${M.n}〉　${M.w}`; }
// 亮招時地上標出來：砸地的範圍、直撲的那條線
{ const A0 = amGround; amGround = function (now) {
  A0(now); if (!S || !S.bt) return;
  for (const e of S.ents) { if (!e.xlW || e.dead || !xlOn(e)) continue; const b = xlBt(e), M = b && XL[b.base]; if (!M) continue;
    if (M.k === 'quake') { for (let y = -M.r; y <= M.r; y++) for (let x = -M.r; x <= M.r; x++) { const n = Math.abs(x) + Math.abs(y); if (n && n <= M.r && inb(e.x + x, e.y + y) && passable(e.x + x, e.y + y)) btTile(vg, (e.x + x) * 16 - camx, (e.y + y) * 16 - camy, now); } }
    else if (M.k === 'dash') for (let i = 1; i <= M.r; i++) { const x = e.x + e.xlD[0] * i, y = e.y + e.xlD[1] * i; if (!inb(x, y) || !passable(x, y)) break; btTile(vg, x * 16 - camx, y * 16 - camy, now); }
  }
}; }

/* ---------- 二、殘血會跑 ---------- */
const XL_FLEE = ['算你狠，改天再會！', '留得青山在……讓開！', '不打了，不打了！'];
{ const M0 = monTurn; monTurn = function (e) {
  const b = xlBt(e); if (!b || b.k !== 'h' || b.fled || b.st !== 0 || !e.aw || P._away || S.over || e.trapW > 0 || e.hp > e.mhp * XL_N.flee) return M0.apply(this, arguments);
  if (!e.xlRun) { const t = pick(XL_FLEE); e.xlRun = 1; e.charged = 0; e.xlW = 0; e.seen = S.t; say(e, t); log(`${b.name}：「${t}」轉身就跑！別讓他跑了。`, 'bad'); UI.float(e.x, e.y, '想跑', '#f2b441'); UI.stopAuto(); return; }
  const d0 = mdist(e, P); if (d0 >= XL_N.away || (e.xlRun >= XL_N.runMax && d0 > 2)) return xlAway(e, b);
  if (++e.xlRun % 3 === 0) { UI.float(e.x, e.y, '喘', '#cfd8dc'); return; }
  fleeStep(e); if (mdist(e, P) <= d0 && d0 === 1) return M0.apply(this, arguments);   // 被堵住了：照打
}; }
function xlAway(e, b) {
  b.st = 4; b.fled = 1; b.back = day() + ri(XL_N.back[0], XL_N.back[1]); b.from = btMapN(b.m);
  S.ents = S.ents.filter(o => o.bt !== b.id || o.dead);
  log(`${b.name}鑽進${outdoors() ? '野地' : '暗處'}裡不見了，跟班也散了。過幾天他會在別處冒頭，下次就跑不動了。`, 'bad'); UI.refresh();
}
// 再出現：同區或鄰區、換一張圖；期限至少再留幾天
function xlBack(b, d) {
  const maps = (r) => [...new Set(BT_POOL[r].filter(p => p[2] === 'h').flatMap(p => p[3]))].filter(m => m !== b.m);
  const near = BT_ADJ[b.region].filter(r => maps(r).length), r = (!b.big && near.length && rnd() < .5) || !maps(b.region).length ? pick(near) : b.region;
  b.region = r; b.m = pick(maps(r)); [b.x, b.y] = btAim(b.m); b.st = 0; b.due = Math.max(b.due, d + XL_N.left); b.clue = 0; b.ask = []; b.dog = 0; b.called = 0; b.met = 0;
  if (b.big && S.btx.big) S.btx.big.due = Math.max(S.btx.big.due, b.due);
  btRumor(`聽說${b.name}在${btMapN(b.m)}又露面了，懸賞重新貼了出來。`, b, b.trk);
}
{ const D0 = btDay; btDay = function (d) { btS(); for (const b of S.bt) if (b.st === 4 && d >= b.back) xlBack(b, d); D0(d); xlBigDay(d); }; }

/* ---------- 三、打聽 ---------- */
const xlClue = (b) => clamp(b.clue || 0, 0, 3);
const xlR = (b) => XL_N.clue[xlClue(b)];
// 有單可問：追蹤中的、這一區或鄰區的
const xlAskList = () => (S.bt || []).filter(b => b.trk && b.st === 0 && xlClue(b) < 3 && (b.region === btRegion(mapId()) || BT_ADJ[b.region].includes(btRegion(mapId()))));
// 腳印照天氣說
const XL_TRACE = {
  h: { clear: ['腳印還是新的，鞋底缺了一角', '路邊有他生火的灰，還溫著'], rain: ['雨把腳印沖糊了，只剩一路踩倒的草', '泥裡的腳印都是水，只看得出往哪邊去'], fog: ['霧大，腳印看不清，倒聽見有人踩斷樹枝', '霧裡有人咳了一聲，就是他那嗓子'], snow: ['雪上一行腳印，還沒被蓋住', '雪地裡踩得一腳深一腳淺，跑不遠'] },
  b: { clear: ['爪印還是新的，土都翻著', '樹皮上蹭著毛，還沒乾'], rain: ['雨把爪印沖平了，只剩草倒的方向', '爪印泡了水，大了一圈，看得出往哪去'], fog: ['霧大看不見印子，只聽見牠喘氣', '霧裡有影子晃過去，比牛還低'], snow: ['雪上的爪印一路過去，邊還是利的', '雪上拖了一道痕，剛過去不久'] }
};
const xlWx = () => { const w = wxHere(); return /fog/.test(w) ? 'fog' : /snow|blizzard/.test(w) ? 'snow' : /rain|downpour/.test(w) ? 'rain' : 'clear'; };
function xlAsk(b, who) {
  (b.ask || (b.ask = [])).push(who); b.clue = xlClue(b) + 1;
  const T = pick(XL_TRACE[b.k][xlWx()]), M = XL[b.base], ta = b.k === 'h' ? '他' : '牠';
  let s = b.clue === 1 ? `「${b.name}？往${btWhere(b)}那邊去了。${T}。」` : b.clue === 2 ? `「${T}。」「當心${ta}那手〈${M.n}〉：${M.w}。」` : `「就在${btWhere(b)}，錯不了。${b.n ? `${ta}帶著 ${b.n} 個跟班。` : `${ta}是自己一個。`}」`;
  const f = pwCur();
  if (f && f.kind === 'dog' && !b.dog && b.clue < 3) { b.dog = 1; b.clue++; s += `（${f.n}湊過去聞了聞，朝${btDir(b.x, b.y)}邊叫了兩聲。）`; }
  log(`打聽${b.name}：${s.replace(/「|」/g, '')}小地圖上的圈縮小了（${b.clue}／3）。`, 'good'); UI.refresh(); return s;
}
Object.assign(HB, { xl_ask: ['bt_ic', '懸賞'] });
WK_TALK.push((e) => {
  if (!S.bt || !e || e.k !== 'npc' || isHostile(e) || e.follow || isKid(e) || e.down || S.tut) return [];
  const L = xlAskList(); if (!L.length) return [];
  const b = L.find(x => !(x.ask || []).includes(e.def));
  return [{ act: 'xl_ask', label: '打聽懸賞', extra: b ? `${b.name}・問到 ${xlClue(b)}／3` : '他知道的都說了', dis: !b }];
});
WK_ON.xl_ask = function (e) { const b = xlAskList().find(x => !(x.ask || []).includes(e.def)); if (b) this.line = xlAsk(b, e.def); };
// 指路的點跟著線索靠近（貓狗的尋蹤、鷹的報信已經減半的，取近的那個）；圈的正中就是它
for (let i = 0; i < TRK_LEAD.length; i++) if (String(TRK_LEAD[i]).includes("'lbt'")) {
  const L0 = TRK_LEAD[i]; TRK_LEAD[i] = function () {
    const r = L0.apply(this, arguments);
    for (const l of r) { const b = (S.bt || []).find(x => 'lbt' + x.id === l.k); if (!b || !l.go || !xlClue(b)) continue; const f = XL_N.scale[xlClue(b)], near = (v, g, o) => (Math.abs(g - v) <= Math.abs(Math.round(o * f)) ? g : v + Math.round(o * f));
      l.go.x = clamp(near(b.x, l.go.x, b.ox), 2, MW - 3); l.go.y = clamp(near(b.y, l.go.y, b.oy), 2, MH - 3); }
    return r;
  };
}
const xlCircs = () => (S && S.bt && S.bt.some(b => b.trk && b.st === 0 && b.m === mapId()) ? TRK_LEAD.flatMap(f => f() || []).map(l => { const b = S.bt.find(x => 'lbt' + x.id === l.k); return b && b.m === mapId() ? { b, x: l.go.x, y: l.go.y, r: xlR(b) } : null; }).filter(Boolean) : []);
{ const D0 = drawMini; drawMini = function () { D0(); for (const c of xlCircs()) btRing(mctx, c.x, c.y, c.r); }; }
{ const B0 = dynBigMap; dynBigMap = function (g, at, sc, label) {
  B0(g, at, sc, label);
  for (const c of xlCircs()) { const [x, y] = at(c.x, c.y); g.save(); g.setLineDash([sc * 1.4, sc]); for (const [w, col] of [[4, 'rgba(9,14,18,.9)'], [2, '#ffb02e']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, c.r * sc, 0, 7); g.stroke(); } g.restore(); label('懸賞・' + c.b.name, x, y, 13, '#ffb02e'); }
}; }

/* ---------- 四、領賞次數四階 ---------- */
const XL_TIER = [[1, '揭榜客', '懸賞錄開始記你打倒的人'], [4, '追痕人', '榜上會貼硬單：更難，賞銀多六成'], [10, '伏煞手', '鎮上的人開始這樣叫你'], [20, '定山客', '各區合貼的連環單，辦完另有一大筆']];
const xlTier = () => { const n = (S && S.btx && S.btx.n) || 0; return XL_TIER.filter(t => n >= t[0]).length; };
const xlTitle = () => { const t = xlTier(); return t >= 3 ? XL_TIER[t - 1][1] : ''; };
cupCallAdd(xlTitle);
{ const R0 = chRepHTML; chRepHTML = function () { const t = xlTitle(); return R0() + (t ? `<span class="rchip"${chTip(`<b>${t}</b>\n領了 ${S.btx.n} 次懸賞，各地的人這樣叫你。`)}><img src="${qbIco('bounty')}" alt=""><span>${t}</span></span>` : ''); }; }
// 硬單：到了第二階，三成五的新單是硬的
function xlHard(b) { b.hard = 1; b.hp *= XL_N.hardHp; b.dm *= XL_N.hardDm; b.reward = Math.round(b.reward * XL_N.hardPay / 10) * 10; btReg(b); b.risk = btRisk(b); return b; }
{ const N0 = btNew; btNew = function (r, d, key) { const b = N0.apply(this, arguments); return b && !key && xlTier() >= 2 && rnd() < XL_N.hardP ? xlHard(b) : b; }; }

/* ---------- 連環單：兩三個目標、跨區；每個照樣各領各的賞，全部領完另給一筆 ---------- */
const XL_BIG = [
  { n: '三關響馬', ks: ['xs_kou', 'bs_ma', 'kl_kou'], why: '三路響馬拜了把子，各佔一座關。' },
  { n: '江海水寇', ks: ['ds_fei', 'ns_hai', 'hn_zei'], why: '三股水寇共用一本帳，輪著下手。' },
  { n: '逃營三旗', ks: ['bs_bing', 'xs_bing', 'kl_bing'], why: '三個逃兵頭約好了，要湊一面自己的旗。' },
  { n: '四野兇蹄', ks: ['xs_zhu', 'ds_ling'], why: '兩頭大獸一東一西，田都不敢下。' },
  { n: '南北雙影', ks: ['bs_lang', 'ns_hu'], why: '商隊說，北邊的叫聲南邊也聽見了。' }
];
const xlKeyR = (k) => Object.keys(BT_POOL).find(r => btPool(r, k));
const xlBigN = (g) => XL_BIG[g.i];
function xlBigNew(d) {
  const X = btS(), i = X.bi = ((X.bi === undefined ? ri(0, XL_BIG.length - 1) : X.bi) + 1) % XL_BIG.length, D = XL_BIG[i], g = { i, ids: [], done: [], due: d + XL_N.bigDue, pay: 0 };
  for (const k of D.ks) { const b = btNew(xlKeyR(k), d, k); if (!b) continue; xlHard(b); b.big = 1; b.due = g.due; g.ids.push(b.id); g.pay += b.reward; }
  g.pay = Math.round(g.pay * XL_N.bigPay / 10) * 10; X.big = g;
  btRumor(`各地的榜上都貼了同一張連環單：〈${D.n}〉。`); log(`各地的委託榜貼出一張連環單：〈${D.n}〉，${g.ids.length} 個目標。`, 'sys'); return g;
}
function xlBigDay(d) {
  const X = btS(), g = X.big;
  if (!g) { if (xlTier() >= 4 && d >= (X.nb || 0)) xlBigNew(d); return; }
  // 有一個被別人收了、過期了、信物沒領：這張就不成了
  const lost = g.ids.some(id => { if (g.done.includes(id)) return false; const b = btGet(id); return !b || (b.st === 3 && !btCan(b)); });
  if (lost) { log(`連環單〈${xlBigN(g).n}〉撤了：有一個沒算在你頭上。`, 'bad'); xlBigOff(d); }
}
function xlBigOff(d) { const X = S.btx; for (const b of S.bt) if (b.big) b.big = 0; X.big = null; X.nb = d + ri(XL_N.bigGap[0], XL_N.bigGap[1]); }
// 連環單那一列：每塊榜都有，看進度；追蹤是一起追
function xlBigRow() {
  const g = S.btx && S.btx.big; if (!g) return []; const D = xlBigN(g), L = g.ids.map(btGet).filter(Boolean), left = g.due - day(), out = L.filter(b => b.st === 0), trk = out.length && out.every(b => b.trk);
  return [{ key: 'bt:big', type: 'bounty', sub: '連', ic: btIc({ foe: btPool(xlKeyR(D.ks[0]), D.ks[0])[1] }), name: `連環・${D.n}`, risk: Math.max(0, ...L.map(btRisk)), due: qbDue(left), pay: `${g.pay} 兩`, why: D.why, held: !!trk, ready: false,
    cells: [{ ic: 'pin', n: '在哪', t: qbCut([...new Set(D.ks.map(k => BT_RN[xlKeyR(k)]))].join('、'), 12), tip: L.map(b => `${b.name}：${b.st === 0 ? btWhere(b) : b.st === 4 ? '跑了，過幾天再冒頭' : '打倒了'}`).join('\n') },
      { ic: 'prog', n: '進度', t: `${g.done.length}／${g.ids.length}`, tip: '每一個的信物照樣拿到榜上領，領完最後一個就給這一筆。' },
      { ic: 'due', n: '期限', t: qbDue(left), tip: `第 ${g.due} 日前全部打倒。少一個就不算。` }, { ic: 'pay', n: '另給', t: `${g.pay} 兩`, tip: '各個目標自己的賞銀之外，再給這一筆。' }],
    btn: { label: trk ? '不追了' : '一起追', act: 'main', dis: !out.length || !boardOpen(), tip: !boardOpen() ? `${hhmm(Q_HOURS[0])} 開榜。` : out.length ? '眼下把還沒打倒的都列出來。' : '沒有在外頭的了。', go() { for (const b of out) b.trk = trk ? 0 : 1; UI.refresh(); return 'bt:big'; } }, drop: null }];
}
qbRowAdd(() => (S && P ? xlBigRow() : []));
{ const O0 = btOn; btOn = function (bid) { const L = O0.apply(this, arguments); return L.concat(S.bt.filter(b => b.big && b.st === 0 && !L.includes(b))); }; }   // 連環單的目標每塊榜都列
{ const R0 = btRow; btRow = function (b) {
  const r = R0.apply(this, arguments), M = XL[b.base]; if (b.hard) r.sub = b.big ? '連' : '硬';
  if (b.from) r.why = `${b.crime}上次在${b.from}被打跑。`;
  if (r.btn && !r.ready && !r.btn.dis && !b.trk) r.btn.tip += '跟鎮上的人說話，也能打聽他的下落。';
  if (M && ((S.btx.rec[b.base] || {}).n || xlClue(b) >= 2)) r.whyTip = `絕招〈${M.n}〉：${M.w}。`;   // 打倒過同一號的、打聽到的，滑上去看得到
  return r;
}; }

/* ---------- 領賞：升階、連環單、勢力聲望、傳聞 ---------- */
const XL_FAC = { xs: 'warlord', bs: 'xuanwu', ds: 'qinglong', ns: 'zhuque' };   // 崑崙、海內、海外的榜本來就加當地勢力的聲望（bounty.js btClaim）
// 每階兩句：{p} 你、{b} 對象
const XL_SAY = [['聽說{p}打倒了{b}，沒人認得這張臉。', '{b}倒了，聽說是個叫{p}的外地人做的。'], ['聽說{b}也栽在{p}手裡了，這是第幾個了？', '{p}專揭懸賞。{b}才貼出來沒幾天，就倒了。'],
  ['聽說{p}收拾了{b}，連差役都鬆了口氣。', '有{p}在，{b}那種貨色也橫不了幾天。'], ['{b}倒了。除了{p}，還能是誰？', '說書的把{p}打倒{b}那一段，編成了新本子。']];
const xlSay = (nm, i) => XL_SAY[clamp(xlTier(), 1, 4) - 1][i].replace('{p}', P.name).replace('{b}', nm);
{ const C0 = btClaim; btClaim = function (b) {
  const X = btS(), n0 = X.n, t0 = xlTier(); const R0 = btRumor; btRumor = function (t, q, k) { return R0(q ? t : xlSay(b.name, X.n & 1), q, k); };
  try { C0.apply(this, arguments); } finally { btRumor = R0; }
  if (X.n === n0) return;
  X.last = { nm: b.name, d: day() };
  if (XL_FAC[b.region]) fqRepAdd(XL_FAC[b.region], 1, '領懸賞');
  const t = xlTier(); if (t > t0) { facBanner(`懸賞・${XL_TIER[t - 1][1]}`, 'rare'); log(`領賞 ${X.n} 次，成了「${XL_TIER[t - 1][1]}」：${XL_TIER[t - 1][2]}。`, 'good'); }
  const g = b.big && X.big; if (!g) return UI.refresh();
  g.done.push(b.id); if (g.done.length < g.ids.length) { log(`連環單〈${xlBigN(g).n}〉${g.done.length}／${g.ids.length}。`, 'sys'); return UI.refresh(); }
  P.gold += g.pay; facBanner(`連環單・${xlBigN(g).n}`, 'rare'); log(`連環單〈${xlBigN(g).n}〉全數了結，另給 ${g.pay} 兩。`, 'good'); xlBigOff(day()); UI.refresh();
}; }
// 閒聊：領賞後六天內，偶爾有人提起（一天一次）
{ const C0 = rumorChat; rumorChat = function () {
  const X = S.btx, L = X && X.last; if (!L || day() - L.d > 6 || X.cd === day() || rnd() >= XL_N.chat) return C0.apply(this, arguments);
  X.cd = day(); return xlSay(L.nm, day() & 1);
}; }

/* ---------- 五、懸賞錄（J 面板，照見聞錄那一頁） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.xlbk { grid-template-columns: 300px 1fr; } .xlbk .gc.dim { opacity: 1; } .xlbk .gc.dim img { filter: brightness(0) invert(.26) sepia(.4) hue-rotate(150deg); }
.xlbk .tx img.pt { float: left; width: 64px; height: 64px; margin: 0 12px 6px 0; image-rendering: pixelated; background: #111c22; box-shadow: 0 0 0 1px #2a3d47; }
.xlbk .tx dl { clear: both; display: grid; grid-template-columns: auto 1fr; gap: 3px 12px; margin: 10px 0 0; font: 14px/1.6 var(--f-ui); } .xlbk .tx dt { color: var(--muted); } .xlbk .tx dd { margin: 0; color: var(--paper); }
</style>`);
{ FAC_TABS.splice(FAC_TABS.indexOf('見聞錄'), 0, '懸賞錄'); }
const XL_KEYS = Object.values(BT_POOL).flat().map(p => p[0]);
function xlBookHTML(sel) {
  const X = btS(), R = X.rec, t = xlTier(), nx = XL_TIER[t], r = R[sel], M = XL[sel];
  const list = Object.keys(BT_POOL).map(g => { const L = BT_POOL[g];
    return `<h4>${BT_RN[g]}<span>${L.filter(p => R[p[0]]).length}/${L.length}</span></h4>` + cellsHTML(L.map(p => { const q = R[p[0]];
      return q ? { ic: btIc({ foe: p[1] }), n: esc(q.nm), tip: `打倒 ${q.n} 次`, act: 'xlb', arg: p[0], sel: p[0] === sel, br: q.n > 1 ? q.n : '' } : { ic: btIc({ foe: p[1] }), n: '？？？', tip: `${BT_RN[g]}・${p[2] === 'h' ? '人' : '獸'}，還沒打倒過`, dim: 1 }; }), 0); }).join('');
  const p = r && btPool(xlKeyR(sel), sel);
  const tx = r ? `<img class="pt" src="${btIc({ foe: p[1] })}" alt=""><h3>${esc(r.nm)}</h3><p>${esc(r.c)}</p><dl><dt>在哪</dt><dd>${BT_RN[xlKeyR(sel)]}・${btMapN(r.m)}</dd><dt>打倒</dt><dd>${r.n} 次，最近第 ${r.d} 日</dd><dt>絕招</dt><dd>〈${M.n}〉${M.w}。</dd></dl>`
    : '<p class="note">還沒打倒過懸賞上的人。撞委託榜看「懸賞」，追蹤之後跟鎮上的人打聽下落。</p>';
  return `<div class="jwhd"><b>${t ? XL_TIER[t - 1][1] : '生面孔'}・領賞 ${X.n} 次</b><span>${nx ? `再領 ${nx[0] - X.n} 次到「${nx[1]}」：${nx[2]}` : '各地的連環單都貼得到你面前'}</span></div><div class="jwcx xlbk"><div class="cl">${list}</div><div class="tx">${tx}</div></div>`;
}
{ const T0 = facTabsHTML; facTabsHTML = (pg) => T0(pg).replace('>懸賞錄<', `>懸賞錄 ${XL_KEYS.filter(k => S.btx && S.btx.rec && S.btx.rec[k]).length}／${XL_KEYS.length}<`); }
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'bounty' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, R = btS().rec; if (tab === 'bounty') PANEL.pg = FAC_TABS.indexOf('懸賞錄');
  PANEL.xlSel = XL_KEYS.filter(k => R[k]).sort((a, b) => R[b].d - R[a].d)[0] || null;
  PANEL.render = function () { return this.pg !== FAC_TABS.indexOf('懸賞錄') ? r0.call(this) : { title: '勢力', cls: 'wide fac', body: facTabsHTML(this.pg) + xlBookHTML(this.xlSel) }; };
  PANEL.on.xlb = function (k) { this.xlSel = k; };
  renderPanel();
}; }
// 說明（H）「出門」頁懸賞那一行
{ const H0 = helpPages; helpPages = function () { return H0().map(([a, h]) => [a, a === '出門' ? h.replace('指名的一個。不用接，', '指名的一個，各有一招絕招：亮招那一手不打人，照提示躲。追蹤之後跟人說話能打聽下落，小地圖的圈會縮小。人殘血會跑，過幾天再冒頭。不用接，') : h]); }; }
