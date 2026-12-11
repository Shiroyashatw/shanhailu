'use strict';
/* 第 34 批 TG 百獸窟（合獸門總壇，室內圖 baishou）：崑崙丘南麓崖下的大山洞。洞外一圈圈鐵欄的獸欄，欄裡的獸長得不對。
 * 裡頭：洞口、獸籠大洞（一層層籠子與石台）、西邊的馴獸場、東邊的收料房、鐵柵門後的合獸台（門主與他的得意之作「千鈞」）。吵、腥、熱。
 * 框架在 lair_sf.js（進門規矩、交情三級、熟客才賣、髒活、手藝、全巢翻臉、首領倒下端掉），畫在 art_baishou.js。
 * 談：收獸料（價比別處好；活獸賣給他們山獵盟記一筆）、賣獸哨與鎮獸丸、入門、學配鎮獸丸、兩件髒活（抓活狼、在破曉營外下獸引子）。
 * 招牌「合一頭獸」：熟客拿兩樣獸料加 80 兩找門主，合出一頭跟著你、會打的獸（四種，看用的料）。存在 S.sfl.baishou.pet（種類）與跟著你的那個人物上。
 * 打：籠子打開（豕狼、角犬）、馴獸師、首領鱗山君與千鈞。善的路：撬開洞外的欄門放走獸（合獸門翻臉；山獵盟、破曉記好）。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  bs3_whistle: { n: '獸哨', t: 'tool', v: 30, w: 0, ic: 'bs3_whistle', desc: '一截彎骨挖的哨子。吹一聲，六格內追著你的野獸愣一下，掉頭回窩（異獸首領不理）。' },
  bs3_pill: { n: '鎮獸丸', t: 'tool', v: 14, w: 0, ic: 'bs3_pill', desc: '獸血和肉末搓的暗紅藥丸。餵給跟著你的獸，牠的傷一口氣好全。' },
  bs3_lure: { n: '獸引子', t: 'quest', v: 0, w: 1, ic: 'bs3_lure', desc: '一包浸了獸血的爛肉，麻繩捆著。放在哪，夜裡霧裡的東西就往哪聚。' },
  bs3_scale: { n: '鱗山君的鱗', t: 'valuable', v: 90, w: 0, ic: 'bs3_scale', desc: '巴掌大的青綠鱗片，從門主半邊臉上剝下來的。邊上還帶著血。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  bs3_tamer: { name: '馴獸師', g: '馴', lv: 55, hp: 72, dmg: [9, 13], heavy: [20, 26], spd: 10, armor: 4, pat: ['atk', 'bleed', 'guard', 'atk'], silver: [10, 20] },
  bs3_hound: { name: '豕狼', g: '豕', lv: 58, hp: 88, dmg: [10, 14], heavy: [22, 28], spd: 9, armor: 5, beast: true, pat: ['atk', 'charge', 'bleed', 'atk'], skin: [1, 2], meat: [1, 2] },
  bs3_maw: { name: '角犬', g: '犬', lv: 55, hp: 60, dmg: [8, 12], spd: 15, armor: 2, beast: true, pat: ['poison', 'atk', 'atk', 'bleed'], skin: [1, 1], meat: [0, 1] },
  bs3_qianjun: { name: '千鈞', g: '鈞', lv: 72, hp: 160, dmg: [13, 18], heavy: [28, 36], spd: 10, armor: 7, beast: true, pat: ['atk', 'charge', 'poison', 'atk', 'guard'], skin: [2, 3], meat: [2, 3] },
  bs3_lord: { name: '鱗山君', g: '鱗', lv: 70, hp: 170, dmg: [11, 15], heavy: [24, 30], spd: 10, armor: 6, pat: ['chant', 'atk', 'charge', 'bleed'], spell: { name: '萬獸吼', dmg: [18, 24] }, silver: [40, 70], boss: true }
});
Object.assign(FOE_SPR, {
  bs3_hound: { zz: 'bs3_hound' }, bs3_maw: { zz: 'bs3_maw' }, bs3_qianjun: { zz: 'bs3_qianjun' },
  bs3_tamer: { head: 'band', hat: '#8a3a22', hair: '#2a1a12', skin: 2, body: 'leather', cloth: '#6a3a24', pants: '#3a2418', hand: 'club', scar: 1 },
  bs3_lord: { head: 'wild', hair: '#2a3a2a', skin: 2, body: 'furcoat', cloth: '#6a3a24', trim: '#3a6a3a', build: 'tall', scar: 1 }
});
Object.assign(THREAT, { bs3_hound: ['（兩個頭一起齜牙）', '呼嚕嚕——'], bs3_maw: ['（角上掛著半截皮）', '嗷！'], bs3_qianjun: ['吼——！', '（翅膀一張，整個洞都暗了）'],
  bs3_tamer: ['「籠子開了，自己挑一頭死法。」', '「上！咬他！」'], bs3_lord: ['「你身上有什麼，我都拿來縫。」', '「千鈞，起來。」'] });

/* ---------- 人：門主、收料的、馴獸師、看籠的、縫獸匠；千鈞拴在合獸台邊 ---------- */
const BS3 = { join: 30, teach: 25, merge: 80, regular: SFLC.regular };
const BS3_SAY = {
  lord: ['你這條胳膊不錯。接在狼身上，可惜了。', '山獵盟殺一頭，我合一頭。看誰快。', '狼的牙，虎的骨。少一塊都不完整。', '別盯著我的手。這隻是借來的。',
    '千鈞吃飽了，就看著我。不吼。', '料要活的。死料接上去，三天就爛。', '外頭的人怕我，是沒見過拼好的東西。'],
  buyer: ['獸筋論斤，六兩。皮論張，十一兩。', '活的比死的貴。籠子錢你自己出。', '異獸內丹五十二兩。出了這洞，沒人給這價。', '山獵盟罵我？他們賣死的，我賣活的。',
    '啞六！三號籠的帳又沒記。', '皮子先抖一抖，有蟲的我不收。', '鐵嫂那份料錢，又讓她拿去買肉餵獸了。'],
  tamer: ['手拿開。牠咬人，不咬我。', '獸哨三十六兩。吹一聲，追你的就回窩。', '乖，崽，吃。別理那個人。', '鎮獸丸熟客才賣。生人餵，餵不出好。',
    '站遠點。你身上一股生人味，牠們不愛。', '千鈞只讓我靠近。別問為什麼。', '皮老九又剋扣肉錢。崽們一天少吃一頓。', '獸血糕八兩一塊。崽吃的，你吃也行。'],
  keeper: ['（他指了指籠子，又指了指自己的嘴，搖搖頭。）', '（他扳著指頭數籠子，數到一半，又從頭數。）', '（他往食槽裡倒肉，濺了一身血，也不擦。）',
    '（他朝西邊比了個拉弓的樣子，又連連搖手。）', '（他把一根骨頭塞進籠縫，裡頭的東西叼走了。）', '（他護著懷裡一團東西，看見你就背過身去。）'],
  stitch: ['翼狼那對肉翅，我下了七百二十針。', '縫獸跟縫衣裳一樣，針腳要藏在褶子裡。', '線要用筋，針要用骨。鐵針一縫就爛。', '縫歪了，牠一輩子都斜著走。',
    '千鈞是我縫過最好的。也是最後一頭。', '你看這條疤，一寸九針，比繡娘還密。', '鐵嫂不跟我說話。她那頭虎崽，是我下的針。']
};
// 熟了以後（交情 30）：門主把你當養熟的同類、皮老九透底、鐵嫂讓你餵、啞六給你看山雀、符三刀說手抖
const BS3_WARM = {
  lord: ['你在我這裡進出這麼多回，也算養熟了。', '千鈞今天朝我這邊轉了一下頭。你看見沒？', '有一天我也會躺上那張台子。讓三刀縫。'],
  buyer: ['給你透個底：活狼我轉手是六十兩。', '我以前也是山獵盟的。剝皮剝得比誰都快。', '你的料我先收，帳月底再算也行。'],
  tamer: ['來，你來餵。手放平，別抖。', '千鈞的眼睛是我那頭虎崽的。別跟門主說。', '你身上有點獸味了。牠們不躲你了。'],
  keeper: ['（他掀開衣襟，裡頭一隻斷翅的山雀，朝你啾了一聲。）', '（他指指左邊第三籠，雙手一合，比了個咬的動作。）', '（他塞給你一塊乾肉，自己也啃一塊。）'],
  stitch: ['實話跟你說，我的手抖了，捏不住骨針。', '門主讓我縫，我就說料不好。騙了他半年。', '哪天你要縫傷口，找我。人皮好縫。']
};
const BS3_LOOK = {
  lord: { head: 'wild', hair: '#2a3a2a', skin: 2, body: 'furcoat', cloth: '#6a3a24', trim: '#3a6a3a', build: 'tall', scar: 1, beardStyle: 'full' },
  buyer: { head: 'furcap', hat: '#75502f', hair: '#3a2a1e', skin: 1, body: 'apron', cloth: '#5a3a2a', pants: '#3a2418', build: 'stout', hand: 'abacus', beardStyle: 'mustache' },
  tamer: { head: 'braid', hair: '#2a1a12', skin: 2, body: 'leather', cloth: '#8a3a22', pants: '#3a2418', hand: 'club', scar: 1 },
  keeper: { head: 'bald', hair: '#2a1a12', skin: 3, body: 'bare', pants: '#4a3020', build: 'thin', hand: 'hoe', dirty: 1 },
  stitch: { head: 'band', hat: '#b5502c', hair: '#5a4a3a', skin: 1, body: 'vest', cloth: '#4a3020', trim: '#e8dcc0', pants: '#2a1a12', hand: 'hammer', back: 'box' }
};
LW_REG.baishou = { c: ['#6a3a24', '#75502f', '#8a3a22', '#4a3020'], p: ['#3a2418', '#2a1a12'], y: ['#b5502c', '#75502f'], h: [], b: [], dirty: .5 };
const BS3_NPCS = [
  { id: 'bs3_lord', n: '門主・鱗山君', role: '合獸門門主', job: 'priest', temper: 'proud', lvl: 10, look: BS3_LOOK.lord, pos: [28, 9], sched: [[0, 28, 9, 1]], lines: BS3_SAY.lord, warm: BS3_WARM.lord, foe: 'bs3_lord', boss: 1 },
  { id: 'bs3_buyer', n: '收料的・皮老九', role: '百獸窟收料房', job: 'trader', temper: 'stingy', lvl: 6, look: BS3_LOOK.buyer, pos: [48, 22], shop: 'bs3_shou', jobs: ['catch'], sched: [[0, 48, 22, 1], [5, 9, 21, 0], [7, 48, 22, 1], [18, 38, 22, 0], [20, 48, 22, 1]], lines: BS3_SAY.buyer, warm: BS3_WARM.buyer, foe: 'bs3_tamer' },
  { id: 'bs3_tamer', n: '馴獸師・鐵嫂', role: '合獸門馴獸師', job: 'hunter', temper: 'hot', lvl: 8, look: BS3_LOOK.tamer, pos: [8, 22], shop: 'bs3_sell', sched: [[0, 8, 22, 2], [12, 27, 20, 1], [15, 8, 22, 2]], lines: BS3_SAY.tamer, warm: BS3_WARM.tamer, foe: 'bs3_tamer' },
  { id: 'bs3_keeper', n: '看籠的・啞六', role: '百獸窟看籠的', job: 'drifter', temper: 'quiet', lvl: 6, look: BS3_LOOK.keeper, pos: [30, 24], jobs: ['lure'], sched: [[0, 30, 24, 4], [12, 26, 21, 1], [15, 30, 24, 4], [18, 37, 23, 0], [20, 30, 24, 4]], lively: 1, lines: BS3_SAY.keeper, warm: BS3_WARM.keeper, foe: 'bs3_tamer' },
  { id: 'bs3_stitch', n: '縫獸匠・符三刀', role: '合獸門縫獸匠', job: 'craft', temper: 'frank', lvl: 6, look: BS3_LOOK.stitch, pos: [26, 9], sched: [[0, 26, 9, 1]], lines: BS3_SAY.stitch, warm: BS3_WARM.stitch, foe: 'bs3_tamer' },
  { id: 'bs3_qj', n: '千鈞', role: '合獸門的獸', job: 'none', temper: 'hot', lvl: 10, look: { zz: 'bs3_qianjun' }, pos: [33, 8], sched: [[0, 33, 8, 0]], lines: ['（喉嚨裡滾著低吼，鍊子繃得筆直。）', '（牠趴著，一隻眼睛跟著你轉。）', '（鐵嫂走過，牠把頭擱在爪子上，不吼了。）', '（背上的肉翅抖了一下，又收起來。）'],
    mute: '千鈞喉嚨裡滾著低吼，鐵鍊繃得筆直。牠沒撲過來，只是盯著你。', foe: 'bs3_qianjun' }
];
for (const d of BS3_NPCS) { DEF[d.id] = Object.assign({ map: 'baishou', sfl: 'baishou', brave: 1, fence: 1, lookAsIs: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.hunter || GIFT_JOB.drifter; }

/* ---------- 招牌：合一頭獸（四種；料兩樣、80 兩，找門主） ---------- */
const BS3_PETS = {
  wolf: { n: '翼狼', spr: 'bs3_p_wolf', need: [['live_wolf', 1], ['sinew', 3]], lvl: 24, hp: 110, trait: 'bleed', say: ['（牠繞著你轉圈，肉翅拍得啪啪響。）', '（牠聞到血味，耳朵一下豎起來。）', '（牠咬自己翅根的線頭，咬得直哼。）'], note: '灰髯狼縫上一對肉翅：快，咬一口見血。' },
  boar: { n: '甲豬', spr: 'bs3_p_boar', need: [['live_boar', 1], ['beast_hide', 1]], lvl: 18, hp: 230, trait: 'tank', say: ['（牠拱你的包袱，聞有沒有吃的。）', '（牠一趴就睡，背上的殼一起一伏。）', '（牠慢吞吞跟上來，蹭了蹭你的腿。）'], note: '山豬背上縫一層異獸皮殼：皮厚，替你擋在前頭。' },
  snake: { n: '蛇犬', spr: 'bs3_p_snake', need: [['live_wolf', 1], ['snake_skin', 3]], lvl: 22, hp: 100, trait: 'poison', say: ['（狗頭搖著蹭你，後頭的蛇尾嘶了一聲。）', '（牠回頭咬自己的尾巴，尾巴也回咬牠。）', '（牠趴下來舔爪子，尾巴自己在地上畫圈。）'], note: '狼身接一條蛇尾：尾巴一掃，帶毒。' },
  red: { n: '赤角', spr: 'bs3_p_red', need: [['live_redboar', 1], ['beast_core', 1]], lvl: 34, hp: 200, trait: 'heavy', say: ['（牠拿角頂地，刨出一個坑。）', '（你一伸手，牠就低頭亮角。）', '（牠盯著遠處，鼻子噴出兩道白氣。）', '（牠撞了一下石壁，掉下一片碎石。）'], note: '赤鬃異豬吞下一顆異獸內丹、額上縫一對角：最兇，偶爾一撞頂翻人。' }
};
for (const k in BS3_PETS) { const R0 = BS3_PETS[k]; DEF['bs3_pet_' + k] = { id: 'bs3_pet_' + k, n: R0.n, role: '合獸門合出來的獸', job: 'none', temper: 'hot', lvl: R0.lvl, look: { zz: R0.spr }, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: R0.say, map: 'baishou' }; }
const bs3Pet = () => S && S.ents.find(e => e.bs3 && e.follow && !e.dead);
function bs3Merge(k) {
  const R0 = BS3_PETS[k], miss = R0.need.filter(([i, n]) => countItem(i) < n);
  if (bs3Pet()) return '「你身邊已經有一頭了。一個人只帶得住一頭。」';
  if (miss.length) return `「料不夠：${miss.map(([i, n]) => ITEMS[i].n + ' ' + countItem(i) + '／' + n).join('、')}。」`;
  if (P.gold < BS3.merge) return `「${BS3.merge} 兩。縫線也要錢。」`;
  P.gold -= BS3.merge; for (const [i, n] of R0.need) takeItems(i, n);
  passTime(120, { safe: 1 });
  const s = sflSt('baishou'); s.made++; s.pet = k;
  const h = mkNpc(DEF['bs3_pet_' + k]); h.lvl = R0.lvl; h.mhp = h.hp = R0.hp; h.bs3 = k; placeNear(h, P.x, P.y); h.follow = 1; S.ents.push(h);
  facRep('heshou', 2, '合了一頭獸'); lawDeed('sfl_dirty', false);
  log(`門主在合獸台上忙了 2 小時。${R0.n}站了起來，嗅了嗅你，跟在你腳邊。（${R0.note}）`, 'crime'); UI.refresh();
  return '「牠認你了。別讓牠餓著。」';
}
// 牠的本事：咬了帶血、帶毒、偶爾頂翻（兩倍傷害）
{ const AT0 = attack; attack = function (a, d) {
  const k = a && a.bs3, r = AT0(a, d); if (!k || !d || d === P || d.dead || !r) return r;
  const t = BS3_PETS[k].trait;
  if (t === 'bleed') d.bleed = 3; else if (t === 'poison') d.poison = 3;
  else if (t === 'heavy' && rnd() < .25) { d.hp -= r; UI.float(d.x, d.y, '頂翻', '#ff7a3a'); if (d.hp <= 0) killEnt(d, a); }
  return r;
}; }
{ const NK0 = npcKilled; npcKilled = function (e, mine) { if (e.bs3) { log(`${DEF[e.def].n}倒下了，再也沒爬起來。`, 'bad'); return; } NK0(e, mine); }; }
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) { if (!e.bs3 || sub) return to0(e, sub, atk); return [{ act: 'bs3_feed', label: '餵鎮獸丸', extra: countItem('bs3_pill') ? `生命 ${e.hp}／${e.mhp}` : '身上沒有鎮獸丸', dis: !countItem('bs3_pill') }, { act: 'bs3_free', label: '放牠走', extra: '不再跟著你' }]; }; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, e.bs3 ? `（${BS3_PETS[e.bs3].note}）` : line); if (!HEAD || HEAD.e !== e || !e.bs3) return;
  HEAD.on.bs3_feed = function () { bs3Feed(e); this.line = `（${DEF[e.def].n}舔了舔嘴。）`; };
  HEAD.on.bs3_free = function () { e.follow = 0; S.ents.splice(S.ents.indexOf(e), 1); sflSt('baishou').pet = null; headClose(); log(`${DEF[e.def].n}看了你一眼，慢慢走進荒野裡。`, 'sys'); UI.refresh(); };
}; }
function bs3Feed(e) { const i = P.inv.findIndex(it => it.id === 'bs3_pill'); if (i < 0 || !e) return false; removeItem(i, 1); e.hp = e.mhp; UI.float(e.x, e.y, '傷好了', '#e8c040'); log(`你餵了一顆鎮獸丸，${DEF[e.def].n}的傷一口氣好全了。`, 'good'); UI.refresh(); return true; }

/* ---------- 獸哨、鎮獸丸 ---------- */
{ const TU0 = toolUse; toolUse = function (idx) {
  const id = P.inv[idx] && P.inv[idx].id;
  if (id === 'bs3_whistle') {
    let n = 0; for (const e of S.ents) if (!e.dead && e.k === 'mon' && FOE[e.mon].beast && !FOE[e.mon].boss && !e.sflOf && e.aw && mdist(e, P) <= 6) { e.aw = 0; e.ret = 1; e._path = null; n++; }
    log(n ? `你吹了一聲獸哨。${n} 頭野獸愣了一下，掉頭往窩裡走。` : '你吹了一聲獸哨。附近沒有追著你的野獸。', n ? 'good' : 'sys'); passTime(2, { w: actW('item') }); UI.refresh(); return true;
  }
  if (id === 'bs3_pill') { const p = bs3Pet(); if (!p || mdist(p, P) > 3) { log('身邊沒有你的獸。鎮獸丸是給獸吃的。'); return true; } bs3Feed(p); passTime(2, { w: actW('item') }); return true; }
  return TU0(idx);
}; }

/* ---------- 店：收料房（皮老九）、馴獸師的東西（鐵嫂） ---------- */
const BS3_BUY = { hide: 11, hide_fine: 26, beast_hide: 40, sinew: 6, beast_core: 52, beast_blood: 4, live_wolf: 40, live_boar: 62, live_redboar: 175, bk_fang: 110, king_fang: 26 };
SHOPS.bs3_shou = { n: '百獸窟收料房', buys: [], only: Object.keys(BS3_BUY).filter(k => ITEMS[k]), prices: BS3_BUY, stock: [['sinew', 6, 6]],
  sflSell(id, k) { if (!/^live_/.test(id)) return; if (DEED.sell_live) lawDeed('sell_live', false); const g = gd('shanlie'); g.rep = r2(g.rep - k); log(`山獵盟那邊記下了你：活獸賣給了合獸門（山獵盟聲望 −${k}）。`, 'bad'); } };
SHOPS.bs3_sell = { n: '馴獸場', buys: [], stock: [['bs3_whistle', 2, 36], ['bs3_pill', 5, 18]], sflNeed: { bs3_pill: 1 } };
// 活獸一般店不收（guild_dark.js）；收料房收，價比鬥坑好
{ const BM0 = buysMult; buysMult = function (sh, it) { return sh === 'bs3_shou' && it && /^live_/.test(it.id) && BS3_BUY[it.id] ? 1.15 : BM0(sh, it); }; }
SHOP_CASH.bs3_shou = 300; SHOP_CASH.bs3_sell = 60;

/* ---------- 勢力卡與見聞 ---------- */
facOpen('heshou', { col: '#b5502c', emblem: BS3_EMB,
  perks: [[SFLC.regular, 'ui_coin', '熟客', '鐵柵門讓你過、見得到門主；鐵嫂肯賣鎮獸丸；門主肯替你合一頭獸、收你入門。']],
  how: [['ui_coin', '在百獸窟買賣'], ['ui_quest', '辦活 +3']] });
SHL_LORE.CODEX.c_sfl_bs3 = { cat: '地理', title: '百獸窟', text: '崑崙丘南麓崖下的大山洞，洞口堆著獸骨，風裡全是獸吼。合獸門的總壇：門主鱗山君半邊臉長鱗，一條手臂是縫上去的獸臂。洞外的獸欄裡，每一頭都長得不對。' };
SHL_LORE.CODEX.c_bs3_qj = { cat: '異獸', title: '千鈞', text: '合獸門門主的得意之作：虎身，頭上一對牛角，背上一對肉翅，尾巴是蠍子的鉤。拴在合獸台邊，平常不吼，吼起來整個洞都在抖。' };

/* ---------- 登記進三巢的框架 ---------- */
const BS3_OUT = [67, 75];   // 洞口前一格（崑崙丘南麓）
SFL.baishou = {
  n: '百獸窟', fac: 'heshou', map: 'baishou', out: ['kunlun', BS3_OUT[0], BS3_OUT[1]], inside: [27, 37], lore: 'c_sfl_bs3',
  t: {
    near: '崖腳下一個大洞，洞口堆著獸骨，風裡一陣一陣的獸吼。洞外一圈圈鐵欄，欄裡的東西長得不對。這是合獸門的地盤。',
    war: '洞裡的吼聲全停了。只剩鐵鍊拖地的聲音。', razed: '洞口的骨堆塌了一半。裡頭安安靜靜，一聲吼也沒有。',
    enter: '一股熱烘烘的腥氣撲上臉。四面八方都是吼聲、鐵鍊聲、爪子刮鐵條的聲音。', inWar: '籠門一扇一扇打開了。', inRazed: '百獸窟空了。籠子全開著，草裡只剩爪印。',
    leave: '你從洞口出來，崑崙丘的冷風一吹，身上的腥味淡了些。',
    raze: '鱗山君倒下了。那條縫上去的獸臂還抽了兩下。百獸窟端掉了。', noLearn: '案上一缽獸血、一堆暗紅藥丸。你不會配，得先入門，再找鐵嫂學。'
  },
  rule: {
    text: (tr) => tr >= 1 ? '守洞口的漢子認得你，往旁邊一讓：「進去吧，別靠籠子太近。」' : '洞口一塊骨牌：「合獸門・百獸窟。活的死的都收。生人只到收料房，鐵柵門以裡熟客才進。」',
    label: (tr) => tr >= 1 ? '進洞' : '進洞（只到收料房）', pay: () => true
  },
  war: [['bs3_hound', 19, 18], ['bs3_hound', 37, 18], ['bs3_hound', 22, 26], ['bs3_maw', 34, 26], ['bs3_maw', 8, 19], ['bs3_maw', 48, 26]],
  jobs: {
    catch: { n: '抓活狼', kind: 'bring', need: ['live_wolf', 2], pay: 50, rep: 3, deed: 'sfl_dirty', how: '抓兩頭灰髯狼裝籠帶來', tier: 0,
      give: '「兩頭灰髯狼，要活的。籠子去鬼市找人買，或者自己下夾子。」', wait: '「兩頭。活的。」', paid: '「好狼。牙口齊。」皮老九把籠子推進後頭。',
      after() { const g = gd('shanlie'); g.rep = r2(g.rep - 1); log('山獵盟那邊記下了你：替合獸門抓活獸（山獵盟聲望 −1）。', 'bad'); } },
    lure: { n: '下獸引子', kind: 'plant', item: 'bs3_lure', at: ['kunlun', 62, 30], pay: 60, rep: 3, deed: 'sfl_dirty', how: '放到破曉最前線西門外', tier: 1,
      give: '（啞六把一包滲血的東西塞給你，比了比西邊，又比了比營門。）', wait: '（啞六搖頭，指了指你懷裡那包。）', paid: '（啞六咧嘴笑了，數了錢塞給你。）',
      done: '你把獸引子塞在營西門外的拒馬底下。一股血腥味順著風往霧裡飄。',
      after() { facRep('dawn', -3, '營外被人下了獸引子'); } }
  },
  acts: ['bs3_join', 'bs3_merge', 'bs3_teach', 'bs3_ask'],
  opts(e, s, tr) {
    const o = [], id = e.def;
    if (id === 'bs3_lord') {
      o.push({ act: 'bs3_merge', label: '合一頭獸', extra: tr < 1 ? '熟客才合' : bs3Pet() ? '身邊已經有一頭' : `${BS3.merge} 兩・兩樣獸料`, dis: tr < 1 || !!bs3Pet(), cls: 'crime' });
      o.push(s.join ? { act: 'bs3_join', label: '入門', extra: '已經是門裡的人', dis: true } : { act: 'bs3_join', label: '入門', extra: tr < 1 ? '熟客才收' : `${BS3.join} 兩・成為門人`, dis: tr < 1, cls: 'crime' });
      o.push({ act: 'bs3_ask', label: '問千鈞', extra: '門主的話' });
    }
    if (id === 'bs3_tamer') o.push({ act: 'bs3_teach', label: '學配鎮獸丸', extra: s.learn ? '學過了' : tr < 2 ? '門人才教' : `${BS3.teach} 兩`, dis: !!s.learn || tr < 2 });
    return o;
  },
  act(e, a, s) {
    if (a === 'bs3_ask') { const cx = S.codex || (S.codex = []); if (!cx.includes('c_bs3_qj')) { cx.push('c_bs3_qj'); log(`【見聞・千鈞】${SHL_LORE.CODEX.c_bs3_qj.text}`, 'sys'); } return pick(['「千鈞是三頭東西拼的。拼好那天，牠把縫牠的刀咬斷了。」', '「牠不認我。牠只認鍊子。」', '「山獵盟出三百兩買牠的頭。」']); }
    if (a === 'bs3_merge') {
      UI.choice('合一頭獸', `門主把兩樣料放上合獸台：「挑一頭。」\n（${BS3.merge} 兩；跟著你、會打；一個人只帶一頭）\n\n` + Object.values(BS3_PETS).map(R0 => `${R0.n}：${R0.note}`).join('\n'),
        Object.keys(BS3_PETS).map(k => [`${BS3_PETS[k].n}（${BS3_PETS[k].need.map(([i, n]) => ITEMS[i].n + ' ' + n).join('、')}）`, () => { const r = bs3Merge(k); if (HEAD && HEAD.e === e) HEAD.line = r; else say(e, r); UI.refresh(); }]));
      return '「挑吧。」';
    }
    if (a === 'bs3_join') {
      if (s.join) return '「你已經是門裡的人了。」';
      if (['yi', 'good'].includes(kTier(P.karma))) return '「你身上沒有血腥味。合獸門不收這種人。」';
      if (P.gold < BS3.join) return `「拜門錢 ${BS3.join} 兩。」`;
      P.gold -= BS3.join; s.join = 1; facRep('heshou', 3, '入門'); UI.refresh(); log('你入了合獸門：鐵嫂肯教你配鎮獸丸了。', 'crime');
      return '門主用那隻獸爪在你手背上劃了一道：「從今天起，你身上也有獸味了。」';
    }
    if (a === 'bs3_teach') {
      if (s.learn) return '「學過了。」';
      if (P.gold < BS3.teach) return `「${BS3.teach} 兩。」`;
      P.gold -= BS3.teach; s.learn = 1; UI.refresh(); log('學會了配鎮獸丸：在收料房的藥案上做（獸血 2、生肉 1）。', 'good');
      return '「獸血兩份、肉末一撮，搓到不黏手。」';
    }
  },
  raze(e) {
    facRep('dawn', 4, '端了百獸窟'); const g = gd('shanlie'); g.rep = r2(g.rep + 3); log('山獵盟的人聽說百獸窟端了，在獵場喝了一夜的酒（山獵盟聲望 +3）。', 'good');
    if (e) { e.inv.push({ id: 'bs3_scale', n: 1 }, { id: 'bs3_pill', n: 3 }); e.gold += 60; }
  },
  dark: { amb: 52, tint: [18, 8, 4], glow: 'rgba(255,170,90,.2)' },
  fx(now, x0, y0, x1, y1) {   // 籠前一陣陣的熱氣與飄起來的草屑
    const f = now / 900;
    for (let i = 0; i < 14; i++) { const x = (h2(i, 3, 2860) * 56 + Math.sin(f + i) * 2) * 16 - camx, y = ((h2(i, 4, 2861) * 40 - f * 2 * (1 + i % 3)) % 40 + 40) % 40 * 16 - camy; R(vg, 'rgba(200,150,80,.35)', Math.round(x), Math.round(y), 2, 1); }
  }
};
SFL_RX.bs3_pill = { lair: 'baishou', n: '配鎮獸丸', need: [['beast_blood', 2], ['meat', 1]], out: ['bs3_pill', 2], mins: 60, note: '獸血兩份、肉末一撮，搓到不黏手。' };
// 下獸引子：走到營西門外就放下
SFL_TICKS.push(() => {
  const s = S.sfl && S.sfl.baishou, j = s && s.job; if (!j || j.k !== 'lure' || j.ok || P._away) return;
  const J = SFL.baishou.jobs.lure; if (mapId() !== J.at[0] || mdist(P, { x: J.at[1], y: J.at[2] }) > 2 || !countItem(J.item)) return;
  takeItems(J.item, 1); j.ok = 1; log(J.done, 'crime'); UI.refresh();
});

/* ---------- 圖 ---------- */
function bs3Open() { if (CUR_MAP !== 'baishou') return; for (const x of [27, 28]) if (OB[K(x, 13)] === O.BS3_INNER) mapSet(K(x, 13), 0); }
function buildBaishou() {
  const D = G.BS3_DIRT, ST = G.BS3_STONE, SW = G.BS3_STRAW;
  sflBlank(O.BS3_WALL, D);
  sflBlob(28, 35, 6, 3.5, D, 2851); sflRect(27, 36, 28, 38, D);   // 洞口
  sflDig([[28, 32], [28, 28]], D, 2);
  sflBlob(28, 22, 14, 6.5, D, 2852);   // 獸籠大洞
  for (let x = 15; x <= 41; x++) for (const y of [16, 17, 27, 28]) if (!OB[K(x, y)]) GR[K(x, y)] = ST;   // 上下兩層石台
  for (let x = 17; x <= 39; x++) for (const y of [18, 26]) if (!OB[K(x, y)]) GR[K(x, y)] = SW;
  sflDig([[16, 22], [12, 22]], D, 2); sflBlob(8, 22, 5.5, 5, D, 2853);   // 馴獸場
  sflDig([[41, 23], [44, 23]], D, 2); sflBlob(48, 23, 7, 5, D, 2854);   // 收料房
  sflDig([[27, 15], [27, 11]], D, 2); sflBlob(28, 7, 9, 3.5, ST, 2855);   // 合獸台
  for (const d of BS3_NPCS) { const [x, y] = d.pos; if (OB[K(x, y)] === O.BS3_WALL) sflRect(x, y, x, y, D); }
  sflWide(27, 39, O.BS3_EXIT, 2); sflPut(27, 13, O.BS3_INNER, 0); sflPut(28, 13, O.BS3_INNER, 1);
  // 洞口：旗、骨堆、骨牌
  sflPut(24, 34, O.BS3_FLAG); sflPut(32, 34, O.BS3_FLAG); sflPut(23, 36, O.BS3_BONES, 0); sflPut(33, 36, O.BS3_BONES, 1); sflPut(25, 37, O.BS3_TORCH);
  sflPut(31, 37, O.SIGN); SIGNS[K(31, 37)] = '一塊磨平的牛肩胛骨，刻著：\n「合獸門・百獸窟」\n一、生人只到收料房。\n二、鐵柵門以裡，熟客才進。\n三、手別伸進籠子。';
  // 大洞：上下兩層籠子、食槽、拴獸樁、火盆
  for (let x = 17; x <= 39; x += 3) if (x < 26 || x > 30) { sflPut(x, 16, O.BS3_CAGE, (x >> 1) % 3); if (x < 25 || x > 33) sflPut(x, 27, O.BS3_CAGE, ((x >> 1) + 1) % 3); }
  sflWide(20, 21, O.BS3_TROUGH, 2); sflWide(35, 23, O.BS3_TROUGH, 2); sflPut(25, 20, O.BS3_CHAIN); sflPut(32, 21, O.BS3_BONES, 1);
  for (const [x, y] of [[16, 19], [40, 19], [16, 25], [40, 25]]) sflPut(x, y, O.BS3_TORCH);
  // 馴獸場：拴獸樁一圈
  for (const [x, y] of [[5, 19], [11, 19], [4, 24], [12, 25]]) sflPut(x, y, O.BS3_CHAIN); sflPut(8, 18, O.BS3_TORCH); sflPut(6, 26, O.BS3_BONES, 0);
  // 收料房：皮架、藥案、骨堆
  for (const x of [44, 46, 52]) sflPut(x, 19, O.BS3_RACK); sflWide(49, 27, O.BS3_BENCH, 2); sflPut(54, 24, O.BS3_TORCH); sflPut(54, 21, O.BS3_BONES, 0); sflPut(43, 26, O.BS3_BONES, 1);
  sflPut(53, 27, O.CHEST); CONT_INIT[K(53, 27)] = { items: [{ id: 'sinew', n: 4 }, { id: 'hide', n: 2 }, { id: 'gold', n: 35 }], lock: 2, z: -1 };
  // 合獸台
  sflWide(27, 6, O.BS3_ALTAR, 2); sflPut(34, 7, O.BS3_CHAIN); sflPut(20, 6, O.BS3_TORCH); sflPut(36, 6, O.BS3_TORCH); sflPut(21, 9, O.BS3_RACK); sflPut(35, 9, O.BS3_BONES, 0);
  if (S && S.sfl && S.sfl.baishou && (S.sfl.baishou.war || sflTier('baishou') >= 1)) for (const x of [27, 28]) OB[K(x, 13)] = 0;
  sflLights();
}
MAPS.baishou = { name: '百獸窟', build: buildBaishou, key: () => 'baishou', ground: bs3Ground,
  spec: ['bs3_whistle', 'bs3_pill', 'bs3_scale'],
  init() { for (const d of BS3_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['bs3_shou', 'bs3_sell']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.BS3_EXIT], { use() { sflLeave('baishou'); }, hint() { return { how: '走上去', act: '出洞', t: '回崑崙丘', st: '', off: false }; } });
const bs3InOk = () => { const s = S && S.sfl && S.sfl.baishou; return !!(s && (s.war || sflTier('baishou') >= 1)); };
Object.assign(ODEF[O.BS3_INNER], {
  use() { if (bs3InOk()) { bs3Open(); return log('鐵柵門嘎啦啦地拉開了。', 'sys'); } UI.info('鐵柵門', '粗鐵條的柵門，門閂上纏著三圈鐵鍊。門後傳來一陣低沉的吼聲。\n（熟客才進：在這裡買賣、辦活。）'); },
  hint() { return sflHint('推門', bs3InOk() ? '' : '熟客才進', '往合獸台', !bs3InOk()); }
});
Object.assign(ODEF[O.BS3_BENCH], { use() { sflBench('baishou', '藥案'); }, hint() { return sflHint('配藥', S.sfl && S.sfl.baishou && S.sfl.baishou.learn ? '' : '還沒學'); } });
Object.assign(ODEF[O.BS3_ALTAR], { use() { const e = S.ents.find(x => x.def === 'bs3_lord' && !x.dead); if (e && mdist(e, P) <= 6) UI.interact(e); else UI.info('合獸台', '血紅的石台，四角的鐵環拴著鍊子。台上的針是骨頭磨的，線是筋。'); }, hint() { return sflHint('找門主'); } });
for (const o of [O.BS3_CAGE, O.BS3_CHAIN, O.BS3_TROUGH, O.BS3_BONES, O.BS3_TORCH, O.BS3_RACK, O.BS3_RAIL, O.BS3_FLAG]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });
Object.assign(ODEF[O.BS3_MOUTH], {
  use() { sflDoor('baishou'); },
  hint() { const s = S && S.sfl && S.sfl.baishou; return sflHint(s && s.razed ? '進去看看' : s && s.war ? '闖進去' : '進洞', s && s.razed ? '端掉了' : s && s.war ? '翻臉了' : '合獸門的洞・生人只到收料房', '百獸窟'); }
});
Object.assign(ODEF[O.BS3_PENBEAST], { use(x, y, k) { UI.info('欄裡的獸', ['豬的身子，背上又長出一個狼頭。兩個頭都在看你，一個想吃，一個想跑。', '狼的身子，頭上一對鹿角，尾巴是蠍子的鉤。牠一直在咬自己的尾巴。', '狼身拖著一條蛇尾。蛇頭沒了，尾巴還在自己扭。'][OVAR[k] || 0] + '\n\n欄門上掛著鎖。撬得開。'); }, hint() { return sflHint('看'); } });
// 撬開欄門放走獸：善的路，合獸門翻臉
Object.assign(DEED, { bs3_free: { cls: 'good_mid', base: 1.5 } }); Object.assign(DEED_N, { bs3_free: '放走合獸門的獸' });
const bs3Freed = () => !!(S && S.sfl && S.sfl.baishou && S.sfl.baishou.freed);
function bs3FreePens() {
  const s = sflSt('baishou'); if (s.freed) return; s.freed = 1;
  if (mapId() === 'kunlun') for (let k = 0; k < MW * MH; k++) { if (OB[k] === O.BS3_PENBEAST) mapSet(k, 0); else if (OB[k] === O.BS3_PENGATE) mapSet(k, O.BS3_PENGATE, 1); }
  lawDeed('bs3_free', true); facRep('dawn', 1, '放走合獸門的獸'); const g = gd('shanlie'); g.rep = r2(g.rep + 2);
  log('鎖一鬆，欄裡的東西擠出來，頭也不回地往霧裡跑了。山獵盟聲望 +2。', 'good');
  if (!s.war) sflWar('baishou', '你放走了獸欄裡的獸');
  UI.refresh();
}
Object.assign(ODEF[O.BS3_PENGATE], {
  use(x, y, k) { if (OVAR[k] === 1 || bs3Freed()) return UI.info('欄門', '欄門開著。欄裡空了。'); UI.choice('撬開欄門？', '撬開了，三個欄裡的獸都會跑掉。合獸門從此不跟你談。', [['撬開', () => bs3FreePens()]]); },
  hint(k) { return sflHint(OVAR[k] === 1 || bs3Freed() ? '看' : '撬開欄門', OVAR[k] === 1 || bs3Freed() ? '開著' : '放走獸・合獸門翻臉'); }
});
Object.assign(HB, { bs3_join: ['bs3_scale', '入門'], bs3_merge: ['bs3_pill', '合獸'], bs3_teach: ['bs3_pill', '學手藝'], bs3_ask: ['ui_rumor', '問'], bs3_feed: ['bs3_pill', '餵'], bs3_free: ['a_retreat', '放走'], sflj_catch: ['live_wolf', '抓活狼'], sflj_lure: ['bs3_lure', '下獸引'] });

/* ---------- 外面：崑崙丘南麓的洞口、獸欄（不動 map_kunlun.js：包一層 build） ---------- */
const BS3_PENS = [[57, 63, 62, 67, [62, 65], [[59, 65, 0], [60, 66, 1]]], [70, 63, 75, 67, [70, 65], [[72, 64, 1], [73, 66, 2]]], [70, 69, 75, 73, [70, 71], [[72, 71, 0], [73, 72, 2]]]];
function bs3Kunlun() {
  const put = (x, y, o, v) => { const k = K(x, y); delete NODE_AT[k]; OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  for (let y = 60; y <= 76; y++) for (let x = 55; x <= 77; x++) { const k = K(x, y); if (OB[k] && OB[k] !== O.CLIFF) put(x, y, 0); }
  // 從傷兵營往遺址的路岔出一條往南的小徑
  const seg = (ax, ay, bx, by) => { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); for (const dx of [0, 1]) { const k = K(x + dx, y); if (OB[k] && OB[k] !== O.CLIFF) put(x + dx, y, 0); GR[k] = G.KLPATH; ROAD[k] = 1; } } };
  seg(60, 56, 65, 63); seg(65, 63, 66, 75);
  // 崖腳與洞口
  for (let x = 58; x <= 76; x++) for (let y = 76; y < MH; y++) put(x, y, O.CLIFF);
  put(BS3_OUT[0] - 1, BS3_OUT[1] + 1, O.BS3_MOUTH); put(BS3_OUT[0], BS3_OUT[1] + 1, O.WIDE);
  for (const [x, y, v] of [[63, 75, 0], [64, 75, 1], [70, 75, 0], [71, 74, 1], [62, 73, 1]]) put(x, y, O.BS3_BONES, v);
  put(69, 75, O.BS3_FLAG); put(63, 72, O.SIGN); SIGNS[K(63, 72)] = '一塊插在骨堆上的牛肩胛骨：\n「合獸門・百獸窟」\n活的死的都收。\n手別伸進欄裡。';
  // 獸欄：三圈鐵欄，欄門朝小徑
  for (const [x0, y0, x1, y1, gt, beasts] of BS3_PENS) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const ex = x === x0 || x === x1, ey = y === y0 || y === y1; if (ex || ey) put(x, y, O.BS3_RAIL, ex && ey ? 2 : ey ? 0 : 1); GR[K(x, y)] = G.KLCAMP; }
    put(gt[0], gt[1], O.BS3_PENGATE, bs3Freed() ? 1 : 0);
    if (!bs3Freed()) for (const [x, y, v] of beasts) put(x, y, O.BS3_PENBEAST, v);
  }
}
{ const B0 = MAPS.kunlun.build; MAPS.kunlun.build = function () {
  const r = B0.apply(this, arguments); bs3Kunlun(); if (typeof wg3Kunlun === 'function') wg3Kunlun();
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  return r;
}; }
MAPS.kunlun.marks.push(['百獸窟', BS3_OUT[0], BS3_OUT[1] - 3]);

/* ---------- 說明頁 ---------- */
HELP_GROUP[6].push('百獸窟');   // 「暗路」那類的分頁只容得下再一頁（總壇用了），兩巢排到「各地」崑崙丘旁邊
 HELP_LEAD['百獸窟'] = '崑崙丘南麓崖下，合獸門的老巢。賣獸料、合一頭獸跟著你，或者打進去、放走欄裡的獸。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['百獸窟', kv([
    ['在哪', '崑崙丘傷兵營往遺址那條路，半路往南的小徑走到崖腳。洞外三圈鐵欄是獸欄'],
    ['交情', `生人只到收料房；熟客（合獸門聲望 ${SFLC.regular}）過鐵柵門、見門主；入門（${BS3.join} 兩）是自己人`],
    ['談', '收料房收皮、骨、筋、內丹、活獸，價比別處好（活獸賣給他們，山獵盟記一筆）。鐵嫂賣獸哨（吹了追你的野獸回窩）、鎮獸丸（熟客才賣，餵你的獸）。入門後跟鐵嫂學配鎮獸丸'],
    ['合一頭獸', `熟客找門主，${BS3.merge} 兩加兩樣料：翼狼（灰髯狼＋獸筋 3，咬了見血）、甲豬（山豬＋異獸皮，皮厚）、蛇犬（灰髯狼＋蛇蛻 3，帶毒）、赤角（赤鬃異豬＋異獸內丹，最兇）。跟著你、替你打；一次只帶一頭`],
    ['髒活', '抓兩頭活狼（山獵盟聲望跌）；把獸引子放到破曉最前線西門外（破曉聲望跌）。髒活都記一筆惡'],
    ['打', '闖進去或談時動手：全巢翻臉，籠子打開（豕狼、角犬）、千鈞掙斷鍊子。門主鱗山君倒下就端了。撬開洞外的欄門放走獸也會翻臉，但山獵盟、破曉記你的好']])]);
  return p;
}; }
