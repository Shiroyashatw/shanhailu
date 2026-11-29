/* 《山海錄》大事件的資料（DEV-EVT-a 框架；依據 docs/specs/SPEC-EVT.md 4.2–4.7）
 * 規則在 js/evt.js（階段機）；這一檔只有常數、字串與空的資料表。加一件大事件＝在 D.EVT_BIG 填一筆、在 D.EVT_ACTS 填它用到的行動；
 *   資料表達不了的部分（擴散、評分…）寫成處理器 SHL_EVT.FN.<fn>。時疫（DEV-EVT-b）、兩個大會（DEV-EVT-c）各寫一個區塊。
 *
 * D.EVT_BIG.<id> 欄位（都可以省略）：
 *   name、facet、host；
 *   when：{ kind: 'random', towns: [...], p: { base, cap }, mult: [{ if, v, days, town, ge, mul }], gap, notBefore }
 *         ｜{ kind: 'cal', season, day, town }｜{ kind: 'chain' }（只由別的事件的結局 { k: 'chain', id } 生出）
 *         mult 的 if：season（v＝[春, 夏, 秋, 冬]）、afterTyphoon（days 內 ×v）、hurtWithin（受創中或受創後 days 內 ×v）、
 *                     ruinNear（該鎮有災後廢墟 ×v）、refugeeCamp（town 的難民棚 ≥ ge ×v）、P_lt（P < v 時 ×mul）；其他交給處理器 mult()
 *   init：事件自己的數字初值（存在 S.evt.big[].d）
 *   stages：[{ k, name, days, fx: [...], acts: [行動 id] }]，依序走，每階段天數照資料
 *   ends：[{ k, name, if: { <數字欄>Le|Ge|Lt|Gt|Eq: 值 }, fx: [...], line }]，最後一個階段結束時依序判，第一個成立的算（if 空＝一定成立）
 *   rumor：{ <階段 k>: 傳聞文字 }；notice：{ board, map（地圖角標圖示 id）, chron, rumorTowns: 'all'｜'here' }；fn：處理器名
 * fx 的 k：pulse｛P,O｝、off｛P,O,days｝、tax｛v,days｝、price｛bldType|bid, item, v, days｝、queue｛kind, block｝、favor｛n｝、
 *   rep｛f,n｝、law｛id｝、silver｛n｝、set｛d｝、add｛d｝、chain｛id｝、rumor（標記本階段傳聞權重 ×3）；其他交給處理器 fx()。
 *   off、tax、price 沒寫 days 時持續到本階段結束（結局的 fx 一定要寫 days）。
 * D.EVT_ACTS.<id>：{ label, note, where: { bldType: [...] | bld: [...] }, h, daily, need: { silver, item: [k, n] }, fx: [...], done, fn: '處理器.行動' }
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.EVT = {
    REGION: 'z2a',        // 7.1：之後「每個區域同時 1 件」用；第一批都填灰窯原
    GAP_AFTER: 20,        // 4.4：隨機大事件結束後 20 日內不生下一件
    CAL_DELAY: 10,        // 4.4：曆法大事件那天同一鎮有別的大事件 → 延後 10 日
    HIST_MAX: 40,         // 4.5：S.evt.hist 最多 40 筆
    HIST_SHOW: 10,        // 4.7：「大事」頁列最近 10 筆
    RUMOR_W: 30,          // 4.7：進行中的大事件在打聽時的題材權重（既有題材合計 100）
    OMEN_MULT: 3,         // 4.7：前兆階段（fx 有 rumor）權重 ×3
    MAP_OFF: [2.2, -1.8], // 4.7：地圖角標＝鎮座標偏右上（原生單位）
  };
  D.EVT_BIG = {};   // 正式資料：DEV-EVT-a 不放任何一件（測試臨時註冊假事件）
  D.EVT_ACTS = {};
  D.EVT_STR = {
    tag: '大事',
    start: '【大事】{town}：{name}。',
    stage: '【大事】{town}的{name}進入「{stage}」。',
    end: '【大事】{line}',
    endLine: '{town}{name}落幕（{result}）。',
    rumor: '聽說{town}那邊出了{name}。',
    stageN: '第 {i}/{n} 階段・{stage}',
    left: '還剩 {n} 天',
    board: '告示',
    histHead: '大事', histNone: '近來沒有大事。', live: '進行中', done: '今天已經做過了。', ok: '好。',
    noSilver: '銀兩不足。', noItem: '東西不夠。',
  };
  // 傳聞第 5 題材 evt（同 site 的做法：nodes 空，不參加既有題材的抽點）
  if (D.RUMOR && !D.RUMOR.kinds.evt) D.RUMOR.kinds.evt = { name: '大事', nodes: [], text: ['聽說{n}那邊出了大事。'] };
})();
