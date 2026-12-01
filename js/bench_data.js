/* 《山海錄》DEV-UI2-b 工作台的登記表（SPEC-UI2 6.1–6.5）
 * D.BENCH[技能]：一種工作台一筆。on＝改畫整頁工作台（false 的照舊開浮層，UI2-e 填好畫與動畫再打開）；
 *   steps＝畫面上那排步驟字（照順序；k 對到現有的輸入：slots 投料、pick 選圖樣、lead 引、method 工法、go 開始鈕）；
 *   segs＝動畫分幾段、每段幾秒（Q3 甲：2.5–3 秒）；draw＝器具的畫（js/bench_draw.js 的 SHL_BENCH_DRAW[draw]）；
 *   extra＝這種工作台多的鈕（dilute 摻水假藥、teach 請教）。製作本身一律呼叫現有的函式（藥爐＝G.furnaceBrew → SHL_CRAFT.brew('yao')）。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  const seg = (k, s) => ({ k, s });
  D.BENCH = {
    yao: { on: true, draw: 'yao', extra: ['dilute', 'teach'],
      steps: [{ k: 'slots', name: '投料' }, { k: 'lead', name: '選藥引' }, { k: 'method', name: '選火候' }, { k: 'go', name: '煉' }],
      segs: [seg('feed', 0.4), seg('fire', 0.5), seg('boil', 1.2), seg('out', 0.6)] },
    // 以下四種：步驟與段落先照規格登記（UI2-e 打開 on、補 draw 與動畫）
    duan: { on: false, draw: 'duan', steps: [{ k: 'pick', name: '選圖樣' }, { k: 'slots', name: '放料' }, { k: 'lead', name: '選淬火' }, { k: 'method', name: '選工法' }, { k: 'go', name: '打' }],
      segs: [seg('feed', 0.4), seg('heat', 0.6), seg('hammer', 1.0), seg('quench', 0.5), seg('out', 0.5)] },
    fu: { on: false, draw: 'fu', steps: [{ k: 'pick', name: '選符譜' }, { k: 'slots', name: '放紙與料' }, { k: 'lead', name: '選墨' }, { k: 'go', name: '畫' }],
      segs: [seg('feed', 0.3), seg('ink', 0.5), seg('brush', 1.2), seg('lift', 0.4), seg('out', 0.4)] },
    peng: { on: false, draw: 'peng', steps: [{ k: 'slots', name: '下料' }, { k: 'lead', name: '調味' }, { k: 'method', name: '工法' }, { k: 'go', name: '做' }],
      segs: [seg('feed', 0.4), seg('fire', 0.4), seg('cook', 1.2), seg('out', 0.5)] },
    pi: { on: false, draw: 'pi', steps: [{ k: 'pick', name: '選版型' }, { k: 'slots', name: '鋪皮' }, { k: 'lead', name: '選鞣料' }, { k: 'method', name: '選工法' }, { k: 'go', name: '做' }],
      segs: [seg('feed', 0.4), seg('brush', 0.8), seg('scrape', 1.0), seg('out', 0.4)] },
  };
  D.BENCH_STR = {
    home: '‹ 收起', mats: '行囊的材料（點或拖）', matsTip: '點一下放一件；拖進爐口放一整疊', noMats: '行囊裡沒有能用的材料。', taste: '嚐',
    recs: '已會的圖譜（點一下填料；缺料反灰）', batch: '連{verb} ×{n}', again: '再一{unit}', take: '收下', skip: '點一下、空白鍵或 Esc 跳過',
    unit: { yao: '爐', duan: '件', fu: '張', peng: '鍋', pi: '件' },
    row: '第 {i} {unit}：{what}', stop: { blast: '炸爐，停下。', lack: '材料不夠，停下。', guard: '再{verb}下去會出事，停下。', dead: '' },
    blast: '炸爐了！材料全毀。', ruin: '煉壞了：藥力弱了三成。', learned: '悟出：{name}（已記進{dex}）', saved: '省下 1 份材料', dbl: '一爐雙產',
    delay: '第 {d} 日起到這裡取', againCard: '再煉',
    off: '用不了：{why}', how: { fire: '先在行動列生火', shut: '等開門再來', broken: '修好才能再用' },
    mode: '製作演出', modes: { full: '完整', fast: '快', off: '不演' }, modeNote: '完整（約 3 秒）／快（一半）／不演；點一下跳過',
  };
})();
