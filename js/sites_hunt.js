/* 《山海錄》DEV-HUNT 的地點（地點模板 SPEC-NODE 第 3 節；格式見 js/sites_data.js 檔頭）
 * 須在 js/sites_data.js 之後、js/sites.js 之前載入。另一包（DEV-BLACK）也在開新地點，所以本包的資料放在這一檔，不改 sites_data.js。
 *   SJ-03 山獵盟獵棚：枯骨獸徑旁的據點；山獵盟的入口（職位「獵頭」，NPC 在 js/data.js 的 np_lietou）；小攤賣捕獸夾、獸腦，收獸皮與生肉。
 *   GD-10 皮匠鋪：灰窯鎮的新建築（js/data.js 的 hy_leather）；鎮內點別名，點了就前往灰窯鎮並打開皮匠鋪。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.SITES) return;
  // 捕獸夾 8 兩（店價初值；洪爐會的人自己打更便宜：粗鐵 ×2 一次兩個）；獸腦 3 兩
  D.SITES['SJ-03'] = { id: 'liepeng', look: 'hut', ic: 'n_site_hut', pack: 'DEV-HUNT',
    svc: [{ type: 'market', name: '獵頭帳', npcId: 'np_lietou', buys: ['beast'], stock: [['trap', 8, 6], ['beast_brain', 3, 4]] }],
    visit: '來到山獵盟獵棚。棚架上掛滿了皮、牙和箭桿，幾個獵戶蹲在火邊削箭。' };
  D.SITE_ALIAS['GD-10'] = ['huiyao', 'hy_leather'];
})();
