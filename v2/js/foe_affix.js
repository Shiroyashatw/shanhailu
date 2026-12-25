'use strict';
/* V2-9P 怪的詞綴與菁英（說明 docs/specs/batch48/b48_9P.md）。畫在 art_foe_affix.js。
 * 一、YP_AF：三十五條，五類（ti 體魄、yuan 元素、fa 打法、qu 各區、po 破綻）。一條＝名字前加字；兩條＝菁英；三條＝霸主（一張圖同時一隻）。
 * 二、記號 lit：照牠自己出了幾手（e.ypS.c）輪流亮，看到亮的那一手才會發動。你出手與牠出手都照「畫面上現在亮不亮」算。
 * 三、數字型的（傷害、速度、名字）用 ypOver：牠出手那一下把 FOE[代號] 暫時換成牠自己的一份，做完換回來；別的檔讀 FOE 的地方都不用改。
 * 四、只在幾個「生怪」的地方擲（窩、營地與獸穴、懸賞、地城、獸王），其他一律沒有：孩子、鎮民、寵物、坐騎、夥伴、獵物、守著東西沒惹不打人的、劇情裡的怪都碰不到。
 * 存檔：e.yp＝[代號…]（舊存檔的怪沒有＝普通）；e.ypS＝打鬥中的狀態（回窩就清）；S.yp＝{ s 見過, k 打倒幾次, tip 菁英的提示說過了 }；懸賞 b.yp＝那張單擲到的。 */
const YP = {
  P: [.08, .14, .18, .23, .28], P2: [.22, .28, .34, .4, .46], P3: .22,   // 圈 0 灰窯原、1 西山其他、2–4 第一到第三圈：有詞綴、再一條、第三條的機會
  FAR: .5, ROAD: 12, X: 1.25, CAP: .55,                                    // 離鎮離路遠最多 ×1.5；夜、霧、壞天氣、大事件各 ×1.25；封頂
  CALM: 3, NEW: 10, LV: 30,                                                 // 頭 3 天西山沒有；第 10 天以前、或最好的兵器熟練不到 30：灰窯原最多一條
  DUN: [.05, .07],                                                          // 地城小怪：底＋每層
  HP: [0, 1, 1.12, 1.4], LIT: .4, HALF: .5, REGEN: .05, INK: 8, BLOW: 3
};
// n 名、c 類、d 一行效果、h 怎麼對付、g 不能一起出現的組、hp 血、dm 傷害、sp 速度、ar 護甲、r 哪一區、w 份量、mv 要跑得動、act 亮著時提示列說的
const YP_AF = {
  hou: { n: '厚皮', c: 'ti', g: ['hp'], hp: 1.15, d: '皮厚，挨打少痛一點', h: '讓牠流血、中毒' },
  li: { n: '蠻力', c: 'ti', g: ['dm'], dm: 1.3, d: '打得比同類痛', h: '防禦著打，別硬挨' },
  kuai: { n: '飛腿', c: 'ti', g: ['sp'], sp: 1.25, mv: 1, d: '出手比同類快', h: '打到失衡，斷牠的手' },
  da: { n: '大塊頭', c: 'ti', g: ['hp'], hp: 1.35, sp: .95, d: '個頭大，血也多', h: '用重招，別拖太久' },
  hui: { n: '長氣', c: 'ti', d: '邊打邊回血', h: '讓牠流血、中毒就停' },
  huo: { n: '帶火', c: 'yuan', el: 'fire', wk: ['water', 'ice'], g: ['el'], core: 'fire', d: '打中會灼燒，不怕火', h: '用水、冰打牠' },
  bing: { n: '帶冰', c: 'yuan', el: 'ice', wk: ['fire'], g: ['el'], core: 'ice', dm: 1.1, d: '打中會發冷，不怕冰', h: '用火打牠' },
  lei: { n: '帶雷', c: 'yuan', el: 'thunder', wk: ['ice'], g: ['el'], core: 'thunder', d: '亮時打中會發麻', h: '用冰打，身上別弄濕', act: '下一手會麻：防禦或走開' },
  shui: { n: '帶水', c: 'yuan', el: 'water', wk: ['thunder'], g: ['el'], core: 'water', dm: 1.15, d: '打中會淋濕，力氣大', h: '用雷打，濕的更怕雷' },
  lian: { n: '連擊', c: 'fa', d: '每三手有一手打兩下', h: '記號亮了就防禦', act: '下一手打兩下：防禦' },
  fan: { n: '豎刺', c: 'fa', g: ['ph'], d: '刺豎起時，近打扎手', h: '刺收了再打，或用弓', act: '刺豎著：先別貼身打' },
  dang: { n: '架勢', c: 'fa', g: ['sh'], d: '第一下只吃兩成', h: '先用普攻敲掉架勢', act: '擺著架勢：先用普攻敲掉' },
  kuang: { n: '發狠', c: 'fa', g: ['dm'], d: '血剩四成，打得更痛', h: '留一招大的收尾', act: '牠發狠了：快收尾或防禦' },
  xi: { n: '吸氣', c: 'fa', d: '打中你就回血', h: '防禦擋住就吸不到' },
  hu: { n: '呼伴', c: 'fa', d: '血剩六成會叫同伴', h: '仰頭時打到失衡', act: '牠仰頭要叫同伴：打到失衡' },
  tui: { n: '退吐', c: 'fa', g: ['mk'], mv: 1, d: '退開吐東西砸你', h: '離開亮的格子', act: '離開亮的格子' },
  zha: { n: '脹氣', c: 'fa', d: '倒下後會脹破一次', h: '倒下就退開兩格' },
  hua: { n: '滑溜', c: 'fa', g: ['ph'], d: '亮時會滑開你那一下', h: '亮時先防禦、調息', act: '這一下打不中：先防禦' },
  shuangyi: { n: '霜衣', c: 'qu', r: 'bs', g: ['ph', 'el'], core: 'ice', d: '霜亮時碰到會發冷', h: '霜退了打，或用火', act: '霜亮著：碰到會發冷' },
  luoshuang: { n: '落霜', c: 'qu', r: 'bs', g: ['mk', 'el'], core: 'ice', d: '叫寒霜落在你腳下', h: '離開亮的格子', act: '離開亮的格子' },
  zhu: { n: '竹身', c: 'qu', r: 'ds', g: ['hp'], hp: 1.15, d: '重招打牠只吃一半', h: '用普攻，一下一下打' },
  yinlei: { n: '引雷', c: 'qu', r: 'ds', g: ['mk', 'el'], core: 'thunder', d: '把雷引到你腳下', h: '離開亮的格子', act: '離開亮的格子' },
  dihuo: { n: '地火', c: 'qu', r: 'nb', g: ['mk', 'el'], core: 'fire', d: '地火從你腳下冒', h: '離開亮的格子', act: '離開亮的格子' },
  rong: { n: '熔殼', c: 'qu', r: 'nb', g: ['el', 'hp'], hp: 1.1, d: '一身硬殼，很難打穿', h: '水、冰一碰就裂', act: '殼還硬：用水、冰敲裂' },
  zhang: { n: '吐瘴', c: 'qu', r: 'nn', d: '貼著牠三手就中毒', h: '打兩下，退開一格', act: '瘴氣濃了：退開一格' },
  tuipi: { n: '蛻皮', c: 'qu', r: 'nn', d: '血剩一半會蛻皮回血', h: '快到一半時出重招', act: '牠快蛻皮了：出重招' },
  feng: { n: '乘風', c: 'qu', r: 'kl', g: ['mk'], mv: 1, d: '退開再乘風衝過來', h: '站到旁邊，別在線上', act: '離開亮的那一排' },
  yu: { n: '玉光', c: 'qu', r: 'kl', g: ['ph'], d: '玉光亮時只吃一半', h: '光亮先守，暗了再打', act: '玉光亮著：先防禦' },
  chao: { n: '漲潮', c: 'qu', r: 'hw', g: ['ph', 'dm'], d: '亮時打得痛，暗時怕打', h: '亮時防禦，暗時猛打', act: '漲潮了：先防禦' },
  mo: { n: '噴墨', c: 'qu', r: 'hw', d: '打中你就看不清楚', h: '防禦擋住就噴不到' },
  yao: { n: '陶殼', c: 'qu', r: 'xs', g: ['sh'], d: '有層殼，頭三下吃一半', h: '用重招，敲得快一倍', act: '殼還在：用重招敲' },
  wu: { n: '借霧', c: 'qu', r: 'xs', d: '夜裡、霧裡不好打中', h: '提燈，或白天再打', act: '夜色幫牠：點燈打得準' },
  cui: { n: '拚命', c: 'po', g: ['dm'], dm: 1.6, d: '打得很痛，也很怕打', h: '先下手，快快打倒' },
  zhong: { n: '笨重', c: 'po', g: ['dm', 'sp'], dm: 1.55, sp: .75, d: '打得重，出手很慢', h: '打兩下，防禦一下' },
  cai: { n: '揣寶', c: 'po', g: ['hp'], hp: 1.3, d: '血多三成，揣著銀兩', h: '打倒牠，銀兩歸你' }
};
const YP_W = { ti: .8, yuan: .8, fa: 1, qu: 2.4, po: .7 }, YP_CLS = { ti: '體魄', yuan: '元素', fa: '打法', qu: '各地', po: '破綻' };
const YP_RANK = ['', '', '菁英', '霸主'], YP_COL = ['#efe6cf', '#9fe0c8', '#c8a8ff', '#ffb84a'];
// 霸主的輕重照圖調（模擬量的，目標約平常的 3 倍難）：第三圈的護甲吃得掉、太輕；最外圈的毒與連打吃不掉、太重。血與傷害各乘開根號；沒列的照 1
const YP_K3 = { fuzhao: .94, guandao: .8, xibei: 1.08, zhangze: 1.08, qingqiu: .92, miaoqun: .95, danhu: 1.05, heishui: .9, yanzhou: 1.28, fusang: 1.8, ganyuan: 1.55, zhenbei: 1.45, qigong: 1.35, zhaoyao: .7, sanshen: .85, hanyuan: .95, zhennan: .68 };
const ypK3 = () => Math.sqrt(YP_K3[ypMapOut(mapId())] || 1);
// 三條時這幾條最多一條：單條就很重，疊起來打不完
const YP_BIG = ['hou', 'tui', 'hu', 'yao', 'rong', 'tuipi', 'zhang'];
// 第二圈以內本來就硬的（同圈裝備打一隻掉三成以上，三條時多半會輸）：最多兩條，不當霸主
const YP_HARD = ['kl_tulou', 'kl_qinyuan', 'kl_chimera', 'dh_zhuhuai'], ypHard = (m) => ypRing(mapId()) < 3 && YP_HARD.includes((FOE[m] || {}).base || m);
const YP_REGN = { xs: '西山', bs: '北山', ds: '東山', nb: '炎州一帶', nn: '南山南', kl: '崑崙', hw: '海內海外' };
// 首領：固定的，不擲；名字不加字
const YP_BOSS = {
  corpse_king: ['yao'], shaman: ['zhang'], tomblord: ['dang'], rooster: ['hua'], xiao: ['lian'], bk_king: ['feng'], qq3_chief: ['lian'], hyn_lord: ['shuangyi'], bs3_lord: ['feng'], wg3_lord: ['mo'], gc_thing: ['tuipi'],
  bsx_dongjiang: ['shuangyi', 'dang'], bsx_zishen: ['hua'], nsa_tzlord: ['xi'], nsa_huodou: ['rong'], nsb_turtle: ['chao'], nsb_turtle_t: ['chao'], dsx_wuming: ['yinlei'], dsx_ni: ['mo'], klx_kaiming: ['yu'], klx_luwu: ['dang'], klx_chiwang: ['feng'], hwx_first: ['lian']
};
const YP_OUT2 = { zhangze: 2, danhu: 2, qingqiu: 2, kunlun: 2, heishui: 2, miaoqun: 2, zhennan: 4, zhaoyao: 4, zhendong: 4, sanshen: 4, sanwei: 4, hanyuan: 4 };
for (const k in YP_AF) YP_AF[k].k = k;

/* ---------- 這是誰、在哪 ---------- */
const ypHas = (e, k) => !!(e && e.yp && e.yp.includes(k));
const ypBase = (e) => { const F = FOE[e.mon]; return F.ypB || F; };
const ypMapOut = (m) => { if (MAPS[m] && MAPS[m].out) return m; for (const k in TP_DUN) if (TP_DUN[k].maps.includes(m)) return TP_DUN[k].map; return m; };   // 地城算洞口那張圖的區
function ypReg(m) {
  m = ypMapOut(m); if (m === 'zhaoyao' || m === 'zhennan') return 'nn';
  return { beishan: 'bs', dongshan: 'ds', nanshan: 'nb', kunlun: 'kl', haine: 'hw', haiwai: 'hw' }[regionOf(m)] || 'xs';
}
const ypRing = (m) => { m = ypMapOut(m); return m === 'wild' ? 0 : YP_OUT2[m] || (regionOf(m) === 'xishan' ? 1 : 3); };
const ypIsBoss = (e) => !!(e.boss || ypBase(e).boss);
const ypLeader = (e) => ypIsBoss(e) || (e.bt && !e.btf);
// 名字：game.js eName 問這裡。首領、懸賞對象照本名
function ypName(e) {
  const n = ypBase(e).name; if (ypLeader(e)) return n;
  return (e.yp.length > 1 ? YP_RANK[e.yp.length] : YP_AF[e.yp[0]].n) + '・' + n.replace(/^精・/, '');
}
// 名牌第二行（see.js tagText）：兩條以上、首領、懸賞對象把詞綴列出來
const ypSub = (e) => (e.yp.length > 1 || ypLeader(e) ? e.yp.map(k => YP_AF[k].n).join(' ') : '');
// 可不可以有詞綴
const ypOk = (e) => !!e && e.k === 'mon' && !e.dead && !e.yp && !e.follow && !e.zq && !e.wjk && !!FOE[e.mon] && !FOE[e.mon].prey && e.pitB === undefined && !e.pitMe;
// 弱的時候（YP.NEW、YP.LV）
const ypNew = () => day() <= YP.NEW || Math.max(...['dao', 'qiang', 'fu', 'gong', 'quan'].map(k => (P.prof[k] || {}).lv || 0)) < YP.LV;

/* ---------- 擲 ---------- */
// num：已經有血與傷害倍率的（地城精怪、懸賞、首領）不再擲體魄與揣寶、笨重這些純數字的
function ypFits(e, k, have, num) {
  const A = YP_AF[k], B = FOE[e.mon], F = EL_FOE[e.mon] || EL_FOE[B.base];
  if (have.includes(k) || (A.r && A.r !== ypReg(mapId())) || (num && (A.hp || A.dm || A.sp))) return false;
  if (A.mv && B.spd < 8) return false;
  if (A.g && have.some(h => (YP_AF[h].g || []).some(g => A.g.includes(g)))) return false;
  if (A.el && F && (F.atk || F.weak.includes(A.el) || F.immune.includes(A.el) || A.wk.some(w => F.immune.includes(w)))) return false;
  return !(k === 'rong' && F && (F.immune.includes('water') || F.immune.includes('ice')));
}
// 兩條以上的至少一條是打法或當地的：菁英要讓人換打法，不是只有數字
function ypRoll(e, n, num) {
  const L = []; if (n > 2 && ypHard(e.mon)) n = 2;
  for (let i = 0; i < n; i++) {
    const c = Object.keys(YP_AF).filter(k => ypFits(e, k, L, num) && !(n > 2 && YP_BIG.includes(k) && L.some(h => YP_BIG.includes(h))) && !(n > 1 && !i && !['fa', 'qu'].includes(YP_AF[k].c))); if (!c.length) break;
    const w = c.map(k => YP_W[YP_AF[k].c]); let r = rnd() * w.reduce((a, b) => a + b, 0), j = 0; while (j < c.length - 1 && (r -= w[j]) > 0) j++; L.push(c[j]);
  }
  return L;
}
function ypSet(e, L, plain) {
  if (!L || !L.length) return e;
  e.yp = L.slice(0, 3); let m = plain ? 1 : YP.HP[e.yp.length] * (e.yp.length > 2 ? ypK3() : 1); for (const k of e.yp) m *= YP_AF[k].hp || 1;
  e.hp = e.mhp = Math.round(e.mhp * m); if (e._hp !== undefined) e._hp = e.hp; return e;
}
const ypKing = () => S.ents.some(o => !o.dead && o.yp && o.yp.length > 2 && !ypLeader(o));
// 野外這一格有詞綴的機會
function ypP(x, y) {
  const m = mapId(), ring = ypRing(m); if (ring < 2 && day() <= YP.CALM) return 0;
  let road = YP.ROAD; for (let r = 0; r < road; r++) for (let i = -r; i <= r; i++) for (const [a, b] of [[x + i, y - r], [x + i, y + r], [x - r, y + i], [x + r, y + i]]) if (inb(a, b) && ROAD[K(a, b)]) road = r;
  let p = YP.P[ring] * (1 + YP.FAR * (Math.min(btTownD(m, x, y), 40) / 40 + road / YP.ROAD) / 2);
  const w = String(wxHere());
  for (const on of [nightOut(), /fog/.test(w), /rain|downpour|blizzard|storm/.test(w), !!evtNow()]) if (on) p *= YP.X;
  return Math.min(YP.CAP, p);
}
function ypWild(e) {
  if (!ypOk(e)) return; if (YP_BOSS[e.mon]) return ypSet(e, YP_BOSS[e.mon], 1);
  if (rnd() >= ypP(e.x, e.y)) return;
  const ring = ypRing(mapId()); let n = 1;
  if (!(ring === 0 && ypNew()) && rnd() < YP.P2[ring]) n = ring && rnd() < YP.P3 && !ypKing() ? 3 : 2;
  ypSet(e, ypRoll(e, n));
}
// 做完 f 之後新多出來的怪
function ypFresh(f, g) { const old = new Set(S.ents), r = f(); for (const e of S.ents) if (!old.has(e)) g(e); return r; }

/* ---------- 生怪的地方，各包一層 ---------- */
{ const F0 = lairFill; lairFill = function () { return ypFresh(() => F0.apply(this, arguments), ypWild); }; }
{ const F0 = dyPopulate; dyPopulate = function (s) {   // 營地、獸穴：頭一個是頭目，至少一條；灰窯原弱的時候不給第二條
  let i = 0; return ypFresh(() => F0.apply(this, arguments), e => { if (e.site !== s.id || !ypOk(e)) return; if (i++) return ypWild(e); if (ypRing(mapId()) < 2 && day() <= YP.CALM) return; ypSet(e, ypRoll(e, ypRing(mapId()) === 0 && ypNew() ? 1 : 2)); });
}; }
// 首領叫出來的地方很多（山君、祭壇、地城中途才現身的），一律在這裡掛
{ const F0 = spawnFoe; spawnFoe = function () { const e = F0.apply(this, arguments); return YP_BOSS[e.mon] && ypOk(e) ? ypSet(e, YP_BOSS[e.mon], 1) : e; }; }
// 地城：精怪原本血 ×1.5、傷害 ×1.2；有詞綴的血退回一倍（厚度由詞綴給），傷害照舊。精怪兩條（第三層起、一層一隻三條），小怪越深越多，首領照表
function ypDun(f) {
  let big = 0;
  for (const e of S.ents) {
    if (!ypOk(e) || !(e.dun || ypBase(e).boss)) continue;
    if (YP_BOSS[e.mon]) ypSet(e, YP_BOSS[e.mon], 1);
    else if (ypIsBoss(e)) continue;
    else if (e.elite) { if (/_e(_d)?$/.test(e.mon)) e.hp = e.mhp = Math.round(e.mhp / SHL_DATA.DUN_ELITE.hp); ypSet(e, ypRoll(e, f > 2 && !big++ ? 3 : 2, true), 1); }
    else if (rnd() < YP.DUN[0] + YP.DUN[1] * f) ypSet(e, ypRoll(e, 1));
  }
}
for (const id in MAPS) if (!MAPS[id].out && MAPS[id].init && !/^yzh/.test(id)) { const I0 = MAPS[id].init, D = Object.values(TP_DUN).find(d => d.maps.includes(id)), f = D ? D.maps.indexOf(id) + 1 : 1; MAPS[id].init = function () { const r = I0.apply(this, arguments); ypDun(f); return r; }; }
// 懸賞：貼榜時就擲好（硬單三條、其餘兩條；開局頭幾天的西山一條），每條加賞；到了當地照單子給
{ const N0 = btNew; btNew = function (r) {
  const b = N0.apply(this, arguments); if (!b || b.yp) return b;
  const m0 = S.map; S.map = b.m; try { b.yp = ypRoll({ mon: b.foe }, r === 'xs' && ypNew() ? 1 : b.hard ? 3 : 2, true); } finally { S.map = m0; }
  b.reward = Math.round(b.reward * (1 + .12 * b.yp.length) / 5) * 5; return b;
}; }
{ const S0 = btSpawn; btSpawn = function (b) { return ypFresh(() => S0.apply(this, arguments), e => { if (b.yp && e.bt === b.id && !e.btf) ypSet(e, b.yp.filter(k => YP_AF[k]), 1); }); }; }
{ const R0 = btRow; btRow = function (b) {
  const r = R0.apply(this, arguments); if (b.yp && b.yp.length) r.cells.splice(1, 0, { img: ypIconURL(b.yp[0]), n: '本事', t: b.yp.map(k => YP_AF[k].n).join('、'), tip: b.yp.map(k => `${YP_AF[k].n}：${YP_AF[k].d}。${YP_AF[k].h}`).join('\n') }); return r;
}; }

/* ---------- 元素：每隻自己的一份（elem.js elFoe 問這裡） ---------- */
const YP_FC = new Map();
function ypFoe(e) {
  const k = e.yp.find(c => YP_AF[c].el), B = EL_FOE[e.mon] || null; if (!k) return B;
  const key = e.mon + ':' + k; if (!YP_FC.has(key)) { const A = YP_AF[k], b = B || { weak: [], immune: [], atk: '' }; YP_FC.set(key, { immune: [...new Set(b.immune.concat(A.el))], weak: [...new Set(b.weak.concat(A.wk))], atk: b.atk }); }
  return YP_FC.get(key);
}
// 殼與霜衣碰到元素
{ const F0 = elOn; elOn = function (e, st) {
  if (e && e.yp && !e.dead) {
    const s = ypSt(e);
    if (ypHas(e, 'rong') && ['wet', 'ice', 'chill', 'frz'].includes(st) && ypLit(e, 'rong')) { s.rk = s.c + 5; UI.float(e.x, e.y, '殼裂了', '#a8e0f8'); }
    if (ypHas(e, 'shuangyi') && ['fire', 'burn'].includes(st) && !(s.fm > s.c)) { s.fm = s.c + 6; UI.float(e.x, e.y, '霜化了', '#ffb070'); }
  }
  return F0.apply(this, arguments);
}; }

/* ---------- 打鬥中的狀態與「亮不亮」 ---------- */
const ypSt = (e) => e.ypS || (e.ypS = { c: 0 });
const ypDark = () => (nightOut() || !outdoors() || /fog/.test(String(wxHere()))) && lightVal() < 1;
function ypLit(e, k) {
  const s = e.ypS || { c: 0 }, p = s.c % 4 >= 2, r = e.hp / e.mhp;
  switch (k) {
    case 'lian': case 'lei': return s.c % 3 === 2;
    case 'fan': case 'hua': case 'yu': return k === 'hua' ? s.c % 4 === 3 : p;
    case 'shuangyi': return p && !(s.fm > s.c);
    case 'chao': return s.c % 6 >= 3;
    case 'dang': return !(s.dg > s.c);
    case 'yao': return (s.sh || 0) < 3;
    case 'rong': return !(s.rk > s.c);
    case 'kuang': return r <= YP.LIT;
    case 'hu': return s.hu === 1;
    case 'tui': case 'luoshuang': case 'yinlei': case 'dihuo': case 'feng': return !!s.m;
    case 'zhang': return s.z >= 2;
    case 'tuipi': return !s.tp && r <= .7;
    case 'wu': return ypDark();
  }
  return false;
}
const ypDm = (e) => e.yp.reduce((a, k) => a * (YP_AF[k].dm || 1), e.yp.length > 2 ? ypK3() : 1) * (ypHas(e, 'kuang') && ypLit(e, 'kuang') ? 1.35 : 1) * (ypHas(e, 'chao') && ypLit(e, 'chao') ? 1.8 : 1);
const ypSp = (e) => e.yp.reduce((a, k) => a * (YP_AF[k].sp || 1), 1);
// combat.js foeArmor 問這裡：等級越高皮越厚
const ypArm = (e) => { const lv = ypBase(e).lv; return (ypHas(e, 'hou') ? 1 + lv / 16 : 0) + (ypHas(e, 'rong') && ypLit(e, 'rong') ? 3 + lv / 9 : 0); };
// 牠出手的那一下，FOE[代號] 換成牠自己的一份
function ypOver(e, fn, mul, more) {
  const id = e.mon, F = FOE[id]; if (F.ypE === e && !more) return fn();
  const B = F.ypB || F, D = ypDm(e) * (mul || 1), sc = (r) => r && r.map(x => x * D);
  FOE[id] = Object.assign(Object.create(B), { ypE: e, ypB: B, name: ypName(e), dmg: sc(B.dmg), spd: B.spd * ypSp(e) }, B.heavy && { heavy: sc(B.heavy) }, B.spell && B.spell.dmg && { spell: Object.assign({}, B.spell, { dmg: sc(B.spell.dmg) }) }, more);
  try { return fn(); } finally { FOE[id] = F; }
}
// 詞綴自己的一下（連擊的第二下、吐的、衝的）：借原本的出手去算（閃躲、防禦、護身、受傷都照舊）
function ypHit(e, mul, nm, far) {
  const pi = e.pi, ch = e.charged, d = ypBase(e).dmg.map(x => x * ypDm(e) * mul); e.charged = 0; e.pi = 0;
  try { return ypOver(e, () => foeAct(e), 1, { pat: [far ? 'spell' : 'atk'], heavy: null, dmg: d, spell: { name: nm, dmg: d }, verbs: { atk: nm } }); } finally { e.pi = pi; if (!e.dead) e.charged = ch; }
}

/* ---------- 牠出手 ---------- */
{ const F0 = foeTicks; foeTicks = function (e, tk) { return e.yp && !e.dead ? ypOver(e, () => F0(e, tk)) : F0(e, tk); }; }
{ const F0 = foeAct; foeAct = function (e) {
  if (!e.yp || e.dead) return F0.apply(this, arguments);
  return ypOver(e, () => {
    const k = foeIntent(e), hp = P.hp, r = F0(e), s = ypSt(e); s.a = r ? k : '';
    if (r && !S.over && !e.dead && P.hp < hp) ypLand(e, hp - P.hp); return r;
  });
}; }
// 打到你了
function ypLand(e, d) {
  if (P.defend) return;
  if (ypHas(e, 'xi')) { const h = Math.min(e.mhp - e.hp, Math.round(d * .5), Math.ceil(e.mhp * .06)); if (h > 0) { e.hp += h; UI.float(e.x, e.y, '+' + h, '#ff9ab8'); } }
  if (ypHas(e, 'mo')) { if (!(P.ypInk > S.t)) log(`${eName(e)}噴了你一臉墨，看不清楚。`, 'bad'); P.ypInk = S.t + YP.INK; }
  if (ypHas(e, 'huo')) elOn(P, 'burn', e, { n: 1 });
  if (ypHas(e, 'bing')) elOn(P, 'chill', e);
  if (ypHas(e, 'shui')) elOn(P, 'wet', e);
  if (ypHas(e, 'lei') && ypLit(e, 'lei')) elOn(P, 'shock', e, { pow: 3 });
}
{ const H0 = hitChance; hitChance = function () { return H0() - (P && P.ypInk > S.t ? .15 : 0); }; }
{ const T0 = combatTags; combatTags = function () { return T0() + (P.ypInk > S.t ? `<span class="tag" style="color:#b0a8e8"${tipAt('ypink')}>沾墨</span>` : ''); }; }
TIPS.ypink = () => ({ t: '沾墨', what: '被噴墨的怪打中了。', now: '命中 −15%。', left: `還有 ${tDur(P.ypInk - S.t)}。`, fix: '防禦擋住就噴不到。' });

const ypStuck = (e) => e.trapW > 0 || e.xlRun || elHas(e, 'frz') || elHas(e, 'shock') || elHas(e, 'fire');
const ypBusy = (e) => e.charged || e.xnW || e.xlW || e.sb;
const ypSay = (e, t, how) => { log(`${eName(e)}${t}${how ? '：' + how : ''}。`, 'bad'); UI.stopAuto(); };
const ypMark = (k) => ['tui', 'luoshuang', 'yinlei', 'dihuo', 'feng'].find(c => c === k);
const YP_MK = new Set();   // 正在亮格子的怪：只畫這幾隻（讀檔後是空的，那一手就作廢）
{ const M0 = monTurn; monTurn = function (e) {
  if (!e.yp) return M0.apply(this, arguments);
  if (!e.aw || e.dead || P._away || S.over) { if (e.ypS && !e.aw) { YP_MK.delete(e); delete e.ypS; } return M0.apply(this, arguments); }
  ypSee(e); const s = ypSt(e);
  if (ypStuck(e)) { YP_MK.delete(e); delete s.m; return M0.apply(this, arguments); }
  const was = e.yp.filter(k => ypLit(e, k));
  try { ypTurn(e, s, () => M0.apply(this, arguments)); } finally {
    s.c++;
    if (!e.dead && !S.over && e.aw && mdist(e, P) <= BOW_RANGE) for (const k of e.yp) if (!was.includes(k) && ypLit(e, k)) UI.float(e.x, e.y, YP_AF[k].n, ypCol(k));   // 剛亮的：飄一次名字
  }
}; }
function ypTurn(e, s, go) {
  if (s.m) { const m = s.m; delete s.m; if (YP_MK.delete(e)) return ypResolve(e, m); }
  if (ypHas(e, 'hui') && s.c % 2 && !(e.bleed > 0 || e.poison > 0 || elHas(e, 'burn')) && e.hp < e.mhp) { const h = Math.max(1, Math.round(e.mhp * YP.REGEN)); e.hp = Math.min(e.mhp, e.hp + h); UI.float(e.x, e.y, '+' + h, '#8fd07f'); }
  if (!ypBusy(e)) {
    if (s.hu === 1) { s.hu = 2; return ypCall(e); }
    if (ypHas(e, 'hu') && !s.hu && e.hp <= e.mhp * .6) { s.hu = 1; ypSay(e, '仰起頭要叫同伴', '打到失衡就叫不成'); }
    if (ypHas(e, 'tuipi') && !s.tp && e.hp <= e.mhp * YP.HALF) { s.tp = 1; const h = Math.round(e.mhp * .3); e.hp += h; e.bleed = e.poison = e.brk = 0; elOff(e); UI.float(e.x, e.y, '+' + h, '#8fd07f'); ypSay(e, '蛻了一層皮，傷好了一些'); }
    const k = e.yp.find(ypMark); if (k && s.c % 4 === 1 && ypAim(e, s, k)) return;
  }
  const adj = mdist(e, P) === 1;
  if (ypHas(e, 'zhang')) { s.z = adj ? (s.z || 0) + 1 : 0; if (s.z > 2) { s.z = 0; P.poison = Math.max(P.poison || 0, 3); P.poisonBy = eName(e); UI.float(P.x, P.y, '中毒', '#c0a0e0'); log(`你貼著${eName(e)}太久，吸了一口瘴氣，中毒了。`, 'bad'); } }
  const two = ypHas(e, 'lian') && ypLit(e, 'lian'); s.a = ''; go();
  if (two && !S.over && !e.dead && adj && mdist(e, P) === 1 && ['atk', 'heavy', 'bleed', 'poison', 'drain'].includes(s.a)) ypHit(e, 1, '又補一下');
}
// 亮格子：回 false＝這一手搆不著，照平常打
const ypOpen = (x, y, e) => inb(x, y) && passMon(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y);
function ypAim(e, s, k) {
  const d = mdist(e, P); if (!los(e.x, e.y, P.x, P.y) || d > 5) return false;
  let C = [K(P.x, P.y)];
  if ((k === 'tui' || k === 'feng') && d === 1) { const dx = e.x - P.x, dy = e.y - P.y; let n = 0; while (n < 2 && ypOpen(e.x + dx, e.y + dy, e)) { moveEnt(e, e.x + dx, e.y + dy); n++; } if (!n) return false; e._path = null; }
  if (k === 'feng') {
    const dx = Math.sign(P.x - e.x), dy = Math.sign(P.y - e.y); if (dx && dy) return false;
    C = []; for (let x = e.x + dx, y = e.y + dy, i = 0; i < 5; i++, x += dx, y += dy) { if (!(x === P.x && y === P.y) && !(inb(x, y) && passMon(x, y, e))) break; C.push(K(x, y)); }
  }
  s.m = { k, c: C }; YP_MK.add(e);
  ypSay(e, { tui: '退開一步，鼓起腮幫子', feng: '退開一步，風繞著牠轉', luoshuang: '呼出一口白氣', yinlei: '抬頭看天，雲響了一聲', dihuo: '跺了跺地，地縫發紅' }[k], '離開亮的' + (k === 'feng' ? '那一排' : '格子')); return true;
}
function ypResolve(e, m) {
  const k = m.k, on = !P._away && m.c.includes(K(P.x, P.y)), hp = P.hp;
  if (k === 'feng') {
    for (const c of m.c) { const x = c % MW, y = (c / MW) | 0; if (!ypOpen(x, y, e)) break; moveEnt(e, x, y); } e._path = null;
    if (on && mdist(e, P) === 1) return ypHit(e, 1.35, '乘風一撲');
  } else {
    const fx = { luoshuang: 'frost', yinlei: 'bolt', dihuo: 'ignite', tui: 'steam' }[k]; for (const c of m.c) elFx(c % MW, (c / MW) | 0, fx);
    if (on && los(e.x, e.y, P.x, P.y) && mdist(e, P) <= BOW_RANGE) {
      ypHit(e, k === 'tui' ? 1.6 : 2, { tui: '吐來的一口', luoshuang: '落霜', yinlei: '落雷', dihuo: '地火' }[k], 1);
      if (P.hp < hp && !P.defend && !S.over && !e.dead && k !== 'tui') elOn(P, { luoshuang: 'chill', yinlei: 'shock', dihuo: 'burn' }[k], e, { pow: 3, n: 1 });
      return;
    }
  }
  UI.float(e.x, e.y, '落空', '#cfd8dc'); log(`你讓開了，${eName(e)}撲了個空。`, 'good');
}
// 叫來的：沒有詞綴、血一半、身上沒東西
function ypCall(e) {
  const c = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).filter(([x, y]) => ypOpen(x, y, e)).slice(0, e.yp.length > 2 ? 2 : 1);
  if (!c.length) return ypSay(e, '叫了半天，沒有同伴來');
  for (const [x, y] of c) { const o = mkMon(FOE[e.mon].base || e.mon, x, y, 'yk' + S.uid++); o.hp = o.mhp = Math.max(1, Math.round(ypBase(o).hp / 2)); o.gold = 0; o.hx = e.hx; o.hy = e.hy; o.aw = 1; o.seen = S.t; o.ypK = 1; if (e.dun) { o.dun = 1; o.grp = e.grp; } S.ents.push(o); UI.emote(o, '!'); }
  ypSay(e, `叫來了${c.length > 1 ? '兩個' : '一個'}同伴`);
}
{ const F0 = stagger; stagger = function (e) {
  const s = e && e.yp && e.ypS; if (s && (s.m || s.hu === 1)) { if (s.m) { delete s.m; YP_MK.delete(e); } if (s.hu === 1) s.hu = 2; UI.float(e.x, e.y, '打斷！', '#ffe27a'); }
  return F0.apply(this, arguments);
}; }

/* ---------- 你出手 ---------- */
{ const F0 = strike; strike = function (e, o) {
  if (!e || !e.yp || e.dead || e.st === 's' || o.elDmg || !e.aw) return F0.apply(this, arguments);
  const s = ypSt(e), lit = (k) => ypHas(e, k) && ypLit(e, k), near = mdist(e, P) === 1 && !isBow(), big = o.mult >= 1.25 || (near && weaponType() === 'fu');
  if (lit('hua') && !o.sure) { UI.float(e.x, e.y, '滑開', ypCol('hua')); log(`${eName(e)}身子一滑，你這一下落空了。`); return 0; }
  let m = 1; const dg = lit('dang'), sh = lit('yao'), sp = lit('fan'), fr = lit('shuangyi');
  if (dg) m *= .2; if (sh) m *= .5; if (lit('yu')) m *= .5; if (ypHas(e, 'zhu') && o.mult >= 1.25) m *= .5; if (ypHas(e, 'cui')) m *= 1.25; if (ypHas(e, 'chao') && !lit('chao')) m *= 1.1;
  const d = F0.call(this, e, Object.assign({}, o, { mult: o.mult * m }, lit('wu') && { hit: (o.hit || 0) - .2 }));
  if (!(d > 0)) return d;
  if (dg) { s.dg = s.c + 7; UI.float(e.x, e.y, '架開', ypCol('dang')); }
  if (sh) { s.sh = (s.sh || 0) + (big ? 2 : 1); UI.float(e.x, e.y, s.sh > 2 ? '殼碎了' : '擋掉一半', ypCol('yao')); }
  if (near && !S.over) {
    if (sp) { const v = Math.max(1, Math.round(maxHp() * .04 + d * .08)); P.hp -= v; UI.float(P.x, P.y, '-' + v, '#c0e070'); log(`你碰到${eName(e)}豎著的刺，扎了 ${v} 點。`, 'bad'); if (P.hp <= 0) playerDie(eName(e) + '的刺'); }
    if (fr && !S.over) elOn(P, 'chill', e);
  }
  return d;
}; }
// 提示列：最近那一隻有亮的，先說那一條怎麼辦（省掉後面的按鍵說明，不然會長到蓋住記事）
{ const H0 = fightHint; fightHint = function () {
  const t = H0(); if (!t) return t;
  const e = S.ents.filter(o => !o.dead && o.k === 'mon' && o.aw && mdist(o, P) <= BOW_RANGE).sort((a, b) => mdist(a, P) - mdist(b, P))[0], L = e && e.yp ? e.yp.filter(k => YP_AF[k].act && ypLit(e, k)) : [];
  return L.length && !e.sb ? `〔${YP_AF[L[0]].n}〕${YP_AF[L[0]].act}　${t.split('　')[0]}` : t;
}; }

/* ---------- 倒下：脹氣、好處 ---------- */
let YP_BOOM = [];   // { m 圖, x, y, t 幾拍後, d 傷害, n 誰 }：不存檔
{ const B0 = combatBeat; combatBeat = function () {
  const r = B0.apply(this, arguments); if (!YP_BOOM.length || S.over) return r;
  for (const b of YP_BOOM) if (--b.t <= 0 && b.m === mapId()) {
    for (const [dx, dy] of [[0, 0]].concat(DIRS)) elFx(b.x + dx, b.y + dy, 'steam');
    if (Math.abs(P.x - b.x) + Math.abs(P.y - b.y) > 1 || P._away) continue;
    const v = Math.max(1, Math.round(b.d * hurtMult() * (P.defend ? .45 : 1))); P.hp -= v; UI.float(P.x, P.y, '-' + v, '#ff7a6b'); log(`${b.n}「噗」地脹破，把你震開，受到 ${v} 點傷害。`, 'bad'); if (P.hp <= 0) { playerDie(b.n + '脹破的那一下'); break; }
  }
  YP_BOOM = YP_BOOM.filter(b => b.t > 0 && b.m === mapId()); return r;
}; }
// 品級往上一級：皮、肉、料、兵甲（傳奇不動）
const ypUp = (e) => { for (const it of e.inv) if (ITEMS[it.id] && ITEMS[it.id].t !== 'quest' && !ixOf(it) && rnd() < .3 * e.yp.length) it.q = WJ_UP[gradeOf(it)]; };
SKIN_HOOKS.push((e) => { if (e.yp) ypUp(e); });
KILL_HOOKS.push((e) => {
  YP_MK.delete(e); if (!e.yp) return;
  const n = e.yp.length, lv = foeLv(e), Y = ypLog(); for (const k of e.yp) Y.k[k] = (Y.k[k] || 0) + 1;
  gainProf(weaponType(), 6 * WPN_GROW * n, lv);
  e.gold = Math.round((e.gold || 0) * (1 + .5 * n)) + (ri(2, 4) + Math.floor(lv / 12)) * n * (ypHas(e, 'cai') ? 3 : 1);
  ypUp(e);
  for (const k of e.yp) { const c = YP_AF[k].core; if (c && rnd() < (YP_AF[k].el ? [.4, .65, 1][n - 1] : .3)) e.inv.push({ id: 'yp_core_' + c, n: 1 }); }
  if (n > 1 && !ypIsBoss(e) && !e.elite && rnd() < (n > 2 ? 1 : .5)) e.inv.push(lootEq(n > 2 ? { blue: 60, rare: 40 } : { white: 45, blue: 40, rare: 15 }));   // 精怪、首領本來就帶一件
  if (ypHas(e, 'zha')) { const D = ypBase(e).dmg; YP_BOOM.push({ m: mapId(), x: e.x, y: e.y, t: YP.BLOW, d: (D[0] + D[1]) / 2 * 1.2, n: ypBase(e).name }); log(`${eName(e)}倒下了，肚子還在脹：快退開兩格！`, 'bad'); }
});

/* ---------- 四樣元素核（9Q 拿來淬兵器） ---------- */
for (const [k, n, d] of [['fire', '火核', '帶火的怪身上結的，握著手心發燙。'], ['ice', '冰核', '帶冰的怪身上結的，擦乾了又起霜。'], ['thunder', '雷核', '帶雷的怪身上結的，摸一下手指發麻。'], ['water', '水核', '帶水的怪身上結的，一直濕濕的。']]) {
  const id = 'yp_core_' + k; ITEMS[id] = { n, t: 'material', v: 28, w: 1, ic: id, desc: d }; SHL_DATA.ITEMS[id] = { name: n, g: n[0], wt: 1, type: 'mat', val: 28, desc: d };
}

/* ---------- 活捉：帶詞綴的比較難，捕獸夾可能白費；籠子裡的不帶詞綴 ---------- */
{ const F0 = gkCatch; gkCatch = function (e) {
  if (!e || !e.yp || e.dead || !countItem('trap') || rnd() >= .25 * e.yp.length) return F0.apply(this, arguments);
  takeItems('trap', 1); UI.float(e.x, e.y, '掙脫', '#cfd8dc'); log(`${eName(e)}一扭身掙開捕獸夾，夾子壞了。詞綴越多越難捉。`, 'bad'); UI.refresh(); return false;
}; }

/* ---------- 見聞錄：五類各一條（異獸那一類），內容照見過、打倒過的列；第一次遇到菁英說一句 ---------- */
function ypLog() { const Y = S.yp || (S.yp = {}); for (const k of ['s', 'k']) if (!Y[k]) Y[k] = {}; return Y; }
function ypSee(e) {
  const Y = ypLog();
  for (const k of e.yp) if (!Y.s[k]) { Y.s[k] = 1; loreAdd('yp_' + YP_AF[k].c, eName(e)); }
  if (e.yp.length > 1 && !Y.tip) { Y.tip = 1; log('頭上兩個小圖示以上的是菁英：滑鼠指著看牠會什麼、怎麼對付；圖示跳起來就是要發動了。', 'sys'); }
}
for (const c in YP_CLS) {
  const L = Object.keys(YP_AF).filter(k => YP_AF[k].c === c);
  SHL_LORE.CODEX['yp_' + c] = { title: '獸的本事・' + YP_CLS[c], cat: '異獸', get text() {
    const Y = (S && S.yp) || { s: {}, k: {} }, on = L.filter(k => Y.s && Y.s[k]);
    return on.map(k => `〔${YP_AF[k].n}〕${YP_AF[k].r ? YP_REGN[YP_AF[k].r] + '。' : ''}${YP_AF[k].d}。對付：${YP_AF[k].h}。${Y.k[k] ? `打倒過 ${Y.k[k]} 回。` : ''}`).join('　') + (on.length < L.length ? `　還有 ${L.length - on.length} 樣沒見過。` : '');
  } };
}

/* ---------- 畫：光圈、頭上圖示、塊頭大的放大、亮的格子；提示框 ---------- */
const ypShow = (e) => e.yp && !e.dead && e.k === 'mon';
let YP_HD = null;   // 頭上圖示的下緣：foeMarks 那一層記下，等放大還原後才畫（圖示不跟著放大）
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  if (!ypShow(e)) return D0.apply(this, arguments);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), k = ypHas(e, 'da') ? 1.3 : 1;
  ypAura(e, sx, sy, now);
  if (k > 1) { vg.save(); vg.translate(sx + 8, sy + 15); vg.scale(k, k); vg.translate(-sx - 8, -sy - 15); } D0.apply(this, arguments); if (k > 1) vg.restore();
  if (YP_HD !== null) { ypHead(e, sx, Math.round(sy + 15 - (sy + 15 - YP_HD) * k), now, (c) => !e.sb && !!e.aw && ypLit(e, c), e.yp.length > 2 && !ypLeader(e)); YP_HD = null; }
}; }
// 意圖記號那一層（render.js foeMarks）之上再疊小圖示；懸賞對象頭上還有一張懸賞令，圖示再往上讓
{ const F0 = foeMarks; foeMarks = function (e, sx, dy, now) { F0.apply(this, arguments); if (ypShow(e)) YP_HD = (e.hp < e.mhp ? dy - 3 : dy) - 9 - (e.bt && !e.btf ? 8 : 0); }; }
{ const A0 = amGround; amGround = function (now) {
  A0.apply(this, arguments); if (!S) return;
  const at = (k, c) => { if (outdoors() || VIS[k]) ypTile(vg, (k % MW) * 16 - camx, ((k / MW) | 0) * 16 - camy, now, c); };
  for (const e of YP_MK) { if (!e.dead && e.ypS && e.ypS.m && S.ents.includes(e)) for (const k of e.ypS.m.c) at(k, e.ypS.m.k); else YP_MK.delete(e); }
  for (const b of YP_BOOM) if (b.m === mapId()) for (const [dx, dy] of [[0, 0]].concat(DIRS)) if (inb(b.x + dx, b.y + dy)) at(K(b.x + dx, b.y + dy), 'zha');
}; }
function ypTip(e) {
  return `\n<small style="color:${YP_COL[e.yp.length]}">${e.yp.length > 1 && !ypLeader(e) ? YP_RANK[e.yp.length] + '・' : ''}${e.yp.length} 條詞綴</small>` + e.yp.map(k => `\n<small><img src="${ypIconURL(k)}" alt="" style="width:18px;height:18px;vertical-align:-4px;image-rendering:pixelated"> <b style="color:${ypCol(k)}">${YP_AF[k].n}</b> ${YP_AF[k].d}\n　　對付：${YP_AF[k].h}</small>`).join('');
}
document.addEventListener('DOMContentLoaded', () => { const T0 = tipText; tipText = function (x, y) { const t = T0(x, y); if (!t || !S || (x === P.x && y === P.y)) return t; const e = entAt(x, y); return e && ypShow(e) ? t + ypTip(e) : t; }; });   // tipText 在 input.js（排在最後）
