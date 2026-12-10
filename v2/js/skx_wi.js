'use strict';
/* V2-WI 百工的本事（SPEC-V2-SKILL 7.3、7.6）：煉藥 yao、烹食 peng、鑑物 jian、打造 duan、製符 zhifu、製皮 zhipi。
 * 登記與效果都在這支；效果一律包一層（craftMake、craftPlan、craftOdds、afCraft、takeItems、useItem、itemOf、useFu、strike…）。
 * 隱藏本事（_h1、_h2）只做效果，怎麼碰到由奇遇（skill_luck.js）叫 skLuck。
 * 新物品：磨石 wi_whet、封喉膏 wi_fenghou、毒煙丸 wi_duyan、鞍囊 wi_an、馱袋 wi_tuo。新配方：r_wi_feng、r_wi_yan（以毒入藥）、v_wi_an、v_wi_tuo（做鞍）。
 * 物品實例多一個選填欄位 by（誰打的；affix.js ixOf 照 af 一起帶）。存檔：P.wiHot 上次打完的時刻、P.wiPen 上次畫符的日子、P.wiWarm 暖身到幾時、
 *   P.wiGan 這一場吃過乾糧、P.wiEdge／P.wiPatch 磨刃與補甲 { w 哪件, until }；敵人 e.wiPo 被看破綻的息數、鎮民 e.wiFed 吃過你的飯那天。缺了都當沒有。
 * 測試鉤：wiRnd（換掉亂數）、window.WI_THUNDER（當作雷雨天）。 */
const WI = {
  hot: 30, poPct: 0.15, poBeats: 3, throwHit: 0.85, throwR: 3, blood: 5, fuShield: [16, 24, 32, 32], fuPush: 30,
  gai: { ore: 2, fee: 10, mins: 60, fat: 4, xp: 8 }, edge: 15, patch: 20, day: 1440, warmMins: 240,
  an: { wi_an: 3, wi_tuo: 6 }, iron: ['ore_fe', 'pig_iron', 'bog_iron'], hide: ['leather_t', 'hide_fine', 'beast_hide', 'smoked'], fake: 0.06, fakeP: 0.6, rou: 0.2
};
let wiRnd = () => rnd();
const wiThunder = () => (window.WI_THUNDER !== undefined ? !!window.WI_THUNDER : typeof wxIs === 'function' && wxIs('thunder'));
const wiHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
const wiAff = (who) => { const e = S.ents.find(x => x.def === who && !x.dead); return e ? e.aff || 0 : 0; };
const wiAffWhy = (who, n) => (wiAff(who) >= n ? '' : `要好感 ${n}（現在 ${Math.round(wiAff(who))}）`);
let WI_C = null, WI_SAVED = null, WI_OWN = null, WI_HALF = 0, WI_FUG = 0, WI_FAKE = 0;

/* ================= 物品與配方 ================= */
Object.assign(ITEMS, {
  wi_whet: { n: '磨石', t: 'tool', v: 3, w: 1, ic: ITEMS.ore_fe.ic, desc: '磨刀的青石。會〈磨刃〉的人用得上。' },
  wi_fenghou: { n: '封喉膏', t: 'drug', v: 30, w: 0, ic: ITEMS.poison_oil.ic, verb: '塗刃', desc: '抹在主手的兵刃上：接下來 3 次命中都讓敵人中毒 5 息。比淬毒油烈。' },
  wi_duyan: { n: '毒煙丸', t: 'drug', v: 24, w: 0, ic: ITEMS.r_dc.ic, throw: { poison: 1, poisonTurns: 4, stag: 1, stagTurns: 1 }, desc: '撒向身邊的敵人：嗆得失衡 1 手、中毒 4 息。撒中的機會七成半。' },
  wi_an: { n: '鞍囊', t: 'tool', v: 18, w: 1, ic: 'bag', desc: '掛在馬鞍兩側的皮囊。帶在身上，騎馬時負重 +3（馬多馱兩成）。' },
  wi_tuo: { n: '馱袋', t: 'tool', v: 30, w: 2, ic: 'bag', desc: '搭在馬背上的大皮袋。帶在身上，騎馬時負重 +6。和鞍囊可以一起用。' }
});
SHOPS.hy_smith.stock.push(['wi_whet', 5, 3]);
// 以毒入藥：兩張毒方（會了才看得到），與能下爐的毒（帶靈，推高別的藥性）
const WI_RX = { yao_du: ['r_wi_feng', 'r_wi_yan'], zhipi_an: ['v_wi_an', 'v_wi_tuo'] };
CK.yao.recipes.push(
  { id: 'r_wi_feng', grade: 'liang', name: '封喉膏', g: '喉', main: 'du', min: 5, items: { vine_du: 2, beast_gall: 1 }, lead: null, method: null, mats: { vine_du: 2, beast_gall: 1 }, use: {}, out: 'wi_fenghou', eff: '塗刃・3 次命中中毒 5 息', src: { learn: false } },
  { id: 'r_wi_yan', grade: 'liang', name: '毒煙丸', g: '煙', main: 'du', min: 5, items: { vine_du: 2, ghost_mush: 1 }, lead: null, method: null, mats: { vine_du: 2, ghost_mush: 1 }, use: {}, out: 'wi_duyan', eff: '撒敵・失衡 1 手、中毒 4 息', src: { learn: false } });
const WI_POISON_MATS = { poison_oil: [['du', 2], ['ling', 1]], r_dc: [['du', 3], ['ling', 2]], r_ruanjin: [['ma', 2], ['ling', 1]], wi_fenghou: [['du', 3], ['ling', 1]], wi_duyan: [['du', 2], ['mi', 1], ['ling', 1]] };
CK.pi.recipes.push(
  { id: 'v_wi_an', grade: 'liang', name: '鞍囊', g: '鞍', ic: 'bag', main: 'hou', min: 2, minCount: 1, items: null, lead: null, method: null, mats: { leather_t: 1 }, use: {}, src: { learn: false }, outItem: 'wi_an', eff: '騎馬負重 +3' },
  { id: 'v_wi_tuo', grade: 'liang', name: '馱袋', g: '馱', ic: 'bag', main: 'hou', min: 2, minCount: 2, items: null, lead: null, method: null, mats: { leather_t: 2 }, use: {}, src: { learn: false }, outItem: 'wi_tuo', eff: '騎馬負重 +6' });
// 會了本事的人：配方記進會的方子、毒放得進爐（沒學會的人看不到）
function wiSync() {
  if (!P) return;
  for (const k in WI_RX) if (hasSk(k)) for (const id of WI_RX[k]) if (!learned().includes(id)) learned().push(id);
  const on = hasSk('yao_du');
  for (const id in WI_POISON_MATS) { if (on && ITEMS[id]) CK.yao.mats[id] = WI_POISON_MATS[id]; else delete CK.yao.mats[id]; }
}
// 名器的獨有詞綴、縫得密的禦寒：不列舉（擲詞綴的池子 Object.keys(AFX) 看不到），名器那幾條算進同名的數值
for (const [k, t, r] of [['wi_warm', '禦寒 +{v}', [1, 1]], ['wi_m_dmgp', '名器・+{v}% 傷害', [18, 24]], ['wi_m_armor', '名器・+{v} 護甲', [5, 8]], ['wi_m_hp', '名器・+{v} 最大生命', [12, 18]]])
  Object.defineProperty(AFX, k, { value: { t, r }, enumerable: false });
{ const A0 = affixSum; affixSum = function (k) { return A0(k) + (k.startsWith('wi_') ? 0 : A0('wi_m_' + k)); }; }

/* ================= 登記 ================= */
const wiTeach = (who, fee, why) => ({ who, fee, why });
const wiG = (f, r) => guildRank(f) >= r;
// ── 煉藥 yao ──
skHow('yao', '戰鬥中擲藥'); skHow('yao', '在藥鋪學方子');
skDef({ id: 'yao_bian', prof: 'yao', lv: 15, way: 'teach', n: '辨藥性', ic: 'sk_nose', d: '嚐一口藥材時，連帶認出背包裡另一樣料一種沒認出的藥性（一口認兩種）。',
  teach: [wiTeach('np_baizhu', 20, () => (wiG('xuanhu', 0) ? '' : wiAffWhy('np_baizhu', 30) && '要懸壺社社徒，或好感 30')), wiTeach('np_kushen', 20, () => wiAffWhy('np_kushen', 30))] });
skDef({ id: 'yao_wen', prof: 'yao', lv: 40, way: 'book', n: '穩爐', ic: 'sk_fire', d: '毒與化毒相衝時，炸爐的機會減半（五成 → 兩成半）。', book: 'bk_yao_wen',
  bk: { n: '丹方輯錄', price: 100, at: ['yaopu'], drop: '時疫過後懸壺社送' } });
skDef({ id: 'yao_h1', prof: 'yao', lv: 60, hid: 1, way: 'luck', n: '自成一家', ic: 'sk_pill', d: '自己亂配、沒對上方子時，有一半的機會順手悟出一張只差一處的方子（悟方的機會加倍）。',
  luck: { kind: 'count', n: 5, hint: '有人說，方子是人想出來的——自己悟出五張沒人教過的方子' } });
skDef({ id: 'yao_shi', prof: 'yao', lv: 10, n: '試藥', ic: 'sk_flask', d: '自己煉的藥，生命與提神的藥效多一成。' });
skDef({ id: 'yao_zhi', prof: 'yao', lv: 20, kind: 'act', use: 'fight', tgt: 'self', n: '擲藥', ic: 'sk_flask', cd: 3, fat: 2, hv: 50,
  d: `把身上能撒的毒、煙、散丟到 ${WI.throwR} 格內看得到的敵人身上（中的機會 ${WI.throwHit * 100}%），沒有就把一瓶傷藥丟給 ${WI.throwR} 格內受傷的同伴。只佔半息（後搖 50）。冷卻 3 手。打鬥中在技能列上按，自動挑身上的藥。`,
  can: () => (wiThrowPlan() ? '' : `身上沒有能丟的藥，或 ${WI.throwR} 格內沒有對象。`), run: () => wiThrow() });
skDef({ id: 'yao_pei', prof: 'yao', lv: 35, n: '配伍', ic: 'sk_herb', d: '主性帶得出副性（兩味藥性相合）時，成品高一檔的機會 +20%。' });
skDef({ id: 'yao_du', prof: 'yao', lv: 60, way: 'teach', n: '以毒入藥', ic: 'sk_poison', d: '學會兩張毒方：封喉膏（毒藤 2、獸膽 1，塗刃 3 次命中毒 5 息）、毒煙丸（毒藤 2、鬼面蕈 1，撒敵失衡加中毒）；淬毒油、斷腸散、軟筋散這些毒也能下爐當藥材（帶靈）。',
  teach: [wiTeach('np_kushen', 40, () => wiAffWhy('np_kushen', 30) || (countItem('s3_snake_gall') ? '' : '要帶一顆蛇膽給他看'))] });
skDef({ id: 'yao_h2', prof: 'yao', lv: 45, hid: 1, way: 'luck', n: '疫裡的方子', ic: 'sk_pill', d: '你自己煉的藥治病高一檔；染時疫的機會減半。',
  luck: { kind: 'event', hint: '聽說時疫那陣子，有人在疫棚裡守著藥爐、一碗一碗地餵' } });

// ── 烹食 peng ──
skHow('peng', '收曬架上的乾貨'); skHow('peng', '戰鬥中吃一口乾糧');
skDef({ id: 'peng_jia', prof: 'peng', lv: 15, way: 'book', n: '家常味', ic: 'sk_pot', d: '自己做的熟食多飽一成。', book: 'bk_peng_jia', bk: { n: '食單', price: 40, at: ['kezhan'], drop: '' } });
skDef({ id: 'peng_nuan', prof: 'peng', lv: 40, way: 'teach', n: '暖身湯', ic: 'sk_fire', d: '吃下自己做的熱食（湯、驅寒的菜），四個時辰內受寒減半。',
  teach: [wiTeach('np_liu', 25, () => wiAffWhy('np_liu', 30) || (SHL_TIME.phaseOf(S.t) === 'night' ? '' : '要夜裡圍爐的時候問'))] });
skDef({ id: 'peng_h1', prof: 'peng', lv: 50, hid: 1, way: 'luck', n: '百味', ic: 'sk_meat', d: '你晾在曬架上的東西不會受潮發霉、不生蛆。',
  luck: { kind: 'count', n: 8, hint: '灶上的老師傅說，什麼肉都下過鍋的人，才曉得東西怎麼放——用八種不同的肉或魚做過菜' } });
skDef({ id: 'peng_gan', prof: 'peng', lv: 15, kind: 'act', use: 'fight', tgt: 'self', n: '乾糧一口', ic: 'sk_meat', hv: 1,
  d: '打鬥中吃一口身上的熟食（挑最便宜的）：得一半的飽，幾乎不佔行動（後搖 1）。每場一次。在技能列上按。',
  can: () => (P.wiGan ? '這一場已經吃過一口了。' : wiRation() < 0 ? '身上沒有熟食。' : P.sat >= 100 ? '吃不下了。' : ''), run: () => wiEat() });
skDef({ id: 'peng_huo', prof: 'peng', lv: 30, n: '火候', ic: 'sk_fire', d: '烹食不再燒焦（成功 100%）。' });
skDef({ id: 'peng_yan', prof: 'peng', lv: 35, n: '醃', ic: 'sk_pot', d: '會壞的湯多放一倍久（三日 → 六日）。' });
skDef({ id: 'peng_guo', prof: 'peng', lv: 60, way: 'teach', n: '大鍋', ic: 'sk_pot', d: '一鍋多出一半（至少多一份），料不變；自己做的菜送人，好感加倍。',
  teach: [wiTeach('np_liu', 40, () => wiAffWhy('np_liu', 40))] });
skDef({ id: 'peng_h2', prof: 'peng', lv: 35, hid: 1, way: 'luck', n: '百家飯', ic: 'sk_heart', d: '送自己做的菜給人吃，那人當天跟你買賣各讓半成（買便宜 5%、賣多 5%）。',
  luck: { kind: 'event', hint: '圍爐、過節、粥棚，掌過杓的人走到哪都有人記得' } });

// ── 鑑物 jian ──
skHow('jian', '戰鬥中看破綻');
skDef({ id: 'jian_zang', prof: 'jian', lv: 35, way: 'teach', n: '看贓', ic: 'sk_eye', d: '說明卡寫出貨上的記號是誰家的、賣到哪會被認出；正路（沒記號）的貨多賣半成。',
  teach: [wiTeach('np_qian', 40, () => wiAffWhy('np_qian', 30))] });
skDef({ id: 'jian_h1', prof: 'jian', lv: 60, hid: 1, way: 'luck', n: '打眼不過三', ic: 'sk_eye', d: '還沒鑑定的東西，說明卡上一眼看穿品級與詞綴（要穿還是得鑑定）。',
  luck: { kind: 'count', n: 30, hint: '天星的掌櫃說，看過三十件的人，眼睛就毒了——親手鑑定三十件' } });
skDef({ id: 'jian_dian', prof: 'jian', lv: 10, kind: 'act', use: 'ctx', n: '掂', ic: 'sk_scale', d: '店裡、攤上、地上、背包裡的東西，說明卡多一行「掂一掂」：不花錢不花時間，知道大概值多少（上下兩成，沒鑑定的也算真價）。' });
skDef({ id: 'jian_kuan', prof: 'jian', lv: 30, n: '認款', ic: 'sk_gem', d: '說明卡寫出兵甲是誰打的、哪個年頭；有款的東西賣給鐵鋪、皮匠鋪加一成。' });
skDef({ id: 'jian_wei', prof: 'jian', lv: 40, way: 'book', n: '辨偽', ic: 'sk_eye', d: '黑攤、貨郎架上兌了水的假藥看得出來（說明卡寫明），不會買錯。', book: 'bk_jian_wei',
  bk: { n: '格古要論', price: 110, at: ['shutan'], drop: '' } });
skDef({ id: 'jian_po', prof: 'jian', lv: 60, kind: 'act', use: 'fight', n: '看破綻', ic: 'sk_mark', cd: 6, fat: 3, hv: 60,
  d: `看一眼對手護甲最薄的地方：${WI.poBeats} 息內你打他會心 +${WI.poPct * 100}%。不出手（後搖 60）。冷卻 6 手。打鬥中在技能列上按、選一個敵人。` , run: (ctx) => wiLook(ctx.tgt) });
skDef({ id: 'jian_h2', prof: 'jian', lv: 45, hid: 1, way: 'luck', n: '墓裡的光', ic: 'sk_lamp', d: '明器一眼認得（說明卡寫行情）、渡口收明器多一成半；自己鑑定不看鑑物門檻。',
  luck: { kind: 'find', hint: '有人說古塚主室裡的東西，看過不拿的人才看得懂' } });

// ── 打造 duan ──
skHow('duan', '磨刃、改詞綴'); skHow('duan', '跟鐵鋪買圖樣');
skDef({ id: 'duan_cui', prof: 'duan', lv: 15, n: '淬火', ic: 'sk_fire', d: '打出來的兵甲成色高一檔的機會 +10%。' });
skDef({ id: 'duan_zhe', prof: 'duan', lv: 30, way: 'teach', n: '摺鋼', ic: 'sk_hammer', d: '打出來的兵甲有一成多帶一條詞綴（凡品也會有）。',
  teach: [wiTeach('np_shigan', 30, () => (wiG('honglu', 0) ? '' : wiAffWhy('np_shigan', 30) && '要洪爐會匠徒，或好感 30'))] });
skDef({ id: 'duan_tie', prof: 'duan', lv: 50, way: 'book', n: '省鐵', ic: 'sk_anvil', d: '打造三成省一份鐵（粗鐵、生鐵、沼鐵）。', book: 'bk_duan_tie',
  bk: { n: '冶鑄圖', price: 120, at: ['tiepu', 'fest'], drop: '鍛劍大會的彩頭' } });
skDef({ id: 'duan_h1', prof: 'duan', lv: 70, hid: 1, way: 'luck', n: '落款', ic: 'sk_hammer', d: '你打的東西落你的款：賣價 +20%，送人好感加倍。',
  luck: { kind: 'count', n: 3, hint: '石師傅說，打出三件像樣的東西，才配在上頭刻名字' } });
skDef({ id: 'duan_mo', prof: 'duan', lv: 15, kind: 'act', use: 'field', n: '磨刃', ic: 'sk_knife', d: `用一塊磨石（站在鐵砧旁不用）把手上的兵器磨一磨：${WI.edge} 分鐘，一天內傷害 +1。戰鬥外在技能列上按。`,
  can: () => wiEdgeWhy(), run: () => wiEdge() });
skDef({ id: 'duan_re', prof: 'duan', lv: 25, n: '趁熱', ic: 'sk_fire', d: `打完一件 ${WI.hot} 分鐘內接著打，時間 −25%。` });
skDef({ id: 'duan_hui', prof: 'duan', lv: 40, n: '回火', ic: 'sk_anvil', d: '打壞了不全廢，退回一半的料。' });
skDef({ id: 'duan_gai', prof: 'duan', lv: 60, way: 'teach', n: '改', ic: 'sk_anvil', d: `鐵砧的面板多一個「改詞綴」：挑一件兵甲、挑一條詞綴洗掉重打（粗鐵 ${WI.gai.ore}、${WI.gai.fee} 兩、一個時辰）。`,
  teach: [wiTeach('np_shigan', 60, () => (wiG('honglu', 0) ? '' : wiAffWhy('np_shigan', 40) && '要洪爐會匠徒，或好感 40'))] });
skDef({ id: 'duan_ming', prof: 'duan', lv: 75, n: '名器', ic: 'sk_star', d: '打出來的兵甲有機會帶獨有的名器詞綴（凡、良 8%，稀有以上 20%）：兵器 +18–24% 傷害、甲 +5–8 護甲、其他 +12–18 生命。' });
skDef({ id: 'duan_h2', prof: 'duan', lv: 50, hid: 1, way: 'luck', n: '劍會', ic: 'sk_hammer', d: '打出稀有以上的機會 +10%。',
  luck: { kind: 'event', hint: '鍛劍大會上拿過名次的人，手底下都不一樣' } });

// ── 製符 zhifu ──
skHow('zhifu', '戰鬥中連符'); skHow('zhifu', '在窯神廟學符譜');
skDef({ id: 'zhifu_zhu', prof: 'zhifu', lv: 35, way: 'book', n: '省朱砂', ic: 'sk_brush', d: '畫符有四分之一不耗朱砂。', book: 'bk_zhifu_zhu', bk: { n: '符籙初階', price: 90, at: ['shutan'], drop: '' } });
skDef({ id: 'zhifu_h1', prof: 'zhifu', lv: 60, hid: 1, way: 'luck', n: '信手', ic: 'sk_talisman', d: '用符的後搖減半（70 → 35）。',
  luck: { kind: 'count', n: 3, hint: '啞伯比劃著說，每一種符都照著描過的人，手就熟了——三種符都臨摹成過' } });
skDef({ id: 'zhifu_yang', prof: 'zhifu', lv: 20, n: '養筆', ic: 'sk_brush', d: '同一天畫第二張起，成功率 +10%。' });
skDef({ id: 'zhifu_lian', prof: 'zhifu', lv: 30, kind: 'act', use: 'fight', tgt: 'self', n: '連符', ic: 'sk_talisman', cd: 6, fat: 3, hv: 100,
  d: '一息內連用兩張符（護身、定魄都行），第二張效果七成（護身擋七成、定魄七成機會貼上）。後搖 100（兩張分開用是 140）。冷卻 6 手。打鬥中在技能列上按。',
  can: () => (wiFus().length < 2 ? '身上用得上的符不到兩張。' : ''), run: () => wiDouble() });
skDef({ id: 'zhifu_xue', prof: 'zhifu', lv: 60, way: 'teach', n: '血符', ic: 'sk_blood', d: `朱砂不夠時，照符譜填料會用自己的血補上：每缺一份朱砂生命 −${WI.blood}，強度照舊。`,
  teach: [wiTeach('np_bone', 30, () => wiAffWhy('np_bone', 30)), wiTeach('cult_wz', 30, () => wiAffWhy('cult_wz', 30))] });
skDef({ id: 'zhifu_h2', prof: 'zhifu', lv: 45, hid: 1, way: 'luck', n: '雷打木', ic: 'sk_talisman', d: '雷雨季的雷雨天畫的符強一檔（護身多擋、定魄退得更遠）。',
  luck: { kind: 'find', hint: '雷雨過後，野外有棵樹被劈焦了，有人說那截焦木畫符最靈' } });

// ── 製皮 zhipi ──
skHow('zhipi', '用皮料補甲');
skDef({ id: 'zhipi_rou', prof: 'zhipi', lv: 15, n: '鞣得勻', ic: 'sk_hide', d: '硝皮下料勻：兩成只吃兩張獸皮（省下一張）。' });
skDef({ id: 'zhipi_xiang', prof: 'zhipi', lv: 30, way: 'teach', n: '鑲邊', ic: 'sk_needle', d: '你做的皮甲、靴、手套護甲 +1。',
  teach: [wiTeach('np_pijiang', 30, () => (wiG('pijiang', 0) ? '' : wiAffWhy('np_pijiang', 30) && '要皮匠行學徒，或好感 30'))] });
skDef({ id: 'zhipi_sheng', prof: 'zhipi', lv: 50, way: 'book', n: '省皮', ic: 'sk_hide', d: '做皮件四分之一省一張皮料。', book: 'bk_zhipi_sheng', bk: { n: '裁皮譜', price: 90, at: ['pipu'], drop: '' } });
skDef({ id: 'zhipi_h1', prof: 'zhipi', lv: 60, hid: 1, way: 'luck', n: '物盡其用', ic: 'sk_paw', d: '用異獸皮做的皮件，帶那頭獸的一項特性：禦寒 +1、腳程 +3–5%、流血抗性 +10–15% 其中一樣。',
  luck: { kind: 'count', n: 5, hint: '皮匠說，整張皮下過刀五回，才知道皮子要什麼——用完整獸皮做過五件' } });
skDef({ id: 'zhipi_bu', prof: 'zhipi', lv: 20, kind: 'act', use: 'field', n: '補甲', ic: 'sk_needle', d: `用一塊熟皮或獸皮把身上的輕甲補一補：${WI.patch} 分鐘，一天內護甲 +1。戰鬥外在技能列上按。`,
  can: () => wiPatchWhy(), run: () => wiPatch() });
skDef({ id: 'zhipi_kuai', prof: 'zhipi', lv: 25, n: '熟皮快', ic: 'sk_hide', d: '硝皮的時間減半（一小時 → 半小時）。' });
skDef({ id: 'zhipi_mi', prof: 'zhipi', lv: 40, n: '縫得密', ic: 'sk_needle', d: '你做的皮件（包囊以外）禦寒 +1。' });
skDef({ id: 'zhipi_an', prof: 'zhipi', lv: 60, way: 'teach', n: '做鞍', ic: 'sk_pack', d: '皮架上能做鞍囊（熟皮 1）、馱袋（熟皮 2）：帶在身上騎馬，負重各 +3、+6（馬多馱兩成、四成）。',
  teach: [wiTeach('coach_hy', 40, () => wiAffWhy('coach_hy', 30) || (countItem('hide_fine') + countItem('beast_hide') ? '' : '要帶一張整皮（完整獸皮或異獸皮）')),
    wiTeach('np_pijiang', 40, () => wiAffWhy('np_pijiang', 30) || (countItem('hide_fine') + countItem('beast_hide') ? '' : '要帶一張整皮（完整獸皮或異獸皮）'))] });
skDef({ id: 'zhipi_h2', prof: 'zhipi', lv: 50, hid: 1, way: 'luck', n: '王皮', ic: 'sk_paw', d: '用稀有以上的皮料（首領、大獸的皮）做的皮件多帶一條詞綴。',
  luck: { kind: 'event', hint: '親手剝下山君那種東西的皮、又自己做成一件的人，聽說不多' } });

/* ================= 製作：配方、時間、成色、詞綴、省料 ================= */
{ const N0 = craftNew; craftNew = function (sk, place) { wiSync(); return N0(sk, place); }; }
// 成品機率往上推：p 從最低那一檔推到下一檔；給 to 就從 to 下面最高的那一檔推到 to
function wiUp(o, p, to) {
  const has = GRADE_ORDER.filter(g => o[g] > 0); if (!has.length) return o;
  const from = to ? has.filter(g => gIdx(g) < gIdx(to)).pop() : has[0], dest = to || GRADE_ORDER[gIdx(from) + 1];
  if (!from || !dest) return o;
  const m = Math.min(p, o[from]); o[from] -= m; if (o[from] <= 1e-9) delete o[from]; o[dest] = (o[dest] || 0) + m; return o;
}
{ const O0 = craftOdds; craftOdds = function (c, st, res, R, out) {
  let o = O0(c, st, res, R, out); if (!out || out === 'dregs' || out === 'fu_fei') return o;
  if (c.sk === 'duan' && hasSk('duan_cui')) wiUp(o, 0.1);
  if (c.sk === 'duan' && hasSk('duan_h2')) wiUp(o, 0.1, 'rare');
  if (c.sk === 'yao' && hasSk('yao_pei') && res.subs && res.subs.length) wiUp(o, 0.2);
  const k = c.sk === 'fu' ? (hasSk('zhifu_50') ? 1 : 0) + (hasSk('zhifu_h2') && wiThunder() ? 1 : 0) : 0;   // 筆力、雷打木：整張表往上一檔（符本來封頂凡品）
  if (k) { const n = {}; for (const g in o) { const t = GRADE_ORDER[Math.min(GRADE_ORDER.length - 1, gIdx(g) + k)]; n[t] = (n[t] || 0) + o[g]; } o = n; }
  return o;
}; }
{ const P0 = craftPlan; craftPlan = function (c) {
  const pl = P0(c);
  if (c.sk === 'duan' && hasSk('duan_re') && P.wiHot != null && S.t - P.wiHot <= WI.hot) pl.hours = r2(pl.hours * 0.75);
  if (c.sk === 'peng' && hasSk('peng_huo')) pl.pOk = 1;
  if (c.sk === 'peng' && hasSk('peng_guo') && pl.out) pl.n += Math.ceil(pl.n / 2);
  if (c.sk === 'fu' && hasSk('zhifu_yang') && P.wiPen === day()) pl.pOk = Math.min(1, pl.pOk + 0.1);
  if (c.sk === 'fu' && hasSk('zhifu_xue')) {   // 血符：缺的朱砂用血補，拿掉「不夠」
    const lack = wiZhuLack(c);
    if (lack > 0) { pl.why = pl.why.filter(w => !/^朱砂|^朱砂/.test(w) || !w.endsWith('不夠')); pl.blood = lack * WI.blood; if (P.hp <= pl.blood) pl.why.push(`血不夠畫（要扣生命 ${pl.blood}）`); }
  }
  return pl;
}; }
const wiZhuLack = (c) => Object.keys(c.input).filter(k => matOf(k)[0] === 'zhusha').reduce((a, k) => a + c.input[k], 0) - countItem('zhusha');
// 血符：照符譜填料時，缺的朱砂也照數填上
{ const F0 = craftFill; craftFill = function (c, rid) {
  const r = F0(c, rid); const R = r && c.sk === 'fu' && CK.fu.recipes.find(x => x.id === rid);
  if (R && hasSk('zhifu_xue') && (R.mats.zhusha || 0) > countItem('zhusha')) c.input.zhusha = R.mats.zhusha;
  return r;
}; }
// 省鐵、省皮、省朱砂、血符：做的那一刻扣料時攔一下（每爐各一次）
{ const T0 = takeItems; takeItems = function (id, n, q) {
  const c = WI_C; if (!c || !(n > 0)) return T0(id, n, q);
  const once = (k, p) => !WI_SAVED[k] && wiRnd() < p && (WI_SAVED[k] = 1);
  if (c.sk === 'duan' && WI.iron.includes(id) && hasSk('duan_tie') && once('iron', 0.3)) { n--; log('火候拿得準，省下一份鐵。', 'good'); }
  if (c.sk === 'pi' && WI.hide.includes(id) && hasSk('zhipi_sheng') && once('hide', 0.25)) { n--; log('裁得省，省下一張皮料。', 'good'); }
  if (c.sk === 'fu' && id === 'zhusha') {
    if (hasSk('zhifu_zhu') && once('zhu', 0.25)) { log('筆上的朱砂剛好夠，這一爐沒耗朱砂。', 'good'); return; }
    const have = countItem(id, q), lack = n - have;
    if (lack > 0 && hasSk('zhifu_xue')) { const d = lack * WI.blood; P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); log(`朱砂不夠，你刺破指尖，以血代硃（生命 −${d}）。`, 'bad'); n = have; }
  }
  return n > 0 ? T0(id, n, q) : undefined;
}; }
// 兵甲的詞綴與款：摺鋼、名器（打造）；鑲邊、縫得密、物盡其用、王皮（皮件）；自己做的兵甲、皮件都記 by
function wiAfOne(out, af) {
  const I = ITEMS[out], have = af.map(a => a[0]);
  const pool = Object.keys(AFX).filter(k => !have.includes(k) && !(k === 'dmg' && !I.dmg && !['ring', 'amulet', 'gloves'].includes(I.slot)));
  if (!pool.length) return; const k = pool[Math.floor(wiRnd() * pool.length)], r = AFX[k].r; af.push([k, r[0] + Math.floor(wiRnd() * (r[1] - r[0] + 1))]);
}
{ const A0 = afCraft; afCraft = function (sk, out, q, res) {
  const r = A0(sk, out, q, res), I = ITEMS[out];
  if (!WI_C || !I || !I.slot || (sk !== 'duan' && sk !== 'pi')) return r;
  const af = ((r && r.af) || []).slice(), add = (k, v) => { const a = af.find(x => x[0] === k); if (a) a[1] += v; else af.push([k, v]); };
  if (I.slot !== 'bag') {
    if (sk === 'duan' && hasSk('duan_zhe') && wiRnd() < 0.1) wiAfOne(out, af);
    if (sk === 'duan' && hasSk('duan_ming') && wiRnd() < (gIdx(q) >= 2 ? 0.2 : 0.08)) { const k = I.dmg ? 'wi_m_dmgp' : I.armor ? 'wi_m_armor' : 'wi_m_hp', R = AFX[k].r; af.push([k, R[0] + Math.floor(wiRnd() * (R[1] - R[0] + 1))]); log(`這一件打得特別順手——是件名器。`, 'good'); }
    if (sk === 'pi' && hasSk('zhipi_xiang') && I.armor) add('armor', 1);
    if (sk === 'pi' && hasSk('zhipi_mi')) add('wi_warm', 1);
    if (sk === 'pi' && hasSk('zhipi_h1') && Object.keys(WI_C.input).some(k => matOf(k)[0] === 'beast_hide')) {
      const t = [['wi_warm', 1], ['spd', 3 + Math.floor(wiRnd() * 3)], ['bleedres', 10 + Math.floor(wiRnd() * 6)]][Math.floor(wiRnd() * 3)]; add(t[0], t[1]);
    }
    if (sk === 'pi' && hasSk('zhipi_h2') && res && res.rareMats > 0) wiAfOne(out, af);
  }
  return Object.assign({}, r, af.length ? { af } : {}, { by: P.name || '你' });
}; }
{ const M0 = craftMake; craftMake = function (c) {
  wiSync();
  const pl0 = craftPlan(c); if (pl0.why.length) return M0(c);
  const snap = Object.assign({}, c.input), n0 = S.log.length, T = CK[c.sk], V = T.volatile, p0 = V && V.p;
  if (c.sk === 'yao' && V && hasSk('yao_wen')) V.p = p0 / 2;   // 穩爐
  WI_C = c; WI_SAVED = {};
  let r; try { r = M0(c); } finally { WI_C = null; WI_SAVED = null; if (V) V.p = p0; }
  if (S.over) return r;
  if (c.sk === 'duan') P.wiHot = S.t;
  if (c.sk === 'fu') P.wiPen = day();
  // 回火：打壞了退一半的料
  if (!r && c.sk === 'duan' && hasSk('duan_hui') && S.log.slice(n0).some(l => /材料打廢了/.test(l.t))) {
    const back = []; for (const k in snap) { const [id, q] = matOf(k), h = Math.floor(snap[k] / 2); if (h) { addItem(id, h, 0, q); back.push(ITEMS[id].n + ' ×' + h); } }
    if (back.length) log(`回了火，撿回${back.join('、')}。`, 'good');
  }
  // 自成一家：亂配沒對上方子，一半的機會順手悟出一張只差一處的
  if (r && c.sk === 'yao' && !pl0.R && hasSk('yao_h1') && wiRnd() < 0.5) {
    const R = T.recipes.find(x => x.grade !== 'gu' && !craftKnown('yao', x) && !(x.src && x.src.learn === false) && ITEMS[craftOut('yao', x)] && craftMisses('yao', x, pl0.res, snap).length === 1);
    if (R) { learned().push(R.id); log(`你盯著爐裡的東西想了想，悟出了方子「${R.name}」。`, 'good'); }
  }
  return r;
}; }
// 做鞍、以毒入藥：面板打開前對一次；鐵砧多「改詞綴」
{ const CP0 = craftPanel; craftPanel = function (sk, place) {
  wiSync(); CP0(sk, place);
  if (sk !== 'duan' || !PANEL || !PANEL.c || !hasSk('duan_gai')) return;
  const R0 = PANEL.render;
  PANEL.render = function () {
    const r = R0.call(this), n = wiGaiList().length;
    r.body = r.body.replace('<div class="acts">', `<div class="acts"><button class="btn ghost" type="button" data-act="wi_gai" title="挑一件帶詞綴的兵甲，洗掉一條重打"${n ? '' : ' disabled'}>改詞綴${n ? '' : '・沒有帶詞綴的兵甲'}</button>`);
    return r;
  };
  PANEL.on.wi_gai = function () { wiGaiPanel(sk, place); };
  renderPanel();
}; }

/* ---------- 改：洗一條詞綴重打（在鐵砧） ---------- */
const wiGaiList = () => P.inv.filter((it, i) => it.af && it.af.length && !it.u && ITEMS[it.id].slot && !eqOn(i));
function wiGaiWhy(place) {
  const st = craftStation({ sk: 'duan', place }); if (st.why) return st.why;
  if (countItem('ore_fe') < WI.gai.ore) return `粗鐵不夠（${countItem('ore_fe')}/${WI.gai.ore}）`;
  if (P.gold < WI.gai.fee) return `銀兩不夠（要 ${WI.gai.fee} 兩）`;
  return dangerNear() ? '附近有敵人' : '';
}
function wiGai(it, j, place) {
  const why = wiGaiWhy(place); if (why) { log(why + '。', 'bad'); return false; }
  if (!it || !P.inv.includes(it) || !it.af || !it.af[j]) return false;
  takeItems('ore_fe', WI.gai.ore); P.gold -= WI.gai.fee; if (SHOPS[place]) S.cash[place] = shopCash(place) + WI.gai.fee;
  passTime(WI.gai.mins, { fat: WI.gai.fat }); if (S.over) return false;
  const old = afText(it.af[j]), rest = it.af.filter((a, i) => i !== j); wiAfOne(it.id, rest);
  const nw = rest[rest.length - 1]; it.af = it.af.slice(); it.af[j] = nw;
  gainProf('duan', WI.gai.xp); log(`你把${ITEMS[it.id].n}回爐重打：「${old}」洗掉，換成「${afText(nw)}」。`, 'good'); UI.refresh(); return true;
}
function wiGaiPanel(sk, place) {
  openPanel({ live: 1, sel: null, line: null, msg: '',
    render() {
      const L = wiGaiList(), it = this.sel && P.inv.includes(this.sel) ? this.sel : null, why = wiGaiWhy(place);
      const g = gridHTML(L, { act: 'pick', arg: (x) => P.inv.indexOf(x), sel: (x) => x === it, rows: 2 });
      const lines = it ? it.af.map((a, j) => optHTML({ act: 'line', arg: j, cls: this.line === j ? 'on' : '', label: (this.line === j ? '洗掉：' : '') + esc(afText(a)) })).join('') : '<div class="empty">先點一件兵甲。</div>';
      const cost = `料：粗鐵 ${countItem('ore_fe')}/${WI.gai.ore}・${WI.gai.fee} 兩・${WI.gai.mins / 60} 個時辰・疲累 +${WI.gai.fat}。洗掉的那一條換成一條隨機的新詞綴（不跟其他幾條重複）。穿在身上的要先卸下。`;
      const go = optHTML({ act: 'go', label: '回爐重打', extra: why || (it && this.line !== null ? '洗掉「' + afText(it.af[this.line]) + '」' : '先挑一條'), dis: !!why || !it || this.line === null }) + optHTML({ act: 'back', label: '返回' });
      return { title: `改詞綴<small>${esc(craftStation({ sk: 'duan', place }).name)}</small>`, cls: 'wide',
        body: `${this.msg ? `<p class="say me">${esc(this.msg)}</p>` : ''}${L.length ? g : '<div class="empty">背包裡沒有帶詞綴、沒穿在身上的兵甲。</div>'}<h3 class="sec">詞綴<small>點一條，洗掉它</small></h3><div class="opts">${lines}</div><p class="note">${cost}</p><div class="opts">${go}</div>` };
    },
    on: { pick(i) { this.sel = P.inv[+i] || null; this.line = null; }, line(j) { this.line = +j; },
      go() { const n = S.log.length; if (wiGai(this.sel, this.line, place)) this.line = null; this.msg = S.log.slice(n).map(m => m.t).join(''); },
      back() { craftPanel(sk, place); } } });
}

/* ================= 煉藥 ================= */
// 辨藥性：嚐一口多認一種
{ const T0 = craftTaste; craftTaste = function (id) {
  const r = T0(id); if (!r || S.over || !hasSk('yao_bian')) return r;
  const m = Object.keys(CK.yao.mats).find(x => x !== id && countItem(x) > 0 && propsHidden(x) > 0), p = m && propNext(m);   // 每樣料最多兩種性：多認的那一種落在背包裡另一樣料上
  if (p && propLearn(m, p)) log(`咂著舌頭一比，${ITEMS[m].n}也帶${CK.yao.props[p].name}的${CK.yao.propWord}。`, 'good');
  return r;
}; }
// 自己做的東西：吃、喝的那一刻（P.made 是 guild.js 記的「自己做的份數」）
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it) return U0(idx);
  const id = it.id, I = ITEMS[id], own = ['food', 'potion', 'drug'].includes(I.t) && !it.st && it.lk !== -2 && madeOf(id) > 0, n0 = countItem(id), hot = I.cold < 0 || !!it.rx;
  WI_OWN = own ? id : null; let r; try { r = U0(idx); } finally { WI_OWN = null; }
  if (own && countItem(id) < n0) {
    P.made[id]--;
    if (I.t === 'food' && hot && hasSk('peng_nuan')) { P.wiWarm = S.t + WI.warmMins; log('一碗熱的下肚，四個時辰內不怕冷。', 'good'); }
  }
  return r;
}; }
{ const I0 = itemOf; itemOf = function (it) {
  const I = I0(it); if (!WI_OWN || it.id !== WI_OWN) return I;
  const o = Object.assign({}, I), f = I.t === 'food' ? (hasSk('peng_jia') ? 1.1 : 1) : hasSk('yao_shi') ? 1.1 : 1;
  if (f !== 1) for (const k of I.t === 'food' ? ['sat'] : ['heal', 'fat']) if (o[k]) o[k] = Math.round(o[k] * f);
  return o;
}; }
// 疫裡的方子：自己煉的藥治病高一檔、染時疫的機會減半
{ const M0 = sickMed; sickMed = function (id) {
  const m = SICK_MED[id]; if (!m || WI_OWN !== id || !hasSk('yao_h2')) return M0(id);
  SICK_MED[id] = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.min(2, v + 1)]));
  try { return M0(id); } finally { SICK_MED[id] = m; }
}; }
{ const C0 = sickCatch; sickCatch = function (id, p, how) { return C0(id, id === 'yi' && hasSk('yao_h2') ? p / 2 : p, how); }; }
// 擲藥：毒、煙、散丟敵人（3 格），沒有就傷藥丟同伴
function wiThrowPlan() {
  const drug = P.inv.findIndex(it => ITEMS[it.id].throw);
  if (drug >= 0) { const e = S.ents.filter(x => !x.dead && isHostile(x) && mdist(x, P) <= WI.throwR && los(P.x, P.y, x.x, x.y)).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; if (e) return { idx: drug, e, foe: 1 }; }
  const pot = P.inv.findIndex(it => ITEMS[it.id].t === 'potion' && itemOf(it).heal > 0);
  const ally = pot >= 0 && S.ents.find(x => !x.dead && x.follow && x.hp < x.mhp && mdist(x, P) <= WI.throwR && los(P.x, P.y, x.x, x.y));
  return ally ? { idx: pot, e: ally } : null;
}
function wiThrow() {
  const p = wiThrowPlan(); if (!p) return;
  const it = P.inv[p.idx], I = itemOf(it), e = p.e; UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); removeItem(p.idx, 1); gainProf('yao', 2);
  if (!p.foe) { const h = Math.min(I.heal, e.mhp - e.hp); e.hp += h; UI.float(e.x, e.y, '+' + h, '#8fd07f'); log(`你把${I.n}拋給${eName(e)}，生命 +${h}。`, 'good'); return; }
  if (!(e.st === 's' || wiRnd() < WI.throwHit)) { log(`你擲出${I.n}，${eName(e)}躲開了。`); UI.float(e.x, e.y, '落空', '#cfd8dc'); return; }
  const h = I.throw; log(`你把${I.n}擲向${eName(e)}。`);
  if (h.poison) { e.poison = Math.max(e.poison || 0, h.poisonTurns || 3); UI.float(e.x, e.y, '中毒', '#9be070'); log(`${eName(e)}中毒了。`, 'good'); }
  if (h.stag && e.k === 'mon') { stagger(e); e.bar -= ATB.FULL * ((h.stagTurns || 1) - 1); UI.float(e.x, e.y, '失衡', '#f2b441'); log(`${eName(e)}失去平衡。`, 'good'); }
  if (!isHostile(e)) provoke(e);
}
// 封喉膏塗刃：同淬毒油，毒 5 息
{ const TU0 = toolUse; toolUse = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'wi_fenghou') return TU0(idx);
  if (!P.eq.main) { log('手上沒有兵器，毒膏沒地方抹。'); return true; }
  if (oilOn()) { log('刃上已經有毒了。'); return true; }
  P.oil = { w: P.eq.main, n: OIL_HITS, b: 5 }; removeItem(idx, 1);
  log(`你把封喉膏抹上${ITEMS[P.eq.main].n}，接下來 ${OIL_HITS} 次命中都帶劇毒。`, 'good'); UI.float(P.x, P.y, '封喉', '#9be070');
  passTime(2, { w: actW('item') }); return true;
}; }
{ const OH0 = oilHit; oilHit = function (e) { const b = oilOn() && P.oil.b; OH0(e); if (b && !e.dead && e.poison > 0) e.poison = Math.max(e.poison, b); }; }

/* ================= 烹食 ================= */
{ const R0 = soupRot; soupRot = function (c, R, out) { const r = R0(c, R, out); if (r && hasSk('peng_yan')) r.rx = day() + (r.rx - day()) * 2; return r; }; }
{ const D0 = dryDawn; dryDawn = function (r, t) {
  if (!hasSk('peng_h1')) return D0(r, t);
  const m = DRYC.mold, g = DRYC.maggot; DRYC.mold = 0; DRYC.maggot = { meat: 0, fish: 0 };
  try { return D0(r, t); } finally { DRYC.mold = m; DRYC.maggot = g; }
}; }
{ const C0 = coldRate; coldRate = function () { const r = C0(); return r > 0 && P.wiWarm > S.t ? r / 2 : r; }; }
// 乾糧一口：最便宜的熟食，一半的飽
function wiRation() {
  let b = -1; P.inv.forEach((it, i) => { const I = ITEMS[it.id]; if (I.t === 'food' && I.sat > 0 && !SICK_RAW[it.id] && (b < 0 || itemValue(it) < itemValue(P.inv[b]))) b = i; });
  return b;
}
function wiEat() {
  const i = wiRation(); if (i < 0) return; const it = P.inv[i], s = Math.max(1, Math.round((itemOf(it).sat || 0) / 2));
  P.sat = Math.min(100, P.sat + s); P.wiGan = 1; log(`你從懷裡摸出${ITEMS[it.id].n}咬了一口，飽食 +${s}。`, 'good'); UI.float(P.x, P.y, '+' + s, '#f2b441');
  removeItem(i, 1); gainProf('peng', 1);
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); if (P && P.wiGan && !dangerNear()) P.wiGan = 0; }; }
// 送自己做的菜：大鍋好感加倍、百家飯記下那天；落款的東西送人好感加倍
{ const G0 = giveGift; giveGift = function (e, idx) {
  const it = P.inv[idx]; if (!it || e.k === 'ani') return G0(e, idx);
  const I = ITEMS[it.id], food = I.t === 'food' && !it.st && madeOf(it.id) > 0, mine = it.by && it.by === P.name, a0 = e.aff || 0;
  const r = G0(e, idx), gain = (e.aff || 0) - a0;
  if (gain > 0 && ((food && hasSk('peng_guo')) || (mine && hasSk('duan_h1')))) { e.aff = Math.min(100, e.aff + gain); log(`${eName(e)}知道是你親手做的，格外高興。`, 'good'); }
  if (food) { P.made[it.id]--; if (hasSk('peng_h2')) e.wiFed = day(); }
  return r;
}; }
PRICE_MULTS.push((e) => (e && e.wiFed === day() && hasSk('peng_h2') ? 0.95 : 1));

/* ================= 鑑物 ================= */
const WI_SMITH = ['hy_smith', 'dy_smith', 'hy_leather'];
// 誰打的：自己打的寫 by；洪爐會匠印；其餘良品以上的兵甲照東西本身算一個（同一件永遠同一個款）
function wiMaker(it) {
  const I = ITEMS[it.id]; if (!I || !I.slot || I.slot === 'bag') return null;
  if (it.by) return { who: it.by, yr: 0 };
  if (it.lk === 1) return { who: '洪爐會的匠印', yr: 0 };
  if (gIdx(gradeOf(it)) < 1) return null;
  const h = wiHash(it.id + (it.q || '') + JSON.stringify(it.af || []));
  return { who: ['石記鐵鋪', '渡陰關軍械坊', '鎮西城的老鐵匠', '沼民的土爐', '前朝的官坊', '不知名的野匠'][Math.floor(h * 6)], yr: 2 + Math.floor(h * 997) % 40 };
}
const wiRealV = (it) => Math.round(ITEMS[it.id].v * gradeMult(it) * (SHL_DATA.BASES[it.id] ? 0.6 : 1));
SELL_MULTS.push((e, it) => {
  let m = 1; const sh = shopOf(e);
  if (hasSk('jian_zang') && !it.st) m *= 1.05;
  if (hasSk('jian_kuan') && WI_SMITH.includes(sh) && wiMaker(it)) m *= 1.1;
  if (hasSk('duan_h1') && it.by && it.by === P.name) m *= 1.2;
  if (hasSk('jian_h2') && it.st === 'tomb' && SHOPS[sh] && SHOPS[sh].ferry) m *= 1.15;
  if (e && e.wiFed === day() && hasSk('peng_h2')) m *= 1.05;
  return m;
});
// 墓裡的光：自己鑑定不看門檻
{ const S0 = selfIdent; selfIdent = function (idx) {
  if (!hasSk('jian_h2')) return S0(idx);
  const o = Object.assign({}, ID_NEED); for (const k in ID_NEED) ID_NEED[k] = 0;
  try { return S0(idx); } finally { Object.assign(ID_NEED, o); }
}; }
// 說明卡：款、掂、記號、看穿、假藥、明器
function wiTip(it) {
  const I = ITEMS[it.id]; if (!I || it.id === 'gold' || it.purse) return '';
  const L = [], mk = wiMaker(it);
  if (it.by && it.by === P.name) L.push(hasSk('duan_h1') ? `落了你的款（${it.by}）・賣價 +20%、送人好感加倍` : '你親手做的');
  else if (mk && hasSk('jian_kuan')) L.push(`款：${mk.who}${mk.yr ? `・約 ${mk.yr} 年前打的` : ''}・鐵鋪、皮匠鋪收加一成`);
  if (hasSk('jian_dian')) {
    const v = Math.max(1, Math.round(wiRealV(it) * (0.8 + 0.4 * wiHash(it.id + ':' + (it.q || '') + ':' + day()))));
    L.push(`掂一掂：大概值 ${v} 兩`);
  }
  if (it.st && hasSk('jian_zang')) { const M = MARKS[it.st] || MARKS[1]; L.push(`記號：${M.n}${M.by.length ? `・${M.by.map(s => SHOPS[s] ? SHOPS[s].n : s).join('、')}一眼認得` : '・只有收贓的收'}`); }
  if (it.u && hasSk('jian_h1')) L.push(`一眼看穿：${gradeName(gradeOf(it))}${it.af ? '・' + afList(it) : ''}`);
  if (it.fk && hasSk('jian_wei')) L.push('兌了水的假藥：藥效只剩一半');
  if (it.st === 'tomb' && hasSk('jian_h2')) L.push(`明器：行情 ${wiRealV(it)} 兩，渡口收多一成半`);
  return L.map(t => `\n<span class="wik">${esc(t)}</span>`).join('');
}
{ const T0 = itemTipHTML; itemTipHTML = function (it, extra) { return T0(it, extra) + (it ? wiTip(it) : ''); }; }
// 辨偽：黑攤、鬼市、貨郎這類收贓的攤上，藥水偶爾（6%）是兌了水的：藥效減半、不害命（guild_dark.js 摻水）。
// 便宜得反常（六成價）是破綻，攤主拍胸脯那句也是；買了才露餡（有〈辨偽〉的看得出、不會買）
{ const R0 = restock; restock = function () { R0(); for (const id in SHOPS) if (SHOPS[id].fence) for (const r of S.shops[id] || []) if (ITEMS[r.id] && ITEMS[r.id].t === 'potion' && wiRnd() < WI.fake) r.fk = 1; }; }
PRICE_MULTS.push((e, id) => { const sh = e && shopOf(e), st = sh && SHOPS[sh] && SHOPS[sh].fence && S.shops[sh]; return st && st.some(r => r.id === id && r.fk) ? WI.fakeP : 1; });
{ const T0 = tradePanel; tradePanel = function (e) {
  const r = T0(e), sh = shopOf(e), fk = sh && SHOPS[sh] && SHOPS[sh].fence && (S.shops[sh] || []).find(x => x.fk);
  if (fk && e.wiFkSay !== day()) { e.wiFkSay = day(); log(`${eName(e)}拍著一瓶${ITEMS[fk.id].n}：「跟藥鋪的一模一樣，只要六成價！」——藥鋪的東西，哪有這麼便宜的。`, 'npc'); }
  return r;
}; }
{ const B0 = buy; buy = function (e, i, n) {
  const s = (S.shops[shopOf(e)] || [])[i]; if (!s || !s.fk) return B0(e, i, n);
  if (hasSk('jian_wei')) return '這是兌了水的假藥，你看得出來，不買。';
  WI_FAKE = 1; let r; try { r = B0(e, i, n); } finally { WI_FAKE = 0; }
  if (!r) log(`${ITEMS[s.id].n}買到手一晃——是兌了水的（藥效只剩一半）。難怪那麼便宜。`, 'bad');
  return r;
}; }
{ const A0 = addItem; addItem = function (id, n, st, q, lk, x) { return A0(id, n, st, q, WI_FAKE ? -2 : lk, x); }; }
// 看破綻
function wiLook(e) {
  if (!e) return; e.wiPo = WI.poBeats; gainProf('jian', 2);
  log(`你盯住${eName(e)}的空門：${WI.poBeats} 息內打他會心 +${WI.poPct * 100}%。`, 'good'); UI.float(e.x, e.y, '破綻', '#f2b441');
}
{ const S0 = strike; strike = function (e, o) { return S0(e, e && e.wiPo > 0 ? Object.assign({}, o, { crit: (o.crit || 0) + WI.poPct }) : o); }; }
{ const B0 = combatBeat; combatBeat = function () { B0(); for (const e of S.ents) if (e.wiPo > 0) e.wiPo--; }; }

/* ================= 打造、製皮的野外主動 ================= */
const wiAnvilNear = () => DIRS.concat([[0, 0]]).some(([dx, dy]) => inb(P.x + dx, P.y + dy) && OB[K(P.x + dx, P.y + dy)] === O.ANVIL);
function wiEdgeWhy() {
  const W = eqItem('main'); if (!W || !W.dmg) return '手上沒有兵器。';
  if (!countItem('wi_whet') && !wiAnvilNear()) return '要一塊磨石（鐵鋪有賣），或站在鐵砧旁邊。';
  return dangerNear() ? '附近有敵人。' : '';
}
function wiEdge() {
  actRing(WI.edge, '磨刃', () => {
    if (wiEdgeWhy()) return log(wiEdgeWhy(), 'bad');
    if (!passTime(WI.edge, {})) return;
    const anvil = wiAnvilNear(); if (!anvil) takeItems('wi_whet', 1);
    P.wiEdge = { w: P.eq.main, until: S.t + WI.day }; gainProf('duan', 2);
    log(`你${anvil ? '借鐵砧邊的磨石' : '拿磨石'}把${ITEMS[P.eq.main].n}磨了一遍，刃口發亮：一天內傷害 +1。`, 'good'); UI.refresh();
  }, { anim: 'forge' });
}
function wiPatchWhy() {
  const C = eqItem('chest'); if (!C || C.ac !== 'light') return '身上沒穿輕甲。';
  if (!countItem('leather_t') && !countItem('hide')) return '要一塊熟皮或獸皮。';
  return dangerNear() ? '附近有敵人。' : '';
}
function wiPatch() {
  actRing(WI.patch, '補甲', () => {
    if (wiPatchWhy()) return log(wiPatchWhy(), 'bad');
    if (!passTime(WI.patch, {})) return;
    const m = countItem('leather_t') ? 'leather_t' : 'hide'; takeItems(m, 1);
    P.wiPatch = { w: P.eq.chest, until: S.t + WI.day }; gainProf('zhipi', 2);
    log(`你拿${ITEMS[m].n}把${ITEMS[P.eq.chest].n}磨薄的地方補上：一天內護甲 +1。`, 'good'); UI.refresh();
  }, { anim: 'skin' });
}
{ const W0 = weaponDmg; weaponDmg = function () { const [a, b] = W0(), on = P.wiEdge && P.wiEdge.until > S.t && P.wiEdge.w === P.eq.main; return on ? [a + 1, b + 1] : [a, b]; }; }
{ const A0 = armorVal; armorVal = function () { return A0() + (P.wiPatch && P.wiPatch.until > S.t && P.wiPatch.w === P.eq.chest ? 1 : 0); }; }
{ const W0 = warmPts; warmPts = function () { return W0() + affixSum('wi_warm'); }; }
// 鞍囊、馱袋：騎著才算
{ const C0 = carryCap; carryCap = function () { let c = C0(); if (typeof mountRiding === 'function' && mountRiding()) for (const id in WI.an) if (countItem(id)) c += WI.an[id]; return c; }; }
// 硝皮：熟皮快時間減半；鞣得勻兩成省一張獸皮（沒學的照原本：三張一張）
{ const T0 = craftTan; craftTan = function () {
  const h = TAN.hours; if (hasSk('zhipi_kuai')) TAN.hours = h / 2;
  let r; try { r = T0(); } finally { TAN.hours = h; }
  if (r && hasSk('zhipi_rou') && wiRnd() < WI.rou) { addItem('hide', 1); log('下料勻，這一桶只吃了兩張獸皮。', 'good'); }
  return r;
}; }

/* ================= 製符 ================= */
// 符的檔：良品以上護身多擋、定魄退得更遠；信手後搖減半
{ const F0 = useFu; useFu = function (idx, tgt) {
  const it = P.inv[idx], g = it ? gIdx(gradeOf(it)) : 0, sh0 = P.shield;
  WI_HALF = hasSk('zhifu_h1') ? 1 : 0; WI_FUG = g;
  let r; try { r = F0(idx, tgt); } finally { WI_HALF = 0; WI_FUG = 0; }
  if (g > 0 && P.shield && P.shield !== sh0 && P.shield.v === FU_SHIELD) { P.shield.v = WI.fuShield[g]; log(`符力足，護身擋 ${P.shield.v} 點。`, 'good'); }
  return r;
}; }
{ const S0 = stagger; stagger = function (e) { S0(e); if (WI_FUG > 0 && e.k === 'mon') e.bar -= WI.fuPush * WI_FUG; }; }
{ const T0 = passTime; passTime = function (mins, o) { return T0(mins, WI_HALF && o && o.w ? Object.assign({}, o, { w: o.w / 2 }) : o); }; }
// 連符：兩張，第二張七成
function wiFus() {
  const foe = nearestFoe(), out = [];
  for (const it of P.inv) { const I = ITEMS[it.id]; if (!I.fu || (I.fu === 'dingpo' && !foe)) continue; for (let k = 0; k < it.n && out.length < 2; k++) out.push(it); }
  return out;
}
function wiDouble() {
  const two = wiFus(); if (two.length < 2) return;
  two.forEach((it, k) => {
    const I = ITEMS[it.id], g = gIdx(gradeOf(it)), m = k ? 0.7 : 1;
    if (I.fu === 'hushen') { const v = Math.round(WI.fuShield[g] * m); P.shield = P.shield ? { v: P.shield.v + v, beats: Math.max(P.shield.beats, FU_BEATS) } : { v, beats: FU_BEATS }; UI.float(P.x, P.y, '護身', '#f2d45c'); log(`${I.n}亮起，擋 ${v} 點。`, 'good'); }
    else { const e = nearestFoe(); if (!e) return;
      if (wiRnd() > m || (e.k === 'mon' && FOE[e.mon].boss && wiRnd() < 0.5)) log(`${I.n}沒貼穩，${eName(e)}抵住了。`);
      else { WI_FUG = g; try { stagger(e); } finally { WI_FUG = 0; } log(`${I.n}貼上${eName(e)}，牠失去平衡。`, 'good'); UI.float(e.x, e.y, '定魄', '#f2d45c'); } }
    removeItem(P.inv.indexOf(it), 1);
  });
  gainProf('zhifu', 2);
}

/* ---------- 樣式 ---------- */
document.head.insertAdjacentHTML('beforeend', '<style>#gtip .wik { color: #e8c37a; font-size: 12px; }</style>');
