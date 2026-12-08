'use strict';
/* 人物模型的共用介面（素質、熟練度、負重）。
   這是最簡版：V2-D 會照舊版規則填成真的；其他檔只呼叫下面這幾個名稱。 */
function attrVal(id) { return 10; }                 // 素質，代號照 SHL_DATA.ATTRS
function profLv(id) { return 0; }                   // 熟練度等級，代號照 SHL_DATA.PROFS
function gainProf(id, base, dl) { return 0; }       // 做了某件事，累積熟練度
function carryNow() { return P.inv.reduce((s, it) => s + (ITEMS[it.id].w || 0) * it.n, 0); }
function carryCap() { return 40; }
function loadTier() { return 1; }                   // 0 輕快 1 平常 2 沉重 3 蹣跚
