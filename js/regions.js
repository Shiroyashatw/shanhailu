/* 《山海錄》大區登錄表（DEV-REGION2-A；依據 docs/specs/SPEC-REGION2.md 第 3、10 節，F1、F3）
 * D.REGIONS[代號]：一個大區一筆。灰窯原是 hy（內容就是原本寫死在各檔的值，行為不變）；其他大區各一個 js/region_<代號>.js，
 *   在檔內呼叫 D.addRegion(代號, 表) 把主節點、路、建築、城鎮循環、管轄、瘴氣、懸賞併進既有的資料表。
 * 欄位：name（對 world_data.js 的 regionNames）、mtn（大陸名牌：西山…）、chip（名牌狀態字）、open、
 *   blocks（地圖點的 block 名或地方頁 z2 → 子分區代號）、blockNames、base（子分區 → 場景底圖）、jur／jurByFaction（管轄預設）、
 *   zhang（子分區 → 瘴氣濃度）、towns（城鎮循環的鎮）、price（價格表）、jail（牢）、riskB（固定匪勢）、foes（路上事件換表）、dyn（動態地點與事件）、
 *   nodes、edges、bounties。
 * 須在 js/data.js 之後載入；region_<代號>.js 在 js/favor_data.js 之後、js/sites.js 之前。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.REGIONS = {
    hy: {
      name: '灰窯原', mtn: '西山', chip: '灰窯原', open: true,
      blocks: { '灰窯原・官道帶': 'gd', '灰窯原・野徑藥林': 'yj', '灰窯原・窯礦坡': 'yk', '灰窯原・腐沼塚地': 'fz', '灰窯原・獸徑裂口': 'sj' },
      base: {}, jur: { gd: 'wang' }, zhang: {}, sickFz: ['fz'], redmist: ['sj'],
      towns: ['huiyao', 'duyin'], jail: 'huiyao', dyn: true,
    },
  };
  // 物價提示、平均價、流浪商人與方子抄本的行情只看灰窯原兩鎮（F8）
  D.PRICE_TOWNS = D.REGIONS.hy.towns;
  // 地點屬於哪個大區：主節點與小地點在合併時記 reg；沒記的是灰窯原
  D.regionOf = (id) => (D.NODES[id] && D.NODES[id].reg) || 'hy';
  D.regionDef = (id) => D.REGIONS[D.regionOf(id)];
  // 地圖點 → [大區代號, 子分區代號]：先看 block 名（灰窯原），再看地方頁（其他大區）
  D.blockOfPoint = (p) => {
    if (!p) return [null, null];
    for (const c of Object.keys(D.REGIONS)) { const B = D.REGIONS[c].blocks || {}; if (B[p.block]) return [c, B[p.block]]; if (p.z2 && B[p.z2]) return [c, B[p.z2]]; }
    return [null, null];
  };

  // F3：把一個大區的主節點、路、懸賞併進既有資料表
  D.addRegion = (code, R) => {
    D.REGIONS[code] = R;
    const W = D.WORLD, L = D.LAW, SK = window.SHL_SICK_DATA;
    Object.keys(R.nodes || {}).forEach((id) => {
      const n = R.nodes[id];
      D.NODES[id] = Object.assign({ reg: code }, n.node);
      if (n.place) {
        const P = D.PLACES[id] = Object.assign({ reg: code }, n.place);
        if (P.wards) { P.buildings = [].concat(...P.wards.map((w) => w.buildings)); P.street = [].concat(...P.wards.map((w) => w.street || [])); }
      }
      Object.keys(n.buildings || {}).forEach((bid) => {
        const v = n.buildings[bid], nid = v.npcId || 'np_' + bid;
        D.BUILDINGS[bid] = Object.assign({}, v, { place: id, npc: nid, reg: code });
        if (!v.npcId) D.NPCS[nid] = { name: (v.npc && v.npc.name) || v.name, title: (v.npc && v.npc.title) || '' };
      });
      if (n.wild) D.WILDS[id] = Object.assign({ reg: code }, n.wild); // points 是 D.SITES 的短格式，由 js/sites.js 換成畫面格位
      if (n.dungeon) D.DUNGEONS[id] = Object.assign({ reg: code }, n.dungeon);
      if (n.explore) D.EXPLORE[id] = n.explore;
      // 城鎮循環（F9）：起手、基準、稅率
      if (n.town) { W.TOWNS.push(id); W.START[id] = n.town.START; W.BASE[id] = n.town.BASE; W.K_TAX[id] = n.town.K_TAX; }
      // 管轄（F5）：主節點自己寫的、子分區預設、地圖點的勢力
      const p = window.SHL_WORLD && window.SHL_WORLD.POINTS[n.node.pt], blk = D.blockOfPoint(p)[1];
      const jur = n.jur || (R.jur || {})[blk] || (p && (R.jurByFaction || {})[p.faction]);
      if (L && jur) L.JUR_NODE[id] = jur;
      if (SK && SK.COND) { const z = n.wild && n.wild.zhang !== undefined ? n.wild.zhang : (R.zhang || {})[blk]; if (z) (SK.COND.zhangLv = SK.COND.zhangLv || {})[id] = z; }
      if (window.SHL_WORLD) window.SHL_WORLD.GAME_NODE_OF[n.node.pt] = id;
    });
    (R.edges || []).forEach((e) => {
      D.EDGES.push(Object.assign({ reg: code }, e));
      if (L && e.jur === 'wang') L.JUR_ROAD.push([e.a, e.b]); // 拆開的官道兩段由 js/sites.js 繼承
    });
    (R.bounties || []).forEach((b) => D.BOUNTIES.push(b));
  };
})();
