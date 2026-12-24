'use strict';
/* V2-8O 種族第二輪（docs/specs/batch48/b48_8O.md）：鎮民分派種族、各族的閒話、對話框標族名、說明頁「種族」。
 * 有名字的人照 XO_FOLK 一個一個指定（對過各人的台詞；手寫樣子的要角 LOOK_SIG、舊版要角 SHL_LORE.NPC、換人的職位 SEAT 都不碰）；
 * 路人、攤主、行商這些沒名字的照代號的雜湊抽（xoMixed），同一個代號每次開都是同一族。 */
const XO_FOLK = {
  // 青丘：鎮民 11 人裡 6 個；狐市的狐面人本來就是（其中兩個是桂守成、連水生戴了狐面）
  fox: 'qq2_inn qq2_winer qq2_kid qq2_jader qq2_oldw qq2_fisher qq2_fox1 qq2_fox2 qq2_fox3 hu_fox4 fe_hufx_qingqiu yzu_waterman pw_v_zd zn_v_tang pw_v_zn',
  // 丹狐 7／17、寒原與冰窟 8／14（節日與冰部差事的人另計）
  kuafu: 'dh_oldfish dh_kid dh_bbchief dh_bbtrade dh_bbfish dh_hunter dh_granny hyn_barter hyn_kid hyn_guard hyn_hunter hyn_campw hyn_keeper hyn_smith hyn_store fsg_old zb_porter xc_haul zx_porter2 yb_v5 fe_guard_beihai_hanyuan fe_bhlift_hanyuan fe_bhlift2_hanyuan fh_r_au1 fh_r_au2 fh_r_au3',
  // 西口 4／10、西北郊 7／16
  baimin: 'xs_driver xk_driver xk_farmer xk_wash xk_kid xb_wife xb_old xb_f1 xb_f2 xb_w1 xb_saltold xb_kid1 dh_yicheng zx_v3 xc_furk pw_v_zx zx_kid2 pw_v_zb pw_v_hy coach_dy',
  // 炎州 9／19
  yanhuo: 'yzu_cakewife yzu_taihuo yzu_menzhu yzu_sihuo yzu_buzhu yzu_kuzhu yzu_elder yzu_villw yzu_kid fsg_wife zn_v_pao xc_tank yb_v4 fe_nkvol_yanzhou fe_guard_yanzhu_yanzhou fe_nkryz_yanzhou',
  // 黑水渡只有異國角落
  yumin: 'hs2_yu hs2_thug zn_pp2 dy_run',
  // 奇肱國：map_qigong.js 記著 qgx 的人之外，看熱鬧的、試車的匠人與機師
  qigong: Object.keys(DEF).filter(id => DEF[id].qgx).concat('hwx_bhost hwx_bf1 hwx_bf2 hwx_bf3 fe_qjtr_qigong fe_guard_qianji_qigong fe_qjth_qigong cd_p1 cd_p2 cd_p3 cd_p4 cd_p5'.split(' ')).join(' '),
  // 東山廢廟群 6／14、扶桑坡 4
  maomin: 'ds_groom ds_bamboo ds_cutter ds_kid ds_appr ds_sweeper fsg_silkwife fsg_reeler fsg_rescuer fsg_boy zd_fisher zd_kid dy_v2 hy_inn_hq_w'
};
function xoSet(id, race) { const d = DEF[id]; if (!d || !d.look) return; d.race = race; d.look = Object.assign({}, d.look, { race }); }
for (const r in XO_FOLK) for (const id of XO_FOLK[r].split(' ')) xoSet(id, r);
// 原本疊上去的羽翼改由種族畫（奇肱的機關臂在 art_qigong.js 拿掉了）；千機閣主兩隻都是機關臂；海市的奇肱客只有一張臉
if (DEF.hs2_yu) delete DEF.hs2_yu.hs2x;
if (DEF.qg_boss) DEF.qg_boss.look.arm2 = 1;
{ const b = NSB_AU.buyers.find(x => x.id === 'qgx'); if (b) b.face = Object.assign({}, b.face, { race: 'qigong' }); }
// 滿街都有尾巴了，書生要找的是九條的
if (DEF.qq2_scholar) DEF.qq2_scholar.lines = DEF.qq2_scholar.lines.map(s => s === '書上說九尾。我來了三個月，一根尾巴也沒見著。' ? '書上說九尾。我來了三個月，見到的都只有一條。' : s);

/* ---------- 沒名字的人：六座鎮每一百個有 XO_RATE 個外族，照地緣（重複＝權重；第一個是當地最多的） ---------- */
const XO_RATE = 12, XO_MIX = {
  huiyao: ['fox', 'kuafu', 'baimin', 'yanhuo', 'yumin', 'qigong', 'maomin'], duyin: ['baimin', 'fox', 'kuafu', 'yanhuo', 'yumin', 'qigong', 'maomin'],
  zhenxi: ['baimin', 'baimin', 'baimin', 'kuafu', 'yumin', 'maomin'], zhenbei: ['kuafu', 'kuafu', 'kuafu', 'baimin', 'yanhuo'],
  zhendong: ['maomin', 'maomin', 'maomin', 'fox', 'yumin'], zhennan: ['fox', 'fox', 'yanhuo', 'yanhuo', 'yumin', 'qigong']
};
function xoMixed(town, id) { const h = strH('xo' + id), M = XO_MIX[town]; return M && h % 100 < XO_RATE ? M[(h / 100 | 0) % M.length] : ''; }
// 遠道來的客商一定是外族，而且不是當地常見的那幾族（灰窯、渡陰沒有哪一族特別多，只避開第一個）
function xoFar(town, id) { const M = XO_MIX[town], own = new Set(M.filter((r, i) => !i || M.indexOf(r) !== i)), L = XI_IDS.filter(r => r !== 'human' && !own.has(r)); return L[strH('xo' + id) % L.length]; }
for (const t of TW_IDS) for (let i = 0; i < 10; i++) { const id = 'tw_' + t + i, r = xoMixed(t, id); if (r) xoSet(id, r); }
function xoTag(d, race) { if (race && !d.race) xoSet(d.id, race); return d; }
{ const F0 = xamDef; xamDef = function (town) { const d = F0.apply(this, arguments); return xoTag(d, xoMixed(town, d.id)); }; }
{ const F0 = xamWalkDef; xamWalkDef = function (town) { const d = F0.apply(this, arguments); return xoTag(d, xoMixed(town, d.id)); }; }
{ const F0 = xamHawkDef; xamHawkDef = function (town, i) { const d = F0.apply(this, arguments); return xoTag(d, i === 3 ? xoFar(town, d.id) : xoMixed(town, d.id)); }; }

/* ---------- 各族的閒話：接在看情況說話（lines.js 的 lnLines）後面，交談與街上的自言自語都聽得到 ----------
 * 鍵：any 隨時、home 在本族的地方、away 在外地、rain 下雨下雪、summer、winter、night */
const XO_SAY = {
  fox: { any: ['尾巴梳一回要半個早上，別催。', '耳朵豎著不是生氣，是在聽。', '話說得好聽，又不多花錢。', '毛民的毛圈真蓬，我每回都想問怎麼梳。', '我們身子單薄，重活別找我。'],
    home: ['青丘的楓葉紅了又紅，看不膩。'], away: ['青丘的桂酒，出了青丘就不是那個味。', '離家遠了，尾巴都蓬不起來。'], rain: ['一下雨，尾巴重得像拖把。'], winter: ['冬天抱著自己的尾巴睡，暖。'], night: ['天黑了才好，我看得清楚著呢。'] },
  kuafu: { any: ['門框又撞頭了。蓋房子的都沒想過我們。', '一鍋飯？那是我的，你們的呢？', '重的我來，你拿那個小的。', '祖上追過太陽。沒追上，可是跑得遠。', '羽民那麼輕，風大了會不會飄走？'],
    home: ['雪地裡走一圈，胃口才開。'], away: ['這裡的床短，腳都伸在外頭。', '想念寒原的風，吹著腦子清楚。'], summer: ['熱死人了，太陽怎麼不躲遠一點！', '夏天吃冰，一桶剛好。'], winter: ['這點冷？我還嫌穿多了。'] },
  baimin: { any: ['不是老了，生來就是白的。', '牲口不說謊，跟牠們說話省事。', '價錢你說多少就多少，我講不過你。', '你剛才走路太急，把狗嚇著了。', '狐民會說話，我只會跟馬說話。'],
    home: ['西山的草一綠，牲口自己認得路。'], away: ['城裡聞不到草味，睡不踏實。', '西山的馬奶酒，這裡沒有人會做。'], rain: ['要下久了。馬耳朵早就垂下來了。'], winter: ['下了雪，我一低頭你就找不著我。'], night: ['夜裡牲口不安，多半是有東西路過。'] },
  yanhuo: { any: ['頭髮沒著火，本來就長這樣。', '熱水要滾的才叫熱水。', '手伸進爐子裡撿炭，比拿鉗子快。', '辣？這個哪裡辣。', '奇肱人的機關臂，借我烤一烤會不會壞？'],
    home: ['灰落在肩上，拍都懶得拍。'], away: ['這裡的火都小小的，看著就冷。', '炎州的熱泉，泡一回念一年。'], rain: ['又下雨！頭髮都塌了。', '這雨再下，我就不出門了。'], winter: ['冬天？我只認得爐子邊。'] },
  yumin: { any: ['翅膀小，飛不了。別問了。', '東西重。你拿。', '走路要輕。地也會累。', '羽毛掉了？撿著，能補衣裳。', '夸父走過去，碗都在跳。'],
    home: ['水多，濕。羽要天天晾。'], away: ['家鄉在海那邊，風裡聞得到鹽。', '樹上睡慣了，床太平。'], rain: ['雨。翅膀濕了，重。', '等雨停。不走。'], night: ['夜裡風順，走路最快。'] },
  qigong: { any: ['第三隻眼看縫，兩隻看人。', '關節卡了，借我一滴油。', '這門軸歪了半分，你們都沒看見？', '會動的東西才有意思。', '白民說牲口會自己走，那不就是機關？'],
    home: ['風車轉得勻，今天天氣好。'], away: ['這裡的東西怎麼都不會自己動？', '想念島上的齒輪聲，太安靜睡不著。'], rain: ['下雨天銅臂要擦三遍，不擦就長綠鏽。'], winter: ['天冷，銅手比真手還冰。'], night: ['夜裡點燈做活，三隻眼不怕花。'] },
  maomin: { any: ['臉上這圈毛？天生的，摸起來像剛曬的被子。', '採果子要留兩顆，明年樹才記得你。', '手背有毛，摘刺莓不扎手。', '睡樹底下最香，屋裡悶。', '厭火人別靠太近，我這毛怕火星子。'],
    home: ['山裡的筍一夜長一尺，我聽得見。'], away: ['城裡的樹都不結果子，種來做什麼？', '東山的野蜂蜜，帶一罐出門就不想家。'], rain: ['毛濕了，半天都乾不了。別笑。', '下雨前我的毛先蓬起來，準得很。'], winter: ['冷？我自己帶了圍脖。'] }
};
function xoSay(race) {
  const B = XO_SAY[race]; if (!B) return [];
  const s = SHL_TIME.seasonOf(S.t), on = [RACES[race].at.includes(mapId()) ? 'home' : 'away'];
  if (outdoors() && /rain|downpour|snow|blizzard/.test(wxNow())) on.push('rain');
  if (s === 1) on.push('summer'); if (s === 3) on.push('winter'); if (isNight()) on.push('night');
  return B.any.concat(...on.map(k => B[k] || []));
}
// 佔這個人情境話的三成上下（情境話少的人一次只輪兩三句，每小時換）；孩子、不說話的、被通緝時的話都照原本
{ const F0 = lnLines; lnLines = function (e, c) {
  const L = F0.apply(this, arguments), r = raceOf(e);
  if (r === 'human' || lnMute(e) || lnKid(e) || childIs(e) || P.wanted || P.karma <= -30) return L;
  const said = lnS().said, last = LN_LAST.get(e), tp = temperKey(DEF[e.def]), X = xoSay(r).filter(s => s !== last && (said[s] || 0) < LN.SAID);
  const sum = L.reduce((n, x) => n + x.w, 0) * .45, n = clamp(Math.round(sum), 2, X.length), w = Math.max(1, Math.round(sum / n)), i0 = strH(e.def) + (S.t / 60 | 0);
  return L.concat(X.map((_, i) => X[(i0 + i) % X.length]).slice(0, n).map(raw => { const s = lnTone(tp, raw, e.def); return { s: s.length > LN.MAX ? raw : s, raw, w, ctx: 1 }; }));
}; }

/* ---------- 看得到：對話框名字旁的族名、說明頁 ---------- */
{ const F0 = talkCardWho; talkCardWho = function (e) {
  const h = F0.apply(this, arguments), r = e && e.k === 'npc' ? raceOf(e) : 'human';
  return r === 'human' ? h : h.replace('</b>', `</b><span class="xo-r">・${RACES[r].n}</span>`);
}; }
HELP_GROUP[4].push('種族');
HELP_LEAD['種族'] = '開新局時選一族，選了不能改。各地的人也分族：對話框的名字旁寫著他是哪一族。';
{ const H0 = helpPages; helpPages = function () { const p = H0.apply(this, arguments); p.push(['種族', kv(XI_IDS.map(id => { const R = RACES[id]; return [R.n, `${R.home}。<span class="xo-up">${R.pro}</span>。<span class="xo-dn">${R.con}</span>。`]; }))]); return p; }; }
document.head.insertAdjacentHTML('beforeend', '<style>.xo-r { color: #8fc7e8; } .rgh > b:has(+ .xo-r), .xo-r, .xo-r ~ .hearts { flex-shrink: 0; } .xo-r ~ span:not(.hearts) { min-width: 0; overflow: hidden; text-overflow: ellipsis; } .xo-up { color: var(--good); } .xo-dn { color: #f0a04b; }</style>');
