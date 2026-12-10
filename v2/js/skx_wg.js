'use strict';
/* V2-WG 山野甲：採藥 cai、挖礦 kuang、追蹤 zong、剝皮 bo 的新本事（SPEC-V2-SKILL 7.2、7.6）。登記與效果都在這支，效果一律「包一層」。
 * 載入順序：放在 child.js 前面（要包 gather.js、skin.js、beast.js、tools.js、guild_work.js、season3.js、miasma.js、regrow.js、see.js 的函式）。
 * 隱藏本事（_h1、_h2）只做效果；怎麼碰到（skLuck 的呼叫點）歸 WD。書、請教的流程歸 WC（讀 bk、teach）。
 * 存檔 P.wg = { mark 盯住的 { id, m, x, y, until, n }, bo { 剝過的獸種: 1 }, skinN 剝過幾頭, root { 圖:格: 採集日 } 採不傷根多長一株的那天,
 *   fell { 圖:格: 1 } 地鳴：塌過的礦點, ore { 圖:格: 分鐘 } 開脈：挖過的礦點提早長回來的時刻, cd { 野外主動: 到幾時才能再用 }, taste { 物品: 1 } 嚐百草認過的,
 *   king { 獸 id: 日 } 山君的腳印說過了, blood 追到底的血跡 { id, m, pts, until, hp }, old 舊檔轉換做過 }；舊存檔沒有就補（wgP）。
 * 測試鉤：wgRnd（換掉亂數）。小地圖新記號的顏色：WG_COL。 */

/* ---------- 共用 ---------- */
let wgRnd = () => rnd();
const wgHas = (id) => !!(P && P.sk) && hasSk(id);   // 讀舊檔時畫面先畫（小地圖），P.sk 還沒轉好前別讓 hasSk 先建出空的 P.sk
const WG_COL = { vein: '#4fd6c0', beast: '#ff8ad8', mark: '#3ef0ff', blood: '#b0182a', king: '#ff3df0' };   // 聽脈的礦、聞風的獸、標記、追到底、山君（跟既有的紅、橘、白、礦色、建築字色分得開）
function wgP() {
  const w = P.wg || (P.wg = {});
  for (const k of ['bo', 'root', 'fell', 'ore', 'cd', 'taste', 'king']) if (!w[k] || typeof w[k] !== 'object') w[k] = {};
  if (typeof w.skinN !== 'number') w.skinN = 0;
  return w;
}
const wgKey = (k) => mapId() + ':' + k;
// 好感：那個人可能在別張圖（S.maps[圖].ents），找得到就回他的 aff
function wgAff(def) {
  const all = S.ents.concat(...Object.values(S.maps || {}).map(m => (m && m.ents) || []));
  const e = all.find(x => x && x.def === def); return e ? e.aff || 0 : 0;
}
const wgNeed = (...xs) => xs.filter(Boolean).join('、');
const wgDir = (a, b) => COMPASS[(Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 4)) + 8) % 8];
const wgBeast = (e) => !!(e && e.k === 'mon' && FOE[e.mon] && FOE[e.mon].beast);
const wgBossBeast = (e) => wgBeast(e) && !!(FOE[e.mon].boss || e.boss || FOE[e.mon].rare || isBigBeast(e));
// 石、骨、甲殼這類硬東西（鎬擊）：看名字
const wgHard = (e) => e && e.k === 'mon' && /屍|骨|俑|石|岩|殼|甲|龜|蟹|蟲|亡卒|傀/.test(FOE[e.mon].name);
// 手上有刃（剔骨）：主手刀劍、副手匕首，或行囊裡有獵刀
const wgBlade = () => weaponType() === 'dao' || !!(eqItem('off') && /匕|刃/.test(eqItem('off').n || '')) || countItem('hunt_knife') > 0;
function wgGradeUp(q) { const i = GRADE_ORDER.indexOf(q || 'white'); return i >= 0 && i < 2 ? GRADE_ORDER[i + 1] : q; }

/* ================= 登記 ================= */
// ── 採藥 cai ──
skDef({ id: 'cai_gen', prof: 'cai', lv: 35, way: 'book', n: '採不傷根', ic: 'sk_herb', book: 'bk_cai_gen', bk: { n: '本草拾遺', price: 60, at: ['yaopu'] },
  d: '採藥草只掐莖葉、不動根：你採過的那一處，三成隔天多長一株（下次採多一份）。' });
skDef({ id: 'cai_jiao', prof: 'cai', lv: 15, kind: 'act', use: 'fight', tgt: 'self', cd: 5, fat: 1, hv: 50, n: '嚼藥', ic: 'sk_herb',
  d: '打鬥中嚼一株身上的生藥草，得配成藥湯一半的效（止血草回 8 生命、止住流血；清心葉疲累 −6；化毒的解兩息毒；暖性去寒），只佔半息（後搖 50）。冷卻 5 手。技能列上按。',
  can: () => (wgChew() ? '' : '身上沒有能嚼的生藥草。'), run: () => wgChewRun() });
skDef({ id: 'cai_zhishi', prof: 'cai', lv: 20, n: '知時', ic: 'sk_herb', d: '藥草的說明多一句：什麼季節、什麼天、什麼時辰採最好。' });
skDef({ id: 'cai_wenxiang', prof: 'cai', lv: 40, kind: 'act', use: 'field', way: 'teach', n: '聞香', ic: 'sk_nose',
  d: '戰鬥外在技能列上按：停下來聞一聞（10 分鐘），12 格內今天採得到的藥草亮一陣子。一個時辰一次。',
  teach: [{ who: 'ks_laonong', fee: 30, hrs: 4, why: () => wgNeed(wgAff('ks_laonong') < 20 && '要好感 20', !countItem(wgLack()) && `要帶一株他這陣子缺的${ITEMS[wgLack()].n}`) }],
  can: () => { const t = wgP().cd.wenxiang || 0; return t > S.t ? `聞香還要等 ${Math.ceil((t - S.t) / 10) * 10} 分鐘。` : ''; }, run: () => wgSniff() });
skDef({ id: 'cai_chenlu', prof: 'cai', lv: 60, n: '晨露', ic: 'sk_water', d: '清晨（五點到八點）採的藥草，兩成機會品級高一檔。' });
skDef({ id: 'cai_h1', prof: 'cai', lv: 60, hid: 1, way: 'luck', n: '嚐百草', ic: 'sk_mouth', luck: { kind: 'count', n: 15, hint: '親口嚐過十五種藥材' },
  d: '採到還沒認全藥性的藥材，當場認出一種藥性（每種一次）。' });
skDef({ id: 'cai_h2', prof: 'cai', lv: 50, hid: 1, way: 'luck', n: '瘴裡開的花', ic: 'sk_poison', luck: { kind: 'find', hint: '瘴澤深處，只在起瘴那幾天開的一株白花' },
  d: '瘴氣裡採藥不吸瘴（跑條那段瘴氣不累積）；有瘴氣的地方起霧那天，採藥多一株。' });

// ── 挖礦 kuang ──
skDef({ id: 'kuang_tingmai', prof: 'kuang', lv: 15, way: 'teach', n: '聽脈', ic: 'sk_ear',
  d: `小地圖標出身邊 12 格內還挖得到的礦點（青綠色點），不用先看到。`,
  teach: [{ who: 'np_miner', fee: 20, hrs: 4, why: () => (wgAff('np_miner') >= 20 || guildRank('yaobang') >= 0 ? '' : '要好感 20，或入窯幫') }] });
skDef({ id: 'kuang_shengli', prof: 'kuang', lv: 40, way: 'book', n: '省力鎬法', ic: 'sk_pick', book: 'bk_kuang_shengli', bk: { n: '礦脈圖說', price: 80, at: ['tiepu'], drop: '亂葬古窯的寶箱' },
  d: '順著石紋下鎬、不跟岩石硬拚：挖礦疲累 −30%。' });
skDef({ id: 'kuang_gaoji', prof: 'kuang', lv: 20, kind: 'act', use: 'fight', cd: 3, fat: 4, hv: 115, n: '鎬擊', ic: 'sk_pick',
  d: '抽出礦鎬砸下去：對屍、骨、俑、甲殼這類硬東西 140%，對別的 80%（後搖 115）。要帶礦鎬。冷卻 3 手。技能列上按。',
  can: () => (countItem('pickaxe') ? '' : '鎬擊要帶礦鎬。'), run: (ctx) => { const e = ctx.tgt; ctx.hit(e, wgHard(e) ? 1.4 : 0.8); gainProf('kuang', 1); } });
skDef({ id: 'kuang_zha', prof: 'kuang', lv: 30, n: '撿渣', ic: 'sk_ore', d: '挖完順手撿碎料：兩成多得一份同樣的礦。' });
skDef({ id: 'kuang_tanbi', prof: 'kuang', lv: 35, kind: 'act', use: 'field', n: '探壁', ic: 'sk_wall',
  d: '戰鬥外在技能列上按：敲一敲面前的岩壁、窯壁（10 分鐘），聽得出 6 格內有沒有礦、是什麼礦，牆後是不是空的；聽到的礦記上小地圖。',
  can: () => (wgWallAt() ? '' : '面前沒有岩壁可敲。'), run: () => wgKnock() });
skDef({ id: 'kuang_kaimai', prof: 'kuang', lv: 75, n: '開脈', ic: 'sk_ore', d: '你挖過的礦點長回來的時間少三分之一（野外的礦點不用等到天亮）。' });
skDef({ id: 'kuang_h1', prof: 'kuang', lv: 60, hid: 1, way: 'luck', n: '見玄', ic: 'sk_gem', luck: { kind: 'count', n: 10, hint: '親手挖到玄石十塊' },
  d: '挖鐵、挖銅這些一般的礦點，5% 多帶出一塊玄石。' });
skDef({ id: 'kuang_h2', prof: 'kuang', lv: 45, hid: 1, way: 'luck', n: '地鳴', ic: 'sk_ear', luck: { kind: 'event', hint: '在坑裡或地城遇上塌方落石，活著走出來' },
  d: '塌方、落石傷不到你（挖礦的落石、地城的落石陷阱）；落過石的礦點，下次挖多一份。' });

// ── 追蹤 zong ──
skDef({ id: 'zong_shetao', prof: 'zong', lv: 30, way: 'teach', n: '設套', ic: 'sk_track',
  d: '下套有門道：野獸從張開的捕獸夾旁邊走過，多 25% 會踩進去（每頭每個夾子擲一次）；山獵盟的留陷收的時候，25% 多一份肉和皮。',
  teach: [{ who: 'stall_meat', fee: 25, hrs: 4, why: () => wgNeed(wgAff('stall_meat') < 20 && guildRank('shanlie') < 2 && '要好感 20，或山獵盟老獵', !countItem('hide') && '要帶一張獸皮') }] });
skDef({ id: 'zong_fen', prof: 'zong', lv: 10, n: '看糞', ic: 'sk_track', d: '獸跡的說明寫得出是哪種獸、大約幾頭。' });
skDef({ id: 'zong_biaoji', prof: 'zong', lv: 20, kind: 'act', use: 'both', cd: 2, fat: 1, hv: 60, n: '標記', ic: 'sk_mark',
  d: '盯住一頭獸或一個人：牠逃了也在小地圖上留一天（青色框）；打鬥中你對牠命中 +10%。一次只能盯一個。打鬥中對著敵人按（後搖 60、冷卻 2 手）；戰鬥外按，盯住看得到的最近那一個。',
  can: () => (inFight() || wgMarkPick() ? '' : '看得到的地方沒有能盯的獸或人。'), run: (ctx) => wgMarkRun(ctx) });
skDef({ id: 'zong_xiafeng', prof: 'zong', lv: 40, n: '下風', ic: 'sk_wind', d: '有風的時候從下風靠近，野獸看見你的距離 −2 格。' });
skDef({ id: 'zong_zhuidi', prof: 'zong', lv: 60, way: 'teach', n: '追到底', ic: 'sk_blood',
  d: '被你打傷又甩開你的獵物，一路留下血跡：一天內地上看得到血點、小地圖上標著牠（暗紅框），回窩也養不好傷。',
  teach: [{ who: 'bk_tracker', fee: 0, hrs: 4, why: () => (wgP().hired || wgAff('bk_tracker') >= 10 ? '' : '要在獸王出山那回跟他追過，或好感 10') },
    { who: 'ks_xunshou', fee: 40, hrs: 4, why: () => (wgAff('ks_xunshou') >= 30 ? '' : '要好感 30') }] });
skDef({ id: 'zong_h1', prof: 'zong', lv: 60, hid: 1, way: 'luck', n: '聞風', ic: 'sk_nose', luck: { kind: 'count', n: 20, hint: '從下風摸到獵物旁邊二十次' },
  d: '小地圖標出 12 格內的野獸（粉紅點）。' });
skDef({ id: 'zong_h2', prof: 'zong', lv: 50, hid: 1, way: 'luck', n: '山君的腳印', ic: 'sk_track', luck: { kind: 'event', hint: '獸王出山時，不靠追蹤人，自己循腳印找到巢' },
  d: '首領級的獸（山君、異獸、「大的」）在同一張圖 24 格內，進牠地盤前就知道在哪、是什麼（日誌一句，小地圖洋紅框）。' });

// ── 剝皮 bo ──
skDef({ id: 'bo_zhun', prof: 'bo', lv: 40, way: 'teach', n: '下刀準', ic: 'sk_knife',
  d: '不再剝壞皮（沒帶獵刀用刀劍斧也不割壞）；剝皮再快一成。',
  teach: [{ who: 'stall_meat', fee: 30, hrs: 4, why: () => wgNeed(wgAff('stall_meat') < 20 && '要好感 20', wgP().skinN < 3 && `要先剝過三頭獸給他看（${wgP().skinN}／3）`) }] });
skDef({ id: 'bo_fangxue', prof: 'bo', lv: 15, n: '放血', ic: 'sk_blood', d: '打死的獵物先放了血：屍首上的肉多放一天才壞（兩小時、六小時的門檻各往後一天）。' });
skDef({ id: 'bo_tigu', prof: 'bo', lv: 20, kind: 'act', use: 'fight', cd: 4, fat: 4, hv: 120, n: '剔骨', ic: 'sk_knife',   // 後搖 145 → 120（V2-XB：比崩岩擊還重、倍率只有 1.3，沒人會用）
  d: '順著骨縫下刀：對野獸 130% 並流血 2 息，對別的 100%（後搖 120）。手上要有刀、匕，或帶著獵刀。冷卻 4 手。技能列上按。',
  can: () => (wgBlade() ? '' : '剔骨要拿刀劍、匕首，或帶著獵刀。'),
  run: (ctx) => { const e = ctx.tgt, b = wgBeast(e), d = ctx.hit(e, b ? 1.3 : 1); if (b && d > 0 && !e.dead && e.hp > 0) { e.bleed = Math.max(e.bleed || 0, 2); log(`${eName(e)}被剔開一道口子，開始流血。`, 'good'); } } });
skDef({ id: 'bo_jin', prof: 'bo', lv: 35, n: '取筋角', ic: 'sk_hide', d: '剝出皮的時候，獸筋、獸血、獸膽這類雜料，每樣多得的機會 +30%（獸筋三成 → 六成）。' });
skDef({ id: 'bo_renshou', prof: 'bo', lv: 60, n: '認獸', ic: 'sk_paw', d: '親手剝過的獸種，打鬥中對牠會心 +10%。' });
skDef({ id: 'bo_h1', prof: 'bo', lv: 60, hid: 1, way: 'luck', n: '庖丁', ic: 'sk_knife', luck: { kind: 'count', n: 12, hint: '剝過十二種不同的獸' },
  d: '剝皮的時間再減半；大型獸（山豬以上、異獸）多一份肉。' });
skDef({ id: 'bo_h2', prof: 'bo', lv: 45, hid: 1, way: 'luck', n: '祭刀', ic: 'sk_knife', luck: { kind: 'event', hint: '圍獵（山會）那天，當眾剝了頭名的獵物' },
  d: '剝異獸不會用血腥味引來附近的獸；取得出內丹的機會 +10%。' });

// 毒蟲不侵：學法改成師（skill_ye.js 那一行），這裡補教的人；另外夏天被蛇咬的機會減半
Object.assign(SKT.cai_bug, { d: '採藥不會驚動毒蟲；夏天草叢裡被蛇咬的機會減半。',
  teach: ['ks_laonong', 'zz_smoker'].map(who => ({ who, fee: 40, hrs: 4, bring: [['zhang_ai', 3]], why: () => wgNeed(wgAff(who) < 20 && '要好感 20', countItem('zhang_ai') < 3 && `要帶三把瘴艾（${countItem('zhang_ai')}／3）`) })) });

// 怎麼練（第一段登記過的不重複）
skHow('cai', '夏夜抓螢火蟲'); skHow('cai', '打鬥中嚼藥、停下來聞香');
skHow('kuang', '敲岩壁（探壁）'); skHow('kuang', '在窯幫的礦口探礦');
skHow('zong', '找跑丟的牲口、循蹄印'); skHow('zong', '跟著腳印撿路邊的包袱'); skHow('zong', '山獵盟的追獵、留陷'); skHow('zong', '讀合獸門的陷阱圖'); skHow('zong', '盯住獵物（標記）');
skHow('bo', '打蛇取蛇肉、蛇膽'); skHow('bo', '打死沒皮的毒蟲、沼蛭也算一次');

/* ---------- 舊檔：毒蟲不侵原本是悟，學法改成師之前就到 75 的照樣會 ---------- */
{ const F0 = skFix; skFix = function () {
  const pre = P && !P.wg; F0(); const w = wgP();
  if (pre && !w.old && profLv('cai') >= 75) learnSk('cai_bug', 'old');
  w.old = 1;
}; }

/* ================= 採藥 ================= */
// 嚼藥：挑身上最對症的一株（流血先止血、中毒先化毒、傷重先補、累了提神、冷了暖身）；有毒的不嚼
const WG_CHEW = { zhixue: 2.5, shengji: 2.5, bu: 2.5 };
function wgChewFx(id) {
  const m = Object.fromEntries(CK.yao.mats[id] || []); if (m.du || m.mi || m.ma || m.sha) return null;
  const heal = Math.round(Object.keys(WG_CHEW).reduce((a, k) => a + (m[k] || 0) * WG_CHEW[k], 0));
  return { heal, stop: !!m.zhixue, fat: (m.tishen || 0) * 3, cure: m.huadu || 0, warm: (m.nuan || 0) * 5 };
}
function wgChew() {
  let best = null, bs = 0;
  for (const it of P.inv) {
    if (SHL_DATA.ITEM_CLASS[it.id] !== 'herb' || !CK.yao.mats[it.id]) continue;
    const f = wgChewFx(it.id); if (!f) continue;
    const s = (P.bleed > 0 && f.stop ? 50 : 0) + (P.poison > 0 ? f.cure * 20 : 0) + Math.min(f.heal, maxHp() - P.hp) * (P.hp < maxHp() / 2 ? 3 : 1) + Math.min(f.fat, P.fat) * 0.5 + ((P.cold || 0) > 0 ? f.warm * 0.3 : 0) + 0.01;
    if (s > bs) { bs = s; best = it.id; }
  }
  return best;
}
function wgChewRun() {
  const id = wgChew(); if (!id) return;
  const f = wgChewFx(id), q = GRADE_ORDER.find(g => countItem(id, g) > 0); takeItems(id, 1, q);
  const out = [];
  if (f.heal) { const h = Math.min(f.heal, maxHp() - P.hp); P.hp += h; if (h) out.push('生命 +' + h); }
  if (f.stop && P.bleed > 0) { P.bleed = 0; out.push('止住了血'); }
  if (f.cure && P.poison > 0) { P.poison = Math.max(0, P.poison - f.cure); out.push(P.poison ? '毒退了一些' : '毒解了'); }
  if (f.fat) { P.fat = clamp(P.fat - f.fat, 0, 100); out.push('疲累 −' + f.fat); }
  if (f.warm && (P.cold || 0) > 0) { P.cold = Math.max(0, P.cold - f.warm); out.push('身子暖了些'); }
  UI.float(P.x, P.y, '嚼藥', '#9be070'); log(`你把一株${ITEMS[id].n}塞進嘴裡嚼爛了${out.length ? '：' + out.join('、') : '，苦得皺眉，沒什麼用'}。`, 'good');
  gainProf('cai', 1);
}

// 知時：藥草的說明卡多一句（季節、天、時辰）
const WG_SEASON = ['春', '夏', '秋', '冬'], WG_PHASE = { dawn: '清晨', day: '白天', dusk: '傍晚', night: '夜裡' };
function wgHerbWhen(id) {
  if (SHL_DATA.ITEM_CLASS[id] !== 'herb' || !CK.yao.mats[id]) return '';
  const g = Object.values(GN).find(d => d.item === id && d.kind === 'herb'), w = (g && g.when) || {}, t = [];
  t.push(w.season ? WG_SEASON.filter((s, i) => w.season.includes(i)).join('、') + '天才有' : g && g.many ? '春天多、冬天少' : '四季都有');
  t.push(w.wx ? (w.wx.some(x => /snow|blizzard/.test(x)) ? '下雪天' : w.wx.some(x => /fog/.test(x)) ? '起霧天' : '下雨天') + '才找得到'
    : w.after ? '大天象過後幾天' : w.rainYesterday ? '下過雨的隔天' : '下過雨的隔天採，品級好的多一倍');
  t.push(w.phase ? w.phase.map(p => WG_PHASE[p] || p).join('、') + '才採得到' : '清晨帶露水的最好');
  return '知時：' + t.join('；') + '。';
}
{ const IT0 = itemTipHTML; itemTipHTML = function (it, extra) {
  const t = it && it.id && wgHas('cai_zhishi') ? wgHerbWhen(it.id) : '';
  return IT0(it, t ? (extra ? extra + '\n' : '') + `<small>${esc(t)}</small>` : extra);
}; }

// 聞香：12 格內今天採得到的藥草亮一陣子（WK_FX 畫）
let WG_GLOW = null;   // { m, ks, until（performance.now） }
const wgHerbAt = (k) => (NODE_AT[k] ? GN[NODE_AT[k].o].kind === 'herb' : OB[k] === O.BERRY || OB[k] === O.HERB || OB[k] === O.MUSHROOM) && canGather(k);
function wgHerbsNear(r) {
  const out = [];
  for (let y = P.y - r; y <= P.y + r; y++) for (let x = P.x - r; x <= P.x + r; x++) if (inb(x, y) && Math.abs(x - P.x) + Math.abs(y - P.y) <= r && wgHerbAt(K(x, y))) out.push(K(x, y));
  return out;
}
function wgSniff(go) {
  if (!go) return actRing(10, '聞香', () => wgSniff(1));
  if (!passTime(10, {})) return;
  wgP().cd.wenxiang = S.t + 60;
  const ks = wgHerbsNear(12); gainProf('cai', 2);
  WG_GLOW = { m: mapId(), ks, until: performance.now() + 6000 };
  if (!ks.length) { UI.float(P.x, P.y, '沒有藥香', '#b8c870'); log('你停下來深吸幾口氣：附近聞不到藥草的味道。'); return UI.refresh(); }
  const near = ks.map(k => ({ x: k % MW, y: (k / MW) | 0 })).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  UI.float(P.x, P.y, '藥香', '#9be070');
  log(`你停下來深吸幾口氣：附近有 ${ks.length} 處藥草，最近的在${wgDir(P, near)}邊 ${mdist(near, P)} 步。`, 'good'); UI.refresh();
}
WK_FX.push((now, x0, y0, x1, y1) => {
  const G = WG_GLOW; if (!G || G.m !== mapId()) return;
  if (now > G.until) { WG_GLOW = null; return; }
  const a = Math.min(1, (G.until - now) / 1500) * (0.55 + 0.45 * Math.sin(now / 180));
  for (const k of G.ks) {
    const x = k % MW, y = (k / MW) | 0; if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy;
    vg.fillStyle = `rgba(150,240,110,${0.22 * a})`; vg.fillRect(sx - 1, sy - 1, 18, 18);
    vg.strokeStyle = `rgba(200,255,150,${0.9 * a})`; vg.lineWidth = 1; vg.strokeRect(sx - 0.5, sy - 0.5, 17, 17);
    R(vg, `rgba(240,255,200,${a})`, sx + 7, sy - 4, 2, 2);
  }
});

/* ================= 採集共用：採不傷根、晨露、嚐百草、瘴裡開的花、撿渣、見玄、地鳴、開脈、省力鎬法 ================= */
let WG_NODE = null, WG_GATHER = 0;   // 正在採的野外採集點（doGather）；gatherYield 進行中
{ const DG0 = doGather; doGather = function (k, go) {
  if (!go) return DG0(k, go);
  const was = WG_NODE; WG_NODE = k;
  try { return DG0(k, go); } finally { WG_NODE = was; }
}; }
// 晨露：清晨採藥，兩成品級高一檔
{ const GG0 = gatherGrade; gatherGrade = function (id, sk) {
  const q = GG0(id, sk);
  if (!WG_GATHER || sk !== 'cai' || !wgHas('cai_chenlu')) return q;
  const m = SHL_TIME.minOfDay(S.t); if (m < 300 || m >= 480 || !(wgRnd() < 0.2)) return q;
  const up = wgGradeUp(q); if (up !== q) WG_CHENLU = 1; return up;
}; }
let WG_CHENLU = 0;
{ const GY0 = gatherYield; gatherYield = function (d) {
  WG_GATHER = 1; WG_CHENLU = 0; let n;
  try { n = GY0(d); } finally { WG_GATHER = 0; }
  const herb = d.kind === 'herb', w = wgP(), k = WG_NODE, key = k !== null ? wgKey(k) : null, add = (m, why) => { addItem(d.item, m, 0, gatherGrade(d.item, herb ? 'cai' : 'kuang')); n += m; log(why, 'good'); };
  if (WG_CHENLU) log('（晨露：帶著露水採下來的，成色好一檔。）', 'good');
  if (herb) {
    if (key && w.root[key] === gday()) { delete w.root[key]; add(1, `採不傷根：去回留下的根又長了一株，多採到${ITEMS[d.item].n} ×1。`); }
    if (key && wgHas('cai_gen') && NODE_AT[k] && wgRnd() < 0.3) w.root[key] = gday() + 1;
    if (wgHas('cai_h2') && MAPS[mapId()].miasma && miasmaAt(P.x, P.y) && /fog/.test(wxHere())) add(1, `瘴裡開的花：起瘴的日子，瘴裡的藥長得特別好，多採到一株${ITEMS[d.item].n}。`);
    if (wgHas('cai_h1') && !w.taste[d.item] && typeof propNext === 'function' && propsHidden(d.item) > 0) {
      const p = propNext(d.item); w.taste[d.item] = 1;
      if (p && propLearn(d.item, p)) log(`嚐百草：你掐了一點${ITEMS[d.item].n}放在舌尖——有${CK.yao.props[p].name}的${CK.yao.propWord}。`, 'good');
    }
  } else if (d.kind === 'ore') {
    if (wgHas('kuang_zha') && wgRnd() < 0.2) add(1, `撿渣：順手撿起碎料，多得${ITEMS[d.item].n} ×1。`);
    if (wgHas('kuang_h1') && d.item !== 'ore_xs' && ITEMS.ore_xs && wgRnd() < 0.05) { addItem('ore_xs', 1); log('見玄：礦渣裡閃著一點紫光——帶出一塊玄石。', 'good'); }
    if (key && w.fell[key]) { delete w.fell[key]; add(1, `地鳴：塌下來的那一片鬆了，多挖到${ITEMS[d.item].n} ×1。`); }
    if (key && NODE_AT[k] && wgHas('kuang_kaimai')) { const next = (gday() + 1) * 1440 + 360; w.ore[key] = Math.round(S.t + (next - S.t) * 2 / 3); }
  }
  return n;
}; }
// 開脈：野外的礦點挖過之後，到了提早的時刻就把「今天挖過」拿掉（S.nodes 是這張圖的）
function wgOreRegrow() {
  const w = P.wg; if (!w || !w.ore || !S.nodes) return;
  const pre = mapId() + ':';
  for (const key in w.ore) {
    if (!key.startsWith(pre)) continue;
    const k = +key.slice(pre.length);
    if (S.nodes[k] !== gday()) { delete w.ore[key]; continue; }   // 已經天亮換日了
    if (S.t >= w.ore[key]) { delete S.nodes[k]; delete w.ore[key]; }
  }
}
{ const RA0 = regrowAt; regrowAt = function (k) {
  const w = P && P.wg, key = w && w.ore && w.ore[wgKey(k)];
  return key && NODE_AT[k] && nodePicked(k) ? key : RA0(k);
}; }
// 省力鎬法：挖礦疲累 −30%
{ const GF0 = gatherFat; gatherFat = function (kind) { return GF0(kind) * (kind === 'ore' && wgHas('kuang_shengli') ? 0.7 : 1); }; }
// 地鳴：挖礦的落石傷不到你、那一處記著「塌過」
{ const GM0 = gatherMishap; gatherMishap = function (area, kind) {
  const W = SHL_DATA.WILDS[AREA_ID[area]], A = W && W.ambush;
  if (kind !== 'ore' || !A || A.on !== 'ore' || A.enemy || !wgHas('kuang_h2')) return GM0(area, kind);
  if (!(wgRnd() < A.p)) return;
  if (WG_NODE !== null) wgP().fell[wgKey(WG_NODE)] = 1;
  UI.float(P.x, P.y, '地鳴', '#d8c08a'); log('腳底先是一陣悶響——你往旁邊一閃，頭頂的石塊嘩啦啦塌在剛才站的地方。（地鳴：塌鬆的那一片，下次多挖得一份）', 'good');
}; }
{ const TS0 = trapSpring; trapSpring = function (kind) {
  if (kind === 'rock' && wgHas('kuang_h2')) { UI.float(P.x, P.y, '地鳴', '#d8c08a'); log('腳底一陣悶響，你早一步閃開——頭頂的碎石塌在身後。（地鳴）', 'good'); return; }
  return TS0(kind);
}; }
// 瘴裡開的花：採藥那段時間瘴氣不累積
{ const MT0 = miasmaTick; miasmaTick = function (o) {
  if (!(S && P && wgHas('cai_h2') && (WG_NODE !== null || (ACT && ACT.label === '採集')))) return MT0(o);
  const z = mzSt(), p = z.p; MT0(o); if (!S.over) z.p = p;
}; }
// 毒蟲不侵：蛇咬一半躲得過
{ const SB0 = s3Bite; s3Bite = function (why) {
  if (wgHas('cai_bug') && wgRnd() < 0.5) { UI.float(P.x, P.y, '蛇縮回去了', '#9be070'); log('草裡竄出一條蛇，聞到你身上的藥味，又縮了回去。（毒蟲不侵）'); return; }
  return SB0(why);
}; }

/* ================= 挖礦：聽脈、探壁、省力鎬法的書掉落 ================= */
// 聽脈：12 格內還挖得到、還沒看過的礦（看過的照舊是礦色點）
function wgVeins() {
  if (!S || !P || !wgHas('kuang_tingmai')) return [];
  const out = [], id = mapId(), dn = !outdoors();
  for (let y = P.y - 12; y <= P.y + 12; y++) for (let x = P.x - 12; x <= P.x + 12; x++) {
    if (!inb(x, y) || Math.abs(x - P.x) + Math.abs(y - P.y) > 12) continue;
    const k = K(x, y), ore = (NODE_AT[k] && GN[NODE_AT[k].o].kind === 'ore') || OB[k] === O.VEIN_FE; if (!ore || !canGather(k)) continue;
    if (dn ? SEEN[k] : S.oreSeen && S.oreSeen[id + ':' + k]) continue;
    out.push([x, y]);
  }
  return out;
}
{ const MM0 = miniMarks; miniMarks = function () { return MM0().concat(wgVeins().map(([x, y]) => ['礦', x + .5, y + .5, null, WG_COL.vein])); }; }
let WG_MSIG = '';
{ const DM0 = drawMini; drawMini = function () {
  DM0(); if (!S || !P) return;
  const s = wgVeins().join(); if (s !== WG_MSIG) { WG_MSIG = s; drawMiniLab(); }
  // 標記、追到底：框（3×3 中空，跟一點的人分得開）
  const box = (x, y, c) => { mctx.fillStyle = '#0d141a'; mctx.fillRect(x - 2, y - 2, 5, 5); mctx.fillStyle = c; mctx.fillRect(x - 2, y - 2, 5, 1); mctx.fillRect(x - 2, y + 2, 5, 1); mctx.fillRect(x - 2, y - 1, 1, 3); mctx.fillRect(x + 2, y - 1, 1, 3); };
  const m = wgMarkOn(); if (m && m.m === mapId()) box(m.x, m.y, WG_COL.mark);
  const b = wgBloodOn(); if (b && b.m === mapId()) { const e = S.ents.find(o => o.id === b.id && !o.dead); if (e) box(e.x, e.y, WG_COL.blood); }
}; }

// 探壁：面前（或身邊）的岩壁、窯壁
const WG_WALL = () => new Set([O.WALL_H, O.WALL_S, O.WALL_T, O.WALL_R, O.ROCK, O.CLIFF, O.DWALL, O.JK_CLIFF, O.EV_WALL].filter(Boolean));
function wgSolid(x, y) {
  if (!inb(x, y)) return false; const k = K(x, y), o = OB[k];
  if ((o && WG_WALL().has(o)) || (NODE_AT[k] && NODE_AT[k].cliff)) return true;   // 赤岩上的礦脈就長在岩壁面上
  return !o && !passable(x, y) && !entAt(x, y) && GR[k] !== G.WATER && GR[k] !== G.DEEP && !outdoors();
}
function wgWallAt() {
  const f = P.face || [P.fx || 1, 0], c = [[P.x + f[0], P.y + f[1]]].concat(DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]));
  return c.find(([x, y]) => wgSolid(x, y)) || null;
}
const WG_ORE_N = { fe: '鐵', cu: '銅', xs: '玄石' };
function wgKnock(go) {
  const w = wgWallAt(); if (!w) return log('面前沒有岩壁可敲。');
  if (!go) return actRing(10, '敲岩壁', () => wgKnock(1));
  if (!passTime(10, {})) return;
  gainProf('kuang', 2);
  const at = { x: w[0], y: w[1] }, found = {}, id = mapId(), dn = !outdoors();
  for (let y = at.y - 6; y <= at.y + 6; y++) for (let x = at.x - 6; x <= at.x + 6; x++) {
    if (!inb(x, y) || mdist({ x, y }, at) > 6) continue; const k = K(x, y);
    const key = (NODE_AT[k] && GN[NODE_AT[k].o].kind === 'ore' && ORE_KEY()[NODE_AT[k].o]) || (OB[k] === O.VEIN_FE ? 'fe' : ''); if (!key || !canGather(k)) continue;
    found[key] = (found[key] || 0) + 1;
    if (dn) { SEEN[k] = 1; if (typeof miniPaint === 'function') miniPaint(k); } else (S.oreSeen || (S.oreSeen = {}))[id + ':' + k] = 1;
  }
  let hollow = null;
  const x = typeof devCtx === 'function' && !outdoors() ? devCtx() : null;
  if (x) for (const rm of evRooms(x.F)) {
    if (rm.d.id !== 'wall' || x.rs(rm).ev) continue; const k = roomK(rm), e = { x: k % MW, y: (k / MW) | 0 };
    if (mdist(e, at) <= 6) { hollow = rm.d.mon ? '牆後是空的，裡面還有東西在動' : '牆後是空的，像是一間小室'; break; }
  }
  const ores = Object.keys(found).map(k => `${WG_ORE_N[k]}${found[k] > 1 ? ' ' + found[k] + ' 處' : ''}`);
  const word = ores.length ? ores.map(t => t.split(' ')[0]).join('・') : hollow ? '空' : '實';
  UI.float(at.x, at.y, word, ores.length ? '#e8d27a' : hollow ? '#fff4c8' : '#a0a0a8');
  log(`你用指節敲了一圈${dn ? '窯壁' : '岩壁'}，貼耳聽回聲：${[ores.length ? '附近有' + ores.join('、') + '的礦（記上小地圖了）' : '', hollow || ''].filter(Boolean).join('；') || '聲音悶實，6 格內沒有礦，後面也不是空的'}。`, ores.length || hollow ? 'good' : '');
  if (typeof drawMini === 'function') drawMini();
  UI.refresh();
}
// 《礦脈圖說》：亂葬古窯的寶箱一成機會（書的物品由 WC 照 bk 生出 bk_kuang_shengli；還沒有就不放）
{ const DI0 = dunInit; dunInit = function (f) {
  DI0(f);
  if (!ITEMS.bk_kuang_shengli || typeof dunLayout !== 'function') return;
  for (const rm of dunLayout(f).rooms) { if (rm.k !== 'chest') continue; const c = S.cont[chestK(rm)]; if (c && !c.items.some(i => i.id === 'bk_kuang_shengli') && wgRnd() < 0.1) c.items.push({ id: 'bk_kuang_shengli', n: 1 }); }
}; }

/* ================= 追蹤 ================= */
// 看糞：獸跡的說明與辨痕那一句寫出是哪種獸
const wgLairAt = (x, y) => LAIRS.findIndex(l => l.tr && l.tr[0] === x && l.tr[1] === y);
function wgFenWord(i) {
  const l = LAIRS[i]; if (!l || !FOE[l.m]) return '';
  const n = S.ents.filter(e => !e.dead && e.lair === i).length;
  return `${FOE[l.m].name}的糞和爪印${n > 1 ? `，不只一頭（約 ${n} 頭）` : n ? '，一頭' : '，是舊的'}`;
}
{ const OH0 = objHint; objHint = function (k) {
  const h = OH0(k); if (!h || OB[k] !== O.TRACK || !wgHas('zong_fen')) return h;
  const i = wgLairAt(k % MW, (k / MW) | 0); if (i < 0) return h;
  return Object.assign({}, h, { st: [wgFenWord(i), h.st].filter(Boolean).join('・') });
}; }
{ const TR0 = trackRead; trackRead = function (i) {
  const t = TR0(i); return wgHas('zong_fen') && LAIRS[i] ? `\n（看糞：${wgFenWord(i)}。）` + t : t;
}; }

// 下風：有風、人在獸的下風，看見你的距離 −2
function wgDownwind(e) {
  if (typeof wxWind !== 'function') return false;
  const w = wxWind(), V = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[w.dir] || [0, 0];
  return w.level > 0 && (P.x - e.x) * -V[0] + (P.y - e.y) * -V[1] > 0;
}
{ const NO0 = notices; notices = function (e) {
  if (!wgHas('zong_xiafeng') || !wgBeast(e) || !playerOut() || !wgDownwind(e)) return NO0(e);
  const d = mdist(e, P); return d <= HEAR || (d <= seeRange() - 2 && los(e.x, e.y, P.x, P.y));
}; }

// 標記
const wgMarkOn = () => { const m = P && P.wg && P.wg.mark; return m && m.until > S.t ? m : null; };
function wgMarkPick() {
  const r = seeRange() + 4;
  return S.ents.filter(e => !e.dead && !e.follow && e !== P && (e.k === 'mon' || e.k === 'npc') && mdist(e, P) <= r && los(P.x, P.y, e.x, e.y)).sort((a, b) => (a.k === 'mon' ? 0 : 1) - (b.k === 'mon' ? 0 : 1) || mdist(a, P) - mdist(b, P))[0] || null;
}
function wgMarkSet(e) {
  const w = wgP(), was = w.mark && w.mark.id !== e.id && w.mark.until > S.t ? w.mark.n : '';
  w.mark = { id: e.id, m: mapId(), x: e.x, y: e.y, until: S.t + 1440, n: eName(e) };
  UI.float(e.x, e.y, '盯住', WG_COL.mark);
  log(`你盯住了${eName(e)}${was ? `（不再盯著${was}）` : ''}：一天內牠跑了也找得到，小地圖上青色框。`, 'good');
  gainProf('zong', 1);
}
function wgMarkRun(ctx) {
  if (ctx.fight) return wgMarkSet(ctx.tgt);
  const e = wgMarkPick(); if (!e) return log('看得到的地方沒有能盯的獸或人。');
  if (e.x !== P.x || e.y !== P.y) { const dx = Math.sign(e.x - P.x); if (dx) P.fx = dx; }
  wgMarkSet(e); passTime(2, {}); UI.refresh();
}
// 命中、會心：標記 +10% 命中；認獸 +10% 會心
function wgStrikeMods(e) {
  const m = wgMarkOn();
  return { hit: m && e && e.id === m.id && m.m === mapId() ? 0.1 : 0, crit: e && e.k === 'mon' && wgHas('bo_renshou') && wgP().bo[e.mon] ? 0.1 : 0 };
}
{ const ST0 = strike; strike = function (e, o) {
  const x = wgStrikeMods(e);
  return ST0(e, x.hit || x.crit ? Object.assign({}, o, { hit: (o.hit || 0) + x.hit, crit: (o.crit || 0) + x.crit }) : o);
}; }

// 追到底：被你打傷又甩開你的獵物留血跡
const wgBloodOn = () => { const b = P && P.wg && P.wg.blood; return b && b.until > S.t ? b : null; };
{ const MT0 = monTurn; monTurn = function (e) {
  const ret0 = e.ret, hp0 = e.hp, x0 = e.x, y0 = e.y;
  const r = MT0(e);
  if (e.k !== 'mon' || e.dun) return r;
  const b = wgBloodOn();
  if (!ret0 && e.ret && !e.dead && hp0 < e.mhp && wgBeast(e) && wgHas('zong_zhuidi')) {   // 剛甩開：開始滴血
    wgP().blood = { id: e.id, m: mapId(), pts: [[x0, y0]], until: S.t + 1440, hp: hp0 };
    log(`${eName(e)}帶著傷跑了，一路滴著血——跟著血跡追得到牠。（小地圖暗紅框）`, 'good');
  } else if (b && b.id === e.id && b.m === mapId()) {
    if (e.dead) P.wg.blood = null;
    else {
      if (e.x !== x0 || e.y !== y0) { b.pts.push([e.x, e.y]); if (b.pts.length > 120) b.pts.shift(); }
      if (ret0 && !e.ret && e.hp > b.hp) { e.hp = b.hp; e._hp = e.hp; }   // 回到窩也養不好
      if (!e.aw) b.hp = Math.min(b.hp, e.hp);
    }
  }
  wgLure(e);
  return r;
}; }
WK_FX.push((now, x0, y0, x1, y1) => {
  const b = wgBloodOn(); if (!b || b.m !== mapId()) return;
  b.pts.forEach(([x, y], i) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return;
    const sx = x * 16 - camx, sy = y * 16 - camy, j = (x * 7 + y * 13 + i) % 5;
    R(vg, 'rgba(110,10,16,.8)', sx + 4 + j, sy + 9, 2, 2); R(vg, 'rgba(150,20,24,.75)', sx + 10 - j, sy + 5 + (j & 1), 1, 1); R(vg, 'rgba(150,20,24,.7)', sx + 7, sy + 12 - j, 1, 1);
  });
});

// 設套：野獸從張開的捕獸夾旁邊走過，多 25% 踩進去（每頭每個夾子擲一次）
function wgLure(e) {
  if (e.dead || e.aw || e.trapW > 0 || !wgBeast(e) || !wgHas('zong_shetao') || !outdoors() || !S.traps || !S.traps.length) return;
  const t = S.traps.find(t => !t.k && !t.shut && t.m === mapId() && Math.abs(t.x - e.x) + Math.abs(t.y - e.y) === 1); if (!t) return;
  const tk = t.x + ',' + t.y, tried = e._wgLure || (e._wgLure = []); if (tried.includes(tk)) return; tried.push(tk);
  if (!(wgRnd() < 0.25) || entAt(t.x, t.y) || !passMon(t.x, t.y) || (P.x === t.x && P.y === t.y)) return;
  e.x = t.x; e.y = t.y; trapStep(e);
}
// 留陷：收的時候 25% 多一份
{ const SU0 = ODEF[O.WK_SNARE].use; ODEF[O.WK_SNARE].use = function (x, y, k, go) {
  const m0 = countItem('meat'), r = SU0(x, y, k, go);
  if (go && countItem('meat') > m0 && wgHas('zong_shetao') && wgRnd() < 0.25) { addItem('meat', 1); addItem('hide', 1); log('設套：夾子旁的活套也套住了一隻，多得生肉 ×1、獸皮 ×1。', 'good'); UI.refresh(); }
  return r;
}; }

// 聞風、山君的腳印、標記、追到底：小地圖
{ const MM0 = miniMon; miniMon = function (e) {
  const r = MM0(e);
  const m = wgMarkOn(); if (m && m.id === e.id) return [WG_COL.mark, 3];
  const b = wgBloodOn(); if (b && b.id === e.id) return [WG_COL.blood, 3];
  if (wgHas('zong_h2') && wgBossBeast(e) && mdist(e, P) <= 24) return [WG_COL.king, 3];
  if (r) return r;
  return wgHas('zong_h1') && wgBeast(e) && mdist(e, P) <= 12 ? [WG_COL.beast, 2] : null;
}; }
// 每一步：標記跟著目標走、死了就放下；山君的腳印進地盤前說一句；開脈到時候長回來；山君那回請過追蹤人
function wgTick() {
  if (!S || !P || S.over || !P.wg) return;
  const w = P.wg, m = w.mark;
  if (m && m.m === mapId()) {
    const e = S.ents.find(o => o.id === m.id);
    if (e && !e.dead) { m.x = e.x; m.y = e.y; } else if (e && e.dead && m.until > S.t) { log(`你盯著的${m.n}倒下了。`); w.mark = null; }
  }
  if (m && m.until <= S.t) w.mark = null;
  if (wgHas('zong_h2') && outdoors()) for (const e of S.ents) {
    if (e.dead || !wgBossBeast(e) || w.king[e.id] === day() || mdist(e, P) > 24) continue;
    w.king[e.id] = day();
    log(`山君的腳印：地上的爪印你一眼就認得——前面是${FOE[e.mon].name}的地盤，牠在${wgDir(P, e)}邊約 ${mdist(e, P)} 步。`, 'good');
    UI.float(P.x, P.y, '有大東西', WG_COL.king);
  }
  wgOreRegrow();
  if (typeof kngEv === 'function') { const ev = kngEv(); if (ev && ev.d && ev.d.hired) w.hired = 1; }
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); wgP(); wgTick(); }; }

/* ================= 剝皮 ================= */
// 下刀準 −10%、庖丁 −50%
{ const SM0 = skinMins; skinMins = function (e) {
  const m = SM0(e) * (wgHas('bo_zhun') ? 0.9 : 1) * (wgHas('bo_h1') ? 0.5 : 1);
  return Math.max(2, Math.round(m / 2) * 2);
}; }
// 下刀準：用刀劍斧也不割壞（當作帶了獵刀那樣下刀，時間照原本的刀算）、手生不剝壞；記下剝過的獸種與頭數（認獸、請教）
{ const SD0 = skinDone; skinDone = function (e) {
  const zhun = wgHas('bo_zhun'), B0 = bladeOf, b0 = BOSKIN.botch[0];
  if (zhun) { if (B0() === 1) bladeOf = () => 0; BOSKIN.botch[0] = -1; }
  try { SD0(e); } finally { bladeOf = B0; BOSKIN.botch[0] = b0; }
  const w = wgP(); w.skinN++; if (e && e.mon) w.bo[e.mon] = 1;
}; }
// 放血：屍首上的肉多放一天才壞
{ const RS0 = rotStage; rotStage = function (e) {
  if (!wgHas('bo_fangxue') || !e || e.deadT === undefined) return RS0(e);
  const d = e.deadT; e.deadT = d + 1440; try { return RS0(e); } finally { e.deadT = d; }
}; }
// 取筋角、庖丁、祭刀：剝皮的產物
{ const BL0 = beastLoot; beastLoot = function (E, add, o) {
  o = Object.assign({}, o); const got = {}, add2 = (id, n, q) => { if (n) got[id] = 1; return add(id, n, q); };
  if (wgHas('bo_h1') && (E.rare || E.meat[1] >= 2)) { const mt0 = o.mt; o.mt = (mt) => { mt = mt0 ? mt0(mt + 1) : mt + 1; return mt; }; }
  const r = BL0(E, add2, o);
  const hide = got.hide || got.hide_fine;
  if (hide && wgHas('bo_jin')) for (const d of SHL_CRAFT_DATA.SKIN_DROPS.concat(SHL_CRAFT_DATA.FORGE_SKIN)) if (!got[d.item] && wgRnd() < 0.3 / (1 - d.p)) add2(d.item, 1, gatherGrade(d.item, 'cai'));
  if (wgHas('bo_h2') && !got.beast_core && !E.rare && wgRnd() < 0.1 / 0.85) add2('beast_core', 1);
  return r || !!Object.keys(got).length;
}; }
{ const BS0 = bloodScent; bloodScent = function (c) { if (c && FOE[c.mon] && FOE[c.mon].rare && wgHas('bo_h2')) return; return BS0(c); }; }

/* ================= 採藥：聞香的「他缺的藥」 ================= */
// 老藥農這陣子缺的藥：每七天換一樣
const WG_LACK = ['shuang_ling', 'gu_rong', 'mafei', 'che_qian'];
const wgLack = () => WG_LACK[Math.floor(day() / 7) % WG_LACK.length];
