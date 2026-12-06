/* 山海錄 — 城鎮的建築點擊框與站位（顯示像素，796×520 座標）。
 * 平面街景（3/4 俯視的像素平面圖當街景底圖）已拿掉（mumi 2026-12-06：城鎮只走斜視角，js/ui_localiso.js）；
 * 這裡只留原本平面圖量出來的座標，給 js/ui.js（建築的可點框、街上有名字的人站哪、路人的路線）與 js/ui_local3d.js（立體場景的街上人群）用。
 * 擴充 window.SHL_SCENES：buildings[<plan>]＝{ 建築 id: [x, y, w, h] }、spots[<plan>]＝[[x, y], …]（腳底中心）。 */
(function () {
'use strict';
var BLD = {
  plan_huiyao: { hy_market: [36, 92, 164, 116], hy_board: [312, 88, 136, 132], hy_inn: [524, 80, 188, 144], hy_shrine: [24, 236, 108, 112], hy_smith: [576, 300, 172, 120], hy_apoth: [56, 380, 152, 112], hy_leather: [256, 372, 92, 88], gate: [340, 432, 118, 88] },
  plan_duyin: { dy_tower: [304, 24, 188, 140], dy_market: [40, 172, 184, 132], dy_inn: [576, 172, 176, 128], dy_smith: [36, 360, 176, 132], dy_apoth: [456, 308, 116, 96], dy_board: [592, 356, 180, 136], gate: [334, 432, 128, 88] },
  plan_poxiao: { px_quarter: [36, 88, 180, 132], px_board: [300, 72, 188, 108], px_drill: [392, 208, 192, 136], px_medic: [48, 300, 164, 128], gate: [284, 432, 116, 88] },
  plan_yizhan: { yz_tea: [224, 104, 180, 132], yz_peddler: [464, 292, 192, 128], gate: [0, 372, 92, 104] },
  plan_shigu: { sg_tent: [200, 124, 192, 140], gate: [0, 368, 92, 104] },
  plan_yachao: { yc_nest: [304, 300, 192, 128], gate: [596, 416, 112, 100] },
};
var SPOTS = {
  plan_huiyao: [[260, 264], [350, 330], [500, 300], [470, 396], [270, 400], [530, 262]],
  plan_duyin: [[398, 214], [270, 250], [520, 244], [300, 350], [398, 372], [290, 456], [520, 464]],
  plan_poxiao: [[260, 252], [330, 304], [268, 392], [408, 396], [564, 380], [672, 340]],
  plan_yizhan: [[170, 372], [310, 318], [436, 272], [600, 204], [716, 150], [330, 440], [690, 340]],
  plan_shigu: [[300, 336], [446, 276], [590, 290], [296, 440], [166, 330], [520, 240]],
  plan_yachao: [[220, 380], [250, 470], [400, 478], [560, 368], [650, 300], [130, 280]],
};
var S = window.SHL_SCENES || { has: function () { return false; }, list: function () { return []; }, buildings: {} }, k;
S.buildings = S.buildings || {}; S.spots = S.spots || {};
for (k in BLD) S.buildings[k] = BLD[k];
for (k in SPOTS) S.spots[k] = SPOTS[k];
window.SHL_SCENES = S;
})();
