/* 《山海錄》DEV-ART4 斜視角場景（SPEC-ART4）：地方場景改用離線算好的斜視角像素圖（.claude/skills/shanhai-iso-scene 畫的），取代立體場景那一套。第一處：灰窯鎮（含窯工棚戶）。
 * 須在 js/iso_huiyao.js、js/iso_folk.js、js/ui_local3d*.js 之後載入。接手的方式跟 js/ui_local3d.js 一樣：包住 SHL_LOCAL.after／walker；DOM 照舊由 js/ui.js 畫，這裡只換底圖、把可點的東西對到場景上。
 * ・底圖：img/iso/<區>_<day|dusk|night>.png（整個鎮一張，比畫面大；鏡頭跟著主角，空白處可以拖著看）。清晨用黃昏那一張。
 * ・人：主角、有名字的人、路人畫在一張蓋在底圖上的畫布，用居民模板的小圖（img/iso/folk.png＋js/iso_folk.js，tools/folk/folk.py 產生；一格 40×58，正面／背面各站一格、走兩格）。img/iso/<區>_depth.png 是每個像素的遠近（(c+r)×16＋z，見產生檔的註解），
 *   人走到房子後面時照它一個像素一個像素擋掉；主角被擋住的部分留一層淡色剪影。DOM 的 npc-*、walker-*、local-pc 是透明的可點框。
 * ・場景上沒有名牌、建築不能點。能互動的東西（人、攤子、委託板、棚戶的矮屋與空地、屋裡的掌櫃與家具）都在一份登記清單（ents；街上、屋裡共用，DEV-ART4-in）：
 *   平常沒記號；主角走近或滑鼠指到時描黃邊（人：沿著小圖的輪廓、照樣被房子擋；畫死在底圖上的東西：AREA.boxes／furn 的盒子外框）、旁邊出名稱（marks）；
 *   點它或按 E（離主角最近的那一個）：攤子、委託板這種有原本那件事的走過去就做；其他在它旁邊彈小窗（menuFor），隔得遠先走過去。
 *   人（DEV-FOLK：路人、巡邏兵、早市的人、孩子、有名字的人，名稱＝js/folk.js nameOf）：點了開他的對話面板（js/ui_talk.js，能做的事＋背包；人的小窗只有這一個）；
 *   掌櫃的小窗兩項：店裡能辦的事（面板首頁）、說話（對話面板）。貨架的小窗是架上東西的圖示格（DEV-ART4-in2；跟行囊同一種格子）：滑鼠移上去出物品說明
 *   （js/ui.js 的說明框）與偷的提示、點一下＝偷（black.js 現有的偷）、最下面「跟掌櫃買」開買賣頁。
 *   有門的建築和鎮口：自己走到門口就直接進去／出鎮，不用按（walkIn）。
 *   左下角是小地圖（mini：底圖縮小、建築名字、主角位置；js/ui.js 左欄來要），勢力改從右下角的鈕看。
 * ・走路：可走格（js/iso_huiyao.js 的 walk）上找路。點攤子、委託板：主角先走到站位再做原本那件事。
 *   不演：?fx=0、系統要求減少動態、選單「趕路演出：不演」。演出中點一下、空白鍵、Esc 跳過。
 * ・自己走：街上按 WASD／方向鍵照畫面方向走（撞到沿著滑）、點空地走過去；不花遊戲時間、不存檔。
 * ・鎮內打通：棚戶併進鎮上（AREA.join）。它的小攤、通鋪是街上的兩間矮屋，空地的提示開小選單（生火、露宿、撿柴…）；
 *   都借那個地點的情境跑原本的規則（js/sites.js atSite），人不換地點。人已經在棚戶裡的舊存檔照原本的棚戶畫面。
 * ・買賣視窗（js/ui_trade.js）：這一套開著時灰窯的店也用（js/ui_bp.js tavOn）。
 * ・進建築：那一棟的室內（img/iso/<區>_in_<棟>_<時段>.png 疊在底圖上＝屋頂淡掉；自己的深度圖）。有室內可走格（產生檔的 inwalk，只包屋裡、櫃台後面不算）的：
 *   在屋裡自己走（C.roam；面板卡片收著、室內佔滿），主角從門口走進門內、掌櫃站在櫃台後；跟掌櫃的小窗打開面板首頁（PANEL；卡片底下墊室內、主角站到櫃台前），
 *   Esc／「回到店裡」回到屋裡；走回門口就出去。沒有 inwalk 的照舊直接開面板首頁、卡片底下墊室內。子頁（貨架、委託榜）照原本佔滿。
 *   鎮衙（DEV-ART4-in2）：跟另外五間一樣走進去；屋裡的委託榜（名稱「委託榜 N 張」）點了走過去開原本那一頁委託榜（只有一張卡也先出首頁＝屋裡，SHL_ISO.walkable），Esc 回到屋裡；
 *   里正站在公案後面（小窗照掌櫃：店裡能辦的事、說話）；公案、屏風、卷宗櫃、書吏的桌子…照家具。
 * ・早市：清晨到上午（05:00–10:00）廣場南側多三個攤子（肉攤、菜攤、魚攤；img/iso/<區>_in_morning_<時段>.png 疊在底圖上）和五個人，攤子佔的格子走不過去。
 *   三攤都是店（AREA.stalls；買賣、暗處照一般的小攤）：這一套開著才登記進 D.BUILDINGS，營業時間內才出現在街上（js/ui.js 來問 SHL_ISO.stalls）。舊畫面沒有它們的位置，所以不登記。
 * ・鎮衙門樓外街邊那塊委託板只是底圖上的景（DEV-ART4-in2 起委託在正堂裡看）。
 * ・世界地圖：這一套開著、而且人在做好的區裡時，G.known() 只認做好的地點（only／has；game.js known、ui_world.js、ui_dyn.js 來問）。
 *   人不在做好的區裡（舊存檔、被押去別處）就不限制，免得卡在走不回來的地方。
 * ・開關：預設開；?iso=0 這次不開、?iso=1 這次開。圖載不到 → 交回原本那一套（立體場景／像素畫面），世界地圖也不限制。
 * 測試用：SHL_ISO.state()。 */
'use strict';

(function () {
  const LOC = window.SHL_LOCAL, DATA = window.SHL_ISO_DATA, FOLK = DATA && DATA.folk;   // FOLK＝居民的小圖表（js/iso_folk.js，產生檔）
  if (!LOC || !DATA || !FOLK) return;
  const qs = location.search, qv = /[?&]iso=([01])/.exec(qs);
  // shortcut: 自動化測試（navigator.webdriver）沒指定時不開——跟 js/stage3d.js 同一個理由：既有的 e2e 驗的是原本的畫面和整張世界地圖。要驗這一套帶 ?iso=1；哪天全套改驗這一套再拿掉。
  const WANT = qv ? qv[1] === '1' : !navigator.webdriver && !/[?&]art=3e/.test(qs);   // ?art=3e＝立體場景那一套（對照用）：沒指定 iso=1 就讓給它
  const FX = !/[?&]fx=0/.test(qs) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, TRIP = () => window.SHL_TRIP, D = () => window.SHL_DATA;
  const VW = 796, FW = FOLK.w, FH = FOLK.h, SPEED = 7, RUN = 5;   // 人物一格 40×58（img/iso/folk.png，原尺寸不放大）；走到門口那種演出每秒 7 格；自己走（WASD、點空地）每秒 5 格
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = (v) => Math.round(v) + 'px';
  const FIGV = { fig_man: 'man', fig_woman: 'woman', fig_elder: 'elder', fig_child: 'child', fig_soldier: 'soldier' };
  const TINT = { day: [1, 1, 1], dusk: [1, 0.86, 0.74], night: [0.5, 0.56, 0.78] };

  // 每一區：建築 id → [門口名（產生檔 doors 的鍵）, c0, c1, r0, r1, 高 px]；小地點的站位；出口；有名字的人站哪；路人的路線（順序對 js/ui.js STREET_WALKS 的第幾條）
  const AREA = {
    huiyao: {
      src: 'img/iso/huiyao_',
      blds: {
        hy_smith: ['石記鐵鋪', 1.4, 6.4, 17, 21.5, 140], hy_market: ['天星分號', 12.5, 19.5, 16.5, 21.5, 200], hy_inn: ['老窯客棧', 39.5, 46.5, 16.2, 21.5, 250],
        hy_apoth: ['回春藥鋪', 6, 10.5, 29, 34.2, 150], hy_board: ['鎮衙', 20, 28.4, 27.8, 32.6, 180], hy_shrine: ['窯神廟', 9, 13, 8.6, 12.2, 130], hy_leather: ['皮匠鋪', 42.5, 47, 30, 34, 120],
        hy_butcher: ['', 32.75, 35.3, 30.9, 31.95, 52], hy_veg: ['', 35.65, 37.6, 30.9, 32.0, 50], hy_fish: ['', 37.75, 39.65, 30.9, 31.95, 50],   // 早市的攤子（沒有門：走到 at 那一點）
        gd12_0: ['', 0.8, 3.3, 11.3, 13.2, 70], gd12_1: ['', 4.2, 6.8, 11.3, 13.2, 70],   // 棚戶的小攤、通鋪（join）：huts 的前兩間
      },
      spots: { huiyao: { stand: [30, 25.2], tag: [30, 23.8, 60] }, gd12: { stand: [8.7, 13.3], tag: [8.7, 13.3, 84] } },
      huts: [[0.8, 3.3, 11.3, 13.2, 70], [4.2, 6.8, 11.3, 13.2, 70], [0.5, 3, 7.3, 9.3, 70], [3.8, 6.3, 7.3, 9.3, 70]],   // 棚戶的矮屋：小地點自己的建築（棚戶通鋪、小攤）對到這幾間
      // 走得進去的建築：建築 id → [室內小圖的名字（產生檔 inside 的鍵）, 櫃台前（跟掌櫃說話的站位）, 掌櫃站哪]。鎮衙（DEV-ART4-in2）：里正站在公案後面
      inside: { hy_smith: ['smithy', [3.6, 20.3], [3.0, 18.1]], hy_inn: ['inn', [44.0, 18.7], [44.0, 17.05]], hy_apoth: ['apoth', [8.7, 32.4], [7.7, 30.1]], hy_leather: ['tanner', [44.8, 32.7], [43.7, 30.9]], hy_market: ['guild', [16.0, 19.9], [16.8, 17.5]], hy_board: ['yamen', [23.5, 30.0], [23.5, 28.45]] },
      at: { hy_butcher: [33.75, 32.55], hy_veg: [36.35, 32.6], hy_fish: [38.75, 32.55], gd12_0: [8.4, 13.3], gd12_1: [9.3, 13.3] },   // 矮屋在坡上、門前沒有可走格，屋前的街又被鐵鋪的屋頂擋住：站在旁邊看得到的空地上   // 不走到門口的：早市的攤子走到攤前
      // 早市：一天的第幾分鐘到第幾分鐘、攤子佔的格子 [c0, c1, r0, r1]、站著的人 [c, r, 樣子, 朝向, 是誰]（三個攤販在攤子後面朝外，兩個客人背對鏡頭）
      morning: { key: 'morning', from: 300, to: 600, block: [[32.7, 39.7, 30.9, 32.05]], figs: [[33.45, 31.1, 'man', 0, 'np_hy_butcher'], [36.35, 31.05, 'woman', 0, 'np_hy_veg'], [39.0, 31.1, 'elder', 0, 'np_hy_fish'], [32.95, 32.55, 'elder', 3, 'mk3'], [39.45, 32.55, 'woman', 4, 'mk4']] },
      // 早市的三攤：照小攤的規矩（type market：買賣、暗處），只在早市那段時間營業。who＝[攤販的名字, 頭銜]
      stalls: {
        hy_butcher: { place: 'huiyao', type: 'market', name: '肉攤', hours: [300, 600], stall: true, buys: ['beast'], who: ['秦屠戶', '肉攤'], stock: [['meat', 3, 10]] },
        hy_veg: { place: 'huiyao', type: 'market', name: '菜攤', hours: [300, 600], stall: true, who: ['賣菜的桂嫂', '菜攤'], stock: [['ye_cai', 2, 10], ['ginger', 4, 6], ['mush_stone', 4, 6], ['veg_oil', 3, 5]] },
        hy_fish: { place: 'huiyao', type: 'market', name: '魚攤', hours: [300, 600], stall: true, who: ['賣魚的老何', '魚攤'], stock: [['river_fish', 4, 10]] },
      },
      // 併進鎮上的小地點：小地點 id → 它的建築。人在鎮上就能直接走過去用（借那個地點的情境跑原本的規則，js/sites.js atSite），不換地點、不花趕路的時間
      join: { gd12: ['gd12_0', 'gd12_1'] },
      gate: [30, 37.2],
      npcs: { np_story: [36.6, 28.4], np_aman: [41.4, 23.2], np_miner: [27, 19.6] },
      seats: [[33.4, 25.6], [26.6, 23.4], [36.2, 23.6], [21, 23.4], [39.6, 24.6], [31.8, 28.2]],
      walks: [
        [[1, 23.7], [14, 23.6], [28, 23.9], [48.5, 23.7]],                       // 大街
        [[30, 36.8], [30, 30], [29.9, 25], [30.2, 19]],                          // 南鎮口到窯前場
        [[14.8, 22.6], [14.8, 27.6], [14.6, 33.5]],                              // 西巷
        [[32.4, 27.4], [40.4, 27.4], [41.4, 30.4], [32.4, 30.4], [32.4, 27.4]],  // 廣場一圈
        [[34, 24.4], [41, 23], [48.5, 23.9]],                                    // 客棧前
        [[30, 18.8], [27, 18.8], [27, 16.85], [34.4, 16.85], [33.6, 19]],        // 窯前場
      ],
      // 街上畫死在底圖上、能互動的東西的盒子 [c0, c1, r0, r1, 高 px]（描邊、滑鼠指得到）；沒寫的用 blds 那一格
      boxes: { gd12: [8.3, 9.1, 12.9, 13.7, 4] },
      // 室內的家具（照 town.py 的 *_inside() 擺的位置）：[鍵, 名稱, c0, c1, r0, r1, 高 px, 一句說明, 有工作台就是它的入口（D.BP 的 id）]。
      // shelf＝貨架：那一棟有貨時名稱寫「貨架 N 件」、小窗是架上東西的圖示格（滑鼠移上去看說明、點一下偷）；沒貨時照一般家具。board＝委託榜：名稱「委託榜 N 張」，點了走過去開原本那一頁委託榜
      furn: {
        hy_smith: [['shelf', '貨架', 1.6, 4.3, 17.0, 17.4, 68, '刀、斧、盔、鎬一排排掛著。'], ['cabinet', '櫃子', 4.6, 6.2, 17.0, 17.45, 60, '上了鎖的櫃子，放著還沒開刃的胚子。'], ['counter', '櫃台', 1.7, 4.4, 18.5, 19.0, 24, '磨得發亮的木櫃台，邊上有幾道刀痕。'],
          ['crate', '木箱', 5.1, 5.9, 17.6, 18.4, 20, '裝鐵料的木箱。'], ['crate2', '木箱', 5.25, 5.95, 20.35, 21.05, 16, '一箱碎鐵，等著回爐。'], ['barrel', '水桶', 1.55, 2.25, 20.65, 21.35, 20, '淬火用的水，面上浮著一層灰。'],
          ['forge', '打鐵爐', 6.7, 8.5, 17.85, 19.0, 45, '鋪子旁邊的爐子，火一直沒熄。', 'bench:duan']],
        hy_inn: [['shelf', '酒櫃', 42.4, 45.9, 16.2, 16.6, 68, '一排排酒罈，罈口貼著紅紙。'], ['counter', '櫃台', 42.6, 45.6, 17.5, 18.0, 24, '掌櫃算帳的地方，算盤擱在一角。'], ['stairs', '樓梯', 39.6, 40.6, 16.2, 19.0, 84, '上樓是客房。'],
          ['table1', '桌子', 41.0, 42.2, 17.5, 18.5, 14, '桌上還有沒收的酒碗。'], ['table2', '桌子', 40.3, 41.7, 20.0, 21.0, 14, '桌上擺著烤餅和酒。'], ['table3', '桌子', 44.2, 45.6, 19.9, 20.9, 14, '桌上擺著烤餅和酒。'],
          ['stove', '灶', 47.0, 48.5, 18.15, 18.9, 22, '灶房的大灶，鍋裡燉著湯。', 'bench:peng'], ['jar', '水缸', 48.25, 48.95, 20.65, 21.35, 22, '灶房的水缸。']],
        hy_apoth: [['shelf', '百子櫃', 6.2, 9.6, 29.0, 29.45, 60, '一格一格的抽屜，每格貼著藥名。'], ['counter', '櫃台', 6.3, 9.0, 30.5, 31.0, 24, '櫃台上擺著藥碾和戥子。'], ['bed', '診榻', 6.2, 7.15, 32.1, 33.9, 16, '看診時讓病人躺的榻。'],
          ['stove', '藥爐', 9.5, 10.2, 33.4, 34.0, 14, '角落裡煎著藥，滿屋都是苦味。', 'bench:yao'], ['store', '藥庫的架子', 10.9, 13.0, 29.0, 29.4, 68, '藥庫裡曬乾的藥材，一捆一捆。']],
        hy_leather: [['shelf', '貨架', 42.7, 45.2, 30.0, 30.4, 68, '皮甲、靴子、皮帶掛了一牆。'], ['counter', '櫃台', 42.8, 44.7, 31.3, 31.8, 24, '櫃台上散著皮繩和錐子。'], ['table', '工作檯', 45.5, 46.8, 30.3, 31.5, 16, '繃著一張生皮的檯子。', 'bench:pi'],
          ['crate', '木箱', 45.6, 46.4, 32.6, 33.4, 18, '疊好的熟皮。'], ['barrel', '鞣皮桶', 42.65, 43.35, 32.95, 33.65, 22, '泡著皮子的桶，味道很衝。']],
        hy_market: [['shelf', '貨架', 14.3, 17.3, 16.5, 16.9, 68, '南北的雜貨堆到頂。'], ['cabinet', '帳櫃', 17.5, 19.3, 16.5, 16.95, 60, '放帳本的櫃子。'], ['counter', '長櫃檯', 14.4, 18.6, 18.0, 18.5, 24, '櫃檯上壓著一本流水帳。'],
          ['stairs', '樓梯', 12.6, 13.6, 16.5, 19.3, 84, '通往樓上的帳房。'], ['table', '桌子', 17.3, 18.7, 19.7, 20.6, 14, '談生意的桌子。'], ['crates', '貨箱', 19.9, 21.9, 18.2, 19.8, 40, '貨倉裡等著發的貨。']],
        hy_board: [['board', '委託榜', 20.0, 20.1, 28.45, 29.85, 54, ''], ['screen', '屏風', 22.0, 25.0, 27.8, 27.95, 70, '屏風上畫著一輪紅日，是官府的門面。'], ['desk', '公案', 22.4, 24.6, 28.8, 29.4, 16, '鋪著紅布的公案，擺著案卷和一爐香。'],
          ['files', '卷宗櫃', 25.3, 26.8, 27.8, 28.25, 72, '田契、稅冊、案卷，一格一格鎖著。'], ['rack', '兵器架', 20.2, 21.7, 27.8, 28.2, 68, '差役的刀槍掛在架上。'], ['clerk', '書吏的桌子', 20.4, 21.6, 30.3, 31.1, 16, '書吏抄文書的桌子，攤著一卷公文。'],
          ['bench', '長凳', 25.6, 26.8, 31.0, 31.35, 14, '等著見官的人坐的長凳。']],
      },
    },
  };
  Object.keys(AREA).forEach((a) => { AREA[a].D = DATA[a]; AREA[a].a = a; });
  // 早市的攤子登記成店（這一套要開才登記；G.init 在 js/ui.js 最後，這時候還沒補貨）
  if (WANT) Object.keys(AREA).forEach((a) => Object.keys(AREA[a].stalls || {}).forEach((bid) => { const v = AREA[a].stalls[bid], d = D(); d.BUILDINGS[bid] = Object.assign({ npc: 'np_' + bid }, v); d.NPCS['np_' + bid] = { name: v.who[0], title: v.who[1] }; }));
  const JB = {}; Object.keys(AREA).forEach((a) => Object.values(AREA[a].join || {}).flat().forEach((b) => { JB[b] = a; }));   // 併進來的小地點的建築
  const JOIN = {}; Object.keys(AREA).forEach((a) => Object.keys(AREA[a].join || {}).forEach((id) => { JOIN[id] = a; }));   // 併進鎮上的小地點 → 哪個鎮
  const ALLOW = {}; Object.keys(AREA).forEach((a) => Object.keys(AREA[a].spots).forEach((id) => { ALLOW[id] = a; }));

  // ---------- 載圖 ----------
  const IMG = {}, DEP = {}, INS = {};   // IMG['huiyao|day']＝{ im, ok }；DEP.huiyao＝Uint16Array；INS['huiyao|smithy|day']＝{ im, ok }、INS['huiyao|smithy']＝{ d }（室內的深度；65535＝照底圖）
  const wake = () => { const k = K(); if (k && (CUR || cfgOf(k.S))) k.emit(); };
  const pixels = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  let failed = false;
  function fail(what) { if (failed) return; failed = true; if (window.console) console.warn('[斜視角場景] 載不到 ' + what + '，退回原本的畫面'); teardown(); const k = K(); if (k) k.emit(); }
  function img(A, ph) {
    const key = A.a + '|' + ph; if (IMG[key]) return IMG[key];
    const o = IMG[key] = { im: new Image(), ok: false };
    o.im.onload = () => { o.ok = true; wake(); };
    o.im.onerror = () => fail(A.src + ph + '.png');
    o.im.src = A.src + ph + '.png'; return o;
  }
  function depth(A) {
    if (DEP[A.a] !== undefined) return DEP[A.a];
    DEP[A.a] = null;
    const im = new Image();
    im.onload = () => {
      try {
        const d = pixels(im), o = new Uint16Array(im.width * im.height);
        for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] = (d[j] << 8) | d[j + 1];
        DEP[A.a] = o; wake();
      } catch (e) { fail('深度圖（讀不出像素）'); }
    };
    im.onerror = () => fail(A.src + 'depth.png');
    im.src = A.src + 'depth.png'; return null;
  }
  // 室內小圖與它的深度：載不到就只是不墊室內（建築面板照原本），不關整套
  const mkTime = (A, S) => { const mo = A.morning, m = ((S.t % 1440) + 1440) % 1440; return !!mo && m >= mo.from && m < mo.to; };
  const wakeIn = (key) => { const k = K(), C = k && cfgOf(k.S); if (C && (C.I ? C.I[0] === key && !CUR : C.A.morning && C.A.morning.key === key && CUR && mkTime(C.A, k.S))) k.emit(); };   // 人正在那一棟裡等圖、或早市的圖剛到才重畫（在街上預先載的不用）
  function pin(A, key, ph) {
    const k = A.a + '|' + key + '|' + ph; if (INS[k]) return INS[k];
    const o = INS[k] = { im: new Image(), ok: false };
    o.im.onload = () => { o.ok = true; wakeIn(key); }; o.im.src = A.src + 'in_' + key + '_' + ph + '.png'; return o;
  }
  function pdep(A, key) {
    const k = A.a + '|' + key; if (INS[k]) return INS[k].d;
    const o = INS[k] = { d: null }, im = new Image();
    im.onload = () => { try { const d = pixels(im), q = new Uint16Array(im.width * im.height); for (let i = 0, j = 0; i < q.length; i++, j += 4) q[i] = d[j + 2] > 127 ? (d[j] << 8) | d[j + 1] : 65535; o.d = q; wakeIn(key); } catch (e) { /* 讀不出像素：不墊室內 */ } };
    im.src = A.src + 'in_' + key + '_depth.png'; return null;
  }
  const phaseOf = (S) => { const G = window.SHL, p = G && G.phaseOf ? G.phaseOf(S.t) : 'day'; return p === 'night' ? 'night' : p === 'day' ? 'day' : 'dusk'; };
  let FPX = null, FPW = 0;   // 人物圖的像素、寬
  function folk() { const im = new Image(); im.onload = () => { try { FPX = pixels(im); FPW = im.width; wake(); } catch (e) { fail('人物圖（讀不出像素）'); } }; im.onerror = () => fail(FOLK.src); im.src = FOLK.src; }
  // 這個人用圖上第幾列：有名字的照表（who）；沒有的照樣子（kinds）裡挑一個，同一個人每次挑到同一個
  const rowOf = (id, v) => { if (FOLK.who[id] !== undefined) return FOLK.who[id]; const L = FOLK.kinds[v] || FOLK.kinds.man; let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return L[h % L.length]; };
  if (WANT) { folk(); Object.keys(AREA).forEach((a) => { depth(AREA[a]); img(AREA[a], 'day'); }); }   // 先載：開局選完出身、取完名字通常就好了

  // ---------- 座標 ----------
  // 格座標 (c 往東, r 往南) → 底圖像素。北坡比鎮上高 tz px，兩道石階每 0.4 格降 8 px
  function hAt(A, c, r) { const J = A.D; if (r < J.te) return J.tz; if (r < J.te + 2 && J.steps.some((s) => c >= s[0] && c <= s[1])) return 40 - 8 * Math.floor((r - J.te) / 0.4); return 0; }
  const mapXY = (A, c, r, z) => [(c - r) * 32 + A.D.ox, (c + r) * 16 - (z === undefined ? hAt(A, c, r) : z) + A.D.oy];
  // 可走格
  function grid(A) {
    if (A.G) return A.mk ? A.GM : A.G;
    const Wk = A.D.walk, bin = atob(Wk.bits), n = Wk.w * Wk.h, g = new Uint8Array(n);
    for (let i = 0; i < n; i++) g[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    A.G = g; A.GM = g.slice();   // GM＝早市時的：攤子佔的格子走不過去
    if (A.morning) A.morning.block.forEach((b) => { for (let c = b[0]; c < b[1]; c += 1 / Wk.hs) for (let r = b[2]; r < b[3]; r += 1 / Wk.hs) { const i = cell(A, c, r); if (i >= 0) A.GM[i] = 0; } });
    return A.mk ? A.GM : A.G;
  }
  const cell = (A, c, r) => { const Wk = A.D.walk, x = Math.floor((c - Wk.c0) * Wk.hs), y = Math.floor((r - Wk.r0) * Wk.hs); return x < 0 || y < 0 || x >= Wk.w || y >= Wk.h ? -1 : y * Wk.w + x; };
  const free = (A, c, r) => { const i = cell(A, c, r); return i >= 0 && grid(A)[i] === 1; };
  function snap(A, p) {   // 最近的可走格（站位剛好落在障礙邊上時）
    if (free(A, p[0], p[1])) return p;
    const hs = A.D.walk.hs;
    for (let d = 1; d < 4 * hs; d++) for (let i = -d; i <= d; i++) for (const q of [[i, -d], [i, d], [-d, i], [d, i]]) { const c = p[0] + q[0] / hs, r = p[1] + q[1] / hs; if (free(A, c, r)) return [c, r]; }
    return p;
  }
  // 室內：同一區，只是可走格換成那一棟的（產生檔 inwalk；櫃台後面不在裡面）。其他（底圖、深度、門口）照那一區
  const room = (A, key) => (A.R || (A.R = {}))[key] || (A.R[key] = Object.assign(Object.create(A), { D: Object.assign({}, A.D, { walk: A.D.inwalk[key] }), G: null, GM: null }));
  const sight = (A, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * A.D.walk.hs * 2); for (let i = 1; i < n; i++) if (!free(A, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  // 找路：從終點往回一圈一圈擴（八方向），再把看得到的點拉直。找不到＝直線走過去
  function pathOf(A, from, to) {
    const a = snap(A, from), b = snap(A, to), Wk = A.D.walk, g = grid(A), s = cell(A, a[0], a[1]), t = cell(A, b[0], b[1]);
    let pts = [a, b];
    if (s >= 0 && t >= 0 && s !== t && !sight(A, a, b)) {
      const prev = new Int32Array(g.length).fill(-1), q = new Int32Array(g.length); let h = 0, n = 0; q[n++] = t; prev[t] = t;
      const w = Wk.w, N = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
      while (h < n && prev[s] < 0) { const i = q[h++], x = i % w; for (let k = 0; k < 8; k++) { const j = i + N[k]; if (j < 0 || j >= g.length || !g[j] || prev[j] >= 0) continue; const dx = (j % w) - x; if (dx > 1 || dx < -1) continue; if (k > 3 && (!g[i + N[k < 6 ? 2 : 3]] || !g[i + (dx < 0 ? -1 : 1)])) continue; prev[j] = i; q[n++] = j; } }
      if (prev[s] >= 0) {
        const raw = [a]; for (let i = prev[s]; i !== t; i = prev[i]) raw.push([Wk.c0 + (i % w + 0.5) / Wk.hs, Wk.r0 + (Math.floor(i / w) + 0.5) / Wk.hs]); raw.push(b);
        pts = [a]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !sight(A, raw[i], raw[j])) j--; pts.push(raw[j]); i = j; }
      }
    }
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, len };
  }
  function walkPos(P, u) {
    let d = u * P.len;
    for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= s || i === P.pts.length - 1) { const f = s ? clamp(d / s, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; } d -= s; }
    const l = P.pts[P.pts.length - 1]; return [l[0], l[1], 0, 1];
  }
  // 走的方向（格）→ 人物朝向：0 正面、1 左、2 右、3 背面（畫面上 x＝c−r、y＝(c+r)/2）
  const dirOf = (dc, dr) => (dc + dr < 0 ? 3 : 0) + (dc - dr < 0 ? 1 : 0);   // 朝向：往畫面上方走＝背面（3），往左走＝左右翻（+1）；0 正面、1 正面翻、3 背面、4 背面翻

  // ---------- 這一幕 ----------
  let CUR = null, STG = null, PC = null, PAN = [0, 0], WALK = null, SEEN, raf = 0, PASS = false;
  let PANEL = null;   // 室內：跟掌櫃說話打開了面板首頁（那一棟的 id）；null＝在屋裡自己走（面板的卡片收起來）
  function cfgOf(S) {
    if (!WANT || failed || !S) return null;
    const town = S.scene === 'town', wild = S.scene === 'wild';
    if (!town && !wild) return null;
    const T = SITES(), a = T && T.areaOf ? T.areaOf(S.loc) : S.loc, A = AREA[a];
    if (!A || !A.spots[S.loc]) return null;
    if (town && S.townTab) { const I = A.inside[S.townTab]; return I && A.D.inside && A.D.inside[I[0]] ? { A, I, bid: S.townTab, h: 346 } : null; }   // 在建築裡：只有走得進去的那幾棟接手（h 進場時照卡片幾列再算）
    return { A, town, h: town ? 520 : 404 };
  }
  function stage(A) {
    if (STG && STG.a === A.a) return STG;
    const root = document.createElement('div'); root.className = 'isost'; root.setAttribute('data-testid', 'isostage');
    root.innerHTML = '<div class="isomap"><img alt="" draggable="false"><img class="isomk" alt="" draggable="false"><img class="isoin" alt="" draggable="false"></div><canvas width="' + VW + '" height="520"></canvas>';
    STG = { a: A.a, root, map: root.firstChild, im: root.querySelector('img'), pin: root.querySelector('.isoin'), mk: root.querySelector('.isomk'), cv: root.lastChild, ph: '' };
    STG.g = STG.cv.getContext('2d'); STG.map.style.width = px(A.D.w); STG.map.style.height = px(A.D.h);
    return STG;
  }
  // 拖著看：在場景上按住拖（房子、人身上也可以起拖）。放開後鏡頭留在那裡，主角一走動就回到主角身上
  let drag = null, dragEnd = -1e9;
  document.addEventListener('pointerdown', (e) => {
    const t = e.target, host = CUR && t.closest && t.closest('.lci');
    if (!host || e.button !== 0 || WALK || !(t === host || t.closest('.isost, .bld, .fig, .lc-layer, .walkers'))) return;
    drag = { x: e.clientX, y: e.clientY, p: PAN.slice(), k: STG.root.getBoundingClientRect().width / VW || 1, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || !CUR) return;
    const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true; PAN = [drag.p[0] - dx, drag.p[1] - dy]; STG.root.classList.add('drag'); layout(); draw();
  });
  window.addEventListener('pointerup', () => { if (drag && drag.moved) { dragEnd = performance.now(); STG.root.classList.remove('drag'); } drag = null; });
  function teardown() { if (WALK) endWalkQuiet(); if (raf) { cancelAnimationFrame(raf); raf = 0; } if (STG && STG.root.parentNode) STG.root.remove(); CUR = null; }
  function camOf() {
    const { C, A } = CUR, J = A.D, b = C.I && !C.roam && A.blds[C.bid];
    let p = b ? mapXY(A, (b[1] + b[2]) / 2, (b[3] + b[4]) / 2) : mapXY(A, PC.p[0], PC.p[1]), dx = b ? 242 : VW / 2, dy = b ? Math.min(C.h * 0.6, C.h - 92) : C.h * 0.56;   // 面板開著：鏡頭對著那一棟的地板中心，擺在說明欄左邊那一塊的中間
    if (C.roam) {   // 在屋裡走：屋子（可走格的範圍、牆高 100）比畫面小就置中不動，比畫面大就跟著主角
      const w = J.walk, c1 = w.c0 + w.w / w.hs, r1 = w.r0 + w.h / w.hs, xl = mapXY(A, w.c0, r1, 0)[0], xr = mapXY(A, c1, w.r0, 0)[0], yt = mapXY(A, w.c0, w.r0, 100)[1], yb = mapXY(A, c1, r1, 0)[1];
      if (xr - xl <= VW && yb - yt <= C.h) { p = [(xl + xr) / 2, (yt + yb) / 2]; dy = C.h / 2; }
    }
    const x = clamp(p[0] - dx, 0, J.w - VW), y = clamp(p[1] - dy, 0, J.h - C.h);
    const cx = clamp(x + PAN[0], 0, J.w - VW), cy = clamp(y + PAN[1], 0, J.h - C.h); PAN = [cx - x, cy - y];
    return [Math.round(cx), Math.round(cy)];
  }
  const box = (e, x, y, w, h) => { e.style.left = px(x); e.style.top = px(y); if (w !== undefined) { e.style.width = px(w); e.style.height = px(h); } };
  // 一棟房子在畫面上佔的框（[c0, c1, r0, r1, 高]）
  function rectOf(A, b, cam) {
    const z = hAt(A, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2), x0 = mapXY(A, b[0], b[3], z)[0], x1 = mapXY(A, b[1], b[2], z)[0], y0 = mapXY(A, b[0], b[2], z + b[4])[1], y1 = mapXY(A, b[1], b[3], z)[1];
    return { x: x0 - cam[0], y: y0 - cam[1], w: x1 - x0, h: y1 - y0 };
  }
  function layout() { place(); marks(); miniMe(); }
  function place() {
    const { C, A, el, S } = CUR, cam = CUR.cam = camOf();
    STG.map.style.transform = 'translate(' + (-cam[0]) + 'px,' + (-cam[1]) + 'px)';
    const scr = (c, r, z) => { const p = mapXY(A, c, r, z); return [p[0] - cam[0], p[1] - cam[1]]; };
    const MK = () => { if (!A.mk || C.roam) return []; const FO = window.SHL_TOWNSFOLK, cu = FO ? FO.market(A.morning.figs.filter((f) => !D().NPCS[f[4]]).length) : []; let j = 0;   // 早市的人（在屋裡走時不畫：屋外的街是空的）：攤販是固定人物，客人是這個鎮的居民（DEV-FOLK，js/folk.js market）
      return A.morning.figs.map((f) => ({ _iso: { id: D().NPCS[f[4]] ? f[4] : cu[j++] || f[4], mk: true, c: f[0], r: f[1], dir: f[3], k: 0, row: rowOf(f[4], f[2]) } })); };
    if (C.I) {   // 在建築裡：沒有可點的框，只有掌櫃（不在就不畫）和主角；能互動的東西走登記清單（ents）
      const nid = (D().BUILDINGS[C.bid] || {}).npc, np = D().NPCS[nid], k = C.I[2], pp = scr(PC.p[0], PC.p[1]);
      CUR.blds = {}; CUR.figs = (C.vac ? [] : [{ _iso: { id: 'keeper', c: k[0], r: k[1], dir: 0, k: 0, row: rowOf(nid || C.bid, FIGV[np && np.fig]) } }]).concat(MK());
      CUR.pcr = { x: Math.round(pp[0] - FW / 2), y: Math.round(pp[1] - FH), w: FW, h: FH }; return;
    }
    // 鎮上：場景上不放名牌、建築不能點（名字在左下角的小地圖；走近、滑鼠指到才描邊出名稱，見 ents／marks）
    CUR.blds = {};
    if (C.town) Object.keys(A.blds).forEach((id) => { if (el.querySelector('[data-testid="bld-' + id + '"]')) CUR.blds[id] = rectOf(A, A.blds[id].slice(1), cam); });
    // 人已經在小地點裡的舊存檔（鎮外的小地點畫面）：它的建築照舊對到矮屋、可以點
    else Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
      const r = rectOf(A, A.huts[i % A.huts.length], cam), sp = e.querySelector('span'), w = e.textContent.length * 13 + 44; box(e, r.x, r.y, r.w, r.h);
      if (sp) { sp.style.left = px(clamp((Math.max(r.x, 0) + Math.min(r.x + r.w, VW)) / 2, 8 + w / 2, VW - 8 - w / 2) - r.x); sp.style.top = px(Math.max(r.y - 22, 44) - r.y); }
    });
    // 有名字的人：照設定的位置站；設定裡沒有的排到備用位
    CUR.figs = []; let spare = 0;
    Array.from(el.querySelectorAll('.fig[data-a=street]')).forEach((e) => {
      const id = e.getAttribute('data-v'), np = D().NPCS[id], at = A.npcs[id] || A.seats[spare++ % A.seats.length], p = scr(at[0], at[1]);
      box(e, p[0] - FW / 2, p[1] - FH, FW, FH); e._iso = { id, c: at[0], r: at[1], dir: 0, k: 0, row: rowOf(id, FIGV[np && np.fig]) }; CUR.figs.push(e);
    });
    CUR.figs = CUR.figs.concat(MK());
    // 主角：DOM 的可點框（透明；testid 跟立體場景同一個）
    let L = el.querySelector('.lc-layer');
    if (!L) { L = document.createElement('div'); L.className = 'lc-layer'; L.setAttribute('data-testid', 'local'); L.innerHTML = '<div class="trip-w lc-pc" data-testid="local-pc"></div>'; el.appendChild(L); }
    L.setAttribute('data-area', A.a); L.setAttribute('data-here', S.loc);
    const pp = scr(PC.p[0], PC.p[1]), pe = L.firstChild; pe.style.width = px(FW); pe.style.height = px(FH); pe.style.transform = 'translate(' + px(pp[0] - FW / 2) + ',' + px(pp[1] - FH) + ')';
    CUR.pcr = { x: Math.round(pp[0] - FW / 2), y: Math.round(pp[1] - FH), w: FW, h: FH };
  }

  // ---------- 畫人 ----------
  const TMP = document.createElement('canvas'); TMP.width = FW; TMP.height = FH; const TG = TMP.getContext('2d');
  // 一個人：照深度圖擋掉被房子蓋住的像素；ghost＝被擋住的部分留淡色剪影（主角）。回傳看得到幾成
  // 底圖上一個像素的遠近：先看疊上去的小圖（室內：屋頂拿掉了；早市：多了攤子），沒有才看底圖
  function depAt(mx, my) {
    const J = CUR.A.D; if (mx < 0 || my < 0 || mx >= J.w || my >= J.h) return 0;
    for (const P of CUR.ov) { const ix = mx - P.o[0], iy = my - P.o[1]; if (ix >= 0 && iy >= 0 && ix < P.o[2] && iy < P.o[3]) { const v = P.d[iy * P.o[2] + ix]; if (v !== 65535) return v; } }
    return DEP[CUR.A.a][my * J.w + mx];
  }
  function drawFig(f, ghost) {
    const { A, cam } = CUR, z = hAt(A, f.c, f.r), p = mapXY(A, f.c, f.r, z), sx = Math.round(p[0] - FW / 2), sy = Math.round(p[1] - FH), dAt = depAt;
    if (sx - cam[0] > VW || sx - cam[0] < -FW || sy - cam[1] > CUR.C.h || sy - cam[1] < -FH) return 1;
    const IN = !!CUR.C.I, df = ((f.c + f.r) * 16 + z + 512) * 16 + 100, night = CUR.ph === 'night', t = TINT[IN && night ? 'dusk' : CUR.ph], out = TG.createImageData(FW, FH), o = out.data;
    const s0 = (f.row * FH * FPW + ((f.dir >= 3 ? 3 : 0) + f.k) * FW) * 4, flip = f.dir === 1 || f.dir === 4;   // 這個人這一格在圖上的起點：每列六格（正面站、走兩格；背面站、走兩格）
    let all = 0, seen = 0;
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const s = s0 + (j * FPW + (flip ? FW - 1 - i : i)) * 4; if (FPX[s + 3] < 128) continue;
      const d = dAt(sx + i, sy + j), q = (j * FW + i) * 4; all++;
      if (d > df) { if (ghost) { o[q] = 240; o[q + 1] = 226; o[q + 2] = 192; o[q + 3] = 96; } continue; }
      seen++; o[q] = FPX[s] * t[0]; o[q + 1] = FPX[s + 1] * t[1]; o[q + 2] = FPX[s + 2] * t[2]; o[q + 3] = 255;
    }
    const fx = Math.round(p[0]), fy = Math.round(p[1]), g = STG.g;
    if (dAt(fx, fy) <= df) { g.fillStyle = 'rgba(20,18,16,.32)'; g.beginPath(); g.ellipse(fx - cam[0], fy - cam[1], 12, 5, 0, 0, 6.3); g.fill(); }   // 腳下的影子（腳被擋住就不畫）
    if (f.id && HL.has(f.id)) {   // 描黃邊：看得到的像素外面一圈（被房子擋住的地方照樣不畫）
      for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
        const q = j * FW + i, on = (n) => o[n * 4 + 3] === 255; if (o[q * 4 + 3] === 255) continue;
        if (!((i > 0 && on(q - 1)) || (i < FW - 1 && on(q + 1)) || (j > 0 && on(q - FW)) || (j < FH - 1 && on(q + FW))) || dAt(sx + i, sy + j) > df) continue;
        o[q * 4] = 255; o[q * 4 + 1] = 214; o[q * 4 + 2] = 64; o[q * 4 + 3] = 254;   // 254：這一圈不算人身上的像素
      }
    }
    TG.putImageData(out, 0, 0); g.drawImage(TMP, sx - cam[0], sy - cam[1]);
    return all ? seen / all : 1;
  }
  function draw() {
    if (!CUR || !DEP[CUR.A.a] || !FPX) return;
    const g = STG.g; g.clearRect(0, 0, VW, 520);
    const L = CUR.figs.map((e) => e._iso);
    Array.from(CUR.el.getElementsByClassName('walker')).forEach((e) => { if (e._iso) L.push(e._iso); });
    L.push(PC.f);
    L.sort((a, b) => (a.c + a.r) - (b.c + b.r)).forEach((f) => { const v = drawFig(f, !!f.pc); if (f.pc) CUR.vis = v; });
    if (HL.size) near(true).forEach((e) => { if (!e.box || !HL.has(e.id)) return; const P = boxPts(e.box); g.strokeStyle = '#ffd640'; g.lineWidth = 2; g.beginPath(); P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.stroke(); });   // 畫死在底圖上的東西：盒子的外框
  }
  // 走進屋：從門口直直走到櫃台前（不擋操作；屋頂同時淡掉）
  function stepIn(now) {
    const t = PC.tw, dc = t.b[0] - t.a[0], dr = t.b[1] - t.a[1], u = clamp((now - t.t0) / 1000 / Math.max(Math.hypot(dc, dr) / SPEED, 0.25), 0, 1), k = CUR.C.I[2];
    PC.p = [t.a[0] + dc * u, t.a[1] + dr * u]; Object.assign(PC.f, { c: PC.p[0], r: PC.p[1], dir: dirOf(dc, dr), k: [1, 0, 2, 0][Math.floor(now / 125) % 4] });
    if (u >= 1) { PC.tw = null; Object.assign(PC.f, { dir: dirOf(k[0] - PC.p[0], k[1] - PC.p[1]), k: 0 }); }   // 到了：面向掌櫃
  }
  function loop(now) { raf = 0; if (!CUR) return; if (WALK) stepWalk(now); if (!CUR) return; if (PC.tw && CUR.C.I) stepIn(now); const mv = stepFree(now); draw(); if (FX || mv) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf && CUR) raf = requestAnimationFrame(loop); }

  // ---------- 主角走路 ----------
  const mode = () => (TRIP() ? TRIP().mode() : 'full');
  function startWalk(P, L, then) {
    if (WALK) endWalkQuiet();
    PAN = [0, 0];
    WALK = { P, L, prog: 0, last: performance.now(), then };
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'local-veil'); v.title = '點一下跳過';
    v.addEventListener('pointerup', endWalk); document.body.appendChild(v); WALK.veil = v;
    stepWalk(performance.now()); kick();
  }
  function stepWalk(now) {
    const Wk = WALK; if (!Wk || !CUR) return;
    Wk.prog += clamp((now - Wk.last) / 1000, 0, 0.1); Wk.last = Math.max(Wk.last, now);
    if (Wk.prog >= Wk.L) { endWalk(); return; }
    const u = clamp(Wk.prog / Wk.L, 0, 1), q = walkPos(Wk.P, u);
    PC.p = [q[0], q[1]]; Object.assign(PC.f, { c: q[0], r: q[1], dir: dirOf(q[2], q[3]), k: [1, 0, 2, 0][Math.floor(Wk.prog * 8) % 4] });
    CUR.el.classList.add('lc-walk'); layout();
    const e = CUR.el.querySelector('.lc-pc'); if (e) { e.setAttribute('data-testid', 'walker-pc'); e.setAttribute('data-t', (Math.round(u * 1000) / 1000).toString()); }
  }
  function settle(Wk) { const l = Wk.P.pts[Wk.P.pts.length - 1]; PC.p = [l[0], l[1]]; Object.assign(PC.f, { c: l[0], r: l[1], dir: 0, k: 0 }); if (Wk.veil) Wk.veil.remove(); if (CUR) CUR.el.classList.remove('lc-walk'); }
  function endWalk() {
    const Wk = WALK; if (!Wk) return;
    WALK = null; settle(Wk);
    if (Wk.then) { Wk.then(); return; }
    const k = K(); if (k) k.emit();
  }
  function endWalkQuiet() { const Wk = WALK; WALK = null; if (Wk) settle(Wk); }
  // 點了場景上的東西：主角先走到 to，再做 then。不演的時候直接站過去
  function approach(to, then) {
    GO = null; closeMenu();
    const A = CUR.A, P = pathOf(A, PC.p, to), M = mode();
    if (!FX || M === 'off' || P.len < 0.4) { PC.p = snap(A, to); Object.assign(PC.f, { c: PC.p[0], r: PC.p[1] }); PAN = [0, 0]; layout(); draw(); then(); return; }
    startWalk(P, clamp(P.len / SPEED, 0.3, 2.2) * (M === 'fast' ? 0.5 : 1), then);
  }
  window.addEventListener('keydown', (e) => {
    if (!WALK) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') endWalk();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', (ev) => {
    if (PASS || !CUR || !ev.target.closest) return;
    if (performance.now() - dragEnd < 80 && ev.target.closest('.lci')) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }   // 剛拖完放開的那一下不算點
    const t = ev.target;
    if (t.closest('.lci .o3menu')) return;   // 小窗裡的鈕自己處理
    if (CUR.C.town && t.closest('.lci .bld')) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }   // 鎮上的建築不能點（CSS 也藏起來了）
    if (!t.closest('.lci') || (t.closest('button, a') && !t.closest('.fig, .walker'))) return;   // 面板的卡、鈕照原本
    const f = t.closest('.lci .fig[data-a=street], .lci .walker[data-who]'), e = entAt(ev.clientX, ev.clientY) || (f && byId(f.getAttribute(f.classList.contains('walker') ? 'data-who' : 'data-v')));
    if (e || f || MENU) { ev.preventDefault(); ev.stopImmediatePropagation(); }   // 人的可點框不再直接搭話：照這一套開小窗
    if (MENU) { closeMenu(); if (!e) return; }
    if (e) { use(e); return; }
    ground(ev, !!f);
  }, true);
  // 滑鼠指到能互動的東西：描邊＋名稱
  document.addEventListener('pointermove', (ev) => {
    if (!CUR || drag || !ev.target.closest) return;
    const e = ev.target.closest('.lci') && !ev.target.closest('.o3menu, button:not(.fig):not(.walker)') ? entAt(ev.clientX, ev.clientY) : null, id = e ? e.id : null;
    if (id !== HOV) { HOV = id; marks(); draw(); }
  });

  // ---------- 自己走：WASD／方向鍵、點空地（不花遊戲時間、不擋操作；走到門口那種演出照舊） ----------
  const KMAP = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] }, KEYS = {};
  let GO = null, FT = 0;   // GO＝點空地要走的路 { P, d }
  // 現在能不能自己走：在街上、或在屋裡而且面板收著（C.roam）；沒有演出、沒有開著的視窗／對話／事件／戰鬥
  const roam = () => { const k = K(), S = k && k.S, TK = window.SHL_TALK; return !!CUR && (!CUR.C.I || !!CUR.C.roam) && !WALK && !PC.tw && !!S && (S.scene === 'town' || S.scene === 'wild') && (!S.townTab || !!CUR.C.roam) && !S.overlay && !S.event && !S.combat && !S.dead && !S.street && !(S.townTab && TK && TK.bldOpen(S)); };
  const still = () => { if (PC && PC.f.k) { PC.f.k = 0; } };
  function stepFree(now) {
    const dt = clamp((now - FT) / 1000, 0, 0.05); FT = now;
    let vx = 0, vy = 0; Object.keys(KEYS).forEach((k) => { if (KEYS[k]) { vx += KMAP[k][0]; vy += KMAP[k][1]; } });
    if (!roam()) { GO = null; return false; }
    const A = CUR.A; let q = null;
    if (vx || vy) {   // 畫面上的方向 → 格的方向（畫面 x＝(c−r)×32、y＝(c+r)×16）；撞到東西就沿著它滑
      GO = null; closeMenu();
      if (!free(A, PC.p[0], PC.p[1])) PC.p = snap(A, PC.p);   // 站位剛好在障礙邊上（門口、櫃台前）：先挪到最近的可走格
      let dc = vx / 2 + vy, dr = vy - vx / 2; const n = RUN * dt / Math.hypot(dc, dr), c = PC.p[0], r = PC.p[1]; dc *= n; dr *= n;
      q = free(A, c + dc, r + dr) ? [c + dc, r + dr, dc, dr] : free(A, c + dc, r) ? [c + dc, r, dc, dr] : free(A, c, r + dr) ? [c, r + dr, dc, dr] : null;
      if (!q) { still(); return true; }
    } else if (GO) {
      GO.d += RUN * dt; q = walkPos(GO.P, Math.min(1, GO.d / GO.P.len));
      if (GO.d >= GO.P.len || !free(A, q[0], q[1])) { if (free(A, q[0], q[1])) PC.p = [q[0], q[1]]; GO = null; q = null; }   // 到了；或找不到路時走的是直線：撞到就停
    }
    if (!q) { still(); Object.assign(PC.f, { c: PC.p[0], r: PC.p[1] }); PAN = [0, 0]; layout(); walkIn(); return false; }
    PC.p = [q[0], q[1]]; Object.assign(PC.f, { c: q[0], r: q[1], dir: dirOf(q[2], q[3]), k: [1, 0, 2, 0][Math.floor(now / 125) % 4] });
    PAN = [0, 0]; layout(); return !walkIn();
  }
  // 畫面上的一點（場景裡的 px）→ 格座標。北坡比鎮上高：帶著高度多算兩次
  function gridAt(x, y) {
    const A = CUR.A, mx = x + CUR.cam[0] - A.D.ox, my = y + CUR.cam[1] - A.D.oy; let c = 0, r = 0, z = 0;
    for (let i = 0; i < 3; i++) { const u = mx / 32, v = (my + z) / 16; c = (u + v) / 2; r = (v - u) / 2; z = hAt(A, c, r); }
    return [c, r];
  }
  // 點空地：走過去（再點別處就改走別處；WASD 一按就接手）。不演的時候直接站過去
  function ground(ev, any) {
    const t = ev.target; if (!roam() || !t.closest('.lci') || (!any && t.closest('button, a, [data-a], .o3menu'))) return;
    const R = STG.root.getBoundingClientRect(), k = R.width / VW || 1, A = CUR.A, x = (ev.clientX - R.left) / k, y = (ev.clientY - R.top) / k, g = gridAt(x, y), to = snap(A, g);
    closeMenu(); if (!free(A, to[0], to[1])) return;
    // 點到的是房子、樹（那個像素比它底下的地面近得多）：不走
    const mx = Math.round(x + CUR.cam[0]), my = Math.round(y + CUR.cam[1]); if (depAt(mx, my) > ((g[0] + g[1]) * 16 + hAt(A, g[0], g[1]) + 512) * 16 + 200) return;
    if (!FX || mode() === 'off') { PC.p = to; Object.assign(PC.f, { c: to[0], r: to[1], k: 0 }); PAN = [0, 0]; layout(); draw(); walkIn(); return; }
    const P = pathOf(A, PC.p, to); if (P.len < 0.05) return;
    GO = { P, d: 0 }; FT = performance.now(); kick();
  }
  const keyOf = (e) => { const k = (e.key || '').toLowerCase(); return KMAP[k] ? k : ''; };
  window.addEventListener('keydown', (e) => {
    const k = keyOf(e); if (!k || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || !roam()) return;
    e.preventDefault(); if (!KEYS[k]) { KEYS[k] = true; FT = performance.now(); kick(); }
  });
  window.addEventListener('keyup', (e) => { const k = keyOf(e); if (k) KEYS[k] = false; });
  window.addEventListener('blur', () => { Object.keys(KEYS).forEach((k) => { KEYS[k] = false; }); });

  // ---------- 能互動的東西：一份登記清單（街上、室內共用；DEV-ART4-in 製作人 2026-12-05 追加） ----------
  // 跟採集點一樣，只是不閃星星：平常沒有記號；主角走近（人 1.6 格、東西 1.3 格）或滑鼠指到時，它本身描黃邊、旁邊出名稱；
  // 點它（或按 E＝離主角最近的那一個）在它旁邊彈小窗列能做的事；隔得遠點它先走過去再開。有門的建築、鎮口照舊走到門口就進去／出去（door，不描邊）。
  // 一筆：{ id, kind, name, to＝站位／算距離的點, fig＝人（畫在畫布上的那一個 _iso）, box＝[c0, c1, r0, r1, 高 px]（畫死在底圖上的東西）,
  //   door, go＝點了直接做原本那件事（攤子、委託板、棚戶的矮屋、空地的小選單）, list()＝小窗列什麼 [{ k, label, sub, off, run } | { k, label, acts: […] }], desc＝小窗裡的一句說明 }
  // DEV-FOLK：人的 name 換成 js/folk.js nameOf、點了開對話面板（open）；都在 ents() 這一處。
  const REACH = 1.3, WHO = 1.6, TP = {};   // TP：站位貼到最近的可走格（一個站位算一次）
  const tp = (A, id, to) => TP[A.a + id] || (TP[A.a + id] = snap(A, to));
  const hit = (tid) => () => { const t = document.querySelector('[data-testid="' + tid + '"]'); PASS = true; try { if (t) t.click(); } finally { PASS = false; } };
  const wid = (e) => 'w' + e.getAttribute('data-r') + '_' + e.getAttribute('data-ph');   // 路人是第幾條路線、從哪裡起步：同一個人一直是同一個 id
  const FOLKN = (id) => (window.SHL_TOWNSFOLK ? window.SHL_TOWNSFOLK.nameOf(id) : '') || (D().NPCS[id] || {}).name || '';   // DEV-FOLK：名稱＝姓名＋身分（js/folk.js nameOf）
  const openWho = (id) => () => { if (window.SHL_TOWNSFOLK) window.SHL_TOWNSFOLK.open(id); };   // 人：開他的對話面板（DEV-FOLK：人的小窗只有這一個）
  const tapKid = () => { const e = CUR.el.querySelector('.walker.kid'); PASS = true; try { if (e) e.click(); } finally { PASS = false; } };
  // 貨架（DEV-ART4-in2）：架上每樣一格圖示（跟行囊同一種格子）；滑鼠移上去出物品說明（js/ui.js 的說明框，kind shelf）＋偷的提示；
  // 點一下＝偷那一樣（現有的店鋪偷竊規則：black.js steal，機率、上限、被看見的後果照舊），偷完小窗留著、格子跟著更新。不能偷的格子變暗、點了沒反應。
  // 最下面「跟掌櫃買」開原本的買賣頁（掌櫃不在就不出）
  function shelfList(b, vac) {
    const G = window.SHL, BK = window.SHL_BLACK, UI = window.SHL_UI, can = !!BK && BK.bldBtn(G.state, b).includes('data-testid="black-steal"'), why = can && BK.stealWhy(b);   // 能偷＝原本那個入口（暗處的「偷東西」）在
    const p = can ? BK.stealP(BK.drugOn() && BK.drugN() > 0) : 0;
    const cells = G.shopRows().map((row, i) => {
      const it = row.it, cheap = G.buyPrice(row) > BK.C.STEAL.maxPrice || row.stock <= 0 || G.rowLocked(row), off = !can || !!why || cheap;
      const say = can ? UI.stealSay(p, why || (cheap ? '這一樣偷不了' : '')) : '';
      return { k: 'c' + i, off, html: UI.iCell(it, row.stock, 'data-tip="shelf:' + i + '"' + (say ? ' data-tip2="' + say.replace(/"/g, '&quot;') + '"' : '') + ' data-testid="iso-menu-c' + i + '"', off), run: () => { BK.uiAct('steal:' + i); again('f-shelf'); } };
    });
    return [{ k: 'grid', cells }].concat(vac ? [] : [{ k: 'buy', label: '跟掌櫃買', sub: '買賣', run: () => { const BP = window.SHL_BP; if (BP) BP.go('shop'); } }]);
  }
  // 做完事小窗留著：還在屋裡自己走（沒被抓、沒開事件）就把同一個東西的小窗再打開一次（格子照新的貨架）
  const again = (id) => { if (!roam()) return; const e = byId(id); if (e && !e.go && !e.open) menuFor(e); };
  function ents() {
    if (!CUR || !PC || !(CUR.C.town || CUR.C.roam)) return [];
    const { A, el, C } = CUR, B = D().BUILDINGS, J = A.join || {}, out = [], G = window.SHL;
    const add = (o) => { const d = Math.hypot(o.to[0] - PC.p[0], o.to[1] - PC.p[1]); out.push(Object.assign(o, { d })); };
    if (C.roam) {   // 屋裡：掌櫃（小窗多一項打開面板首頁）、貨架與家具（AREA.furn）、門口（走到就出去）
      const b = B[C.bid], np = D().NPCS[b.npc], k = CUR.figs[0];
      if (!C.vac && k) add({ id: 'keeper', kind: 'npc', name: FOLKN(b.npc) || (np && np.name) || b.name, to: C.I[1], fig: k._iso,   // 掌櫃：店裡能辦的事（面板首頁）、說話（對話面板：能做的事、背包）
        list: () => [{ k: 'panel', label: '店裡能辦的事', sub: '買賣、委託…', run: () => { PANEL = C.bid; K().emit(); } }, { k: 'talk', label: D().PPL.STR.talkOpen, sub: '能做的事、他身上帶的', run: () => { const TK = window.SHL_TALK; if (TK) TK.open(); } }] });
      (A.furn[C.bid] || []).forEach((f) => {
        const bx = f.slice(2, 7), to = snap(A, [(bx[0] + bx[1]) / 2, bx[3] + 0.5]), shelf = f[0] === 'shelf' && G.shopRows().length > 0, BP = window.SHL_BP;
        const n = shelf ? G.shopRows().reduce((s, r) => s + (r.it.k === 'eq' ? 1 : r.stock), 0) : 0;
        if (f[0] === 'board') { add({ id: 'f-board', kind: 'board', name: f[1] + ' ' + G.questsHere().length + ' 張', to, box: bx, go: () => { if (BP) BP.go('quest'); } }); return; }   // 委託榜：跟面板首頁那張卡同一個數（js/ui_bp.js quest note）
        add({ id: 'f-' + f[0], kind: shelf ? 'shelf' : 'furn', name: shelf ? '貨架 ' + n + ' 件' : f[1], to, box: bx, desc: shelf ? '' : f[7],
          list: () => (shelf ? shelfList(b, C.vac) : f[8] && BP && BP.entries(G.state, b).some((x) => x.id === f[8]) ? [{ k: 'use', label: '用' + f[1], run: () => BP.go(f[8]) }] : []) });   // 工作台：照首頁那張卡
      });
      add({ id: 'out', kind: 'door', door: true, name: '', to: A.D.doors[A.blds[C.bid][0]], go: () => G.setTab(null) });
      return out;
    }
    Object.keys(CUR.blds).forEach((id) => {
      const jn = Object.keys(J).find((k) => J[k].includes(id)), go = jn ? () => SITES().atSite(jn, (g) => g.setTab(id)) : hit('bld-' + id), door = !A.at[id];
      if (door) add({ id, kind: 'door', door: true, name: B[id].name, to: tp(A, id, A.D.doors[A.blds[id][0]]), go });
      else add({ id, kind: 'obj', name: B[id].name, to: tp(A, id, A.at[id]), box: (A.boxes || {})[id] || A.blds[id].slice(1), go });
    });
    const ge = el.querySelector('[data-testid=bld-gate]'); if (ge) add({ id: 'gate', kind: 'door', door: true, name: ge.textContent, to: tp(A, 'gate', A.gate), go: hit('bld-gate') });
    Object.keys(J).forEach((id) => add({ id, kind: 'obj', name: D().NODES[id].name, to: tp(A, id, A.spots[id].stand), box: (A.boxes || {})[id], go: () => campOpen(id) }));
    // 人（DEV-FOLK）：每一個都是有名字的人，點了開他的對話面板（js/ui_talk.js；能做的事、背包都在那裡）。有名字的街上人物照原本點他（打招呼、算見面）
    CUR.figs.forEach((e) => {
      if (e.getAttribute) { const id = e.getAttribute('data-v'); add({ id, kind: 'npc', name: FOLKN(id), to: [e._iso.c, e._iso.r], fig: e._iso, open: hit(e.getAttribute('data-testid')) }); }
      else if (e._iso.mk) { const id = e._iso.id, np = D().NPCS[id]; add({ id, kind: np ? 'npc' : 'walker', name: FOLKN(id), to: [e._iso.c, e._iso.r], fig: e._iso, open: openWho(id) }); }   // 早市的人：攤販是固定人物、客人是居民
    });
    // 路人、巡邏兵、孩子：js/ui.js walkersHtml 給的 data-who（js/folk.js scene）；孩子照原本點他（開他的對話）
    Array.from(el.getElementsByClassName('walker')).forEach((e) => {
      const id = e.getAttribute('data-who'); if (!e._iso || !id) return; const kid = e.classList.contains('kid'), pat = e.classList.contains('patrol');
      add({ id, kind: kid ? 'kid' : pat ? 'patrol' : 'walker', name: FOLKN(id), to: [e._iso.c, e._iso.r], fig: e._iso, open: kid ? tapKid : openWho(id) });
    });
    return out;
  }
  // all＝不管遠近（小地圖、測試要整張清單；含門口）；不帶＝走得到、不是門口的，由近到遠
  function near(all) { const L = ents(); return (all ? L : L.filter((e) => !e.door && e.d <= (e.fig ? WHO : REACH))).sort((a, b) => a.d - b.d); }
  const byId = (id) => id && ents().find((e) => e.id === id);
  // 一筆在畫面上佔的框（場景 px）：人＝小圖那一格；東西＝盒子的外框
  function rectE(e) {
    const { A, cam } = CUR;
    if (e.fig) { const p = mapXY(A, e.fig.c, e.fig.r); return { x: p[0] - FW / 2 - cam[0], y: p[1] - FH - cam[1], w: FW, h: FH }; }
    if (e.box) { const P = boxPts(e.box); const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), P }; }
    return null;
  }
  // 盒子的外框（六角形，畫面 px）：頂面北、東角，東面下角，南角，西面下角，頂面西角
  function boxPts(b) {
    const { A, cam } = CUR, z = hAt(A, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2), s = (c, r, zz) => { const q = mapXY(A, c, r, zz); return [q[0] - cam[0], q[1] - cam[1]]; };
    return [s(b[0], b[2], z + b[4]), s(b[1], b[2], z + b[4]), s(b[1], b[2], z), s(b[1], b[3], z), s(b[0], b[3], z), s(b[0], b[3], z + b[4])];
  }
  const inPoly = (P, x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o; };
  // 螢幕上的一點指到哪一筆：人優先（站得越前面越先），再來是東西（框越小越先）
  function entAt(cx, cy) {
    if (!CUR || !STG) return null;
    const R = STG.root.getBoundingClientRect(), k = R.width / VW || 1, x = (cx - R.left) / k, y = (cy - R.top) / k; if (x < 0 || y < 0 || x > VW || y > CUR.C.h) return null;
    const L = ents().filter((e) => !e.door).map((e) => [e, rectE(e)]).filter(([e, r]) => r && (r.P ? inPoly(r.P, x, y) : x >= r.x + 8 && x <= r.x + r.w - 8 && y >= r.y + 4 && y <= r.y + r.h));
    L.sort((a, b) => (!!b[0].fig - !!a[0].fig) || (a[0].fig ? (b[0].fig.c + b[0].fig.r) - (a[0].fig.c + a[0].fig.r) : a[1].w * a[1].h - b[1].w * b[1].h));
    return L.length ? L[0][0] : null;
  }
  // 用它：有原本那件事的（攤子、委託板…）走到站位再做；其他開小窗（隔得遠先走過去，人會走：到了再找他一次）
  function use(e) {
    if (WALK || !roam()) return; GO = null;
    if (e.go) { approach(e.to, e.go); return; }
    const go = (x) => (x.open ? x.open() : menuFor(x));   // 人：對話面板；東西：小窗
    if (e.d <= (e.fig ? WHO : REACH)) { go(e); return; }
    const id = e.id; approach(e.to, () => { const x = byId(id); if (x) go(x); });
  }
  // 走到門口（有門的建築、鎮口、屋裡的門：門洞那一段可走格都算，按 S 斜著走也出得去）就直接進去／出去，不用按 E（製作人 2026-12-04）。剛從那裡出來、還站在門口時不算：要先走開再走回來
  let ZONE = '';
  function walkIn() {
    const t = near(true).find((x) => x.door && x.d <= (x.id === 'out' ? 0.9 : 0.45)), id = t ? t.id : '', was = ZONE; ZONE = id;
    if (!id || id === was) return false;
    use(t); return true;
  }
  // 描邊與名稱：滑鼠指到的那一筆、離主角最近的那一筆（E 會用的）
  let HOV = null, HL = new Set(), NAMES = null;
  function marks() {
    if (!CUR) return;
    const L = WALK || MENU ? [] : near(), all = near(true), hv = HOV && all.find((e) => e.id === HOV && !e.door), on = (L[0] ? [L[0]] : []).concat(hv && hv !== L[0] ? [hv] : []);
    HL = new Set(on.map((e) => e.id));
    if (!NAMES || NAMES.parentNode !== CUR.el) { if (NAMES) NAMES.remove(); NAMES = document.createElement('div'); NAMES.className = 'isonames'; CUR.el.appendChild(NAMES); }
    const key = on.map((e) => e.id + '|' + e.name).join();
    if (NAMES.getAttribute('data-k') !== key) { NAMES.setAttribute('data-k', key); NAMES.textContent = ''; on.forEach((e) => { const s = document.createElement('span'); s.className = 'isoname'; s.setAttribute('data-testid', 'iso-name-' + e.id); s.setAttribute('data-v', e.id); s.textContent = e.name; NAMES.appendChild(s); }); }
    on.forEach((e, i) => { const r = rectE(e), s = NAMES.children[i]; if (r && s) box(s, clamp(r.x + r.w / 2, 40, VW - 40), Math.max(r.y - 2, 20)); });
    document.querySelectorAll('[data-testid=minimap] .mml').forEach((m) => m.classList.toggle('on', all.some((t) => t.id === m.getAttribute('data-v') && t.d <= REACH)));
  }
  window.addEventListener('keydown', (e) => {
    if ((e.key || '').toLowerCase() !== 'e' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || !roam()) return;
    const t = near()[0] || near(true).find((x) => x.door && x.d <= REACH); if (t) { e.preventDefault(); closeMenu(); use(t); }   // 門口：走到就進去，站著按 E 也進去
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && MENU && CUR) { e.preventDefault(); e.stopImmediatePropagation(); closeMenu(); } }, true);   // 小窗開著：Esc 只收小窗
  // 面板開著（跟掌櫃說話打開的）：Esc 收起面板、回到屋裡自己走（不是出門）。買賣視窗、對話、子頁開著時照它們自己的 Esc
  window.addEventListener('keydown', (e) => {
    const k = K(), S = k && k.S, BP = window.SHL_BP, TK = window.SHL_TALK;
    if (e.key !== 'Escape' || !CUR || !CUR.C.I || CUR.C.roam || PANEL !== CUR.C.bid || !S || S.overlay || (TK && TK.bldOpen(S)) || (BP && BP.sub() !== 'home')) return;
    e.preventDefault(); e.stopImmediatePropagation(); PANEL = null; k.emit();
  }, true);

  // ---------- 左下角的小地圖（js/ui.js 左欄來要）：整張底圖縮小、建築的名字、主角在哪 ----------
  const MW = 228, MH = 124;
  const miniXY = (A, c, r) => { const J = A.D, k = Math.min(MW / J.w, MH / J.h), q = mapXY(A, c, r); return [(MW - J.w * k) / 2 + q[0] * k, (MH - J.h * k) / 2 + q[1] * k]; };
  function miniMe() { const e = PC && document.querySelector('[data-testid=minimap] .mmpc'); if (e) { const q = miniXY(CUR.A, PC.p[0], PC.p[1]); box(e, q[0], q[1]); } }
  function mini(S) {
    const C = cfgOf(S); if (!C) return '';
    const A = C.A, J = A.D, G = window.SHL, B = D().BUILDINGS, k = Math.min(MW / J.w, MH / J.h), f1 = (v) => v.toFixed(1), pts = [], put = [];
    Object.keys(A.blds).forEach((id) => { const b = A.blds[id]; if (B[id] && (!(A.stalls || {})[id] || G.isOpen(id, S.t))) pts.push([id, B[id].name, miniXY(A, (b[1] + b[2]) / 2, (b[3] + b[4]) / 2)]); });
    pts.push(['gate', '出口', miniXY(A, A.gate[0], A.gate[1])]);
    Object.keys(A.join || {}).forEach((id) => pts.push([id, D().NODES[id].name, miniXY(A, A.spots[id].stand[0], A.spots[id].stand[1])]));
    // 名字放在點的旁邊：先試離地圖中心往外的方向、由近到遠，不壓到別的名字和別的點；拉一條細線回去
    const LH = 12, over = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
    const DIR = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]];
    pts.forEach((q) => {
      const w = q[1].length * 10 + 4, x = q[2][0], y = q[2][1], dirs = DIR.slice().sort((a, b) => (b[0] * (x - MW / 2) + b[1] * (y - MH / 2) * 2) - (a[0] * (x - MW / 2) + a[1] * (y - MH / 2) * 2));
      let best = null;
      for (const d of [4, 9, 15, 22, 30, 40, 52]) {
        for (const v of dirs) {
          const r = [x + v[0] * (d + w / 2) - w / 2, y + v[1] * (d + LH / 2) - LH / 2, w, LH];
          if (r[0] < 1 || r[1] < 1 || r[0] + w > MW - 1 || r[1] + LH > MH - 1 || put.some((o) => over(r, [o[0] - 1, o[1] - 1, o[2] + 2, o[3] + 2])) || pts.some((o) => o !== q && over(r, [o[2][0] - 3, o[2][1] - 3, 6, 6]))) continue;
          best = r; break;
        }
        if (best) break;
      }
      q[3] = best || [clamp(x - w / 2, 1, MW - 1 - w), clamp(y - LH - 3, 1, MH - 1 - LH), w, LH]; put.push(q[3]);
    });
    const me = miniXY(A, ...(PC && PC.a === A.a ? PC.p : A.spots[S.siteHome ? S.siteHome.home : S.loc].stand));
    let h = '<div class="minimap" data-testid="minimap" data-area="' + A.a + '"><i class="mmbg" style="left:' + f1((MW - J.w * k) / 2) + 'px;top:' + f1((MH - J.h * k) / 2) + 'px;width:' + f1(J.w * k) + 'px;height:' + f1(J.h * k) + 'px;background-image:url(' + A.src + phaseOf(S) + '.png)"></i><svg viewBox="0 0 ' + MW + ' ' + MH + '">';
    pts.forEach((q) => { const r = q[3], x = q[2][0], y = q[2][1]; h += '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(clamp(x, r[0], r[0] + r[2])) + '" y2="' + f1(clamp(y, r[1], r[1] + r[3])) + '"/><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="2"/>'; });
    h += '</svg>';
    pts.forEach((q) => { h += '<span class="mml" data-v="' + q[0] + '" data-testid="mini-' + q[0] + '" style="left:' + f1(q[3][0]) + 'px;top:' + f1(q[3][1]) + 'px;width:' + q[3][2] + 'px">' + q[1] + '</span>'; });
    return h + '<i class="mmpc" data-testid="mini-pc" style="left:' + f1(me[0]) + 'px;top:' + f1(me[1]) + 'px"></i></div>';
  }

  // ---------- 併進鎮上的小地點：空地的小選單（生火、露宿、撿柴…）----------
  // shortcut: 選單的項目照 js/stage3d_e3_camp.js 抄一份（那一份包在立體場景的模組裡拿不出來）；哪天兩套收成一套再共用
  const CAMP = { lightFire: (g) => g.lightFire(), addWood: (g) => g.addWood(1), cook: (g) => g.craft('r_ra'), campSleep: (g) => g.campSleep(), wood: (g) => g.gatherWood(), look: (g) => g.explore(), track: (g) => g.gather('track') };
  function campMenu(site) {
    const G = window.SHL, S = G.state, lit = !!S.fire && S.fireAt === site, R = D().RECIPES.find((r) => r.id === 'r_ra');
    return [lit ? ['addWood', '添柴', '柴 ×' + (G.countItem('wood') + G.countItem('wood_wet'))] : ['lightFire', '生火', '柴 2・火折子'],
      ['cook', R.name, lit ? R.eff : '需營火', !lit || G.countItem(R.mat) < R.n], ['campSleep', '露宿', lit ? '夜警' : '沒有火・回復減半'], ['wood', '撿柴', '1 小時'], ['look', '探查', '1 小時'], ['track', '追蹤', '1 小時']];
  }
  let MENU = null;
  function closeMenu() { if (MENU) { MENU.remove(); MENU = null; if (CUR) marks(); } }
  // 小窗：tid＝iso-menu（能互動的東西）｜iso-camp（空地）；name＝標題；desc＝一句說明；L＝[{ k, label, sub, off, run } | { k, label, acts: [{ k, label, sub, off, run }] }]；at＝擺在誰旁邊（沒有＝主角旁邊）
  function openMenu(tid, L, o) {
    closeMenu(); if (!CUR || !(CUR.C.town || CUR.C.roam)) return; o = o || {};
    const m = MENU = document.createElement('div'); m.className = 'o3menu isomenu'; m.setAttribute('data-testid', tid); m.setAttribute('role', 'menu'); if (o.id) m.setAttribute('data-for', o.id);
    const txt = (tag, cls, t, tid2) => { const e = document.createElement(tag); e.className = cls; e.textContent = t; if (tid2) e.setAttribute('data-testid', tid2); m.appendChild(e); return e; };
    if (o.name) txt('b', 'o3mh', o.name, tid + '-name');
    if (o.desc) txt('p', 'isodesc', o.desc, tid + '-desc');
    const btn = (it, tid2, cls) => {
      const b = document.createElement('button'); b.className = 'btn ' + cls + (it.off ? ' off' : ''); b.setAttribute('data-testid', tid2); b.setAttribute('role', 'menuitem'); if (it.off) b.setAttribute('aria-disabled', 'true');
      b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = it.label; b.lastChild.textContent = it.sub || ''; if (it.sub) b.title = it.sub;
      b.addEventListener('click', (ev) => { ev.stopPropagation(); if (it.off) return; closeMenu(); it.run(); }); return b;
    };
    L.forEach((it) => {
      if (it.cells) {   // 圖示格（貨架）：格子本身就是鈕（點＝做那件事）；不能點的格子沒反應
        const g = document.createElement('div'); g.className = 'isogrid'; g.setAttribute('data-testid', tid + '-' + it.k); g.innerHTML = it.cells.map((c) => c.html).join('');
        it.cells.forEach((c, i) => { if (!c.off) g.children[i].addEventListener('click', (ev) => { ev.stopPropagation(); closeMenu(); c.run(); }); });
        m.appendChild(g); return;
      }
      if (!it.acts) { m.appendChild(btn(it, tid + '-' + it.k, 'o3mi two')); return; }
      const row = document.createElement('div'); row.className = 'isorow'; row.setAttribute('data-testid', tid + '-' + it.k); const s = document.createElement('span'); s.textContent = it.label; row.appendChild(s);
      it.acts.forEach((a) => row.appendChild(btn(a, tid + '-' + it.k + '-' + a.k, 'isomi'))); m.appendChild(row);
    });
    CUR.el.appendChild(m); putMenu(m, o.r);
  }
  // 擺在它旁邊（右邊放不下放左邊），不出場景
  function putMenu(m, r) { r = r || CUR.pcr; let x = r.x + r.w + 8; if (x + m.offsetWidth > VW - 4) x = r.x - m.offsetWidth - 8; box(m, clamp(x, 4, VW - m.offsetWidth - 4), clamp(r.y - 20, 44, CUR.C.h - m.offsetHeight - 4)); marks(); }
  const menuFor = (e) => openMenu('iso-menu', e.list ? e.list() : [], { id: e.id, name: e.name, desc: e.desc, r: rectE(e) });
  const campOpen = (site) => openMenu('iso-camp', campMenu(site).map((o) => ({ k: o[0], label: o[1], sub: o[2], off: o[3], run: () => SITES().atSite(site, CAMP[o[0]]) })), { name: D().NODES[site].name });

  // ---------- 接上 js/ui.js ----------
  const ORIG = { after: LOC.after, walker: LOC.walker, on: LOC.on, walking: LOC.walking };
  function after(root, S) {
    const C = cfgOf(S), H = K() && K().HOOKS, Tr = H && H.lastTrip;
    if (SEEN === undefined) SEEN = Tr ? Tr.n : 0;
    const fresh = Tr && Tr.n !== SEEN; if (fresh) SEEN = Tr.n;
    if (!C) { teardown(); return ORIG.after(root, S); }
    const A = C.A, ph = phaseOf(S), el = root.querySelector(C.I ? '.bpbody[data-sub=home]' : C.town ? '.plan' : '.wildscene');   // 建築裡只墊首頁（工作台、行會／官府子頁蓋著時首頁是空的）
    if (!C.I || !(el && el.firstChild) || !PC || PC.in !== C.bid) PANEL = null;   // 剛進門、出了門、開了子頁或工作台：關掉回到屋裡自己走
    C.roam = !!C.I && !!(A.D.inwalk && A.D.inwalk[C.I[0]]) && PANEL !== C.bid;
    const have = img(A, ph).ok ? ph : STG && STG.ph && img(A, STG.ph).ok ? STG.ph : img(A, 'day').ok ? 'day' : '';
    if (!el || !have || !depth(A) || (C.I && !(el.firstChild && pin(A, C.I[0], have).ok && pdep(A, C.I[0])))) { teardown(); return ORIG.after(root, S); }   // 還在載：先照原本的畫面
    const mo = A.morning, mk = mkTime(A, S) && have !== 'night' && !!(A.D.inside && A.D.inside[mo.key]) && pin(A, mo.key, have).ok && !!pdep(A, mo.key);   // 早市：時段到了、圖也到了才擺（沒有夜裡那一張：清晨的底圖還沒載到、暫時用夜景時先不擺）
    A.mk = mk;
    if (C.town) Object.keys(A.inside).forEach((b) => { pin(A, A.inside[b][0], have); pdep(A, A.inside[b][0]); });   // 人在街上：先把室內載好
    if (C.I) { C.top = C.roam ? 0 : Math.ceil(Math.max(1, el.querySelectorAll('.bpcard').length) / 3) * 124 + 4; C.h = 496 - C.top - (C.roam ? 0 : 22); C.vac = !!root.querySelector('.bpface.vac'); }   // 在屋裡走：佔滿（按鍵提示那一行收起來）；面板開著：卡片底下到按鍵提示那一行之間
    ORIG.after(root, { scene: '-' });   // 立體場景、PixiJS 那套先拿下
    if (fresh && WALK) endWalkQuiet();
    const st = stage(A); if (st.ph !== have) { st.im.src = img(A, have).im.src; st.ph = have; }
    const was = st.root.className, o = C.I && A.D.inside[C.I[0]], om = mk && A.D.inside[mo.key];
    st.cv.height = C.h; st.root.style.top = C.I ? px(C.top) : ''; st.root.style.height = C.I ? px(C.h) : ''; el.insertBefore(st.root, el.firstChild);
    if (o) { const src = pin(A, C.I[0], have).im.src; if (st.pin.src !== src) st.pin.src = src; box(st.pin, o[0], o[1]); }
    if (om) { const src = pin(A, mo.key, have).im.src; if (st.mk.src !== src) st.mk.src = src; box(st.mk, om[0], om[1]); }
    const now = 'isost' + (C.I ? ' in' : '') + (mk ? ' mk' : '');
    if (was !== now) { if (FX) void st.root.offsetWidth; st.root.className = now; }   // 屋頂淡掉／蓋回來、早市擺出來／收掉（先排一次版，漸變才會跑）
    el.classList.add('lci'); if (C.town) el.classList.add('lc'); el.setAttribute('data-local', A.a); el.setAttribute('data-mood', have);
    if (C.roam) el.classList.add('isoroam');   // 卡片、說明收起來（CSS）
    else if (C.I && A.D.inwalk && A.D.inwalk[C.I[0]]) {   // 面板開著：一顆回到屋裡的鈕（Esc 也可以）
      const b = document.createElement('button'); b.className = 'btn isoback'; b.setAttribute('data-testid', 'iso-back'); b.innerHTML = '‹ 回到店裡<small>Esc</small>';
      b.addEventListener('click', (ev) => { ev.stopPropagation(); PANEL = null; K().emit(); }); el.appendChild(b);
    }
    const here = S.siteHome ? S.siteHome.home : S.loc;   // 在鎮上借小地點的情境做事（js/sites.js atSite）：人還在鎮上，不挪位置
    const stand = A.spots[here].stand, moved = !PC || PC.a !== A.a || PC.loc !== here;
    const from = PC && PC.a === A.a ? PC.p : null;
    if (moved) { PC = { a: A.a, loc: here, p: stand.slice(), f: { pc: true, c: stand[0], r: stand[1], dir: 0, k: 0, row: FOLK.who.pc } }; PAN = [0, 0]; }
    const put = (p) => { PC.p = p.slice(); Object.assign(PC.f, { c: p[0], r: p[1], dir: 0, k: 0 }); };
    const W = C.roam ? room(A, C.I[0]) : A;   // 在屋裡走：用那一棟的可走格
    if (C.I && PC.in !== C.bid) {   // 剛進屋：從門口走進門內（在屋裡走）／走到櫃台前（面板）；不演就直接站過去
      const d = A.D.doors[A.blds[C.bid][0]], to = C.roam ? snap(W, d[1] > A.blds[C.bid][4] ? [d[0], d[1] - 1.5] : [d[0] - 1.3, d[1]]) : C.I[1];   // 門在南牆：往北一格半；在東牆：往西
      PC.in = C.bid; PC.tw = FX && mode() !== 'off' ? { a: d, b: to, t0: performance.now() } : null; put(PC.tw ? d : to);
      if (!PC.tw) PC.f.dir = dirOf(C.I[2][0] - PC.p[0], C.I[2][1] - PC.p[1]);
    } else if (!C.I && PC.in) { put(snap(A, A.D.doors[A.blds[PC.in][0]])); ZONE = PC.in; PC.in = PC.tw = null; }   // 出來站在那一棟門口
    CUR = { C, A: W, el, S, ph: have, ov: (o ? [{ o, d: pdep(A, C.I[0]) }] : []).concat(om ? [{ o: om, d: pdep(A, mo.key) }] : []) };
    layout();
    const M = mode();
    if (fresh && moved && from && FX && M !== 'off' && Tr.to === S.loc && Tr.from !== Tr.to && A.spots[Tr.from] && SITES().areaWalk(Tr.from, Tr.edges)) {
      const P = pathOf(A, from, stand), L = TRIP() && TRIP()._t ? TRIP()._t.lengthOf(Tr.hours) : clamp(0.9 * Tr.hours + 0.6, 1.2, 5);
      PC.p = from.slice(); startWalk(P, L);
    }
    draw(); if (FX) kick();
  }
  let AQ = false;
  // js/ui.js walkerStyle：街上的路人照這裡的路線走（同一套來回走的算法），畫在畫布上；DOM 只留透明的可點框
  function walker(plan, p, el) {
    if (!CUR || !CUR.C.town) return ORIG.walker(plan, p, el);
    const A = CUR.A, r = A.walks[+el.getAttribute('data-r') % A.walks.length], sp = +el.getAttribute('data-sp') / 32, ph = +el.getAttribute('data-ph'), ms = performance.now();
    let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    let s = ((ph * L * 2 + sp * ms / 1000) % (2 * L) + 2 * L) % (2 * L); const back = s > L; if (back) s = 2 * L - s;
    const q = walkPos({ pts: r, len: L }, s / L), cl = el.querySelector && el.querySelector('.px'), m = cl && /ic-(fig_\w+)/.exec(cl.className);
    el._iso = { id: el.getAttribute('data-who') || wid(el), c: q[0], r: q[1], dir: dirOf(back ? -q[2] : q[2], back ? -q[3] : q[3]), k: [1, 0, 2, 0][Math.floor(ms / 130) % 4], row: rowOf(el.getAttribute('data-r') + '|' + el.getAttribute('data-ph') + '|' + el.getAttribute('data-sp'), FIGV[m && m[1]]) };
    const xy = mapXY(A, q[0], q[1]), cam = CUR.cam || [0, 0];
    if (!AQ) { AQ = true; Promise.resolve().then(() => { AQ = false; if (CUR && CUR.C.town) marks(); }); }   // 路人走動：這一輪挪完之後重算一次描邊與名稱（走近出現、走遠消失）
    return 'translate(' + Math.round(xy[0] - cam[0] - FW / 2) + 'px,' + Math.round(xy[1] - cam[1] - FH) + 'px)';
  }
  LOC.after = after;
  LOC.walker = walker;
  LOC.on = (S) => !!cfgOf(S) || ORIG.on(S);
  LOC.walking = () => !!WALK || ORIG.walking();

  const on = () => WANT && !failed;
  // 現在要不要只留做好的地點：這一套開著、而且人就在做好的區裡
  const only = () => { const G = window.SHL, S = G && G.state; return on() && !!S && !!ALLOW[S.loc]; };
  window.SHL_ISO = {
    on, only, has: (id) => !!ALLOW[id],
    roam: () => !!CUR && !!CUR.C.I && !!CUR.C.roam,   // 在屋裡自己走（面板的卡片收著）：js/ui_bp.js 數字鍵不開卡
    // 這一棟走得進去（有室內可走格）：js/ui_bp.js 只有一張卡時也先出首頁（屋裡自己走、點委託榜才開那一頁），子頁也有「‹ 首頁」回到屋裡（DEV-ART4-in2 鎮衙）
    walkable: (S) => { const C = cfgOf(S); return !!C && !!C.I && !!(C.A.D.inwalk && C.A.D.inwalk[C.I[0]]); },
    // 現在擺在街上的攤子（js/ui.js sceneStreet、planBoxes 來問）：這一套開著、人在那個鎮上、營業時間內。
    // 併進鎮上的小地點的建築也從這裡給（一直都在）
    stalls: (S) => { const A = AREA[S.loc]; return only() && A ? Object.keys(A.stalls || {}).filter((b) => window.SHL.isOpen(b, S.t)).concat(Object.values(A.join || {}).flat()) : []; },
    // 世界地圖不列：沒做好的地點；併進鎮上的小地點（人正站在裡面的舊存檔除外）
    mini,
    hides: (id) => only() && (!ALLOW[id] || (!!JOIN[id] && window.SHL.state.loc !== id)), walking: () => !!WALK,
    // 測試用：目前的場景（null＝沒有）
    state() {
      if (!CUR) return null;
      const r = (q) => q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h) };
      return { area: CUR.A.a, here: CUR.S.loc, view: CUR.C.I ? 'inside' : CUR.C.town ? 'town' : 'wild', inside: CUR.C.bid || null, roam: !!CUR.C.roam, panel: !!CUR.C.I && !CUR.C.roam, market: CUR.A.mk ? CUR.A.morning.figs.length : 0, figs: CUR.figs.length, phase: CUR.ph, cam: CUR.cam, pc: r(CUR.pcr), at: PC.p.slice(), vis: CUR.vis, blds: Object.keys(CUR.blds).map((id) => Object.assign({ id }, r(CUR.blds[id]))), walk: WALK ? { u: clamp(WALK.prog / WALK.L, 0, 1), L: WALK.L } : null };
    },
    _t: {
      AREA, pathOf, free, hAt, mapXY, near, room,
      // 登記清單裡的一筆在畫面上的中心（場景 px；測試拿來點、指）
      pt(id, u, v) { const e = byId(id), r = e && rectE(e); return r ? [r.x + r.w * (u === undefined ? 0.5 : u), r.y + r.h * (v === undefined ? (e.fig ? 0.55 : 0.5) : v)] : null; },
      ents: () => near(true).map((e) => ({ id: e.id, kind: e.kind, name: e.name, door: !!e.door, d: e.d, to: e.to })),
      // 主角挪到 (c, r)（截圖與遮擋測試用；不動規則）
      place(c, r) { if (!CUR) return null; PC.p = [c, r]; Object.assign(PC.f, { c, r }); PAN = [0, 0]; layout(); draw(); return CUR.vis; },
    },
  };
})();
