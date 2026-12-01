/* 《山海錄》DEV-UI2-b／-e 工作台的登記表（SPEC-UI2 6.1–6.5）
 * D.BENCH[技能]：一種工作台一筆。on＝改畫整頁工作台（false 的照舊開浮層）；
 *   steps＝畫面上那排步驟字（照順序；k 對到現有的輸入：slots 投料、pick 選圖樣、lead 引、method 工法、go 開始鈕）；
 *   segs＝動畫分幾段、每段幾秒（Q3 甲：2.5–3 秒）；main＝「過程」那一段（成敗在這一段露出來，測試讀的 ub 也看它）；
 *   draw＝器具的畫（js/bench_draw.js 的 SHL_BENCH_DRAW[draw]）；feed／prod＝料飛進去、成品冒出來的位置（器具畫 360×240 的座標）；
 *   extra＝這種工作台多的鈕（dilute 摻水假藥、teach 請教、sign 落款開關、tan 硝皮）；guild＝器具被行會階級鎖住時連到哪個行會（UI2-e）。
 * 製作本身一律呼叫現有的函式（藥爐＝G.furnaceBrew → SHL_CRAFT.brew('yao')；其他＝SHL_CRAFT.brew(sk)）。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  const seg = (k, s) => ({ k, s });
  D.BENCH = {
    yao: { on: true, draw: 'yao', extra: ['dilute', 'teach'], main: 'boil', feed: [170, 80], prod: [164, 84],
      steps: [{ k: 'slots', name: '投料' }, { k: 'lead', name: '選藥引' }, { k: 'method', name: '選火候' }, { k: 'go', name: '煉' }],
      segs: [seg('feed', 0.4), seg('fire', 0.5), seg('boil', 1.2), seg('out', 0.6)] },
    // DEV-UI2-e：鍛爐、符案、灶、皮架
    duan: { on: true, draw: 'duan', extra: ['teach', 'sign'], guild: 'honglu', main: 'hammer', feed: [72, 140], prod: [210, 136],
      steps: [{ k: 'pick', name: '選圖樣' }, { k: 'slots', name: '放料' }, { k: 'lead', name: '選淬火' }, { k: 'method', name: '選工法' }, { k: 'go', name: '打' }],
      segs: [seg('feed', 0.4), seg('heat', 0.6), seg('hammer', 1.0), seg('quench', 0.5), seg('out', 0.5)] },
    fu: { on: true, draw: 'fu', extra: [], main: 'brush', feed: [164, 130], prod: [262, 150], // UI2-f：成品從符紙右邊（案上）冒出來，不蓋住符紙上緣
      steps: [{ k: 'pick', name: '選符譜' }, { k: 'slots', name: '放紙與料' }, { k: 'lead', name: '選墨' }, { k: 'go', name: '畫' }],
      segs: [seg('feed', 0.3), seg('ink', 0.5), seg('brush', 1.2), seg('lift', 0.4), seg('out', 0.4)] },
    peng: { on: true, draw: 'peng', extra: [], main: 'cook', feed: [164, 100], prod: [164, 84],
      steps: [{ k: 'slots', name: '下料' }, { k: 'lead', name: '調味' }, { k: 'method', name: '工法' }, { k: 'go', name: '做' }],
      segs: [seg('feed', 0.4), seg('fire', 0.4), seg('cook', 1.2), seg('out', 0.5)] },
    pi: { on: true, draw: 'pi', extra: ['tan'], guild: 'pijiang', main: 'scrape', feed: [164, 100], prod: [164, 100],
      steps: [{ k: 'pick', name: '選版型' }, { k: 'slots', name: '鋪皮' }, { k: 'lead', name: '選鞣料' }, { k: 'method', name: '選工法' }, { k: 'go', name: '做' }],
      segs: [seg('feed', 0.4), seg('brush', 0.8), seg('scrape', 1.0), seg('out', 0.4)] },
  };
  D.BENCH_STR = {
    home: '‹ 收起', mats: '行囊的材料（點或拖）', matsTip: '點一下放一件；拖進器具放一整疊', noMats: '行囊裡沒有能用的材料。', taste: '嚐',
    recs: '已會的圖譜（點一下填料；缺料反灰）', batch: '連{verb} ×{n}', again: '再一{unit}', take: '收下', skip: '點一下、空白鍵或 Esc 跳過',
    unit: { yao: '爐', duan: '件', fu: '張', peng: '鍋', pi: '件' },
    // DEV-UI2-f：鍛爐、皮架整頁最底下的兩行（原本鍛爐列、皮架列上的說明，列拿掉後搬到這裡）
    foot: { duan: '照圖樣打（凡樣、良樣），或不選圖樣自由打。礦性決定比店裡的好在哪；自己打的不用鑑定。', pi: '照版型做（皮料＝熟皮、燻皮、完整獸皮、異獸皮）。熟鞣隔日才能取，生鞣當場拿但不出良品。' },
    footDex: { duan: '{name}：會的圖樣 {rk}/{ra}・認出的礦性 {f}/{a}', pi: '{name}：會的版型 {rk}/{ra}・認出的皮性 {f}/{a}' },
    row: '第 {i} {unit}：{what}', stop: { blast: '炸爐，停下。', lack: '材料不夠，停下。', guard: '再{verb}下去會出事，停下。', dead: '' },
    blast: '炸爐了！材料全毀。', ruin: '煉壞了：藥力弱了三成。', learned: '悟出：{name}（已記進{dex}）', saved: '省下 1 份材料', dbl: '一爐雙產',
    delay: '第 {d} 日起到這裡取', againCard: '再煉',
    off: '用不了：{why}', how: { fire: '先在行動列生火', shut: '等開門再來', broken: '修好才能再用' },
    mode: '製作演出', modes: { full: '完整', fast: '快', off: '不演' }, modeNote: '完整（約 3 秒）／快（一半）／不演；點一下跳過',
    // DEV-UI2-e
    ruinWord: { yao: '煉壞', duan: '打壞', fu: '畫壞', peng: '失手', pi: '鞣壞' },
    fuFail: '畫壞了：對不上符譜，墨糊成一張廢符。',
    hint0: { duan: '先點下面的圖樣（料夠會自動填），或按「自由打」再放礦料', fu: '點下面的符譜自動鋪紙填料，或點左邊的材料', peng: '點左邊的材料下鍋（或拖進鍋裡），或點下面的食單', pi: '先點下面的版型（料夠會自動鋪皮）' },
    lockHere: '在這裡就能入會', lockAway: '這裡不能入會：到{name}的入口問問', guildBtn: '{name}・入會 ›',
  };
})();
