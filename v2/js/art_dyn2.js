'use strict';
/* V2-9B 外區野外的動態地點、路上的事、主打地點的擺設（dyn2.js 用）。畫法接在 art_land2.js（cc…、db…）與 art_prop2.js（dd…）後面，光從左上。
 * 物件編號 9100–9149。YB_WID：寬幾格（其餘格放 O.WIDE）；沒列的是一格。 */
Object.assign(O, { YB_ICEHOLE: 9100, YB_IGLOO: 9101, YB_RACK: 9102, YB_ICELAMP: 9103, YB_TEASHED: 9104, YB_TRAY: 9105, YB_RAFT: 9106, YB_GANDANG: 9107, YB_PAPER: 9108, YB_CHAR: 9109,
  YB_LOGS: 9110, YB_SPRING: 9111, YB_FOX: 9112, YB_BOAR: 9113, YB_SUGAR: 9114, YB_CANE: 9115, YB_MEDHUT: 9116, YB_BANYAN: 9117, YB_BENCH: 9118, YB_FIREFLY: 9119,
  YB_JADE: 9120, YB_SIEVE: 9121, YB_WIND: 9122, YB_STAR: 9123, YB_STOVE: 9124, YB_SHELL: 9125, YB_WRECK: 9126, YB_MECH: 9127, YB_TIDE: 9128, YB_BUCKET: 9129,
  YB_M_FISH: 9130, YB_M_CROW: 9131, YB_M_NEST: 9132, YB_M_PEI: 9133, YB_M_DI: 9134, YB_M_BELL: 9135,
  YB_FALL: 9136, YB_LOST: 9137, YB_SHELTER: 9138, YB_ROCKS: 9139, YB_GEESE: 9140, YB_APE: 9141, YB_YAK: 9142, YB_CAIRN: 9143, YB_SEABOX: 9144, YB_MMULE: 9145,
  YB_NET: 9146, YB_SLED: 9147, YB_FLOOD: 9148, YB_DEER: 9149 });
const YB_OBJ = Object.keys(O).filter(k => /^YB_/.test(k)).map(k => O[k]);
const YB_WID = {};
for (const k of ['ICEHOLE', 'IGLOO', 'RACK', 'TEASHED', 'RAFT', 'PAPER', 'CHAR', 'SPRING', 'BOAR', 'SUGAR', 'MEDHUT', 'JADE', 'STAR', 'STOVE', 'SHELL', 'WRECK', 'MECH', 'TIDE', 'FALL', 'SHELTER', 'ROCKS', 'GEESE', 'YAK', 'MMULE', 'NET', 'SLED', 'FLOOD', 'DEER', 'FIREFLY']) YB_WID[O['YB_' + k]] = 2;
for (const k of ['WIND', 'M_FISH', 'M_CROW', 'M_NEST', 'M_PEI', 'M_DI', 'M_BELL']) YB_WID[O['YB_' + k]] = 3;
(function () {
  // 名字、說明、小地圖色、夜裡的光（半徑）
  const d = (id, n, t, mini, l) => { ODEF[id] = { n, b: 1, s: false, l: l || 0, t, mini }; };
  d(O.YB_ICEHOLE, '冰釣洞', '冰面鑿開一個圓洞，釣線垂進黑水裡。', '#9ccbe0'); d(O.YB_IGLOO, '雪屋', '雪磚一圈一圈疊上去，門口透著火光。', '#e6eef3', 3.4);
  d(O.YB_RACK, '肉架', '一條一條的肉掛在風口，底下燻著細煙。', '#a8382c'); d(O.YB_ICELAMP, '冰燈', '水桶凍出來的冰殼，裡頭點一截燭。', '#ffd98a', 3);
  d(O.YB_TEASHED, '採茶棚', '竹棚底下攤著剛採的嫩葉，滿棚清香。', '#5a9a52'); d(O.YB_TRAY, '曬茶的竹匾', '嫩葉攤得薄薄一層。', '#7fae4e');
  d(O.YB_RAFT, '竹筏', '十來根毛竹綁成的筏子，篙橫在上頭。', '#8aa256'); d(O.YB_GANDANG, '霧裡的石敢當', '石頭刻的獅臉，起霧才看得出它睜著眼。', '#918e9c', 2);
  d(O.YB_PAPER, '晾紙架', '剛抄好的桑皮紙一張一張晾著，風一吹像一排浪。', '#efe2c2'); d(O.YB_CHAR, '燒炭窯', '土窯封得只剩一個火口，煙從頂上慢慢冒。', '#e8662a', 3.2);
  d(O.YB_LOGS, '待燒的木頭', '截成一樣長的硬木。', '#9a6844'); d(O.YB_SPRING, '溫泉眼', '石頭圍出來的一池熱水，白煙直往上冒。', '#5aa2d6');
  d(O.YB_FOX, '石狐小龕', '小小的石龕裡蹲著一隻石狐，脖子上圍著紅布。', '#d04a36', 2.6); d(O.YB_BOAR, '草紮的野豬靶', '稻草紮的野豬，肚子上畫著紅圈。', '#d8bc78');
  d(O.YB_SUGAR, '熬糖灶', '大鍋裡的蔗汁熬成了琥珀色，咕嘟咕嘟冒泡。', '#e8922e', 3.2); d(O.YB_CANE, '一綑甘蔗', '剛砍下來的甘蔗，斷口還在滴汁。', '#7f9a5a');
  d(O.YB_MEDHUT, '瘴邊藥寮', '四根短腳撐起的小寮，簷下掛滿草藥。', '#4c8a48'); d(O.YB_BANYAN, '歇腳榕', '老榕樹垂著一地的鬚根，樹蔭蓋得住半隊人。', '#3b7f47');
  d(O.YB_BENCH, '石凳', '坐得發亮的石凳。', '#b4ad9c'); d(O.YB_FIREFLY, '螢火草坡', '草叢裡一閃一閃，像掉了一地的星。', '#c8f070', 3);
  d(O.YB_JADE, '採玉人的帳', '氈帳前堆著河裡撈上來的石頭，有幾塊透著綠。', '#5aac7a'); d(O.YB_SIEVE, '篩石的木篩', '篩底留著一層細沙。', '#9a6844');
  d(O.YB_WIND, '風馬旗陣', '五色的旗一串一串拉在風口，響個不停。', '#4a78b8'); d(O.YB_STAR, '觀星台', '圓石台上架著一座銅環儀，環環相套。', '#d8a848', 2.4);
  d(O.YB_STOVE, '雪線茶灶', '石頭擋著風，銅壺蹲在火上。', '#c07c44', 3.2); d(O.YB_SHELL, '曬貝場', '竹蓆上排滿撬開的貝，海風一吹又鹹又甜。', '#f0d8c0');
  d(O.YB_WRECK, '擱淺的船板', '不知哪條船的半邊肚子，一隻螃蟹從縫裡往外看。', '#7a5a3a'); d(O.YB_MECH, '試機台', '木軌上架著一隻機關鳥，齒輪喀喀地轉。', '#c07c42');
  d(O.YB_TIDE, '夜光潮池', '退潮留下的一窪水，手一攪就亮起藍光。', '#6ae0f0', 3.4); d(O.YB_BUCKET, '魚桶', '桶口露出幾條魚尾巴。', '#8fb4c8');
  d(O.YB_M_FISH, '十身魚的冰窗', '冰面透得像一扇窗，底下有好大一團影子慢慢轉。', '#4a90b8', 2.8); d(O.YB_M_CROW, '日烏石臺', '石臺上刻著一隻三隻腳的烏鴉，臉朝著東邊。', '#f0a040', 2.6);
  d(O.YB_M_NEST, '畢方巢岩', '紅岩頂上一個大巢，巢邊的石頭都燻黑了。', '#c2402e', 2.6); d(O.YB_M_PEI, '育沛灘', '潮水退下去，礁石縫裡有一點一點的蜜色。', '#f0b040');
  d(O.YB_M_DI, '渾沌石', '一塊圓滾滾的石頭，紅得像丹砂，摸起來是溫的。', '#d8683a', 3); d(O.YB_M_BELL, '沉船鐘', '斷掉的桅杆插在礁石裡，上頭還掛著船鐘。', '#c8983c', 2.6);
  d(O.YB_FALL, '倒在路邊的竹子', '一大叢竹子連根翻倒。', '#8aa256'); d(O.YB_LOST, '掉在路邊的包袱', '捆得很仔細的包袱，沒有人在旁邊。', '#4a78b8');
  d(O.YB_SHELTER, '油布棚', '兩根竿子撐起一塊油布，底下是乾的。', '#c89a5a', 2.6); d(O.YB_ROCKS, '滾下來的石頭', '坡上滾下來的石頭堆在路邊。', '#918e9c');
  d(O.YB_GEESE, '佔路的鵝', '幾隻大白鵝伸長了脖子，誰來都不讓。', '#f0eadc'); d(O.YB_APE, '搶東西的猴子', '抱著一個包袱，對你齜牙。', '#a87448');
  d(O.YB_YAK, '坐下的犛牛', '犛牛坐在地上，嚼著草，不打算走。', '#4a3a34'); d(O.YB_CAIRN, '塌了的石堆', '轉山人疊的祈福石，塌了半邊。', '#b4ad9c');
  d(O.YB_SEABOX, '沖上來的箱子', '箱子長了一層藤壺，鎖頭鏽死了。', '#7a5a3a'); d(O.YB_MMULE, '卡住的機關騾', '木頭騾子抬著一隻腳，停在半路。', '#c07c42');
  d(O.YB_NET, '曬在路邊的漁網', '漁網纏成一團。', '#4a6a94'); d(O.YB_SLED, '陷住的雪橇', '一邊的滑木整條埋進雪裡。', '#9a6844');
  d(O.YB_FLOOD, '漫過路的水', '山上下來的水漫過了路，不深，可是急。', '#5a9ac8'); d(O.YB_DEER, '分到一半的獵物', '樹枝架上掛著一條鹿腿，旁邊擺著葉子包好的肉。', '#a8382c');
})();
function buildYbSprites() {
  const ms = (fn, n, sn) => { fn.ms = n; if (sn) fn.sn = 1; return fn; };
  // 寬的從本體那格往右蓋；cold：冬天積雪
  const W = (id, w, h, v, f, fn) => { defObj(id, w, h, v, f, fn); OBJSPR[id].ox = 0; };
  const snow = (id, fn, n) => ms((g, v, f) => { fn(g, v, f); if (SEASON === 3) snowCap(g.canvas, id); }, n || 0, 1);
  const SN = ['#a9bccb', '#cfdce6', '#e6eef3', '#f6fbfd', '#ffffff'], WH = ramp('#efe8d8'), MEAT = ramp('#b8483c'), BAM = CC_BAM, ST = CC_STRAW, DARK = '#241c30', GLOW = ['#e8922e', '#ffc64e', '#fff0b4'];
  const eye = (g, x, y) => { R(g, OUT, x, y, 1, 2); R(g, '#fff6ea', x, y, 1, 1); };
  const steam = (g, xs, y, f) => xs.forEach((x, i) => ccWisp(g, x, y - (i % 2) * 2, f + i, 'rgba(244,248,250,.6)'));
  const kettle = (g, x, y, T) => { ccL(g, (q) => { ddPot(q, x + 4, y + 2, [6, 8, 8, 8, 6], T); R(q, T[3], x + 2, y, 4, 1); R(q, T[1], x + 8, y + 3, 2, 1); R(q, T[2], x + 9, y + 2, 1, 1); }); };

  /* ---------- 北山 ---------- */
  W(O.YB_ICEHOLE, 32, 26, 1, 4, ms((g, v, f) => {
    // 冰面一塊、洞、插在叉上的釣竿、浮漂上下動
    ccL(g, (q) => { for (let y = 12; y < 25; y++) { const k = Math.sqrt(1 - ((y - 18.5) / 6.6) ** 2); R(q, SN[y < 14 ? 4 : 2], Math.round(13 - 12.4 * k), y, Math.round(24.8 * k), 1); } ddBall(q, 13, 18.5, 9.5, 4.6, CCT.ic); }, '#6a8aa4');
    for (let y = 16; y < 22; y++) { const k = Math.round(5.6 * Math.sqrt(1 - ((y - 18.6) / 3.2) ** 2)) || 1; R(g, y < 17 ? '#16293f' : '#1f4060', 13 - k, y, k * 2, 1); }
    R(g, '#4f8fb8', 9 + (f & 1), 20, 4, 1); R(g, '#8cc4e0', 14 - (f & 1), 18, 3, 1); R(g, SN[4], 5, 14, 5, 1); R(g, SN[4], 19, 21, 2, 1);
    ccL(g, (q) => { ddLeg(q, 26, 12, 11, CCT.wd); R(q, CCT.wd[3], 25, 10, 1, 2); R(q, CCT.wd[1], 28, 10, 1, 2); for (let i = 0; i < 17; i++) R(q, CCT.dk[i > 11 ? 4 : 3], 30 - i, 11 - (i * .5 | 0) + (f === 2 && i > 12 ? 1 : 0), 1, 1); });
    const t = f === 2 ? 1 : 0; for (let y = 4 + t; y < 17; y++) R(g, '#e8f2f8', 13, y, 1, 1); R(g, '#d0402e', 12, 16 + t, 3, 1); R(g, '#fff6ea', 12, 17 + t, 3, 1);
  }, 420));
  defObj(O.YB_BUCKET, 16, 18, 1, 2, ms((g, v, f) => { ccSh(g, 2, 15, 12);
    ccL(g, (q) => { const F = [ramp('#8fb4c8'), ramp('#d88a5a'), ramp('#8fb4c8')]; [[4, 2], [7, 0], [10, 3]].forEach(([x, y], i) => { const w = f && i === 1 ? 1 : 0; R(q, F[i][2], x, y + 3, 3, 5); R(q, F[i][4], x, y + 3, 1, 4); R(q, F[i][3], x - 1 + w, y, 2, 2); R(q, F[i][1], x + 2 + w, y, 2, 2); R(q, F[i][2], x, y + 2, 3, 1); }); });
    ccL(g, (q) => { ddPot(q, 8, 7, [12, 12, 12, 12, 10, 10, 10, 10, 8], CCT.wd); ddHoop(q, 2, 9, 12); ddHoop(q, 3, 13, 10); R(q, CCT.wd[4], 3, 7, 9, 1); }); }, 700));
  W(O.YB_IGLOO, 32, 32, 1, 4, ms((g, v, f) => { ccSh(g, 1, 28, 30);
    ccL(g, (q) => { for (let y = 3; y < 29; y++) { const hw = Math.round(14.4 * Math.sqrt(Math.max(0, 1 - ((y < 18 ? 18 - y : 0) / 15.4) ** 2))); for (let i = -hw; i < hw; i++) { const l = i / 15 + (y - 14) / 18; R(q, SN[l < -.75 ? 4 : l < -.05 ? 3 : l < .7 ? 2 : 1], 15 + i, y, 1, 1); } } }, '#5d7690');
    // 雪磚的縫：一圈一圈往上收
    for (const [y, hw, o] of [[24, 14, 0], [19, 14, 4], [14, 13, 1], [9, 10, 3]]) { for (let i = -hw + 1; i < hw - 1; i++) R(g, i > 6 ? '#8fa8bc' : '#b4c8d6', 15 + i, y + (Math.abs(i) > hw - 4 ? -1 : 0), 1, 1); for (let i = -hw + 2 + o; i < hw - 1; i += 7) R(g, '#b4c8d6', 15 + i, y - 4, 1, 4); }
    ccL(g, (q) => { ccArch(q, 8, 14, 14, 15, SN[3]); R(q, SN[4], 11, 14, 7, 1); R(q, SN[1], 20, 18, 2, 11); }, '#5d7690');
    ccArch(g, 10, 17, 10, 12, '#5a2c2a'); ccArch(g, 11, 19, 8, 10, GLOW[0]); ccArch(g, 12, 21 + (f & 1), 6, 8 - (f & 1), GLOW[1]); ccArch(g, 13, 24, 4, 5, GLOW[2]);
    ccWisp(g, 17, 4, f); R(g, SN[4], 4, 27, 3, 1); R(g, SN[4], 24, 28, 4, 1); }, 360));
  W(O.YB_RACK, 32, 32, 1, 4, snow(O.YB_RACK, (g, v, f) => { ccSh(g, 1, 28, 30);
    // 底下一小堆燻火
    ccL(g, (q) => { ccLog(q, 9, 25, 14, 3, CCT.wd); ddBall(q, 9, 27, 2.4, 2, CCT.st); ddBall(q, 23, 27, 2.4, 2, CCT.st); }); ccFire(g, 16, 26, 7, 5, f);
    ccL(g, (q) => { for (const [a, b] of [[4, -1], [27, 1]]) for (let y = 3; y < 28; y++) R(q, CCT.wd[b < 0 ? 3 : 2], a + Math.round((y - 4) * .12 * b), y, 2, 1); ccLog(q, 1, 5, 30, 3, CCT.wd); });
    const s = [0, 1, 0, -1][f]; [[5, 11, 0], [10, 14, 1], [15, 10, 2], [20, 14, 0], [25, 11, 1]].forEach(([x, h, k], i) => { const T = k === 1 ? ramp('#8a3a34') : MEAT; ccL(g, (q) => { for (let j = 0; j < h; j++) { const X = x + (j > h - 5 ? (i % 2 ? s : -s) : 0), w = j < 2 ? 2 : j > h - 2 ? 2 : 4; R(q, T[2], X - (w > 2 ? 1 : 0), 8 + j, w, 1); R(q, T[4], X - (w > 2 ? 1 : 0), 8 + j, 1, 1); R(q, T[1], X - (w > 2 ? 1 : 0) + w - 1, 8 + j, 1, 1); } R(q, '#f4e0d0', x, 10, 1, h - 5); }); });
    ccWisp(g, 8, 24, f); ccWisp(g, 24, 24, f + 2); }, 380));
  // 冰燈：0 圓桶、1 六角塔、2 小魚
  defObj(O.YB_ICELAMP, 16, 24, 3, 4, ms((g, v, f) => { const I = CCT.ic, a = f & 1; ccSh(g, 2, 21, 12);
    ccL(g, (q) => { ddBox(q, 2, 18, 12, 4, SN, 1); if (v === 0) { ddPot(q, 8, 7, [8, 10, 10, 10, 10, 10, 10, 10, 10, 10, 8], I); } else if (v === 1) { ddPot(q, 8, 2, [2, 4, 6, 8, 12, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 12], I); R(q, I[4], 2, 6, 11, 1); } else { ddBall(q, 7, 11, 6, 6, I); R(q, I[3], 12, 7, 3, 3); R(q, I[2], 12, 12, 3, 3); R(q, I[4], 5, 4, 4, 2); } }, '#4a7a9c');
    R(g, a ? '#ffe49a' : '#ffd47a', 5, 10, 5, 6); R(g, '#fff6d8', 6, 12 - a, 3, 4); R(g, '#f0a040', 7, 13, 1, 2); R(g, '#ffffff', 4, 8, 1, 4); if (v === 2) { R(g, OUT, 3, 9, 2, 2); R(g, '#ffffff', 3, 9, 1, 1); } }, 260));

  /* ---------- 東山 ---------- */
  W(O.YB_TEASHED, 32, 34, 1, 2, snow(O.YB_TEASHED, (g, v, f) => { ccSh(g, 1, 30, 30);
    ccL(g, (q) => { for (const x of [2, 28]) dbBamPost(q, x, 8, 23); }); R(g, 'rgba(30,24,40,.32)', 4, 11, 24, 5);
    // 掛著的茶葉袋
    for (const [x, h] of [[8, 5], [22, 6]]) { R(g, ST[1], x + 1, 11, 1, 2); ccL(g, (q) => ddPot(q, x + 1.5, 13, [3, 5, 5, 5, 3].slice(0, h), DDT.st)); }
    ccL(g, (q) => { ddLeg(q, 5, 23, 7, BAM); ddLeg(q, 25, 23, 7, BAM); ddTop(q, 3, 19, 26, 6, DDT.wh); });
    ccL(g, (q) => { ddBall(q, 10.5, 19, 6, 2.8, DDT.st); ddBall(q, 21.5, 19, 6, 2.8, DDT.st); }); ccL(g, (q) => { ddBall(q, 10.5, 17.6, 4.6, 2.8, DDT.gn); ddBall(q, 21.5, 17.6, 4.6, 2.8, DDT.lf); });
    for (const [x, y] of [[8, 16], [12, 17], [10, 15], [19, 16], [23, 17], [21, 15]]) R(g, '#b8e08a', x, y, 2, 1);
    ccL(g, (q) => { for (let i = 0; i < 32; i++) { const y = Math.round(3 + Math.abs(i - 15.5) * .28), n = h2(i >> 1, 3, 9104); R(q, BAM[n < .3 ? 1 : 2], i, y, 1, 7); R(q, BAM[4], i, y, 1, 1); R(q, BAM[3], i, y + 1, 1, 1); if (i % 5 === 0) R(q, BAM[0], i, y + 2, 1, 5); R(q, BAM[1], i, y + 6, 1, i % 3 ? 1 : 2); } R(q, BAM[4], 12, 2, 8, 1); });
    R(g, DDT.lf[3], 28, 7 + f, 3, 2); R(g, DDT.lf[1], 30, 9 + f, 1, 1); }, 900));
  defObj(O.YB_TRAY, 16, 16, 1, 1, (g) => { ccSh(g, 1, 13, 14); ccL(g, (q) => { ddLeg(q, 3, 9, 5, BAM); ddLeg(q, 11, 9, 5, BAM); ddBall(q, 8, 8, 7.4, 4.6, DDT.st); }); g.save(); ddBall(g, 8, 7.6, 5.8, 3.2, DDT.gn); g.restore(); for (const [x, y] of [[5, 6], [8, 5], [10, 7], [6, 8], [9, 9]]) { R(g, '#b8e08a', x, y, 2, 1); R(g, DDT.lf[1], x + 1, y + 1, 1, 1); } });
  W(O.YB_RAFT, 32, 24, 1, 2, ms((g, v, f) => { ccSh(g, 1, 20, 30);
    ccL(g, (q) => { for (let i = 0; i < 6; i++) { const x = 1 + (i % 2), y = 5 + i * 3 - (i ? 0 : 0); ccLog(q, x, y, 29 - (i % 3), 3, BAM); for (let k = 11 + (i % 2) * 3; k < 28; k += 11) { R(q, BAM[0], x + k, y, 1, 3); R(q, BAM[4], x + k + 1, y, 1, 1); } ddBall(q, x + 1, y + 1.5, 1.5, 1.5, DDT.st); } });
    for (const x of [6, 23]) { ccL(g, (q) => { ccLog(q, x - 1, 3, 4, 2, CCT.dk); R(q, CCT.cl[3], x, 5, 2, 18); for (let y = 5; y < 23; y += 3) R(q, CCT.cl[1], x, y, 2, 1); }); }
    ccL(g, (q) => { for (let i = 0; i < 27; i++) R(q, CCT.wd[i & 1 ? 3 : 4], 3 + i, 17 - (i * .42 | 0), 1, 2); }); if (f) R(g, DDT.lf[3], 12, 11, 3, 1); }, 800));
  // 石敢當：獅臉石碑，霧裡眼睛亮
  defObj(O.YB_GANDANG, 18, 34, 1, 4, ms((g, v, f) => { const T = CCT.st, G = CCT.gr; ccSh(g, 1, 31, 16);
    ccL(g, (q) => { ddBox(q, 1, 27, 16, 5, CCT.sl, 1); ddBox(q, 3, 4, 12, 24, T, 3); });
    // 臉：鬃、眉、眼、鼻、牙
    ccL(g, (q) => { for (const [x, y] of [[3, 5], [6, 3], [9, 2.6], [12, 3], [15, 5], [2.4, 9], [15.6, 9], [3, 13], [15, 13]]) ddBall(q, x, y + 1, 2.6, 2.4, T); ddBall(q, 9, 9.4, 6.4, 6.2, T); });
    R(g, T[0], 5, 7, 3, 1); R(g, T[0], 10, 7, 3, 1); R(g, T[4], 5, 6, 2, 1); R(g, T[4], 10, 6, 2, 1);
    const e = f === 3 ? '#8ad0c0' : '#d8fff0'; for (const x of [5, 11]) { R(g, OUT, x - 1, 8, 4, 3); R(g, e, x, 8, 2, 2); R(g, '#ffffff', x, 8, 1, 1); }
    ccL(g, (q) => ddBall(q, 9, 11.6, 1.8, 1.4, T)); R(g, '#7a2a30', 6, 14, 6, 2); R(g, '#fff6ea', 6, 14, 1, 1); R(g, '#fff6ea', 11, 14, 1, 1); R(g, '#fff6ea', 8, 14, 2, 1);
    // 刻的字、苔
    for (const y of [19, 23]) { R(g, '#b0402e', 7, y, 5, 1); R(g, '#b0402e', 9, y - 1, 1, 4); R(g, '#b0402e', 7, y + 2, 2, 1); R(g, '#b0402e', 11, y + 2, 1, 1); }
    R(g, G[3], 3, 25, 3, 2); R(g, G[2], 4, 27, 4, 1); R(g, G[4], 3, 25, 1, 1); R(g, G[3], 12, 28, 4, 1); R(g, G[4], 13, 28, 1, 1); }, 520));
  W(O.YB_PAPER, 32, 32, 1, 4, ms((g, v, f) => { ccSh(g, 1, 28, 30);
    ccL(g, (q) => { for (const x of [1, 28]) dbBamPost(q, x, 3, 26); ccLog(q, 0, 4, 32, 2, BAM); ccLog(q, 0, 16, 32, 2, BAM); });
    for (const [y0, n] of [[6, 0], [18, 1]]) for (let i = 0; i < 3; i++) { const x = 4 + i * 8, h = n ? 9 : 10; ccL(g, (q) => { for (let j = 0; j < h; j++) { const d = j > 2 ? Math.round(Math.sin(j * .5 - f * 1.57 + i) * Math.min(1, j / 5)) : 0; R(q, WH[3], x + d, y0 + j, 7, 1); R(q, WH[4], x + d, y0 + j, 2, 1); R(q, WH[j === h - 1 ? 1 : 2], x + d + 6, y0 + j, 1, 1); if (j === h - 1) R(q, WH[2], x + d, y0 + j, 6, 1); } R(q, DDT.br[3], x + 1, y0 - 1, 1, 2); R(q, DDT.br[3], x + 5, y0 - 1, 1, 2); }, '#6a5848'); R(g, '#d8c8a0', x + 2, y0 + 4 + (i % 2) * 2, 2, 1); R(g, '#c8d8a0', x + 4, y0 + 6 - (i % 2), 1, 1); } }, 420));

  /* ---------- 南山北（青丘、炎州、甘淵） ---------- */
  W(O.YB_CHAR, 32, 34, 1, 4, snow(O.YB_CHAR, (g, v, f) => { const T = ramp('#a87a54'); ccSh(g, 1, 30, 30);
    ccL(g, (q) => { ddPot(q, 16, 3, [6, 8, 8, 8], T); }); R(g, DARK, 13, 3, 6, 2);
    ccL(g, (q) => { for (let y = 7; y < 31; y++) { const hw = Math.round(14.5 * Math.sqrt(Math.max(0, 1 - ((y < 22 ? 22 - y : 0) / 16.5) ** 2))); for (let i = -hw; i < hw; i++) { const l = i / 15 + (y - 17) / 20; R(q, T[l < -.7 ? 4 : l < -.1 ? 3 : l < .65 ? 2 : 1], 16 + i, y, 1, 1); } } });
    // 泥巴的指痕與裂紋
    for (const [x, y, w] of [[7, 14, 4], [20, 12, 5], [5, 22, 3], [25, 20, 3], [23, 26, 4]]) R(g, T[1], x, y, w, 1); for (const [x, y] of [[9, 12], [19, 10], [6, 19]]) R(g, T[4], x, y, 3, 1);
    ccL(g, (q) => { ccArch(q, 10, 17, 12, 14, CCT.sl[2]); R(q, CCT.sl[4], 12, 17, 6, 1); R(q, CCT.sl[1], 20, 20, 2, 11); }); ccArch(g, 12, 20, 8, 11, '#3a1420'); ccFire(g, 16, 31, 8, 10, f);
    ccWisp(g, 14, 3, f, 'rgba(210,206,214,.7)'); ccWisp(g, 18, 2, f + 2, 'rgba(210,206,214,.7)'); }, 300));
  defObj(O.YB_LOGS, 16, 18, 1, 1, snow(O.YB_LOGS, (g) => { ccSh(g, 0, 15, 16); for (const [x, y] of [[3.4, 13], [8, 13], [12.6, 13], [5.6, 8.6], [10.4, 8.6], [8, 4.4]]) ccL(g, (q) => ddLogEnd(q, x, y, 2.7)); }));
  W(O.YB_SPRING, 32, 28, 1, 4, ms((g, v, f) => { const S0 = CCT.st2; ccSh(g, 1, 24, 30);
    ccL(g, (q) => { ddBall(q, 16, 16, 15, 10, S0); }); for (let y = 8; y < 24; y++) { const k = Math.sqrt(Math.max(0, 1 - ((y - 15.6) / 8) ** 2)), w = Math.round(12.4 * k); if (w) { R(g, y < 11 ? '#2f7a94' : y < 17 ? '#4aa8bc' : '#66c4cc', 16 - w, y, w * 2, 1); } }
    R(g, '#bff0ee', 8 + f, 15, 5, 1); R(g, '#bff0ee', 19 - f, 19, 6, 1); R(g, '#9ae0e0', 14 + (f & 1) * 2, 12, 4, 1);
    // 一圈圓石
    ccL(g, (q) => { for (const [x, y, r] of [[4, 11, 3.4], [10, 6.6, 3], [17, 5.4, 3.2], [24, 7, 3], [29, 12, 3], [29, 18.6, 3], [2.8, 17.6, 2.8], [7, 23, 3.4], [14.5, 25, 3], [21.6, 24.6, 3.2]]) ddBall(q, x, y, r, r * .8, S0); });
    // 漂著的木盆與布巾、一顆橘子
    ccL(g, (q) => { ddPot(q, 21, 14 + (f === 2 ? 1 : 0), [8, 8, 6], CCT.wd); }); R(g, '#fff6ea', 18, 13 + (f === 2 ? 1 : 0), 4, 2); R(g, '#e08a3c', 23, 13 + (f === 2 ? 1 : 0), 2, 2);
    steam(g, [9, 15, 21, 26], 11, f); }, 420));
  defObj(O.YB_FOX, 18, 30, 1, 4, snow(O.YB_FOX, (g, v, f) => { const T = CCT.st, X = CCT.st2; ccSh(g, 1, 27, 16);
    ccL(g, (q) => { ddBox(q, 1, 23, 16, 5, CCT.sl, 1); ddBox(q, 2, 9, 14, 15, T, 1); }); ccL(g, (q) => { for (let i = 0; i < 18; i++) { const y = Math.round(4 + Math.abs(i - 8.5) * .45); R(q, CCT.rd[2], i, y, 1, 4); R(q, CCT.rd[4], i, y, 1, 1); R(q, CCT.rd[1], i, y + 3, 1, 1); } R(q, DDT.br[3], 7, 2, 4, 2); });
    ccArch(g, 4, 10, 10, 14, DARK);
    ccL(g, (q) => { const F = ramp('#efe6d2'); ddBall(q, 12.4, 19.4, 1.8, 3, F); ddBall(q, 8.6, 21, 3.4, 2.8, F); R(q, F[3], 5, 10, 2, 4); R(q, F[2], 11, 10, 2, 4); ddBall(q, 9, 14.6, 4.6, 3, F); }); R(g, '#e8a08a', 5, 12, 1, 1); R(g, '#e8a08a', 12, 12, 1, 1);
    R(g, OUT, 6, 14, 2, 1); R(g, OUT, 10, 14, 2, 1); R(g, OUT, 8, 16, 2, 1); R(g, '#d04a36', 6, 18, 6, 2); R(g, '#f08466', 6, 18, 3, 1); R(g, '#d04a36', 7, 20, 2, 1);
    ddWick(g, 2, 24, 3, f); ddWick(g, 14, 24, 3, f + 1); }, 260));
  W(O.YB_BOAR, 32, 28, 1, 1, snow(O.YB_BOAR, (g) => { const T = DDT.st; ccSh(g, 2, 25, 27);
    ccL(g, (q) => { for (const x of [7, 12, 20, 25]) ddLeg(q, x, 19, 7, CCT.wd); }); ccL(g, (q) => { ddBall(q, 17, 14, 12, 8, T); ddBall(q, 6.4, 15, 5, 5, T); ddBox(q, 1, 15, 4, 4, T); R(q, T[3], 5, 7, 2, 4); R(q, T[2], 9, 7, 2, 4); for (let i = 0; i < 7; i++) R(q, T[4], 11 + i * 2, 4 + (i % 2), 1, 3); R(q, T[2], 28, 9, 2, 2); });
    for (let i = 0; i < 16; i++) R(g, T[i % 3 ? 1 : 4], 8 + (i * 7) % 19, 9 + (i * 5) % 11, 3, 1); for (const x of [11, 26]) R(g, '#a8442e', x, 8, 1, 12);
    [[5, '#fff6ea'], [4, '#d8503c'], [2.6, '#fff6ea'], [1.4, '#d8503c']].forEach(([r, c]) => { for (let y = Math.floor(-r); y < r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (y + .5) ** 2))); if (w) R(g, c, 18 - w, 14 + y, w * 2, 1); } });
    ccL(g, (q) => { for (let i = 0; i < 7; i++) R(q, CCT.wd[3], 19 + i, 12 - i, 1, 1); R(q, '#fff6ea', 25, 4, 2, 2); R(q, '#d8503c', 26, 6, 2, 1); });
    eye(g, 6, 13); R(g, '#fff6ea', 3, 14, 1, 2); R(g, OUT, 1, 16, 1, 1); R(g, OUT, 3, 17, 1, 1); }));

  /* ---------- 南山南（招搖、鎮南） ---------- */
  W(O.YB_SUGAR, 32, 34, 1, 4, ms((g, v, f) => { const B = CCT.br, A = ramp('#d8842a'); ccSh(g, 1, 30, 30);
    ccL(g, (q) => { for (const x of [1, 29]) dbBamPost(q, x, 8, 22); }); R(g, 'rgba(30,24,40,.3)', 3, 10, 26, 4);
    ccL(g, (q) => { ddBox(q, 4, 21, 24, 10, B, 2); for (let y = 23; y < 30; y += 3) { R(q, B[1], 5, y, 22, 1); for (let x = 6 + (y % 2) * 3; x < 27; x += 6) R(q, B[1], x, y + 1, 1, 2); } });
    ccArch(g, 12, 23, 8, 8, '#2a1420'); ccFire(g, 16, 31, 7, 7, f);
    ccL(g, (q) => { ddPot(q, 16, 17, [24, 24, 22, 18], CCT.ir); R(q, CCT.ir[4], 5, 17, 20, 1); }); R(g, A[2], 6, 18, 20, 2); R(g, A[4], 7 + f * 2, 18, 4, 1); R(g, A[3], 18 - f, 19, 5, 1); for (let i = 0; i < 3; i++) R(g, '#ffe8a0', 8 + ((i * 6 + f * 3) % 16), 17 + (i & 1), 2, 1);
    // 長勺
    ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, CCT.wd[3], 21 + (i * .7 | 0), 17 - i, 2, 1); }); steam(g, [9, 15, 20], 16, f);
    ccL(g, (q) => { for (let i = 0; i < 32; i++) { const y = Math.round(3 + Math.abs(i - 15.5) * .2), n = h2(i, 5, 9114); R(q, ST[n < .3 ? 1 : 2], i, y, 1, 6 + (n > .6 ? 1 : 0)); R(q, ST[4], i, y, 1, 2); if (n > .5) R(q, ST[1], i, y + 4, 1, 1); } R(q, ST[3], 11, 2, 10, 2); }); }, 320));
  defObj(O.YB_CANE, 16, 30, 1, 1, (g) => { ccSh(g, 2, 27, 12); ccL(g, (q) => { for (const [x, y, d] of [[3, 6, -1], [6, 3, 0], [9, 4, 0], [12, 7, 1]]) { for (let j = y; j < 28; j++) { const X = x + Math.round((14 - j) * .1 * d), T = x % 2 ? ramp('#8a5a7a') : ramp('#8aa256'); R(q, T[2], X, j, 3, 1); R(q, T[4], X, j, 1, 1); R(q, T[1], X + 2, j, 1, 1); if ((j + x) % 5 === 0) R(q, T[0], X, j, 3, 1); } } }); ccL(g, (q) => { for (const [x, y, d] of [[2, 6, -1], [7, 1, -1], [9, 2, 1], [13, 6, 1]]) for (let i = 0; i < 5; i++) R(q, DDT.lf[i < 2 ? 4 : 3], x + i * d, y + (i > 2 ? i - 2 : 0), 1, 2); }); R(g, OUT, 2, 17, 13, 4); R(g, CCT.cl[3], 3, 18, 11, 2); R(g, CCT.cl[4], 3, 18, 5, 1); });
  W(O.YB_MEDHUT, 32, 36, 1, 2, ms((g, v, f) => { ccSh(g, 2, 32, 28);
    ccL(g, (q) => { for (const x of [4, 13, 25]) ddLeg(q, x, 26, 7, CCT.dk); }); ccL(g, (q) => { ccPlank(q, 3, 11, 26, 14, CCT.wd, 5, 91); ccLog(q, 1, 24, 30, 3, CCT.wd); });
    ccArch(g, 12, 13, 9, 11, DARK); ccL(g, (q) => { R(q, DDT.gn[2], 12, 12, 9, 5); for (let x = 12; x < 21; x += 3) { R(q, DDT.gn[3], x, 12, 1, 6); R(q, DDT.gn[1], x + 2, 12, 1, 4); } R(q, WH[4], 14, 12, 5, 4); R(q, DDT.lf[1], 16, 12, 1, 4); R(q, DDT.lf[2], 15, 13, 3, 1); });
    // 簷下的藥草、葫蘆
    const sw = f ? 1 : 0; for (const [x, c] of [[4, DDT.lf], [8, DDT.og], [23, DDT.pu]]) { R(g, ST[1], x + 1, 10, 1, 3); ccL(g, (q) => { ddBall(q, x + 1.5 + (x === 8 ? sw : 0), 15, 2, 3, c); }); } ccL(g, (q) => { ddBall(q, 27.5, 14 + sw, 1.6, 1.6, DDT.og); ddBall(q, 27.5, 17.4 + sw, 2.4, 2.4, DDT.og); });
    ccL(g, (q) => { for (let i = 0; i < 32; i++) { const y = Math.round(2 + Math.abs(i - 15.5) * .34), n = h2(i >> 1, 7, 9116); R(q, DDT.lf[n < .35 ? 1 : 2], i, y, 1, 6); R(q, DDT.lf[4], i, y, 1, 1); R(q, DDT.lf[3], i, y + 1, 1, 1); if (i % 6 === 2) R(q, DDT.lf[0], i, y + 2, 1, 4); R(q, DDT.lf[1], i, y + 6, 1, i % 4 < 2 ? 1 : 0); } });
    ccL(g, (q) => { for (let i = 0; i < 3; i++) R(q, CCT.wd[3], 14, 27 + i * 2, 6, 1); R(q, CCT.wd[2], 13, 26, 1, 7); R(q, CCT.wd[1], 20, 26, 1, 7); }); }, 700));
  // 老榕樹：寬的冠、垂下來的氣根、粗幹（只有幹那一格擋路）
  defObj(O.YB_BANYAN, 64, 64, 1, 2, ms((g, v, f) => { const T = ramp('#8a6a52'), C = [['#28503f', '#34704a', '#4a9450', '#76bc5e', '#a4dc7a'], ['#244a44', '#2f6650', '#438858', '#6aac62', '#94cc7c']]; ccSh(g, 14, 60, 36);
    ccL(g, (q) => { dbLimb(q, [[24, 61], [27, 54], [29, 42], [24, 30]], 7, 5, T); dbLimb(q, [[33, 61], [32, 50], [33, 40], [38, 28]], 10, 5, T); dbLimb(q, [[41, 61], [38, 54], [35, 44]], 6, 4, T); });
    for (const x of [28, 31, 35]) R(g, T[0], x, 44, 1, 10); R(g, T[4], 29, 46, 1, 7);
    // 氣根
    for (const [x, y0, y1] of [[9, 34, 47], [13, 36, 54], [18, 36, 49], [46, 36, 53], [51, 35, 47], [55, 32, 43]]) for (let y = y0; y < y1; y++) { const d = y > y1 - 6 && f ? 1 : 0; R(g, OUT, x - 1 + d, y, 3, 1); R(g, T[3], x + d, y, 1, 1); }
    ccL(g, (q) => { dbCrown(q, 14, 25, 13, 12, C[1], 3); dbCrown(q, 50, 24, 13, 12, C[1], 5); dbCrown(q, 32, 17, 21, 15, C[0], 1); dbCrown(q, 32, 29, 17, 9, C[1], 7); });
    // 枝上繫的紅布條
    for (const [x, y] of [[20, 35], [43, 36]]) { R(g, OUT, x - 1, y - 1, 4, 8); R(g, '#d04a36', x, y, 2, 6); R(g, '#f08466', x, y, 1, 4); } }, 1200));
  defObj(O.YB_BENCH, 16, 12, 1, 1, (g) => { ccSh(g, 0, 9, 16); ccL(g, (q) => { ddBox(q, 2, 5, 4, 5, CCT.st2); ddBox(q, 10, 5, 4, 5, CCT.st2); ddBox(q, 0, 2, 16, 4, CCT.st2, 1); }); R(g, CCT.st2[4], 2, 3, 6, 1); });
  W(O.YB_FIREFLY, 32, 26, 1, 4, ms((g, v, f) => { const T = DDT.lf; ccSh(g, 1, 23, 30);
    ccL(g, (q) => { for (let i = 0; i < 15; i++) { const x = 2 + i * 2, h = 8 + (h2(i, 1, 9119) * 9 | 0), d = i < 5 ? -1 : i > 9 ? 1 : 0; for (let j = 0; j < h; j++) { const X = x + (j > h * .6 ? d : 0); R(q, T[j > h - 3 ? 4 : i % 3 ? 2 : 3], X, 23 - j, 2, 1); R(q, T[1], X + 1, 23 - j, 1, j < 4 ? 1 : 0); } } });
    for (const [x, y] of [[6, 14], [19, 16], [26, 13]]) ddFlower(g, x, y, '#d8c8f4');
    [[4, 6], [10, 11], [15, 3], [21, 8], [28, 5], [13, 18], [24, 19]].forEach(([x, y], i) => { const a = (f + i) % 4, X = x + [0, 1, 1, 0][a], Y = y + [0, 0, -1, -1][a]; if (a === 3) return; R(g, a === 1 ? '#b8e060' : '#7aa848', X - 1, Y, 4, 2); R(g, a === 1 ? '#b8e060' : '#7aa848', X, Y - 1, 2, 4); R(g, '#f8ffc8', X, Y, 2, 2); }); }, 420));

  /* ---------- 崑崙 ---------- */
  W(O.YB_JADE, 32, 34, 1, 2, snow(O.YB_JADE, (g, v, f) => { const T = ramp('#c8b08a'); ccSh(g, 1, 30, 30);
    ccL(g, (q) => { for (let y = 3; y < 29; y++) { const hw = Math.min(13, Math.round((y - 2) * .62)); for (let i = -hw; i < hw; i++) { const l = i / 13; R(q, T[l < -.6 ? 4 : l < .1 ? 3 : l < .65 ? 2 : 1], 13 + i, y, 1, 1); } } R(q, CCT.wd[3], 11, 0, 1, 4); R(q, CCT.wd[2], 14, 0, 1, 4); });
    for (const y of [12, 20]) { const hw = Math.min(12, Math.round((y - 2) * .62) - 1); for (let i = -hw; i < hw; i++) { R(g, DDT.lq[2], 13 + i, y, 1, 2); if (i % 4 === 0) R(g, DDT.yl[3], 13 + i, y, 1, 2); } }
    ccL(g, (q) => { for (let j = 0; j < 14; j++) { const w = 1 + (j * .32 | 0); R(q, DARK, 13 - w, 15 + j, w * 2, 1); } }); R(g, T[4], 7, 24, 2, 5); R(g, T[4], 8, 21, 1, 4);
    // 玉石堆
    const J = DDT.jd, S0 = CCT.st; ccL(g, (q) => { ddBall(q, 20, 28, 3.4, 3, S0); ddBall(q, 28, 28, 3.4, 3, S0); ddBall(q, 24, 24.4, 3.8, 3.2, J); ddBall(q, 24, 29, 3, 2.4, J); }); R(g, '#e8fff0', 22, 22, 2, 1); R(g, f ? '#ffffff' : J[4], 26, 23, 1, 1); R(g, J[4], 19, 26, 2, 1); R(g, J[3], 28, 27, 2, 1); }, 700));
  defObj(O.YB_SIEVE, 16, 20, 1, 1, (g) => { ccSh(g, 1, 17, 14); ccL(g, (q) => { ddLeg(q, 2, 9, 9, CCT.wd); ddLeg(q, 12, 9, 9, CCT.wd); }); ccL(g, (q) => { ddBox(q, 0, 4, 16, 8, CCT.wd, 1); }); R(g, '#8a7a5a', 2, 6, 12, 4); for (let x = 3; x < 14; x += 2) R(g, '#5a4a38', x, 6, 1, 4); for (const y of [7, 9]) R(g, '#5a4a38', 2, y, 12, 1); ccL(g, (q) => { ddBall(q, 6, 6.6, 2.2, 1.8, CCT.st); ddBall(q, 10.5, 7, 2, 1.6, DDT.jd); }); });
  W(O.YB_WIND, 48, 44, 1, 4, snow(O.YB_WIND, (g, v, f) => { const S0 = CCT.st2, C = ['#4a86c8', '#f4f0e4', '#d0483a', '#5aa05a', '#ecc04a'].map(ramp); ccSh(g, 14, 40, 20); ccSh(g, 0, 40, 6); ccSh(g, 42, 40, 6);
    ccL(g, (q) => { ddLeg(q, 23, 2, 32, CCT.wd); ddLeg(q, 2, 16, 25, CCT.wd); ddLeg(q, 44, 16, 25, CCT.wd); ddBall(q, 24, 2.4, 2, 2, DDT.br); });
    ccL(g, (q) => { for (const [x, y, r] of [[18, 38, 4], [25, 39, 4], [31, 38, 4], [21, 33, 3.8], [28, 33.4, 3.6], [24.5, 29, 3.2]]) ddBall(q, x, y, r, r * .78, S0); });
    // 兩串旗：從桿頂往兩邊垂
    for (const d of [-1, 1]) for (let r = 0; r < 2; r++) { const y0 = 5 + r * 11, y1 = 19 + r * 10; for (let i = 0; i <= 20; i++) { const t = i / 20, y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * 3.14) * 3); R(g, '#4a3a38', 24 + d * (i + 1), y, 1, 1); }
      for (let i = 0; i < 4; i++) { const t = (i * 5 + 3) / 20, x = 24 + d * (i * 5 + 3), y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * 3.14) * 3), T = C[(i + r * 2 + (d > 0 ? 1 : 0)) % 5], s = Math.round(Math.sin(f * 1.57 + i * 1.3 + r) * 1); ccL(g, (q) => { for (let j = 0; j < 6; j++) { const X = Math.min(x, x + d * 3) + (j > 2 ? s : 0); R(q, T[2], X, y + 1 + j, 4, 1); R(q, T[4], X, y + 1 + j, 1, 1); R(q, T[1], X + 3, y + 1 + j, 1, 1); } }); } } }, 240));
  W(O.YB_STAR, 32, 40, 1, 4, ms((g, v, f) => { const S0 = CCT.st, B = DDT.br; ccSh(g, 0, 36, 32);
    ccL(g, (q) => { for (let y = 25; y < 38; y++) { const k = y < 31 ? Math.sqrt(1 - ((31 - y) / 7) ** 2) : 1, hw = Math.round(15 * k * (y > 35 ? .92 : 1)); for (let i = -hw; i < hw; i++) R(q, y < 31 ? S0[i < -4 ? 4 : i < 8 ? 3 : 2] : S0[i < -8 ? 3 : i < 6 ? 2 : 1], 16 + i, y, 1, 1); } });
    for (let i = 0; i < 10; i++) R(g, i % 2 ? '#8fd0f0' : S0[1], 4 + i * 2.6 | 0, 33 + (i === 0 || i === 9 ? -1 : 0), 1, 2); R(g, S0[1], 7, 28, 18, 1);
    ccL(g, (q) => { ddPot(q, 16, 23, [4, 4, 6, 8], B); });
    // 銅環儀：外環、斜環（換格傾角不同）、中間一顆星
    const ring = (rx, ry, a, T) => ccL(g, (q) => { for (let i = 0; i < 72; i++) { const t = i * Math.PI / 36, u = Math.cos(t) * rx, w = Math.sin(t) * ry; R(q, T[Math.sin(t) < -.2 ? 4 : Math.cos(t) > .4 ? 1 : 3], Math.round(15.5 + u * Math.cos(a) - w * Math.sin(a)), Math.round(12.5 + u * Math.sin(a) + w * Math.cos(a)), 2, 1); } });
    ring(10, 10.4, 0, B); ring(9.6, [2.6, 3.8, 5, 3.8][f], .5, DDT.cu); ring(9.2, 2.2, -.45, B);
    R(g, '#8fd0f0', 14, 11, 5, 4); R(g, '#8fd0f0', 15, 10, 3, 6); R(g, '#ffffff', 15, 12, 3, 2); R(g, '#ffffff', 16, 11, 1, 4); const s = [[3, 4], [27, 6], [5, 18], [28, 17]][f]; R(g, '#d8f0ff', s[0], s[1], 1, 3); R(g, '#d8f0ff', s[0] - 1, s[1] + 1, 3, 1); }, 480));
  W(O.YB_STOVE, 32, 28, 1, 4, snow(O.YB_STOVE, (g, v, f) => { const S0 = CCT.sl, C = DDT.cu; ccSh(g, 1, 24, 30);
    // 擋風的石牆（後面）、火、銅壺、木碗
    ccL(g, (q) => { for (const [x, y, r] of [[4, 20, 4], [4.6, 13, 4], [11, 9.6, 4], [18, 8.6, 4.2], [25, 10, 4], [28, 16, 3.6], [28.4, 21.4, 3.4]]) ddBall(q, x, y, r, r * .9, S0); });
    ccL(g, (q) => { ccLog(q, 9, 21, 14, 3, CCT.wd); }); ccFire(g, 16, 23, 11, 9, f); ccL(g, (q) => { for (const x of [8, 23]) ddBall(q, x, 21, 2.6, 3, CCT.st); });
    kettle(g, 12, 8, C); R(g, C[4], 14, 11, 2, 1); steam(g, [22, 17], 9, f); }, 300));

  /* ---------- 海外 ---------- */
  W(O.YB_SHELL, 32, 26, 1, 1, (g) => { ccSh(g, 1, 22, 30); ccL(g, (q) => { for (const x of [3, 26]) ddLeg(q, x, 17, 6, BAM); ddWeave(q, 0, 4, 32, 15, DDT.st, 1); R(q, DDT.st[1], 1, 18, 30, 1); });
    const sh = (x, y, T) => ccL(g, (q) => { R(q, T[2], x + 1, y, 4, 1); R(q, T[3], x, y + 1, 6, 2); R(q, T[2], x + 1, y + 3, 4, 1); R(q, T[1], x + 2, y + 4, 2, 1); R(q, T[4], x + 1, y + 1, 1, 2); R(q, T[1], x + 3, y + 1, 1, 2); });
    const A = [ramp('#f0b8a0'), ramp('#f4ead4'), ramp('#d89ac0')]; [[3, 5, 0], [10, 4, 1], [17, 5, 2], [24, 4, 0], [3, 12, 1], [10, 11, 2], [17, 12, 0], [24, 11, 1]].forEach(([x, y, i]) => sh(x, y, A[i])); R(g, '#ffffff', 12, 6, 2, 1); });
  W(O.YB_WRECK, 32, 30, 1, 4, ms((g, v, f) => { const T = ramp('#8a6a4a'); ccSh(g, 1, 26, 30);
    // 半截船殼：一排肋骨、斷開的板
    ccL(g, (q) => { for (const [x, h] of [[4, 15], [11, 20], [18, 17], [25, 12]]) for (let j = 0; j < h; j++) R(q, T[j > h - 3 ? 4 : 3], x + Math.round((j / h) ** 2 * 4), 24 - j, 2, 1); });
    ccL(g, (q) => { [[1, 21, 30, 5], [2, 16, 25, 4], [5, 11, 16, 4]].forEach(([x, y, w, h], i) => { for (let k = 0; k < w; k++) { const e = k > w - 4 ? h2(k, i, 9126) * 3 | 0 : 0; R(q, T[2], x + k, y + e, 1, h - e); R(q, T[4], x + k, y + e, 1, 1); R(q, T[1], x + k, y + h - 1, 1, 1); } for (let k = 4; k < w - 4; k += 8) R(q, CCT.ir[1], x + k, y + 2, 1, 1); }); });
    R(g, DARK, 12, 17, 9, 4); R(g, CCT.gr[2], 2, 24, 7, 2); R(g, CCT.gr[4], 3, 24, 3, 1); R(g, CCT.gr[3], 22, 20, 4, 1);
    // 探頭的螃蟹
    const C = ramp('#e0603c'), y = f === 1 || f === 2 ? 15 : 16; ccL(g, (q) => { ddBall(q, 16.5, y + 3, 3.8, 2.6, C); R(q, C[3], 14, y - 1, 1, 2); R(q, C[2], 18, y - 1, 1, 2); ddBall(q, 11.4, y + 1 - (f === 2 ? 1 : 0), 1.6, 1.6, C); ddBall(q, 21.6, y + 1, 1.6, 1.6, C); }); R(g, '#ffffff', 14, y - 1, 1, 1); R(g, '#ffffff', 18, y - 1, 1, 1); R(g, OUT, 15, y + 3, 1, 1); R(g, OUT, 18, y + 3, 1, 1); }, 640));
  W(O.YB_MECH, 32, 36, 1, 4, ms((g, v, f) => { const B = DDT.br; ccSh(g, 1, 32, 30);
    ccL(g, (q) => { for (const [x, h] of [[3, 8], [15, 13], [27, 18]]) ddLeg(q, x, 33 - h, h, CCT.wd); for (let i = 0; i < 31; i++) { R(q, CCT.wd[3], i, 25 - (i * .34 | 0), 1, 1); R(q, CCT.wd[2], i, 26 - (i * .34 | 0), 1, 2); R(q, CCT.wd[1], i, 28 - (i * .34 | 0), 1, 1); } });
    // 機關鳥：圓身、銅翅、發條
    const w = [0, -2, -3, -1][f], M = ramp('#c88a58'); ccL(g, (q) => { ddBall(q, 15, 15, 7, 5.6, M); ddBall(q, 22.4, 10.6, 4.2, 3.9, M); R(q, B[3], 26, 11, 4, 2); R(q, B[1], 26, 12, 3, 1); R(q, M[2], 5, 13, 5, 2); R(q, M[3], 4, 11, 4, 2); });
    ccL(g, (q) => { for (let i = 0; i < 9; i++) { R(q, B[i % 3 === 0 ? 1 : 3], 9 + i, 12 + Math.round(w * (1 - i / 9)) - (i < 5 ? 1 : 0), 1, 5 - (i > 6 ? 1 : 0)); R(q, B[4], 9 + i, 12 + Math.round(w * (1 - i / 9)) - (i < 5 ? 1 : 0), 1, 1); } });
    ccL(g, (q) => ddBall(q, 23.4, 10, 1.8, 1.8, DDT.wt)); R(g, OUT, 23, 9, 1, 2); R(g, M[1], 13, 19, 5, 1); ccL(g, (q) => { R(q, B[2], 14, 5, 1, 5); R(q, B[3], f & 1 ? 13 : 11, 3, f & 1 ? 3 : 7, 2); });
    ddGear(g, 7, 30, 3.6, f, B); ddGear(g, 21, 28.5, 4.4, f + 1, DDT.cu); }, 260));
  W(O.YB_TIDE, 32, 24, 1, 4, ms((g, v, f) => { const S0 = CCT.sl; ccL(g, (q) => { ddBall(q, 16, 13, 15, 9, S0); }); for (let y = 6; y < 21; y++) { const w = Math.round(12.6 * Math.sqrt(Math.max(0, 1 - ((y - 13) / 7.4) ** 2))); if (w) R(g, y < 9 ? '#123a5c' : '#175a80', 16 - w, y, w * 2, 1); }
    // 亮起來的水：一圈漣漪往外走
    for (let k = 0; k < 2; k++) { const r = 3 + ((f + k * 2) % 4) * 2.8, c = ['#d8ffff', '#8af4ff', '#4ac8ec', '#2a90c0'][(f + k * 2) % 4]; for (let i = 0; i < 40; i++) { const t = i * Math.PI / 20, x = Math.round(16 + Math.cos(t) * r), y = Math.round(13 + Math.sin(t) * r * .55); if (((x + .5 - 16) / 12) ** 2 + ((y + .5 - 13) / 7) ** 2 < .92) R(g, c, x, y, 1, 1); } }
    for (const [x, y, i] of [[8, 10, 0], [22, 9, 1], [11, 17, 2], [24, 15, 3]]) R(g, (f + i) % 4 < 2 ? '#e8ffff' : '#5ad8f4', x, y, 1, 1);
    ccL(g, (q) => { for (const [x, y, r] of [[3, 9, 2.6], [28, 8, 2.8], [5, 19, 2.8], [26.6, 19.4, 3], [14, 21.4, 2.6]]) ddBall(q, x, y, r, r * .8, S0); }); ccL(g, (q) => { const C = ramp('#f08a5a'); R(q, C[3], 26, 15, 2, 2); R(q, C[3], 25, 17, 4, 1); R(q, C[2], 25, 18, 1, 1); R(q, C[2], 28, 18, 1, 1); R(q, C[4], 26, 16, 1, 1); }); }, 300));

  buildYbMains(W, ms, snow, SN); buildYbRoad(W, ms, snow, SN);
}
/* ---------- 主打地點：v 0 平常、1 等到了 ---------- */
function buildYbMains(W, ms, snow, SN) {
  const DARK = '#241c30', S0 = CCT.st;
  W(O.YB_M_FISH, 48, 40, 2, 4, ms((g, v, f) => { // 冰窗
    ccL(g, (q) => { for (let y = 8; y < 39; y++) { const k = Math.sqrt(Math.max(0, 1 - ((y - 23.5) / 15.8) ** 2)), w = Math.round(23.4 * k); R(q, SN[y < 12 ? 4 : y < 30 ? 3 : 2], 24 - w, y, w * 2, 1); } }, '#5d7690');
    for (let y = 12; y < 35; y++) { const w = Math.round(19.4 * Math.sqrt(Math.max(0, 1 - ((y - 23.5) / 11.8) ** 2))); if (w) R(g, y < 16 ? '#4a86a8' : y < 28 ? '#3a7298' : '#4a90b4', 24 - w, y, w * 2, 1); }
    const F = v ? ramp('#5a8ac0') : ['#24506e', '#2a5a7a', '#2a5a7a', '#306486', '#306486'], cy = v ? 21 : 23, A = Math.sin(f * 1.57);
    // 一個頭、十條身子扇形散開
    const fan = (q) => { for (let i = 0; i < 10; i++) { const a = -1.15 + i * 2.3 / 9, n = 15; for (let j = 0; j < n; j++) { const x = 19 + j * Math.cos(a), y = cy + j * Math.sin(a) * .72 + Math.sin(j * .5 + f * 1.57 + i) * .7, r = j < 11 ? 2 : j === 11 ? 1 : 3; R(q, F[j > 10 ? 3 : i % 2 ? 2 : 1], Math.round(x), Math.round(y - r / 2), 1, r); if (r === 2 && i % 2) R(q, F[3], Math.round(x), Math.round(y - 1), 1, 1); } } ddBall(q, 15, cy, 6.6, 5.6, F); };
    if (v) { ccL(g, fan); R(g, '#fff6ea', 10, cy - 3, 3, 3); R(g, OUT, 10, cy - 2, 2, 2); R(g, '#e8a0a0', 13, cy + 2, 2, 1); R(g, OUT, 8, cy + 2, 3, 1); R(g, '#d8f0ff', 14, cy - 5, 3, 1); for (const [x, y] of [[6, 14], [40, 13], [43, 27], [8, 32]]) { const d = (f + x) % 4; R(g, '#e8f8ff', x, y - d, 2, 2); } }
    else { fan(g); R(g, '#8fc0d8', 11, cy - 2, 1, 1); R(g, '#a8d4e8', 28 + (f & 1), 15, 7, 1); R(g, '#a8d4e8', 12, 31, 5, 1); R(g, '#c8e8f4', 33, 17, 4, 1); for (const [x, y, n] of [[34, 28, 6], [38, 24, 4]]) for (let i = 0; i < n; i++) R(g, '#d8f0f8', x + i, y - (i >> 1), 1, 1); }
    // 邊上的冰柱
    ccL(g, (q) => { for (const [x, y, h] of [[2, 14, 9], [5, 11, 7], [42, 12, 10], [45, 17, 7]]) { R(q, CCT.ic[3], x, y - h + 6, 2, h); R(q, CCT.ic[4], x, y - h + 6, 1, h); R(q, CCT.ic[2], x + 1, y - h + 5, 1, 1); } }, '#4a7a9c'); }, 420));
  W(O.YB_M_CROW, 48, 46, 2, 4, ms((g, v, f) => { const T = CCT.st2; ccSh(g, 1, 42, 46);
    if (v) { // 烏身後的日輪
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + (f & 1) * .26, r = 17; R(g, '#f8b03c', Math.round(24 + Math.cos(a) * r) - 1, Math.round(16 + Math.sin(a) * r * .9) - 1, 2, 2); } ddBall(g, 24, 16, 13.4, 13, ['#e8842e', '#f0983a', '#f8b84a', '#fcd070', '#ffe8a0']); }
    ccL(g, (q) => { ddBox(q, 1, 34, 46, 10, T, 1); ddBox(q, 6, 27, 36, 8, T, 1); }); R(g, T[4], 7, 28, 24, 1); for (const x of [12, 24, 35]) R(g, T[1], x, 36, 1, 7); R(g, T[1], 2, 39, 44, 1);
    // 臺面的日紋
    for (let i = 0; i < 5; i++) { R(g, '#d0702e', 10 + i * 6, 31, 3, 2); R(g, '#f0a040', 10 + i * 6, 31, 3, 1); }
    const C = v ? ramp('#6a4a5a') : T, fl = v ? [0, 1, 2, 1][f] : 0;
    ccL(g, (q) => { for (const x of [19, 23, 27]) { R(q, v ? DDT.yl[3] : C[2], x, 23, 1, 5); R(q, v ? DDT.yl[2] : C[1], x - 1, 27, 3, 1); } ddBall(q, 24, 17, 8, 7.6, C); ddBall(q, 17, 10, 5.4, 5, C); R(q, v ? DDT.yl[3] : C[3], 9, 10, 4, 2); R(q, v ? DDT.yl[1] : C[1], 10, 12, 3, 1); for (let i = 0; i < 7; i++) R(q, C[i % 2 ? 1 : 2], 30 + i, 17 + (i >> 1), 1, 4); });
    ccL(g, (q) => { for (let i = 0; i < 9; i++) { R(q, C[i % 3 ? 3 : 1], 22 + i, 13 - Math.round(fl * i * .5), 1, 7 - (i >> 1)); R(q, C[4], 22 + i, 13 - Math.round(fl * i * .5), 1, 1); } });
    R(g, v ? '#fff6ea' : T[4], 15, 8, 3, 3); R(g, OUT, 15, 9, 2, 2); if (v) { R(g, '#ffffff', 15, 9, 1, 1); R(g, '#f0a0a0', 17, 12, 2, 1); } }, 340));
  W(O.YB_M_NEST, 48, 50, 2, 4, ms((g, v, f) => { const K = ramp('#a84a38'), N = CC_STRAW; ccSh(g, 1, 46, 46);
    ccL(g, (q) => { ddBall(q, 12, 40, 11, 8, K); ddBall(q, 36, 40, 11, 8, K); ddBall(q, 24, 36, 16, 11, K); R(q, K[1], 4, 45, 40, 3); }); for (const [x, y, w] of [[10, 38, 5], [30, 40, 6], [20, 43, 5], [36, 35, 4]]) { R(g, K[0], x, y, w, 1); R(g, K[4], x, y + 1, w - 2, 1); } R(g, '#4a2a34', 16, 30, 16, 2);
    if (v) { // 畢方：一隻腳、藍身紅紋、白喙
      const B = ramp('#4a90c8'), up = [0, 1, 2, 1][f]; ccL(g, (q) => { R(q, DDT.rd ? DDT.rd[2] : CCT.rd[2], 24, 22, 2, 8); ddBall(q, 26, 15, 8.6, 7.4, B); R(q, B[2], 17, 5, 4, 10); ddBall(q, 18, 5.6, 4.8, 4.4, B); R(q, '#fff6ea', 9, 5, 5, 2); R(q, '#d8d0c8', 10, 7, 4, 1); for (let i = 0; i < 8; i++) R(q, i % 2 ? CCT.rd[3] : B[1], 33 + i, 13 + (i >> 1) - (f & 1), 1, 4); });
      ccL(g, (q) => { for (let i = 0; i < 10; i++) { R(q, i % 3 === 2 ? CCT.rd[3] : B[3], 23 + i, 12 - Math.round(up * i * .5), 1, 7 - (i >> 1)); R(q, B[4], 23 + i, 12 - Math.round(up * i * .5), 1, 1); } }); ccL(g, (q) => { R(q, CCT.rd[3], 17, 0, 2, 2); R(q, CCT.rd[4], 20, 0, 1, 3); }); R(g, '#fff6ea', 16, 4, 3, 3); R(g, OUT, 16, 5, 2, 2); R(g, '#ffffff', 16, 5, 1, 1); }
    ccL(g, (q) => { for (let y = 25; y < 33; y++) { const w = [11, 13, 14, 14, 13, 12, 10, 8][y - 25]; R(q, N[y < 27 ? 3 : 2], 24 - w, y, w * 2, 1); } for (let i = 0; i < 26; i++) { const x = 10 + (i * 11) % 27, y = 25 + (i * 5) % 7; R(q, N[i % 3 ? 1 : 4], x, y, 4, 1); } for (const [x, y, d] of [[10, 25, -1], [37, 25, 1], [12, 30, -1], [35, 30, 1]]) R(q, N[3], d < 0 ? x - 3 : x, y, 4, 1); });
    if (!v) { R(g, DARK, 15, 25, 18, 2); ccL(g, (q) => { R(q, '#4a90c8', 28, 19, 2, 6); R(q, '#8ac4ec', 28, 18, 1, 5); R(q, CCT.rd[3], 29, 21, 1, 2); }); }
    for (const [x, y] of [[5, 34], [42, 33]]) ccFire(g, x + 1, y + 3, 5, 6, f); }, 300));
  W(O.YB_M_PEI, 48, 32, 2, 4, ms((g, v, f) => { const A = ramp('#f0a83a'); ccL(g, (q) => { ddBall(q, 24, 20, 23, 10, S0); }); for (let y = 13; y < 28; y++) { const w = Math.round(19.4 * Math.sqrt(Math.max(0, 1 - ((y - 20) / 7.8) ** 2))); if (w) R(g, y < 16 ? '#2f7f9c' : '#4aa6b8', 24 - w, y, w * 2, 1); }
    R(g, '#bfeef0', 12 + f * 2, 18, 6, 1); R(g, '#bfeef0', 32 - f * 2, 24, 6, 1);
    ccL(g, (q) => { for (const [x, y, r] of [[5, 13, 5], [13, 8, 5.6], [23, 7, 4.6], [35, 8, 6], [43, 14, 4.6], [4, 23, 4], [44, 24, 4]]) ddBall(q, x, y + 1, r, r * .8, S0); }); for (const [x, y] of [[11, 6], [33, 6], [4, 11]]) R(g, CCT.gr[3], x, y, 4, 1);
    // 育沛：蜜色半透明，水底一小顆一小顆；等到了亮成一大塊
    const peb = v ? [[24, 18, 5.4, 4.6], [14, 21, 2.4, 2], [34, 21, 2.6, 2.2]] : [[17, 20, 2, 1.6], [28, 22, 2.2, 1.8], [34, 18, 1.8, 1.5]]; for (const [x, y, a, b] of peb) { ccL(g, (q) => ddBall(q, x, y, a, b, A), '#8a4a2a'); R(g, '#fff4c8', Math.round(x - a * .4), Math.round(y - b * .5), v && a > 4 ? 3 : 1, 1); }
    if (v) { R(g, '#a85a24', 24, 18, 2, 1); R(g, '#a85a24', 23, 19, 1, 1); const p = [[18, 11], [31, 13], [27, 26], [16, 15]][f]; R(g, '#fff8d8', p[0], p[1] - 1, 1, 3); R(g, '#fff8d8', p[0] - 1, p[1], 3, 1); } }, 420));
  W(O.YB_M_DI, 48, 40, 2, 4, ms((g, v, f) => { const D = ramp('#e07a3e'), Y = ramp('#f0c04a'), hop = v ? [0, 3, 0, 3][f] : 0, tl = v ? [-1, 0, 1, 0][f] : 0; ccSh(g, 9, 36, 30);
    if (v) { // 六隻腳、四片翅
      ccL(g, (q) => { for (let i = 0; i < 6; i++) { const x = 12 + i * 4.4 | 0, l = (i + f) % 2 ? 2 : 0; R(q, D[1], x, 28 - hop, 2, 9 - l); R(q, D[2], x - 1, 36 - hop - l + (hop ? 1 : 0), 4, 2); } });
      const wg = (x, y, d, a) => ccL(g, (q) => { for (let i = 0; i < 8; i++) { const yy = y - Math.round(i * a) - hop; R(q, Y[i % 3 ? 3 : 1], x + i * d, yy, 1, 6 - (i >> 1)); R(q, Y[4], x + i * d, yy, 1, 1); } }); const a = f & 1 ? .9 : .1; wg(11, 15, -1, a); wg(12, 22, -1, a * .4); wg(37, 15, 1, a); wg(36, 22, 1, a * .4); }
    ccL(g, (q) => { ddBall(q, 24 + tl, (v ? 20 : 24) - hop, v ? 13.4 : 14.6, v ? 11.6 : 12, D); }); const oy = (v ? 20 : 24) - hop, ox = 24 + tl;
    // 沒有臉：只有一圈一圈的黃紋
    for (let i = 0; i < 26; i++) { const t = i * .36, r = 1.2 + t * .92; R(g, i > 18 ? Y[2] : Y[3], Math.round(ox + Math.cos(t) * r), Math.round(oy + Math.sin(t) * r * .84), 2, 1); }
    R(g, D[4], ox - 9, oy - 6, 3, 2); if (v) for (const [x, y, k] of [[4, 8, 0], [42, 6, 1], [8, 2, 2], [38, 14, 3]]) { if ((f + k) % 4 > 1) continue; R(g, '#ffe8a0', x, y, 1, 4); R(g, '#ffe8a0', x + 1, y, 2, 1); R(g, '#ffe8a0', x - 1, y + 3, 2, 2); }
    if (!v) { ccL(g, (q) => { for (const [x, y, r] of [[8, 34, 3.4], [40, 34, 3.6], [15, 36, 2.6], [34, 36, 2.6]]) ddBall(q, x, y, r, r * .76, S0); }); for (const [x, y] of [[5, 32], [41, 32]]) R(g, SN[4], x, y, 4, 1); if (SEASON === 3) for (const [x, y, w] of [[17, 12, 11], [14, 14, 5], [29, 14, 4]]) R(g, SN[3], x, y, w, 2); } }, 260));
  W(O.YB_M_BELL, 48, 52, 2, 4, ms((g, v, f) => { const B = DDT.br, T = CCT.dk, a = v ? [-2, 0, 2, 0][f] : 0; ccSh(g, 2, 48, 44);
    ccL(g, (q) => { for (let y = 3; y < 44; y++) { const x = 13 + Math.round((44 - y) * .08); R(q, T[3], x, y, 1, 1); R(q, T[4], x + 1, y, 1, 1); R(q, T[2], x + 2, y, 2, 1); R(q, T[1], x + 4, y, 1, 1); } R(q, T[4], 17, 1, 1, 3); R(q, T[3], 19, 2, 1, 2); ccLog(q, 10, 9, 31, 3, CCT.wd); }); for (const y of [16, 28]) { R(g, CCT.cl[3], 14, y, 5, 1); R(g, CCT.cl[1], 14, y + 1, 5, 1); }
    // 破帆一角
    ccL(g, (q) => { for (let i = 0; i < 8; i++) { const h = 15 - i * 2 + (i % 2); R(q, CCT.cl[i < 3 ? 3 : 2], 3 + i + (f === 1 && i < 3 ? -1 : 0), 12, 1, h); } });
    R(g, OUT, 31, 11, 3, 4); R(g, CCT.cl[2], 32, 11, 1, 4);
    ccL(g, (q) => { for (let y = 0; y < 16; y++) { const w = [4, 8, 10, 12, 12, 13, 13, 14, 14, 14, 15, 15, 16, 18, 20, 20][y], x = 32.5 - w / 2 + Math.round(a * y / 15); for (let i = 0; i < w; i++) { const u = i / w; R(q, B[u < .16 ? 2 : u < .34 ? 4 : u < .55 ? 3 : u < .85 ? 2 : 1], Math.round(x + i), 15 + y, 1, 1); } } }); R(g, B[1], 26 + (a >> 1), 21, 13, 1); R(g, B[1], 24 + a, 27, 17, 1); R(g, '#5aa08a', 36 + a, 23, 3, 2); R(g, '#5aa08a', 26 + a, 28, 2, 1); ccL(g, (q) => ddBall(q, 32.5 - a, 32.4, 2, 1.8, CCT.ir));
    if (v) for (const [x, d] of [[19, -1], [46, 1]]) for (let i = 0; i < 2; i++) { const r = (f + i * 2) % 4; if (r > 2) continue; R(g, '#ffe8a0', x + d * r - (d > 0 ? 3 : -3), 20 - r, 1, 8 + r * 2); }
    ccL(g, (q) => { for (const [x, y, r] of [[8, 44, 6], [17, 46, 5.6], [27, 45, 5], [36, 46, 6], [43, 46, 3.6]]) ddBall(q, x, y, r, r * .74, S0); }); R(g, CCT.gr[3], 6, 41, 4, 1); R(g, CCT.gr[3], 33, 43, 5, 1); R(g, '#d8f0f4', 2 + f, 49, 8, 1); R(g, '#d8f0f4', 36 - f, 50, 9, 1); }, 300));
}
/* ---------- 路上的事 ---------- */
function buildYbRoad(W, ms, snow, SN) {
  const BAM = CC_BAM, WH = ramp('#f4efe4');
  W(O.YB_FALL, 32, 26, 1, 1, (g) => { ccSh(g, 0, 22, 32); ccL(g, (q) => { ddBall(q, 3.4, 18, 4, 4.6, ramp('#7a5a42')); for (let i = 0; i < 5; i++) R(q, CCT.dk[3], i % 2 ? 0 : 1, 14 + i * 2, 3, 1); });
    ccL(g, (q) => { [[4, 18, .1], [4, 15, .28], [5, 20, -.04]].forEach(([x, y, a], k) => { for (let i = 0; i < 27 - k * 2; i++) { const Y = Math.round(y - i * a); R(q, BAM[4], x + i, Y, 1, 1); R(q, BAM[2], x + i, Y + 1, 1, 1); R(q, BAM[1], x + i, Y + 2, 1, 1); if (i % 7 === 5) R(q, BAM[0], x + i, Y, 1, 3); } }); });
    ccL(g, (q) => { for (const [x, y] of [[18, 7], [24, 5], [28, 9], [22, 11], [29, 14], [25, 17], [16, 12]]) for (let i = 0; i < 5; i++) { R(q, DDT.lf[i < 2 ? 4 : 3], x - i, y + (i >> 1), 1, 2); if (i < 4) R(q, DDT.lf[2], x + i, y + (i >> 1), 1, 2); } }); });
  defObj(O.YB_LOST, 16, 16, 1, 2, ms((g, v, f) => { const T = DDT.bl; ccSh(g, 1, 13, 14); ccL(g, (q) => { ddBall(q, 8, 10, 6.6, 5, T); ddBall(q, 5, 4.4, 2.4, 1.8, T); ddBall(q, 11, 4, 2.4, 1.8, T); R(q, T[3], 7, 4, 2, 3); }); for (const [x, y] of [[4, 9], [9, 8], [7, 12], [12, 11]]) { R(g, '#fff6ea', x, y, 1, 1); R(g, '#c8dcf4', x + 1, y + 1, 1, 1); } if (f) { R(g, '#fff8d8', 13, 5, 1, 3); R(g, '#fff8d8', 12, 6, 3, 1); } }, 700));
  W(O.YB_SHELTER, 32, 34, 2, 4, ms((g, v, f) => { const T = v ? ramp('#7a90a8') : ramp('#c89a5a'); ccSh(g, 1, 30, 30); R(g, 'rgba(30,24,40,.34)', 3, 12, 26, 18);
    ccL(g, (q) => { ddLeg(q, 2, 10, 20, CCT.wd); ddLeg(q, 28, 10, 20, CCT.wd); }); ccL(g, (q) => { ccLog(q, 11, 27, 10, 2, CCT.wd); }); ccFire(g, 16, 28, 8, 8, f); ccL(g, (q) => { for (const x of [10.5, 21.5]) ddBall(q, x, 28, 2, 1.8, CCT.st); });
    ccL(g, (q) => { for (const x of [4, 23]) { ddBox(q, x, 23, 6, 6, DDT.wb); R(q, DDT.lq[3], x + 2, 23, 1, 6); } });
    ccL(g, (q) => { for (let i = 0; i < 32; i++) { const y = Math.round(3 + Math.abs(i - 15.5) * .3 + (i > 5 && i < 26 ? Math.sin(i * .6) * .6 : 0)); R(q, T[(i / 6 | 0) % 2 ? 2 : 3], i, y, 1, 7); R(q, T[4], i, y, 1, 1); R(q, T[1], i, y + 6, 1, i % 4 === 0 ? 2 : 1); } R(q, T[4], 12, 2, 8, 1); }); const L = ramp(v ? '#7a90a8' : '#c89a5a'); ccL(g, (q) => { ddBox(q, 19, 6, 5, 4, L); }); R(g, CCT.cl[3], 20, 7, 1, 1); R(g, CCT.cl[3], 22, 8, 1, 1); }, 260));
  W(O.YB_ROCKS, 32, 26, 1, 1, (g) => { const T = CCT.st2, K = ramp('#b07050'); ccSh(g, 0, 22, 32); ccL(g, (q) => ddBall(q, 20, 9, 8, 6.6, K)); ccL(g, (q) => { ddBall(q, 9, 15, 8, 7, K); ddBall(q, 25, 17, 6.4, 5.8, T); }); ccL(g, (q) => { ddBall(q, 16, 20, 4, 3.2, T); ddBall(q, 4, 21, 3, 2.4, K); ddBall(q, 29, 22, 2.6, 2, K); }); for (const [x, y, w] of [[7, 13, 4], [19, 7, 4], [24, 17, 3]]) R(g, T[0], x, y, w, 1); });
  W(O.YB_GEESE, 32, 24, 1, 4, ms((g, v, f) => { const gs = (x, y, d, up) => { ccSh(g, x - 5, y + 6, 11); ccL(g, (q) => { ddBall(q, x, y, 5.6, 4.2, WH); R(q, WH[3], x - d * 7 + (d < 0 ? -1 : 0), y - 3, 2, 3); const nx = d > 0 ? x + 3 : x - 5; R(q, WH[3], nx, y - 10 + up, 2, 9 - up); R(q, WH[4], nx, y - 10 + up, 1, 8 - up); ddBall(q, nx + 1 + d * .6, y - 10.4 + up, 2.2, 2, WH); R(q, DDT.og[3], d > 0 ? nx + 4 : nx - 3, y - 11 + up, 2, 2); R(q, DDT.og[2], x - 2, y + 4, 1, 3); R(q, DDT.og[2], x + 1, y + 4, 1, 3); }); R(g, OUT, d > 0 ? x + 5 : x - 5, y - 11 + up, 1, 1); R(g, WH[1], x - 3, y, 5, 1); };
    gs(23, 13, -1, f === 1 ? 2 : 0); gs(8, 14, 1, f === 3 ? 2 : 0); gs(17, 17, 1, f === 2 ? 3 : 1); }, 360));
  defObj(O.YB_APE, 18, 20, 1, 4, ms((g, v, f) => { const T = ramp('#a87448'), F = ramp('#f0c8a0'), b = f & 1; ccSh(g, 2, 17, 13); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, T[2], 14 + (i > 3 ? 1 : i >> 1), 14 - i + b, 1, 2); ddBall(q, 9, 14, 5.4, 4.6, T); ddBall(q, 9, 6.4 + b, 6, 5.4, T); ddBall(q, 2.8, 6.4 + b, 1.8, 2, F); ddBall(q, 15.2, 6.4 + b, 1.8, 2, F); }); for (const [x, y, w, h] of [[5, 5, 4, 3], [9, 5, 4, 3], [6, 7, 6, 4]]) R(g, F[3], x, y + b, w, h); R(g, F[4], 5, 5 + b, 2, 1); R(g, F[2], 7, 10 + b, 5, 1); for (const x of [6, 10]) { R(g, OUT, x, 5 + b, 2, 2); R(g, '#ffffff', x, 5 + b, 1, 1); } R(g, OUT, 7, 8 + b, 4, 2); R(g, '#ffffff', 7, 8 + b, 4, 1); ccL(g, (q) => { ddBall(q, 9, 15.4, 4, 2.8, DDT.lq); R(q, DDT.lq[4], 8, 12, 2, 2); }); R(g, T[3], 4, 14, 3, 2); R(g, T[2], 12, 14, 3, 2); }, 300));
  W(O.YB_YAK, 32, 28, 1, 4, ms((g, v, f) => { const T = ramp('#5a443e'), H = ramp('#e8dcc0'); ccSh(g, 0, 24, 32); ccL(g, (q) => { ddBall(q, 18, 15, 13, 9, T); for (let i = 0; i < 26; i++) R(q, T[i % 3 ? 2 : 1], 5 + i, 19, 1, 5 + (h2(i, 2, 9142) * 3 | 0)); }); for (let i = 0; i < 9; i++) R(g, T[i % 2 ? 3 : 1], 12 + i * 2, 13 + (i * 5) % 7, 1, 4);
    // 鞍毯、鈴、頭
    ccL(g, (q) => { ddBox(q, 15, 6, 10, 12, DDT.lq); R(q, DDT.yl[3], 15, 9, 10, 1); R(q, DDT.tl[3], 15, 12, 10, 2); R(q, DDT.yl[3], 15, 16, 10, 1); }); const y = f === 2 ? 1 : 0; ccL(g, (q) => { R(q, H[3], 0, 5 + y, 2, 4); R(q, H[4], 1, 8 + y, 3, 2); R(q, H[2], 13, 5 + y, 2, 4); R(q, H[3], 11, 8 + y, 3, 2); ddBall(q, 7.5, 13 + y, 6, 5.6, T); ddBall(q, 7, 17.6 + y, 4.4, 3, ramp('#c8a890')); for (let i = 0; i < 5; i++) R(q, T[3], 5 + i, 7 + y, 1, 3 + (i % 2)); }); for (const x of [4, 10]) { R(g, OUT, x, 12 + y, 1, 2); R(g, '#ffffff', x, 12 + y, 1, 1); } R(g, OUT, 5, 16 + y, 1, 1); R(g, OUT, 8, 16 + y, 1, 1); R(g, OUT, 5, 19 + y, f & 1 ? 3 : 4, 1); R(g, DDT.gn[3], f & 1 ? 1 : 2, 19 + y, 3, 1); ccL(g, (q) => ddBall(q, 9, 22 + y, 1.6, 1.6, DDT.br)); }, 420));
  defObj(O.YB_CAIRN, 18, 22, 2, 1, snow(O.YB_CAIRN, (g, v) => { const T = CCT.st2; ccSh(g, 0, 18, 18); const L = v ? [[9, 17, 7, 3], [9, 12.4, 5.6, 2.6], [9, 8.6, 4.2, 2.2], [9, 5.2, 2.8, 1.8], [9, 2.6, 1.7, 1.4]] : [[7, 17, 6, 3], [6.4, 12.6, 4.4, 2.4], [15, 18, 2.8, 2.2], [13, 14.6, 2.6, 2]]; for (const [x, y, a, b] of L) ccL(g, (q) => ddBall(q, x, y, a, b, T)); R(g, '#c25a3a', 5, 16, 4, 1); R(g, '#4a86c8', 6, 12, 3, 1); if (!v) ccL(g, (q) => { R(q, '#d0483a', 10, 9, 5, 2); R(q, '#ecc04a', 13, 11, 3, 1); }); }));
  defObj(O.YB_SEABOX, 18, 18, 2, 1, (g, v) => { const T = ramp('#7a5a42'); ccSh(g, 0, 15, 18); if (v) ccL(g, (q) => { ddBox(q, 1, 0, 16, 5, T, 1); }); ccL(g, (q) => { ddBox(q, 1, v ? 6 : 3, 16, v ? 9 : 12, T, 1); R(q, CCT.ir[2], 3, v ? 6 : 3, 2, v ? 9 : 12); R(q, CCT.ir[2], 13, v ? 6 : 3, 2, v ? 9 : 12); R(q, CCT.ir[4], 3, v ? 6 : 3, 1, 8); }); if (v) R(g, '#241c30', 5, 7, 8, 2); else { R(g, T[0], 2, 7, 14, 1); ccL(g, (q) => { R(q, DDT.og[2], 7, 6, 4, 4); R(q, DDT.og[4], 7, 6, 2, 1); }); R(g, OUT, 8, 8, 2, 1); } for (const [x, y] of [[2, 12], [5, 13], [15, 11], [11, 13], [16, 13]]) { R(g, '#d8e0d8', x, y, 2, 2); R(g, '#7a8a8a', x + 1, y + 1, 1, 1); } R(g, DDT.lf[3], 9, 13, 1, 3); R(g, DDT.lf[2], 10, 14, 1, 3); });
  W(O.YB_MMULE, 32, 30, 2, 4, ms((g, v, f) => { const T = ramp('#c08a58'), B = DDT.br, y = v && f & 1 ? 1 : 0; ccSh(g, 2, 26, 27); ccL(g, (q) => { const L = v ? [[9, f & 1 ? 1 : 0], [13, f & 1 ? 0 : 1], [21, f & 1 ? 0 : 1], [25, f & 1 ? 1 : 0]] : [[9, 3], [13, 0], [21, 0], [25, 0]]; for (const [x, u] of L) { ddLeg(q, x, 19, 8 - u, CCT.wd); R(q, CCT.ir[2], x - 1, 26 - u, 4, 2); } });
    ccL(g, (q) => { ddBox(q, 8, 10 + y, 20, 10, T, 2); R(q, T[1], 14, 11 + y, 1, 8); R(q, T[1], 21, 11 + y, 1, 8); R(q, B[2], 28, 12 + y, 2, 1); R(q, B[2], 29, 13 + y, 1, 5); }); ccL(g, (q) => { for (let i = 0; i < 7; i++) R(q, T[3], 5 + (i >> 1), 6 + i + y, 5, 1); ddBox(q, 0, 4 + y, 10, 7, T, 2); R(q, T[4], 5, y, 2, 5); R(q, T[2], 8, y, 2, 5); }); ccL(g, (q) => ddBall(q, 5.5, 7 + y, 1.8, 1.8, DDT.wt)); R(g, v ? '#4ae0c8' : OUT, 5, 6 + y, 1, 2); R(g, OUT, 1, 9 + y, 1, 1);
    ddGear(g, 18, 14.5 + y, 3.6, v ? f : 0, B); if (!v) { ccWisp(g, 11, 17, f, 'rgba(70,66,84,.7)'); R(g, '#d0402e', 9, 20, 2, 1); } ccL(g, (q) => { ddSack(q, 15, 10 + y, 8, 6, DDT.sk); ddSack(q, 23, 10 + y, 8, 7, DDT.sk); }); }, 300));
  W(O.YB_NET, 32, 26, 1, 2, ms((g, v, f) => { const N = ramp('#5a86a8'); ccSh(g, 1, 22, 30); ccL(g, (q) => { ddLeg(q, 2, 3, 20, CCT.wd); ddLeg(q, 28, 3, 20, CCT.wd); });
    ccL(g, (q) => { for (let i = 0; i < 25; i++) { const t = i / 24, y = Math.round(5 + Math.sin(t * 3.14) * 5), h = 11 + Math.round(Math.sin(i * .8) * 2); R(q, N[1], 4 + i, y, 1, h); } }); for (let i = 0; i < 25; i++) { const y = Math.round(5 + Math.sin(i / 24 * 3.14) * 5); for (let j = 0; j < 11; j++) if ((i + j) % 4 === 0 || (i - j + 40) % 4 === 0) R(g, N[(i + j) % 4 === 0 ? 4 : 3], 4 + i, y + j, 1, 1); if (i % 5 === 0) { R(g, OUT, 3 + i, y - 1, 3, 3); R(g, DDT.og[3], 4 + i, y - 1, 1, 2); } }
    ccL(g, (q) => dbFish(q, 9, 15 + f, '#8fb4c8')); ccL(g, (q) => dbFish(q, 18, 13 - f, '#e0906a')); }, 500));
  W(O.YB_SLED, 32, 26, 1, 1, (g) => { ccSh(g, 1, 22, 30); ccL(g, (q) => { for (let i = 0; i < 28; i++) { R(q, CCT.wd[3], 3 + i, 21 - (i * .22 | 0), 1, 1); R(q, CCT.wd[1], 3 + i, 22 - (i * .22 | 0), 1, 1); } for (let i = 0; i < 4; i++) R(q, CCT.wd[4], 29 + (i > 1 ? 1 : 0), 14 - i, 2, 1); for (const x of [8, 16, 24]) ddLeg(q, x, 16 - (x >> 3), 5, CCT.dk); }); ccL(g, (q) => { for (let i = 0; i < 24; i++) { const y = 15 - (i * .22 | 0); R(q, CCT.wd[4], 5 + i, y, 1, 1); R(q, CCT.wd[2], 5 + i, y + 1, 1, 2); } });
    ccL(g, (q) => { ddSack(q, 11, 14, 10, 8, DDT.sk); ddBox(q, 17, 3, 10, 8, DDT.wb); R(q, DDT.lq[3], 21, 3, 1, 8); }); ccL(g, (q) => { for (let i = 0; i < 16; i++) { const h = Math.round(8 * Math.sin((i + 1) / 17 * 3.14)); R(q, SN[i < 7 ? 3 : 2], i, 24 - h, 1, h); R(q, SN[4], i, 24 - h, 1, 1); } }, '#5d7690'); });
  W(O.YB_FLOOD, 32, 20, 1, 4, ms((g, v, f) => { for (let y = 2; y < 19; y++) { const w = Math.round(15.6 * Math.sqrt(Math.max(0, 1 - ((y - 10) / 9) ** 2))); if (w) { R(g, '#2f6a94', 16 - w, y, w * 2, 1); if (w > 2) R(g, y < 6 ? '#4a90bc' : '#5aa4cc', 17 - w, y, w * 2 - 2, 1); } } for (let k = 0; k < 6; k++) { const y = 4 + k * 2.4 | 0, x = (k * 11 + f * 4) % 22 + 3; R(g, '#c8ecf8', x, y, 6, 1); R(g, '#8fcbe4', x + 2, y + 1, 5, 1); } ccL(g, (q) => { ddBall(q, 9, 8, 2.8, 2.2, CCT.st); ddBall(q, 23, 13, 3, 2.4, CCT.st); }); R(g, '#f4fcff', 6, 10, 6, 1); R(g, '#f4fcff', 20, 15, 6, 1); ccL(g, (q) => { ccLog(q, 14 + (f & 1), 5, 7, 2, CCT.wd); }); }, 220));
  W(O.YB_DEER, 32, 30, 1, 2, ms((g, v, f) => { const M = ramp('#b8543c'), L = DDT.lf, s = f ? 1 : 0; ccSh(g, 1, 26, 30); ccL(g, (q) => { ddLeg(q, 3, 4, 22, CCT.wd); ddLeg(q, 27, 4, 22, CCT.wd); ccLog(q, 0, 3, 32, 3, CCT.wd); }); R(g, CCT.cl[3], 14, 6, 1, 3); ccL(g, (q) => { ddPot(q, 14.5 + s * .5, 9, [2, 3, 4, 6, 8, 8, 8, 6], M); R(q, '#fff0e0', 13 + s, 7, 3, 2); }); R(g, M[4], 12 + s, 12, 2, 3); ccL(g, (q) => { ddPot(q, 21.5, 7, [2, 3, 5, 5, 4, 3], ramp('#8a3a34')); }); ccL(g, (q) => { for (const x of [7, 14, 21]) { ddBox(q, x, 20, 6, 5, L, 1); R(q, '#e8d8a0', x + 2, 20, 1, 5); } ddBox(q, 5, 24, 24, 3, DDT.wb); }); }, 900));
}
{ const B0 = buildObjSprites; buildObjSprites = function () { B0.apply(this, arguments); buildYbSprites(); }; }
