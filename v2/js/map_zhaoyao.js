'use strict';
/* V2-TB 南山・招搖鎮（圖代號 zhaoyao，大區 nanshan）：南山沿海的貿易港，船桅如林；鎮後就是山海經第一座山——招搖之山（桂、祝餘、迷穀、狌狌）。
 * 從黑水渡的南渡搭海船約十二個時辰到招搖港（ferry.js 的渡口），再搭回去；西緣 (0,40) 一條路鋪到圖邊、立「往鎮南城」的路牌（出口接鎮南城南門，6 小時）。
 * 地點：招搖港（長棧橋、大船、吊貨架、魚市、朱雀軍的稅關）、招搖鎮（聚落：行情牌樓、天星貨棧、船行、桂酒香料鋪、客店、招搖驛）、
 *   後碼頭倉房（白天鎖著，晚潮後是南山鬼市）、招搖山（桂林、祝餘草坡、迷穀林與林口、鹿蜀谷、望海石）、長右村（漁網、曬魚架、曬鹽盤）、南灘（旋龜）。
 * 招牌：跑船做買賣——行情牌樓（各大區特產今天在這裡的收價：farprice 的價差 × 牌樓的 1.2 × 每天各區浮動）、天星託運（貨託給商船，隔幾天到黑水渡、奇肱國的天星管事那裡取）、
 *   祝餘（吃了一天不餓）、迷穀花（帶著不迷路：迷穀林不會被轉回林口，大霧、暴雪也不迷路）、鬼市（晚潮才開、收贓價好、黑水聲望決定買得到什麼、搬私銅）、
 *   狌狌（狌狌石上放一罈招搖陳桂引牠出來：會偷東西，也會帶路進迷穀林）、鹿蜀（鹿蜀谷裡遠遠看得見，一靠近就跑，留下鬃毛）。
 * 存檔 S.zy { seen, lost 在迷穀林裡走了幾步, jar 放酒的時刻, xing { until } 狌狌在, lushu 鹿蜀上次跑掉的日子, mane 鬃毛還在地上（1）, ship [{ to, items [[id, n, q]], ready }],
 *   herb 交祝餘的日子, net 收網的日子, smug 搬私銅的日子, view 上過望海石, full 祝餘撐到幾時 }。
 * 測試鉤：window.ZY_FORCE = { steal: true/false, fog: true/false }。 */

const ZYC = { lodge: 9, board: 1.2, lost: 6, herb: { n: 3, pay: 12 }, net: { mins: 60, pay: 6 }, smug: { mins: 60, pay: 10 }, xing: { wait: 30, stay: 120, steal: 0.3, lead: 40 }, lushu: 3, ghostCut: 1.25 };
const ZY_ENTRY = [101, 45], ZY_JAR_AT = [34, 25], ZY_GLADE = [12, 12], ZY_MOUTH = [24, 14], ZY_STONE = [40, 6];
const zyS = () => { const d = { seen: 0, lost: 0, jar: -1, xing: null, lushu: -9, mane: 0, ship: [], herb: -1, net: -1, smug: -1, view: 0, full: 0 }; if (!S.zy) S.zy = d; for (const k in d) if (S.zy[k] === undefined) S.zy[k] = d[k]; return S.zy; };
const zyForce = (k) => window.ZY_FORCE && k in window.ZY_FORCE ? window.ZY_FORCE[k] : undefined;
const zyHere = () => !!(S && mapId() === 'zhaoyao');
const zyMigu = () => !!(S && P && countItem('zy_migu') > 0);
const zyGhostOpen = () => hs2GhostOpen();   // 照黑水渡的晚潮：20:00 開市、02:00 退潮收攤

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  zy_gui: { n: '招搖桂', t: 'material', v: 6, w: 0, ic: 'zy_gui', desc: '招搖山的桂枝，連著一串串金黃的小花。泡酒、做香、入藥都用得上。' },
  zy_wine: { n: '招搖陳桂', t: 'food', v: 14, w: 1, sat: 4, fat: -10, ic: 'zy_wine', desc: '招搖山的桂花埋在罈裡三年的酒，比青丘的桂酒烈，香氣往上衝。山上的狌狌聞到就下樹。' },
  zy_zhuyu: { n: '祝餘草', t: 'food', v: 10, w: 0, sat: 30, ic: 'zy_zhuyu', desc: '其狀如韭而青華，食之不飢。吃一株，一整天都不覺得餓。草坡上一天只長幾株。' },
  zy_migu: { n: '迷穀花', t: 'tool', v: 20, w: 0, ic: 'zy_migu', desc: '迷穀樹的花，四面都亮。帶在身上就不會迷路：迷穀林不會把你轉回林口，大霧、暴雪裡也不會走丟。' },
  zy_salt: { n: '招搖海鹽', t: 'material', v: 4, w: 1, ic: 'zy_salt', desc: '長右村的曬鹽盤曬出來的海鹽，白得發亮。醃魚、做菜都要。' },
  zy_scallop: { n: '乾貝', t: 'food', v: 6, w: 0, sat: 16, ic: 'zy_scallop', desc: '曬乾的扇貝柱，金黃一粒粒。泡開了煮粥最鮮。' },
  zy_shell: { n: '旋龜甲', t: 'valuable', v: 40, w: 1, ic: 'zy_shell', gift: 8, desc: '旋龜的背甲，紋路像轉著的漩渦。經上說佩之不聾，可以為底。' },
  zy_mane: { n: '鹿蜀鬃', t: 'valuable', v: 70, w: 0, ic: 'zy_mane', gift: 12, desc: '鹿蜀跑過留下的一撮鬃：白的，末梢一截紅。經上說佩之宜子孫。' },
  zy_copper: { n: '私銅錠', t: 'material', v: 12, w: 1, ic: 'zy_copper', desc: '沒有官印的銅錠，從炎州的私窯沿海岸小路運下來的。在鬼市才買得到。' },
  zy_hook: { n: '鐵船鉤', t: 'weapon', v: 32, w: 2, ic: 'zy_hook', slot: 'main', dmg: [5, 10], wtype: 'qiang', desc: '招搖港的水手拿來勾船、拉纜的長鉤。勾得住船，也勾得住人。' },
  zy_sachet: { n: '桂花香囊', t: 'valuable', v: 26, w: 0, ic: 'zy_sachet', gift: 6, slot: 'amulet', desc: '紅布縫的小囊，裝著曬乾的招搖桂。戴在身上，一路都是桂花香。' }
});
Object.assign(SHL_DATA.ITEMS, {
  zy_gui: { name: '招搖桂', g: '桂', wt: 0, stack: 20, type: 'mat', desc: ITEMS.zy_gui.desc }, zy_salt: { name: '招搖海鹽', g: '鹽', wt: 1, stack: 20, type: 'mat', desc: ITEMS.zy_salt.desc },
  zy_copper: { name: '私銅錠', g: '銅', wt: 1, stack: 10, type: 'mat', desc: ITEMS.zy_copper.desc }
});
Object.assign(SHL_DATA.ITEM_CLASS, { zy_gui: 'herb', zy_zhuyu: 'herb', zy_migu: 'herb', zy_salt: 'crop', zy_scallop: 'beast', zy_shell: 'beast', zy_copper: 'ore' });
SHL_DATA.BASES.zy_hook = { name: '鐵船鉤', slot: 'main', g: '鉤', ic: 'zy_hook', wtype: 'qiang', wt: 2, dmg: [5, 10], val: 32, desc: ITEMS.zy_hook.desc };
SHL_DATA.BASES.zy_sachet = { name: '桂花香囊', slot: 'amulet', g: '囊', ic: 'zy_sachet', wt: 0, val: 26, desc: ITEMS.zy_sachet.desc };
Object.assign(SHL_DATA.ENEMIES, {
  zy_turtle: { name: '旋龜', g: '龜', lv: 26, hp: 46, dmg: [5, 8], heavy: [12, 16], spd: 6, armor: 7, beast: true, pat: ['guard', 'atk', 'guard', 'charge'], skin: [0, 0], meat: [0, 0], extra: 'zy_shell' },
  zy_pirate: { name: '海盜', g: '盜', lv: 30, hp: 44, dmg: [7, 11], heavy: [15, 20], spd: 10, armor: 3, pat: ['atk', 'charge', 'atk', 'bleed'], silver: [8, 16], drop: ['zy_hook', 0.15] },
  zy_bees: { name: '野蜂群', g: '蜂', lv: 22, hp: 22, dmg: [3, 5], spd: 14, armor: 0, beast: true, pat: ['atk', 'poison', 'atk', 'atk'], skin: [0, 0], meat: [0, 0] }
});
Object.assign(THREAT, { zy_pirate: ['船上的貨，留下！', '夜裡的碼頭是我們的。', '割了他的錢袋，丟下海！'], zy_turtle: ['（喀、喀——像劈木頭的聲音。）', '（鳥頭從殼裡探了出來。）'], zy_bees: ['（嗡——）', '（一團黃黑的影子撲了過來。）'] });

/* ---------- 地點、天候、窩、採集 ---------- */
const ZY_AREAS = [
  ['後碼頭倉房', 79, 63, 9, 6, { nocamp: '倉房邊上全是貨，夜裡還有人來來去去。' }],
  ['招搖港', 88, 44, 6, 11, { nocamp: '碼頭上不能紮營。去客店住一晚。' }],
  ['迷穀林口', 25, 14, 3, 5, { wood: '少' }],
  ['迷穀林', 13, 12, 11, 10, { wood: '少' }],
  ['望海石', 40, 7, 6, 5, { wood: '少' }],
  ['祝餘草坡', 34, 18, 7, 5, { wood: '少' }],
  ['長右村', 80, 13, 10, 8, { nocamp: '村裡曬著網，別在人家門口睡。' }],
  ['招搖鎮', 60, 41, 21, 12, { nocamp: '鎮上不能紮營。去客店住一晚。' }],
  ['招搖山', 30, 14, 26, 15, { wood: '多' }],
  ['南灘', 54, 69, 12, 4, { wood: '少' }]
];
Object.assign(AREA_ID, { 後碼頭倉房: 'zy_ware', 招搖港: 'zy_port', 迷穀林口: 'zy_mouth', 迷穀林: 'zy_migu', 望海石: 'zy_stone', 祝餘草坡: 'zy_herb', 長右村: 'zy_village', 招搖鎮: 'zhaoyao', 招搖山: 'zy_mount', 南灘: 'zy_beach' });
Object.assign(SHL_DATA.WILDS, {
  zhaoyao: { risk: '低', wood: '中', scene: '南山海邊的港，船桅如林，海風裡有桂花香。', points: [], wxOverride: { from: ['snow', 'blizzard'], to: 'clear', p: 1 } },
  zy_mount: { risk: '中', wood: '多', points: [{ id: 't1', kind: 'track', enemy: 'zy_bees', max: 2, label: '蜂窩' }] },
  zy_beach: { risk: '中', wood: '少', points: [{ id: 't1', kind: 'track', enemy: 'zy_turtle', max: 2, label: '旋龜爬過的沙' }] },
  zy_ware: { risk: '低', wood: '少', points: [] }, zy_port: { risk: '低', wood: '少', points: [] }, zy_mouth: { risk: '低', wood: '少', points: [] }, zy_migu: { risk: '低', wood: '少', points: [] },
  zy_stone: { risk: '低', wood: '少', points: [] }, zy_herb: { risk: '低', wood: '少', points: [] }, zy_village: { risk: '低', wood: '少', points: [] }
});
// 海霧：清早（05–08 點）三成的時段，晴、陰改成霧；太陽一上來就散
{ const WH0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t, loc) => {
  const w = WH0(t, loc), L = loc || (S && MAPS[mapId()] && MAPS[mapId()].wx), h = Math.floor(t / 60) % 24, f = zyForce('fog');
  if (L !== 'zhaoyao' || (w !== 'clear' && w !== 'overcast') || h < 5 || h >= 8) return w;
  return (f !== undefined ? f : h2(Math.floor(t / 1440), 3, 3890) < 0.3) ? 'fog' : w;
}; }
const ZY_LAIRS = [
  { x: 52, y: 70, m: 'zy_turtle', max: 2, label: '旋龜爬過的沙', rad: 5, tr: [55, 69] },
  { x: 86, y: 68, m: 'zy_pirate', max: 2, label: '海盜', rad: 6, night: 1 },
  { x: 30, y: 9, m: 'zy_bees', max: 1, label: '蜂窩', rad: 4, tr: [32, 11] },
  { x: 16, y: 25, m: 'zy_bees', max: 1, label: '蜂窩', rad: 4, tr: [18, 26] }
];
GN[O.GN_ZY_ZHUYU] = { item: 'zy_zhuyu', kind: 'herb' };
GN[O.GN_ZY_MIGU] = { item: 'zy_migu', kind: 'herb' };
GN[O.GN_ZY_SALT] = { item: 'zy_salt', kind: 'herb' };
const ZY_LAYOUT = { 後碼頭倉房: [], 招搖港: [], 迷穀林口: [[O.GN_ZY_MIGU, 2]], 迷穀林: [], 望海石: [], 祝餘草坡: [[O.GN_ZY_ZHUYU, 3]], 長右村: [[O.GN_ZY_SALT, 3]], 招搖鎮: [], 招搖山: [], 南灘: [] };

/* ---------- 屋子（白牆小樓，門洞照 BLD 的門） ---------- */
const ZY_BLD = [
  { id: 'zy_postb', n: '招搖驛', x: 40, y: 33, w: 8, h: 6, doors: [[43, 38, {}]], wins: [[41, 38], [46, 38]] },
  { id: 'zy_wineb', n: '桂酒香料鋪', x: 61, y: 33, w: 7, h: 6, doors: [[64, 38, {}]], wins: [[62, 38], [66, 38]] },
  { id: 'zy_shipb', n: '船行', x: 70, y: 33, w: 7, h: 6, doors: [[73, 38, {}]], wins: [[71, 38], [75, 38]] },
  { id: 'zy_taxb', n: '稅關', x: 80, y: 33, w: 6, h: 5, doors: [[82, 37, {}]], wins: [[84, 37]] },
  { id: 'zy_innb', n: '招搖客店', x: 50, y: 44, w: 9, h: 7, doors: [[54, 44, {}]], wins: [[51, 44], [57, 44], [58, 47]] },
  { id: 'zy_starb', n: '天星貨棧', x: 62, y: 44, w: 11, h: 8, doors: [[67, 44, {}]], wins: [[64, 44], [70, 44]] },
  { id: 'zy_wareb', n: '後碼頭倉房', x: 72, y: 58, w: 14, h: 8, doors: [[78, 58, { ghost: 1 }]], wins: [] },
  { id: 'zy_hut1', n: '長右村漁家', x: 74, y: 8, w: 6, h: 5, doors: [[76, 12, {}]], wins: [[78, 12]] },
  { id: 'zy_hut2', n: '長右村網寮', x: 80, y: 15, w: 6, h: 5, doors: [[82, 15, {}]], wins: [[84, 15]] }
];
for (const b of ZY_BLD) { Object.assign(b, { map: 'zhaoyao', wall: O.WALL_H, floor: G.ZY_FLOOR }); BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { zy_postb: ['驛', '驛馬、歇腳'], zy_wineb: ['市', '桂酒、香料'], zy_shipb: ['市', '包船、航期'], zy_taxb: ['營', '朱雀軍稅關'], zy_innb: ['棧', '住一晚'], zy_starb: ['倉', '天星託運'], zy_wareb: ['倉', '晚潮後鬼市'] });
// 倉房的門：鬼市沒開就從裡頭閂著
const zyWareDoor = (k) => CUR_MAP === 'zhaoyao' && DOORS[k] && DOORS[k].ghost;
{ const lf0 = lockFor; lockFor = function (k) { return zyWareDoor(k) && !zyGhostOpen() && ZN[K(P.x, P.y)] !== DOORS[k].b ? 9 : lf0(k); }; }
{ const lp0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) { if (kind === 'door' && zyWareDoor(k) && !zyGhostOpen()) return UI.info('後碼頭倉房', '門從裡頭閂著，門縫透出一股鹹魚和銅鏽的味道。\n門邊用炭寫了一行小字：「潮滿，燈亮，門開。」\n（南山鬼市晚潮才開：20:00–02:00。）'); return lp0(kind, k, L); }; }

/* ---------- 人 ---------- */
// 本地人：水手短褂、頭巾、曬黑；商人各地的口音與穿著（北山的皮帽、奇肱的銅臂）；漁家斗笠
const ZY_NPCS = (function () {
  const p = (id, n, role, job, temper, o) => Object.assign({ id, n, role, job, temper, lvl: 4, per: 5, map: 'zhaoyao', lookAsIs: 1 }, o);
  return [
    p('zy_crier', '范老三', '牌樓收貨人', 'trader', 'frank', { shop: 'zy_board', look: { head: 'cap', hat: '#3a6a9a', hair: '#222', skin: 1, body: 'robe', cloth: '#f2eee2', trim: '#3a6a9a', hand: 'abacus' }, pos: [56, 39], bed: [57, 49], sleep: [22, 6], sched: [[6, 56, 39, 1]],
      lines: ['北山的皮、東山的香、海外的玉，帶來我照牌樓收嘞！', '牌樓的價一天一變哎，看準了再賣。', '別處嫌遠的東西，到了招搖就值錢嘞。', '二十年前一張白熊皮，七十兩落槌，我記得。', '沈掌櫃笑著跟你說話，你就要摸摸錢袋了。', '鬼七那邊收得多？他那叫收，我這叫唱。', '你身上那件，拿出來我看看哎。'], warm: ['跟你說，二十年只一件沒落槌：一撮鹿蜀鬃。', '你賣的貨，我都記在心裡那本帳上。', '老了，嗓子一年比一年短，唱不到最後一個字嘞。'] }),
    p('zy_star', '沈潤之', '天星貨棧掌櫃', 'trader', 'alert', { shop: 'zy_starshop', look: { head: 'futou', hair: '#222', skin: 0, body: 'robe', cloth: '#2f4a7a', trim: '#f2d040', hand: 'book' }, pos: [67, 48], bed: [71, 50], sleep: [22, 6], sched: [[6, 67, 48, 1]],
      lines: ['貨託給敝號，您人不用跟著跑。', '黑水渡三天、奇肱國五天，您到了找敝號的管事取。', '鬼市那些人搶敝號的生意。您別往後碼頭去。', '敝號的封條，貼了二十年沒破過一張。', '范老三嗓門大，您多擔待。', '鎮南的周東市是好人，就是只會數數。', '您慢走，您小心台階，您下次再來。'], warm: ['說句不客氣的：鬼七的貨，一半是從我們船上摸的。', '您……你別嫌我囉嗦。客氣是吃飯的傢伙。', '敝號……我，其實是暈船的。沒出過海。'] }),
    p('zy_shipman', '何長帆', '船行老闆', 'trader', 'frank', { ferry: 'zy', look: { head: 'band', hat: '#3a6a9a', hair: '#3a3028', skin: 3, body: 'vest', cloth: '#f2eee2', pants: '#2e3a4a', hand: 'pipe', build: 'stout' }, pos: [73, 35], bed: [75, 34], sleep: [22, 5], sched: [[5, 73, 35, 1]],
      lines: ['往黑水的船天天有，十二個時辰。', '東邊的大船去海外，等季風。等這一水再說。', '風從海上來的日子，船走得快。', '龐順水那條破渡船，漏的比載的多。', '價錢？漲了再說。潮漲價也漲。', '船行的帳跟潮一樣，一天兩回，算不完。', '桂娘問的那條船，船籍在鎮南的天星。'], warm: ['跟你說，我也沉過一回。抱著桅杆漂了兩天。', '龐順水是我師弟。不准說出去。', '你要出遠海，我挑條新船給你。'] }),
    p('zy_boat', '龐順水', '船老大', 'trader', 'mild', { ferry: 'zy', look: { head: 'kerchief', hat: '#c8402e', hair: '#2a2420', skin: 3, body: 'short', cloth: '#3a5a7a', pants: '#2e2a2c', hand: 'rod' }, pos: [99, 45], bed: [74, 35], sleep: [21, 5], sched: [[5, 99, 45, 0]],
      lines: ['上船往北，黑水南渡。帶夠乾糧，十二個時辰。', '黑水口那段水發紅，別往船外看。', '何家的船大，我的船穩。坐過的都知道。', '何長帆是我師兄。他不認，我認。'], warm: ['你坐過我的船，下回少收兩兩。……一兩。', '師兄那條大船，龍骨是我挑的木頭。'] }),
    p('zy_wine', '桂娘', '桂酒香料鋪老闆', 'trader', 'mild', { shop: 'zy_wine', look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#c8402e', trim: '#f2d040', hand: 'ladle', fem: 1 }, pos: [64, 35], bed: [66, 34], sleep: [22, 6], sched: [[7, 64, 35, 1]],
      lines: ['招搖陳桂，埋了三年才開罈。急不得。', '青丘那邊也釀桂酒，甜。我們的是烈的。', '山上的狌狌愛這一口，放一罈在石上牠就下來。', '人跟酒一樣，埋得越久，開的時候越嗆。', '阮嫂又來勸我了。勸一回，我請她喝一碗。', '慢慢喝，這酒要在嘴裡繞一圈。', '櫃底下那罈不賣。多少錢都不賣。'], warm: ['那罈是陶七走那天埋的。說回來一起開。', '青桂號。他的船叫青桂號。何老大記得。', '你喝酒的樣子，有一點像他。只有一點。'] }),
    p('zy_inn', '阮嫂', '客店掌櫃', 'trader', 'frank', { lodge: ZYC.lodge, look: { head: 'braid', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#3a6a9a', hand: 'bowl', fem: 1 }, pos: [54, 47], bed: [51, 49], sleep: [23, 6], sched: [[6, 54, 47, 1]],
      lines: [`一晚 ${ZYC.lodge} 兩，窗子朝海。吃了沒？`, '早上起霧，霧散了船就進港。先喝粥。', '夜裡別往後碼頭走，倉房那頭不乾淨。', '吃了沒？沒吃坐下，乾貝粥一碗十二兩。', '桂娘那罈酒，再等就變醋了。我說了三年。', '灶借你，鹽省著放。我手重，自己知道。', '海婆的乾貝最好，就是嘴太毒。'], warm: ['吃了沒？……你瘦了。坐下，我多舀半勺。', '我這手藝是鎮南裴姐教的。走的時候沒跟她說。', '你是我這兒住最久的。房錢……照收。'] }),
    p('zy_fish', '海婆', '魚市的魚婆', 'trader', 'hot', { shop: 'zy_fish', look: { head: 'douli', hair: '#c8c4bc', skin: 3, body: 'short', cloth: '#6a8a8a', pants: '#3a3a34', hand: 'basket', fem: 1 }, pos: [83, 47], bed: [77, 10], sleep: [20, 4], sched: [[4, 83, 47, 1], [14, 78, 14, 2]],
      lines: ['乾貝一粒一粒挑過的！嫌貴就滾！', '早上的魚最肥，過了晌午只剩鹹的！', '長右村的鹽，比北邊的白！不信你舔！', '全鎮一半的人欠我錢，另一半還沒出生！', '阿漲那死鬼，網破了三張還敢出海！', '石斑八兩，海蠣四兩，少一文都不賣！', '看什麼看？買不起就幫我搬筐！'], warm: ['死鬼，你又來了。乾貝給你挑大的。', '我孫子阿貝跑得快，搶頭香年年第二。', '你這人不欠我錢，我反而不放心。'] }),
    p('zy_tax', '雷振', '稅關伍長', 'soldier', 'alert', { look: { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#c8402e', hand: 'spear' }, pos: [82, 39], bed: [81, 34], sleep: [22, 6], sched: [[6, 82, 39, 1], [18, 86, 42, 2]],
      lines: ['進港的貨，十抽一。罵我也是十抽一。', '朱雀軍在這裡就這一個小關，人手就我們三個。', '夜裡的碼頭歸誰管？反正不歸我。', '全鎮叫我「十抽一」。我有名字，雷振。', '海婆……你別跟她說你見過我。'], warm: ['我想調回鎮南。將軍說再守一年。說了三年。', '你的貨，我少看兩眼。就兩眼。'] }),
    p('zy_ghost', '鬼七', '南山鬼市牙人', 'trader', 'quiet', { shop: 'zy_ghost', look: { head: 'hood', hair: '#111', skin: 1, body: 'robe', cloth: '#1e2a24', trim: '#3a5a44', hand: 'lantern' }, pos: [79, 62], bed: [84, 64], sleep: [3, 19], sched: [[19, 79, 62, 0]],
      lines: ['來路？不問。', '黑水盟的朋友。好東西。', '私銅。一箱。炎州山裡。', '價？看貨。看人。', '天星的沈……哼。'], warm: ['你。熟面孔了。好貨，留一件。', '范老三。唱的。我收的。都一樣。'] }),
    p('zy_herb', '老石頭', '招搖山採藥人', 'herb', 'quiet', { look: { head: 'wild', hair: '#d8d4cc', skin: 2, body: 'tunic', cloth: '#6a7a4a', pants: '#4a4a3a', hand: 'staff', back: 'basket' }, pos: [38, 20], bed: [84, 18], sleep: [20, 5], sched: [[5, 38, 20, 2], [17, 52, 30, 1]],
      lines: ['祝餘吃一株，一天不餓。別拔光。', '迷穀林進去會轉回來。帶著迷穀花。', '狌狌伏著走、站著跑。愛偷。', '雲往南跑。明天起風。', '阿漲嫌我沒下過海。海我看了六十年。', '祝餘交給我。三株十二兩。', '南薑長在林子底下。挖的時候留根。'], warm: ['我娘說海裡有東西叫我。所以不去。', '你看那塊雲。像魚肚子。後天下雨。', '阿漲小時候，是我教他看潮的。'] }),
    p('zy_fisher', '阿漲', '長右村漁頭', 'drifter', 'frank', { look: { head: 'short', hair: '#2a2420', skin: 3, body: 'bare', cloth: '#5a7a8a', pants: '#3a4a5a', hand: 'hoe', build: 'tall' }, pos: [84, 13], bed: [75, 10], sleep: [20, 4], sched: [[4, 84, 13, 2], [11, 86, 20, 2]],
      lines: ['天亮前出海，天亮了收網。', '網重的時候，多一雙手就多一分。', '南灘的旋龜別去惹，殼比船底還硬。', '礁縫的海蛇咬破我三張網了。（拍了三下船板）', '那個字別說！船上不說那個字！', '老石頭沒下過海，看天倒比誰都準。', '海婆罵歸罵，網錢她先借我的。'], warm: ['下回出海帶上你。（拍木頭）……平平安安的。', '我爹是在海上……走的。我不說那個字。', '你手勁好，收網的時候站我右邊。'] }),
    p('zy_north', '赫連松', '北山客商', 'trader', 'stingy', { look: { head: 'furcap', hat: '#6e4a2e', hair: '#5a4a3a', skin: 0, body: 'furcoat', cloth: '#8a7a66', hand: 'abacus', build: 'stout' }, pos: [60, 41], bed: [58, 48], sleep: [22, 7], sched: [[7, 60, 41, 2], [13, 84, 46, 2], [18, 55, 47, 1]],
      lines: ['北邊的皮子到了這裡，價錢翻一倍。', '熱！這裡的冬天比咱的夏天還熱。', '咱那兒的雪蓮，這裡人當草。不識貨。', '這皮帽摘不得，摘了咱就不像北山人了。'], warm: ['長右肉南山人不吃，咱吃。咱那兒沒那規矩。', '你哪天去北山，報咱的名字，客店少收兩兩。'] }),
    p('zy_qgx', '卞舟', '奇肱客商', 'trader', 'mild', { qgx: 'arm', look: { head: 'topknot', hair: '#3a3028', skin: 1, body: 'apron', cloth: '#6a4a32', pants: '#3a3430', hand: 'fan' }, pos: [68, 41], bed: [53, 49], sleep: [22, 6], sched: [[6, 68, 41, 2], [12, 82, 44, 2], [17, 66, 41, 1]],
      lines: ['我們島上的齒輪，在這裡也有人收。', '我會說你們的話，學了三年。', '（比了個圓）這個，齒輪。（比了個方）這個，箱子。', '你們兩隻手，做事慢。（揮了揮那隻銅臂）'], warm: ['（豎起銅臂的拇指）朋友。你，朋友。', '我想家。島上的風，有鐵味。'] }),
    p('zy_post', '郁守規', '驛丞', 'trader', 'mild', { look: { head: 'cap', hat: '#2a2a2a', hair: '#222', skin: 1, body: 'gown', cloth: '#5a6a5a', hand: 'flag' }, pos: [43, 35], bed: [45, 34], sleep: [22, 6], sched: [[6, 43, 35, 1]],
      lines: ['往鎮南城的官道通了，走路六個時辰。', '公文走官道，海上的信從船行走。驛律第七條。', '這裡的人沒規矩，信封上連名字都寫錯。', '船行送的信，三封丟一封。我說了沒人聽。'], warm: ['你的信，我親手遞。這才是規矩。', '我在鎮北當過驛丞。那裡有規矩，也有雪。'] })
  ];
})();
for (const d of ZY_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
LW_REG.zhaoyao = { c: ['#f2eee2', '#3a6a9a', '#5a7a8a', '#c8402e', '#6a8a8a'], p: ['#2e3a4a', '#3a3a34'], y: ['#3a6a9a', '#c8402e', '#f2eee2'], h: ['kerchief'], b: [] };

const ZY_SHOPS = {
  zy_board: { n: '行情牌樓', buys: ['x'], stock: [] },
  zy_starshop: { n: '天星貨棧', buys: ['x'], stock: [['ration', 8, 4], ['salt', 6, 3], ['hs2_rope', 4, 5], ['bedroll', 1, 14]] },
  zy_wine: { n: '桂酒香料鋪', stock: [['zy_wine', 8, 16], ['zy_gui', 10, 7], ['zy_sachet', 2, 30], ['tea', 6, 1]] },
  zy_fish: { n: '魚市', buys: ['x'], only: ['fish_small', 'hs2_inkfish'], stock: [['zy_scallop', 8, 7], ['zy_salt', 10, 4], ['fish_small', 6, 3]] },
  zy_ghost: { n: '南山鬼市', buys: 'all', fence: 1, prices: SHL_DATA.PRICES.duyin, stock: [['zy_copper', 8, 14], ['pick', 3, 18], ['zy_hook', 1, 40], ['shadow', 1, 105], ['hs2_pearl', 1, 70]] }
};
for (const id in ZY_SHOPS) { const s = ZY_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'zy_board' ? 900 : id === 'zy_ghost' ? 600 : 150; }
// 鬼市：晚潮才開；什麼都收（八折），贓物另加兩成半；黑水聲望決定買得到什麼
const ZY_GHOST_REP = { shadow: 8, hs2_pearl: 20 };
{ const CT0 = canTrade; canTrade = function (e) { if (shopOf(e) === 'zy_ghost' && !zyGhostOpen()) return '「潮還沒滿，鬼市沒開。」'; return CT0(e); }; }
{ const BM0 = buysMult; buysMult = function (sh, it) {
  if (sh === 'zy_board') { const h = specHome(it.id); return h && h !== 'nanshan' && !it.st ? 1 : 0; }   // 牌樓只收外地的特產
  const m = BM0(sh, it); if (sh !== 'zy_ghost' || m || !ITEMS[it.id] || ITEMS[it.id].t === 'quest' || ITEMS[it.id].t === 'gold') return m; return 0.8;
}; }
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === 'zy_ghost' && S.shops[sh] && S.shops[sh][i], need = s && ZY_GHOST_REP[s.id];
  if (need && hsRep() < need) return `牙人把那包貨往後一收：「生面孔不賣這個。」（黑水聲望 ${need}）`;
  return B0(e, i, n);
}; }
// 牌樓的收價：每個大區每天一個浮動（0.85～1.25），乘牌樓的 1.2；farprice.js 的遠近價差照算
const zyRegs = () => Object.keys(FAR.NAME).filter(r => r !== 'nanshan');
const zyFloat = (r, d) => 0.85 + h2(d === undefined ? day() : d, Object.keys(FAR.NAME).indexOf(r) + 1, 3891) * 0.4;
SELL_MULTS.push((e, it) => { const sh = shopOf(e); if (sh === 'zy_board') return ZYC.board * zyFloat(specHome(it.id)); if (sh === 'zy_ghost' && it.st) return ZYC.ghostCut; return 1; });
// 客店
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'zy_inn') return L0(e);
  const c = lodgeCost(ZYC.lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。窗子對著海，浪一下一下拍著棧橋，桂花香從山上飄下來。`, 'sys'); sleepUntilMorning(); return true;
}; }

/* ---------- 行情牌樓 ---------- */
const zyCrier = () => S.ents.find(e => e.def === 'zy_crier') || { k: 'npc', def: 'zy_crier' };
function zyBoardRows() {
  const e = zyCrier();
  return zyRegs().map(r => {
    const ids = [...new Set(Object.keys(MAPS).filter(m => regionOf(m) === r && MAPS[m].spec).flatMap(m => MAPS[m].spec))].filter(id => ITEMS[id] && specHome(id) === r).slice(0, 2);
    const f = zyFloat(r), f0 = zyFloat(r, day() - 1);
    return { r, n: FAR.NAME[r], ids, p: ids.map(id => sellPrice(e, { id, n: 1 })), up: f > f0 + 0.02 ? 1 : f < f0 - 0.02 ? -1 : 0 };
  }).filter(x => x.ids.length);
}
function zyBoard() {
  if (!zyS().board) { zyS().board = 1; ferryCodex('c_zy_board'); }
  openPanel({ render() {
    const rows = zyBoardRows().map(x => `<tr><td><b>${x.n}</b> ${x.up > 0 ? '<span style="color:#e86a4a">▲</span>' : x.up < 0 ? '<span style="color:#6ac0e0">▼</span>' : '<span style="color:#aaa">－</span>'}</td>`
      + x.ids.map((id, i) => `<td><img src="${icoURL(ITEMS[id].ic)}" alt="" style="width:24px;vertical-align:middle;image-rendering:pixelated"> ${ITEMS[id].n} <b>${x.p[i]}</b> 兩</td>`).join('') + '</tr>').join('');
    return { title: '行情牌樓', cls: 'wide', body: `<p class="say">${hl('范老三：「今天的價！北山、東山、西山、崑崙、海內海外——帶來就收。▲ 比昨天高，▼ 比昨天低。」')}</p>`
      + `<table style="border-collapse:collapse;line-height:2">${rows}</table><p class="note">牌樓只收外地的特產（南山本地的不收）；收價每天變。找唱價的范老三賣。</p>` };
  } });
}

/* ---------- 天星託運：貨託給商船，隔幾天到那邊的天星管事取 ---------- */
const ZY_SHIP_TO = { heishui: { n: '黑水渡', who: 'hs2_star', days: 3, fee: 8 }, qigong: { n: '奇肱國', who: 'qg_star', days: 5, fee: 15 } };
const zyShipOk = (it) => it && ITEMS[it.id] && !SHL_DATA.BASES[it.id] && !it.st && !/quest|gold/.test(ITEMS[it.id].t);
const zyShipFee = (to, n) => ZY_SHIP_TO[to].fee + Math.ceil(n / 5);
function zyShipPanel() {
  const pick = new Set();
  openPanel({ render() {
    const s = zyS(), n = [...pick].reduce((a, it) => a + (P.inv.includes(it) ? it.n : 0), 0);
    const bag = P.inv.filter(zyShipOk).map(it => `<button class="opt${pick.has(it) ? ' on' : ''}" type="button" data-act="pick" data-arg="${P.inv.indexOf(it)}"><img src="${icoURL(ITEMS[it.id].ic)}" alt="" style="width:22px;vertical-align:middle;image-rendering:pixelated"> ${ITEMS[it.id].n} ×${it.n}${pick.has(it) ? ' ✓' : ''}</button>`).join('');
    const go = Object.keys(ZY_SHIP_TO).map(to => { const T = ZY_SHIP_TO[to], c = zyShipFee(to, n), no = !n ? '先挑貨' : s.ship.length >= 3 ? '已有三批在路上' : P.gold < c ? '銀兩不足' : '';
      return `<button class="opt" type="button" data-act="send" data-arg="${to}"${no ? ' disabled' : ''}>送到${T.n}・${c} 兩・${T.days} 天${no ? '・' + no : ''}</button>`; }).join(' ');
    const mine = s.ship.map(x => `<li>往${ZY_SHIP_TO[x.to].n}：${x.items.map(([id, k]) => ITEMS[id].n + '×' + k).join('、')}・${x.ready <= day() ? '到了，去那邊的天星管事取' : '第 ' + x.ready + ' 天到'}</li>`).join('');
    return { title: '天星託運', cls: 'wide', body: `<p class="say">${hl('沈掌櫃：「挑好要託的貨，裝箱、封條、上船。到了那邊找天星的管事，報你的名字就給。」')}</p>`
      + `<div class="list">${bag || '<p class="note">背包裡沒有能託的貨（裝備、贓物、差事的東西不託）。</p>'}</div><p>已挑 ${n} 件</p><div class="row">${go}</div>` + (mine ? `<ul>${mine}</ul>` : '') };
  }, on: {
    pick(i) { const it = P.inv[+i]; if (!zyShipOk(it)) return; if (pick.has(it)) pick.delete(it); else pick.add(it); },
    send(to) { const r = zyShipSend(to, [...pick]); if (r) { pick.clear(); log(r, 'good'); } }
  } });
}
function zyShipSend(to, stacks) {
  const s = zyS(), list = stacks.filter(it => P.inv.includes(it) && zyShipOk(it)), n = list.reduce((a, it) => a + it.n, 0), c = zyShipFee(to, n);
  if (!n || s.ship.length >= 3 || P.gold < c) return '';
  P.gold -= c; const items = list.map(it => [it.id, it.n, it.q || 0]);
  for (const it of list) removeItem(P.inv.indexOf(it), it.n);
  s.ship.push({ to, items, ready: day() + ZY_SHIP_TO[to].days });
  if (s.shipDay !== day()) { s.shipDay = day(); facRep('star', 1, '託天星運貨'); }
  const rd = s.ship[s.ship.length - 1].ready; passTime(20, {}); UI.refresh();
  return `你付了 ${c} 兩。夥計把貨裝箱、貼上天星的封條，抬上往${ZY_SHIP_TO[to].n}的商船。第 ${rd} 天到。`;
}
const zyShipReady = (m) => zyS().ship.filter(x => x.to === m && x.ready <= day());
function zyShipTake(m) {
  const s = zyS(), got = zyShipReady(m); if (!got.length) return '「沒有你的貨，或者還在海上。」';
  for (const x of got) { for (const [id, n, q] of x.items) if (ITEMS[id]) addItem(id, n, 0, q || undefined); s.ship.splice(s.ship.indexOf(x), 1); }
  log(`天星的管事對著帳本點了點頭，叫夥計從倉裡抬出一口貼著招搖封條的箱子：${got.flatMap(x => x.items.map(([id, n]) => ITEMS[id].n + '×' + n)).join('、')}。`, 'good'); UI.refresh();
  return '「招搖來的，一件不少。」';
}

/* ---------- 祝餘、迷穀、迷穀林 ---------- */
// 祝餘草：吃了一天不餓（飽食補滿，往後一天不往下掉）
{ const UI0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'zy_zhuyu') return UI0(idx);
  zyS().full = S.t + 1440; P.sat = 100; log('你嚼了一株祝餘，有點像韭菜，又帶點青草的甜。肚子一下子就滿了——今天都不會餓。', 'good');
  UI.float(P.x, P.y, '不飢', '#8ad0a0'); removeItem(idx, 1); passTime(2, { w: actW('item') }); UI.refresh();
}; }
{ const TB0 = tickBody; tickBody = function (o) { const s0 = P.sat; TB0(o); if (S && S.zy && S.zy.full > S.t) P.sat = Math.max(P.sat, s0); }; }
// 迷穀花：大霧、暴雪裡不迷路
{ const WL0 = wxLost; wxLost = function () { if (zyMigu()) { wxS().lost = S.t; log('霧濃得看不見腳，懷裡的迷穀花卻亮了一下——你認得路。', 'good'); return; } return WL0(); }; }
{ const BL0 = bzLost; bzLost = function () { if (zyMigu()) { log('風雪把路都蓋了，懷裡的迷穀花亮了一下——你沒走偏。', 'good'); return; } return BL0(); }; }
// 迷穀林：沒帶迷穀花，在林子裡走幾步就被悄悄轉回林口
function zyMiguStep() {
  const s = zyS(), a = areaAt(P.x, P.y);
  if (!a || a[0] !== '迷穀林') { s.lost = 0; return; }
  if (zyMigu()) { s.lost = 0; return; }
  if (++s.lost < ZYC.lost) return;
  s.lost = 0; UI.anim(P, P.x, P.y); P.x = ZY_MOUTH[0]; P.y = ZY_MOUTH[1]; P._path = null; unstick(); stopHold(); UI.emote && UI.emote(P, '?');
  log('林子裡每一棵樹都長得一樣，黑紋一道一道……走著走著，你又回到了林口。（帶著迷穀花就不會迷路。花在林口那幾棵樹下。）', 'bad');
  ferryCodex('c_zy_migu');
}

/* ---------- 狌狌：狌狌石上放一罈酒，等半個時辰牠就下樹 ---------- */
const zyXing = () => { const x = S && S.zy && S.zy.xing; return x && x.until > S.t ? x : null; };
function zyJarUse() {
  const s = zyS(), k = K(...ZY_JAR_AT);
  if (zyXing()) return zyFollow();
  if (s.jar >= 0) return UI.info('狌狌石', '酒罈已經放上去了。躲遠一點等著——狌狌怕人。');
  if (!countItem('zy_wine')) return UI.info('狌狌石', '一塊平頂的大石，石面上有一圈圈罈底磨出的印子，旁邊的桂樹上抓痕一道一道。\n（放一罈招搖陳桂在石上，狌狌就會下樹。桂酒香料鋪有賣。）');
  takeItems('zy_wine', 1); s.jar = S.t; OVAR[k] = 1; passTime(2, {}); UI.refresh();
  log('你把一罈招搖陳桂放在石上，拔開塞子。桂花酒香一下子散開，樹上的葉子沙沙響了一陣。', 'good');
}
function zyXingCome() {
  const s = zyS(); s.jar = -1;
  const near = mdist(P, { x: ZY_JAR_AT[0], y: ZY_JAR_AT[1] }) <= 12;
  const f = zyForce('steal'), steal = f !== undefined ? f : rnd() < ZYC.xing.steal;
  const loot = steal && P.inv.filter(it => ITEMS[it.id] && !SHL_DATA.BASES[it.id] && !/quest|gold/.test(ITEMS[it.id].t) && it.id !== 'zy_migu');
  ferryCodex('c_zy_xing');
  if (loot && loot.length) {
    const it = loot[(rnd() * loot.length) | 0]; removeItem(P.inv.indexOf(it), 1); OVAR[K(...ZY_JAR_AT)] = 0;
    log(`一隻白耳朵的狌狌從桂樹上溜下來，抱起酒罈灌了一大口——又一把抓走你的${ITEMS[it.id].n}，站起來就跑，一眨眼就上了樹。`, 'bad');
    UI.refresh(); return;
  }
  s.xing = { until: S.t + ZYC.xing.stay };
  if (near) log('一隻白耳朵的狌狌伏著從桂樹上爬下來，抱著酒罈喝得眯起了眼。牠朝你吱了一聲，又往林子裡指了指。', 'good');
  UI.refresh();
}
function zyFollow() {
  const s = zyS(); if (!zyXing()) return;
  if (dangerNear()) return log('附近有敵人，狌狌不肯走。', 'bad');
  actRing(ZYC.xing.lead, '跟著狌狌走', () => {
    if (!passTime(ZYC.xing.lead, { fat: 3 })) return;
    s.xing = null; OVAR[K(...ZY_JAR_AT)] = 0;
    const t = [ZY_GLADE[0] + 2, ZY_GLADE[1] + 1]; P.x = t[0]; P.y = t[1]; P._path = null; unstick();
    log('狌狌一會兒伏著爬、一會兒站起來跑，帶你鑽進迷穀林，左一彎右一彎——林子裡亮起四面的白花，眼前是一片小小的空地。牠拍拍肚子，一溜煙不見了。', 'good');
    UI.refresh();
  });
}

/* ---------- 鹿蜀：鹿蜀谷裡遠遠看得見，一靠近就跑，留下一撮鬃 ---------- */
const zyLushuHere = () => { const s = S && S.zy; return !!(s && day() - s.lushu >= ZYC.lushu); };
function zyLushuStep() {
  const s = zyS(); if (!zyLushuHere()) return;
  const d = mdist(P, { x: ZY_GLADE[0], y: ZY_GLADE[1] }); if (d > 9) return;
  if (!s.seenLushu) { s.seenLushu = 1; log('空地那頭有一匹像馬的東西：白頭，身上虎紋，尾巴是紅的。牠抬起頭，叫了一聲，像人在唱歌。', 'good'); ferryCodex('c_zy_lushu'); }
  if (d > 4) return;
  s.lushu = day(); s.mane = 1; OB[K(...ZY_GLADE)] = O.ZY_MANE;
  log('鹿蜀甩了一下紅尾巴，一躍就沒進林子裡了。牠站過的地方留下一撮鬃毛。', 'good'); UI.refresh();
}
function zyManeTake() { const s = zyS(); if (!s.mane) return; s.mane = 0; OB[K(...ZY_GLADE)] = 0; addItem('zy_mane', 1); log('你撿起那撮鬃：白的，末梢一截紅。', 'good'); UI.refresh(); }

/* ---------- 小活：交祝餘、收網、搬私銅、上望海石 ---------- */
const zyHerbWhy = () => zyS().herb === day() ? '今天交過了' : countItem('zy_zhuyu') < ZYC.herb.n ? `要 ${ZYC.herb.n} 株祝餘` : '';
function zyHerbGive() {
  const w = zyHerbWhy(); if (w) return `「${w}。」`;
  takeItems('zy_zhuyu', ZYC.herb.n); zyS().herb = day(); P.gold += ZYC.herb.pay;
  log(`老石頭把祝餘一株株理齊，用草繩紮好，數了 ${ZYC.herb.pay} 兩給你。`, 'good'); UI.refresh();
  return '「鎮上的藥鋪收這個，給要出遠海的人帶著。」';
}
const zyNetWhy = () => zyS().net === day() ? '今天的網收完了' : hour() < 5 || hour() >= 11 ? '收網在早上（05–11 點）' : '';
function zyNet() {
  const w = zyNetWhy(); if (w) return `「${w}。」`;
  actRing(ZYC.net.mins, '幫忙收網', () => {
    if (!passTime(ZYC.net.mins, { fat: 6 })) return;
    zyS().net = day(); P.gold += ZYC.net.pay; addItem('zy_scallop', 2);
    log(`你跟長右村的漁家一起拉網，網一出水，銀光一片。阿漲塞給你 ${ZYC.net.pay} 兩、兩把乾貝。`, 'good'); UI.refresh();
  });
  return '「站穩了！一、二——拉！」';
}
const zySmugWhy = () => !zyGhostOpen() ? '晚潮來了再說' : zyS().smug === day() ? '今天的貨搬完了' : '';
function zySmug() {
  const w = zySmugWhy(); if (w) return `「${w}。」`;
  actRing(ZYC.smug.mins, '搬私銅', () => {
    if (!passTime(ZYC.smug.mins, { fat: 6 })) return;
    zyS().smug = day(); P.gold += ZYC.smug.pay;
    log(`你跟兩個苦力把一箱箱私銅從倉房扛上沒點燈的小船。牙人給了你 ${ZYC.smug.pay} 兩。`, 'crime');
    hsRepAdd(2, '替鬼市搬私銅'); facRep('star', -1, '幫黑水盟走私銅'); UI.refresh();
  });
  return '「別出聲。稅關那邊的燈還亮著。」';
}
function zyStone() {
  const s = zyS(), first = !s.view; s.view = 1;
  if (first) { ferryCodex('c_zy_stone'); log('你爬上望海石。底下是整個招搖港：船桅一根挨一根，白牆小樓沿著坡往下排到海邊。往北是長右村的漁網，往西是迷穀林黑沉沉的一片。', 'good'); }
  openPanel({ render() { return { title: '望海石', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}" alt="招搖全圖"><p class="note">石上刻著三個字：「望海石」。海風大得站不穩。</p>` }; } });
  passTime(10, {}); UI.refresh();
}

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { zy_board: ['zy_ic_board', '看牌樓'], zy_ship: ['zy_ic_ship', '託運'], zy_take: ['zy_ic_ship', '取貨'], zy_herb: ['zy_ic_herb', '交祝餘'], zy_net: ['zy_ic_net', '收網'], zy_smug: ['zy_ic_crate', '搬私銅'] });
function zyOpts(e, d, add) {
  if (d.id === 'zy_crier') add('zy_board', '看牌樓的價', '各區特產今天的收價');
  if (d.id === 'zy_star') add('zy_ship', '託運', zyS().ship.length ? `${zyS().ship.length} 批在路上` : '黑水渡三天、奇肱國五天');
  if (d.id === 'zy_herb') { const w = zyHerbWhy(); add('zy_herb', '交祝餘', w || `${ZYC.herb.n} 株換 ${ZYC.herb.pay} 兩`, !!w); }
  if (d.id === 'zy_fisher') { const w = zyNetWhy(); add('zy_net', '幫忙收網', w || `一個時辰・${ZYC.net.pay} 兩、乾貝`, !!w); }
  if (d.id === 'zy_ghost') { const w = zySmugWhy(); add('zy_smug', '搬私銅', w || `一個時辰・${ZYC.smug.pay} 兩・黑水 +2、天星 −1`, !!w); }
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), d = e.k === 'npc' && DEF[e.def]; if (sub || !d || e.st === 's') return o;
  const at = (() => { const i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); return i < 0 ? o.length : i; })(), add = [];
  const push = (act, label, extra, dis) => add.push({ act, label, extra, dis: !!dis });
  if (d.map === 'zhaoyao') zyOpts(e, d, push);
  for (const m in ZY_SHIP_TO) if (d.id === ZY_SHIP_TO[m].who && mapId() === m && S.zy && S.zy.ship.some(x => x.to === m)) { const r = zyShipReady(m).length; push('zy_take', '取招搖託運的貨', r ? `${r} 批到了` : '還在海上', !r); }
  o.splice(at, 0, ...add); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const d = DEF[e.def]; if (!HEAD || HEAD.e !== e || !HEAD.on || !d) return;
  Object.assign(HEAD.on, {
    zy_board() { headClose(); zyBoard(); }, zy_ship() { headClose(); zyShipPanel(); }, zy_take() { this.line = zyShipTake(mapId()); },
    zy_herb() { this.line = zyHerbGive(); }, zy_net() { this.line = zyNet(); }, zy_smug() { this.line = zySmug(); }
  });
}; }

/* ---------- 物件的用法 ---------- */
const zyHint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
const zyTalkTo = (who, title, t) => (x, y) => { const e = S.ents.find(q => q.def === who && !q.dead && q.st !== 's' && mdist(q, { x, y }) <= 5); if (e) UI.interact(e); else UI.info(title, t); };
Object.assign(ODEF[O.ZY_FERRY], { use() { ferryUse('zy'); }, hint() { return ferryHint('zy'); } });
Object.assign(ODEF[O.ZY_BOARD], { use() { zyBoard(); }, hint() { return zyHint('看行情'); } });
Object.assign(ODEF[O.ZY_JAR], { use() { zyJarUse(); }, hint() { const s = S.zy; return zyXing() ? zyHint('跟狌狌走', '牠會帶路') : s && s.jar >= 0 ? zyHint('等狌狌', '躲遠一點', true) : zyHint('放酒', countItem('zy_wine') ? '一罈招搖陳桂' : '沒有招搖陳桂', !countItem('zy_wine')); } });
Object.assign(ODEF[O.ZY_SEASTONE], { use() { zyStone(); }, hint() { return zyHint('登上去看'); } });
Object.assign(ODEF[O.ZY_MANE], { use() { zyManeTake(); }, hint() { return zyHint('撿鬃毛'); } });
Object.assign(ODEF[O.ZY_STALL], { use(x, y) { const v = OVAR[K(x, y)] || 0; if (v) { if (!zyGhostOpen()) return UI.info('鬼市的攤', '黑布蓋著，沒有人。'); return zyTalkTo('zy_ghost', '鬼市的攤', '牙人不在。')(x, y); } zyTalkTo('zy_fish', '魚攤', '海婆不在，竹籃裡只剩幾條小魚。')(x, y); }, hint(k) { return zyHint(OVAR[k] ? '看貨' : '買魚'); } });
Object.assign(ODEF[O.ZY_FLAG], { use(x, y) { UI.info('旗', OVAR[K(x, y)] ? '朱紅的旗，繡一隻黑鳥：朱雀軍。南山歸他們管，招搖港只設了一個小稅關。' : '深藍的旗，一顆金星：天星商會。招搖港一半的船掛這面旗。'); }, hint() { return zyHint('看旗'); } });
Object.assign(ODEF[O.ZY_CRATE], { use() { UI.info('貨箱', ODEF[O.ZY_CRATE].t + '\n箱子上沒有天星的封條，也沒有稅關的印。'); }, hint() { return zyHint('看貨箱'); } });

/* ---------- 每步、每刻 ---------- */
{ const MS0 = mapStepped; mapStepped = function () { MS0(); if (zyHere() && !S.over && !PANEL) { zyMiguStep(); zyLushuStep(); } }; }
function zhaoyaoTick(o) {
  if (!S || S.over) return;
  const s = zyS();
  for (const id in ZY_SHOPS) if (!S.shops[id]) { S.shops[id] = ZY_SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (s.jar >= 0 && S.t - s.jar >= ZYC.xing.wait && !zyXing()) zyXingCome();
  if (s.xing && s.xing.until <= S.t) { s.xing = null; if (CUR_MAP === 'zhaoyao') OVAR[K(...ZY_JAR_AT)] = 0; }
  if (P._away || (o && o.sleep)) return;
  if (!s.seen) { s.seen = 1; ferryCodex('c_zy_town'); }
}
SHL_LORE.CODEX.c_zy_town = { cat: '地理', title: '招搖之山', text: '南山經之首曰鵲山，其首曰招搖之山，臨於西海之上，多桂，多金玉。山腳的港叫招搖，船桅如林，各地的貨都往這裡走。' };
SHL_LORE.CODEX.c_zy_board = { cat: '地理', title: '招搖的行情牌樓', text: '鎮中央一座朱柱藍瓦的牌樓，牌上一排排木籤寫著各地特產今天的收價。跑船的人說：東西越遠越值錢，到了招搖最值錢。' };
SHL_LORE.CODEX.c_zy_migu = { cat: '地理', title: '迷穀', text: '有木焉，其狀如穀而黑理，其華四照，其名曰迷穀，佩之不迷。招搖山西邊一整片都是迷穀，沒帶花的人進去，轉一圈又走出來。' };
SHL_LORE.CODEX.c_zy_stone = { cat: '地理', title: '望海石', text: '招搖山頂一塊斜立的白石。站上去看得見整個招搖港、長右村的漁網、迷穀林，天晴時還看得見往黑水去的船帆。' };
SHL_LORE.CODEX.c_zy_xing = { cat: '異獸', title: '狌狌', text: '有獸焉，其狀如禺而白耳，伏行人走，其名曰狌狌，食之善走。招搖山的狌狌愛酒、會偷東西，喝高興了也會給人帶路。' };
SHL_LORE.CODEX.c_zy_lushu = { cat: '異獸', title: '鹿蜀', text: '其狀如馬而白首，其文如虎而赤尾，其音如謠，名曰鹿蜀，佩之宜子孫。迷穀林深處偶爾看得見牠，一靠近就跑。' };
SHL_LORE.CODEX.c_zy_turtle = { cat: '異獸', title: '旋龜', text: '其狀如龜而鳥首虺尾，其名曰旋龜，其音如判木，佩之不聾，可以為底。招搖的南灘上常見，殼比船底還硬。' };
KILL_HOOKS.push((e) => { if (e.mon === 'zy_turtle') ferryCodex('c_zy_turtle'); });

/* ---------- 生成 ---------- */
function buildZhaoyao() {
  GR = new Uint16Array(MW * MH).fill(G.DEEP); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v, n) => { put(x, y, o, v); for (let i = 1; i < (n || 2); i++) put(x + i, y, O.WIDE); };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const road = (x0, y0, x1, y1, g) => rect(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), (x, y) => { gset(x, y, g || G.ZY_STEP); ROAD[K(x, y)] = 1; });
  const line = (pts, w) => { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [tx, ty] = pts[i]; while (true) { road(x, y, x + (w || 1) - 1, y + (w || 1) - 1); if (x === tx && y === ty) break; if (x !== tx && (y === ty || h2(x, y, 3892) < .5)) x += Math.sign(tx - x); else y += Math.sign(ty - y); } } };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)];
  // 陸地：東邊、南邊是海，岸線照雜訊抖
  const land = new Uint8Array(MW * MH);
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const n = (vnoise(x / 6, y / 6, 3893) - .5) * 4, ex = 90 + 3 * Math.sin(y / 7) + n, sy = (x >= 68 ? 66 : 70) + 2 * Math.sin(x / 6) + n * .6;
    if (x < ex && (x < 46 || y < sy)) land[K(x, y)] = 1;
  });
  const near = (x, y, r, want) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (inb(a, b) && land[K(a, b)] === want) return true; } return false; };
  rect(0, 0, MW - 1, MH - 1, (x, y) => { const k = K(x, y); if (land[k]) GR[k] = near(x, y, 2, 0) ? G.ZY_SAND : G.ZY_GRASS; else GR[k] = near(x, y, 2, 1) ? G.SHALLOW : G.DEEP; });
  // 招搖山：西北一大片林；迷穀林、祝餘草坡、山頂的岩
  rect(0, 0, 54, 30, (x, y) => { const k = K(x, y); if (GR[k] === G.ZY_GRASS && ((x - 26) / 28) ** 2 + ((y - 12) / 17) ** 2 + (vnoise(x / 5, y / 5, 3894) - .5) * .5 < 1) GR[k] = G.ZY_FOREST; });
  rect(1, 1, 23, 23, (x, y) => { if (inArea(ZY_AREAS[3], x, y)) gset(x, y, G.ZY_MIGU); });
  rect(26, 12, 42, 24, (x, y) => { if (inArea(ZY_AREAS[5], x, y)) gset(x, y, G.ZY_HERB); });
  rect(33, 1, 47, 13, (x, y) => { if (Math.hypot(x - 40, (y - 7) * 1.2) + (vnoise(x / 3, y / 3, 3895) - .5) * 3 < 6) gset(x, y, G.ZY_ROCK); });
  // 倉房後的貨場、後碼頭的木板
  rect(68, 56, 89, 67, (x, y) => { if (land[K(x, y)]) gset(x, y, G.ZY_YARD); });
  rect(70, 66, 92, 69, (x, y) => gset(x, y, G.ZY_PLANK));
  // 路：往鎮南城的路（西緣 0,40）、大街、往山上的石階、往長右村、往倉房；碼頭的泊岸與棧橋
  road(0, 40, 89, 41);
  road(48, 36, 60, 39); road(52, 26, 53, 35);
  line([[52, 26], [46, 23], [42, 18], [40, 12], [40, 10]]); line([[46, 23], [36, 24], [30, 20], [25, 15]]); road(23, 13, 26, 15);
  road(68, 14, 69, 39); road(68, 13, 88, 14);
  road(78, 42, 79, 57); road(43, 39, 43, 39); road(64, 39, 64, 39); road(73, 39, 73, 39); road(82, 38, 82, 39); road(54, 42, 54, 43); road(67, 42, 67, 43);
  rect(80, 42, 85, 54, (x, y) => { gset(x, y, G.ZY_STEP); ROAD[K(x, y)] = 1; });
  rect(86, 34, 91, 55, (x, y) => { gset(x, y, G.ZY_PLANK); ROAD[K(x, y)] = 1; });
  road(86, 44, 104, 45, G.ZY_PLANK); road(88, 37, 99, 37, G.ZY_PLANK); road(86, 51, 96, 51, G.ZY_PLANK); road(86, 13, 97, 13, G.ZY_PLANK);
  rect(92, 34, 110, 55, (x, y) => { const k = K(x, y); if (GR[k] !== G.ZY_PLANK) GR[k] = G.DEEP; });
  // 屋子
  for (const b of ZY_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); ROAD[K(x, y)] = 0; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 屋裡：床、櫃、桌椅、酒罈、貨箱
  for (const [x, y] of [[45, 34], [66, 34], [75, 34], [81, 34], [51, 49], [53, 49], [57, 49], [71, 50], [75, 10], [77, 10], [84, 18]]) put(x, y, O.BED);
  put(44, 36, O.TABLE); put(46, 36, O.CHAIR); put(62, 34, O.BARREL); put(62, 36, O.BARREL); put(67, 36, O.BARREL); put(71, 35, O.TABLE); put(84, 35, O.TABLE);
  for (const [x, y] of [[63, 46], [63, 48], [63, 50], [65, 50], [69, 50], [71, 46], [71, 48]]) put(x, y, O.CRATE);
  put(55, 49, O.TABLE); put(56, 49, O.CHAIR); put(81, 17, O.ZY_NET, 1);
  // 倉房（鬼市）：攤子、貨箱、私銅
  wide(73, 60, O.ZY_STALL, 1); wide(81, 60, O.ZY_STALL, 1); put(77, 63, O.ZY_CRATE, 2); put(74, 63, O.ZY_CRATE, 1); put(83, 63, O.ZY_CRATE, 2); put(84, 64, O.BED);
  for (const [x, y, o, v] of [[74, 59, O.SHELF], [76, 59, O.SHELF], [81, 59, O.SHELF], [83, 59, O.SHELF], [73, 64, O.BARREL], [76, 64, O.ZY_CRATE, 0], [75, 64, O.ZY_CRATE, 1], [82, 64, O.BARREL], [84, 62, O.ZY_CRATE, 1]]) if (free(x, y)) put(x, y, o, v);   // 倉房白天也是倉房：靠牆的貨架、角落的桶與箱
  sign(77, 57, '「後碼頭倉房」\n白天鎖著。\n晚潮（20:00–02:00）才開：南山鬼市。來路不問，生面孔看不到好貨（黑水聲望）。');
  // 私銅道・招搖鎮段：碼頭邊一排貨箱
  for (let x = 71; x <= 88; x += 2) if (free(x, 56) && x !== 78 && x !== 79) put(x, 56, O.ZY_CRATE, (x >> 1) % 3);
  // 招搖港：棧橋上的繫船樁、吊貨架、渡船、大船、魚市、稅關的旗
  for (const [x, y] of [[92, 43], [96, 43], [100, 43], [92, 46], [96, 46], [90, 36], [94, 38], [98, 38], [90, 52], [94, 52], [90, 12], [94, 14]]) if (free(x, y) && GR[K(x, y)] !== G.ZY_PLANK) put(x, y, O.ZY_POST);
  for (const [x, y] of [[92, 42], [96, 42], [100, 42], [96, 47], [92, 47], [92, 38], [96, 36], [92, 52], [92, 50], [96, 12], [92, 14]]) if (GR[K(x, y)] === G.ZY_PLANK && free(x, y)) put(x, y, O.ZY_POST);
  wide(100, 46, O.ZY_FERRY, 0, 3);
  wide(94, 40, O.ZY_SHIP, 0, 4); wide(97, 48, O.ZY_SHIP, 1, 4); wide(92, 54, O.ZY_SHIP, 0, 4); wide(98, 33, O.ZY_SHIP, 1, 4);
  put(88, 43, O.ZY_CRANE); put(88, 48, O.ZY_CRANE);
  wide(81, 47, O.ZY_STALL, 0); wide(84, 50, O.ZY_STALL, 0); wide(81, 52, O.ZY_STALL, 0); put(86, 53, O.BARREL); put(80, 45, O.BARREL);
  put(79, 34, O.ZY_FLAG, 1); put(86, 39, O.ZY_FLAG, 1); put(61, 43, O.ZY_FLAG, 0); put(73, 43, O.ZY_FLAG, 0); put(90, 47, O.ZY_FLAG, 0);
  sign(101, 43, '「招搖港」\n渡船：往黑水南渡，約十二個時辰，四十兩。06:00–16:00 開船。帶夠乾糧。\n大船往海外要等季風（船行問航期）。');
  sign(84, 39, '「朱雀軍稅關」\n進港的貨十抽一。私銅、私鹽，查到沒收。');
  // 招搖鎮：牌樓的小廣場、燈籠、驛站馬棚、路牌
  wide(55, 36, O.ZY_BOARD, 0, 3);
  wide(40, 30, O.ZY_STABLE, 0, 3);
  sign(59, 39, '「招搖鎮」\n東：港、魚市、稅關、渡船（往黑水）\n北：長右村；西北：招搖山（祝餘、迷穀林、望海石）\n南：天星貨棧、後碼頭倉房\n西：往鎮南城');
  sign(2, 39, '「往鎮南城」\n沿海的官道往西北，約 6 個時辰。\n朱雀軍的治所，夜裡才熱鬧。');
  for (const [x, y] of [[50, 39], [60, 39], [70, 39], [77, 42], [86, 41], [80, 43], [50, 42], [66, 42], [52, 30], [77, 55], [88, 40], [84, 58]]) if (free(x, y)) put(x, y, O.ZY_LAMP);
  // 招搖山：桂樹撒滿林子；迷穀林是密密的迷穀樹，挖一條彎路到鹿蜀谷；狌狌石、望海石
  rect(0, 0, 54, 30, (x, y) => { const k = K(x, y); if (GR[k] !== G.ZY_FOREST || OB[k] || ROAD[k]) return; const h = h2(x, y, 3896); if (h < .14) put(x, y, O.ZY_GUI, (h2(x, y, 3897) * 3) | 0); else if (h < .18) put(x, y, O.ZY_ROCK, (h2(x, y, 3898) * 2) | 0); });
  rect(0, 0, 24, 24, (x, y) => { const k = K(x, y); if (GR[k] === G.ZY_MIGU && !OB[k] && h2(x, y, 3899) < .5) put(x, y, O.ZY_MIGUT, (h2(x, y, 3900) * 3) | 0); });
  { const pts = [[23, 14], [19, 16], [16, 19], [11, 18], [7, 15], [8, 10], [12, 7], [15, 10], [ZY_GLADE[0], ZY_GLADE[1]]];
    for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [tx, ty] = pts[i]; while (x !== tx || y !== ty) { if (x !== tx && (y === ty || h2(x, y, 3901) < .5)) x += Math.sign(tx - x); else y += Math.sign(ty - y); const k = K(x, y); if (OB[k] === O.ZY_MIGUT) OB[k] = 0; } } }
  rect(ZY_GLADE[0] - 3, ZY_GLADE[1] - 3, ZY_GLADE[0] + 3, ZY_GLADE[1] + 3, (x, y) => { if (Math.hypot(x - ZY_GLADE[0], y - ZY_GLADE[1]) > 2.9) return; OB[K(x, y)] = 0; gset(x, y, Math.hypot(x - ZY_GLADE[0], y - ZY_GLADE[1]) < 1.6 ? G.ZY_HERB : G.ZY_GRASS); });
  if (S && S.zy && S.zy.mane) put(...ZY_GLADE, O.ZY_MANE);
  rect(20, 9, 27, 19, (x, y) => { const k = K(x, y); if (OB[k] === O.ZY_MIGUT && h2(x, y, 3902) < .6) OB[k] = 0; });   // 林口疏一點：迷穀花長在這幾棵樹下
  put(ZY_JAR_AT[0], ZY_JAR_AT[1], O.ZY_JAR, S && S.zy && (S.zy.jar >= 0 || zyXing()) ? 1 : 0);
  rect(ZY_JAR_AT[0] - 1, ZY_JAR_AT[1] - 1, ZY_JAR_AT[0] + 3, ZY_JAR_AT[1] + 1, (x, y) => { if (OB[K(x, y)] && OB[K(x, y)] !== O.ZY_JAR) OB[K(x, y)] = 0; });
  wide(ZY_STONE[0], ZY_STONE[1], O.ZY_SEASTONE, 0, 2);
  sign(27, 16, '「迷穀林」\n其華四照，佩之不迷。\n沒帶迷穀花的，進去會轉回來。');
  sign(36, 26, '「狌狌石」\n放一罈招搖陳桂，躲遠一點。\n——小心你的錢袋。');
  // 長右村：漁網、曬魚架、曬鹽盤在海邊（採集點）
  for (const [x, y, v] of [[72, 10, 0], [73, 16, 1], [77, 17, 0], [86, 10, 1], [87, 17, 0]]) if (free(x, y)) put(x, y, O.ZY_NET, v);
  for (const [x, y, v] of [[72, 6, 0], [74, 6, 1], [80, 9, 0], [82, 9, 1], [78, 20, 0], [80, 21, 1]]) if (free(x, y)) put(x, y, O.ZY_RACK, v);
  sign(70, 12, '「長右村」\n打漁、曬鹽的村子。早上收網缺人手。');
  // 南灘、坡上：岩石、矮叢
  rect(2, 30, MW - 3, MH - 3, (x, y) => { const k = K(x, y); if (OB[k] || ROAD[k] || ZN[k] >= 0) return; const h = h2(x, y, 3903);
    if (GR[k] === G.ZY_GRASS && h < (x < 46 && y > 46 ? .08 : .03)) put(x, y, h2(x, y, 3904) < .5 ? O.ZY_SHRUB : O.ZY_GUI, (h2(x, y, 3905) * 2) | 0);
    else if (GR[k] === G.ZY_SAND && y > 60 && h < .04) put(x, y, h2(x, y, 3906) < .5 ? O.ZY_ROCK : O.ZY_SHRUB, (h2(x, y, 3907) * 2) | 0); });
  // 窩、獸跡；人站的格子清空
  for (const l of ZY_LAIRS) { rect(l.x - 1, l.y - 1, l.x + 1, l.y + 1, (x, y) => { const k = K(x, y); if (OB[k] && !isWallObj(OB[k]) && OB[k] !== O.WIDE) OB[k] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of ZY_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.BED && !isWallObj(OB[k]) && OB[k] !== O.WIDE) OB[k] = 0; }
  CUR_MAP = 'zhaoyao';
  placeNodes(ZY_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  exitPlace('zhaoyao');
}

/* ---------- 渡口：黑水南渡開船，招搖港來回 ---------- */
delete FERRY_STOPS.hs.shut;
FERRY_STOPS.hs.who = 'zy_hsboat';
FERRY_STOPS.zy = { map: 'zhaoyao', n: '招搖港', place: '招搖鎮', boat: [100, 46], arr: [101, 45], who: 'zy_boat' };
FERRY_LEGS['hs-zy'] = [40, 12];
// 黑水南渡：多一個往南山的船老大、牌子換話（包 map_heishui.js 的蓋圖與每步，不改那支檔）
DEF.zy_hsboat = { id: 'zy_hsboat', n: '南渡的船老大', role: '海船船老大', job: 'trader', temper: 'frank', lvl: 4, per: 5, map: 'heishui', lookAsIs: 1, ferry: 'hs',
  look: { head: 'kerchief', hat: '#3a6a9a', hair: '#2a2420', skin: 3, body: 'short', cloth: '#f2eee2', pants: '#2e3a4a', build: 'thin', hand: 'rod' }, pos: [59, 72], sched: [[0, 59, 72, 0]],
  lines: ['往南山招搖港，四十兩，十二個時辰。帶夠乾糧。', '出了黑水口，水就從紅變藍了。', '招搖那邊桂花開的時候，船還沒靠岸就聞得到。'] };
AFF_GIFT.zy_hsboat = GIFT_JOB.trader || GIFT_JOB.drifter;
if (MAPS.heishui) {
  const B0 = MAPS.heishui.build; MAPS.heishui.build = function () {
    B0(); OVAR[K(61, 73)] = 0;
    SIGNS[K(60, 74)] = '「黑水南渡」\n海船：往南山招搖港，約十二個時辰，四十兩。06:00–16:00 開船。帶夠乾糧。';
  };
  const zyHsBoat = () => { if (S && mapId() === 'heishui' && !S.ents.some(e => e.def === 'zy_hsboat')) { const e = mkNpc(DEF.zy_hsboat); S.ents.push(e); refreshBag(e); } };
  const I0 = MAPS.heishui.init; MAPS.heishui.init = function () { I0(); zyHsBoat(); };
  const T0 = MAPS.heishui.tick; MAPS.heishui.tick = function (o) { T0(o); zyHsBoat(); };
}

MAPS.zhaoyao = {
  out: 1, name: '招搖鎮', region: 'nanshan', entry: ZY_ENTRY, wx: 'zhaoyao', cold: -1,
  desc: '南山海邊的港，船桅如林。鎮後是招搖之山：滿山的桂，吃了不餓的祝餘，帶著不迷路的迷穀。',
  dawn: '天亮了。海霧從港口退出去，一根根船桅露出來，魚市的吆喝聲順著石階往上傳。',
  areas: ZY_AREAS, lairs: ZY_LAIRS, layout: ZY_LAYOUT, exits: [{ to: 'zhennan', x: 0, y: 40, hours: 6 }],
  marks: [['行情牌樓', 56, 34], ['天星貨棧', 67, 53], ['客店', 54, 52], ['船行', 73, 31], ['稅關', 82, 31], ['魚市', 83, 55], ['驛', 43, 28], ['鬼市', 78, 67], ['狌狌石', 34, 28], ['往鎮南城', 4, 37]],
  spec: ['zy_gui', 'zy_wine', 'zy_zhuyu', 'zy_migu', 'zy_salt', 'zy_scallop', 'zy_shell'],
  ground: zhaoyaoGround, fx: zhaoyaoFx, tick: zhaoyaoTick, build: buildZhaoyao,
  init() { zyS(); for (const d of ZY_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } zhaoyaoTick({ sleep: 1 }); beastInit(); }
};

/* ---------- 說明頁「招搖鎮」 ---------- */
HELP_LEAD['招搖鎮'] = '南山海邊的貿易港：從黑水南渡搭海船來。看行情牌樓賣外地貨、託天星運貨、上招搖山採祝餘與迷穀花、晚潮逛鬼市、引狌狌、找鹿蜀。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['招搖鎮', kv([
    ['怎麼去', `黑水渡南邊的黑水南渡搭海船，約 ${FERRY_LEGS['hs-zy'][1]} 個時辰、${FERRY_LEGS['hs-zy'][0]} 兩，到招搖港；${FERRY_CFG.hours[0]}–${FERRY_CFG.hours[1]} 點開船。西邊的官道走到鎮南城南門，約 6 個時辰`],
    ['行情牌樓', `鎮中央的大牌：各大區特產今天在這裡的收價（比別處多 ${Math.round((ZYC.board - 1) * 100)}%，每天每區再上下浮動；離產地越遠越值錢）。找唱價的范老三賣，只收外地的特產`],
    ['天星託運', '天星貨棧的沈掌櫃：挑好貨、付運費，黑水渡三天、奇肱國五天到，去那邊天星的管事取。最多三批在路上；裝備、贓物不託'],
    ['祝餘、迷穀', `祝餘草坡一天只長幾株，吃一株一整天不餓；老石頭收 ${ZYC.herb.n} 株換 ${ZYC.herb.pay} 兩。迷穀花長在迷穀林口：帶著它，迷穀林不會把你轉回林口，大霧、暴雪也不迷路`],
    ['狌狌、鹿蜀', '狌狌石上放一罈招搖陳桂，躲遠等半個時辰：狌狌下樹，有時偷你一樣東西跑掉，有時肯帶你穿過迷穀林。鹿蜀谷在迷穀林深處，鹿蜀一靠近就跑，留下鬃毛（隔幾天再來）'],
    ['鬼市', '後碼頭倉房白天鎖著，晚潮（20:00–02:00）才開：什麼都收，贓物收價好；黑水聲望 8、20 才買得到好貨；替牙人搬私銅（黑水 +2、天星 −1）'],
    ['小活', `長右村的阿漲早上缺人收網（${ZYC.net.pay} 兩、乾貝）；客店一晚 ${ZYC.lodge} 兩；山頂的望海石看得見整張圖`],
    ['敵人', '旋龜（南灘，殼硬）、海盜（夜裡的後碼頭）、野蜂群（招搖山，會螫出毒）'],
    ['特產', '招搖桂、招搖陳桂、祝餘草、迷穀花、招搖海鹽、乾貝、旋龜甲']])]);
  return p;
}; }
